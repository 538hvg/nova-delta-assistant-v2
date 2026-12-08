package com.nova.deltaassistant

import android.graphics.Bitmap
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
    private val minimapTracker = MinimapStabilityTracker()
    private val markerTracker = MarkerStabilityTracker()
    @Volatile private var lastStartedAt = 0L
    private val sampleLock = Any()
    private var latestSample: Bitmap? = null
    @Volatile var lastSavedSampleUri: String? = null
        private set

    fun analyze(image: Image) {
        if (closed.get()) return
        val now = SystemClock.elapsedRealtime()
        if (now - lastStartedAt < 3000L || !processing.compareAndSet(false, true)) return
        lastStartedAt = now

        var ownedBitmap: Bitmap? = null
        try {
            // Downsample directly from Image.Plane. Creating a full-resolution
            // bitmap and then scaling it briefly doubles peak memory on high-DPI phones.
            ownedBitmap = imageToBitmap(image)
            val frame = ownedBitmap ?: throw IllegalStateException("画面转换失败")
            var abortBecauseClosed = false
            synchronized(sampleLock) {
                if (closed.get()) {
                    abortBecauseClosed = true
                } else {
                    val previous = latestSample
                    latestSample = runCatching { frame.copy(Bitmap.Config.ARGB_8888, false) }.getOrNull()
                    if (previous != null && !previous.isRecycled) previous.recycle()
                }
            }
            if (abortBecauseClosed) {
                if (!frame.isRecycled) frame.recycle()
                ownedBitmap = null
                processing.set(false)
                closeRecognizerIfIdle()
                return
            }

            // A failed heuristic probe must not prevent OCR cleanup or wedge the worker.
            val minimapCandidate = runCatching {
                MinimapProbe.detect(frame, ScreenFrameState.minimapPreferredRegion)
            }.getOrNull()
            val stableMinimap = minimapTracker.update(minimapCandidate)
            ScreenFrameState.recordMinimapCandidate(minimapCandidate, stableMinimap != null)
            // Do not interpret bright lobby/menu HUD elements as a player marker.
            // OCR scene evidence is asynchronous, so require a previously confirmed
            // in-match scene before starting or continuing the marker track.
            // OCR can fail or stop updating; never keep probing from stale gameplay evidence.
            val gameplayReady = ScreenFrameState.isGameplayConfirmed()
            val rawMarkerCandidate = if (gameplayReady) {
                stableMinimap?.let {
                    runCatching { PlayerMarkerProbe.detect(frame, it) }.getOrNull()
                }
            } else {
                null
            }
            ScreenFrameState.recordPlayerMarkerCandidate(
                markerTracker.update(rawMarkerCandidate),
                minimapReady = stableMinimap != null,
                gameplayReady = gameplayReady
            )

            if (closed.get()) {
                if (!frame.isRecycled) frame.recycle()
                processing.set(false)
                closeRecognizerIfIdle()
                ownedBitmap = null
                return
            }
            val task = recognizer.process(InputImage.fromBitmap(frame, 0))
            task.addOnSuccessListener { result ->
                // A completed OCR task can outlive the capture session that created it.
                // Never let an old frame overwrite the state of a newly started session.
                if (!closed.get()) {
                    val text = result.textBlocks.joinToString("\n") { it.text }
                        .replace(Regex("[\\t ]+"), " ")
                        .trim()
                    ScreenFrameState.recordOcr(text)
                }
            }.addOnFailureListener {
                if (!closed.get()) {
                    ScreenFrameState.analysisStatus = "OCR 识别失败：检查设备组件"
                }
            }.addOnCompleteListener {
                if (!frame.isRecycled) frame.recycle()
                processing.set(false)
                closeRecognizerIfIdle()
            }
            // Ownership moves to the asynchronous ML Kit completion callback.
            ownedBitmap = null
        } catch (error: Exception) {
            ownedBitmap?.let { if (!it.isRecycled) it.recycle() }
            processing.set(false)
            closeRecognizerIfIdle()
            ScreenFrameState.analysisStatus =
                "本帧分析已安全中止：${error.javaClass.simpleName}"
        } catch (error: OutOfMemoryError) {
            ownedBitmap?.let { if (!it.isRecycled) it.recycle() }
            processing.set(false)
            closeRecognizerIfIdle()
            ScreenFrameState.analysisStatus = "内存不足，已跳过本帧分析"
        }
    }

    private fun imageToBitmap(image: Image): Bitmap {
        require(image.format == android.graphics.PixelFormat.RGBA_8888) {
            "不支持的屏幕帧像素格式：${image.format}"
        }
        val plane = image.planes.firstOrNull()
            ?: throw IllegalStateException("屏幕帧缺少像素平面")
        val width = image.width
        val height = image.height
        val pixelStride = plane.pixelStride
        val rowStride = plane.rowStride
        require(width > 0 && height > 0 && pixelStride >= 4 &&
            rowStride.toLong() >= (width - 1L) * pixelStride + 4L
        ) { "屏幕帧行/像素步长无效" }

        // Validate the last source pixel using Long arithmetic before any allocation.
        val buffer = plane.buffer.duplicate()
        val base = buffer.position()
        val lastByte = base.toLong() + (height - 1L) * rowStride +
            (width - 1L) * pixelStride + 3L
        require(lastByte < buffer.limit().toLong()) { "屏幕帧像素缓冲区长度不足" }

        // Cap the longest edge to 960px before allocating either the pixel array
        // or Bitmap. This avoids a full-resolution 4-byte-per-pixel intermediate.
        val scale = minOf(1.0, 960.0 / maxOf(width, height))
        val outWidth = (width * scale).toInt().coerceAtLeast(1)
        val outHeight = (height * scale).toInt().coerceAtLeast(1)
        val pixels = IntArray(Math.multiplyExact(outWidth, outHeight))
        for (y in 0 until outHeight) {
            val sourceY = ((y.toLong() * height) / outHeight).toInt()
            val rowOffset = base + sourceY * rowStride
            val outputOffset = y * outWidth
            for (x in 0 until outWidth) {
                val sourceX = ((x.toLong() * width) / outWidth).toInt()
                val offset = rowOffset + sourceX * pixelStride
                val red = buffer.get(offset).toInt() and 0xff
                val green = buffer.get(offset + 1).toInt() and 0xff
                val blue = buffer.get(offset + 2).toInt() and 0xff
                val alpha = buffer.get(offset + 3).toInt() and 0xff
                pixels[outputOffset + x] =
                    (alpha shl 24) or (red shl 16) or (green shl 8) or blue
            }
        }

        val bitmap = Bitmap.createBitmap(outWidth, outHeight, Bitmap.Config.ARGB_8888)
        try {
            bitmap.setPixels(pixels, 0, outWidth, 0, 0, outWidth, outHeight)
            return bitmap
        } catch (error: Throwable) {
            if (!bitmap.isRecycled) bitmap.recycle()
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

    fun close() {
        if (!closed.compareAndSet(false, true)) return
        minimapTracker.reset()
        markerTracker.reset()
        synchronized(sampleLock) {
            latestSample?.let { if (!it.isRecycled) it.recycle() }
            latestSample = null
        }
        // ML Kit may still be reading the in-flight bitmap. Defer recognizer.close()
        // until its completion callback has recycled that bitmap and released the worker.
        closeRecognizerIfIdle()
    }

    private fun closeRecognizerIfIdle() {
        if (closed.get() && !processing.get() &&
            recognizerClosed.compareAndSet(false, true)
        ) {
            recognizer.close()
        }
    }
}
