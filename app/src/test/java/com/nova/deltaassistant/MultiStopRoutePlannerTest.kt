package com.nova.deltaassistant

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class MultiStopRoutePlannerTest {
    private fun p(id: String) = MapPoint(id, id, PointType.LANDMARK, 0.5, 0.5, Verification.VERIFIED)
    private fun e(a: String, b: String, c: Double) = MapConnection(a, b, c, Verification.VERIFIED)

    @Test fun optimizesOrderAcrossMultipleTargets() {
        val map = DeltaMap("m", "M", null, listOf(p("S"), p("A"), p("B"), p("C"), p("X")),
            listOf(e("S", "A", 2.0), e("S", "B", 3.0), e("S", "C", 8.0),
                e("A", "B", 2.0), e("A", "C", 7.0), e("B", "C", 2.0),
                e("A", "X", 4.0), e("B", "X", 3.0), e("C", "X", 1.0)))
        val result = MultiStopRoutePlanner().plan(map, "S", listOf("A", "B", "C"), "X")
        assertTrue(result.isComplete)
        assertTrue(result.isOptimal)
        assertEquals(listOf("A", "B", "C"), result.orderedStops.map { it.id })
        assertEquals(listOf("S", "A", "B", "C", "X"), result.expandedPath.map { it.id })
    }

    @Test fun pathCostUsesCheapestParallelVerifiedConnection() {
        val map = DeltaMap(
            "m", "M", null,
            listOf(p("S"), p("A"), p("B")),
            listOf(
                e("S", "A", 1.0),
                e("A", "B", 10.0),
                MapConnection("A", "B", 1.0, Verification.VERIFIED, bidirectional = false)
            )
        )
        val result = MultiStopRoutePlanner().plan(map, "S", listOf("B"))
        assertTrue(result.isComplete)
        assertEquals(2.0, result.totalCost, 0.0001)
        assertEquals(listOf("S", "A", "B"), result.expandedPath.map { it.id })
    }

    @Test fun pathCostRespectsOneWayDirection() {
        val map = DeltaMap(
            "m", "M", null,
            listOf(p("S"), p("A"), p("B")),
            listOf(
                MapConnection("S", "A", 1.0, Verification.VERIFIED, bidirectional = false),
                MapConnection("B", "A", 0.1, Verification.VERIFIED, bidirectional = false),
                MapConnection("A", "B", 2.0, Verification.VERIFIED, bidirectional = false)
            )
        )
        val result = MultiStopRoutePlanner().plan(map, "S", listOf("B"))
        assertTrue(result.isComplete)
        assertEquals(3.0, result.totalCost, 0.0001)
        assertEquals(listOf("S", "A", "B"), result.expandedPath.map { it.id })
    }

    @Test fun pathCostIgnoresRestrictedParallelConnectionsByDefault() {
        val map = DeltaMap(
            "m", "M", null,
            listOf(p("S"), p("A"), p("B")),
            listOf(
                e("S", "B", 1.0),
                MapConnection("A", "B", 0.1, Verification.VERIFIED, requiresAccess = true),
                e("B", "A", 1.0)
            )
        )
        val result = MultiStopRoutePlanner().plan(map, "S", listOf("A"))
        assertTrue(result.isComplete)
        assertEquals(2.0, result.totalCost, 0.0001)
        assertEquals(listOf("S", "B", "A"), result.expandedPath.map { it.id })
    }

    @Test fun allowsRestrictedEdgesOnlyWhenExplicitlyEnabled() {
        val map = DeltaMap(
            "m", "M", null,
            listOf(p("S"), p("A")),
            listOf(MapConnection(
                "S", "A", 1.0, Verification.VERIFIED, requiresAccess = true
            ))
        )
        assertTrue(!MultiStopRoutePlanner().plan(map, "S", listOf("A")).isComplete)
        assertTrue(MultiStopRoutePlanner(allowRestrictedConnections = true)
            .plan(map, "S", listOf("A")).isComplete)
    }

    @Test fun reportsTargetsWithoutVerifiedConnections() {
        val map = DeltaMap("m", "M", null, listOf(p("S"), p("A"), p("B")),
            listOf(e("S", "A", 1.0)))
        val result = MultiStopRoutePlanner().plan(map, "S", listOf("A", "B"))
        assertTrue(result.unreachableTargets.any { it.id == "B" })
        assertTrue(result.expandedPath.isEmpty())
    }

    @Test fun selectedStartIsNotRepeatedAsAStop() {
        val map = DeltaMap("m", "M", null, listOf(p("S"), p("A")), listOf(e("S", "A", 1.0)))
        val result = MultiStopRoutePlanner().plan(map, "S", listOf("S", "A"))
        assertEquals(listOf("A"), result.orderedStops.map { it.id })
        assertEquals(listOf("S", "A"), result.expandedPath.map { it.id })
    }

    @Test fun invalidStartIsReportedAsUnreachableAndNeverComplete() {
        val map = DeltaMap("m", "M", null, listOf(p("A")), emptyList())
        val result = MultiStopRoutePlanner().plan(map, "missing-start", listOf("A"))
        assertTrue(!result.isComplete)
        assertTrue(result.expandedPath.isEmpty())
        assertEquals(listOf("missing-start"), result.unreachableTargets.map { it.id })
    }

    @Test fun unverifiedFinishIsReportedAsUnreachableAndNeverComplete() {
        val map = DeltaMap(
            "m", "M", null,
            listOf(p("S"), p("A"), p("X").copy(verification = Verification.PROVISIONAL)),
            listOf(e("S", "A", 1.0), e("A", "X", 1.0))
        )
        val result = MultiStopRoutePlanner().plan(map, "S", listOf("A"), "X")
        assertTrue(!result.isComplete)
        assertTrue(result.expandedPath.isEmpty())
        assertEquals(listOf("X"), result.unreachableTargets.map { it.id })
    }


    @Test fun largeTargetSetKeepsMoreExpensiveDetourThatCompletesTheRoute() {
        val tail = (2..11).map { "T$it" }
        val targets = listOf("A", "B", "C") + tail
        val points = listOf(p("S")) + targets.map(::p) + p("X")
        val edges = mutableListOf(
            MapConnection("S", "A", 1.0, Verification.VERIFIED, bidirectional = false),
            MapConnection("S", "B", 2.0, Verification.VERIFIED, bidirectional = false),
            MapConnection("A", "B", 1.0, Verification.VERIFIED, bidirectional = false),
            MapConnection("A", "C", 5.0, Verification.VERIFIED, bidirectional = false),
            MapConnection("C", "B", 1.0, Verification.VERIFIED, bidirectional = false)
        )
        val chain = listOf("B") + tail + "X"
        chain.zipWithNext().forEach { (from, to) ->
            edges += MapConnection(from, to, 1.0, Verification.VERIFIED, bidirectional = false)
        }
        val map = DeltaMap("m", "M", null, points, edges)

        val result = MultiStopRoutePlanner().plan(map, "S", targets, "X")

        assertTrue(result.isComplete)
        assertTrue(result.isOptimal)
        assertEquals("X", result.expandedPath.last().id)
    }

    @Test fun beamSearchKeepsDetourThatCompletesMoreThanFourteenTargets() {
        val tail = (1..12).map { "T$it" }
        val targets = listOf("A", "B", "C") + tail
        val points = listOf(p("S")) + targets.map(::p) + p("X")
        val edges = mutableListOf(
            MapConnection("S", "A", 1.0, Verification.VERIFIED, bidirectional = false),
            MapConnection("S", "B", 2.0, Verification.VERIFIED, bidirectional = false),
            MapConnection("A", "B", 1.0, Verification.VERIFIED, bidirectional = false),
            MapConnection("A", "C", 5.0, Verification.VERIFIED, bidirectional = false),
            MapConnection("C", "B", 1.0, Verification.VERIFIED, bidirectional = false)
        )
        (listOf("B") + tail + "X").zipWithNext().forEach { (from, to) ->
            edges += MapConnection(from, to, 1.0, Verification.VERIFIED, bidirectional = false)
        }
        val map = DeltaMap("m", "M", null, points, edges)

        val result = MultiStopRoutePlanner().plan(map, "S", targets, "X")

        assertTrue(result.isComplete)
        assertTrue(!result.isOptimal)
        assertEquals(listOf("A", "C", "B") + tail, result.orderedStops.map { it.id })
        assertEquals("X", result.expandedPath.last().id)
    }

    @Test fun largeTargetSetTriesAlternativeFirstStopsBeforeGivingUp() {
        val targetTail = (2..12).map { "T$it" }
        val points = listOf(p("S"), p("A"), p("B")) + targetTail.map(::p) + p("X")
        val edges = mutableListOf(
            MapConnection("S", "A", 1.0, Verification.VERIFIED, bidirectional = false),
            MapConnection("S", "B", 2.0, Verification.VERIFIED, bidirectional = false),
            MapConnection("B", "A", 1.0, Verification.VERIFIED, bidirectional = false)
        )
        val chain = listOf("A") + targetTail + "X"
        chain.zipWithNext().forEach { (from, to) ->
            edges += MapConnection(from, to, 1.0, Verification.VERIFIED, bidirectional = false)
        }
        val map = DeltaMap("m", "M", null, points, edges)

        val result = MultiStopRoutePlanner().plan(
            map, "S", listOf("A", "B") + targetTail, "X"
        )

        assertTrue(result.isComplete)
        assertTrue(!result.isOptimal)
        assertEquals("B", result.orderedStops.first().id)
        assertEquals("X", result.expandedPath.last().id)
    }

}
