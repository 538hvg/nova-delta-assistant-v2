package com.nova.deltaassistant

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Test

class MarkerStabilityTrackerTest {
    @Test fun headingAverageHandlesZeroDegreeWraparoundAfterThreeFrames() {
        val tracker = MarkerStabilityTracker(5)
        assertNull(tracker.update(PlayerMarkerCandidate(0.5, 0.5, 359.0, 70, 20)))
        assertNull(tracker.update(PlayerMarkerCandidate(0.501, 0.5, 1.0, 80, 22)))
        val result = tracker.update(PlayerMarkerCandidate(0.5, 0.501, 0.0, 75, 21))
        assertNotNull(result)
        assertEquals(0.0, result!!.headingDegrees, 0.01)
        assertEquals(75, result.confidence)
    }

    @Test fun oneOrTwoFramesNeverExposeAnUnstableCandidate() {
        val tracker = MarkerStabilityTracker(5)
        assertNull(tracker.update(PlayerMarkerCandidate(0.5, 0.5, 45.0, 80, 18)))
        assertNull(tracker.update(PlayerMarkerCandidate(0.5, 0.5, 46.0, 80, 18)))
    }

    @Test fun scatteredHeadingsAreNotReportedAsStable() {
        val tracker = MarkerStabilityTracker(5)
        tracker.update(PlayerMarkerCandidate(0.5, 0.5, 0.0, 80, 18))
        tracker.update(PlayerMarkerCandidate(0.5, 0.5, 120.0, 80, 18))
        assertNull(tracker.update(PlayerMarkerCandidate(0.5, 0.5, 240.0, 80, 18)))
    }

    @Test fun largePositionJumpStartsANewTrack() {
        val tracker = MarkerStabilityTracker(5)
        tracker.update(PlayerMarkerCandidate(0.2, 0.2, 20.0, 50, 12))
        tracker.update(PlayerMarkerCandidate(0.201, 0.2, 20.0, 50, 12))
        assertNull(tracker.update(PlayerMarkerCandidate(0.7, 0.7, 90.0, 90, 24)))
        assertNull(tracker.update(PlayerMarkerCandidate(0.701, 0.7, 90.0, 90, 24)))
        val result = tracker.update(PlayerMarkerCandidate(0.7, 0.701, 90.0, 90, 24))
        assertNotNull(result)
        assertEquals(0.7003, result!!.x, 0.0001)
        assertEquals(90.0, result.headingDegrees, 0.0001)
    }

    @Test fun twoMissingFramesClearCandidate() {
        val tracker = MarkerStabilityTracker(5)
        tracker.update(PlayerMarkerCandidate(0.5, 0.5, 45.0, 60, 18))
        tracker.update(PlayerMarkerCandidate(0.5, 0.5, 45.0, 60, 18))
        assertNotNull(tracker.update(PlayerMarkerCandidate(0.5, 0.5, 45.0, 60, 18)))
        assertNotNull(tracker.update(null))
        assertNull(tracker.update(null))
    }

    @Test fun lowConfidenceCandidatesDoNotBecomeStable() {
        val tracker = MarkerStabilityTracker(5)
        repeat(5) {
            assertNull(tracker.update(PlayerMarkerCandidate(0.5, 0.5, 45.0, 30, 18)))
        }
    }
}
