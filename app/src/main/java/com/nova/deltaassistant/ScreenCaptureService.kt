package com.nova.deltaassistant

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.hardware.display.DisplayManager
import android.hardware.display.VirtualDisplay
import android.media.ImageReader
import android.media.projection.MediaProjection
import android.media.projection.MediaProjectionManager
import android.os.Build
import android.os.Handler
import android.os.HandlerThread
import android.os.IBinder
import android.util.DisplayMetrics
import android.view.WindowManager
import java.util.concurrent.Executors
import java.util.concurrent.atomic.AtomicBoolean

class ScreenCaptureService : Service() {
    companion object {
        const val EXTRA_RESULT_CODE = "capture_result_code"
        const val EXTRA_RESULT_DATA = "capture_result_data"
        const val ACTION_SAVE_SAMPLE = "com.nova.deltaassistant.action.SAVE_SAMPLE"
        const val ACTION_SHARE_SAMPLE = "com.nova.deltaassistant.action.SHARE_SAMPLE"
        private const val CHANNEL_ID = "nova_screen_capture"
        private const val NOTIFICATION_ID = 4104
    }

    private var projection: MediaProjection? = null
    private var virtualDisplay: VirtualDisplay? = null
    private var imageReader: ImageReader? = null
    private var worker: HandlerThread? = null
    private var workerHandler: Handler? = null
    private var frameAnalyzer: FrameAnalyzer? = null
    // Bitmap copying and JPEG encoding must never run on the service main thread.
    private val sampleSaveExecutor = Executors.newSingleThreadExecutor()
    private val sampleSaveInProgress = AtomicBoolean(false)

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (intent?.action == ACTION_SAVE_SAMPLE) {
            val analyzer = frameAnalyzer
            if (analyzer == null) {
                ScreenFrameState.sampleSaveStatus = "保存失败：屏幕识别尚未启动"
            } else if (!sampleSaveInProgress.compareAndSet(false, true)) {
                ScreenFrameState.sampleSaveStatus = "正在保存上一份样本，请稍候"
            } else {
                ScreenFrameState.sampleSaveStatus = "正在后台保存最近一帧识别画面…"
                runCatching {
                    sampleSaveExecutor.execute {
                        try {
                            ScreenFrameState.sampleSaveStatus = analyzer.saveLatestSample(applicationContext)
                            ScreenFrameState.lastSavedSampleUri = analyzer.lastSavedSampleUri
                        } finally {
                            sampleSaveInProgress.set(false)
                        }
                    }
                }.onFailure { error ->
                    sampleSaveInProgress.set(false)
                    ScreenFrameState.sampleSaveStatus = "保存任务启动失败：${error.message ?: error.javaClass.simpleName}"
                }
            }
            return START_NOT_STICKY
        }
        if (intent?.action == ACTION_SHARE_SAMPLE) {
            val uri = ScreenFrameState.lastSavedSampleUri
            if (uri.isNullOrBlank()) {
                ScreenFrameState.sampleSaveStatus = "暂时无法一键分享：请先保存样本；旧版 Android 请从应用专属目录手动取出"
            } else {
                try {
                    val send = Intent(Intent.ACTION_SEND).apply {
                        type = "image/jpeg"
                        putExtra(Intent.EXTRA_STREAM, android.net.Uri.parse(uri))
                        addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                    }
                    startActivity(Intent.createChooser(send, "分享 NOVA 游戏画面样本").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
                    ScreenFrameState.sampleSaveStatus = "已打开系统分享面板"
                } catch (error: Exception) {
                    ScreenFrameState.sampleSaveStatus = "分享失败：${error.message ?: error.javaClass.simpleName}"
                }
            }
            return START_NOT_STICKY
        }
        if (projection != null) return START_NOT_STICKY
        val resultCode = intent?.getIntExtra(EXTRA_RESULT_CODE, 0) ?: 0
        @Suppress("DEPRECATION")
        val resultData = intent?.getParcelableExtra<Intent>(EXTRA_RESULT_DATA)
        if (resultCode != android.app.Activity.RESULT_OK || resultData == null) {
            stopSelf()
            return START_NOT_STICKY
        }

        createNotificationChannel()
        val notification = Notification.Builder(this, CHANNEL_ID)
            .setContentTitle("NOVA 屏幕识别")
            .setContentText("屏幕采集中；本地 OCR 分析已启用")
            .setSmallIcon(android.R.drawable.ic_menu_view)
            .setOngoing(true)
            .build()
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(NOTIFICATION_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PROJECTION)
        } else {
            startForeground(NOTIFICATION_ID, notification)
        }

