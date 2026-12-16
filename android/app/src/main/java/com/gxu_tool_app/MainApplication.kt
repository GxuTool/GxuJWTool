package com.gxu_tool_app

import android.app.Application
import com.facebook.react.PackageList
import com.facebook.react.ReactApplication
import com.facebook.react.ReactHost
import com.facebook.react.ReactNativeApplicationEntryPoint.loadReactNative
import com.facebook.react.defaults.DefaultReactHost.getDefaultReactHost
import com.gxu_tool_app.widget.WidgetRefreshPackage
import java.io.File
import java.io.IOException
import java.io.RandomAccessFile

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
        val versionFile = File(filesDir, "ota_version")
        return try {
            if (!versionFile.isFile || !versionFile.canRead()) return clearInvalidOTAMarker(versionFile)
            val content = versionFile.readText().trim()
            // 格式: "otaVersionCode|appVersionCode|channel|versionName"
            val parts = content.split("|")
            if (parts.size != 4) return clearInvalidOTAMarker(versionFile)
            val otaCode = parts[0].toLongOrNull()
            val savedAppVersion = parts[1].toIntOrNull()
            val savedChannel = parts[2]
            val versionName = parts[3]
            if (
                otaCode == null ||
                otaCode !in 1L..9_007_199_254_740_991L || // OTA 版本号还要传回 JS，必须能精确表示
                savedAppVersion != BuildConfig.VERSION_CODE ||
                savedChannel != apkChannel() ||
                versionName.isBlank()
            ) {
                return clearInvalidOTAMarker(versionFile)
            }
            val bundleFile = File(filesDir, "ota/$otaCode/index.android.bundle")
            if (!isLoadableOTABundle(bundleFile)) return clearInvalidOTAMarker(versionFile)

            OtaRuntimeState.runningCode = otaCode
            OtaRuntimeState.runningVersionName = versionName
            OtaRuntimeState.pendingCode = otaCode
            bundleFile.absolutePath
        } catch (_: IOException) {
            clearInvalidOTAMarker(versionFile)
        } catch (_: SecurityException) {
            clearInvalidOTAMarker(versionFile)
        }
    }

    /** 作用：清理失效的 OTA 启动标记，返回 null 让 React Native 加载 APK 内置 bundle。 */
    private fun clearInvalidOTAMarker(versionFile: File): String? {
        try {
            versionFile.delete()
        } catch (_: SecurityException) {
            // 标记无法删除时，本次启动仍回退到内置 bundle。
        }
        return null
    }

    /** 作用：只检查少量文件头，拦截空 bundle 和常见的下载错误页。 */
    private fun isLoadableOTABundle(bundleFile: File): Boolean {
        if (!bundleFile.isFile || !bundleFile.canRead()) return false
        val header = RandomAccessFile(bundleFile, "r").use { file ->
            val bytes = ByteArray(minOf(file.length(), 1024L).toInt())
            file.readFully(bytes)
            bytes.toString(Charsets.UTF_8).trim { it.isWhitespace() || it == '\uFEFF' }
        }
        if (
            header.isEmpty() ||
            header.startsWith("<") ||
            header.equals("Not Found", ignoreCase = true) ||
            header.equals("404 Not Found", ignoreCase = true) ||
            header.equals("Access Denied", ignoreCase = true)
        ) {
            return false
        }
        val isArray = header.startsWith("[")
        val jsonHeader = if (isArray) header.substring(1).trimStart() else header
        if (isArray && jsonHeader == "]") return false

        // JSON 对象和对象数组以带双引号的键开头，普通 JS 代码块和数组表达式仍可加载。
        return !jsonHeader.startsWith("{") || !Regex("""^\{\s*"(?:[^"\\]|\\.)*"\s*:""").containsMatchIn(jsonHeader)
    }

    /** 作用：从 APK 自身的 versionName 推断渠道，必须与 JS 侧 getChannelFromVersionName 保持一致 */
    private fun apkChannel(): String =
        if (BuildConfig.VERSION_NAME.contains("beta", ignoreCase = true)) "beta" else "release"
}
