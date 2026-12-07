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
            // A missing current-frame observation must not keep an old marker alive.
            // The UI may show not detected, but stale pixels must never look current.
            misses++
            samples.clear()
            return null
        }
        if (!candidate.x.isFinite() || !candidate.y.isFinite() ||
            candidate.x !in 0.0..1.0 || candidate.y !in 0.0..1.0 ||
            !candidate.headingDegrees.isFinite() || candidate.headingDegrees !in 0.0..360.0 ||
            candidate.confidence !in 25..100 || candidate.area !in 4..90
        ) {
            samples.clear()
            misses++
            return null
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
        // Adjacent-frame checks alone allow a slowly drifting false blob to accumulate.
        // Bound the entire track around its centroid before exposing a stable candidate.
        val meanX = samples.sumOf { it.x } / count
        val meanY = samples.sumOf { it.y } / count
        val maxSpread = samples.maxOf { hypot(it.x - meanX, it.y - meanY) }
        if (maxSpread > 0.008) return null

        val sinSum = samples.sumOf { sin(Math.toRadians(it.headingDegrees)) }
        val cosSum = samples.sumOf { cos(Math.toRadians(it.headingDegrees)) }
        val directionalConsistency = hypot(sinSum, cosSum) / count
        if (directionalConsistency < 0.75) return null
        val rawHeading = (Math.toDegrees(atan2(sinSum, cosSum)) + 360.0) % 360.0
        val heading = if (rawHeading > 359.999) 0.0 else rawHeading
        return PlayerMarkerCandidate(
            x = meanX,
            y = meanY,
            headingDegrees = heading,
            confidence = samples.sumOf { it.confidence } / samples.size,
            area = samples.sumOf { it.area } / samples.size
        )
    }
}