        return try {
            val manager = getSystemService(Context.MEDIA_PROJECTION_SERVICE) as MediaProjectionManager
            projection = manager.getMediaProjection(resultCode, resultData)
            startCapture()
            START_NOT_STICKY
        } catch (error: Exception) {
            ScreenFrameState.analysisStatus = "采集启动失败：${error.javaClass.simpleName}"
            stopSelf()
            START_NOT_STICKY
        }
    }

    @Suppress("DEPRECATION")
    private fun startCapture() {
        val displayMetrics = DisplayMetrics()
        (getSystemService(WINDOW_SERVICE) as WindowManager).defaultDisplay.getRealMetrics(displayMetrics)
        if (displayMetrics.widthPixels <= 0 || displayMetrics.heightPixels <= 0) {
            stopSelf()
            return
        }

        // OCR and HUD probing do not need native display resolution. Cap the capture
        // surface at 1280px on its long edge to reduce pixel copies, bitmap churn and
        // memory bandwidth on mid-range phones while preserving the original aspect ratio.
        val captureSize = CaptureSizing.fitWithin(displayMetrics.widthPixels, displayMetrics.heightPixels)
        val captureWidth = captureSize.width
        val captureHeight = captureSize.height


        ScreenFrameState.reset()
        ScreenFrameState.minimapPreferredRegion = getSharedPreferences("nova_settings", MODE_PRIVATE).getString("minimap_region", "自动") ?: "自动"
        ScreenFrameState.captureActive = true
        worker = HandlerThread("NOVA-ScreenCapture").apply { start() }
        workerHandler = Handler(worker!!.looper)
        // Imported map JSON can grow as users add calibrated points. Parse it on the
        // capture worker, not the service main thread, before the first frame callback.
        workerHandler?.post {
            ScreenFrameState.mapCatalog = runCatching { MapCatalogRepository(this).load() }.getOrDefault(emptyList())
        }
        frameAnalyzer = FrameAnalyzer()
        val reader = ImageReader.newInstance(
            captureWidth, captureHeight,
            android.graphics.PixelFormat.RGBA_8888, 2
        )
        imageReader = reader
        reader.setOnImageAvailableListener({ source ->
            val image = source.acquireLatestImage() ?: return@setOnImageAvailableListener
            try {
                ScreenFrameState.record(image.width, image.height)
                frameAnalyzer?.analyze(image)
            } finally {
                image.close()
            }
        }, workerHandler)

        projection?.registerCallback(object : MediaProjection.Callback() {
            override fun onStop() {
                releaseCapture(stopProjection = false)
                stopSelf()
            }
        }, workerHandler)

        virtualDisplay = projection?.createVirtualDisplay(
            "NOVA-screen-capture",
            captureWidth,
            captureHeight,
            displayMetrics.densityDpi,
            DisplayManager.VIRTUAL_DISPLAY_FLAG_AUTO_MIRROR,
            reader.surface,
            null,
            workerHandler
        )
    }

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                CHANNEL_ID,
                "NOVA 屏幕采集",
                NotificationManager.IMPORTANCE_LOW
            )
            (getSystemService(NOTIFICATION_SERVICE) as NotificationManager).createNotificationChannel(channel)
        }
    }

    private fun releaseCapture(stopProjection: Boolean = true) {
        ScreenFrameState.captureActive = false
        ScreenFrameState.analysisStatus = "屏幕采集已停止"
        virtualDisplay?.release()
        virtualDisplay = null
        imageReader?.setOnImageAvailableListener(null, null)
        imageReader?.close()
        imageReader = null
        frameAnalyzer?.close()
        frameAnalyzer = null
        val activeProjection = projection
        projection = null
        if (stopProjection) activeProjection?.stop()
        worker?.quitSafely()
        worker = null
        workerHandler = null
    }

    override fun onDestroy() {
        releaseCapture()
        sampleSaveExecutor.shutdown()
        stopForeground(STOP_FOREGROUND_REMOVE)
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null
}

object ScreenFrameState {
    @Volatile var frameCount: Long = 0
        private set
    @Volatile var lastWidth: Int = 0
        private set
    @Volatile var lastHeight: Int = 0
        private set
    @Volatile var lastFrameAt: Long = 0
        private set
    @Volatile var lastOcrText: String = ""
        private set
    @Volatile var recognizedMapName: String? = null
        private set
    @Volatile var analysisStatus: String = "等待屏幕授权"
    @Volatile var captureActive: Boolean = false
    @Volatile var sceneName: String = "场景未确认"
    @Volatile var sceneConfidence: Int = 0
        private set
    @Volatile var sceneEvidenceSummary: String = "暂无画面证据"
        private set
    @Volatile var selectedMapName: String = "尚未选择地图"
    @Volatile var detectedRegionSummary: String = "等待区域文字"
    @Volatile var spawnRegionSummary: String = "等待部署界面区域线索"
    @Volatile var minimapCandidateSummary: String = "尚未发现小地图候选区域"
    @Volatile var minimapPreferredRegion: String = "自动"
    @Volatile var playerMarkerSummary: String = "尚未发现玩家标记候选"
    @Volatile var playerMarkerHeadingDegrees: Double? = null
        private set
    @Volatile var playerMarkerMinimapPosition: String = "未知"
        private set
    @Volatile private var latestMinimapCandidate: MinimapCandidate? = null
    @Volatile var sampleSaveStatus: String = "尚未保存识别样本"
    // Keep the shareable MediaStore URI beyond the capture service/analyzer lifecycle.
    @Volatile var lastSavedSampleUri: String? = null
    @Volatile var mapCatalog: List<DeltaMap> = emptyList()

