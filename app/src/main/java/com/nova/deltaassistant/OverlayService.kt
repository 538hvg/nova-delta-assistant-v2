package com.nova.deltaassistant

import android.app.Service
import android.content.Intent
import android.graphics.Color
import android.graphics.PixelFormat
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.WindowManager
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView

class OverlayService : Service() {
    companion object { const val EXTRA_MAP_NAME = "extra_map_name" }

    private var windowManager: WindowManager? = null
    private var root: LinearLayout? = null
    private var body: LinearLayout? = null
    private var mapStatus: TextView? = null
    private var navigationOverlay: NavigationOverlayView? = null
    private var navigationLayoutParams: WindowManager.LayoutParams? = null
    private var layoutParams: WindowManager.LayoutParams? = null
    private var collapsed = false
    private var selectedMapName = "尚未选择地图"
    private var lastRenderedStatus = ""
    private val uiHandler = Handler(Looper.getMainLooper())
    private val refresh = object : Runnable {
        override fun run() {
            refreshStatus()
            uiHandler.postDelayed(this, 2000L)
        }
    }

    override fun onCreate() {
        super.onCreate()
        windowManager = getSystemService(WINDOW_SERVICE) as WindowManager
        buildPanel()
        buildNavigationOverlay()
        uiHandler.post(refresh)
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        selectedMapName = intent?.getStringExtra(EXTRA_MAP_NAME) ?: selectedMapName
        ScreenFrameState.selectMap(selectedMapName)
        refreshStatus()
        return START_STICKY
    }

    private fun refreshStatus() {
        val map = ScreenFrameState.selectedMapName.takeIf { it != "尚未选择地图" }
            ?: ScreenFrameState.recognizedMapName
            ?: selectedMapName
        val capture = if (ScreenFrameState.captureActive) {
            if (ScreenFrameState.frameCount > 0) "采集正常 · ${ScreenFrameState.lastWidth}×${ScreenFrameState.lastHeight}"
            else "采集中，等待首帧"
        } else "屏幕采集未启动"
        val ocr = ScreenFrameState.lastOcrText.replace(Regex("\\s+"), " ").take(52).ifBlank { "尚未识别到文字" }
        val marker = ScreenFrameState.playerMarkerSummary
            .takeIf { it.contains("候选") && !it.contains("未发现") }
            ?: "玩家方向未确认"
        // Never display a saved route from another map after the game/map selection changes.
        val activePlan = NavigationPlanStore.load(this)?.takeIf { it.mapName == map }
        val legacyPrefs = getSharedPreferences("nova_targets", MODE_PRIVATE)
        val legacyTargetMap = legacyPrefs.getString("target_map", null)
        val legacyTargets = if (legacyTargetMap == map) {
            legacyPrefs.getString("target_list", "").orEmpty()
                .lineSequence().filter { it.isNotBlank() }.toList()
        } else emptyList()
        val legacyIndex = legacyPrefs.getInt("target_index", 0)
        val legacyTarget = legacyTargets.getOrNull(legacyIndex)?.split("|")
        val route = activePlan?.let { plan ->
            val stop = plan.currentStop
            if (stop == null) "路线目标已全部完成"
            else "路线：${plan.mapName} · ${plan.currentIndex + 1}/${plan.stops.size} · ${stop.name}（${stop.floor}）"
        } ?: legacyTarget?.let { fields ->
            "检查目标：${fields.getOrNull(0).orEmpty()} · ${fields.getOrNull(1).orEmpty()}（${legacyIndex + 1}/${legacyTargets.size}）"
        } ?: if (legacyTargets.isNotEmpty() && legacyIndex >= legacyTargets.size) {
            "本局检查目标已全部完成"
        } else if (ScreenFrameState.recognizedMapName != null) {
            "地图已识别；精确点位/路网尚未导入"
        } else {
            "等待确认地图；当前无可用自动路线"
        }
        val navStatus = ScreenFrameState.navigationBearingDegrees?.let { "箭头：${it.toInt()}°（校准置信度 ${ScreenFrameState.navigationConfidence}%）" }
            ?: "箭头：暂不显示（安全门：${ScreenFrameState.navigationReadinessSummary}）"
        val position = "当前位置：尚未完成小地图全局定位（不会猜位置）"
        val status = "NOVA · $map\n" +
            "$capture · ${ScreenFrameState.analysisStatus}\n" +
            "$position\n" +
            "区域线索：${ScreenFrameState.detectedRegionSummary.take(34)}\n" +
            "小地图：${ScreenFrameState.minimapCandidateSummary.take(34)}\n" +
            "方向：$marker\n" +
            "画面：$ocr\n" +
            "导航：$route\n" + navStatus
        if (status != lastRenderedStatus) {
            mapStatus?.text = status
            lastRenderedStatus = status
        }
        navigationOverlay?.setNavigationHint(
            ScreenFrameState.navigationBearingDegrees,
            ScreenFrameState.navigationTargetLabel,
            ScreenFrameState.navigationConfidence
        )
    }

