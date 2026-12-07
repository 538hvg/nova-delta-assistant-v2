package com.nova.deltaassistant

/** Formats a verified map-graph path for the compact in-game overlay. */
object OverlayRouteFormatter {
    fun format(mapName: String, pathRows: List<String>, index: Int): String {
        if (pathRows.isEmpty()) return "未设置已核实路线"
        val safeIndex = index.coerceIn(0, pathRows.size)
        if (safeIndex >= pathRows.size) {
            return "$"+"mapName · 已到达路线终点（$"+"{pathRows.size}/$"+"{pathRows.size}）"
        }
        val current = pathRows[safeIndex].ifBlank { "未命名点位" }
        val next = pathRows.getOrNull(safeIndex + 1)?.takeIf { it.isNotBlank() }
        return buildString {
            append("$"+"mapName · 路线点 $"+ "{safeIndex + 1}/$"+"{pathRows.size}")
            append("\\n当前位置：$"+"current")
            if (next != null) append("\\n下一站：$"+"next")
            else append("\\n下一站：当前路线终点")
        }
    }
}
