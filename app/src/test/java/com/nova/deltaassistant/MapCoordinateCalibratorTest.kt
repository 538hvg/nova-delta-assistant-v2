package com.nova.deltaassistant

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertNotNull
import org.junit.Test

class MapCoordinateCalibratorTest {
    @Test fun fitsTranslationRotationAndScaleFromThreeAnchors() {
        // mapX = 0.1 + 0.8 * sourceX - 0.1 * sourceY
        // mapY = 0.05 + 0.1 * sourceX + 0.8 * sourceY
        val anchors = listOf(
            CalibrationAnchor(0.0, 0.0, 0.1, 0.05),
            CalibrationAnchor(1.0, 0.0, 0.9, 0.15),
            CalibrationAnchor(0.0, 1.0, 0.0, 0.85),
            CalibrationAnchor(1.0, 1.0, 0.8, 0.95)
        )
        val transform = MapCoordinateCalibrator.fit(anchors)
        assertNotNull(transform)
        val mapped = transform!!.map(0.5, 0.5)!!
        assertEquals(0.45, mapped.x, 1e-6)
        assertEquals(0.5, mapped.y, 1e-6)
        assertEquals(4, transform.anchorCount)
        assertEquals(0.0, transform.rmsError, 1e-6)
    }

    @Test fun rejectsCollinearAnchors() {
        val anchors = listOf(
            CalibrationAnchor(0.1, 0.1, 0.2, 0.2),
            CalibrationAnchor(0.5, 0.5, 0.6, 0.6),
            CalibrationAnchor(0.9, 0.9, 0.8, 0.8)
        )
        assertNull(MapCoordinateCalibrator.fit(anchors))
    }

    @Test fun rejectsNearlyCollinearAnchorGeometry() {
        val anchors = listOf(
            CalibrationAnchor(0.1, 0.500000, 0.2, 0.2),
            CalibrationAnchor(0.5, 0.500001, 0.6, 0.2),
            CalibrationAnchor(0.9, 0.500002, 0.9, 0.8),
            CalibrationAnchor(0.3, 0.500001, 0.4, 0.3)
        )
        assertNull(MapCoordinateCalibrator.fit(anchors))
    }

    @Test fun rejectsInsufficientAnchors() {
        assertNull(MapCoordinateCalibrator.fit(listOf(
            CalibrationAnchor(0.1, 0.1, 0.2, 0.2),
            CalibrationAnchor(0.9, 0.1, 0.8, 0.2)
        )))
    }

    @Test fun rejectsInconsistentAnchorSet() {
        val anchors = listOf(
            CalibrationAnchor(0.0, 0.0, 0.1, 0.1),
            CalibrationAnchor(1.0, 0.0, 0.9, 0.1),
            CalibrationAnchor(0.0, 1.0, 0.1, 0.9),
            CalibrationAnchor(1.0, 1.0, 0.1, 0.1)
        )
        assertNull(MapCoordinateCalibrator.fit(anchors, maxRmsError = 0.005))
    }

    @Test fun rejectsSingleBadAnchorEvenWhenAverageErrorCouldBeDiluted() {
        val anchors = buildList {
            repeat(16) { index ->
                val x = if (index % 2 == 0) 0.0 else 1.0
                val y = if (index / 2 % 2 == 0) 0.0 else 1.0
                add(CalibrationAnchor(x, y, 0.1 + 0.8 * x, 0.1 + 0.8 * y))
            }
            add(CalibrationAnchor(0.5, 0.5, 0.95, 0.95))
        }
        assertNull(MapCoordinateCalibrator.fit(
            anchors,
            maxRmsError = 0.05,
            maxAnchorError = 0.08
        ))
    }

    @Test fun rejectsMappedPointOutsideCanonicalMap() {
        val transform = MapCoordinateCalibrator.fit(listOf(
            CalibrationAnchor(0.0, 0.0, 0.1, 0.1),
            CalibrationAnchor(1.0, 0.0, 0.9, 0.1),
            CalibrationAnchor(0.0, 1.0, 0.9, 1.0)
        ))!!
        assertNull(transform.map(1.0, 1.0))
    }

    @Test fun rejectsNonFiniteAndOutOfRangeInput() {
        val transform = MapCoordinateCalibrator.fit(listOf(
            CalibrationAnchor(0.0, 0.0, 0.1, 0.1),
            CalibrationAnchor(1.0, 0.0, 0.9, 0.1),
            CalibrationAnchor(0.0, 1.0, 0.1, 0.9)
        ))!!
        assertNull(transform.map(Double.NaN, 0.5))
        assertNull(transform.map(-0.1, 0.5))
    }
}
