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
import android.provider.Settings
import android.widget.Toast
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
    private var collapsed = false
    private var selectedMapName = "尚未选择地图"
    private var lastRenderedStatus: String? = null
    private val uiHandler = Handler(Looper.getMainLooper())
    private val refresh = object : Runnable {
        override fun run() {
            if (!collapsed) {
                refreshStatus()
                uiHandler.postDelayed(this, 2000L)
            }
        }
    }

    override fun onCreate() {
        super.onCreate()
        if (!Settings.canDrawOverlays(this)) {
            Toast.makeText(this, "NOVA 缺少悬浮窗权限，请先到系统设置允许‘显示在其他应用上层’", Toast.LENGTH_LONG).show()
            stopSelf()
            return
        }
        windowManager = getSystemService(WINDOW_SERVICE) as WindowManager
        runCatching { buildPanel() }.onFailure { error ->
            Toast.makeText(this, "悬浮窗创建失败：${error.message ?: error.javaClass.simpleName}", Toast.LENGTH_LONG).show()
            stopSelf()
        }
        if (root != null) uiHandler.post(refresh)
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (!Settings.canDrawOverlays(this) || root == null) return START_NOT_STICKY
        selectedMapName = intent?.getStringExtra(EXTRA_MAP_NAME) ?: selectedMapName
        ScreenFrameState.selectedMapName = selectedMapName
        refreshStatus()
        return START_STICKY
    }

    private fun refreshStatus() {
        if (collapsed) return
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
        val ocr = ScreenFrameState.lastOcrText.take(100).ifBlank { "暂无可读文字" }
        val markerCandidate = ScreenFrameState.playerMarkerHeadingDegrees
        val positionText = "未定位（尚未把小地图标记映射到整张地图坐标）"
        val markerDebugText = if (markerCandidate != null) {
            "疑似标记：小地图框内 ${ScreenFrameState.playerMarkerMinimapPosition}；屏幕角度约 ${markerCandidate.toInt()}°（不是罗盘方向）"
        } else {
            "尚未检测到可靠的玩家标记；框内位置：${ScreenFrameState.playerMarkerMinimapPosition}"
        }
        val frame = if (ScreenFrameState.frameCount > 0) {
            "${ScreenFrameState.lastWidth}×${ScreenFrameState.lastHeight} · ${ScreenFrameState.frameCount} 帧"
        } else "等待屏幕授权"
        val statusText = "NOVA地图：$activeMap\n玩家位置：$positionText\n标记检测：$markerDebugText\n目标导航：暂不可计算（缺少已核实玩家坐标/目标坐标）\n样本：${ScreenFrameState.sampleSaveStatus}\n场景：${ScreenFrameState.sceneName}（${ScreenFrameState.sceneConfidence}/100）\n线索：${ScreenFrameState.sceneEvidenceSummary}\n区域：${ScreenFrameState.detectedRegionSummary}\n小地图区域：${ScreenFrameState.minimapPreferredRegion}\n小地图：${ScreenFrameState.minimapCandidateSummary}\n标记：${ScreenFrameState.playerMarkerSummary}\n识别：${ScreenFrameState.analysisStatus}\n采集：${if (ScreenFrameState.captureActive) "运行中" else "未启动"} · $frame\n画面文字：$ocr\n本局目标：$targetStatus\n出生区域：${ScreenFrameState.spawnRegionSummary}\n具体出生编号：尚未确认\n路线：等待已核实地图数据"
        if (statusText != lastRenderedStatus) {
            lastRenderedStatus = statusText
            mapStatus?.text = statusText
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
                val uri = ScreenFrameState.lastSavedSampleUri
                if (uri.isNullOrBlank()) {
                    Toast.makeText(this@OverlayService, "暂无可分享样本；请先保存一帧识别画面", Toast.LENGTH_LONG).show()
                } else {
                    val send = Intent(Intent.ACTION_SEND).apply {
                        type = "image/jpeg"
                        putExtra(Intent.EXTRA_STREAM, android.net.Uri.parse(uri))
                        addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
                    }
                    startActivity(Intent.createChooser(send, "分享 NOVA 游戏画面样本")
                        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
                }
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
        windowManager?.addView(container, params)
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

    private fun toggleBody(button: Button) {
        collapsed = !collapsed
        body?.visibility = if (collapsed) View.GONE else View.VISIBLE
        button.text = if (collapsed) "展开" else "收起"
        if (!collapsed) {
            refreshStatus()
            uiHandler.removeCallbacks(refresh)
            uiHandler.post(refresh)
        } else {
            uiHandler.removeCallbacks(refresh)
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
        root = null
        body = null
        layoutParams = null
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null
}
