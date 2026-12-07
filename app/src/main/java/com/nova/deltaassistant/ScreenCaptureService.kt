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

internal data class CaptureDimensions(val width: Int, val height: Int)

internal fun calculateCaptureDimensions(width: Int, height: Int, maxEdge: Int = 1280): CaptureDimensions {
    require(width > 0 && height > 0 && maxEdge > 0)
    val scale = minOf(1f, maxEdge.toFloat() / maxOf(width, height))
    return CaptureDimensions(
        width = (width * scale).toInt().coerceAtLeast(1),
        height = (height * scale).toInt().coerceAtLeast(1)
    )
}

class ScreenCaptureService : Service() {
    companion object {
        const val EXTRA_RESULT_CODE = "capture_result_code"
        const val EXTRA_RESULT_DATA = "capture_result_data"
        const val ACTION_SAVE_SAMPLE = "com.nova.deltaassistant.action.SAVE_SAMPLE"
        const val ACTION_SHARE_SAMPLE = "com.nova.deltaassistant.action.SHARE_SAMPLE"
        private const val CHANNEL_ID = "nova_screen_capture"
        private const val NOTIFICATION_ID = 4104
        private const val MAX_CAPTURE_WIDTH = 1280
    }

    private var projection: MediaProjection? = null
    private var virtualDisplay: VirtualDisplay? = null
    private var imageReader: ImageReader? = null
    private var worker: HandlerThread? = null
    private var workerHandler: Handler? = null
    private var frameAnalyzer: FrameAnalyzer? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (intent?.action == ACTION_SAVE_SAMPLE) {
            ScreenFrameState.sampleSaveStatus = frameAnalyzer?.saveLatestSample(this)
                ?: "保存失败：屏幕识别尚未启动"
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
            .setContentText("屏幕采集中；低分辨率本地分析已启用")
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

        val captureSize = calculateCaptureDimensions(metrics.widthPixels, metrics.heightPixels, MAX_CAPTURE_WIDTH)
        val captureWidth = captureSize.width
        val captureHeight = captureSize.height

        ScreenFrameState.reset()
        val minimapPrefs = getSharedPreferences("nova_settings", MODE_PRIVATE)
        ScreenFrameState.minimapPreferredRegion = minimapPrefs.getString("minimap_region", "自动") ?: "自动"
        ScreenFrameState.minimapCropProfile = if (minimapPrefs.getBoolean("minimap_custom_enabled", false)) {
            runCatching {
                MinimapCropProfile(
                    left = minimapPrefs.getInt("minimap_custom_left", 2) / 100.0,
                    top = minimapPrefs.getInt("minimap_custom_top", 2) / 100.0,
                    size = minimapPrefs.getInt("minimap_custom_size", 32).coerceIn(28, 45) / 100.0
                )
            }.getOrNull()
        } else null
        ScreenFrameState.mapCatalog = runCatching { MapCatalogRepository(this).load() }.getOrDefault(emptyList())
        ScreenFrameState.captureActive = true
        worker = HandlerThread("NOVA-ScreenCapture").apply { start() }
        workerHandler = Handler(worker!!.looper)
        frameAnalyzer = FrameAnalyzer()
        val reader = ImageReader.newInstance(
            captureWidth, captureHeight,
            android.graphics.PixelFormat.RGBA_8888, 2
        )
        imageReader = reader
        reader.setOnImageAvailableListener({ source ->
            val image = source.acquireLatestImage() ?: return@setOnImageAvailableListener
            try {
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
            metrics.densityDpi,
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
        // Never leave a previously calibrated arrow visible after capture stops.
        ScreenFrameState.clearNavigationHint()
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

    /** The user's map selection is authoritative; OCR is supporting evidence only. */
    fun selectMap(name: String) {
        val next = name.trim().takeIf { it.isNotEmpty() } ?: "尚未选择地图"
        if (selectedMapName == next) return
        selectedMapName = next
        recognizedMapName = null
        detectedRegionSummary = "等待所选地图的区域线索"
        spawnRegionSummary = "等待部署界面区域线索"
        clearNavigationHint()
    }
    @Volatile var spawnRegionSummary: String = "等待部署界面区域线索"
    @Volatile var minimapCandidateSummary: String = "尚未发现小地图候选区域"
    @Volatile var minimapPreferredRegion: String = "自动"
    @Volatile var minimapCropProfile: MinimapCropProfile? = null
    @Volatile var compassSummary: String = "尚未识别到罗盘角度"
    @Volatile var compassRawSummary: String = "暂无原始罗盘读数"
    @Volatile var compassHeadingDegrees: Int? = null
        private set
    @Volatile var playerMarkerSummary: String = "尚未发现玩家标记候选"
    @Volatile var headingCalibrationSummary: String = "尚未获得同步的小地图方向与罗盘样本"
        private set
    @Volatile var sampleSaveStatus: String = "尚未保存识别样本"
    @Volatile var mapCatalog: List<DeltaMap> = emptyList()
    @Volatile var navigationBearingDegrees: Double? = null
        private set
    @Volatile var navigationTargetLabel: String = ""
        private set
    @Volatile var navigationConfidence: Int = 0
        private set
    @Volatile var navigationReadinessSummary: String = "未通过定位安全检查"
        private set

    /**
     * Publishes only after the fail-closed readiness gate confirms a unique map,
     * verified target, calibrated player map position, stable heading and fresh pose.
     */
    fun publishNavigationHint(
        bearingDegrees: Double?,
        targetLabel: String,
        confidence: Int,
        readinessInput: NavigationReadinessInput
    ) {
        val readiness = NavigationReadinessGate.evaluate(readinessInput)
        navigationReadinessSummary = readiness.reason.name
        val valid = bearingDegrees?.takeIf {
            it.isFinite() && confidence >= 80 && readiness.ready
        }
        navigationBearingDegrees = valid?.let { ((it % 360.0) + 360.0) % 360.0 }
        navigationTargetLabel = if (valid != null) targetLabel.take(24) else ""
        navigationConfidence = if (valid != null) confidence.coerceIn(0, 100) else 0
    }

    fun clearNavigationHint() {
        navigationBearingDegrees = null
        navigationTargetLabel = ""
        navigationConfidence = 0
        navigationReadinessSummary = "未通过定位安全检查"
    }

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
        headingCalibrationSummary = "尚未获得同步的小地图方向与罗盘样本"
        compassSummary = "尚未识别到罗盘角度"
        compassRawSummary = "暂无原始罗盘读数"
        compassHeadingDegrees = null
        sampleSaveStatus = "尚未保存识别样本"
        clearNavigationHint()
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
        val map = selectedMapName.takeIf { it != "尚未选择地图" } ?: recognizedMapName ?: selectedMapName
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
            "小地图精确裁剪：${minimapCropProfile?.let { "左 ${it.left} / 上 ${it.top} / 边长 ${it.size}" } ?: "自动检测"}",
            "小地图候选：$minimapCandidateSummary",
            "罗盘原始证据：$compassRawSummary",
            "罗盘稳定读数：$compassSummary",
            "玩家标记候选：$playerMarkerSummary",
            "方向映射校准：$headingCalibrationSummary",
            "导航箭头：${navigationBearingDegrees?.let { "${it.toInt()}° / $navigationConfidence%" } ?: "等待校准"}",
            "导航安全门：$navigationReadinessSummary",
            "样本保存：$sampleSaveStatus",
            "采集：${if (captureActive) "运行中" else "未启动"}",
            "画面尺寸：${lastWidth}×${lastHeight}",
            "累计帧数：$frameCount",
            "识别状态：$analysisStatus",
            "OCR 文字：",
            lastOcrText.ifBlank { "（无）" }
        ).joinToString("\n")
    }

    fun recordCompass(raw: CompassHudReading?, stable: CompassHudReading?) {
        compassRawSummary = raw?.let { "顶部 HUD 候选 ${it.headingDegrees}°（规则分 ${it.confidence}，文字 ${it.sourceText}）" }
            ?: "顶部 HUD 未发现明确的度数标记"
        compassHeadingDegrees = stable?.headingDegrees
        compassSummary = stable?.let {
            "连续帧确认方向 ${it.headingDegrees}°（规则分 ${it.confidence}；仅作方向证据，尚未用于导航）"
        } ?: "等待连续多帧确认"
        // A missing/unstable heading invalidates any previously rendered direction.
        if (stable == null) clearNavigationHint()
    }

    fun recordMinimapCandidate(candidate: MinimapCandidate?) {
        minimapCandidateSummary = candidate?.let {
            "区域 ${it.corner} 有圆形 HUD 候选，视觉评分 ${it.confidence}/100（尚未确认小地图）"
        } ?: "未发现足够明显的圆形小地图候选区域"
    }

    fun recordPlayerMarkerCandidate(candidate: PlayerMarkerCandidate?) {
        playerMarkerSummary = candidate?.let {
            "中心附近发现亮色形状候选，评分 ${it.confidence}/100，方向角约 ${it.headingDegrees.toInt()}°（未确认玩家箭头）"
        } ?: "小地图中心未发现可信亮色标记候选"
    }

    fun recordHeadingCalibration(calibration: HeadingCalibration?) {
        headingCalibrationSummary = calibration?.let {
            "已建立小地图图标方向→罗盘方向映射：偏移 ${it.offsetDegrees.toInt()}°，一致性 ${(it.resultantLength * 100).toInt()}%，样本 ${it.sampleCount} 组；尚不代表玩家全局坐标"
        } ?: "同步样本不足或方向不一致；不用于导航"
    }

    fun recordOcr(text: String) {
        lastOcrText = text.take(500)
        val detectedMap = MapNameMatcher.detect(text)
        val previousSelection = selectedMapName.takeIf { it != "尚未选择地图" }
        // A unique map name visible in the captured game frame is the strongest
        // evidence for the current match. This lets the app follow the map chosen
        // in-game without asking the player to select it twice.
        if (detectedMap != null) selectMap(detectedMap)
        recognizedMapName = detectedMap
        val sceneEvidence = ScreenSceneClassifier.analyze(text)
        sceneName = sceneEvidence.scene
        sceneConfidence = sceneEvidence.confidence
        sceneEvidenceSummary = sceneEvidence.matchedSignals.joinToString("、").ifBlank { "暂无明确线索" }
        val activeMapName = detectedMap ?: previousSelection ?: selectedMapName.takeIf { it != "尚未选择地图" }
        val mapForRegions = mapCatalog.firstOrNull { it.name == activeMapName }
        val regionEvidence = MapRegionMatcher.detectEvidence(text, mapForRegions?.regions.orEmpty())
        val matchedRegions = regionEvidence.map { it.region }
        detectedRegionSummary = when (regionEvidence.size) {
            0 -> "未检测到可信区域文字"
            1 -> "区域线索：${regionEvidence.first().region}（文字匹配 ${regionEvidence.first().confidence}%）"
            else -> "区域候选：${regionEvidence.take(3).joinToString("、") { "${it.region} ${it.confidence}%" }}"
        }
        spawnRegionSummary = SpawnRegionMatcher.detect(sceneEvidence.scene, matchedRegions)
        analysisStatus = when {
            detectedMap != null -> "已从录屏画面确认本局地图：$detectedMap"
            activeMapName != null -> "当前地图沿用已确认选择：$activeMapName；继续读取区域线索"
            text.isNotBlank() -> "OCR 已运行，尚未识别到明确地图名"
            else -> "OCR 已运行，当前画面未检测到文字"
        }
    }
}
