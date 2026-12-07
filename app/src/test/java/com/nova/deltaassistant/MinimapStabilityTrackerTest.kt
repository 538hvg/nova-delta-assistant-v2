package com.nova.deltaassistant

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertNotNull
import org.junit.Test

class MinimapStabilityTrackerTest {
    private fun candidate(
        corner: String = "左上",
        left: Double = 0.0,
        confidence: Int = 60
    ) = MinimapCandidate(corner, left, 0.0, left + 0.34, 0.34, confidence)

    @Test fun requiresTwoConsistentFramesBeforeAcceptingCrop() {
        val tracker = MinimapStabilityTracker()
        assertNull(tracker.update(candidate()))
        assertNotNull(tracker.update(candidate(left = 0.002)))
    }

    @Test fun rejectsWeakOrMissingCandidatesAndClearsPendingTrack() {
        val tracker = MinimapStabilityTracker()
        assertNull(tracker.update(candidate()))
        assertNull(tracker.update(candidate(confidence = 20)))
        assertNull(tracker.update(candidate()))
        assertNotNull(tracker.update(candidate()))
    }

    @Test fun changingCornerRequiresFreshConfirmation() {
        val tracker = MinimapStabilityTracker()
        assertNull(tracker.update(candidate(corner = "左上")))
        assertNull(tracker.update(candidate(corner = "右上")))
        assertNotNull(tracker.update(candidate(corner = "右上")))
    }

    @Test fun stableResultUsesAveragedBoundsAndConfidence() {
        val tracker = MinimapStabilityTracker()
        tracker.update(candidate(left = 0.0, confidence = 50))
        val result = tracker.update(candidate(left = 0.01, confidence = 70))
        assertNotNull(result)
        assertEquals(0.005, result!!.left, 0.0001)
        assertEquals(60, result.confidence)
    }
    @Test fun invalidOrOutOfFrameBoundsAreRejected() {
        val tracker = MinimapStabilityTracker()
        assertNull(tracker.update(candidate(left = Double.NaN)))
        assertNull(tracker.update(MinimapCandidate("左上", -0.1, 0.0, 0.3, 0.3, 80)))
        assertNull(tracker.update(MinimapCandidate("左上", 0.4, 0.0, 0.3, 0.3, 80)))
        assertNull(tracker.update(candidate()))
        assertNotNull(tracker.update(candidate()))
    }

    @Test fun resetRequiresFreshConsecutiveConfirmation() {
        val tracker = MinimapStabilityTracker()
        assertNull(tracker.update(candidate()))
        tracker.reset()
        assertNull(tracker.update(candidate()))
        assertNotNull(tracker.update(candidate()))
    }

}
