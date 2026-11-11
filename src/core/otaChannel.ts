type OtaChannel = "beta" | "release";

// CI 的 bundle 入口会在加载 App 前设置通道，普通本地构建默认走正式通道。
const bundleGlobals = globalThis as typeof globalThis & {__GXU_OTA_CHANNEL__?: OtaChannel};

export const otaChannel: OtaChannel = bundleGlobals.__GXU_OTA_CHANNEL__ ?? "release";
