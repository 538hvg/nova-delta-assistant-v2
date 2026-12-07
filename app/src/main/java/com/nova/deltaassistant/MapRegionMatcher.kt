package com.nova.deltaassistant

/** Finds visible region-name text; multiple matches remain candidates, never a guessed player position. */
object MapRegionMatcher {
    fun detect(text: String, regions: List<String>): List<String> {
        if (regions.isEmpty()) return emptyList()
        return regions.filter { region -> text.contains(region, ignoreCase = true) }
    }
}
