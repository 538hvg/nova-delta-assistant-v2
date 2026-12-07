package com.nova.deltaassistant

import android.graphics.Bitmap
import kotlin.math.atan2
import kotlin.math.max
import kotlin.math.min
import kotlin.math.sqrt

/** Candidate bright, compact marker near the centre of a detected minimap crop. */
data class PlayerMarkerCandidate(
    val x: Double,
    val y: Double,
    val headingDegrees: Double,
    val confidence: Int,
    val area: Int
)

/**
 * Looks only for visible high-luminance marker shapes in the minimap centre.
 * The result is explicitly a visual candidate, not a confirmed player icon.
 */
object PlayerMarkerProbe {
    internal fun headingDegrees(dx: Double, dy: Double): Double =
        (Math.toDegrees(atan2(dy, dx)) + 360.0) % 360.0

    /** Rejects bright blobs that do not resemble a compact, centered direction marker. */
    internal fun markerShapeConfidence(
        area: Int,
        boundsWidth: Int,
        boundsHeight: Int,
        centerDistance: Double,
        searchRadius: Double
    ): Int? {
        if (area !in 4..90 || boundsWidth <= 0 || boundsHeight <= 0 ||
            !centerDistance.isFinite() || !searchRadius.isFinite() || searchRadius <= 0.0
        ) return null
        val shortSide = min(boundsWidth, boundsHeight)
        val elongation = max(boundsWidth, boundsHeight).toDouble() / shortSide
        val fillRatio = area.toDouble() / (boundsWidth * boundsHeight)
        if (elongation < 1.12 || elongation > 4.5) return null
        if (fillRatio !in 0.12..0.92) return null
        if (centerDistance > searchRadius * 0.72) return null

        val centerPenalty = (centerDistance / searchRadius * 30.0).toInt()
        val shapeScore = ((elongation - 1.0) * 35.0).toInt().coerceAtMost(45)
        val fillScore = when {
            fillRatio in 0.28..0.68 -> 20
            fillRatio in 0.20..0.80 -> 12
            else -> 4
        }
        val areaScore = if (area in 8..45) 30 else 15
        return (shapeScore + fillScore + areaScore - centerPenalty).coerceIn(0, 100)
    }

    fun detect(bitmap: Bitmap, crop: MinimapCandidate): PlayerMarkerCandidate? {
        val left = (crop.left * bitmap.width).toInt().coerceIn(0, bitmap.width - 1)
        val top = (crop.top * bitmap.height).toInt().coerceIn(0, bitmap.height - 1)
        val right = (crop.right * bitmap.width).toInt().coerceIn(left + 1, bitmap.width)
        val bottom = (crop.bottom * bitmap.height).toInt().coerceIn(top + 1, bitmap.height)
        val side = min(right - left, bottom - top)
        if (side < 100) return null

        val step = 2
        val gridW = (right - left + step - 1) / step
        val gridH = (bottom - top + step - 1) / step
        val mask = BooleanArray(gridW * gridH)
        val centerX = gridW / 2.0
        val centerY = gridH / 2.0
        val searchRadius = min(gridW, gridH) * 0.19

        for (gy in 0 until gridH) for (gx in 0 until gridW) {
            val dx = gx - centerX
            val dy = gy - centerY
            if (dx * dx + dy * dy > searchRadius * searchRadius) continue
            val color = bitmap.getPixel(
                (left + gx * step).coerceAtMost(right - 1),
                (top + gy * step).coerceAtMost(bottom - 1)
            )
            val r = (color shr 16) and 0xff
            val g = (color shr 8) and 0xff
            val b = color and 0xff
            val hi = max(r, max(g, b))
            val lo = min(r, min(g, b))
            mask[gy * gridW + gx] = hi >= 218 && lo >= 168 && hi - lo <= 82
        }

        val visited = BooleanArray(mask.size)
        var best: PlayerMarkerCandidate? = null
        val queue = IntArray(mask.size)
        for (start in mask.indices) {
            if (!mask[start] || visited[start]) continue
            var head = 0
            var tail = 0
            queue[tail++] = start
            visited[start] = true
            var sumX = 0.0
            var sumY = 0.0
            var minX = gridW
            var maxX = 0
            var minY = gridH
            var maxY = 0
            while (head < tail) {
                val index = queue[head++]
                val x = index % gridW
                val y = index / gridW
                sumX += x
                sumY += y
                minX = min(minX, x); maxX = max(maxX, x)
                minY = min(minY, y); maxY = max(maxY, y)
                for (oy in -1..1) for (ox in -1..1) {
                    if (ox == 0 && oy == 0) continue
                    val nx = x + ox
                    val ny = y + oy
                    if (nx !in 0 until gridW || ny !in 0 until gridH) continue
                    val ni = ny * gridW + nx
                    if (mask[ni] && !visited[ni]) {
                        visited[ni] = true
                        queue[tail++] = ni
                    }
                }
            }
            val area = tail
            if (area !in 4..90) continue
            val cx = sumX / area
            val cy = sumY / area
            val width = maxX - minX + 1
            val height = maxY - minY + 1
            val centerDistance = sqrt((cx - centerX) * (cx - centerX) + (cy - centerY) * (cy - centerY))
            val confidence = markerShapeConfidence(area, width, height, centerDistance, searchRadius)
                ?: continue

            var tip = -1
            var maxTipDistance = -1.0
            for (i in 0 until tail) {
                val index = queue[i]
                val dx = (index % gridW) - cx
                val dy = (index / gridW) - cy
                val distance = dx * dx + dy * dy
                if (distance > maxTipDistance) {
                    maxTipDistance = distance
                    tip = index
                }
            }
            if (tip < 0) continue
            val tipX = (tip % gridW) - cx
            val tipY = (tip / gridW) - cy
            val heading = headingDegrees(tipX, tipY)
            val candidate = PlayerMarkerCandidate(
                x = (left + cx * step) / bitmap.width,
                y = (top + cy * step) / bitmap.height,
                headingDegrees = heading,
                confidence = confidence,
                area = area
            )
            if (best == null || candidate.confidence > best.confidence) best = candidate
        }
        return best?.takeIf { it.confidence >= 25 }
    }
}
