package com.nova.deltaassistant

import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.hypot
import kotlin.math.sin
import kotlin.math.sqrt

/**
 * Smooths visible marker candidates. A candidate is exposed only after several
 * spatially consistent frames with a stable direction. This is still a HUD-shape
 * heuristic, not proof that the shape is the player's marker.
 */
class MarkerStabilityTracker(
    private val windowSize: Int = 5,
    private val minimumStableSamples: Int = 3
) {
    private val samples = ArrayDeque<PlayerMarkerCandidate>()
    private var misses = 0

    init {
        require(windowSize in 1..15)
        require(minimumStableSamples in 1..windowSize)
    }

    @Synchronized
    fun update(candidate: PlayerMarkerCandidate?): PlayerMarkerCandidate? {
        if (candidate == null || candidate.confidence < MIN_CONFIDENCE) {
            misses++
            if (misses >= 2) samples.clear()
            return snapshot()
        }
        misses = 0
        val previous = samples.lastOrNull()
        if (previous != null && hypot(candidate.x - previous.x, candidate.y - previous.y) > MAX_POSITION_STEP) {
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
        if (samples.size < minimumStableSamples) return null
        val count = samples.size.toDouble()
        val sinSum = samples.sumOf { sin(Math.toRadians(it.headingDegrees)) }
        val cosSum = samples.sumOf { cos(Math.toRadians(it.headingDegrees)) }
        // The normalized resultant length is near 1 when headings agree and
        // approaches 0 when candidate directions are scattered.
        val directionalAgreement = sqrt(sinSum * sinSum + cosSum * cosSum) / count
        if (directionalAgreement < MIN_DIRECTIONAL_AGREEMENT) return null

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

    private companion object {
        const val MIN_CONFIDENCE = 35
        const val MAX_POSITION_STEP = 0.035
        const val MIN_DIRECTIONAL_AGREEMENT = 0.90
    }
}
