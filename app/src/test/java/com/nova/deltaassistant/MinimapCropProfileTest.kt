package com.nova.deltaassistant

import org.junit.Assert.assertEquals
import org.junit.Assert.assertThrows
import org.junit.Test

class MinimapCropProfileTest {
    @Test
    fun acceptsNormalizedSquareInsideFrame() {
        val profile = MinimapCropProfile(left = 0.02, top = 0.04, size = 0.32)
        assertEquals(0.02, profile.left, 0.0001)
        assertEquals(0.04, profile.top, 0.0001)
        assertEquals(0.32, profile.size, 0.0001)
    }

    @Test
    fun rejectsCropOutsideFrame() {
        assertThrows(IllegalArgumentException::class.java) {
            MinimapCropProfile(left = 0.8, top = 0.1, size = 0.3)
        }
    }

    @Test
    fun convertsSquareCropSafelyOnLandscapeCapture() {
        val rect = MinimapCropProfile(left = 0.62, top = 0.58, size = 0.32)
            .toPixelRect(1280, 576)
        assertEquals(793, rect.left)
        assertEquals(334, rect.top)
        assertEquals(977, rect.right)
        assertEquals(518, rect.bottom)
    }

    @Test
    fun convertsSquareCropSafelyOnPortraitCapture() {
        val rect = MinimapCropProfile(left = 0.58, top = 0.62, size = 0.32)
            .toPixelRect(576, 1280)
        assertEquals(334, rect.left)
        assertEquals(793, rect.top)
        assertEquals(518, rect.right)
        assertEquals(977, rect.bottom)
    }

    @Test
    fun minimumAllowedCropIsLargeEnoughForWidePhoneAnalysisFrame() {
        val rect = MinimapCropProfile(left = 0.02, top = 0.02, size = 0.28)
            .toPixelRect(960, 435)
        assertEquals(121, rect.width)
        assertEquals(121, rect.height)
    }

    @Test
    fun rejectsCropBelowDetectorMinimum() {
        assertThrows(IllegalArgumentException::class.java) {
            MinimapCropProfile(left = 0.02, top = 0.02, size = 0.22)
        }
    }

    @Test
    fun rejectsInvalidCaptureDimensions() {
        assertThrows(IllegalArgumentException::class.java) {
            MinimapCropProfile(0.1, 0.1, 0.3).toPixelRect(0, 1080)
        }
    }

    @Test
    fun rejectsUnsupportedCropSize() {
        assertThrows(IllegalArgumentException::class.java) {
            MinimapCropProfile(left = 0.0, top = 0.0, size = 0.1)
        }
    }
}
