package com.gxu_tool_app

import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule

/**
 * 本次启动实际加载的 OTA 信息，由 MainApplication 在创建 ReactHost 前写入。
 * 0 / 空串表示加载的是 APK 内置 bundle。
 */
object OtaRuntimeState {
    @Volatile
    var runningCode: Long = 0

    @Volatile
    var runningVersionName: String = ""

    @Volatile
    var pendingCode: Long = 0
}

/**
 * 作用：把原生层实际加载的 OTA 信息暴露给 JS，供设置页显示“当前真正运行的代码版本”。
 * 出参（常量）：runningOtaCode / runningOtaName / pendingOtaCode。
 * 修改注意：APK 版本号统一用 react-native-device-info 读取，这里不要重复提供，避免出现两个真值来源。
 */
class AppInfoModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    override fun getName(): String = "AppInfoModule"

    override fun getConstants(): MutableMap<String, Any> {
        val constants = HashMap<String, Any>()
        constants["runningOtaCode"] = OtaRuntimeState.runningCode.toDouble()
        constants["runningOtaName"] = OtaRuntimeState.runningVersionName
        constants["pendingOtaCode"] = OtaRuntimeState.pendingCode.toDouble()
        return constants
    }
}
