package com.nova.deltaassistant

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import java.time.LocalDate
import org.junit.Test

class AllMapSpecialtyGuideTest {
    private val expectedMapIds = setOf(
        "zero_dam",
        "layali_grove",
        "brakkesh",
        "space_city",
        "tide_prison",
        "az3"
    )

    @Test
    fun guideCoversAllSixOperationsMaps() {
        assertEquals(6, AllMapSpecialtyGuide.mapNames.size)
        assertEquals(6, AllMapSpecialtyGuide.mapNames.toSet().size)
        assertEquals(expectedMapIds, AllMapSpecialtyGuide.entries.map { it.mapId }.toSet())
    }

    @Test
    fun everyMapHasAtLeastOneGuideEntry() {
        AllMapSpecialtyGuide.mapNames.forEach { mapName ->
            assertFalse("$mapName should have guide entries", AllMapSpecialtyGuide.entriesForMap(mapName).isEmpty())
        }
    }

    @Test
    fun az3HasContainerRouteForExclusiveRedCoral() {
        val coral = AllMapSpecialtyGuide.entries.filter {
            it.mapId == "az3" && it.itemName == "天然红珊瑚雕件"
        }
        assertEquals(4, coral.size)
        assertTrue(coral.all { it.positionType == GuidePositionType.CONTAINER_ROUTE })
        assertTrue(coral.all { it.coordinateStatus == GuideCoordinateStatus.TEXT_ONLY })
    }

    @Test
    fun s12SpecialtyRedItemsHaveMapSpecificCheckLists() {
        val damPlasma = AllMapSpecialtyGuide.entries.filter {
            it.mapId == "zero_dam" && it.itemName == "等离子切割机"
        }
        val neutron = AllMapSpecialtyGuide.entries.filter { it.itemName == "中子探测器" }
        assertEquals(4, damPlasma.size)
        assertEquals(7, neutron.size)
        assertTrue((damPlasma + neutron).all {
            it.positionType == GuidePositionType.FIXED_PROBABILITY_SPOT &&
                it.coordinateStatus == GuideCoordinateStatus.TEXT_ONLY
        })
    }

    @Test
    fun longbowHasItsExclusiveRedCollectibles() {
        val coffee = AllMapSpecialtyGuide.entries.filter {
            it.mapId == "layali_grove" && it.itemName == "阿尤尔咖啡机"
        }
        val scepter = AllMapSpecialtyGuide.entries.filter {
            it.mapId == "layali_grove" && it.itemName == "鱼月徽权杖首"
        }
        assertEquals(15, coffee.size)
        assertEquals(8, scepter.size)
        assertTrue(scepter.all { it.evidence == GuideEvidence.NEEDS_VERIFICATION })
        assertEquals(15, coffee.count { it.positionType == GuidePositionType.FIXED_PROBABILITY_SPOT })
        assertTrue(coffee.all { it.evidence == GuideEvidence.NEEDS_VERIFICATION })
        assertTrue(scepter.all { it.positionType == GuidePositionType.FIXED_PROBABILITY_SPOT })
    }

    @Test
    fun metalGearCrossoverHasThirtyFourTimeLimitedCandidateChecks() {
        val event = AllMapSpecialtyGuide.entries.filter {
            it.itemName == "合金装备Δ联动纸箱（裸蛇 / 夏娃手办）"
        }
        assertEquals(34, event.size)
        assertEquals(
            mapOf("zero_dam" to 6, "layali_grove" to 8, "brakkesh" to 6, "space_city" to 6, "az3" to 8),
            event.groupingBy { it.mapId }.eachCount()
        )
        assertTrue(event.all { it.positionType == GuidePositionType.FIXED_PROBABILITY_SPOT })
        assertTrue(event.all { it.evidence == GuideEvidence.NEEDS_VERIFICATION })
        assertFalse(event.any { it.mapId == "tide_prison" })
        assertTrue(event.any { it.requiresAccess })
    }

    @Test
    fun activeCrossoverChecksAppearFirstInSupportedMapGuides() {
        listOf("零号大坝", "长弓溪谷", "巴克什", "航天基地", "AZ3 / 超临界").forEach { mapName ->
            assertTrue(
                "$mapName should show time-limited event checks first",
                AllMapSpecialtyGuide.entriesForMap(mapName, LocalDate.of(2026, 12, 7)).first().itemName.contains("联动纸箱")
            )
        }
        assertFalse(AllMapSpecialtyGuide.entriesForMap("潮汐监狱", LocalDate.of(2026, 12, 7)).any { it.itemName.contains("联动纸箱") })
    }

