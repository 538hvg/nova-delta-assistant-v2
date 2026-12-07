package com.nova.deltaassistant

import android.graphics.Bitmap
import android.graphics.Rect
import android.media.Image
import android.os.SystemClock
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.chinese.ChineseTextRecognizerOptions
import java.util.concurrent.atomic.AtomicBoolean

/**
 * On-device OCR for the visible game screen.
 * It deliberately reports only text evidence; it does not invent a spawn point
 * or map coordinate from an uncertain frame.
 */
class FrameAnalyzer {
    private val recognizer = TextRecognition.getClient(ChineseTextRecognizerOptions.Builder().build())
    private val processing = AtomicBoolean(false)
    private val markerTracker = MarkerStabilityTracker()
    @Volatile private var lastStartedAt = 0L

    fun analyze(image: Image) {
        val now = SystemClock.elapsedRealtime()
        if (now - lastStartedAt < 1200L || !processing.compareAndSet(false, true)) return
        lastStartedAt = now

        val bitmap = runCatching { imageToBitmap(image) }.getOrNull()
        if (bitmap == null) {
            processing.set(false)
            ScreenFrameState.analysisStatus = "画面转换失败"
            return
        }

        val scaled = if (bitmap.width > 1280) {
            val height = (bitmap.height * (1280f / bitmap.width)).toInt().coerceAtLeast(1)
            Bitmap.createScaledBitmap(bitmap, 1280, height, true).also { if (it !== bitmap) bitmap.recycle() }
        } else bitmap

        val minimapCandidate = MinimapProbe.detect(scaled, ScreenFrameState.minimapPreferredRegion)
        ScreenFrameState.recordMinimapCandidate(minimapCandidate)
        val rawMarkerCandidate = minimapCandidate?.let { PlayerMarkerProbe.detect(scaled, it) }
        val markerCandidate = markerTracker.update(rawMarkerCandidate)
        ScreenFrameState.recordPlayerMarkerCandidate(markerCandidate)

        recognizer.process(InputImage.fromBitmap(scaled, 0))
            .addOnSuccessListener { result ->
                val text = result.textBlocks.joinToString("\n") { it.text }
                    .replace(Regex("[\t ]+"), " ")
                    .trim()
                ScreenFrameState.recordOcr(text)
            }
            .addOnFailureListener {
                ScreenFrameState.analysisStatus = "OCR 识别失败：检查设备组件"
            }
            .addOnCompleteListener {
                if (!scaled.isRecycled) scaled.recycle()
                processing.set(false)
            }
    }

    private fun imageToBitmap(image: Image): Bitmap {
        val plane = image.planes[0]
        val pixelStride = plane.pixelStride
        val rowStride = plane.rowStride
        val paddedWidth = (rowStride / pixelStride).coerceAtLeast(image.width)
        val padded = Bitmap.createBitmap(paddedWidth, image.height, Bitmap.Config.ARGB_8888)
        val buffer = plane.buffer.duplicate()
        buffer.rewind()
        padded.copyPixelsFromBuffer(buffer)
        val crop = Rect(0, 0, image.width, image.height)
        val result = Bitmap.createBitmap(padded, crop.left, crop.top, crop.width(), crop.height())
        if (result !== padded) padded.recycle()
        return result
    }

    fun close() {
        markerTracker.reset()
        recognizer.close()
    }
}
