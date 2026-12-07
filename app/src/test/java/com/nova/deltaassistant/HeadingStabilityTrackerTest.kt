package com.nova.deltaassistant

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class HeadingStabilityTrackerTest {
    @Test fun waitsForThreeConsistentFrames() {
        val tracker = HeadingStabilityTracker()
        assertNull(tracker.update(CompassHudReading(358, 82, "358°")))
        assertNull(tracker.update(CompassHudReading(0, 82, "0°")))
        assertEquals(359, tracker.update(CompassHudReading(359, 82, "359°"))?.headingDegrees)
    }

    @Test fun rejectsLargeHeadingJumps() {
        val tracker = HeadingStabilityTracker()
        tracker.update(CompassHudReading(40, 82, "40°"))
        tracker.update(CompassHudReading(41, 82, "41°"))
        assertNull(tracker.update(CompassHudReading(170, 82, "170°")))
    }

    @Test fun clearsAfterRepeatedMissingFrames() {
        val tracker = HeadingStabilityTracker()
        tracker.update(CompassHudReading(90, 82, "90°"))
        tracker.update(CompassHudReading(91, 82, "91°"))
        tracker.update(CompassHudReading(90, 82, "90°"))
        assertEquals(90, tracker.update(null)?.headingDegrees)
        assertNull(tracker.update(null))
    }
}
