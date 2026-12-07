package com.nova.deltaassistant

import android.app.Activity
import android.app.AlertDialog
import android.content.Intent
import android.media.projection.MediaProjectionManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.view.ViewGroup
import android.widget.Button
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import android.widget.Toast

class MainActivity : Activity() {
    private val overlayRequest = 4102
    private val screenCaptureRequest = 4103
    private val mapImportRequest = 4104
    private var selectedMap: DeltaMap? = null
    private lateinit var selectionStatus: TextView

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        render()
    }

    private fun render() {
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(20), dp(28), dp(20), dp(20))
        }
        root.addView(TextView(this).apply {
            text = "NOVA  /  DELTA ASSISTANT"
            textSize = 22f
        })
        root.addView(TextView(this).apply {
            text = "V2 烽火地带导航助手"
            textSize = 16f
            setPadding(0, dp(8), 0, dp(12))
        })
        selectionStatus = TextView(this).apply {
            text = "请选择本局地图"
            textSize = 14f
            setPadding(0, 0, 0, dp(10))
        }
        root.addView(selectionStatus)
        root.addView(Button(this).apply {
            text = "导入地图点位 JSON"
            setOnClickListener {
                val picker = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
                    addCategory(Intent.CATEGORY_OPENABLE)
                    type = "application/json"
                }
                startActivityForResult(picker, mapImportRequest)
            }
        })
        root.addView(TextView(this).apply {
            text = "可导入你核对过的出生点、红色物资、房卡、撤离点和路线数据；不会自动生成或猜测坐标。"
            textSize = 11f
            setPadding(0, dp(4), 0, dp(8))
        })

        val maps = runCatching { MapCatalogRepository(this).load() }.getOrElse {
            Toast.makeText(this, "地图目录读取失败：${it.message}", Toast.LENGTH_LONG).show()
            emptyList()
        }
        val scroll = ScrollView(this)
        val mapList = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        maps.forEach { map ->
            val item = LinearLayout(this).apply {
                orientation = LinearLayout.VERTICAL
                setPadding(dp(12), dp(8), dp(12), dp(8))
            }
            item.addView(TextView(this).apply {
                text = map.name
                textSize = 17f
            })
            item.addView(TextView(this).apply {
                text = "版本：${map.variants.joinToString(" / ")}\n区域：${map.regions.size}  |  撤离参考：${map.extractionReferences.size}\n点位：${map.points.size}（出生 ${map.points.count { it.type == PointType.SPAWN }} / 大红 ${map.points.count { it.type == PointType.HIGH_VALUE_LOOT }} / 房卡 ${map.points.count { it.type == PointType.KEYCARD }} / 撤离 ${map.points.count { it.type == PointType.EXTRACTION }}）\n已核实：${map.points.count { it.verification == Verification.VERIFIED }} 点 / 路线：${map.connections.count { it.verification == Verification.VERIFIED }} 条\n状态：${if (map.points.isEmpty()) "坐标待导入" else map.dataStatus}"
                textSize = 12f
            })
            item.addView(Button(this).apply {
                text = "选择此地图"
                setOnClickListener {
                    selectedMap = map
                    ScreenFrameState.selectedMapName = map.name
                    selectionStatus.text = buildString {
                        append("当前地图：${map.name}\n")
                        append("已录入精确坐标：${map.points.size}（仅 VERIFIED 点位可用于导航）\n")
                        append("区域索引：${map.regions.joinToString("、").ifBlank { "暂无" }}\n\n")
                        append("撤离参考：\n")
                        append(map.extractionReferences.joinToString("\n").ifBlank { "暂无资料" })
                        append("\n\n注意：以上为区域与条件文字参考，不代表地图精确坐标或本局出口已开放。")
                    }
                    Toast.makeText(this@MainActivity, "已选择 ${map.name}", Toast.LENGTH_SHORT).show()
                }
            })
            item.addView(Button(this).apply {
                text = "规划已核实路线"
                setOnClickListener { showRoutePlanner(map) }
            })
            mapList.addView(item)
            mapList.addView(android.view.View(this).apply {
                setBackgroundColor(0x22000000)
            }, ViewGroup.LayoutParams(-1, dp(1)))
        }
        scroll.addView(mapList)
        root.addView(scroll, LinearLayout.LayoutParams(-1, 0, 1f))

        root.addView(Button(this).apply {
            text = "开启悬浮导航"
            setOnClickListener { startOverlay() }
        })
        root.addView(Button(this).apply {
            text = "校准小地图所在区域"
            setOnClickListener { showMinimapRegionDialog() }
        })
        root.addView(Button(this).apply {
            text = "开启屏幕识别（需系统授权）"
            setOnClickListener {
                val manager = getSystemService(MEDIA_PROJECTION_SERVICE) as MediaProjectionManager
                startActivityForResult(manager.createScreenCaptureIntent(), screenCaptureRequest)
            }
        })
        root.addView(Button(this).apply {
            text = "停止屏幕识别"
            setOnClickListener { stopService(Intent(this@MainActivity, ScreenCaptureService::class.java)) }
        })
        root.addView(Button(this).apply {
            text = "停止悬浮窗"
            setOnClickListener { stopService(Intent(this@MainActivity, OverlayService::class.java)) }
        })
        root.addView(Button(this).apply {
            text = "打开官方互动地图（外部浏览器）"
            setOnClickListener {
                startActivity(Intent(Intent.ACTION_VIEW, Uri.parse("https://df.qq.com/cp/a20240729directory/")))
            }
        })
        root.addView(Button(this).apply {
            text = "打开社区互动地图（出生点/物资/撤离）"
            setOnClickListener {
                startActivity(Intent(this@MainActivity, MapReferenceActivity::class.java))
            }
        })
        setContentView(root)
    }


    private fun showMinimapRegionDialog() {
        val regions = arrayOf("自动", "上左", "上中", "上右", "中左", "屏幕中央", "中右", "下左", "下中", "下右")
        val prefs = getSharedPreferences("nova_settings", MODE_PRIVATE)
        val current = prefs.getString("minimap_region", "自动") ?: "自动"
        val selected = regions.indexOf(current).coerceAtLeast(0)
        AlertDialog.Builder(this)
            .setTitle("选择小地图所在区域")
            .setSingleChoiceItems(regions, selected) { dialog, which ->
                val region = regions[which]
                prefs.edit().putString("minimap_region", region).apply()
                ScreenFrameState.minimapPreferredRegion = region
                Toast.makeText(this, "小地图搜索区域：$region", Toast.LENGTH_SHORT).show()
                dialog.dismiss()
            }
            .setNegativeButton("取消", null)
            .show()
    }

    private fun showRoutePlanner(map: DeltaMap) {
        val verified = map.points.filter { it.verification == Verification.VERIFIED }
        if (verified.size < 2) {
            Toast.makeText(this, "${map.name} 已核实点位不足，暂时无法规划路线", Toast.LENGTH_LONG).show()
            return
        }
        val labels = verified.map { "${it.name}（${pointTypeLabel(it.type)}）" }.toTypedArray()
        AlertDialog.Builder(this)
            .setTitle("选择路线起点 · ${map.name}")
            .setItems(labels) { _, startIndex ->
                val start = verified[startIndex]
                AlertDialog.Builder(this)
                    .setTitle("选择路线目标")
                    .setItems(labels) { _, targetIndex ->
                        val target = verified[targetIndex]
                        val path = RoutePlanner().shortestPath(map, start.id, target.id)
                        if (path.isEmpty()) {
                            AlertDialog.Builder(this)
                                .setTitle("暂时没有可用路线")
                                .setMessage("起点和目标虽然已核实，但它们之间没有完整的 VERIFIED 路线连接。")
                                .setPositiveButton("知道了", null)
                                .show()
                        } else {
                            val names = path.mapIndexed { index, point -> "${index + 1}. ${point.name}" }
                            val totalCost = path.zipWithNext().sumOf { (a, b) ->
                                map.connections.firstOrNull {
                                    ((it.from == a.id && it.to == b.id) ||
                                        (it.from == b.id && it.to == a.id)) &&
                                        it.verification == Verification.VERIFIED
                                }?.cost ?: 0.0
                            }
                            AlertDialog.Builder(this)
                                .setTitle("已核实路线 · ${path.size} 个点")
                                .setMessage(names.joinToString("\n") + "\n\n路线权重合计：$totalCost")
                                .setPositiveButton("完成", null)
                                .show()
                        }
                    }
                    .setNegativeButton("取消", null)
                    .show()
            }
            .setNegativeButton("取消", null)
            .show()
    }

    private fun pointTypeLabel(type: PointType): String = when (type) {
        PointType.SPAWN -> "出生点"
        PointType.HIGH_VALUE_LOOT -> "普通高价值物资"
        PointType.SPECIALTY_LOOT -> "地图特产大红"
        PointType.KEYCARD -> "房卡"
        PointType.EXTRACTION -> "撤离点"
        PointType.LANDMARK -> "地标"
        PointType.DANGER -> "危险区域"
    }

    private fun startOverlay() {
        if (Settings.canDrawOverlays(this)) {
            val intent = Intent(this, OverlayService::class.java)
            intent.putExtra(OverlayService.EXTRA_MAP_NAME, selectedMap?.name ?: "尚未选择地图")
            startService(intent)
            Toast.makeText(this, "NOVA 悬浮窗已启动", Toast.LENGTH_SHORT).show()
        } else {
            startActivityForResult(
                Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:$packageName")),
                overlayRequest
            )
        }
    }

    private fun dp(value: Int): Int = (value * resources.displayMetrics.density).toInt()

    @Deprecated("Deprecated by Android; retained for compatibility")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        when (requestCode) {
            overlayRequest -> if (Settings.canDrawOverlays(this)) startOverlay()
            mapImportRequest -> {
                if (resultCode == RESULT_OK && data?.data != null) {
                    runCatching { MapCatalogRepository(this).importFrom(data.data!!) }
                        .onSuccess { count ->
                            Toast.makeText(this, "地图数据已导入：$count 个点位", Toast.LENGTH_LONG).show()
                            render()
                        }
                        .onFailure {
                            Toast.makeText(this, "导入失败：${it.message}", Toast.LENGTH_LONG).show()
                        }
                }
            }
            screenCaptureRequest -> {
                if (resultCode == RESULT_OK && data != null) {
                    val serviceIntent = Intent(this, ScreenCaptureService::class.java).apply {
                        putExtra(ScreenCaptureService.EXTRA_RESULT_CODE, resultCode)
                        putExtra(ScreenCaptureService.EXTRA_RESULT_DATA, data)
                    }
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) startForegroundService(serviceIntent)
                    else startService(serviceIntent)
                    Toast.makeText(this, "屏幕采集已获授权，正在启动", Toast.LENGTH_SHORT).show()
                } else {
                    Toast.makeText(this, "未授权屏幕采集", Toast.LENGTH_SHORT).show()
                }
            }
        }
    }
}
