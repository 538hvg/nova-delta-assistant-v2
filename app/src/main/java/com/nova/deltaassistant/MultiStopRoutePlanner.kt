package com.nova.deltaassistant

/**
 * Builds a multi-stop collection route over the VERIFIED walking graph.
 *
 * Target order is optimized independently of whether an item actually spawned.
 * The planner only routes to map locations; it never predicts loot contents.
 */
data class MultiStopRouteResult(
    val orderedStops: List<MapPoint>,
    val expandedPath: List<MapPoint>,
    val totalCost: Double,
    val unreachableTargets: List<MapPoint>,
    val isOptimal: Boolean
) {
    val isComplete: Boolean get() = expandedPath.isNotEmpty() && unreachableTargets.isEmpty()
}

class MultiStopRoutePlanner(
    private val allowRestrictedConnections: Boolean = false
) {
    private val routePlanner = RoutePlanner(allowRestrictedConnections)
    private data class State(val cost: Double, val order: List<Int>)

    fun plan(
        map: DeltaMap,
        startPointId: String,
        targetPointIds: List<String>,
        finishPointId: String? = null
    ): MultiStopRouteResult {
        val points = map.points.associateBy { it.id }
        val start = points[startPointId]
        if (start == null || start.verification != Verification.VERIFIED) {
            val invalidStart = start ?: MapPoint(
                startPointId, startPointId, PointType.SPAWN, 0.5, 0.5,
                Verification.UNKNOWN, "起点不存在或未核实"
            )
            return MultiStopRouteResult(emptyList(), emptyList(), 0.0, listOf(invalidStart), false)
        }
        val finish = finishPointId?.let(points::get)
        if (finishPointId != null && (finish == null || finish.verification != Verification.VERIFIED)) {
            val invalidFinish = finish ?: MapPoint(
                finishPointId, finishPointId, PointType.EXTRACTION, 0.5, 0.5,
                Verification.UNKNOWN, "终点不存在或未核实"
            )
            return MultiStopRouteResult(emptyList(), emptyList(), 0.0, listOf(invalidFinish), false)
        }

        val targets = targetPointIds.distinct()
            .filter { it != startPointId && it != finishPointId }
            .mapNotNull(points::get)
        val invalid = targetPointIds.distinct()
            .filter { it != startPointId && it != finishPointId }
            .mapNotNull { id -> points[id]?.takeIf { it.verification != Verification.VERIFIED } }
        val missing = targetPointIds.distinct()
            .filter { it != startPointId && it != finishPointId && points[it] == null }
            .map { MapPoint(it, it, PointType.LANDMARK, 0.5, 0.5, Verification.UNKNOWN, "目标点不存在") }
        val requestedInvalid = invalid + missing
        if (requestedInvalid.isNotEmpty()) {
            return MultiStopRouteResult(emptyList(), emptyList(), 0.0, requestedInvalid, false)
        }

        val nodes = listOf(start) + targets + listOfNotNull(finish)
        val paths = Array(nodes.size) { arrayOfNulls<List<MapPoint>>(nodes.size) }
        val costs = Array(nodes.size) { DoubleArray(nodes.size) { Double.POSITIVE_INFINITY } }
        for (i in nodes.indices) {
            for (j in nodes.indices) {
                if (i == j) {
                    paths[i][j] = listOf(nodes[i])
                    costs[i][j] = 0.0
                } else {
                    val path = routePlanner.shortestPath(map, nodes[i].id, nodes[j].id)
                    if (path.isNotEmpty()) {
                        paths[i][j] = path
                        costs[i][j] = pathCost(map, path)
                    }
                }
            }
        }

        val n = targets.size
        if (n == 0) {
            val endPath = if (finish != null) paths[0][nodes.lastIndex] else listOf(start)
            if (endPath == null) return MultiStopRouteResult(emptyList(), emptyList(), 0.0, listOfNotNull(finish), false)
            return MultiStopRouteResult(emptyList(), endPath, pathCost(map, endPath), emptyList(), true)
        }

        val optimal = n <= 14
        val order = if (optimal) {
            exactOrder(costs, n, finish != null)
        } else {
            greedyOrder(costs, n, finish != null)
        } ?: return MultiStopRouteResult(emptyList(), emptyList(), 0.0, targets, optimal)

        val routeIndices = listOf(0) + order.map { it + 1 } + if (finish != null) listOf(nodes.lastIndex) else emptyList()
        val expanded = mutableListOf<MapPoint>()
        for ((from, to) in routeIndices.zipWithNext()) {
            val leg = paths[from][to]
                ?: return MultiStopRouteResult(emptyList(), emptyList(), 0.0, targets, optimal)
            expanded += if (expanded.isEmpty()) leg else leg.drop(1)
        }
        val orderedStops = order.map { targets[it] }
        return MultiStopRouteResult(
            orderedStops = orderedStops,
            expandedPath = expanded,
            totalCost = routeIndices.zipWithNext().sumOf { (a, b) -> costs[a][b] },
            unreachableTargets = emptyList(),
            isOptimal = optimal
        )
    }

    private fun exactOrder(costs: Array<DoubleArray>, n: Int, hasFinish: Boolean): List<Int>? {
        val states = mutableMapOf<Pair<Int, Int>, State>()
        for (i in 0 until n) {
            val cost = costs[0][i + 1]
            if (cost.isFinite()) states[1 shl i to i] = State(cost, listOf(i))
        }
        val full = (1 shl n) - 1
        for (mask in 1..full) {
            for (last in 0 until n) {
                val state = states[mask to last] ?: continue
                for (next in 0 until n) {
                    if (mask and (1 shl next) != 0) continue
                    val leg = costs[last + 1][next + 1]
                    if (!leg.isFinite()) continue
                    val nextMask = mask or (1 shl next)
                    val candidate = State(state.cost + leg, state.order + next)
                    val key = nextMask to next
                    if (candidate.cost < (states[key]?.cost ?: Double.POSITIVE_INFINITY)) states[key] = candidate
                }
            }
        }
        return (0 until n).mapNotNull { last ->
            states[full to last]?.let { state ->
                val tail = if (hasFinish) costs[last + 1][costs.lastIndex] else 0.0
                if (tail.isFinite()) State(state.cost + tail, state.order) else null
            }
        }.minByOrNull { it.cost }?.order
    }

    /**
     * For large target sets, use a bounded beam rather than a single greedy
     * continuation. A locally cheapest next stop can strand the remaining
     * targets even when a slightly longer partial route completes the tour.
     * The beam keeps several alternatives while bounding memory and CPU work.
     */
    private fun greedyOrder(costs: Array<DoubleArray>, n: Int, hasFinish: Boolean): List<Int>? {
        data class BeamState(
            val current: Int,
            val remaining: Set<Int>,
            val order: List<Int>,
            val cost: Double
        )

        val beamWidth = 256
        var beam = (0 until n).mapNotNull { first ->
            val cost = costs[0][first + 1]
            if (!cost.isFinite()) null else BeamState(
                current = first,
                remaining = (0 until n).toSet() - first,
                order = listOf(first),
                cost = cost
            )
        }
        if (beam.isEmpty()) return null

        while (beam.any { it.remaining.isNotEmpty() }) {
            val expanded = ArrayList<BeamState>()
            for (state in beam) {
                if (state.remaining.isEmpty()) {
                    expanded += state
                    continue
                }
                for (next in state.remaining) {
                    val leg = costs[state.current + 1][next + 1]
                    if (!leg.isFinite()) continue
                    expanded += BeamState(
                        current = next,
                        remaining = state.remaining - next,
                        order = state.order + next,
                        cost = state.cost + leg
                    )
                }
            }
            if (expanded.isEmpty()) return null
            beam = expanded.sortedBy { candidate ->
                candidate.cost + remainingLowerBound(
                    costs, candidate.current, candidate.remaining, hasFinish
                )
            }.take(beamWidth)
        }

        return beam.asSequence()
            .filter { state ->
                !hasFinish || costs[state.current + 1][costs.lastIndex].isFinite()
            }
            .minByOrNull { state ->
                state.cost + if (hasFinish) costs[state.current + 1][costs.lastIndex] else 0.0
            }?.order
    }

    /**
     * Admissible lower bound for the unfinished part of a route. The MST uses
     * the cheaper direction for each pair, so it can only underestimate a
     * directed route and helps the beam retain detours that connect all stops.
     */
    private fun remainingLowerBound(
        costs: Array<DoubleArray>,
        current: Int,
        remaining: Set<Int>,
        hasFinish: Boolean
    ): Double {
        val required = remaining.map { it + 1 }.toMutableList()
        if (hasFinish) required += costs.lastIndex
        if (required.isEmpty()) return 0.0

        val currentNode = current + 1
        val firstLeg = required.minOfOrNull { node ->
            minOf(costs[currentNode][node], costs[node][currentNode])
        } ?: 0.0
        if (!firstLeg.isFinite()) return Double.POSITIVE_INFINITY
        if (required.size == 1) {
            return if (hasFinish && remaining.isEmpty()) {
                costs[currentNode][required[0]]
            } else firstLeg
        }

        val inTree = BooleanArray(required.size)
        val best = DoubleArray(required.size) { Double.POSITIVE_INFINITY }
        best[0] = 0.0
        var treeCost = 0.0
        repeat(required.size) {
            var chosen = -1
            for (i in required.indices) {
                if (!inTree[i] && (chosen < 0 || best[i] < best[chosen])) chosen = i
            }
            if (chosen < 0 || !best[chosen].isFinite()) return Double.POSITIVE_INFINITY
            inTree[chosen] = true
            treeCost += best[chosen]
            for (i in required.indices) {
                if (inTree[i]) continue
                val a = required[chosen]
                val b = required[i]
                val edge = minOf(costs[a][b], costs[b][a])
                if (edge < best[i]) best[i] = edge
            }
        }
        return firstLeg + treeCost
    }

    private fun pathCost(map: DeltaMap, path: List<MapPoint>): Double {
        return path.zipWithNext().sumOf { (a, b) ->
            map.connections.asSequence()
                .filter {
                    it.verification == Verification.VERIFIED &&
                        (allowRestrictedConnections || !it.requiresAccess) &&
                        ((it.from == a.id && it.to == b.id) ||
                            (it.bidirectional && it.from == b.id && it.to == a.id))
                }
                .minOfOrNull { it.cost } ?: Double.POSITIVE_INFINITY
        }
    }
}
