package com.nova.deltaassistant

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Test

class MarkerStabilityTrackerTest {
    @Test fun headingAverageHandlesZeroDegreeWraparound() {
        val tracker = MarkerStabilityTracker(5)
        tracker.update(PlayerMarkerCandidate(0.5, 0.5, 359.0, 70, 20))
        tracker.update(PlayerMarkerCandidate(0.501, 0.5, 1.0, 80, 22))
        val result = tracker.update(PlayerMarkerCandidate(0.502, 0.5, 0.0, 75, 21))
        assertNotNull(result)
        assertEquals(0.0, result!!.headingDegrees, 0.01)
        assertEquals(75, result.confidence)
    }

    @Test fun largePositionJumpStartsANewTrack() {
        val tracker = MarkerStabilityTracker(5)
        tracker.update(PlayerMarkerCandidate(0.2, 0.2, 20.0, 50, 12))
        tracker.update(PlayerMarkerCandidate(0.7, 0.7, 90.0, 90, 24))
        tracker.update(PlayerMarkerCandidate(0.701, 0.7, 90.0, 90, 24))
        val result = tracker.update(PlayerMarkerCandidate(0.702, 0.7, 90.0, 90, 24))
        assertNotNull(result)
        assertEquals(0.701, result!!.x, 0.0001)
        assertEquals(90.0, result.headingDegrees, 0.0001)
    }

    @Test fun twoMissingFramesClearCandidate() {
        val tracker = MarkerStabilityTracker(5)
        tracker.update(PlayerMarkerCandidate(0.5, 0.5, 45.0, 60, 18))
        tracker.update(PlayerMarkerCandidate(0.501, 0.5, 45.0, 60, 18))
        tracker.update(PlayerMarkerCandidate(0.502, 0.5, 45.0, 60, 18))
        assertEquals(null, tracker.update(null))
        assertEquals(null, tracker.update(null))
    }

    @Test fun gradualPositionDriftDoesNotBecomeAStableMarker() {
        val tracker = MarkerStabilityTracker(5)
        tracker.update(PlayerMarkerCandidate(0.480, 0.5, 90.0, 80, 20))
        tracker.update(PlayerMarkerCandidate(0.500, 0.5, 90.0, 80, 20))
        val result = tracker.update(PlayerMarkerCandidate(0.520, 0.5, 90.0, 80, 20))
        assertEquals(null, result)
    }
    @Test fun invalidMarkerDataClearsTheTrack() {
        val tracker = MarkerStabilityTracker(5)
        tracker.update(PlayerMarkerCandidate(0.5, 0.5, 45.0, 60, 18))
        tracker.update(PlayerMarkerCandidate(0.501, 0.5, 45.0, 60, 18))
        tracker.update(PlayerMarkerCandidate(0.502, 0.5, 45.0, 60, 18))
        assertEquals(null, tracker.update(PlayerMarkerCandidate(Double.NaN, 0.5, 45.0, 60, 18)))
        assertEquals(null, tracker.update(PlayerMarkerCandidate(0.5, 0.5, 45.0, 60, 18)))
        assertEquals(null, tracker.update(PlayerMarkerCandidate(0.5, 0.5, 45.0, 60, 18)))
        assertNotNull(tracker.update(PlayerMarkerCandidate(0.5, 0.5, 45.0, 60, 18)))
    }

    @Test fun markerOutsideNormalizedFrameIsRejected() {
        val tracker = MarkerStabilityTracker(5)
        assertEquals(null, tracker.update(PlayerMarkerCandidate(1.2, 0.5, 45.0, 60, 18)))
    }

}
