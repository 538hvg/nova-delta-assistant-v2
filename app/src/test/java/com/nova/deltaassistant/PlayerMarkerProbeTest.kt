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

    @Test fun compactCenteredElongatedShapeCanBeCandidate() {
        val confidence = PlayerMarkerProbe.markerShapeConfidence(
            area = 12,
            boundsWidth = 5,
            boundsHeight = 4,
            centerDistance = 0.02,
            searchRadius = 0.2
        )
        assertEquals(true, confidence != null && confidence >= 25)
    }

    @Test fun roundBrightBlobIsRejected() {
        assertEquals(null, PlayerMarkerProbe.markerShapeConfidence(
            area = 20,
            boundsWidth = 5,
            boundsHeight = 5,
            centerDistance = 0.01,
            searchRadius = 0.2
        ))
    }

    @Test fun offCenterBrightShapeIsRejected() {
        assertEquals(null, PlayerMarkerProbe.markerShapeConfidence(
            area = 12,
            boundsWidth = 5,
            boundsHeight = 4,
            centerDistance = 0.16,
            searchRadius = 0.2
        ))
    }

    @Test fun sparseBrightNoiseIsRejected() {
        assertEquals(null, PlayerMarkerProbe.markerShapeConfidence(
            area = 4,
            boundsWidth = 10,
            boundsHeight = 10,
            centerDistance = 0.01,
            searchRadius = 0.2
        ))
    }
}
