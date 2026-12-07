package com.nova.deltaassistant

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class MapRegionMatcherTest {
    @Test
    fun ignoresNovaOverlayRegionText() {
        val result = MapRegionMatcher.detect(
            "NOVA 导航助手\\n出生区域：出生区域候选：军营（OCR 线索）\\n具体出生编号：尚未确认",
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

    @Test
    fun prefersExactRegionHudLineOverLongMapList() {
        val result = MapRegionMatcher.detectEvidence(
            "军营、水泥厂、行政辖区\n当前区域：水泥厂",
            listOf("军营", "水泥厂", "行政辖区")
        )
        assertEquals("水泥厂", result.first().region)
        assertEquals(88, result.first().confidence)
    }

    @Test
    fun ignoresRouteAndTargetDescriptionsThatMentionRegions() {
        val result = MapRegionMatcher.detect(
            "路线：从军营前往水泥厂\n目标：行政辖区",
            listOf("军营", "水泥厂", "行政辖区")
        )
        assertTrue(result.isEmpty())
    }

    @Test
    fun recognizesDeploymentSpawnRegion() {
        assertEquals(
            listOf("军营"),
            MapRegionMatcher.detect("出生点：军营", listOf("军营", "水泥厂"))
        )
    }
}
