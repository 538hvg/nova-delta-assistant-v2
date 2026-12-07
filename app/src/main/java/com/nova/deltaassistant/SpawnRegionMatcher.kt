package com.nova.deltaassistant

/** Reports only a region-level spawn hint when the deployment screen and OCR support it. */
object SpawnRegionMatcher {
    fun detect(scene: String, matchedRegions: List<String>): String {
        if (scene != "部署界面") return "当前非部署界面"
        return when (matchedRegions.size) {
            0 -> "部署界面未识别到区域文字"
            1 -> "出生区域候选：${matchedRegions.first()}（OCR 线索，非出生编号）"
            else -> "出生区域候选：${matchedRegions.joinToString("、")}（多个线索，未确认）"
        }
    }
}
