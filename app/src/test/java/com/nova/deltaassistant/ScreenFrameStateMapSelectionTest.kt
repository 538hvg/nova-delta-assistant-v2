package com.nova.deltaassistant

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class ScreenFrameStateMapSelectionTest {
    private fun prepare() {
        ScreenFrameState.selectMap("尚未选择地图")
        ScreenFrameState.mapCatalog = listOf(
            DeltaMap(
                id = "zero_dam",
                name = "零号大坝",
                imageAsset = null,
                points = emptyList(),
                connections = emptyList(),
                regions = listOf("行政辖区", "水泥厂")
            ),
            DeltaMap(
                id = "space_city",
                name = "航天基地",
                imageAsset = null,
                points = emptyList(),
                connections = emptyList(),
                regions = listOf("中控区", "工业区")
            )
        )
    }

    @Test
    fun uniquelyDetectedInGameMapReplacesOldAppSelection() {
        prepare()
        ScreenFrameState.selectMap("零号大坝")

        ScreenFrameState.recordOcr("航天基地\n中控区\n背包")

        assertEquals("航天基地", ScreenFrameState.selectedMapName)
        assertEquals("航天基地", ScreenFrameState.recognizedMapName)
        assertTrue(ScreenFrameState.detectedRegionSummary.contains("中控区"))
    }

    @Test
    fun ambiguousMapNamesDoNotReplacePreviouslySelectedMap() {
        prepare()
        ScreenFrameState.selectMap("零号大坝")

        ScreenFrameState.recordOcr("零号大坝\n航天基地\n背包")

        assertEquals("零号大坝", ScreenFrameState.selectedMapName)
        assertEquals("多个区域候选：", ScreenFrameState.detectedRegionSummary.take(8))
    }

    @Test
    fun uniqueMapDetectionWorksWithoutAppMapSelection() {
        prepare()

        ScreenFrameState.recordOcr("零号大坝\n水泥厂\n选择出生点")

        assertEquals("零号大坝", ScreenFrameState.selectedMapName)
        assertTrue(ScreenFrameState.detectedRegionSummary.contains("水泥厂"))
    }
}
