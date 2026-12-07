package com.nova.deltaassistant

import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Path
import android.view.View
import kotlin.math.min

/**
 * Transparent, non-interactive HUD layer. It draws a direction arrow only after
 * the navigation pipeline supplies a calibrated relative bearing with sufficient
 * confidence. It deliberately draws nothing for guessed or missing directions.
 */
class NavigationOverlayView(context: Context) : View(context) {
    private val fillPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = Color.rgb(255, 48, 48)
        style = Paint.Style.FILL
    }
    private val outlinePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = Color.argb(220, 25, 12, 12)
        style = Paint.Style.STROKE
        strokeWidth = dp(4f)
        strokeJoin = Paint.Join.ROUND
        strokeCap = Paint.Cap.ROUND
    }
    private val textPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = Color.WHITE
        textSize = dp(13f)
        textAlign = Paint.Align.CENTER
        setShadowLayer(dp(3f), 0f, dp(1f), Color.BLACK)
    }
    private var bearingDegrees: Float? = null
    private var targetLabel: String = ""
    private var confidence: Int = 0

    fun setNavigationHint(bearing: Double?, target: String, confidence: Int) {
        val safeBearing = bearing
            ?.takeIf { it.isFinite() && confidence >= 70 }
            ?.let { ((it % 360.0 + 360.0) % 360.0).toFloat() }
        val safeLabel = target.take(24)
        if (bearingDegrees == safeBearing && targetLabel == safeLabel && this.confidence == confidence) return
        bearingDegrees = safeBearing
        targetLabel = safeLabel
        this.confidence = confidence.coerceIn(0, 100)
        invalidate()
    }

    override fun onDraw(canvas: Canvas) {
        super.onDraw(canvas)
        val bearing = bearingDegrees ?: return
        if (width <= 0 || height <= 0) return

        // Keep the indicator in the lower HUD area, away from the central reticle.
        val centerX = width * 0.5f
        val centerY = height * 0.78f
        val scale = min(width, height).coerceAtMost(dp(900f)) / 900f
        val halfWidth = dp(19f) * scale.coerceAtLeast(0.72f)
        val arrowHeight = dp(43f) * scale.coerceAtLeast(0.72f)
        val path = Path().apply {
            moveTo(centerX, centerY - arrowHeight)
            lineTo(centerX + halfWidth, centerY + arrowHeight * 0.62f)
            lineTo(centerX, centerY + arrowHeight * 0.25f)
            lineTo(centerX - halfWidth, centerY + arrowHeight * 0.62f)
            close()
        }

        canvas.save()
        canvas.rotate(bearing, centerX, centerY)
        canvas.drawPath(path, outlinePaint)
        canvas.drawPath(path, fillPaint)
        canvas.restore()

        if (targetLabel.isNotBlank()) {
            canvas.drawText(targetLabel, centerX, centerY + dp(64f) * scale.coerceAtLeast(0.72f), textPaint)
        }
    }

    private fun dp(value: Float): Float = value * resources.displayMetrics.density
}
