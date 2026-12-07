package com.nova.deltaassistant

import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.hypot
import kotlin.math.sin

/** Filters OCR compass jitter; this is diagnostic evidence, not a calibrated world pose. */
class HeadingStabilityTracker(
    private val windowSize: Int = 4,
    private val minimumSamples: Int = 3,
    private val toleranceDegrees: Double = 12.0
) {
    private val samples = ArrayDeque<CompassHudReading>()
    private var misses = 0

    init {
        require(windowSize in 3..8)
        require(minimumSamples in 2..windowSize)
        require(toleranceDegrees in 1.0..45.0)
    }

    @Synchronized
    fun update(reading: CompassHudReading?): CompassHudReading? {
        if (reading == null) {
            // A missing OCR observation invalidates the live heading immediately.
            // Do not reuse the last stable compass value for a later navigation frame.
            misses++
            samples.clear()
            return null
        }
        misses = 0
        val previous = samples.lastOrNull()
        if (previous != null && angularDistance(previous.headingDegrees, reading.headingDegrees) > toleranceDegrees * 2.0) {
            samples.clear()
        }
        samples.addLast(reading)
        while (samples.size > windowSize) samples.removeFirst()
        return snapshot()
    }

    @Synchronized
    fun reset() {
        samples.clear()
        misses = 0
    }

    private fun snapshot(): CompassHudReading? {
        if (samples.size < minimumSamples) return null
        val sinSum = samples.sumOf { sin(Math.toRadians(it.headingDegrees.toDouble())) }
        val cosSum = samples.sumOf { cos(Math.toRadians(it.headingDegrees.toDouble())) }
        val consistency = hypot(sinSum, cosSum) / samples.size
        if (consistency < 0.94) return null
        val angle = (Math.toDegrees(atan2(sinSum, cosSum)) + 360.0) % 360.0
        val rounded = Math.round(angle).toInt() % 360
        val confidence = samples.sumOf { it.confidence } / samples.size
        return CompassHudReading(rounded, confidence, "连续确认" + samples.size + "帧")
    }

    private fun angularDistance(a: Int, b: Int): Double {
        val delta = kotlin.math.abs(a - b) % 360
        return minOf(delta, 360 - delta).toDouble()
    }
}
