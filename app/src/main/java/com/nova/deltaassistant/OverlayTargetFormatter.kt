package com.nova.deltaassistant

/** Formats saved multi-target checklist rows for the compact in-game overlay. */
object OverlayTargetFormatter {
    fun format(row: String, index: Int, total: Int): String {
        val parts = row.split('|', limit = 7)
        val title = parts.take(3).joinToString(" · ")
        val access = if (parts.getOrNull(3) == "1") " · 有特殊进入/事件条件" else ""
        val kind = when (parts.getOrNull(4)) {
            "FIXED_SPOT" -> "固定检查点"
            "FIXED_PROBABILITY_SPOT" -> "固定位置 · 概率刷新"
            "PROBABILITY_AREA" -> "概率区域"
            "CONTAINER_ROUTE" -> "容器路线"
            "AREA_HINT" -> "区域线索"
            else -> ""
        }
        // Older saved rows have no type field, so keep their original detail index.
        val detailIndex = if (kind.isNotBlank()) 5 else 4
        val detail = parts.getOrNull(detailIndex).orEmpty().take(150)
        val evidence = when (parts.getOrNull(detailIndex + 1)) {
            "MULTI_SOURCE" -> "多来源参考"
            "SINGLE_SOURCE" -> "单来源线索"
            "CONTAINER_ROUTE" -> "容器路线资料"
            "NEEDS_VERIFICATION" -> "待核对"
            else -> ""
        }
        val typeLine = if (kind.isBlank()) "" else "\n类型：$kind"
        val evidenceLine = if (evidence.isBlank()) "" else " · 资料：$evidence"
        val coordinateLine = when (parts.getOrNull(7)) {
            "MAP_CALIBRATED" -> "\\n坐标：已校准"
            "TEXT_ONLY" -> "\\n坐标：未校准（仅文字指引）"
            else -> ""
        }
        return "$index/$total · $title$access$typeLine$coordinateLine\\n提示：$detail$evidenceLine"
    }
}
