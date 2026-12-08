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

    /**
     * Rejects thin strokes and nearly solid HUD blocks before assigning a heading.
     * A compact, elongated filled component is only a better arrow-shaped candidate,
     * never proof that the game player marker was identified.
     */
    internal fun shapeConfidence(area: Int, width: Int, height: Int, centerPenalty: Int): Int? {
        if (area <= 0 || width <= 0 || height <= 0 || centerPenalty < 0) return null
        val elongation = max(width, height).toDouble() / max(1, min(width, height))
        val fillRatio = area.toDouble() / (width * height)
        if (elongation < 1.30 || fillRatio !in 0.18..0.78) return null
        val elongationScore = ((elongation - 1.0) * 45.0).toInt().coerceAtMost(40)
        val fillScore = (20.0 - kotlin.math.abs(fillRatio - 0.48) * 45.0).toInt().coerceAtLeast(0)
        return (25 + elongationScore + fillScore - centerPenalty).coerceIn(0, 100)
    }

    /**
     * Finds a pointed end from the component's width profile along its principal axis.
     * Symmetric blobs, bars and rectangles have no reliable tip and are rejected.
     */
    internal fun arrowHeading(points: List<Int>, gridW: Int, cx: Double, cy: Double): Double? {
        if (points.size < 6 || gridW <= 0) return null
        var xx = 0.0
        var yy = 0.0
        var xy = 0.0
        for (index in points) {
            val dx = index % gridW - cx
            val dy = index / gridW - cy
            xx += dx * dx
            yy += dy * dy
            xy += dx * dy
        }
        val axis = 0.5 * atan2(2.0 * xy, xx - yy)
        val ux = kotlin.math.cos(axis)
        val uy = kotlin.math.sin(axis)
        val vx = -uy
        val vy = ux
        val projected = points.map { index ->
            val dx = index % gridW - cx
            val dy = index / gridW - cy
            Triple(dx * ux + dy * uy, dx * vx + dy * vy, index)
        }
        val minP = projected.minOf { it.first }
        val maxP = projected.maxOf { it.first }
        if (maxP - minP < 2.5) return null
        val bins = Array(5) { mutableListOf<Double>() }
        for ((along, across, _) in projected) {
            val bin = (((along - minP) / (maxP - minP)) * 5.0).toInt().coerceIn(0, 4)
            bins[bin].add(across)
        }
        if (bins.any { it.size < 1 }) return null
        val widths = bins.map { (it.maxOrNull()!! - it.minOrNull()!!) + 1.0 }
        val leftTip = widths[0] <= widths[1] * 0.72 &&
            widths[1] <= widths[2] * 1.20 && widths[0] <= widths[4] * 0.62
        val rightTip = widths[4] <= widths[3] * 0.72 &&
            widths[3] <= widths[2] * 1.20 && widths[4] <= widths[0] * 0.62
        if (leftTip == rightTip) return null
        val sign = if (leftTip) -1.0 else 1.0
        return headingDegrees(sign * ux, sign * uy)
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
            val points = ArrayList<Int>()
            var minX = gridW
            var maxX = 0
            var minY = gridH
            var maxY = 0
            while (head < tail) {
                val index = queue[head++]
                val x = index % gridW
                val y = index / gridW
                points.add(index)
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
            val area = points.size
            if (area !in 4..90) continue
            val cx = sumX / area
            val cy = sumY / area
            val width = maxX - minX + 1
            val height = maxY - minY + 1
            val centerDistance = sqrt((cx - centerX) * (cx - centerX) + (cy - centerY) * (cy - centerY))
            val centerPenalty = (centerDistance / searchRadius * 25.0).toInt()
            val confidence = shapeConfidence(area, width, height, centerPenalty) ?: continue

            val heading = arrowHeading(points, gridW, cx, cy) ?: continue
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
