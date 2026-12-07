package com.nova.deltaassistant

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class GuideMetadataIntegrityTest {
    private val canonicalMaps = mapOf(
        "zero_dam" to "零号大坝",
        "layali_grove" to "长弓溪谷",
        "brakkesh" to "巴克什",
        "space_city" to "航天基地",
        "tide_prison" to "潮汐监狱",
        "az3" to "AZ3 / 超临界"
    )

    @Test
    fun everyGuideEntryUsesCanonicalMapIdAndName() {
        assertEquals(canonicalMaps.values.toList(), AllMapSpecialtyGuide.mapNames)
        AllMapSpecialtyGuide.entries.forEach { entry ->
            assertEquals("Map identity mismatch for ${entry.itemName}", canonicalMaps[entry.mapId], entry.mapName)
        }
    }

    @Test
    fun allGuideEntriesHaveNonBlankInstructionsAndHttpSources() {
        assertTrue(AllMapSpecialtyGuide.entries.isNotEmpty())
        AllMapSpecialtyGuide.entries.forEach { entry ->
            assertFalse("Blank item name: ${entry.mapId}", entry.itemName.isBlank())
            assertFalse("Blank area: ${entry.itemName}", entry.area.isBlank())
            assertFalse("Blank details: ${entry.area}", entry.details.isBlank())
            val sourceUrls = entry.source.split("；").map { it.trim() }
            assertTrue("Missing source URL: ${entry.itemName}", sourceUrls.isNotEmpty())
            assertTrue(
                "Invalid source URL for ${entry.itemName}: ${entry.source}",
                sourceUrls.all { it.startsWith("https://") || it.startsWith("http://") }
            )
        }
    }

    @Test
    fun coordinateClaimsMustBeCalibratedAndVersioned() {
        AllMapSpecialtyGuide.entries.forEach { entry ->
            if (entry.normalizedX != null || entry.normalizedY != null) {
                assertEquals(GuideCoordinateStatus.MAP_CALIBRATED, entry.coordinateStatus)
                assertFalse("Missing map version for ${entry.area}", entry.coordinateMapVersion.isNullOrBlank())
            }
            if (entry.coordinateStatus == GuideCoordinateStatus.MAP_CALIBRATED) {
                assertTrue(entry.normalizedX != null && entry.normalizedY != null)
            }
        }
    }

    @Test
    fun everyOperationsMapHasAtLeastOneGuideTarget() {
        canonicalMaps.values.forEach { mapName ->
            assertTrue(
                "No guide target for $mapName",
                AllMapSpecialtyGuide.entriesForMap(mapName).isNotEmpty()
            )
        }
    }
}
