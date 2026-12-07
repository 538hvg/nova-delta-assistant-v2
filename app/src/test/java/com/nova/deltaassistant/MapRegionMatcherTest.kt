package com.nova.deltaassistant

import org.junit.Assert.assertEquals
import org.junit.Test

class MapRegionMatcherTest {
    @Test
    fun ignoresNovaOverlayRegionText() {
        val result = MapRegionMatcher.detect(
            "NOVA 导航助手\n出生区域：出生区域候选：军营（OCR 线索）\n具体出生编号：尚未确认",
            listOf("军营", "水泥厂")
        )
        assertEquals(emptyList<String>(), result)
    }

    @Test
    fun stillFindsRegionNamesInGameText() {
        assertEquals(
            listOf("军营"),
            MapRegionMatcher.detect("区域：军营", listOf("军营", "水泥厂"))
        )
    }
}
