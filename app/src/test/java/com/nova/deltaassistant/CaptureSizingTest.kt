package com.nova.deltaassistant

import org.junit.Assert.assertEquals
import org.junit.Test

class CaptureSizingTest {
    @Test fun capsLandscapeCaptureWithoutChangingOrientation() {
        assertEquals(CaptureSize(1280, 720), CaptureSizing.fitWithin(2560, 1440))
    }

    @Test fun capsPortraitCaptureWithoutChangingOrientation() {
        assertEquals(CaptureSize(720, 1280), CaptureSizing.fitWithin(1440, 2560))
    }

    @Test fun doesNotUpscaleSmallDisplays() {
        assertEquals(CaptureSize(1080, 2400), CaptureSizing.fitWithin(1080, 2400))
    }

    @Test fun rejectsInvalidDimensions() {
        org.junit.Assert.assertThrows(IllegalArgumentException::class.java) {
            CaptureSizing.fitWithin(0, 1080)
        }
    }
}
