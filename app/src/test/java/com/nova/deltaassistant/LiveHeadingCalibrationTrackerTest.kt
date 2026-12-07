package com.nova.deltaassistant

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class LiveHeadingCalibrationTrackerTest {
    @Test
    fun learnsStableOffsetAcrossNorthWraparound() {
        val tracker = LiveHeadingCalibrationTracker()
        val marker = PlayerMarkerCandidate(0.5, 0.5, 350.0, 80, 20)
        val compass = listOf(2, 3, 1, 2).map { CompassHudReading(it, 82, "test") }
        var result: HeadingCalibration? = null
        compass.forEach { result = tracker.update(marker, it) }

        requireNotNull(result)
        assertEquals(12.0, result!!.offsetDegrees, 1.5)
        assertEquals(4, result!!.sampleCount)
    }

    @Test
    fun missingObservationClearsCalibrationWindow() {
        val tracker = LiveHeadingCalibrationTracker()
        val marker = PlayerMarkerCandidate(0.5, 0.5, 90.0, 80, 20)
        repeat(3) { tracker.update(marker, CompassHudReading(100, 82, "test")) }
        assertNull(tracker.update(null, CompassHudReading(100, 82, "test")))
        assertNull(tracker.update(marker, CompassHudReading(100, 82, "test")))
    }

    @Test
    fun inconsistentPairsAreRejected() {
        val tracker = LiveHeadingCalibrationTracker()
        val marker = PlayerMarkerCandidate(0.5, 0.5, 90.0, 80, 20)
        val readings = listOf(0, 90, 180, 270, 45, 135)
        var result: HeadingCalibration? = null
        readings.forEach { result = tracker.update(marker, CompassHudReading(it, 82, "test")) }
        assertNull(result)
    }
}
