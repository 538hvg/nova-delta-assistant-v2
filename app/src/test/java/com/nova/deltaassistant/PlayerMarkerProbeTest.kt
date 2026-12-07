package com.nova.deltaassistant

import org.junit.Assert.assertEquals
import org.junit.Test

class PlayerMarkerProbeTest {
    @Test fun screenDirectionUsesRightAsZeroAndDownAsNinety() {
        assertEquals(0.0, PlayerMarkerProbe.headingDegrees(1.0, 0.0), 0.001)
        assertEquals(90.0, PlayerMarkerProbe.headingDegrees(0.0, 1.0), 0.001)
        assertEquals(180.0, PlayerMarkerProbe.headingDegrees(-1.0, 0.0), 0.001)
        assertEquals(270.0, PlayerMarkerProbe.headingDegrees(0.0, -1.0), 0.001)
    }

    @Test fun diagonalDirectionIsNormalized() {
        assertEquals(45.0, PlayerMarkerProbe.headingDegrees(1.0, 1.0), 0.001)
        assertEquals(315.0, PlayerMarkerProbe.headingDegrees(1.0, -1.0), 0.001)
    }

    @Test fun directionalShapeRejectsBroadRectanglesAndDegenerateBounds() {
        assertEquals(false, PlayerMarkerProbe.isDirectionalShape(100, 10, 10))
        assertEquals(false, PlayerMarkerProbe.isDirectionalShape(0, 10, 10))
        assertEquals(false, PlayerMarkerProbe.isDirectionalShape(20, 0, 10))
        assertEquals(false, PlayerMarkerProbe.isDirectionalShape(20, 10, 0))
    }

    @Test fun directionalShapeAcceptsModeratelySparseArrowLikeComponents() {
        assertEquals(true, PlayerMarkerProbe.isDirectionalShape(42, 10, 10))
        assertEquals(true, PlayerMarkerProbe.isDirectionalShape(24, 8, 10))
    }
}
