package com.nova.deltaassistant

import org.junit.Assert.assertEquals
import org.junit.Test

class SpawnRegionMatcherTest {
    @Test
    fun reportsRegionCandidateOnlyDuringDeployment() {
        assertEquals(
            "出生区域候选：军营（OCR 线索，非出生编号）",
            SpawnRegionMatcher.detect("部署界面", listOf("军营"))
        )
    }

    @Test
    fun doesNotClaimSpawnWhenNoRegionTextExists() {
        assertEquals(
            "部署界面未识别到区域文字",
            SpawnRegionMatcher.detect("部署界面", emptyList())
        )
    }

    @Test
    fun ignoresRegionNamesOutsideDeploymentScreen() {
        assertEquals(
            "当前非部署界面",
            SpawnRegionMatcher.detect("对局界面", listOf("军营"))
        )
    }
}
