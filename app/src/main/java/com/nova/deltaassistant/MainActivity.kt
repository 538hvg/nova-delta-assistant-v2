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
import android.widget.SeekBar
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
                    ScreenFrameState.selectMap(map.name)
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
            text = "全地图目标点位手册（特产大红 / 房卡）"
            setOnClickListener { showAllMapTargetGuide() }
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


    private fun showAllMapTargetGuide() {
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
                val labels = entries.map {
                    "${it.itemName}｜${it.area}｜${it.floor}" +
                        if (it.requiresAccess) "（门禁/钥匙）" else ""
                }.toTypedArray()
                val checked = BooleanArray(entries.size)
                AlertDialog.Builder(this)
                    .setTitle("$mapName · 勾选多个目标（特产大红 / 房卡）")
                    .setMultiChoiceItems(labels, checked) { _, which, isChecked ->
                        checked[which] = isChecked
                    }
                    .setNegativeButton("返回地图列表", null)
                    .setPositiveButton("生成多目标检查清单") { _, _ ->
                        val selected = entries.filterIndexed { index, _ -> checked[index] }
                        if (selected.isEmpty()) {
                            Toast.makeText(this, "至少勾选一个检查目标", Toast.LENGTH_SHORT).show()
                            return@setPositiveButton
                        }
                        val summary = selected.mapIndexed { index, entry ->
                            val evidence = when (entry.evidence) {
                                GuideEvidence.MULTI_SOURCE -> "多来源参考"
                                GuideEvidence.SINGLE_SOURCE -> "单来源线索"
                                GuideEvidence.CONTAINER_ROUTE -> "容器路线"
                                GuideEvidence.NEEDS_VERIFICATION -> "待核对"
                            }
                            val access = if (entry.requiresAccess) "｜可能需要门禁/钥匙" else ""
                            val kind = when (entry.positionType) {
                                GuidePositionType.FIXED_SPOT -> "固定检查线索"
                                GuidePositionType.FIXED_PROBABILITY_SPOT -> "固定位置（概率刷新）"
                                GuidePositionType.CONTAINER_ROUTE -> "容器路线"
                                GuidePositionType.PROBABILITY_AREA -> "概率区域"
                                GuidePositionType.AREA_HINT -> "区域线索"
                            }
                            "${index + 1}. ${entry.itemName}｜${entry.area}\n楼层：${entry.floor}｜类型：${kind}｜资料：${evidence}${access}\n${entry.details}\n来源：${entry.source}"
                        }.joinToString("\n\n")
                        val detailText = TextView(this).apply {
                            text = summary + "\n\n注意：这是按资料列出的检查清单，不代表已计算实际道路顺序；精准地图坐标和可通行路网仍需校准。"
                            textSize = 14f
                            setPadding(dp(18), dp(12), dp(18), dp(12))
                            autoLinkMask = android.text.util.Linkify.WEB_URLS
                            movementMethod = android.text.method.LinkMovementMethod.getInstance()
                        }
                        val detailScroll = ScrollView(this).apply {
                            addView(detailText)
                        }
                        AlertDialog.Builder(this)
                            .setTitle("多目标检查清单 · $mapName")
                            .setView(detailScroll)
                            .setPositiveButton("保存到悬浮窗") { _, _ ->
                                val targetPayload = selected.joinToString("\n") {
                                    "${it.itemName}|${it.area}|${it.floor}|${if (it.requiresAccess) "1" else "0"}|${it.positionType.name}|${it.details}|${it.evidence.name}"
                                }
                                getSharedPreferences("nova_targets", MODE_PRIVATE).edit()
                                    .putString("target_list", targetPayload)
                                    .putString("target_map", mapName)
                                    .putInt("target_index", 0)
                                    .apply()
                                ScreenFrameState.selectedMapName = mapName
                                Toast.makeText(this@MainActivity, "已保存 ${selected.size} 个本局目标到悬浮窗", Toast.LENGTH_SHORT).show()
                            }
                            .setNegativeButton("关闭", null)
                            .setNeutralButton("打开露天刷红/采集路线") { _, _ ->
                                val mapId = selected.firstOrNull()?.mapId
                                if (mapId != null) {
                                    startActivity(Intent(this@MainActivity, MapReferenceActivity::class.java).apply {
                                        putExtra(MapReferenceActivity.EXTRA_MAP_ID, mapId)
                                        putExtra(MapReferenceActivity.EXTRA_SOURCE_MODE, 4)
                                    })
                                }
                            }
                            .show()
                    }
                    .show()
            }
            .setNegativeButton("关闭", null)
            .show()
    }

    private fun showMinimapRegionDialog() {
        val prefs = getSharedPreferences("nova_settings", MODE_PRIVATE)
        var size = prefs.getInt("minimap_custom_size", 32).coerceIn(28, 45)
        var left = prefs.getInt("minimap_custom_left", 2).coerceIn(0, 100 - size)
        var top = prefs.getInt("minimap_custom_top", 2).coerceIn(0, 100 - size)

        val content = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(20), dp(8), dp(20), dp(4))
        }
        val summary = TextView(this).apply {
            textSize = 13f
            setPadding(0, 0, 0, dp(8))
        }
        content.addView(summary)

        fun refreshSummary() {
            val right = (left + size).coerceAtMost(100)
            val bottom = (top + size).coerceAtMost(100)
            summary.text = "识别区域：左边 ${left}% · 顶边 ${top}% · 正方形边长 ${size}%\n" +
                "右边 ${right}% · 底边 ${bottom}%\n" +
                "请让方框完整覆盖游戏小地图，尽量不要包含大块无关画面。"
        }

        fun addSlider(title: String, max: Int, initial: Int, onChange: (Int) -> Unit): SeekBar {
            content.addView(TextView(this).apply {
                text = title
                textSize = 13f
                setPadding(0, dp(8), 0, 0)
            })
            return SeekBar(this).apply {
                this.max = max
                progress = initial.coerceIn(0, max)
                setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
                    override fun onProgressChanged(seekBar: SeekBar?, progress: Int, fromUser: Boolean) {
                        onChange(progress)
                        refreshSummary()
                    }
                    override fun onStartTrackingTouch(seekBar: SeekBar?) = Unit
                    override fun onStopTrackingTouch(seekBar: SeekBar?) = Unit
                })
                content.addView(this)
            }
        }

        val sizeBar = addSlider("小地图区域大小", 17, size - 28) { size = it + 28 }
        val leftBar = addSlider("小地图区域左边距", 100 - size, left) { left = it }
        val topBar = addSlider("小地图区域上边距", 100 - size, top) { top = it }
        sizeBar.setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
            override fun onProgressChanged(seekBar: SeekBar?, progress: Int, fromUser: Boolean) {
                size = progress + 28
                leftBar.max = 100 - size
                topBar.max = 100 - size
                left = left.coerceAtMost(leftBar.max)
                top = top.coerceAtMost(topBar.max)
                leftBar.progress = left
                topBar.progress = top
                refreshSummary()
            }
            override fun onStartTrackingTouch(seekBar: SeekBar?) = Unit
            override fun onStopTrackingTouch(seekBar: SeekBar?) = Unit
        })
        refreshSummary()

        val dialog = AlertDialog.Builder(this)
            .setTitle("精确校准小地图区域")
            .setView(content)
            .setPositiveButton("保存校准", null)
            .setNeutralButton("恢复自动检测", null)
            .setNegativeButton("取消", null)
            .create()
        dialog.setOnShowListener {
            dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener {
                prefs.edit()
                    .putBoolean("minimap_custom_enabled", true)
                    .putInt("minimap_custom_left", left)
                    .putInt("minimap_custom_top", top)
                    .putInt("minimap_custom_size", size)
                    .apply()
                ScreenFrameState.minimapCropProfile = MinimapCropProfile(
                    left / 100.0, top / 100.0, size / 100.0
                )
                val applyMessage = if (ScreenFrameState.captureActive) {
                    "小地图区域校准已保存，正在使用新区域"
                } else {
                    "小地图区域校准已保存，下次开启屏幕识别时生效"
                }
                Toast.makeText(this, applyMessage, Toast.LENGTH_LONG).show()
                dialog.dismiss()
            }
            dialog.getButton(AlertDialog.BUTTON_NEUTRAL).setOnClickListener {
                prefs.edit().putBoolean("minimap_custom_enabled", false).apply()
                ScreenFrameState.minimapCropProfile = null
                val applyMessage = if (ScreenFrameState.captureActive) {
                    "已恢复自动检测，正在使用自动区域"
                } else {
                    "已恢复自动检测，下次开启屏幕识别时生效"
                }
                Toast.makeText(this, applyMessage, Toast.LENGTH_LONG).show()
                dialog.dismiss()
            }
        }
        dialog.show()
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
                        if (selectedTargets.size > MultiStopRoutePlanner.MAX_TARGETS) {
                            Toast.makeText(
                                this,
                                "单次最多选择 ${MultiStopRoutePlanner.MAX_TARGETS} 个目标，请拆分路线",
                                Toast.LENGTH_LONG
                            ).show()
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
                                    NavigationPlanStore.save(
                                        this@MainActivity,
                                        map.name,
                                        result.orderedStops + listOfNotNull(finish)
                                    )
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
