package com.nova.deltaassistant

/** Pure sizing policy for the screen-analysis virtual display. */
data class CaptureSize(val width: Int, val height: Int)

object CaptureSizing {
    const val MAX_LONG_EDGE = 1600

    fun fitWithin(width: Int, height: Int, maxLongEdge: Int = MAX_LONG_EDGE): CaptureSize {
        require(width > 0 && height > 0) { "Display dimensions must be positive" }
        require(maxLongEdge > 0) { "Maximum capture edge must be positive" }
        val scale = minOf(1.0, maxLongEdge.toDouble() / maxOf(width, height))
        return CaptureSize(
            width = (width * scale).toInt().coerceAtLeast(1),
            height = (height * scale).toInt().coerceAtLeast(1)
        )
    }
}
