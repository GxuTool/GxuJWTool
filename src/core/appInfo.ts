import {NativeModules} from "react-native";
import PackageJSON from "@/../package.json";

type AppInfoModule = {
    runningOtaCode?: number;
    runningOtaName?: string;
    pendingOtaCode?: number;
};

type DeviceInfoApi = typeof import("react-native-device-info");

const nativeAppInfo = NativeModules.AppInfoModule as AppInfoModule | undefined;

/**
 * 作用：按需加载 device-info。
 * 修改注意：react-native-device-info 在 import 阶段发现原生模块缺失会直接 throw，
 * 新 OTA bundle 跑到旧 APK 上会白屏，所以必须用 require 包在 try/catch 里。
 */
function loadDeviceInfo(): DeviceInfoApi | null {
    try {
        return require("react-native-device-info") as DeviceInfoApi;
    } catch {
        return null;
    }
}

const deviceInfo = loadDeviceInfo();

/** 作用：读取 APK 真实 versionName（device-info 同步接口）；旧 APK 没内置该模块时返回空串 */
function readApkVersionName(): string {
    try {
        const version = deviceInfo?.getVersion();
        return version && version !== "unknown" ? version : "";
    } catch {
        return "";
    }
}

/** 作用：读取 APK 真实 versionCode；读不到时返回 0，由调用方回退 */
function readApkVersionCode(): number {
    try {
        const code = Number(deviceInfo?.getBuildNumber());
        return Number.isFinite(code) && code > 0 ? code : 0;
    } catch {
        return 0;
    }
}

const deviceVersionName = readApkVersionName();
const deviceVersionCode = readApkVersionCode();

/** 作用：原生是否提供了 APK 真实版本；旧 APK 上为 false，只能回退到打包期 package.json */
export const hasApkVersionInfo = deviceVersionName.length > 0;

/**
 * 作用：已安装 APK 的真实 versionName。
 * 修改注意：OTA 渠道判断必须基于这个值，不要换回打包期 package.json。
 */
export const apkVersionName: string = deviceVersionName || PackageJSON.version;

/** 作用：已安装 APK 的真实 versionCode；原生不可用时回退到 package.json.versionCode */
export const apkVersionCode: number = deviceVersionCode || PackageJSON.versionCode;

/** 作用：确认原生提供了两个 OTA 状态字段，供清理逻辑区分旧 APK 和失效标记。 */
export const hasNativeOtaState =
    typeof nativeAppInfo?.runningOtaCode === "number" && typeof nativeAppInfo?.pendingOtaCode === "number";

/** 作用：本次启动实际加载的 OTA code，0 表示运行的是 APK 内置 bundle */
export const runningOtaCode: number = nativeAppInfo?.runningOtaCode ?? 0;

/** 作用：本次启动实际加载的 OTA 版本名，空串表示运行的是 APK 内置 bundle */
export const runningOtaName: string = nativeAppInfo?.runningOtaName ?? "";

/** 作用：启动时原生识别到的有效 OTA 标记 code，0 表示标记缺失或已失效 */
export const pendingOtaCode: number = nativeAppInfo?.pendingOtaCode ?? 0;
