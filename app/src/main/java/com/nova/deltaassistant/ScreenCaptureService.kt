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
    // Serializes frame delivery against teardown so ImageReader/FrameAnalyzer are
    // never closed while a callback is still using them.
    private val captureLock = Any()

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (intent?.action == ACTION_SAVE_SAMPLE) {
            val analyzer = frameAnalyzer
            val handler = workerHandler
            if (analyzer == null || handler == null) {
                ScreenFrameState.sampleSaveStatus = "保存失败：屏幕识别尚未启动"
            } else {
                ScreenFrameState.sampleSaveStatus = "正在后台保存最近一帧识别画面…"
                val accepted = handler.post {
                    // JPEG compression and MediaStore/file I/O must not run on the
                    // Service main thread. The analyzer snapshots the bitmap under
                    // its own lock, so teardown can safely race with this request.
                    ScreenFrameState.sampleSaveStatus = analyzer.saveLatestSample(this)
                }
                if (!accepted) {
                    ScreenFrameState.sampleSaveStatus = "保存失败：屏幕采集线程已停止"
                }
            }
            return START_NOT_STICKY
        }
        if (intent?.action == ACTION_SHARE_SAMPLE) {
            val uri = frameAnalyzer?.lastSavedSampleUri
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
        val metrics = DisplayMetrics()
        (getSystemService(WINDOW_SERVICE) as WindowManager).defaultDisplay.getRealMetrics(metrics)
        if (metrics.widthPixels <= 0 || metrics.heightPixels <= 0) {
            stopSelf()
            return
        }

        ScreenFrameState.reset()
        ScreenFrameState.minimapPreferredRegion = getSharedPreferences("nova_settings", MODE_PRIVATE).getString("minimap_region", "自动") ?: "自动"
        ScreenFrameState.mapCatalog = runCatching { MapCatalogRepository(this).load() }.getOrDefault(emptyList())
        ScreenFrameState.captureActive = true
        worker = HandlerThread("NOVA-ScreenCapture").apply { start() }
        workerHandler = Handler(worker!!.looper)
        frameAnalyzer = FrameAnalyzer()
        // Cap mirrored frames at 960px wide to avoid full-resolution RGBA buffers.
        val captureWidth = minOf(metrics.widthPixels, 960)
        val captureHeight = (metrics.heightPixels * (captureWidth.toFloat() / metrics.widthPixels))
            .toInt().coerceAtLeast(1)
        val captureDensity = (metrics.densityDpi * (captureWidth.toFloat() / metrics.widthPixels))
            .toInt().coerceAtLeast(1)
        val reader = ImageReader.newInstance(
            captureWidth, captureHeight,
            android.graphics.PixelFormat.RGBA_8888, 2
        )
        imageReader = reader
        reader.setOnImageAvailableListener({ source ->
            synchronized(captureLock) {
                // The projection can be revoked while ImageReader is dispatching a frame.
                // Treat a concurrently closed reader as a normal shutdown, not a service crash.
                val image = try {
                    source.acquireLatestImage()
                } catch (error: IllegalStateException) {
                    ScreenFrameState.analysisStatus = "屏幕采集正在安全停止"
                    null
                } ?: return@setOnImageAvailableListener

                try {
                    ScreenFrameState.record(image.width, image.height)
                    frameAnalyzer?.analyze(image)
                } catch (error: Exception) {
                    ScreenFrameState.analysisStatus =
                        "画面帧已跳过：${error.javaClass.simpleName}"
                } catch (error: OutOfMemoryError) {
                    ScreenFrameState.analysisStatus = "内存紧张，已跳过当前画面帧"
                } finally {
                    image.close()
                }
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
            captureDensity,
            DisplayManager.VIRTUAL_DISPLAY_FLAG_AUTO_MIRROR,
            reader.surface,
            null,
            workerHandler
        ) ?: throw IllegalStateException("系统未能创建屏幕镜像")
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
        synchronized(captureLock) {
            ScreenFrameState.captureActive = false
            ScreenFrameState.analysisStatus = "屏幕采集已停止"
            ScreenFrameState.minimapCandidateSummary = "采集已停止，小地图候选已清除"
            ScreenFrameState.playerMarkerSummary = "采集已停止，方向候选已清除"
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
    }

    override fun onDestroy() {
        releaseCapture()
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
    @Volatile private var sceneEvidenceAtElapsedRealtime: Long = 0L
    @Volatile var selectedMapName: String = "尚未选择地图"
    @Volatile var detectedRegionSummary: String = "等待区域文字"
    @Volatile var spawnRegionSummary: String = "等待部署界面区域线索"
    @Volatile var minimapCandidateSummary: String = "尚未发现小地图候选区域"
    @Volatile var minimapPreferredRegion: String = "自动"
    @Volatile var playerMarkerSummary: String = "尚未发现玩家标记候选"
    @Volatile var sampleSaveStatus: String = "尚未保存识别样本"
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
        sceneEvidenceAtElapsedRealtime = 0L
        detectedRegionSummary = "等待区域文字"
        spawnRegionSummary = "等待部署界面区域线索"
        minimapCandidateSummary = "尚未发现小地图候选区域"
        playerMarkerSummary = "尚未发现玩家标记候选"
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
            "样本保存：$sampleSaveStatus",
            "采集：${if (captureActive) "运行中" else "未启动"}",
            "画面尺寸：${lastWidth}×${lastHeight}",
            "累计帧数：$frameCount",
            "识别状态：$analysisStatus",
            "OCR 文字：",
            lastOcrText.ifBlank { "（无）" }
        ).joinToString("\n")
    }

    fun recordMinimapCandidate(candidate: MinimapCandidate?, stable: Boolean = false) {
        minimapCandidateSummary = candidate?.let {
            if (stable) {
                "连续帧确认区域 ${it.corner}，视觉评分 ${it.confidence}/100（仍是 HUD 候选）"
            } else {
                "区域 ${it.corner} 有圆形 HUD 候选，评分 ${it.confidence}/100，等待下一帧复核"
            }
        } ?: "未发现足够明显的圆形小地图候选区域"
    }

    fun recordPlayerMarkerCandidate(
        candidate: PlayerMarkerCandidate?,
        minimapReady: Boolean = true,
        gameplayReady: Boolean = true
    ) {
        playerMarkerSummary = PlayerMarkerStatusFormatter.format(
            candidate = candidate,
            minimapReady = minimapReady,
            gameplayReady = gameplayReady
        )
    }

    fun isGameplayConfirmed(nowElapsedRealtime: Long = android.os.SystemClock.elapsedRealtime()): Boolean =
        sceneName == "对局界面" && sceneConfidence >= 60 &&
            SceneEvidenceFreshness.isFresh(sceneEvidenceAtElapsedRealtime, nowElapsedRealtime)

    fun recordOcr(text: String) {
        sceneEvidenceAtElapsedRealtime = android.os.SystemClock.elapsedRealtime()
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
