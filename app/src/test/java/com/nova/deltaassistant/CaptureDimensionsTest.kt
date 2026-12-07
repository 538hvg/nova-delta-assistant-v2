package com.nova.deltaassistant

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class CaptureDimensionsTest {
    @Test
    fun landscapeCaptureKeepsAspectRatioAndCapsLongestEdge() {
        val result = calculateCaptureDimensions(2400, 1080)
        assertEquals(1280, result.width)
        assertEquals(576, result.height)
        assertTrue(maxOf(result.width, result.height) <= 1280)
    }

    @Test
    fun portraitCaptureKeepsAspectRatioAndCapsLongestEdge() {
        val result = calculateCaptureDimensions(1080, 2400)
        assertEquals(576, result.width)
        assertEquals(1280, result.height)
        assertTrue(maxOf(result.width, result.height) <= 1280)
    }

    @Test
    fun smallerDisplayIsNotUpscaled() {
        val result = calculateCaptureDimensions(720, 1600)
        assertEquals(720, result.width)
        assertEquals(1600, result.height)
    }

    @Test(expected = IllegalArgumentException::class)
    fun rejectsInvalidDimensions() {
        calculateCaptureDimensions(0, 1600)
    }
}
