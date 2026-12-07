package com.nova.deltaassistant

import java.util.PriorityQueue

/**
 * Dijkstra route planner over explicitly authored, VERIFIED map connections.
 * Provisional or unknown paths are deliberately excluded from navigation.
 */
class RoutePlanner {
    fun shortestPath(map: DeltaMap, startPointId: String, targetPointId: String): List<MapPoint> {
        val points = map.points.associateBy { it.id }
        if (startPointId !in points || targetPointId !in points) return emptyList()
        if (startPointId == targetPointId) return listOf(points.getValue(startPointId))

        val adjacency = mutableMapOf<String, MutableList<Pair<String, Double>>>()
        map.connections.forEach { edge ->
            if (edge.verification == Verification.VERIFIED &&
                edge.from in points && edge.to in points) {
                adjacency.getOrPut(edge.from) { mutableListOf() }.add(edge.to to edge.cost)
                adjacency.getOrPut(edge.to) { mutableListOf() }.add(edge.from to edge.cost)
            }
        }

        val distance = mutableMapOf(startPointId to 0.0)
        val previous = mutableMapOf<String, String>()
        val queue = PriorityQueue<Pair<String, Double>>(compareBy { it.second })
        queue += startPointId to 0.0

        while (queue.isNotEmpty()) {
            val (current, cost) = queue.remove()
            if (cost > (distance[current] ?: Double.POSITIVE_INFINITY)) continue
            if (current == targetPointId) break
            for ((next, edgeCost) in adjacency[current].orEmpty()) {
                val candidate = cost + edgeCost
                if (candidate < (distance[next] ?: Double.POSITIVE_INFINITY)) {
                    distance[next] = candidate
                    previous[next] = current
                    queue += next to candidate
                }
            }
        }

        if (targetPointId !in distance) return emptyList()
        val path = mutableListOf<String>()
        var cursor: String? = targetPointId
        while (cursor != null) {
            path += cursor
            if (cursor == startPointId) break
            cursor = previous[cursor]
        }
        if (path.lastOrNull() != startPointId) return emptyList()
        return path.asReversed().mapNotNull(points::get)
    }
}
