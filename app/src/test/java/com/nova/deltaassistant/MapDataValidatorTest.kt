package com.nova.deltaassistant

import org.junit.Assert.assertThrows
import org.junit.Test

class MapDataValidatorTest {
    private val base = listOf(DeltaMap("zero_dam", "零号大坝", null, emptyList(), emptyList()))

    private fun map(points: List<MapPoint> = emptyList(), edges: List<MapConnection> = emptyList()) =
        DeltaMap("zero_dam", "零号大坝", null, points, edges)

    private fun point(id: String) =
        MapPoint(id, id, PointType.LANDMARK, 0.5, 0.5, Verification.VERIFIED)

    @Test fun rejectsPointCatalogAboveSafeLimit() {
        val points = (0..2_500).map { index ->
            point("P$index")
        }
        assertThrows(IllegalArgumentException::class.java) {
            MapDataValidator.validate(listOf(map(points)), base)
        }
    }

    @Test fun rejectsTooManyMaps() {
        val extraBase = listOf(
            DeltaMap("zero_dam", "零号大坝", null, emptyList(), emptyList())
        )
        assertThrows(IllegalArgumentException::class.java) {
            MapDataValidator.validate(listOf(map(), map().copy(id = "zero_dam_2")), extraBase)
        }
    }

    @Test fun rejectsOversizedPointTextFields() {
        assertThrows(IllegalArgumentException::class.java) {
            MapDataValidator.validate(
                listOf(map(listOf(point("A").copy(name = "N".repeat(121))))),
                base
            )
        }
    }

    @Test fun acceptsKnownMapWithValidReferences() {
        MapDataValidator.validate(
            listOf(map(listOf(point("A"), point("B")),
                listOf(MapConnection("A", "B", 1.0, Verification.VERIFIED)))),
            base
        )
    }

    @Test fun rejectsUnknownMap() {
        assertThrows(IllegalArgumentException::class.java) {
            MapDataValidator.validate(
                listOf(DeltaMap("unknown", "未知", null, emptyList(), emptyList())), base
            )
        }
    }

    @Test fun rejectsDuplicateMapIds() {
        assertThrows(IllegalArgumentException::class.java) {
            MapDataValidator.validate(listOf(map(), map()), base)
        }
    }

    @Test fun rejectsDuplicatePointIds() {
        assertThrows(IllegalArgumentException::class.java) {
            MapDataValidator.validate(listOf(map(listOf(point("A"), point("A")))), base)
        }
    }

    @Test fun rejectsDanglingConnectionEndpoints() {
        assertThrows(IllegalArgumentException::class.java) {
            MapDataValidator.validate(
                listOf(map(listOf(point("A")), listOf(MapConnection("A", "missing", 1.0)))),
                base
            )
        }
    }

    @Test fun rejectsBlankPointLabels() {
        assertThrows(IllegalArgumentException::class.java) {
            MapDataValidator.validate(listOf(map(listOf(point("A").copy(name = "")))), base)
        }
    }

    @Test fun rejectsNonFiniteOrOutOfRangePointCoordinates() {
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

    @Test fun rejectsVerifiedConnectionWithUnverifiedEndpoint() {
        val provisional = point("B").copy(verification = Verification.PROVISIONAL)
        assertThrows(IllegalArgumentException::class.java) {
            MapDataValidator.validate(
                listOf(map(listOf(point("A"), provisional),
                    listOf(MapConnection("A", "B", 1.0, Verification.VERIFIED)))),
                base
            )
        }
    }

    @Test fun rejectsSelfLoopAndDuplicateOrConflictingEdges() {
        assertThrows(IllegalArgumentException::class.java) {
            MapDataValidator.validate(
                listOf(map(listOf(point("A")), listOf(MapConnection("A", "A", 1.0)))),
                base
            )
        }
        assertThrows(IllegalArgumentException::class.java) {
            MapDataValidator.validate(
                listOf(map(listOf(point("A"), point("B")), listOf(
                    MapConnection("A", "B", 1.0, bidirectional = true),
                    MapConnection("B", "A", 1.0, bidirectional = false)
                ))),
                base
            )
        }
    }

    @Test fun allowsDistinctOneWayEdges() {
        MapDataValidator.validate(
            listOf(map(listOf(point("A"), point("B"), point("C")), listOf(
                MapConnection("A", "B", 1.0, bidirectional = false),
                MapConnection("B", "C", 1.0, bidirectional = false)
            ))),
            base
        )
    }

    @Test fun rejectsNonFiniteOrNonPositiveConnectionCosts() {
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
}
