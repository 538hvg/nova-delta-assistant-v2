package com.nova.deltaassistant

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Test

class MapHeadingCalibratorTest {
    @Test fun calibratesConstantOffsetAcrossZeroDegrees() {
        val calibration = MapHeadingCalibrator.fit(listOf(
            HeadingCalibrationSample(358.0, 2.0),
            HeadingCalibrationSample(359.0, 3.0),
            HeadingCalibrationSample(1.0, 5.0)
        ))
        assertNotNull(calibration)
        assertEquals(4.0, calibration!!.offsetDegrees, 0.01)
        assertEquals(8.0, calibration.toWorldHeading(356.0)!!, 0.01)
    }

    @Test fun rejectsTooFewSamples() {
        assertNull(MapHeadingCalibrator.fit(listOf(
            HeadingCalibrationSample(10.0, 20.0),
            HeadingCalibrationSample(11.0, 21.0)
        )))
    }

    @Test fun rejectsInconsistentOffsets() {
        assertNull(MapHeadingCalibrator.fit(listOf(
            HeadingCalibrationSample(0.0, 0.0),
            HeadingCalibrationSample(0.0, 90.0),
            HeadingCalibrationSample(0.0, 180.0),
            HeadingCalibrationSample(0.0, 270.0)
        )))
    }

    @Test fun rejectsNonFiniteSamples() {
        assertNull(MapHeadingCalibrator.fit(listOf(
            HeadingCalibrationSample(10.0, 20.0),
            HeadingCalibrationSample(Double.NaN, 21.0),
            HeadingCalibrationSample(12.0, 22.0)
        )))
    }

    @Test fun normalizesNegativeAndLargeAngles() {
        assertEquals(359.0, HeadingCalibration.normalize(-1.0), 0.001)
        assertEquals(1.0, HeadingCalibration.normalize(721.0), 0.001)
    }
}
