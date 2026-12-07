package com.nova.deltaassistant

import org.junit.Assert.assertThrows
import org.junit.Test

class MapModelsValidationTest {
    @Test
    fun rejectsCoordinatesOutsideNormalizedMap() {
        assertThrows(IllegalArgumentException::class.java) {
            MapPoint("P", "Point", PointType.LANDMARK, 1.01, 0.5, Verification.UNKNOWN)
        }
    }

    @Test
    fun rejectsNonFiniteCoordinates() {
        assertThrows(IllegalArgumentException::class.java) {
            MapPoint("P", "Point", PointType.LANDMARK, Double.NaN, 0.5, Verification.UNKNOWN)
        }
    }

    @Test
    fun preservesOneWayAndAccessMetadata() {
        val edge = MapConnection(
            "A", "B", 2.0, Verification.VERIFIED,
            bidirectional = false, requiresAccess = true, accessCondition = "需要门卡"
        )
        assert(!edge.bidirectional)
        assert(edge.requiresAccess)
        assert(edge.accessCondition == "需要门卡")
    }

    @Test
    fun rejectsZeroOrNegativeConnectionCost() {
        assertThrows(IllegalArgumentException::class.java) {
            MapConnection("A", "B", 0.0)
        }
        assertThrows(IllegalArgumentException::class.java) {
            MapConnection("A", "B", -1.0)
        }
    }

    @Test
    fun rejectsNonFiniteConnectionCost() {
        assertThrows(IllegalArgumentException::class.java) {
            MapConnection("A", "B", Double.POSITIVE_INFINITY)
        }
    }
}
