package com.nova.deltaassistant

import android.graphics.Bitmap
import android.graphics.Rect
import android.content.ContentValues
import android.content.Context
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import java.io.File
import java.io.FileOutputStream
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
    private val closed = AtomicBoolean(false)
    private val recognizerClosed = AtomicBoolean(false)
    private val markerTracker = MarkerStabilityTracker()
    @Volatile private var lastStartedAt = 0L
    private val sampleLock = Any()
    private var latestSample: Bitmap? = null
    @Volatile var lastSavedSampleUri: String? = null
        private set

    fun analyze(image: Image) {
        val now = SystemClock.elapsedRealtime()
        if (closed.get() || now - lastStartedAt < 1200L || !processing.compareAndSet(false, true)) return
        lastStartedAt = now

        val bitmap = runCatching { imageToBitmap(image) }.getOrNull()
        if (bitmap == null) {
            processing.set(false)
            ScreenFrameState.analysisStatus = "画面转换失败"
            closeRecognizerIfNeeded()
            return
        }

        val scaled = if (maxOf(bitmap.width, bitmap.height) > CaptureSizing.MAX_LONG_EDGE) {
            val scale = CaptureSizing.MAX_LONG_EDGE.toFloat() / maxOf(bitmap.width, bitmap.height)
            val width = (bitmap.width * scale).toInt().coerceAtLeast(1)
            val height = (bitmap.height * scale).toInt().coerceAtLeast(1)
            Bitmap.createScaledBitmap(bitmap, width, height, true).also { if (it !== bitmap) bitmap.recycle() }
        } else bitmap

        // Keep the analyzed bitmap as the latest sample instead of copying a second
        // full-size bitmap on every OCR cycle. The previous sample is safe to release
        // because processing is single-flight and its OCR callback has already finished.
        val retained = synchronized(sampleLock) {
            if (closed.get()) {
                false
            } else {
                val previous = latestSample
                latestSample = scaled
                if (previous != null && previous !== scaled && !previous.isRecycled) previous.recycle()
                true
            }
        }
        if (!retained) {
            if (!scaled.isRecycled) scaled.recycle()
            processing.set(false)
            closeRecognizerIfNeeded()
            return
        }

        val minimapCandidate = MinimapProbe.detect(scaled, ScreenFrameState.minimapPreferredRegion)
        ScreenFrameState.recordMinimapCandidate(minimapCandidate)
        val rawMarkerCandidate = minimapCandidate?.let { PlayerMarkerProbe.detect(scaled, it) }
        val markerCandidate = markerTracker.update(rawMarkerCandidate)
        ScreenFrameState.recordPlayerMarkerCandidate(markerCandidate)

        // If shutdown began during HUD probing, do not submit new OCR work. If it
        // begins just after this check, close() defers recognizer/bitmap release until
        // this in-flight task completes.
        if (closed.get()) {
            synchronized(sampleLock) {
                if (latestSample === scaled) latestSample = null
            }
            if (!scaled.isRecycled) scaled.recycle()
            processing.set(false)
            closeRecognizerIfNeeded()
            return
        }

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
                val isRetainedSample = synchronized(sampleLock) {
                    !closed.get() && latestSample === scaled
                }
                if (!isRetainedSample && !scaled.isRecycled) scaled.recycle()
                processing.set(false)
                closeRecognizerIfNeeded()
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
        if (paddedWidth == image.width) return padded
        val result = Bitmap.createBitmap(padded, crop.left, crop.top, crop.width(), crop.height())
        if (result !== padded) padded.recycle()
        return result
    }

    /**
     * Saves only the most recently analyzed frame, and only when explicitly requested
     * by the user. No background or automatic sample persistence is performed.
     */
    fun saveLatestSample(context: Context): String {
        val snapshot = synchronized(sampleLock) {
            latestSample?.takeIf { !it.isRecycled }?.copy(Bitmap.Config.ARGB_8888, false)
        } ?: return "保存失败：尚无可用识别画面"

        val fileName = "NOVA_sample_${System.currentTimeMillis()}.jpg"
        return try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                val values = ContentValues().apply {
                    put(MediaStore.Images.Media.DISPLAY_NAME, fileName)
                    put(MediaStore.Images.Media.MIME_TYPE, "image/jpeg")
                    put(MediaStore.Images.Media.RELATIVE_PATH, Environment.DIRECTORY_PICTURES + "/NOVA")
                    put(MediaStore.Images.Media.IS_PENDING, 1)
                }
                val uri = context.contentResolver.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values)
                    ?: throw IllegalStateException("无法创建媒体文件")
                try {
                    context.contentResolver.openOutputStream(uri)?.use { output ->
                        if (!snapshot.compress(Bitmap.CompressFormat.JPEG, 92, output)) {
                            throw IllegalStateException("JPEG 编码失败")
                        }
                    } ?: throw IllegalStateException("无法写入媒体文件")
                    val ready = ContentValues().apply { put(MediaStore.Images.Media.IS_PENDING, 0) }
                    context.contentResolver.update(uri, ready, null, null)
                    lastSavedSampleUri = uri.toString()
                    "样本已保存：Pictures/NOVA/$fileName"
                } catch (error: Exception) {
                    context.contentResolver.delete(uri, null, null)
                    throw error
                }
            } else {
                val directory = File(context.getExternalFilesDir(Environment.DIRECTORY_PICTURES), "NOVA")
                if (!directory.exists() && !directory.mkdirs()) {
                    throw IllegalStateException("无法创建样本目录")
                }
                val file = File(directory, fileName)
                FileOutputStream(file).use { output ->
                    if (!snapshot.compress(Bitmap.CompressFormat.JPEG, 92, output)) {
                        throw IllegalStateException("JPEG 编码失败")
                    }
                }
                lastSavedSampleUri = null
                "样本已保存：应用专属 Pictures/NOVA/$fileName（此 Android 版本暂不支持一键分享）"
            }
        } catch (error: Exception) {
            lastSavedSampleUri = null
            "保存失败：${error.message ?: error.javaClass.simpleName}"
        } finally {
            if (!snapshot.isRecycled) snapshot.recycle()
        }.also { ScreenFrameState.sampleSaveStatus = it }
    }

    fun close() {
        if (!closed.compareAndSet(false, true)) return
        markerTracker.reset()
        synchronized(sampleLock) {
            val sample = latestSample
            latestSample = null
            // ML Kit may still be reading the bitmap. The in-flight completion owns
            // final release when processing is active.
            if (!processing.get() && sample != null && !sample.isRecycled) sample.recycle()
        }
        closeRecognizerIfNeeded()
    }

    private fun closeRecognizerIfNeeded() {
        if (closed.get() && !processing.get() && recognizerClosed.compareAndSet(false, true)) {
            recognizer.close()
        }
    }
}