    @Test
    fun crossoverChecksStopBeingPrioritizedAfterEventEnds() {
        assertTrue(AllMapSpecialtyGuide.isMetalGearEventActive(LocalDate.of(2026, 12, 17)))
        assertFalse(AllMapSpecialtyGuide.isMetalGearEventActive(LocalDate.of(2026, 12, 18)))
        val afterExpiry = AllMapSpecialtyGuide.entriesForMap("零号大坝", LocalDate.of(2026, 12, 18))
        assertFalse(afterExpiry.first().itemName.contains("联动纸箱"))
        assertTrue(afterExpiry.any { it.itemName.contains("联动纸箱") })
    }

    @Test
    fun sixMapGuideInventoryMatchesAuditedCounts() {
        val entries = AllMapSpecialtyGuide.entries
        assertEquals(261, entries.size)
        assertEquals(
            mapOf(
                "zero_dam" to 27,
                "layali_grove" to 71,
                "brakkesh" to 38,
                "space_city" to 38,
                "tide_prison" to 41,
                "az3" to 46
            ),
            entries.groupingBy { it.mapId }.eachCount()
        )
    }

    @Test
    fun longbowFishMoonScepterS11LocationsStayMarkedHistorical() {
        val historical = AllMapSpecialtyGuide.entries.filter {
            it.mapId == "layali_grove" && it.itemName == "鱼月权杖"
        }
        assertEquals(15, historical.size)
        assertTrue(historical.all { it.evidence == GuideEvidence.NEEDS_VERIFICATION })
        assertEquals(3, historical.count { it.requiresAccess })
    }

    @Test
    fun brakkeshBabelTowerThreeMythicalCollectiblesShareSevenChecks() {
        val shared = AllMapSpecialtyGuide.entries.filter {
            it.mapId == "brakkesh" && it.itemName == "万金泪冠 / 纵横 / 天圆地方（三幻神共享池）"
        }
        assertEquals(7, shared.size)
        assertTrue(shared.all { it.evidence == GuideEvidence.NEEDS_VERIFICATION })
        assertTrue(shared.all { it.positionType == GuidePositionType.FIXED_PROBABILITY_SPOT })
    }

    @Test
    fun s12OpenAirSpecialtyItemsHaveExpectedCandidateCounts() {
        val entries = AllMapSpecialtyGuide.entries
        assertEquals(4, entries.count { it.mapId == "zero_dam" && it.itemName == "等离子切割机" })
        assertEquals(3, entries.count { it.mapId == "az3" && it.itemName == "等离子切割机" })
        assertEquals(4, entries.count { it.mapId == "zero_dam" && it.itemName == "中子探测器" })
        assertEquals(3, entries.count { it.mapId == "az3" && it.itemName == "中子探测器" })
        assertEquals(7, entries.count { it.itemName == "中子探测器" })
        assertTrue(entries.filter { it.itemName == "中子探测器" || it.itemName == "等离子切割机" }
            .all { it.positionType == GuidePositionType.FIXED_PROBABILITY_SPOT })
    }

    @Test
    fun az3HistoricalSeasonLootLeadsStayMarkedForReverification() {
        val historical = AllMapSpecialtyGuide.entries.filter {
            it.mapId == "az3" && it.itemName in setOf(
                "陨石切片标本", "核级超导芯片", "反应堆主控晶核",
                "耐压密封合金罐", "辐射校准仪", "老式核频记录仪"
            )
        }
        assertEquals(7, historical.size)
        assertTrue(historical.all { it.evidence == GuideEvidence.NEEDS_VERIFICATION })
        assertTrue(historical.all { it.coordinateStatus == GuideCoordinateStatus.TEXT_ONLY })
    }

    @Test
    fun longbowHasSeparateHighValueOutdoorChecks() {
        val checks = AllMapSpecialtyGuide.entries.filter {
            it.mapId == "layali_grove" && it.itemName == "露天高价值物资"
        }
        assertTrue("Longbow should expose detailed outdoor loot checks", checks.size >= 12)
        assertTrue(checks.all { it.positionType == GuidePositionType.PROBABILITY_AREA })
        assertTrue(checks.all { it.coordinateStatus == GuideCoordinateStatus.TEXT_ONLY })
    }

    @Test
    fun calibratedCoordinatesRequirePairAndMapVersion() {
        org.junit.Assert.assertThrows(IllegalArgumentException::class.java) {
            MapSpecialtyEntry(
                "zero_dam", "零号大坝", "测试物资", "测试区域", "测试说明",
                GuideEvidence.SINGLE_SOURCE, "https://example.com",
                coordinateStatus = GuideCoordinateStatus.MAP_CALIBRATED
            )
        }
        org.junit.Assert.assertThrows(IllegalArgumentException::class.java) {
            MapSpecialtyEntry(
                "zero_dam", "零号大坝", "测试物资", "测试区域", "测试说明",
                GuideEvidence.SINGLE_SOURCE, "https://example.com",
                normalizedX = 0.4
            )
        }
        org.junit.Assert.assertThrows(IllegalArgumentException::class.java) {
            MapSpecialtyEntry(
                "zero_dam", "零号大坝", "测试物资", "测试区域", "测试说明",
                GuideEvidence.SINGLE_SOURCE, "https://example.com",
                coordinateStatus = GuideCoordinateStatus.MAP_CALIBRATED,
                normalizedX = 0.4, normalizedY = 0.6
            )
        }
    }

