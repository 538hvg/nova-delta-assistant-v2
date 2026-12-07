package com.nova.deltaassistant

/** Finds visible region-name text; multiple matches remain candidates, never a guessed player position. */
object MapRegionMatcher {
    fun detect(text: String, regions: List<String>): List<String> {
        if (regions.isEmpty()) return emptyList()
        val evidence = text.lines()
            .filterNot { line ->
                line.contains("NOVA", ignoreCase = true) ||
                    line.contains("导航助手") ||
                    line.contains("出生区域：") ||
                    line.contains("具体出生编号：") ||
                    line.contains("路线：")
            }
            .joinToString(" ")
        return regions.filter { region -> evidence.contains(region, ignoreCase = true) }
    }
}
