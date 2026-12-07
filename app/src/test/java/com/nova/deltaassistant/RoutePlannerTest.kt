package com.nova.deltaassistant

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class RoutePlannerTest {
    private fun point(id: String) = MapPoint(
        id = id,
        name = id,
        type = PointType.LANDMARK,
        x = 0.5,
        y = 0.5,
        verification = Verification.VERIFIED
    )

    private fun edge(from: String, to: String, cost: Double, verified: Boolean = true) =
        MapConnection(from, to, cost, if (verified) Verification.VERIFIED else Verification.PROVISIONAL)

    @Test
    fun choosesLowestCostVerifiedRoute() {
        val map = DeltaMap(
            id = "test",
            name = "Test",
            imageAsset = null,
            points = listOf(point("A"), point("B"), point("C")),
            connections = listOf(edge("A", "B", 2.0), edge("B", "C", 2.0), edge("A", "C", 9.0))
        )

        assertEquals(listOf("A", "B", "C"), RoutePlanner().shortestPath(map, "A", "C").map { it.id })
    }

    @Test
    fun ignoresUnverifiedConnections() {
        val map = DeltaMap(
            id = "test",
            name = "Test",
            imageAsset = null,
            points = listOf(point("A"), point("B")),
            connections = listOf(edge("A", "B", 1.0, verified = false))
        )

        assertTrue(RoutePlanner().shortestPath(map, "A", "B").isEmpty())
    }

    @Test
    fun respectsOneWayConnections() {
        val map = DeltaMap(
            id = "test", name = "Test", imageAsset = null,
            points = listOf(point("A"), point("B")),
            connections = listOf(MapConnection("A", "B", 1.0, Verification.VERIFIED, bidirectional = false))
        )
        val planner = RoutePlanner()
        assertEquals(listOf("A", "B"), planner.shortestPath(map, "A", "B").map { it.id })
        assertTrue(planner.shortestPath(map, "B", "A").isEmpty())
    }

    @Test
    fun avoidsLockedConnectionsUnlessExplicitlyAllowed() {
        val map = DeltaMap(
            id = "test", name = "Test", imageAsset = null,
            points = listOf(point("A"), point("B")),
            connections = listOf(MapConnection(
                "A", "B", 1.0, Verification.VERIFIED,
                requiresAccess = true, accessCondition = "需要东楼经理室钥匙"
            ))
        )
        assertTrue(RoutePlanner().shortestPath(map, "A", "B").isEmpty())
        assertEquals(listOf("A", "B"),
            RoutePlanner(allowRestrictedConnections = true).shortestPath(map, "A", "B").map { it.id })
    }

    @Test
    fun ignoresUnverifiedPoints() {
        val unverified = point("B").copy(verification = Verification.PROVISIONAL)
        val map = DeltaMap(
            id = "test",
            name = "Test",
            imageAsset = null,
            points = listOf(point("A"), unverified),
            connections = listOf(edge("A", "B", 1.0))
        )

        assertTrue(RoutePlanner().shortestPath(map, "A", "B").isEmpty())
    }
}
