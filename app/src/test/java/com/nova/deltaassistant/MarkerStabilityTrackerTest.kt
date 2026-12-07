package com.nova.deltaassistant

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Test

class MarkerStabilityTrackerTest {
    private fun marker(heading: Double, x: Double = 0.5, y: Double = 0.5, confidence: Int = 70) =
        PlayerMarkerCandidate(x, y, heading, confidence, 20)

    @Test fun requiresThreeConsecutiveConfidentFrames() {
        val tracker = MarkerStabilityTracker()
        assertNull(tracker.update(marker(45.0)))
        assertNull(tracker.update(marker(45.0)))
        assertNotNull(tracker.update(marker(45.0)))
    }

    @Test fun missingOrWeakMarkerImmediatelyClearsOldHeading() {
        val tracker = MarkerStabilityTracker()
        tracker.update(marker(90.0))
        tracker.update(marker(90.0))
        assertNotNull(tracker.update(marker(90.0)))
        assertNull(tracker.update(null))
        assertNull(tracker.update(marker(90.0, confidence = 20)))
        assertNull(tracker.update(marker(90.0)))
    }

    @Test fun headingAverageHandlesZeroDegreeWraparound() {
        val tracker = MarkerStabilityTracker()
        tracker.update(marker(359.0))
        tracker.update(marker(1.0))
        val result = tracker.update(marker(0.0))
        assertNotNull(result)
        assertEquals(0.0, result!!.headingDegrees, 0.6)
    }

    @Test fun positionJumpStartsANewUnconfirmedTrack() {
        val tracker = MarkerStabilityTracker()
        tracker.update(marker(0.0))
        tracker.update(marker(0.0))
        assertNull(tracker.update(marker(90.0, x = 0.7, y = 0.7)))
        assertNull(tracker.update(marker(90.0, x = 0.7, y = 0.7)))
        assertNotNull(tracker.update(marker(90.0, x = 0.7, y = 0.7)))
    }
    @Test fun suddenHeadingJumpRequiresFreshConfirmation() {
        val tracker = MarkerStabilityTracker()
        tracker.update(marker(10.0))
        tracker.update(marker(10.0))
        assertNull(tracker.update(marker(100.0)))
        assertNull(tracker.update(marker(100.0)))
        assertNotNull(tracker.update(marker(100.0)))
    }

    @Test fun malformedCoordinatesOrHeadingClearTheTrack() {
        val tracker = MarkerStabilityTracker()
        tracker.update(marker(30.0))
        tracker.update(marker(30.0))
        assertNull(tracker.update(PlayerMarkerCandidate(Double.NaN, 0.5, 30.0, 90, 20)))
        assertNull(tracker.update(marker(30.0)))
        assertNull(tracker.update(PlayerMarkerCandidate(0.5, 0.5, Double.POSITIVE_INFINITY, 90, 20)))
    }

}
