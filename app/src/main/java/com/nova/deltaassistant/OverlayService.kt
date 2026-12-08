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
    private var layoutParams: WindowManager.LayoutParams? = null
    private var collapsed = true
    private var selectedMapName = "尚未选择地图"
    private val uiHandler = Handler(Looper.getMainLooper())
    private val autoCollapse = Runnable {
        if (!collapsed) toggleBody()
    }
    private val refresh = object : Runnable {
        override fun run() {
            if (collapsed) return
            refreshStatus()
            uiHandler.postDelayed(this, 3000L)
        }
    }

    override fun onCreate() {
        super.onCreate()
        windowManager = getSystemService(WINDOW_SERVICE) as WindowManager
        buildPanel()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        selectedMapName = intent?.getStringExtra(EXTRA_MAP_NAME) ?: selectedMapName
        ScreenFrameState.selectedMapName = selectedMapName
        refreshStatus()
        return START_NOT_STICKY
    }

    private fun refreshStatus() {
        val map = ScreenFrameState.recognizedMapName
        val activeMap = map ?: ScreenFrameState.selectedMapName.takeIf { it != "尚未选择地图" } ?: selectedMapName
        val targetPrefs = getSharedPreferences("nova_targets", MODE_PRIVATE)
        val targetRows = targetPrefs.getString("target_list", "").orEmpty()
            .lineSequence().filter { it.isNotBlank() }.toList()
        val targetIndex = targetPrefs.getInt("target_index", 0).coerceIn(0, targetRows.size)
        val targetStatus = when {
            targetRows.isEmpty() -> "未设置"
            targetIndex >= targetRows.size -> "全部完成（${targetRows.size} 项）"
            else -> OverlayTargetFormatter.format(
                targetRows[targetIndex], targetIndex + 1, targetRows.size
            )
        }
        val routePrefs = getSharedPreferences("nova_route", MODE_PRIVATE)
        val routeRows = routePrefs.getString("route_path", "").orEmpty()
            .lineSequence().filter { it.isNotBlank() }.toList()
        val routeIndex = routePrefs.getInt("route_index", 0).coerceIn(0, routeRows.size)
        val routeMap = routePrefs.getString("route_map", activeMap) ?: activeMap
        val routeTargets = routePrefs.getString("route_targets", "").orEmpty()
            .split('、').map { it.trim() }.filter { it.isNotEmpty() }
        val routeStatus = OverlayRouteFormatter.format(routeMap, routeRows, routeIndex, routeTargets)
        val ocr = ScreenFrameState.lastOcrText.take(100).ifBlank { "暂无可读文字" }
        val frame = if (ScreenFrameState.frameCount > 0) {
            "${ScreenFrameState.lastWidth}×${ScreenFrameState.lastHeight} · ${ScreenFrameState.frameCount} 帧"
        } else "等待屏幕授权"
        mapStatus?.text = "NOVA地图：$activeMap\n样本：${ScreenFrameState.sampleSaveStatus}\n场景：${ScreenFrameState.sceneName}（${ScreenFrameState.sceneConfidence}/100）\n线索：${ScreenFrameState.sceneEvidenceSummary}\n区域：${ScreenFrameState.detectedRegionSummary}\n小地图区域：${ScreenFrameState.minimapPreferredRegion}\n小地图：${ScreenFrameState.minimapCandidateSummary}\n标记：${ScreenFrameState.playerMarkerSummary}\n识别：${ScreenFrameState.analysisStatus}\n采集：${if (ScreenFrameState.captureActive) "运行中" else "未启动"} · $frame\n画面文字：$ocr\n本局目标：$targetStatus\n出生区域：${ScreenFrameState.spawnRegionSummary}\n具体出生编号：尚未确认\n路线：$routeStatus"
    }

    private fun buildPanel() {
        val container = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(Color.rgb(25, 34, 48))
            // Keep the collapsed badge to its actual 34dp touch target.
            setPadding(0, 0, 0, 0)
        }
        val header = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
        }
        val title = TextView(this).apply {
            text = "N"
            textSize = 15f
            gravity = Gravity.CENTER
            setTextColor(Color.WHITE)
            setBackgroundColor(Color.rgb(190, 35, 45))
            setPadding(dp(8), dp(5), dp(8), dp(5))
        }
        title.layoutParams = LinearLayout.LayoutParams(dp(34), dp(34))
        title.isClickable = true
        title.isFocusable = true
        // The badge itself owns both tap and drag gestures. A parent touch listener
        // cannot reliably drag a clickable child, while a child click listener
        // prevents the parent from receiving the gesture.
        title.setOnTouchListener(DragTouchListener())
        header.addView(title)
        container.addView(header)

        val content = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(4), dp(8), dp(4), dp(4))
        }
        mapStatus = TextView(this).apply {
            text = "地图：$selectedMapName\n出生点：等待识别\n路线：等待目标选择"
            textSize = 11f
            setTextColor(Color.WHITE)
            maxWidth = dp(300)
        }
        content.addView(mapStatus)
        content.addView(Button(this).apply {
            text = "关闭悬浮窗"
            textSize = 10f
            setOnClickListener { stopSelf() }
        })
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
            text = "路线下一站"
            textSize = 10f
            setOnClickListener { advanceRouteStep() }
        })
        content.addView(Button(this).apply {
            text = "路线上一站"
            textSize = 10f
            setOnClickListener { previousRouteStep() }
        })
        content.addView(Button(this).apply {
            text = "清除当前路线"
            textSize = 10f
            setOnClickListener { clearRoute() }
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
        container.addView(content)
        content.visibility = View.GONE
        root = container

        val params = WindowManager.LayoutParams(
            WindowManager.LayoutParams.WRAP_CONTENT,
            WindowManager.LayoutParams.WRAP_CONTENT,
            overlayWindowType(),
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
                WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL or
                WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
            PixelFormat.TRANSLUCENT
        ).apply {
            gravity = Gravity.TOP or Gravity.END
            x = getSharedPreferences("nova_overlay", MODE_PRIVATE).getInt("x", dp(8))
            y = getSharedPreferences("nova_overlay", MODE_PRIVATE).getInt("y", dp(120))
        }
        layoutParams = params
        windowManager?.addView(container, params)
        refreshStatus()
    }

    private fun openCurrentMapRouteTool() {
        val mapName = ScreenFrameState.recognizedMapName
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

    private fun advanceTarget() {
        val prefs = getSharedPreferences("nova_targets", MODE_PRIVATE)
        val rows = prefs.getString("target_list", "").orEmpty().lineSequence().filter { it.isNotBlank() }.count()
        val current = prefs.getInt("target_index", 0)
        if (rows > 0) prefs.edit().putInt("target_index", (current + 1).coerceAtMost(rows)).apply()
        refreshStatus()
    }

    private fun previousTarget() {
        val prefs = getSharedPreferences("nova_targets", MODE_PRIVATE)
        val current = prefs.getInt("target_index", 0)
        prefs.edit().putInt("target_index", (current - 1).coerceAtLeast(0)).apply()
        refreshStatus()
    }

    private fun clearTargets() {
        getSharedPreferences("nova_targets", MODE_PRIVATE).edit()
            .remove("target_list").putInt("target_index", 0).apply()
        refreshStatus()
    }

    private fun advanceRouteStep() {
        val prefs = getSharedPreferences("nova_route", MODE_PRIVATE)
        val rows = prefs.getString("route_path", "").orEmpty()
            .lineSequence().filter { it.isNotBlank() }.count()
        if (rows > 0) {
            val current = prefs.getInt("route_index", 0).coerceIn(0, rows)
            prefs.edit().putInt("route_index", (current + 1).coerceAtMost(rows)).apply()
        }
        refreshStatus()
    }

    private fun previousRouteStep() {
        val prefs = getSharedPreferences("nova_route", MODE_PRIVATE)
        val current = prefs.getInt("route_index", 0)
        prefs.edit().putInt("route_index", (current - 1).coerceAtLeast(0)).apply()
        refreshStatus()
    }

    private fun clearRoute() {
        getSharedPreferences("nova_route", MODE_PRIVATE).edit().clear().apply()
        refreshStatus()
    }

    private fun toggleBody() {
        collapsed = !collapsed
        root?.setPadding(
            if (collapsed) 0 else dp(10),
            if (collapsed) 0 else dp(8),
            if (collapsed) 0 else dp(10),
            if (collapsed) 0 else dp(8)
        )
        body?.visibility = if (collapsed) View.GONE else View.VISIBLE
        root?.getChildAt(0)?.let { header ->
            (header as? LinearLayout)?.getChildAt(0)?.let { title ->
                (title as? TextView)?.text = if (collapsed) "N" else "−"
            }
        }
        uiHandler.removeCallbacks(refresh)
        uiHandler.removeCallbacks(autoCollapse)
        if (!collapsed) {
            refreshStatus()
            uiHandler.postDelayed(refresh, 3000L)
            // Keep the large control panel from remaining over the game if the
            // user opens it and forgets to close it. The compact badge remains.
            uiHandler.postDelayed(autoCollapse, 8_000L)
        }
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
        private var moved = false

        override fun onTouch(view: View, event: MotionEvent): Boolean {
            val params = layoutParams ?: return false
            when (event.actionMasked) {
                MotionEvent.ACTION_DOWN -> {
                    startX = params.x
                    startY = params.y
                    touchX = event.rawX
                    touchY = event.rawY
                    moved = false
                    return true
                }
                MotionEvent.ACTION_MOVE -> {
                    val dx = event.rawX - touchX
                    val dy = event.rawY - touchY
                    if (!moved && (kotlin.math.abs(dx) > dp(6) || kotlin.math.abs(dy) > dp(6))) {
                        moved = true
                    }
                    if (moved) {
                        // Clamp the whole overlay, not just the 34dp badge. When the
                        // panel is expanded its body is much wider/taller than the handle.
                        val overlayWidth = root?.width?.takeIf { it > 0 } ?: view.width
                        val overlayHeight = root?.height?.takeIf { it > 0 } ?: view.height
                        val maxX = (resources.displayMetrics.widthPixels - overlayWidth).coerceAtLeast(0)
                        val maxY = (resources.displayMetrics.heightPixels - overlayHeight).coerceAtLeast(0)
                        params.x = (startX - dx.toInt()).coerceIn(0, maxX)
                        params.y = (startY + dy.toInt()).coerceIn(0, maxY)
                        root?.let { viewRoot ->
                            runCatching { windowManager?.updateViewLayout(viewRoot, params) }
                        }
                    }
                    return true
                }
                MotionEvent.ACTION_UP -> {
                    if (moved) {
                        getSharedPreferences("nova_overlay", MODE_PRIVATE).edit()
                            .putInt("x", params.x).putInt("y", params.y).apply()
                    } else {
                        view.performClick()
                        toggleBody()
                    }
                    return true
                }
                MotionEvent.ACTION_CANCEL -> {
                    if (moved) {
                        getSharedPreferences("nova_overlay", MODE_PRIVATE).edit()
                            .putInt("x", params.x).putInt("y", params.y).apply()
                    }
                    return true
                }
            }
            return true
        }
    }

    override fun onDestroy() {
        uiHandler.removeCallbacks(refresh)
        uiHandler.removeCallbacks(autoCollapse)
        root?.let { view -> runCatching { windowManager?.removeView(view) } }
        root = null
        body = null
        layoutParams = null
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null
}
