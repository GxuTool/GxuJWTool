import axios from "axios";
import ReactNativeBlobUtil from "react-native-blob-util";
import PackageJSON from "@/../package.json";
import {mmkv} from "@/store/mmkv";
import type {OtaItem, VersionRes} from "@/components/UpdateCard";
import {apkVersionCode, pendingOtaCode, runningOtaCode} from "./appInfo";
import {otaChannel} from "./otaChannel";

const OTA_VERSION_KEY = "ota_version_code";
const OTA_APP_VERSION_KEY = "ota_app_version_code";
const OTA_CHANNEL_KEY = "ota_channel";
const OTA_NAME_KEY = "ota_version_name";
const OTA_DIR = "ota";

export function getCurrentOTAVersionCode(): number {
    return mmkv.getNumber(OTA_VERSION_KEY) ?? 0;
}

/** 作用：最近一次下载的 OTA 版本名（可能还没重启生效），没有则为空串 */
export function getCurrentOTAVersionName(): string {
    return mmkv.getString(OTA_NAME_KEY) ?? "";
}

/** 清除跨版本后的过期 OTA 文件，防止旧 bundle 覆盖新包内置代码 */
export async function cleanStaleOTA(): Promise<void> {
    const savedAppVersion = mmkv.getNumber(OTA_APP_VERSION_KEY);
    if (savedAppVersion && savedAppVersion !== apkVersionCode) {
        console.log(`[OTA] 检测到版本变更: ${savedAppVersion} → ${apkVersionCode}，清理所有 OTA`);
        await clearAllOTA();
        return;
    }
    if (getCurrentOTAVersionCode() <= 0) return;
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
    try {
        const otaRoot = `${ReactNativeBlobUtil.fs.dirs.DocumentDir}/${OTA_DIR}`;
        const exists = await ReactNativeBlobUtil.fs.exists(otaRoot);
        if (exists) {
            await ReactNativeBlobUtil.fs.unlink(otaRoot);
        }
        const versionTagPath = `${ReactNativeBlobUtil.fs.dirs.DocumentDir}/ota_version`;
        const tagExists = await ReactNativeBlobUtil.fs.exists(versionTagPath);
        if (tagExists) {
            await ReactNativeBlobUtil.fs.unlink(versionTagPath);
        }
        mmkv.remove(OTA_VERSION_KEY);
        mmkv.remove(OTA_APP_VERSION_KEY);
        mmkv.remove(OTA_CHANNEL_KEY);
        mmkv.remove(OTA_NAME_KEY);
    } catch {}
}

export async function checkOTA(): Promise<void> {
    try {
        const {data} = await axios.get<VersionRes>(`${PackageJSON.versionJsonUrl}?_=${Date.now()}`, {timeout: 15000});

        const versions = data[otaChannel];
        if (!versions) return;

        const matched = versions.find(v => v.versionCode === apkVersionCode);
        if (!matched?.ota?.length) {
            // 当前渠道没有可用 OTA：若正跑在其他渠道的 OTA 上，清掉以便回退到 APK 内置代码
            if (isChannelMismatch()) {
                console.log(`[OTA] ${otaChannel} 渠道暂无 OTA，清理其他渠道的 OTA`);
                await clearAllOTA();
            }
            return;
        }

        const latestOTA = matched.ota.reduce((max, cur) => (cur.versionCode > max.versionCode ? cur : max));

        const currentOTACode = getCurrentOTAVersionCode();
        const channelMismatch = isChannelMismatch();
        // 渠道不一致时允许“降级”到目标渠道的最新 OTA（如 release 包误装了 beta OTA）
        if (!channelMismatch && latestOTA.versionCode <= currentOTACode) return;

        console.log(`[OTA] 发现新 OTA: ${latestOTA.versionName}${channelMismatch ? "（渠道修正）" : ""}`);
        await downloadAndApplyOTA(latestOTA);
    } catch (e) {
        console.warn("[OTA] 检查失败:", e);
    }
}

async function downloadAndApplyOTA(ota: OtaItem): Promise<void> {
    const otaRoot = `${ReactNativeBlobUtil.fs.dirs.DocumentDir}/${OTA_DIR}`;
    const bundleDir = `${otaRoot}/${ota.versionCode}`;

    try {
        const rootExists = await ReactNativeBlobUtil.fs.exists(otaRoot);
        if (!rootExists) {
            await ReactNativeBlobUtil.fs.mkdir(otaRoot);
        }
        await ReactNativeBlobUtil.fs.mkdir(bundleDir);

        const bundlePath = `${bundleDir}/index.android.bundle`;

        console.log(`[OTA] 开始下载: ${ota.bundleUrl}`);
        const res = await ReactNativeBlobUtil.config({
            fileCache: true,
            path: bundlePath,
        }).fetch("GET", ota.bundleUrl);

        console.log(`[OTA] 下载完成，状态: ${res.respInfo.status}`);

        // 写入版本标记文件，格式: "otaVersionCode|appVersionCode|channel|versionName"，供原生层校验渠道并展示
        const versionTagPath = `${ReactNativeBlobUtil.fs.dirs.DocumentDir}/ota_version`;
        const tagContent = `${ota.versionCode}|${apkVersionCode}|${otaChannel}|${ota.versionName}`;
        await ReactNativeBlobUtil.fs.writeFile(versionTagPath, tagContent, "utf8");

        mmkv.set(OTA_VERSION_KEY, ota.versionCode);
        mmkv.set(OTA_APP_VERSION_KEY, apkVersionCode);
        mmkv.set(OTA_CHANNEL_KEY, otaChannel);
        mmkv.set(OTA_NAME_KEY, ota.versionName);

        await cleanOldOTA(ota.versionCode);

        console.log(`[OTA] 应用成功: ${ota.versionName}，下次启动生效`);
    } catch (e) {
        console.error("[OTA] 下载或应用失败:", e);
        try {
            await ReactNativeBlobUtil.fs.unlink(bundleDir);
        } catch {}
    }
}

async function cleanOldOTA(currentVersionCode: number): Promise<void> {
    try {
        const otaRoot = `${ReactNativeBlobUtil.fs.dirs.DocumentDir}/${OTA_DIR}`;
        const exists = await ReactNativeBlobUtil.fs.exists(otaRoot);
        if (!exists) return;

        const entries = await ReactNativeBlobUtil.fs.ls(otaRoot);
        for (const entry of entries) {
            const code = parseInt(entry, 10);
            if (!isNaN(code) && code !== currentVersionCode) {
                await ReactNativeBlobUtil.fs.unlink(`${otaRoot}/${entry}`);
            }
        }
    } catch {}
}