    fun reset() {
        frameCount = 0
        lastWidth = 0
        lastHeight = 0
        lastFrameAt = 0
        lastOcrText = ""
        recognizedMapName = null
        sceneName = "场景未确认"
        sceneConfidence = 0
        sceneEvidenceSummary = "暂无画面证据"
        detectedRegionSummary = "等待区域文字"
        spawnRegionSummary = "等待部署界面区域线索"
        minimapCandidateSummary = "尚未发现小地图候选区域"
        playerMarkerSummary = "尚未发现玩家标记候选"
        playerMarkerHeadingDegrees = null
        playerMarkerMinimapPosition = "未知"
        latestMinimapCandidate = null
        sampleSaveStatus = "尚未保存识别样本"
        analysisStatus = "屏幕采集启动中"
    }

    fun record(width: Int, height: Int) {
        lastWidth = width
        lastHeight = height
        frameCount += 1
        lastFrameAt = System.currentTimeMillis()
        analysisStatus = "屏幕帧已接收，正在分析"
    }

    fun buildDiagnosticReport(): String {
        val map = recognizedMapName ?: selectedMapName
        return listOf(
            "NOVA 识别诊断报告",
            "时间：${java.text.SimpleDateFormat("yyyy-MM-dd HH:mm:ss", java.util.Locale.getDefault()).format(java.util.Date())}",
            "设备：${android.os.Build.MANUFACTURER} ${android.os.Build.MODEL}",
            "Android：${android.os.Build.VERSION.RELEASE} (API ${android.os.Build.VERSION.SDK_INT})",
            "地图：$map",
            "场景：$sceneName（证据评分 $sceneConfidence/100）",
            "场景线索：$sceneEvidenceSummary",
            "区域：$detectedRegionSummary",
            "出生区域：$spawnRegionSummary",
            "小地图区域设置：$minimapPreferredRegion",
            "小地图候选：$minimapCandidateSummary",
            "玩家标记候选：$playerMarkerSummary",
            "玩家标记框内位置：$playerMarkerMinimapPosition",
            "样本保存：$sampleSaveStatus",
            "采集：${if (captureActive) "运行中" else "未启动"}",
            "画面尺寸：${lastWidth}×${lastHeight}",
            "累计帧数：$frameCount",
            "识别状态：$analysisStatus",
            "OCR 文字：",
            lastOcrText.ifBlank { "（无）" }
        ).joinToString("\n")
    }

    @Synchronized
    fun recordMinimapCandidate(candidate: MinimapCandidate?) {
        latestMinimapCandidate = candidate
        minimapCandidateSummary = candidate?.let {
            "区域 ${it.corner} 有圆形 HUD 候选，视觉评分 ${it.confidence}/100（尚未确认小地图）"
        } ?: "未发现足够明显的圆形小地图候选区域"
        if (candidate == null) playerMarkerMinimapPosition = "未知"
    }

    @Synchronized
    fun recordPlayerMarkerCandidate(candidate: PlayerMarkerCandidate?) {
        playerMarkerHeadingDegrees = candidate?.headingDegrees
        val minimap = latestMinimapCandidate
        playerMarkerMinimapPosition = if (candidate != null && minimap != null) {
            val localX = ((candidate.x - minimap.left) / (minimap.right - minimap.left)).coerceIn(0.0, 1.0)
            val localY = ((candidate.y - minimap.top) / (minimap.bottom - minimap.top)).coerceIn(0.0, 1.0)
            "小地图框内约 ${(localX * 100).toInt()}%, ${(localY * 100).toInt()}%"
        } else "未知"
        playerMarkerSummary = candidate?.let {
            "亮色形状候选评分 ${it.confidence}/100；框内位置 ${playerMarkerMinimapPosition}（尚未确认是玩家图标）"
        } ?: "小地图框内未发现可信亮色标记候选"
    }

    fun recordOcr(text: String) {
        lastOcrText = text.take(500)
        recognizedMapName = MapNameMatcher.detect(text)
        val sceneEvidence = ScreenSceneClassifier.analyze(text)
        sceneName = sceneEvidence.scene
        sceneConfidence = sceneEvidence.confidence
        sceneEvidenceSummary = sceneEvidence.matchedSignals.joinToString("、").ifBlank { "暂无明确线索" }
        val mapForRegions = mapCatalog.firstOrNull { it.name == (recognizedMapName ?: selectedMapName) }
        val matchedRegions = MapRegionMatcher.detect(text, mapForRegions?.regions.orEmpty())
        detectedRegionSummary = when (matchedRegions.size) {
            0 -> "未检测到区域文字"
            1 -> "区域文字候选：${matchedRegions.first()}"
            else -> "多个区域候选：${matchedRegions.joinToString("、")}"
        }
        spawnRegionSummary = SpawnRegionMatcher.detect(sceneEvidence.scene, matchedRegions)
        analysisStatus = when {
            recognizedMapName != null -> "画面文字命中地图名称：$recognizedMapName"
            text.isNotBlank() -> "OCR 已运行，尚未识别到明确地图名"
            else -> "OCR 已运行，当前画面未检测到文字"
        }
    }
}
