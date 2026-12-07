package com.nova.deltaassistant

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class CompassHudProbeTest {
    @Test fun acceptsExplicitHeadingInUpperHudBand() {
        val reading = CompassHudProbe.detect(
            listOf(CompassTextToken("285°", 0.5, 0.08))
        )
        assertEquals(285, reading?.headingDegrees)
        assertEquals(82, reading?.confidence)
    }

    @Test fun rejectsNumbersWithoutDegreeMarker() {
        assertNull(CompassHudProbe.detect(listOf(CompassTextToken("285", 0.5, 0.08))))
    }

    @Test fun rejectsDegreeTextOutsideCompassBand() {
        assertNull(CompassHudProbe.detect(listOf(CompassTextToken("285°", 0.5, 0.55))))
    }

    @Test fun rejectsOutOfRangeHeading() {
        assertNull(CompassHudProbe.detect(listOf(CompassTextToken("390°", 0.5, 0.08))))
    }
}
