package com.nova.deltaassistant

/** Matches visible game text and returns the canonical map name used by the local catalog. */
object MapNameMatcher {
    private data class MapAlias(val canonicalName: String, val aliases: List<String>)

    private val maps = listOf(
        MapAlias("零号大坝", listOf("零号大坝", "ZERO DAM")),
        MapAlias("长弓溪谷", listOf("长弓溪谷", "长弓", "LAYALI")),
        MapAlias("航天基地", listOf("航天基地", "航天", "SPACE CITY")),
        MapAlias("巴克什", listOf("巴克什", "BRAKKESH")),
        MapAlias("潮汐监狱", listOf("潮汐监狱", "潮汐", "TIDE PRISON")),
        MapAlias("AZ3 / 超临界", listOf("AZ3", "超临界", "核电站"))
    )

    fun detect(text: String): String? {
        val evidence = text.lines()
            .filterNot {
                it.contains("NOVA", ignoreCase = true) ||
                    it.contains("导航助手")
            }
            .joinToString(" ")
        // Full-screen OCR may contain loading tips or stale labels from another map.
        // Accept a map only when the visible evidence points to exactly one canonical map.
        val matches = maps.filter { map ->
            map.aliases.any { alias -> evidence.contains(alias, ignoreCase = true) }
        }.map { it.canonicalName }.distinct()
        return matches.singleOrNull()
    }
}
