package com.nova.deltaassistant

import android.graphics.Bitmap
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.sin

/**
 * Conservative visual probe for a circular minimap-like HUD element.
 * It reports a candidate crop only; it never claims player coordinates.
 */
data class MinimapPixelRect(
    val left: Int,
    val top: Int,
    val right: Int,
    val bottom: Int
) {
    val width: Int get() = right - left
    val height: Int get() = bottom - top
}

data class MinimapCropProfile(
    val left: Double,
    val top: Double,
    val size: Double
) {
    init {
        require(left.isFinite() && top.isFinite() && size.isFinite())
        require(size in 0.22..0.45)
        require(left >= 0.0 && top >= 0.0 && left + size <= 1.0 && top + size <= 1.0)
    }

    /** Converts the normalized square profile to bounded pixels on any screen aspect ratio. */
    fun toPixelRect(bitmapWidth: Int, bitmapHeight: Int): MinimapPixelRect {
        require(bitmapWidth > 0 && bitmapHeight > 0)
        val side = (size * minOf(bitmapWidth, bitmapHeight)).toInt().coerceAtLeast(1)
        val x = (left * bitmapWidth).toInt()
        val y = (top * bitmapHeight).toInt()
        require(x >= 0 && y >= 0 && x + side <= bitmapWidth && y + side <= bitmapHeight) {
            "Calibrated minimap crop exceeds the captured frame"
        }
        return MinimapPixelRect(x, y, x + side, y + side)
    }
}

data class MinimapCandidate(
    val corner: String,
    val left: Double,
    val top: Double,
    val right: Double,
    val bottom: Double,
    val confidence: Int
)

object MinimapProbe {
    private data class Region(val name: String, val left: Double, val top: Double)

    fun detect(
        bitmap: Bitmap,
        preferredRegion: String = "自动",
        customCrop: MinimapCropProfile? = null
    ): MinimapCandidate? {
        if (bitmap.width < 240 || bitmap.height < 240) return null
        customCrop?.let { crop ->
            val rect = runCatching { crop.toPixelRect(bitmap.width, bitmap.height) }.getOrNull()
                ?: return null
            return score(bitmap, "手动校准", rect.left, rect.top, rect.width, rect.height)
                ?.takeIf { it.confidence >= 18 }
        }
        val size = 0.34
        val starts = listOf(0.0, 0.33, 1.0 - size)
        val labels = listOf("左", "中", "右")
        val rows = listOf("上", "中", "下")
        val regions = buildList {
            for (row in starts.indices) for (column in starts.indices) {
                val label = if (row == 1 && column == 1) "屏幕中央" else rows[row] + labels[column]
                add(Region(label, starts[column], starts[row]))
            }
        }
        val candidates = if (preferredRegion == "自动") regions else regions.filter { it.name == preferredRegion }
        return candidates.mapNotNull { region ->
            val left = (region.left * bitmap.width).toInt()
            val top = (region.top * bitmap.height).toInt()
            val width = (size * bitmap.width).toInt()
            val height = (size * bitmap.height).toInt()
            score(bitmap, region.name, left, top, width, height)
        }.maxByOrNull { it.confidence }?.takeIf { it.confidence >= 18 }
    }

    private fun score(bitmap: Bitmap, name: String, left: Int, top: Int, width: Int, height: Int): MinimapCandidate? {
        val side = minOf(width, height)
        if (side < 120) return null
        val cx = left + width / 2
        val cy = top + height / 2
        val radius = side * 0.43
        var edgeHits = 0
        var samples = 0
        var innerTexture = 0L
        var outerTexture = 0L
        val n = 96
        for (i in 0 until n) {
            val angle = 2.0 * Math.PI * i / n
            val x = (cx + cos(angle) * radius).toInt().coerceIn(1, bitmap.width - 2)
            val y = (cy + sin(angle) * radius).toInt().coerceIn(1, bitmap.height - 2)
            val gx = abs(luma(bitmap.getPixel(x + 1, y)) - luma(bitmap.getPixel(x - 1, y)))
            val gy = abs(luma(bitmap.getPixel(x, y + 1)) - luma(bitmap.getPixel(x, y - 1)))
            if (gx + gy > 34) edgeHits++
            val ix = (cx + cos(angle) * radius * 0.82).toInt().coerceIn(1, bitmap.width - 2)
            val iy = (cy + sin(angle) * radius * 0.82).toInt().coerceIn(1, bitmap.height - 2)
            val ox = (cx + cos(angle) * radius * 1.08).toInt().coerceIn(1, bitmap.width - 2)
            val oy = (cy + sin(angle) * radius * 1.08).toInt().coerceIn(1, bitmap.height - 2)
            innerTexture += abs(luma(bitmap.getPixel(ix + 1, iy)) - luma(bitmap.getPixel(ix - 1, iy)))
            outerTexture += abs(luma(bitmap.getPixel(ox + 1, oy)) - luma(bitmap.getPixel(ox - 1, oy)))
            samples++
        }
        if (samples == 0) return null
        val edgeRatio = edgeHits.toDouble() / samples
        val textureContrast = (innerTexture - outerTexture).toDouble() / (samples * 255.0)
        val confidence = ((edgeRatio * 70.0) + (textureContrast.coerceAtLeast(0.0) * 100.0))
            .toInt().coerceIn(0, 100)
        return MinimapCandidate(
            name,
            left.toDouble() / bitmap.width,
            top.toDouble() / bitmap.height,
            (left + width).toDouble() / bitmap.width,
            (top + height).toDouble() / bitmap.height,
            confidence
        )
    }

    private fun luma(color: Int): Int =
        (((color shr 16) and 0xff) * 299 + ((color shr 8) and 0xff) * 587 + (color and 0xff) * 114) / 1000
}
