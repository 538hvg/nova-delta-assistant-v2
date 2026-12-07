package com.nova.deltaassistant

/** Matches only visible game text and excludes the assistant's own overlay labels. */
object MapNameMatcher {
    private val mapNames = listOf("零号大坝", "长弓溪谷", "航天基地", "巴克什", "潮汐监狱", "超临界", "AZ3")

    fun detect(text: String): String? {
        val evidence = text.lines()
            .filterNot {
                it.contains("地图") ||
                    it.contains("NOVA", ignoreCase = true) ||
                    it.contains("导航助手")
            }
            .joinToString(" ")
        return mapNames.firstOrNull { evidence.contains(it, ignoreCase = true) }
    }
}
