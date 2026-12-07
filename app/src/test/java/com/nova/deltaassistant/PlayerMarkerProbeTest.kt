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

    @Test fun tipDirectionUsesAnExtremePixelClusterInsteadOfOnePixel() {
        // A right-pointing arrow: broad base at x=2, narrow tip around x=10.
        val points = buildList {
            for (y in 3..7) add(y * 16 + 2)
            add(4 * 16 + 4)
            add(5 * 16 + 4)
            add(4 * 16 + 6)
            add(5 * 16 + 6)
            add(5 * 16 + 10)
        }
        val cx = points.sumOf { it % 16 }.toDouble() / points.size
        val cy = points.sumOf { it / 16 }.toDouble() / points.size
        val direction = PlayerMarkerProbe.tipDirection(points, 16, cx, cy)
        requireNotNull(direction)
        assertEquals(true, direction.first > 0.0)
        assertEquals(0.0, direction.second, 1.5)
    }

    @Test fun tipDirectionRejectsEmptyOrSymmetricCandidates() {
        assertEquals(null, PlayerMarkerProbe.tipDirection(emptyList(), 16, 4.0, 4.0))
        assertEquals(null, PlayerMarkerProbe.tipDirection(listOf(4 * 16 + 3, 4 * 16 + 5), 16, 4.0, 4.0))
    }
}
