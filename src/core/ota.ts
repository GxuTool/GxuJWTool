import axios from "axios";
import ReactNativeBlobUtil from "react-native-blob-util";
import {z} from "zod";
import PackageJSON from "@/../package.json";
import {mmkv} from "@/store/mmkv";
import {apkVersionCode, hasNativeOtaState, pendingOtaCode, runningOtaCode} from "./appInfo";
import {otaChannel} from "./otaChannel";

const {fs} = ReactNativeBlobUtil;
const OTA_VERSION_KEY = "ota_version_code";
const OTA_APP_VERSION_KEY = "ota_app_version_code";
const OTA_CHANNEL_KEY = "ota_channel";
const OTA_NAME_KEY = "ota_version_name";
const OTA_ROOT = `${fs.dirs.DocumentDir}/ota`;
const OTA_TAG = `${fs.dirs.DocumentDir}/ota_version`;
const OTA_BACKUP_DIR = `${OTA_ROOT}/.backup`;
const OTA_TAG_BACKUP = `${OTA_BACKUP_DIR}/ota_version`;
const BUNDLE_NAME = "index.android.bundle";
const INTEGRITY_NAME = "index.android.bundle.integrity";
const INTEGRITY_VERSION = "v1";
const LEGACY_HEADER_SIZE = 128;
const SHA256_HEX = /^[a-f0-9]{64}$/;
const POSITIVE_INTEGER = /^[1-9]\d*$/;
const HTTP_BUNDLE_URL = /^https?:\/\/(?:[a-z\d](?:[a-z\d.-]*[a-z\d])?\.?|\[[a-f\d:.]+\])(?::\d{1,5})?(?:[/?#][^\\\s]*)?$/i;

const versionSchema = z.object({versionCode: z.literal(apkVersionCode), ota: z.unknown().optional()});
const otaSchema = z.object({
    versionCode: z.number().int().positive(),
    versionName: z.string().trim().min(1).regex(/^[^|\r\n]+$/),
    bundleUrl: z.string().regex(HTTP_BUNDLE_URL),
    sha256: z.string().length(64).regex(/^[a-f0-9]+$/i).optional(),
});
type DownloadableOta = z.infer<typeof otaSchema>;
type BundleIntegrity = {sha256: string; size: number};

let staleOtaCleanup: Promise<void> | undefined;
let otaCheck: Promise<void> | undefined;

export function getCurrentOTAVersionCode(): number {
    return mmkv.getNumber(OTA_VERSION_KEY) ?? 0;
}

/** 作用：最近一次下载的 OTA 版本名（可能还没重启生效），没有则为空串 */
export function getCurrentOTAVersionName(): string {
    return mmkv.getString(OTA_NAME_KEY) ?? "";
}

/** 作用：共享本次启动的 OTA 清理，避免重叠调用在下载期间删文件。 */
export function cleanStaleOTA(): Promise<void> {
    return (staleOtaCleanup ??= removeStaleOTA().catch(error => {
        staleOtaCleanup = undefined;
        throw error;
    }));
}

/** 作用：恢复中断的标记切换，或清理 APK 版本变更和原生拒绝后的旧 OTA。 */
async function removeStaleOTA(): Promise<void> {
    const savedAppVersion = mmkv.getNumber(OTA_APP_VERSION_KEY);
    if (savedAppVersion && savedAppVersion !== apkVersionCode) {
        console.log(`[OTA] 检测到版本变更: ${savedAppVersion} → ${apkVersionCode}，清理所有 OTA`);
        await clearAllOTA();
        return;
    }
    if (await recoverOtaSwitch()) return;
    if (!hasNativeOtaState || getCurrentOTAVersionCode() <= 0) return;
    // 旧逻辑只记录版本号、没记录渠道：无法确认来源（可能正是正式包装了 beta OTA），直接清掉
    const savedChannel = mmkv.getString(OTA_CHANNEL_KEY);
    if (!savedAppVersion || !savedChannel) {
        console.log("[OTA] 检测到缺少版本/渠道记录的旧 OTA，清理");
        await clearAllOTA();
        return;
    }
    // 原生既没加载、也没识别到有效标记：说明 bundle 已丢失或标记被拒绝，MMKV 记录是脏的
    if (runningOtaCode === 0 && pendingOtaCode === 0) {
        console.log("[OTA] 检测到 OTA 标记失效，清理本地记录");
        await clearAllOTA();
    }
}

/** 作用：当前生效的 OTA 是否来自其他渠道（如 release APK 正在跑 beta OTA） */
function isChannelMismatch(): boolean {
    const savedChannel = mmkv.getString(OTA_CHANNEL_KEY);
    return getCurrentOTAVersionCode() > 0 && !!savedChannel && savedChannel !== otaChannel;
}

async function clearAllOTA(): Promise<void> {
    for (const key of [OTA_VERSION_KEY, OTA_APP_VERSION_KEY, OTA_CHANNEL_KEY, OTA_NAME_KEY]) {
        try {
            mmkv.remove(key);
        } catch {}
    }
    for (const path of [OTA_TAG, OTA_ROOT]) {
        try {
            if (await fs.exists(path)) {
                await fs.unlink(path);
            }
        } catch {}
    }
}

/** 作用：检查并下载当前通道的 OTA，重叠调用共用同一个任务。 */
export function checkOTA(): Promise<void> {
    return (otaCheck ??= checkForOTA().finally(() => {
        otaCheck = undefined;
    }));
}

/** 作用：从清单选取适配 APK 的最新有效 OTA，保留现有渠道修正行为。 */
async function checkForOTA(): Promise<void> {
    try {
        await cleanLeftoverDownloads();
        await cleanStaleOTA();
        const {data} = await axios.get<Partial<Record<typeof otaChannel, unknown>>>(
            `${PackageJSON.versionJsonUrl}?_=${Date.now()}`,
            {timeout: 15000},
        );

        const versions = data?.[otaChannel];
        if (!Array.isArray(versions)) return;

        const matched = versions.map(version => versionSchema.safeParse(version)).find(version => version.success);
        const items = matched?.data.ota;
        if (items === undefined || (Array.isArray(items) && items.length === 0)) {
            // 当前渠道没有可用 OTA：若正跑在其他渠道的 OTA 上，清掉以便回退到 APK 内置代码
            if (isChannelMismatch()) {
                console.log(`[OTA] ${otaChannel} 渠道暂无 OTA，清理其他渠道的 OTA`);
                await clearAllOTA();
            }
            return;
        }

        if (!Array.isArray(items)) throw new Error("OTA 清单格式无效");
        let latestOTA: DownloadableOta | undefined;
        for (const item of items) {
            const parsed = otaSchema.safeParse(item);
            if (parsed.success && (!latestOTA || parsed.data.versionCode > latestOTA.versionCode)) {
                latestOTA = parsed.data;
            }
        }
        if (!latestOTA) throw new Error("OTA 清单没有有效条目");

        const currentOTACode = getCurrentOTAVersionCode();
        const channelMismatch = isChannelMismatch();
        // 渠道不一致时允许“降级”到目标渠道的最新 OTA（如 release 包误装了 beta OTA）
        if (!channelMismatch && latestOTA.versionCode < currentOTACode) return;

        const checkInstalled = !channelMismatch && latestOTA.versionCode === currentOTACode;
        await downloadAndApplyOTA(latestOTA, checkInstalled);
    } catch (e) {
        console.warn("[OTA] 检查失败:", e);
    }
}

/** 作用：校验已安装包或独立下载的新包，通过后再切换四段标记。 */
async function downloadAndApplyOTA(ota: DownloadableOta, checkInstalled: boolean): Promise<void> {
    const temporaryDir = `${OTA_ROOT}/.download-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const downloadPath = `${temporaryDir}/${BUNDLE_NAME}`;
    const downloadIntegrityPath = `${temporaryDir}/${INTEGRITY_NAME}`;
    const bundleDir = `${OTA_ROOT}/${ota.versionCode}`;
    const bundlePath = `${bundleDir}/${BUNDLE_NAME}`;
    const integrityPath = `${bundleDir}/${INTEGRITY_NAME}`;
    const tagContent = `${ota.versionCode}|${apkVersionCode}|${otaChannel}|${ota.versionName}`;
    await fs.mkdir(temporaryDir);
    try {
        await recoverOtaSwitch();
        if (
            checkInstalled &&
            (await isInstalledBundleValid(bundlePath, integrityPath, ota.sha256, tagContent))
        ) {
            return;
        }

        console.log(`[OTA] 开始下载: ${ota.bundleUrl}`);
        const res = await ReactNativeBlobUtil.config({
            fileCache: true,
            path: downloadPath,
        }).fetch("GET", ota.bundleUrl);
        if (res.respInfo.status !== 200) throw new Error(`OTA 下载返回 HTTP ${res.respInfo.status}`);
        const integrity = await verifyBundle(downloadPath, temporaryDir, ota.sha256);
        await fs.writeFile(downloadIntegrityPath, formatIntegrity(integrity), "utf8");
        if (!(await fs.exists(bundleDir))) await fs.mkdir(bundleDir);
        await switchOtaBundle(temporaryDir, ota.versionCode, tagContent);

        mmkv.set(OTA_APP_VERSION_KEY, apkVersionCode);
        mmkv.set(OTA_CHANNEL_KEY, otaChannel);
        mmkv.set(OTA_NAME_KEY, ota.versionName);
        mmkv.set(OTA_VERSION_KEY, ota.versionCode);

        await cleanOldOTA(ota.versionCode);
        await cleanLeftoverDownloads(temporaryDir);

        console.log(`[OTA] 应用成功: ${ota.versionName}，下次启动生效`);
    } finally {
        await fs.unlink(temporaryDir).catch(error => console.warn("[OTA] 清理临时文件失败:", error));
    }
}

/** 作用：同编号时核对四段标记、完整性文件及本地 bundle 精确大小，不重复计算整文件 SHA-256。 */
async function isInstalledBundleValid(
    bundlePath: string,
    integrityPath: string,
    expectedHash: string | undefined,
    tagContent: string,
): Promise<boolean> {
    try {
        if (!(await fs.exists(OTA_TAG)) || (await fs.readFile(OTA_TAG, "utf8")).trim() !== tagContent) return false;
        const integrity = parseIntegrity(await fs.readFile(integrityPath, "utf8"));
        if (!integrity) return false;
        if (expectedHash !== undefined && integrity.sha256 !== expectedHash.toLowerCase()) return false;
        const file = await fs.stat(bundlePath);
        return file.type === "file" && Number.isSafeInteger(file.size) && file.size > 0 && file.size === integrity.size;
    } catch {
        return false;
    }
}

/** 作用：按统一协议格式化 bundle 完整性文件，内容为 ASCII 单行且不附加换行。 */
function formatIntegrity(integrity: BundleIntegrity): string {
    return `${INTEGRITY_VERSION}|${integrity.sha256}|${integrity.size}`;
}

/** 作用：严格解析 bundle 完整性文件，格式或摘要无效时返回 null。 */
function parseIntegrity(content: string): BundleIntegrity | null {
    const parts = content.split("|");
    if (parts.length !== 3) return null;
    const [version, sha256, sizeText] = parts;
    if (version !== INTEGRITY_VERSION || !SHA256_HEX.test(sha256) || !POSITIVE_INTEGER.test(sizeText)) return null;
    const size = Number(sizeText);
    if (!Number.isSafeInteger(size)) return null;
    return {sha256, size};
}

/** 作用：验证下载的暂存文件并计算 SHA-256，返回期望摘要与精确字节数；历史清单无摘要时检查 Metro 文件头。 */
async function verifyBundle(path: string, temporaryDir: string, expectedHash?: string): Promise<BundleIntegrity> {
    const file = await fs.stat(path);
    if (file.type !== "file" || !Number.isSafeInteger(file.size) || file.size <= 0) {
        throw new Error("OTA bundle 缺失或为空");
    }

    if (expectedHash === undefined) {
        const headerPath = `${temporaryDir}/header`;
        await fs.slice(path, headerPath, 0, LEGACY_HEADER_SIZE);
        const header: string = await fs.readFile(headerPath, "utf8");
        if (!header.startsWith("var __BUNDLE_START_TIME__=") || !header.includes("__DEV__")) {
            throw new Error("OTA bundle 缺少 Metro 文件头");
        }
    }

    const hash = (await fs.hash(path, "sha256")).toLowerCase();
    if (expectedHash !== undefined && hash !== expectedHash.toLowerCase()) throw new Error("OTA bundle SHA-256 不匹配");
    return {sha256: hash, size: file.size};
}

/** 作用：移动到空闲路径。Android 成功时可能不返回值，显式 false 仍按失败处理。 */
async function moveOtaFile(source: string, destination: string): Promise<void> {
    if ((await fs.mv(source, destination)) === false) throw new Error(`无法移动 OTA 文件: ${source}`);
}

/** 作用：恢复中断的同号替换，先还原文件再还原标记。返回值表示是否恢复了旧标记。 */
async function recoverOtaSwitch(): Promise<boolean> {
    if (!(await fs.exists(OTA_BACKUP_DIR))) return false;
    let restoredTag = false;
    if (!(await fs.exists(OTA_TAG))) {
        const backupEntries = await fs.ls(OTA_BACKUP_DIR);
        const backupBundleName = backupEntries.find(entry => /^\d+$/.test(entry));
        const backupIntegrityName = backupEntries.find(entry => /^\d+\.integrity$/.test(entry));
        if (backupBundleName) {
            const bundlePath = `${OTA_ROOT}/${backupBundleName}/${BUNDLE_NAME}`;
            if (await fs.exists(bundlePath)) await fs.unlink(bundlePath);
            await moveOtaFile(`${OTA_BACKUP_DIR}/${backupBundleName}`, bundlePath);
        }
        if (backupIntegrityName) {
            const versionCode = backupIntegrityName.slice(0, -".integrity".length);
            const integrityPath = `${OTA_ROOT}/${versionCode}/${INTEGRITY_NAME}`;
            if (await fs.exists(integrityPath)) await fs.unlink(integrityPath);
            await moveOtaFile(`${OTA_BACKUP_DIR}/${backupIntegrityName}`, integrityPath);
        }
        if (await fs.exists(OTA_TAG_BACKUP)) {
            await moveOtaFile(OTA_TAG_BACKUP, OTA_TAG);
            restoredTag = true;
        }
    }
    await fs.unlink(OTA_BACKUP_DIR);
    return restoredTag;
}

/** 作用：整组切换 bundle、完整性文件及四段标记，失败时先恢复文件再恢复标记。 */
async function switchOtaBundle(temporaryDir: string, versionCode: number, content: string): Promise<void> {
    const nextTag = `${temporaryDir}/ota_version`;
    const bundleDir = `${OTA_ROOT}/${versionCode}`;
    const bundlePath = `${bundleDir}/${BUNDLE_NAME}`;
    const integrityPath = `${bundleDir}/${INTEGRITY_NAME}`;
    const backupBundlePath = `${OTA_BACKUP_DIR}/${versionCode}`;
    const backupIntegrityPath = `${OTA_BACKUP_DIR}/${versionCode}.integrity`;
    await fs.writeFile(nextTag, content, "utf8");
    await fs.mkdir(OTA_BACKUP_DIR);

    try {
        if (await fs.exists(OTA_TAG)) await moveOtaFile(OTA_TAG, OTA_TAG_BACKUP);
        if (await fs.exists(bundlePath)) await moveOtaFile(bundlePath, backupBundlePath);
        if (await fs.exists(integrityPath)) await moveOtaFile(integrityPath, backupIntegrityPath);
        await moveOtaFile(`${temporaryDir}/${BUNDLE_NAME}`, bundlePath);
        await moveOtaFile(`${temporaryDir}/${INTEGRITY_NAME}`, integrityPath);
        await moveOtaFile(nextTag, OTA_TAG);
    } catch (error) {
        await recoverOtaSwitch().catch(restoreError => console.warn("[OTA] 恢复旧 OTA 失败:", restoreError));
        throw error;
    }
    await fs.unlink(OTA_BACKUP_DIR).catch(error => console.warn("[OTA] 清理旧 OTA 备份失败:", error));
}

async function cleanOldOTA(currentVersionCode: number): Promise<void> {
    try {
        // 还保留着可恢复的旧标记时，保留它引用的文件。
        if (await fs.exists(OTA_BACKUP_DIR)) return;
        const entries = await fs.ls(OTA_ROOT);
        for (const entry of entries) {
            if (/^\d+$/.test(entry) && Number(entry) !== currentVersionCode) {
                await fs.unlink(`${OTA_ROOT}/${entry}`);
            }
        }
    } catch {}
}

/** 作用：清理历史下载临时目录，跳过当前活跃目录，失败时留待下次检查重试。 */
async function cleanLeftoverDownloads(activeTemporaryDir?: string): Promise<void> {
    try {
        const entries = await fs.ls(OTA_ROOT);
        for (const entry of entries) {
            const path = `${OTA_ROOT}/${entry}`;
            if (!entry.startsWith(".download-") || path === activeTemporaryDir) continue;
            try {
                await fs.unlink(path);
            } catch (error) {
                console.warn("[OTA] 清理遗留临时文件失败:", error);
            }
        }
    } catch {}
}
