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
                text = "版本：${map.variants.joinToString(" / ")}\n区域：${map.regions.size}  |  撤离参考：${map.extractionReferences.size}\n点位：${map.points.size}（出生 ${map.points.count { it.type == PointType.SPAWN }} / 特产大红 ${map.points.count { it.type == PointType.SPECIALTY_LOOT }} / 其他高价值 ${map.points.count { it.type == PointType.HIGH_VALUE_LOOT }} / 房卡 ${map.points.count { it.type == PointType.KEYCARD }} / 撤离 ${map.points.count { it.type == PointType.EXTRACTION }}）\n已核实：${map.points.count { it.verification == Verification.VERIFIED }} 点 / 路线：${map.connections.count { it.verification == Verification.VERIFIED }} 条\n状态：${if (map.points.isEmpty()) "坐标待导入" else map.dataStatus}"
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
                text = "多目标顺路规划"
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
            text = "全地图特产大红点位手册"
            setOnClickListener { showSpaceCitySpecialtyGuide() }
        })
        root.addView(Button(this).apply {
            text = "打开官方互动地图（外部浏览器）"
            setOnClickListener {
                startActivity(Intent(Intent.ACTION_VIEW, Uri.parse("https://df.qq.com/cp/a20240729directory/")))
            }
        })
        root.addView(Button(this).apply {
            text = "打开六图互动地图（物资/出生点/撤离/楼层）"
            setOnClickListener {
                startActivity(Intent(this@MainActivity, MapReferenceActivity::class.java).apply {
                    putExtra(MapReferenceActivity.EXTRA_MAP_ID, selectedMap?.id)
                })
            }
        })
        setContentView(root)
    }


    private fun showSpaceCitySpecialtyGuide() {
        val maps = AllMapSpecialtyGuide.mapNames
        AlertDialog.Builder(this)
            .setTitle("烽火地带 · 全地图特产大红")
            .setItems(maps.toTypedArray()) { _, mapIndex ->
                val mapName = maps[mapIndex]
                val entries = AllMapSpecialtyGuide.entriesForMap(mapName)
                if (entries.isEmpty()) {
                    Toast.makeText(this, "$mapName 暂无已整理条目，后续继续补充", Toast.LENGTH_LONG).show()
                    return@setItems
                }
                val labels = entries.map { "${it.itemName}｜${it.area}" }.toTypedArray()
                AlertDialog.Builder(this)
                    .setTitle("$mapName · 特产大红")
                    .setItems(labels) { _, entryIndex ->
                        val entry = entries[entryIndex]
                        val evidenceLabel = when (entry.evidence) {
                            GuideEvidence.MULTI_SOURCE -> "资料等级：多来源交叉参考"
                            GuideEvidence.SINGLE_SOURCE -> "资料等级：单来源攻略线索"
                            GuideEvidence.CONTAINER_ROUTE -> "资料等级：容器获取路线，不是露天固定点"
                            GuideEvidence.NEEDS_VERIFICATION -> "资料等级：待核对，暂不作为固定导航点"
                        }
                        val positionTypeLabel = when (entry.positionType) {
                            GuidePositionType.FIXED_SPOT -> "固定检查位置线索"
                            GuidePositionType.CONTAINER_ROUTE -> "容器搜寻路线，不是露天固定点"
                            GuidePositionType.PROBABILITY_AREA -> "概率区域，不保证出现"
                            GuidePositionType.AREA_HINT -> "区域级线索，不能当作精准点位"
                        }
                        val coordinateStatusLabel = when (entry.coordinateStatus) {
                            GuideCoordinateStatus.TEXT_ONLY -> "文字资料，尚未完成地图坐标标定"
                            GuideCoordinateStatus.MAP_CALIBRATED -> "已完成地图坐标标定"
                        }
                        val accessLabel = if (entry.requiresAccess) "\n进入条件：可能需要门禁卡、钥匙或特殊权限，请按本局规则确认" else ""
                        AlertDialog.Builder(this)
                            .setTitle("${entry.itemName}｜${entry.area}")
                            .setMessage(
                                entry.details + "\n\n" + evidenceLabel +
                                    "\n点位类型：$positionTypeLabel" +
                                    "\n坐标状态：$coordinateStatusLabel" + accessLabel +
                                    "\n\n说明：刷新概率和本局是否出现由游戏对局决定；NOVA 只负责提示你经过检查，不判断是否刷出。" +
                                    "\n\n当前定位精度：区域/房间级文字资料，尚未全部完成地图坐标校准；不会用猜测坐标生成导航。" +
                                    "\n\n资料来源：${entry.source}"
                            )
                            .setPositiveButton("返回点位列表", null)
                            .show()
                    }
                    .setNegativeButton("返回地图列表", null)
                    .show()
            }
            .setNegativeButton("关闭", null)
            .show()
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
            .setTitle("选择本局起点 · ${map.name}")
            .setItems(labels) { _, startIndex ->
                val start = verified[startIndex]
                val candidates = verified.filter { it.id != start.id }
                val candidateLabels = candidates.map {
                    "${it.name}（${pointTypeLabel(it.type)}）"
                }.toTypedArray()
                val checked = BooleanArray(candidates.size)
                AlertDialog.Builder(this)
                    .setTitle("勾选多个顺路目标")
                    .setMultiChoiceItems(candidateLabels, checked) { _, which, isChecked ->
                        checked[which] = isChecked
                    }
                    .setNegativeButton("取消", null)
                    .setPositiveButton("下一步") { _, _ ->
                        val selectedTargets = candidates.filterIndexed { index, _ -> checked[index] }
                        if (selectedTargets.isEmpty()) {
                            Toast.makeText(this, "至少选择一个目标点", Toast.LENGTH_SHORT).show()
                            return@setPositiveButton
                        }
                        val exits = verified.filter { it.type == PointType.EXTRACTION }
                        val finishLabels = arrayOf("不指定终点") + exits.map { it.name }.toTypedArray()
                        var finishIndex = 0
                        AlertDialog.Builder(this)
                            .setTitle("是否指定最终撤离点？")
                            .setSingleChoiceItems(finishLabels, 0) { _, which -> finishIndex = which }
                            .setNegativeButton("返回", null)
                            .setPositiveButton("规划路线") { _, _ ->
                                val finish = exits.getOrNull(finishIndex - 1)
                                val result = MultiStopRoutePlanner().plan(
                                    map = map,
                                    startPointId = start.id,
                                    targetPointIds = selectedTargets.map { it.id },
                                    finishPointId = finish?.id
                                )
                                if (!result.isComplete || result.expandedPath.isEmpty()) {
                                    val missing = result.unreachableTargets.joinToString("、") { it.name }
                                    AlertDialog.Builder(this)
                                        .setTitle("路线暂不完整")
                                        .setMessage(
                                            "以下目标没有完整的已核实路线连接：${missing.ifBlank { "所选目标" }}\n\n" +
                                                "当前地图路网数据不足，不能用直线或猜测路线代替真实道路。"
                                        )
                                        .setPositiveButton("知道了", null)
                                        .show()
                                } else {
                                    val stops = result.orderedStops.mapIndexed { index, point ->
                                        "${index + 1}. ${point.name}（${pointTypeLabel(point.type)}）"
                                    }
                                    val path = result.expandedPath.mapIndexed { index, point ->
                                        "${index + 1}. ${point.name}"
                                    }
                                    val summary = buildString {
                                        append("顺路目标（${stops.size} 个）：\n")
                                        append(stops.joinToString("\n"))
                                        if (finish != null) append("\n\n最终撤离：${finish.name}")
                                        append("\n\n完整路径：\n")
                                        append(path.joinToString("\n"))
                                        append("\n\n路线权重：${"%.1f".format(result.totalCost)}")
                                        append(if (result.isOptimal) "\n已计算最优目标顺序" else "\n目标较多，使用快速近似排序")
                                    }
                                    AlertDialog.Builder(this)
                                        .setTitle("多目标路线 · ${map.name}")
                                        .setMessage(summary)
                                        .setPositiveButton("完成", null)
                                        .show()
                                }
                            }
                            .show()
                    }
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
