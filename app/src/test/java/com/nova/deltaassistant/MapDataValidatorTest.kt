package com.nova.deltaassistant

import org.junit.Assert.assertEquals
import org.junit.Assert.assertThrows
import org.junit.Test

class MapDataValidatorTest {
    private val base = listOf(
        DeltaMap("zero_dam", "零号大坝", null, emptyList(), emptyList())
    )

    private fun map(points: List<MapPoint> = emptyList(), edges: List<MapConnection> = emptyList()) =
        DeltaMap(
            "zero_dam", "零号大坝", null, points, edges,
            canonicalMapAssetFile = if (points.isEmpty()) null else "maps/zero_dam.jpg",
            canonicalMapSha256 = if (points.isEmpty()) null else "a".repeat(64)
        )

    private fun point(id: String) = MapPoint(
        id, id, PointType.LANDMARK, 0.5, 0.5, Verification.VERIFIED
    )

    @Test
    fun acceptsKnownMapWithValidReferences() {
        MapDataValidator.validate(listOf(map(listOf(point("A"), point("B")),
            listOf(MapConnection("A", "B", 1.0, Verification.VERIFIED)))), base)
    }

    @Test
    fun rejectsCoordinatesWithoutCanonicalMapBinding() {
        val unbound = map(listOf(point("A"))).copy(
            canonicalMapAssetFile = null,
            canonicalMapSha256 = null
        )
        assertThrows(IllegalArgumentException::class.java) {
            MapDataValidator.validate(listOf(unbound), base)
        }
    }

    @Test
    fun rejectsMalformedCanonicalMapFingerprint() {
        val malformed = map(listOf(point("A"))).copy(canonicalMapSha256 = "not-a-sha256")
        assertThrows(IllegalArgumentException::class.java) {
            MapDataValidator.validate(listOf(malformed), base)
        }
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
}
