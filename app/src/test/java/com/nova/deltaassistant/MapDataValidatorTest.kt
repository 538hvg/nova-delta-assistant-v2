package com.nova.deltaassistant

import org.junit.Assert.assertEquals
import org.junit.Assert.assertThrows
import org.junit.Test

class MapDataValidatorTest {
    private val base = listOf(
        DeltaMap("zero_dam", "零号大坝", null, emptyList(), emptyList())
    )

    private fun map(points: List<MapPoint> = emptyList(), edges: List<MapConnection> = emptyList()) =
        DeltaMap("zero_dam", "零号大坝", null, points, edges)

    private fun point(id: String) = MapPoint(
        id, id, PointType.LANDMARK, 0.5, 0.5, Verification.VERIFIED
    )

    @Test
    fun acceptsKnownMapWithValidReferences() {
        MapDataValidator.validate(listOf(map(listOf(point("A"), point("B")),
            listOf(MapConnection("A", "B", 1.0, Verification.VERIFIED)))), base)
    }

    @Test
    fun rejectsUnknownMap() {
        assertThrows(IllegalArgumentException::class.java) {
            MapDataValidator.validate(listOf(DeltaMap("unknown", "未知", null, emptyList(), emptyList())), base)
        }
    }

    @Test
    fun rejectsDuplicateMapIds() {
        assertThrows(IllegalArgumentException::class.java) {
            MapDataValidator.validate(listOf(map(), map()), base)
        }
    }

    @Test
    fun rejectsDuplicatePointIds() {
        assertThrows(IllegalArgumentException::class.java) {
            MapDataValidator.validate(listOf(map(listOf(point("A"), point("A")))), base)
        }
    }

    @Test
    fun rejectsDanglingConnectionEndpoints() {
        assertThrows(IllegalArgumentException::class.java) {
            MapDataValidator.validate(listOf(map(listOf(point("A")),
                listOf(MapConnection("A", "missing", 1.0)))), base)
        }
    }

    @Test
    fun rejectsBlankPointLabels() {
        assertThrows(IllegalArgumentException::class.java) {
            MapDataValidator.validate(listOf(map(listOf(point(" ").copy(name = "")))), base)
        }
    }

    @Test
    fun rejectsNonFiniteOrOutOfRangePointCoordinates() {
        assertThrows(IllegalArgumentException::class.java) {
            MapPoint("nan", "NaN", PointType.LANDMARK, Double.NaN, 0.5, Verification.VERIFIED)
        }
        assertThrows(IllegalArgumentException::class.java) {
            MapPoint("infinity", "Infinity", PointType.LANDMARK, Double.POSITIVE_INFINITY, 0.5, Verification.VERIFIED)
        }
        assertThrows(IllegalArgumentException::class.java) {
            MapPoint("outside", "Outside", PointType.LANDMARK, 1.01, 0.5, Verification.VERIFIED)
        }
    }

    @Test
    fun rejectsNonFiniteOrNonPositiveConnectionCosts() {
        assertThrows(IllegalArgumentException::class.java) {
            MapConnection("A", "B", Double.NaN, Verification.VERIFIED)
        }
        assertThrows(IllegalArgumentException::class.java) {
            MapConnection("A", "B", Double.POSITIVE_INFINITY, Verification.VERIFIED)
        }
        assertThrows(IllegalArgumentException::class.java) {
            MapConnection("A", "B", 0.0, Verification.VERIFIED)
        }
        assertThrows(IllegalArgumentException::class.java) {
            MapConnection("A", "B", -1.0, Verification.VERIFIED)
        }
    }
    @Test
    fun rejectsVerifiedEdgeWithUnverifiedEndpoint() {
        val verified = point("A")
        val provisional = point("B").copy(verification = Verification.PROVISIONAL)
        assertThrows(IllegalArgumentException::class.java) {
            MapDataValidator.validate(listOf(map(listOf(verified, provisional),
                listOf(MapConnection("A", "B", 1.0, Verification.VERIFIED)))), base)
        }
    }

    @Test
    fun rejectsSelfLoopConnection() {
        assertThrows(IllegalArgumentException::class.java) {
            MapDataValidator.validate(listOf(map(listOf(point("A")),
                listOf(MapConnection("A", "A", 1.0)))), base)
        }
    }

    @Test
    fun rejectsDuplicateBidirectionalConnectionsRegardlessOfOrder() {
        assertThrows(IllegalArgumentException::class.java) {
            MapDataValidator.validate(listOf(map(listOf(point("A"), point("B")), listOf(
                MapConnection("A", "B", 1.0), MapConnection("B", "A", 1.0)))), base)
        }
    }

    @Test
    fun allowsUnverifiedEdgeBetweenKnownPointsForReferenceOnly() {
        MapDataValidator.validate(listOf(map(listOf(point("A"), point("B")),
            listOf(MapConnection("A", "B", 1.0, Verification.PROVISIONAL)))), base)
    }

    @Test
    fun rejectsOverlongMapAndPointTextFields() {
        assertThrows(IllegalArgumentException::class.java) {
            MapDataValidator.validate(
                listOf(map().copy(name = "M".repeat(161))),
                base
            )
        }
        assertThrows(IllegalArgumentException::class.java) {
            MapDataValidator.validate(
                listOf(map(listOf(point("A").copy(note = "N".repeat(513))))),
                base
            )
        }
        assertThrows(IllegalArgumentException::class.java) {
            MapDataValidator.validate(
                listOf(map(listOf(point("A").copy(floor = "F".repeat(65))))),
                base
            )
        }
    }

    @Test
    fun edgeKeysDoNotCollideWhenIdsContainSeparators() {
        val points = listOf("A|B", "C", "A", "B|C").map(::point)
        val edges = listOf(
            MapConnection("A|B", "C", 1.0),
            MapConnection("A", "B|C", 1.0)
        )
        MapDataValidator.validate(listOf(map(points, edges)), base)
    }

    @Test
    fun directedEdgeKeysDoNotCollideWhenIdsContainArrows() {
        val points = listOf("A->B", "C", "A", "B->C").map(::point)
        val edges = listOf(
            MapConnection("A->B", "C", 1.0, bidirectional = false),
            MapConnection("A", "B->C", 1.0, bidirectional = false)
        )
        MapDataValidator.validate(listOf(map(points, edges)), base)
    }
}