    @Test
    fun everyEntryHasAnEvidenceLabelAndSource() {
        AllMapSpecialtyGuide.entries.forEach { entry ->
            assertTrue("Missing item name for ${entry.mapId}", entry.itemName.isNotBlank())
            assertTrue("Missing area for ${entry.itemName}", entry.area.isNotBlank())
            assertTrue("Missing details for ${entry.itemName}", entry.details.isNotBlank())
            assertTrue("Missing source for ${entry.itemName}", entry.source.startsWith("https://"))
            assertTrue("Unknown map label: ${entry.mapName}", entry.mapName in AllMapSpecialtyGuide.mapNames)
        }
    }

    @Test
    fun everyEntryDeclaresCoordinateStatusAndPositionKind() {
        AllMapSpecialtyGuide.entries.forEach { entry ->
            assertEquals(GuideCoordinateStatus.TEXT_ONLY, entry.coordinateStatus)
        }
        assertTrue(AllMapSpecialtyGuide.entries.any { it.positionType == GuidePositionType.CONTAINER_ROUTE })
        assertTrue(AllMapSpecialtyGuide.entries.any { it.positionType == GuidePositionType.AREA_HINT })
        assertTrue(AllMapSpecialtyGuide.entries.any { it.positionType == GuidePositionType.PROBABILITY_AREA })
        assertTrue(AllMapSpecialtyGuide.entries.count { it.mapId == "tide_prison" && it.itemName == "海洋之泪" } >= 10)
        assertTrue(AllMapSpecialtyGuide.entries.count { it.mapId == "tide_prison" && it.itemName == "雷明顿打字机" } >= 8)
        assertTrue(AllMapSpecialtyGuide.entries.count { it.mapId == "brakkesh" && it.itemName == "测距仪" } >= 10)
        assertEquals(15, AllMapSpecialtyGuide.entries.count { it.mapId == "az3" && it.itemName == "浓缩铀样本 / 反应堆冷却核心" })
        assertTrue(AllMapSpecialtyGuide.entries.count { it.mapId == "space_city" && it.itemName == "卫星天线" } >= 5)
        assertEquals(12, AllMapSpecialtyGuide.entries.count { it.mapId == "space_city" && it.itemName == "火箭燃料" })
        assertEquals(3, AllMapSpecialtyGuide.entries.count { it.mapId == "zero_dam" && it.itemName == "非洲之心" })
        assertEquals(8, AllMapSpecialtyGuide.entries.count { it.mapId == "brakkesh" && it.itemName == "非洲之心" })
        assertEquals(8, AllMapSpecialtyGuide.entries.count { it.mapId == "space_city" && it.itemName == "非洲之心" })
        assertEquals(9, AllMapSpecialtyGuide.entries.count { it.mapId == "tide_prison" && it.itemName == "非洲之心" })
        assertFalse(AllMapSpecialtyGuide.entries.any { it.mapId == "layali_grove" && it.itemName == "非洲之心" && it.positionType == GuidePositionType.FIXED_SPOT })
        assertTrue(AllMapSpecialtyGuide.entries.count { it.mapId == "zero_dam" && it.itemName == "房卡点" } >= 8)
        assertEquals(6, AllMapSpecialtyGuide.entries.count { it.mapId == "az3" && it.itemName == "房卡点" })
        assertTrue(AllMapSpecialtyGuide.entries.count { it.mapId == "layali_grove" && it.itemName == "房卡点" } >= 8)
        assertTrue(AllMapSpecialtyGuide.entries.count { it.mapId == "brakkesh" && it.itemName == "房卡点" } >= 7)
        assertTrue(AllMapSpecialtyGuide.entries.count { it.mapId == "space_city" && it.itemName == "房卡点" } >= 5)
        assertTrue(AllMapSpecialtyGuide.entries.count { it.mapId == "tide_prison" && it.itemName == "房卡点" } >= 6)
        AllMapSpecialtyGuide.mapNames.forEach { mapName ->
            assertTrue("$mapName should expose at least one keycard target",
                AllMapSpecialtyGuide.entriesForMap(mapName).any { it.itemName == "房卡点" })
        }
        assertTrue(AllMapSpecialtyGuide.entries.filter { it.floor != "未注明" }.all { it.floor.isNotBlank() })
    }

    @Test
    fun mapLabelsMatchCatalogDisplayNames() {
        assertEquals(
            listOf("零号大坝", "长弓溪谷", "巴克什", "航天基地", "潮汐监狱", "AZ3 / 超临界"),
            AllMapSpecialtyGuide.mapNames
        )
    }
}
