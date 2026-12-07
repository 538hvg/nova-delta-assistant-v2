package com.nova.deltaassistant

import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.provider.Settings
import android.view.Gravity
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast

class MainActivity : Activity() {
    private val overlayRequest = 4102

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        render()
    }

    private fun render() {
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(28, 36, 28, 24)
            gravity = Gravity.CENTER_HORIZONTAL
        }
        root.addView(TextView(this).apply {
            text = "NOVA  /  DELTA ASSISTANT"
            textSize = 22f
        })
        root.addView(TextView(this).apply {
            text = "\nV2 导航助手\n\n• 悬浮导航面板\n• 本地地图数据引擎\n• 出生点与资源点路线规划\n\n当前地图数据正在整理，未核实的位置不会显示为真实点位。"
            textSize = 16f
        })
        root.addView(Button(this).apply {
            text = "开启悬浮窗"
            setOnClickListener {
                if (Settings.canDrawOverlays(this@MainActivity)) {
                    startService(Intent(this@MainActivity, OverlayService::class.java))
                    Toast.makeText(this@MainActivity, "NOVA 悬浮窗已启动", Toast.LENGTH_SHORT).show()
                } else {
                    startActivityForResult(
                        Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:$packageName")),
                        overlayRequest
                    )
                }
            }
        })
        root.addView(Button(this).apply {
            text = "停止悬浮窗"
            setOnClickListener { stopService(Intent(this@MainActivity, OverlayService::class.java)) }
        })
        setContentView(root)
    }

    @Deprecated("Deprecated by Android; retained for compatibility")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode == overlayRequest && Settings.canDrawOverlays(this)) render()
    }
}