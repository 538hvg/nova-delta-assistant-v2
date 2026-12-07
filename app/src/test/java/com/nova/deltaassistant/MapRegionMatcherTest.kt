package com.nova.deltaassistant

import org.junit.Assert.assertEquals
import org.junit.Test

class MapRegionMatcherTest {
    @Test
    fun returnsOnlyRegionNamesActuallyPresentInOcrText() {
        val regions = listOf("行政辖区", "军营", "水泥厂")
        assertEquals(listOf("军营"), MapRegionMatcher.detect("当前位置：军营入口", regions))
    }

    @Test
    fun keepsMultipleMatchesAsCandidates() {
        val regions = listOf("行政辖区", "军营", "水泥厂")
        assertEquals(listOf("行政辖区", "水泥厂"), MapRegionMatcher.detect("行政辖区与水泥厂之间", regions))
    }

    @Test
    fun doesNotInventRegionWhenNoTextMatches() {
        assertEquals(emptyList<String>(), MapRegionMatcher.detect("未知区域", listOf("军营", "水泥厂")))
    }
}
