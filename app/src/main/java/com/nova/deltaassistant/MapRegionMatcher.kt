package com.nova.deltaassistant

/** A region-name match tied to the OCR line that supplied the evidence. */
data class MapRegionEvidence(
    val region: String,
    val confidence: Int,
    val sourceLine: String
)

/**
 * Finds region names in actual HUD/deployment text.
 *
 * A bare substring in a long menu, route description, or NOVA overlay is not
 * enough to claim a current region. The score is deliberately conservative:
 * exact/short contextual lines are useful coarse location clues, while broad
 * map lists and app-generated status lines are discarded.
 */
object MapRegionMatcher {
    private val ignoredPhrases = listOf(
        "NOVA", "导航助手", "出生区域候选", "具体出生编号", "区域文字候选",
        "多个区域候选", "路线：", "路线:", "目标：", "目标:", "当前位置：",
        "当前位置:", "地图参考", "地图列表", "选择地图", "所有区域", "点位列表"
    )

    fun detect(text: String, regions: List<String>): List<String> =
        detectEvidence(text, regions).map { it.region }

    fun detectEvidence(text: String, regions: List<String>): List<MapRegionEvidence> {
        if (text.isBlank() || regions.isEmpty()) return emptyList()
        val lines = text.lineSequence()
            .map { it.trim().replace(Regex("\\s+"), " ") }
            .filter { it.isNotBlank() }
            .filterNot { line -> ignoredPhrases.any { line.contains(it, ignoreCase = true) } }
            .toList()

        return regions.mapNotNull { region ->
            if (region.isBlank()) return@mapNotNull null
            lines.mapNotNull { line ->
                // A line listing several map areas is a menu/reference, not a
                // player's current location. Keep only a single-region HUD line.
                val mentionedRegions = regions.count { line.contains(it, ignoreCase = true) }
                if (mentionedRegions > 1) return@mapNotNull null
                val compact = line.replace(Regex("[：:，,。.!！?？()（）【】\\[\\]·•]"), "").trim()
                val confidence = when {
                    compact == region -> 100
                    compact.startsWith(region) || compact.endsWith(region) ->
                        if (compact.length <= region.length + 8) 92 else 0
                    line.contains(region) && listOf("区域", "地点", "出生点", "部署").any {
                        line.contains(it)
                    } -> 88
                    line.contains(region) && compact.length <= region.length + 10 -> 78
                    else -> 0
                }
                if (confidence < 70) null
                else MapRegionEvidence(region, confidence, line.take(48))
            }.maxByOrNull { it.confidence }
        }.sortedWith(compareByDescending<MapRegionEvidence> { it.confidence }.thenBy { it.region })
    }
}
