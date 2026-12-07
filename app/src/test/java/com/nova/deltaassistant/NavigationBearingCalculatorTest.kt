package com.nova.deltaassistant

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class NavigationBearingCalculatorTest {
    @Test fun targetAheadProducesZeroDegrees() {
        // On bitmap-style maps, north/up is 270 degrees from +X.
        assertEquals(0.0,
            NavigationBearingCalculator.relativeBearingDegrees(0.5, 0.5, 0.5, 0.2, 270.0)!!,
            0.001
        )
    }

    @Test fun targetRightProducesNinetyDegreesClockwise() {
        assertEquals(90.0,
            NavigationBearingCalculator.relativeBearingDegrees(0.5, 0.5, 0.8, 0.5, 270.0)!!,
            0.001
        )
    }

    @Test fun targetBehindProducesOneHundredEightyDegrees() {
        assertEquals(180.0,
            NavigationBearingCalculator.relativeBearingDegrees(0.5, 0.5, 0.5, 0.8, 270.0)!!,
            0.001
        )
    }

    @Test fun targetLeftProducesTwoHundredSeventyDegrees() {
        assertEquals(270.0,
            NavigationBearingCalculator.relativeBearingDegrees(0.5, 0.5, 0.2, 0.5, 270.0)!!,
            0.001
        )
    }

    @Test fun samePointAndOutOfRangeCoordinatesAreRejected() {
        assertNull(NavigationBearingCalculator.relativeBearingDegrees(0.5, 0.5, 0.5, 0.5, 0.0))
        assertNull(NavigationBearingCalculator.relativeBearingDegrees(1.2, 0.5, 0.8, 0.5, 0.0))
    }
}
