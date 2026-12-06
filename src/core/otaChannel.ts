import PackageJSON from "@/../package.json";
import {apkVersionName, hasApkVersionInfo} from "./appInfo";

export type OtaChannel = "beta" | "release";

// CI 的 OTA bundle 入口会在加载 App 前注入通道，APK 内置 bundle 没有这个值。
const bundleGlobals = globalThis as typeof globalThis & {__GXU_OTA_CHANNEL__?: OtaChannel};

/** 作用：从版本名推断 OTA 渠道（忽略大小写，含 beta 即测试渠道） */
export function getChannelFromVersionName(versionName: string): OtaChannel {
    return versionName.toLowerCase().includes("beta") ? "beta" : "release";
}

/**
 * 当前生效的 OTA 渠道。
 * 优先用已安装 APK 的 versionName 判断（唯一可信来源，避免打包期 package.json 写错导致误判）；
 * 旧 APK 没有 device-info 时，退回 bundle 注入值，再退回 package.json.version。
 */
export const otaChannel: OtaChannel = hasApkVersionInfo
    ? getChannelFromVersionName(apkVersionName)
    : (bundleGlobals.__GXU_OTA_CHANNEL__ ?? getChannelFromVersionName(PackageJSON.version));
