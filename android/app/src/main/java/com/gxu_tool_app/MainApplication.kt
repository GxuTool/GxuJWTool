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
import java.security.MessageDigest
import java.security.NoSuchAlgorithmException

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
            val integrityFile = File(filesDir, "ota/$otaCode/index.android.bundle.integrity")
            if (!isLoadableOTABundle(bundleFile, integrityFile)) return clearInvalidOTAMarker(versionFile)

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

    /** 作用：严格读取 v1 完整性信息，返回期望的 SHA-256 与精确字节数，格式不符时返回 null。 */
    private fun readOtaIntegrity(integrityFile: File): OtaIntegrity? {
        if (!integrityFile.isFile || !integrityFile.canRead()) return null
        val fileLength = integrityFile.length()
        if (fileLength !in 69L..87L) return null
        val bytes = integrityFile.readBytes()
        if (bytes.size.toLong() != fileLength) return null
        if (bytes.any { it.toInt() !in 0x20..0x7E }) return null

        val content = bytes.toString(Charsets.US_ASCII)
        if (!content.startsWith("v1|") || content.length < 69 || content[67] != '|') return null
        val sha256 = content.substring(3, 67)
        val sizeText = content.substring(68)
        if (sha256.length != 64 || sha256.any { it !in '0'..'9' && it !in 'a'..'f' }) return null
        if (
            sizeText.isEmpty() ||
            sizeText.length > 19 ||
            sizeText[0] == '0' ||
            sizeText.any { it !in '0'..'9' }
        ) {
            return null
        }
        val size = sizeText.toLongOrNull() ?: return null
        if (size <= 0L) return null
        return OtaIntegrity(sha256, size)
    }

    /** 作用：先比对精确大小，再流式计算 SHA-256，验证 OTA bundle 完整性。 */
    private fun isLoadableOTABundle(bundleFile: File, integrityFile: File): Boolean {
        if (!bundleFile.isFile || !bundleFile.canRead()) return false
        val integrity = readOtaIntegrity(integrityFile) ?: return false
        if (bundleFile.length() != integrity.size) return false

        val digest = try {
            MessageDigest.getInstance("SHA-256")
        } catch (_: NoSuchAlgorithmException) {
            return false
        }
        var totalBytes = 0L
        val buffer = ByteArray(64 * 1024)
        bundleFile.inputStream().use { input ->
            var read = input.read(buffer)
            while (read >= 0) {
                digest.update(buffer, 0, read)
                totalBytes += read
                read = input.read(buffer)
            }
        }

        if (totalBytes != integrity.size) return false
        return digest.digest().toLowerHex() == integrity.sha256
    }

    /** 作用：将 SHA-256 摘要字节转换为小写十六进制字符串。 */
    private fun ByteArray.toLowerHex(): String {
        val digits = "0123456789abcdef"
        val result = CharArray(size * 2)
        for (index in indices) {
            val value = this[index].toInt() and 0xFF
            result[index * 2] = digits[value ushr 4]
            result[index * 2 + 1] = digits[value and 0x0F]
        }
        return result.concatToString()
    }

    private data class OtaIntegrity(val sha256: String, val size: Long)

    /** 作用：从 APK 自身的 versionName 推断渠道，必须与 JS 侧 getChannelFromVersionName 保持一致 */
    private fun apkChannel(): String =
        if (BuildConfig.VERSION_NAME.contains("beta", ignoreCase = true)) "beta" else "release"
}
