package com.nova.deltaassistant

import android.content.Context
import java.io.IOException
import java.io.InputStream
import java.security.MessageDigest

internal fun isSafeCanonicalMapAssetPath(path: String): Boolean {
    if (!path.startsWith("maps/") || path.contains('\\\\')) return false
    val segments = path.split('/')
    return segments.size >= 2 && segments.all { it.isNotBlank() && it != "." && it != ".." }
}

internal fun calculateMapAssetSha256(input: InputStream): String {
    val digest = MessageDigest.getInstance("SHA-256")
    val buffer = ByteArray(DEFAULT_BUFFER_SIZE)
    while (true) {
        val count = input.read(buffer)
        if (count < 0) break
        digest.update(buffer, 0, count)
    }
    return digest.digest().joinToString("") { byte -> "%02x".format(byte.toInt() and 0xff) }
}

enum class MapAssetFingerprintStatus {
    NOT_CONFIGURED,
    INVALID_CONFIGURATION,
    ASSET_MISSING,
    MATCH,
    MISMATCH
}

data class MapAssetFingerprintResult(
    val status: MapAssetFingerprintStatus,
    val assetFile: String?,
    val expectedSha256: String?,
    val actualSha256: String?
) {
    val isVerified: Boolean get() = status == MapAssetFingerprintStatus.MATCH
}

/**
 * Verifies that coordinates are tied to the exact canonical map image.
 * A missing or mismatched asset must never be treated as calibrated.
 */
class MapAssetFingerprint(private val context: Context) {

    fun verify(assetFile: String?, expectedSha256: String?): MapAssetFingerprintResult {
        if (assetFile.isNullOrBlank() || assetFile == "UNKNOWN" ||
            expectedSha256.isNullOrBlank()) {
            return result(MapAssetFingerprintStatus.NOT_CONFIGURED, assetFile, expectedSha256)
        }

        if (!isSafeCanonicalMapAssetPath(assetFile) || !expectedSha256.matches(Regex("^[0-9a-fA-F]{64}$"))) {
            return result(MapAssetFingerprintStatus.INVALID_CONFIGURATION, assetFile, expectedSha256)
        }

        val actual = try {
            context.assets.open(assetFile).use(::calculateMapAssetSha256)
        } catch (_: IOException) {
            return result(MapAssetFingerprintStatus.ASSET_MISSING, assetFile, expectedSha256)
        }

        val status = if (actual.equals(expectedSha256, ignoreCase = true)) {
            MapAssetFingerprintStatus.MATCH
        } else {
            MapAssetFingerprintStatus.MISMATCH
        }
        return MapAssetFingerprintResult(status, assetFile, expectedSha256.lowercase(), actual)
    }

    private fun result(
        status: MapAssetFingerprintStatus,
        assetFile: String?,
        expectedSha256: String?
    ) = MapAssetFingerprintResult(status, assetFile, expectedSha256, null)
}
