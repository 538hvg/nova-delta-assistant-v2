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
    private val lifecycleLock = Any()
    private val markerTracker = MarkerStabilityTracker()
    @Volatile private var lastStartedAt = 0L
    private val sampleLock = Any()
    private var latestSample: Bitmap? = null
    @Volatile var lastSavedSampleUri: String? = null
        private set

    fun analyze(image: Image) {
        if (closed.get()) return
        val now = SystemClock.elapsedRealtime()
        if (now - lastStartedAt < 1200L || !processing.compareAndSet(false, true)) return
        lastStartedAt = now
        if (closed.get()) {
            finishProcessing()
            return
        }

        var frame: Bitmap? = null
        try {
            val bitmap = imageToBitmap(image)
            frame = bitmap
            val analyzedFrame = if (bitmap.width > 1280) {
                val height = (bitmap.height * (1280f / bitmap.width)).toInt().coerceAtLeast(1)
                val scaled = Bitmap.createScaledBitmap(bitmap, 1280, height, true)
                if (scaled !== bitmap && !bitmap.isRecycled) bitmap.recycle()
                frame = scaled
                scaled
            } else bitmap

            synchronized(sampleLock) {
                if (!closed.get()) {
                    val replacement = runCatching {
                        analyzedFrame.copy(Bitmap.Config.ARGB_8888, false)
                    }.getOrNull()
                    val previous = latestSample
                    latestSample = replacement
                    if (previous != null && !previous.isRecycled) previous.recycle()
                }
            }

            val minimapCandidate = MinimapProbe.detect(analyzedFrame, ScreenFrameState.minimapPreferredRegion)
            ScreenFrameState.recordMinimapCandidate(minimapCandidate)
            val rawMarkerCandidate = minimapCandidate?.let {
                PlayerMarkerProbe.detect(analyzedFrame, it)
            }
            ScreenFrameState.recordPlayerMarkerCandidate(markerTracker.update(rawMarkerCandidate))

            if (closed.get()) {
                finishFrame(analyzedFrame)
                frame = null
                return
            }

            recognizer.process(InputImage.fromBitmap(analyzedFrame, 0))
                .addOnSuccessListener { result ->
                    if (!closed.get()) {
                        val text = result.textBlocks.joinToString("\n") { it.text }
                            .replace(Regex("[\\t ]+"), " ")
                            .trim()
                        ScreenFrameState.recordOcr(text)
                    }
                }
                .addOnFailureListener {
                    if (!closed.get()) {
                        ScreenFrameState.analysisStatus = "OCR 识别失败：检查设备组件"
                    }
                }
                .addOnCompleteListener {
                    finishFrame(analyzedFrame)
                }
            // The bitmap remains alive until ML Kit completes.
            frame = null
        } catch (error: Exception) {
            ScreenFrameState.analysisStatus = "画面分析异常：${error.javaClass.simpleName}"
            frame?.let { if (!it.isRecycled) it.recycle() }
            finishProcessing()
        }
    }

    private fun imageToBitmap(image: Image): Bitmap {
        require(image.format == android.graphics.PixelFormat.RGBA_8888) {
            "不支持的屏幕像素格式：${image.format}"
        }
        require(image.planes.isNotEmpty()) { "屏幕帧缺少像素平面" }
        val plane = image.planes[0]
        val pixelStride = plane.pixelStride
        val rowStride = plane.rowStride
        require(pixelStride == 4 && rowStride >= image.width * pixelStride) {
            "屏幕帧步长异常：pixel=$pixelStride row=$rowStride width=${image.width}"
        }
        val paddedWidth = (rowStride / pixelStride).coerceAtLeast(image.width)
        val requiredBytes = paddedWidth.toLong() * image.height * 4L
        val buffer = plane.buffer.duplicate()
        buffer.rewind()
        require(requiredBytes <= Int.MAX_VALUE && buffer.remaining().toLong() >= requiredBytes) {
            "屏幕帧缓冲区长度不足：需要$requiredBytes，实际${buffer.remaining()}"
        }

        val padded = Bitmap.createBitmap(paddedWidth, image.height, Bitmap.Config.ARGB_8888)
        try {
            buffer.limit(buffer.position() + requiredBytes.toInt())
            padded.copyPixelsFromBuffer(buffer)
            val result = Bitmap.createBitmap(padded, 0, 0, image.width, image.height)
            if (result !== padded) padded.recycle()
            return result
        } catch (error: Exception) {
            if (!padded.isRecycled) padded.recycle()
            throw error
        }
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

    private fun finishFrame(bitmap: Bitmap) {
        if (!bitmap.isRecycled) bitmap.recycle()
        finishProcessing()
    }

    private fun finishProcessing() {
        processing.set(false)
        synchronized(lifecycleLock) {
            if (closed.get()) closeRecognizerOnce()
        }
    }

    private fun closeRecognizerOnce() {
        if (recognizerClosed.compareAndSet(false, true)) recognizer.close()
    }

    fun close() {
        if (!closed.compareAndSet(false, true)) return
        markerTracker.reset()
        synchronized(sampleLock) {
            latestSample?.let { if (!it.isRecycled) it.recycle() }
            latestSample = null
        }
        synchronized(lifecycleLock) {
            if (!processing.get()) closeRecognizerOnce()
        }
    }
}