    private fun buildNavigationOverlay() {
        val view = NavigationOverlayView(this)
        val params = WindowManager.LayoutParams(
            WindowManager.LayoutParams.MATCH_PARENT,
            WindowManager.LayoutParams.MATCH_PARENT,
            overlayWindowType(),
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
                WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE or
                WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN or
                WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,
            PixelFormat.TRANSLUCENT
        ).apply { gravity = Gravity.TOP or Gravity.START }
        runCatching {
            windowManager?.addView(view, params)
            navigationOverlay = view
            navigationLayoutParams = params
        }.onFailure {
            ScreenFrameState.analysisStatus = "导航透明层创建失败：${it.javaClass.simpleName}"
        }
    }

    private fun buildPanel() {
        val container = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(Color.rgb(25, 34, 48))
            setPadding(dp(10), dp(8), dp(10), dp(8))
        }
        val header = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
        }
        val title = TextView(this).apply {
            text = "NOVA  •  导航助手"
            textSize = 13f
            setTextColor(Color.WHITE)
            setPadding(dp(4), dp(8), dp(8), dp(8))
        }
        header.addView(title, LinearLayout.LayoutParams(0, -2, 1f))
        val fold = Button(this).apply {
            text = "收起"
            textSize = 10f
            setPadding(dp(4), 0, dp(4), 0)
            setOnClickListener { toggleBody(this) }
        }
        val close = Button(this).apply {
            text = "×"
            textSize = 13f
            setPadding(dp(4), 0, dp(4), 0)
            setOnClickListener { stopSelf() }
        }
        header.addView(fold)
        header.addView(close)
        header.setOnTouchListener(DragTouchListener())
        container.addView(header)

        mapStatus = TextView(this).apply {
            text = "NOVA · $selectedMapName\n等待屏幕采集与画面识别"
            textSize = 11f
            setTextColor(Color.WHITE)
            maxWidth = dp(300)
            maxLines = 10
            setPadding(dp(8), dp(6), dp(8), dp(8))
        }
        container.addView(mapStatus)
        val content = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(4), dp(4), dp(4), dp(4))
        }
        content.addView(Button(this).apply {
            text = "保存当前识别样本"
            textSize = 10f
            setOnClickListener {
                val saveIntent = Intent(this@OverlayService, ScreenCaptureService::class.java).apply {
                    action = ScreenCaptureService.ACTION_SAVE_SAMPLE
                }
                startService(saveIntent)
                ScreenFrameState.sampleSaveStatus = "正在保存最近一帧识别画面…"
                refreshStatus()
            }
        })
        content.addView(Button(this).apply {
            text = "打开出生点/物资路线参考"
            textSize = 10f
            setOnClickListener { openCurrentMapRouteTool() }
        })
        content.addView(Button(this).apply {
            text = "打开特产大红/露天刷红地图"
            textSize = 10f
            setOnClickListener { openCurrentMapSpecialtyTool() }
        })
        content.addView(Button(this).apply {
            text = "完成当前目标 → 下一个"
            textSize = 10f
            setOnClickListener { advanceTarget() }
        })
        content.addView(Button(this).apply {
            text = "上一个目标"
            textSize = 10f
            setOnClickListener { previousTarget() }
        })
        content.addView(Button(this).apply {
            text = "清空本局目标"
            textSize = 10f
            setOnClickListener { clearTargets() }
        })
        content.addView(Button(this).apply {
            text = "分享最近保存的样本"
            textSize = 10f
            setOnClickListener {
                val shareIntent = Intent(this@OverlayService, ScreenCaptureService::class.java).apply {
                    action = ScreenCaptureService.ACTION_SHARE_SAMPLE
                }
                startService(shareIntent)
            }
        })
        content.addView(Button(this).apply {
            text = "分享识别诊断报告"
            textSize = 10f
            setOnClickListener {
                val send = Intent(Intent.ACTION_SEND).apply {
                    type = "text/plain"
                    putExtra(Intent.EXTRA_SUBJECT, "NOVA 识别诊断报告")
                    putExtra(Intent.EXTRA_TEXT, ScreenFrameState.buildDiagnosticReport())
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                startActivity(Intent.createChooser(send, "分享 NOVA 识别诊断报告").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
            }
        })
        content.addView(TextView(this).apply {
            text = "本地屏幕 OCR；不读取游戏内存、不上传画面。"
            textSize = 10f
            setTextColor(Color.rgb(180, 195, 215))
            setPadding(0, dp(6), 0, 0)
        })
        body = content
        collapsed = true
        content.visibility = View.GONE
        fold.text = "展开"
        container.addView(content)
        root = container

        val params = WindowManager.LayoutParams(
            WindowManager.LayoutParams.WRAP_CONTENT,
            WindowManager.LayoutParams.WRAP_CONTENT,
            overlayWindowType(),
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
            PixelFormat.TRANSLUCENT
        ).apply {
            gravity = Gravity.TOP or Gravity.END
            x = dp(16)
            y = dp(160)
        }
        layoutParams = params
        runCatching {
            windowManager?.addView(container, params)
        }.onFailure { error ->
            // A revoked or force-granted overlay permission must not crash the service.
            ScreenFrameState.analysisStatus =
                "控制面板悬浮窗不可用：${error.javaClass.simpleName}；请检查系统悬浮窗授权"
            root = null
            body = null
            mapStatus = null
        }
    }

    private fun openCurrentMapRouteTool() {
        val mapName = ScreenFrameState.selectedMapName.takeIf { it != "尚未选择地图" }
            ?: ScreenFrameState.recognizedMapName
            ?: ScreenFrameState.selectedMapName
        val mapId = AllMapSpecialtyGuide.entries.firstOrNull { it.mapName == mapName }?.mapId
        val intent = Intent(this, MapReferenceActivity::class.java).apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            if (mapId != null) putExtra(MapReferenceActivity.EXTRA_MAP_ID, mapId)
            putExtra(MapReferenceActivity.EXTRA_SOURCE_MODE, 1)
        }
        startActivity(intent)
    }

    private fun openCurrentMapSpecialtyTool() {
        val mapName = ScreenFrameState.recognizedMapName
            ?: ScreenFrameState.selectedMapName
        val mapId = AllMapSpecialtyGuide.entries.firstOrNull { it.mapName == mapName }?.mapId
        val intent = Intent(this, MapReferenceActivity::class.java).apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            if (mapId != null) putExtra(MapReferenceActivity.EXTRA_MAP_ID, mapId)
            putExtra(MapReferenceActivity.EXTRA_SOURCE_MODE, 4)
        }
        startActivity(intent)
    }

    private fun activeMapName(): String =
        ScreenFrameState.selectedMapName.takeIf { it != "尚未选择地图" }
            ?: ScreenFrameState.recognizedMapName
            ?: ScreenFrameState.selectedMapName

    private fun advanceTarget() {
        val currentMap = activeMapName()
        val plan = NavigationPlanStore.load(this)?.takeIf { it.mapName == currentMap }
        if (plan != null) {
            NavigationPlanStore.advance(this)
        } else {
            val prefs = getSharedPreferences("nova_targets", MODE_PRIVATE)
            if (prefs.getString("target_map", null) != currentMap) return
            val rows = prefs.getString("target_list", "").orEmpty().lineSequence().filter { it.isNotBlank() }.count()
            val current = prefs.getInt("target_index", 0)
            if (rows > 0) prefs.edit().putInt("target_index", (current + 1).coerceAtMost(rows)).apply()
        }
        refreshStatus()
    }

    private fun previousTarget() {
        val currentMap = activeMapName()
        val plan = NavigationPlanStore.load(this)?.takeIf { it.mapName == currentMap }
        if (plan != null) {
            NavigationPlanStore.previous(this)
        } else {
            val prefs = getSharedPreferences("nova_targets", MODE_PRIVATE)
            if (prefs.getString("target_map", null) != currentMap) return
            val current = prefs.getInt("target_index", 0)
            prefs.edit().putInt("target_index", (current - 1).coerceAtLeast(0)).apply()
        }
        refreshStatus()
    }

    private fun clearTargets() {
        NavigationPlanStore.clear(this)
        getSharedPreferences("nova_targets", MODE_PRIVATE).edit()
            .remove("target_list").remove("target_map").putInt("target_index", 0).apply()
        refreshStatus()
    }

    private fun toggleBody(button: Button) {
        collapsed = !collapsed
        body?.visibility = if (collapsed) View.GONE else View.VISIBLE
        button.text = if (collapsed) "展开" else "收起"
    }

    private fun dp(value: Int): Int = (value * resources.displayMetrics.density).toInt()

    @Suppress("DEPRECATION")
    private fun overlayWindowType(): Int =
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O)
            WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
        else WindowManager.LayoutParams.TYPE_PHONE

    private inner class DragTouchListener : View.OnTouchListener {
        private var startX = 0
        private var startY = 0
        private var touchX = 0f
        private var touchY = 0f

        override fun onTouch(view: View, event: MotionEvent): Boolean {
            val params = layoutParams ?: return false
            when (event.action) {
                MotionEvent.ACTION_DOWN -> {
                    startX = params.x
                    startY = params.y
                    touchX = event.rawX
                    touchY = event.rawY
                    return true
                }
                MotionEvent.ACTION_MOVE -> {
                    params.x = startX - (event.rawX - touchX).toInt()
                    params.y = startY + (event.rawY - touchY).toInt()
                    root?.let { windowManager?.updateViewLayout(it, params) }
                    return true
                }
                MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> return true
            }
            return false
        }
    }

    override fun onDestroy() {
        uiHandler.removeCallbacks(refresh)
        root?.let { view -> runCatching { windowManager?.removeView(view) } }
        navigationOverlay?.let { view -> runCatching { windowManager?.removeView(view) } }
        navigationOverlay = null
        navigationLayoutParams = null
        root = null
        body = null
        layoutParams = null
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null
}
