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
    companion object { private const val MIN_ANALYSIS_INTERVAL_MS = 1800L; private const val MAX_ANALYSIS_WIDTH = 960 }
    private val recognizer = TextRecognition.getClient(ChineseTextRecognizerOptions.Builder().build())
    private val processing = AtomicBoolean(false)
    private val closed = AtomicBoolean(false)
    private val recognizerClosed = AtomicBoolean(false)
    private val markerTracker = MarkerStabilityTracker()
    private val headingTracker = HeadingStabilityTracker()
    private val headingCalibrationTracker = LiveHeadingCalibrationTracker()
    @Volatile private var lastStartedAt = 0L
    private val sampleLock = Any()
    private var latestSample: Bitmap? = null
    @Volatile var lastSavedSampleUri: String? = null
        private set

    fun analyze(image: Image) {
        if (closed.get()) return
        val now = SystemClock.elapsedRealtime()
        if (now - lastStartedAt < MIN_ANALYSIS_INTERVAL_MS || !processing.compareAndSet(false, true)) return
        lastStartedAt = now
        ScreenFrameState.record(image.width, image.height)

        var sourceBitmap: Bitmap? = null
        var analysisBitmap: Bitmap? = null
        try {
            val source = imageToBitmap(image)
            sourceBitmap = source
            val analysisFrame = if (source.width > MAX_ANALYSIS_WIDTH) {
                val height = (source.height * (MAX_ANALYSIS_WIDTH.toFloat() / source.width))
                    .toInt().coerceAtLeast(1)
                Bitmap.createScaledBitmap(source, MAX_ANALYSIS_WIDTH, height, false)
                    .also { if (it !== source && !source.isRecycled) source.recycle() }
            } else source
            analysisBitmap = analysisFrame

            // Keep one reduced-size snapshot only; replace and recycle the previous one.
            val sampleCopy = runCatching {
                analysisFrame.copy(Bitmap.Config.ARGB_8888, false)
            }.getOrNull()
            synchronized(sampleLock) {
                val previous = latestSample
                latestSample = sampleCopy
                if (previous != null && !previous.isRecycled) previous.recycle()
            }

            val minimapCandidate = MinimapProbe.detect(
                analysisFrame,
                ScreenFrameState.minimapPreferredRegion,
                ScreenFrameState.minimapCropProfile
            )
            ScreenFrameState.recordMinimapCandidate(minimapCandidate)
            val markerCandidate = minimapCandidate?.let {
                PlayerMarkerProbe.detect(analysisFrame, it)
            }
            val stableMarker = markerTracker.update(markerCandidate)
            ScreenFrameState.recordPlayerMarkerCandidate(stableMarker)

            if (closed.get()) {
                if (!analysisFrame.isRecycled) analysisFrame.recycle()
                if (source !== analysisFrame && !source.isRecycled) source.recycle()
                processing.set(false)
                closeRecognizerIfIdle()
                return
            }
            val frameForOcr = analysisFrame
            recognizer.process(InputImage.fromBitmap(frameForOcr, 0))
                .addOnSuccessListener { result ->
                    val blocks = result.textBlocks
                    val text = blocks.joinToString("\n") { it.text }
                        .replace(Regex("[\\t ]+"), " ")
                        .trim()
                    val detectedMap = MapNameMatcher.detect(text)
                    val selectedMap = ScreenFrameState.selectedMapName
                        .takeIf { it != "尚未选择地图" }
                    val previousMap = ScreenFrameState.recognizedMapName
                    // If the player selected this match's map in the app, OCR labels
                    // cannot switch the active map or invalidate its live observations.
                    // OCR-based transition detection is only a fallback when no map was selected.
                    val mapChanged = selectedMap == null && detectedMap != null &&
                        previousMap != null && detectedMap != previousMap
                    if (mapChanged) {
                        // A map transition invalidates every temporal observation derived
                        // from the previous minimap/HUD. Do not pair this frame's compass
                        // with the previous map's stable marker.
                        markerTracker.reset()
                        headingTracker.reset()
                        headingCalibrationTracker.reset()
                        ScreenFrameState.recordPlayerMarkerCandidate(null)
                        ScreenFrameState.recordCompass(null, null)
                        ScreenFrameState.recordHeadingCalibration(null)
                    }
                    val compassTokens = blocks.mapNotNull { block ->
                        val bounds = block.boundingBox ?: return@mapNotNull null
                        CompassTextToken(
                            text = block.text,
                            centerX = ((bounds.centerX().toDouble() / frameForOcr.width).coerceIn(0.0, 1.0)),
                            centerY = ((bounds.centerY().toDouble() / frameForOcr.height).coerceIn(0.0, 1.0))
                        )
                    }
                    val rawCompass = CompassHudProbe.detect(compassTokens)
                    val stableCompass = headingTracker.update(rawCompass)
                    ScreenFrameState.recordCompass(rawCompass, stableCompass)
                    ScreenFrameState.recordHeadingCalibration(
                        headingCalibrationTracker.update(if (mapChanged) null else stableMarker, stableCompass)
                    )
                    ScreenFrameState.recordOcr(text)
                }
                .addOnFailureListener {
                    // A failed OCR frame is a missing compass observation. Clear the
                    // previous heading immediately so downstream code cannot treat it
                    // as current evidence.
                    headingTracker.update(null)
                    headingCalibrationTracker.reset()
                    ScreenFrameState.recordCompass(null, null)
                    ScreenFrameState.recordHeadingCalibration(null)
                    ScreenFrameState.analysisStatus = "OCR 识别失败：检查设备组件"
                }
                .addOnCompleteListener {
                    if (frameForOcr !== sourceBitmap && !frameForOcr.isRecycled) frameForOcr.recycle()
                    if (source !== frameForOcr && !source.isRecycled) source.recycle()
                    processing.set(false)
                    closeRecognizerIfIdle()
                }
        } catch (error: Throwable) {
            if (analysisBitmap != null && analysisBitmap !== sourceBitmap && !analysisBitmap.isRecycled) {
                analysisBitmap.recycle()
            }
            if (sourceBitmap != null && !sourceBitmap.isRecycled) sourceBitmap.recycle()
            processing.set(false)
            headingTracker.update(null)
            headingCalibrationTracker.reset()
            ScreenFrameState.recordCompass(null, null)
            ScreenFrameState.recordHeadingCalibration(null)
            closeRecognizerIfIdle()
            ScreenFrameState.analysisStatus = when (error) {
                is OutOfMemoryError -> "内存不足：本次识别已跳过并释放资源"
                else -> "本次识别异常，已释放资源：${error.javaClass.simpleName}"
            }
        }
    }

    private fun imageToBitmap(image: Image): Bitmap {
        val plane = image.planes[0]
        val pixelStride = plane.pixelStride
        val rowStride = plane.rowStride
        val paddedWidth = (rowStride / pixelStride).coerceAtLeast(image.width)
        val padded = Bitmap.createBitmap(paddedWidth, image.height, Bitmap.Config.ARGB_8888)
        try {
            val buffer = plane.buffer.duplicate()
            buffer.rewind()
            padded.copyPixelsFromBuffer(buffer)
            val crop = Rect(0, 0, image.width, image.height)
            val result = Bitmap.createBitmap(padded, crop.left, crop.top, crop.width(), crop.height())
            if (result !== padded) padded.recycle()
            return result
        } catch (error: Throwable) {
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

    private fun closeRecognizerIfIdle() {
        if (closed.get() && !processing.get() && recognizerClosed.compareAndSet(false, true)) {
            runCatching { recognizer.close() }
        }
    }

    fun close() {
        if (!closed.compareAndSet(false, true)) return
        markerTracker.reset()
        headingTracker.reset()
        headingCalibrationTracker.reset()
        synchronized(sampleLock) {
            latestSample?.let { if (!it.isRecycled) it.recycle() }
            latestSample = null
        }
        // ML Kit may still be reading the in-flight bitmap. Defer close until its task completes.
        closeRecognizerIfIdle()
    }
}
