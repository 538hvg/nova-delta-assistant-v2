package com.nova.deltaassistant

import android.app.Service
import android.content.Intent
import android.graphics.Color
import android.graphics.PixelFormat
import android.os.Build
import android.os.IBinder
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
    private var collapsed = false
    private var selectedMapName = "尚未选择地图"

    override fun onCreate() {
        super.onCreate()
        windowManager = getSystemService(WINDOW_SERVICE) as WindowManager
        buildPanel()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        selectedMapName = intent?.getStringExtra(EXTRA_MAP_NAME) ?: selectedMapName
        mapStatus?.text = "当前地图：$selectedMapName\n出生点：等待识别\n路线：等待目标选择"
        return START_STICKY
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
            text = "当前地图：$selectedMapName\n出生点：等待识别\n路线：等待目标选择"
            textSize = 11f
            setTextColor(Color.WHITE)
        }
        content.addView(mapStatus)
        content.addView(TextView(this).apply {
            text = "面板可拖动和收起。地图点位与路线仅使用已核实资料。"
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
        root?.let { view -> runCatching { windowManager?.removeView(view) } }
        root = null
        body = null
        layoutParams = null
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null
}
