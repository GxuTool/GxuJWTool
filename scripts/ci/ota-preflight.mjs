import {execFileSync} from "node:child_process";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {isDeepStrictEqual} from "node:util";

export const ROOT = path.resolve(fileURLToPath(new URL("../../", import.meta.url)));

const COMMIT_SHA = /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/i;
const ANDROID_APP_GRADLE = "android/app/build.gradle";
const NATIVE_PATH =
    /^(?:android\/|ios\/|src\/pictures\/|app\.json$)|\.(?:java|kt|kts|c|cc|cpp|h|hpp|m|mm|aar|jar|so|png|jpe?g|gif|webp|svg|bmp|ico|avif|tiff?|tt[fc]|otf|woff2?)$/i;
const DEPENDENCY_PATH = /^(?:pnpm-workspace\.yaml|\.npmrc|\.?pnpmfile\.cjs|react-native\.config\.[cm]?js|patches\/.*)$/;
const NPM_DEPENDENCY_FIELDS = ["dependencies", "devDependencies", "optionalDependencies", "peerDependencies"];
const PACKAGE_FIELDS = [
    "peerDependenciesMeta",
    "bundledDependencies",
    "bundleDependencies",
    "overrides",
    "resolutions",
    "pnpm",
    "codegenConfig",
];
const INSTALL_SCRIPTS = ["preinstall", "install", "postinstall", "prepare"];

export function git(args) {
    return execFileSync("git", ["-c", `safe.directory=${ROOT}`, ...args], {
        cwd: ROOT,
        encoding: "utf8",
        stdio: ["ignore", "pipe", "pipe"],
    });
}

// 有底包记录时检查累计差异，旧底包使用 GitLab 提供的本次变更基线。
export async function verifyOta(pkg, channel, loadManifest) {
    const issues = [];
    const appVersionCode = pkg.versionCode;
    if (!Number.isSafeInteger(appVersionCode) || appVersionCode <= 0) {
        issues.push("package.json 的 versionCode 必须是正整数");
    }
    if (!/^\d+\.\d+\.\d+$/.test(pkg.version)) {
        issues.push("package.json 的 version 必须形如 2.2.0，通道由 CI 注入");
    }

    let manifest;
    let entry;
    try {
        manifest = await loadManifest();
        const entries = Array.isArray(manifest?.[channel]) ? manifest[channel] : [];
        const matches = entries.filter(item => item?.versionCode === appVersionCode);
        const apkUrl = matches[0]?.ori?.official;
        if (matches.length !== 1 || typeof apkUrl !== "string" || !apkUrl.trim()) {
            issues.push(`${channel}/${appVersionCode} 缺少唯一的 APK 条目或官方下载地址，请核对线上 version.json`);
        }
        if (matches.length === 1) {
            entry = matches[0];
            if (
                entry.ota != null &&
                (!Array.isArray(entry.ota) || entry.ota.some(item => !Number.isSafeInteger(item?.versionCode)))
            ) {
                issues.push(`${channel}/${appVersionCode} 的 OTA 列表包含无效的版本编号，请核对线上 version.json`);
            }
        }
    } catch (error) {
        issues.push(`无法读取 version.json：${error.message}`);
    }

    const recordedCommit = entry?.apkCommit;
    const hasRecordedCommit = recordedCommit != null && recordedCommit !== "";
    const apkCommit = resolveCommit(recordedCommit);
    if (hasRecordedCommit && !apkCommit) {
        issues.push(`${channel}/${appVersionCode} 已登记的 apkCommit 无效或无法读取，请核对该记录`);
    }
    const baseVariable = changeBaseVariable(process.env);
    const base = apkCommit || (baseVariable ? resolveCommit(process.env[baseVariable]) : null);
    if (entry && !hasRecordedCommit && !base) {
        issues.push(
            `${channel}/${appVersionCode} 是旧底包，无法读取本次变更的比较基线（${baseVariable ?? "需要 MR 或 push 流水线"}）`,
        );
    }
    if (base) checkChanges(pkg, base, issues);
    let addedDependencies = [];
    if (base) {
        try {
            addedDependencies = findAddedDependencies(pkg, entry, base);
        } catch (error) {
            issues.push(`无法比较 npm 依赖声明：${error.message}`);
        }
    }

    return {manifest, entry, appVersionCode, apkCommit, base, addedDependencies, issues};
}

