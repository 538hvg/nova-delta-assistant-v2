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
    fun rejectsUnsupportedCropSize() {
        assertThrows(IllegalArgumentException::class.java) {
            MinimapCropProfile(left = 0.0, top = 0.0, size = 0.1)
        }
    }
}
