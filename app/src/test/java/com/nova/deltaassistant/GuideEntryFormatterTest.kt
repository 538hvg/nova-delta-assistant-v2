package com.nova.deltaassistant

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class GuideEntryFormatterTest {
    @Test
    fun textOnlyFixedSpotIsClearlyNotACalibratedPin() {
        val entry = AllMapSpecialtyGuide.entries.first {
            it.positionType == GuidePositionType.FIXED_PROBABILITY_SPOT
        }
        assertEquals(GuideNavigationReadiness.FIXED_CHECK_HINT, GuideEntryFormatter.readiness(entry))
        assertTrue(GuideEntryFormatter.selectionLabel(entry).contains("无坐标"))
        assertFalse(GuideEntryFormatter.selectionLabel(entry).contains("已校准坐标"))
    }

    @Test
    fun areaAndContainerHintsRemainDistinct() {
        val area = AllMapSpecialtyGuide.entries.first { it.positionType == GuidePositionType.AREA_HINT }
        val container = AllMapSpecialtyGuide.entries.first { it.positionType == GuidePositionType.CONTAINER_ROUTE }
        assertEquals(GuideNavigationReadiness.AREA_ONLY, GuideEntryFormatter.readiness(area))
        assertEquals(GuideNavigationReadiness.CONTAINER_SEARCH, GuideEntryFormatter.readiness(container))
    }

    @Test
    fun entriesMarkedForVerificationAreNeverShownAsActionableFixedHints() {
        val entry = AllMapSpecialtyGuide.entries.first {
            it.evidence == GuideEvidence.NEEDS_VERIFICATION
        }
        assertEquals(GuideNavigationReadiness.NEEDS_REVIEW, GuideEntryFormatter.readiness(entry))
        assertTrue(GuideEntryFormatter.selectionLabel(entry).contains("待核对"))
    }

    @Test
    fun everyCurrentGuideEntryIsExplicitlyTextOnly() {
        assertTrue(AllMapSpecialtyGuide.entries.isNotEmpty())
        assertTrue(AllMapSpecialtyGuide.entries.all {
            GuideEntryFormatter.readiness(it) != GuideNavigationReadiness.COORDINATE_READY
        })
    }
}