function changeBaseVariable(env) {
    if (env.CI_PIPELINE_SOURCE === "merge_request_event") {
        return env.CI_MERGE_REQUEST_TARGET_BRANCH_SHA
            ? "CI_MERGE_REQUEST_TARGET_BRANCH_SHA"
            : "CI_MERGE_REQUEST_DIFF_BASE_SHA";
    }
    if (env.CI_PIPELINE_SOURCE === "push") return "CI_COMMIT_BEFORE_SHA";
    if (env.CI_PIPELINE_SOURCE === "parent_pipeline") return "OTA_PUSH_BEFORE_SHA";
    return null;
}

function resolveCommit(value) {
    if (typeof value !== "string" || !COMMIT_SHA.test(value)) return null;
    try {
        const resolved = git(["rev-parse", "--verify", `${value}^{commit}`]).trim();
        return resolved === value.toLowerCase() ? resolved : null;
    } catch {
        return null;
    }
}

// 只放行 versionName 去掉 beta 后缀，整份 Gradle 文件的其他内容必须一致。
function onlyRemovedGradleBetaSuffix(base, version) {
    try {
        const previous = git(["show", `${base}:${ANDROID_APP_GRADLE}`]);
        const current = git(["show", `HEAD:${ANDROID_APP_GRADLE}`]);
        const betaVersionName = /^([ \t]*versionName[ \t]+)(["'])(\d+\.\d+\.\d+)[ -]beta\2([ \t]*)$/im;
        const oldVersion = previous.match(betaVersionName)?.[3];
        return oldVersion === version && previous.replace(betaVersionName, "$1$2$3$2$4") === current;
    } catch {
        return false;
    }
}

function checkChanges(pkg, base, issues) {
    let changed;
    try {
        changed = git(["diff", "--no-renames", "--name-only", "-z", base, "HEAD", "--"]).split("\0").filter(Boolean);
    } catch (error) {
        issues.push(`无法比较 ${base} 与当前提交：${error.message}`);
        return;
    }

    const native = changed.filter(file => NATIVE_PATH.test(file));
    const gradleIndex = native.indexOf(ANDROID_APP_GRADLE);
    if (gradleIndex !== -1 && onlyRemovedGradleBetaSuffix(base, pkg.version)) {
        native.splice(gradleIndex, 1);
    }
    if (native.length) {
        issues.push(`检测到原生改动，OTA 可能存在兼容风险，建议改发完整 APK：\n${native.map(file => `      ${file}`).join("\n")}`);
    }

    const dependencyChanges = changed.filter(file => DEPENDENCY_PATH.test(file));
    if (changed.includes("package.json")) {
        try {
            const basePackage = JSON.parse(git(["show", `${base}:package.json`]));
            for (const field of PACKAGE_FIELDS) {
                if (!isDeepStrictEqual(basePackage[field], pkg[field])) dependencyChanges.push(`package.json#${field}`);
            }
            for (const script of INSTALL_SCRIPTS) {
                if (basePackage.scripts?.[script] !== pkg.scripts?.[script]) {
                    dependencyChanges.push(`package.json#scripts.${script}`);
                }
            }
        } catch (error) {
            issues.push(`无法检查底包的 package.json：${error.message}`);
        }
    }
    if (dependencyChanges.length) {
        issues.push(
            `检测到依赖改动，OTA 可能存在兼容风险，建议改发完整 APK：\n${dependencyChanges.map(file => `      ${file}`).join("\n")}`,
        );
    }
}

// 以上一次已发布 OTA 的依赖声明为准，供预检日志列出自上次发布后新增的依赖。
function findAddedDependencies(pkg, entry, base) {
    const ota = Array.isArray(entry?.ota) ? entry.ota : [];
    const latest = ota.reduce((max, item) => (item && (!max || item.versionCode > max.versionCode) ? item : max), null);
    const previousCommit = resolveCommit(latest?.commit) ?? base;
    const previous = JSON.parse(git(["show", `${previousCommit}:package.json`]));
    const names = value => NPM_DEPENDENCY_FIELDS.flatMap(field => Object.keys(value[field] ?? {}));
    const before = new Set(names(previous));
    return [...new Set(names(pkg))].filter(name => !before.has(name)).sort();
}
