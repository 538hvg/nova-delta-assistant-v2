package com.nova.deltaassistant

import android.graphics.Bitmap
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.sin

/**
 * Conservative visual probe for a circular minimap-like HUD element.
 * It reports a candidate crop only; it never claims player coordinates.
 */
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

    fun detect(bitmap: Bitmap, preferredRegion: String = "自动"): MinimapCandidate? {
        if (bitmap.width < 240 || bitmap.height < 240) return null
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


/**
 * Requires the same minimap crop to be observed repeatedly before it is used
 * for marker detection. A one-frame circular HUD false positive is not enough.
 */
class MinimapStabilityTracker(
    private val confirmationsRequired: Int = 2,
    private val minimumConfidence: Int = 28
) {
    private val samples = ArrayDeque<MinimapCandidate>()

    init {
        require(confirmationsRequired in 2..5)
        require(minimumConfidence in 1..100)
    }

    @Synchronized
    fun update(candidate: MinimapCandidate?): MinimapCandidate? {
        if (candidate == null || !candidate.isValid() || candidate.confidence < minimumConfidence) {
            samples.clear()
            return null
        }
        val previous = samples.lastOrNull()
        if (previous != null &&
            (previous.corner != candidate.corner ||
                kotlin.math.abs(previous.left - candidate.left) > 0.025 ||
                kotlin.math.abs(previous.top - candidate.top) > 0.025 ||
                kotlin.math.abs(previous.right - candidate.right) > 0.025 ||
                kotlin.math.abs(previous.bottom - candidate.bottom) > 0.025)
        ) {
            samples.clear()
        }
        samples.addLast(candidate)
        while (samples.size > confirmationsRequired) samples.removeFirst()
        if (samples.size < confirmationsRequired) return null
        val count = samples.size.toDouble()
        return MinimapCandidate(
            corner = candidate.corner,
            left = samples.sumOf { it.left } / count,
            top = samples.sumOf { it.top } / count,
            right = samples.sumOf { it.right } / count,
            bottom = samples.sumOf { it.bottom } / count,
            confidence = samples.sumOf { it.confidence } / samples.size
        )
    }

    private fun MinimapCandidate.isValid(): Boolean =
        corner.isNotBlank() &&
            left.isFinite() && top.isFinite() && right.isFinite() && bottom.isFinite() &&
            left >= 0.0 && top >= 0.0 && right <= 1.0 && bottom <= 1.0 &&
            left < right && top < bottom &&
            confidence in 1..100

    @Synchronized
    fun reset() {
        samples.clear()
    }
}
