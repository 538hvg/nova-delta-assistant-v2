package com.nova.deltaassistant

import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.hypot
import kotlin.math.sin

/** Smooths short-lived visible marker candidates without turning them into confirmed player data. */
class MarkerStabilityTracker(private val windowSize: Int = 5) {
    private val samples = ArrayDeque<PlayerMarkerCandidate>()
    private var misses = 0

    init {
        require(windowSize in 1..15)
    }

    @Synchronized
    fun update(candidate: PlayerMarkerCandidate?): PlayerMarkerCandidate? {
        if (candidate == null) {
            misses++
            if (misses >= 2) samples.clear()
            return snapshot()
        }
        misses = 0
        val previous = samples.lastOrNull()
        if (previous != null && hypot(candidate.x - previous.x, candidate.y - previous.y) > 0.035) {
            samples.clear()
        }
        samples.addLast(candidate)
        while (samples.size > windowSize) samples.removeFirst()
        return snapshot()
    }

    @Synchronized
    fun reset() {
        samples.clear()
        misses = 0
    }

    private fun snapshot(): PlayerMarkerCandidate? {
        if (samples.isEmpty()) return null
        // A single bright shape is too easy to confuse with map decoration.
        // Require several temporally consistent observations before exposing a stable candidate.
        if (samples.size < 3) return null
        val count = samples.size.toDouble()
        val sinSum = samples.sumOf { sin(Math.toRadians(it.headingDegrees)) }
        val cosSum = samples.sumOf { cos(Math.toRadians(it.headingDegrees)) }
        val directionalConsistency = hypot(sinSum, cosSum) / count
        if (directionalConsistency < 0.75) return null
        val rawHeading = (Math.toDegrees(atan2(sinSum, cosSum)) + 360.0) % 360.0
        val heading = if (rawHeading > 359.999) 0.0 else rawHeading
        return PlayerMarkerCandidate(
            x = samples.sumOf { it.x } / count,
            y = samples.sumOf { it.y } / count,
            headingDegrees = heading,
            confidence = samples.sumOf { it.confidence } / samples.size,
            area = samples.sumOf { it.area } / samples.size
        )
    }
}
