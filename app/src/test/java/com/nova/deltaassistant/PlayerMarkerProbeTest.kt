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
    @Test fun rejectsThinLinesAndSolidHudBlocks() {
        assertEquals(null, PlayerMarkerProbe.shapeConfidence(area = 8, width = 8, height = 1, centerPenalty = 0))
        assertEquals(null, PlayerMarkerProbe.shapeConfidence(area = 90, width = 10, height = 10, centerPenalty = 0))
    }

    @Test fun acceptsCompactElongatedFilledArrowLikeCandidate() {
        val score = PlayerMarkerProbe.shapeConfidence(
            area = 24,
            width = 9,
            height = 5,
            centerPenalty = 0
        )
        assertEquals(true, score != null && score >= 40)
    }

    @Test fun rejectsInvalidShapeMeasurements() {
        assertEquals(null, PlayerMarkerProbe.shapeConfidence(area = 0, width = 5, height = 3, centerPenalty = 0))
        assertEquals(null, PlayerMarkerProbe.shapeConfidence(area = 12, width = 5, height = 3, centerPenalty = -1))
    }

    @Test fun rejectsSymmetricBrightBlobAsHavingNoReliableArrowTip() {
        val points = buildList {
            for (y in 0..4) for (x in 0..4) add(y * 20 + x)
        }
        assertEquals(null, PlayerMarkerProbe.arrowHeading(points, 20, 2.0, 2.0))
    }

    @Test fun detectsTheNarrowPointedEndOfATriangle() {
        val points = buildList {
            for (x in 0..12) {
                val halfWidth = x / 3
                for (y in (8 - halfWidth)..(8 + halfWidth)) add(y * 30 + x)
            }
        }
        val cx = points.sumOf { (it % 30).toDouble() } / points.size
        val cy = points.sumOf { (it / 30).toDouble() } / points.size
        val heading = PlayerMarkerProbe.arrowHeading(points, 30, cx, cy)
        assertEquals(180.0, heading!!, 8.0)
    }

}
