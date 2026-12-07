package com.nova.deltaassistant

import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.hypot
import kotlin.math.sin

/** Smooths short-lived visible marker candidates without turning them into confirmed player data. */
class MarkerStabilityTracker(
    private val windowSize: Int = 5,
    private val confirmationsRequired: Int = 3,
    private val minimumConfidence: Int = 40
) {
    private val samples = ArrayDeque<PlayerMarkerCandidate>()

    init {
        require(windowSize in 3..15)
        require(confirmationsRequired in 2..windowSize)
        require(minimumConfidence in 1..100)
    }

    private companion object {
        const val MAX_HEADING_STEP_DEGREES = 60.0
    }

    @Synchronized
    fun update(candidate: PlayerMarkerCandidate?): PlayerMarkerCandidate? {
        if (candidate == null || !candidate.isValid() || candidate.confidence < minimumConfidence) {
            // Never keep showing an old heading after the marker disappears or becomes malformed.
            samples.clear()
            return null
        }
        val previous = samples.lastOrNull()
        if (previous != null &&
            (hypot(candidate.x - previous.x, candidate.y - previous.y) > 0.035 ||
                angularDistance(candidate.headingDegrees, previous.headingDegrees) > MAX_HEADING_STEP_DEGREES)
        ) {
            // A sudden orientation jump is more likely a different bright HUD element
            // or an unstable tip estimate than a trustworthy continuation of this track.
            samples.clear()
        }
        samples.addLast(candidate)
        while (samples.size > windowSize) samples.removeFirst()
        return snapshot()
    }

    @Synchronized
    fun reset() {
        samples.clear()
    }

    private fun PlayerMarkerCandidate.isValid(): Boolean =
        x.isFinite() && y.isFinite() &&
            x in 0.0..1.0 && y in 0.0..1.0 &&
            headingDegrees.isFinite() && headingDegrees in 0.0..360.0 &&
            confidence in 1..100 && area > 0

    private fun angularDistance(first: Double, second: Double): Double {
        val difference = kotlin.math.abs((first - second) % 360.0)
        return minOf(difference, 360.0 - difference)
    }

    private fun snapshot(): PlayerMarkerCandidate? {
        if (samples.size < confirmationsRequired) return null
        val count = samples.size.toDouble()
        val sinSum = samples.sumOf { sin(Math.toRadians(it.headingDegrees)) }
        val cosSum = samples.sumOf { cos(Math.toRadians(it.headingDegrees)) }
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
