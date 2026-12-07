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
        id, id, PointType.LANDMARK, 0.5, 0.5, Verification.VERIFIED,
        coordinateMapVersion = "test-map-v1",
        coordinateSource = "https://example.com/map",
        coordinateConfidence = 0.99
    )

    private fun edge(from: String, to: String, cost: Double) = MapConnection(
        from, to, cost, Verification.VERIFIED,
        mapVersion = "test-map-v1", source = "https://example.com/route", confidence = 0.99
    )

    @Test
    fun acceptsKnownMapWithValidReferences() {
        MapDataValidator.validate(listOf(map(listOf(point("A"), point("B")),
            listOf(edge("A", "B", 1.0)))), base)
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
    fun rejectsVerifiedPointWithoutCoordinateProvenance() {
        assertThrows(IllegalArgumentException::class.java) {
            MapDataValidator.validate(
                listOf(map(listOf(MapPoint("A", "A", PointType.LANDMARK, 0.5, 0.5, Verification.VERIFIED)))),
                base
            )
        }
    }

    @Test
    fun rejectsInsecureSourceForVerifiedCoordinateAndRoute() {
        assertThrows(IllegalArgumentException::class.java) {
            MapDataValidator.validate(
                listOf(map(listOf(point("A").copy(coordinateSource = "http://example.com/map")))),
                base
            )
        }
        assertThrows(IllegalArgumentException::class.java) {
            MapDataValidator.validate(
                listOf(map(listOf(point("A"), point("B")), listOf(
                    edge("A", "B", 1.0).copy(source = "http://example.com/route")
                ))),
                base
            )
        }
    }

    @Test
    fun rejectsVerifiedRouteWithoutRouteProvenance() {
        assertThrows(IllegalArgumentException::class.java) {
            MapDataValidator.validate(
                listOf(map(listOf(point("A"), point("B")), listOf(MapConnection("A", "B", 1.0, Verification.VERIFIED)))),
                base
            )
        }
    }

    @Test
    fun rejectsSelfLoopConnections() {
        assertThrows(IllegalArgumentException::class.java) {
            MapDataValidator.validate(
                listOf(map(listOf(point("A")), listOf(MapConnection("A", "A", 1.0)))),
                base
            )
        }
    }

    @Test
    fun rejectsDuplicateConnections() {
        assertThrows(IllegalArgumentException::class.java) {
            MapDataValidator.validate(
                listOf(map(
                    listOf(point("A"), point("B")),
                    listOf(
                        MapConnection("A", "B", 1.0),
                        MapConnection("A", "B", 2.0)
                    )
                )),
                base
            )
        }
    }

    @Test
    fun rejectsVerifiedPointsAndEdgesFromDifferentMapRevisions() {
        assertThrows(IllegalArgumentException::class.java) {
            MapDataValidator.validate(
                listOf(map(
                    listOf(point("A"), point("B").copy(coordinateMapVersion = "test-map-v2")),
                    listOf(edge("A", "B", 1.0))
                )),
                base
            )
        }
    }

    @Test
    fun rejectsVerifiedConnectionToUnverifiedPoint() {
        assertThrows(IllegalArgumentException::class.java) {
            MapDataValidator.validate(
                listOf(map(
                    listOf(point("A"), point("B").copy(verification = Verification.PROVISIONAL)),
                    listOf(edge("A", "B", 1.0))
                )),
                base
            )
        }
    }

    @Test
    fun rejectsAccessGateWithoutCondition() {
        assertThrows(IllegalArgumentException::class.java) {
            MapDataValidator.validate(
                listOf(map(
                    listOf(point("A"), point("B")),
                    listOf(edge("A", "B", 1.0).copy(
                        requiresAccess = true, accessCondition = " "
                    ))
                )),
                base
            )
        }
    }

    @Test
    fun rejectsMapNameThatDoesNotMatchCanonicalMapId() {
        assertThrows(IllegalArgumentException::class.java) {
            MapDataValidator.validate(
                listOf(DeltaMap("zero_dam", "航天基地", null, emptyList(), emptyList())),
                base
            )
        }
    }

    @Test
    fun rejectsReversedDuplicateBidirectionalConnections() {
        assertThrows(IllegalArgumentException::class.java) {
            MapDataValidator.validate(
                listOf(map(
                    listOf(point("A"), point("B")),
                    listOf(
                        MapConnection("A", "B", 1.0, bidirectional = true),
                        MapConnection("B", "A", 1.0, bidirectional = true)
                    )
                )),
                base
            )
        }
    }
}
