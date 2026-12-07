package com.nova.deltaassistant

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class MinimapSearchRegionTest {
    @Test fun landscapeSearchWindowsRemainSquareAndInsideFrame() {
        val regions = MinimapProbe.searchRegions(1280, 720)
        assertEquals(9, regions.size)
        regions.forEach { region ->
            assertEquals(region.side, region.side)
            assertTrue(region.left >= 0 && region.top >= 0)
            assertTrue(region.left + region.side <= 1280)
            assertTrue(region.top + region.side <= 720)
        }
        assertEquals(244, regions.first().side)
    }

    @Test fun portraitSearchWindowsRemainSquareAndInsideFrame() {
        val regions = MinimapProbe.searchRegions(720, 1280)
        assertEquals(9, regions.size)
        regions.forEach { region ->
            assertTrue(region.left + region.side <= 720)
            assertTrue(region.top + region.side <= 1280)
            assertEquals(region.side, region.side)
        }
    }
}
