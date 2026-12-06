package com.gxu_tool_app

import android.app.Application
import com.facebook.react.PackageList
import com.facebook.react.ReactApplication
import com.facebook.react.ReactHost
import com.facebook.react.ReactNativeApplicationEntryPoint.loadReactNative
import com.facebook.react.defaults.DefaultReactHost.getDefaultReactHost
import com.gxu_tool_app.widget.WidgetRefreshPackage
import java.io.File

class MainApplication : Application(), ReactApplication {

    override val reactHost: ReactHost by lazy {
        getDefaultReactHost(
            context = applicationContext,
            packageList =
                PackageList(this).packages.apply {
                    add(OpenWithPackage())
                    add(WidgetRefreshPackage())
                    add(AppInfoPackage())
                },
            jsBundleFilePath = getOTABundlePath(),
        )
    }

    override fun onCreate() {
        super.onCreate()
        loadReactNative(this)
    }

    private fun getOTABundlePath(): String? {
        return try {
            val versionFile = File(filesDir, "ota_version")
            if (!versionFile.exists()) return null
            val content = versionFile.readText().trim()
            // 格式: "otaVersionCode|appVersionCode|channel|versionName"
            val parts = content.split("|")
            if (parts.size != 4) {
                // 旧格式（无渠道/版本名）或损坏文件，视为失效 OTA，清理标记文件
                versionFile.delete()
                return null
            }
            val otaCode = parts[0].toLongOrNull()
            val savedAppVersion = parts[1].toIntOrNull()
            val savedChannel = parts[2]
            val versionName = parts[3]
            val bundleFile = otaCode?.let { File(filesDir, "ota/$it/index.android.bundle") }
            if (
                otaCode == null ||
                savedAppVersion != BuildConfig.VERSION_CODE ||
                savedChannel != apkChannel() ||
                bundleFile == null ||
                !bundleFile.exists()
            ) {
                // OTA 属于旧版本 App / 其他渠道（如正式包装了 beta OTA）/ bundle 丢失，不加载并清理标记
                versionFile.delete()
                return null
            }
            OtaRuntimeState.runningCode = otaCode
            OtaRuntimeState.runningVersionName = versionName
            OtaRuntimeState.pendingCode = otaCode
            bundleFile.absolutePath
        } catch (e: Exception) {
            null
        }
    }

    /** 作用：从 APK 自身的 versionName 推断渠道，必须与 JS 侧 getChannelFromVersionName 保持一致 */
    private fun apkChannel(): String =
        if (BuildConfig.VERSION_NAME.contains("beta", ignoreCase = true)) "beta" else "release"
}
