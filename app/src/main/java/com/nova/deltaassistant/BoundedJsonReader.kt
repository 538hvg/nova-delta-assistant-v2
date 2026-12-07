package com.nova.deltaassistant

import java.io.ByteArrayOutputStream
import java.io.InputStream

/**
 * Reads untrusted map JSON with a strict byte ceiling before decoding/parsing it.
 * The limit is applied to bytes, not characters, so multi-byte UTF-8 cannot bypass it.
 */
object BoundedJsonReader {
    const val DEFAULT_MAX_BYTES: Int = 5 * 1024 * 1024

    fun read(input: InputStream, maxBytes: Int = DEFAULT_MAX_BYTES): String {
        require(maxBytes > 0) { "maxBytes must be positive" }
        val output = ByteArrayOutputStream(minOf(maxBytes, 8 * 1024))
        val buffer = ByteArray(8 * 1024)
        var total = 0

        while (true) {
            val count = input.read(buffer)
            if (count < 0) break
            if (count == 0) {
                // InputStream implementations may legally make no progress on a bulk read.
                // Fall back to a single-byte read so a broken stream cannot spin forever.
                val single = input.read()
                if (single < 0) break
                require(total < maxBytes) { "地图 JSON 文件过大（最大 5 MiB）" }
                output.write(single)
                total++
                continue
            }
            require(count <= maxBytes - total) { "地图 JSON 文件过大（最大 5 MiB）" }
            output.write(buffer, 0, count)
            total += count
        }
        return output.toByteArray().toString(Charsets.UTF_8)
    }
}
