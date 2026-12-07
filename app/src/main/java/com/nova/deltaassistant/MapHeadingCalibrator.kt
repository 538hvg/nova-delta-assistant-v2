package com.nova.deltaassistant

import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.sin
import kotlin.math.sqrt

/**
 * Learns the angular offset between the minimap marker's screen-space direction
 * and the game's compass heading. Only paired, verified readings should be added.
 */
data class HeadingCalibrationSample(
    val markerScreenDegrees: Double,
    val compassWorldDegrees: Double
)

data class HeadingCalibration(
    val offsetDegrees: Double,
    val resultantLength: Double,
    val sampleCount: Int
) {
    fun toWorldHeading(markerScreenDegrees: Double): Double? {
        if (!markerScreenDegrees.isFinite()) return null
        return normalize(markerScreenDegrees + offsetDegrees)
    }

    companion object {
        fun normalize(degrees: Double): Double =
            ((degrees % 360.0) + 360.0) % 360.0
    }
}

object MapHeadingCalibrator {
    /**
     * Uses a circular mean so readings around 0/360 degrees remain adjacent.
     * A low resultant length means the paired readings disagree and are rejected.
     */
    fun fit(
        samples: List<HeadingCalibrationSample>,
        minimumSamples: Int = 3,
        minimumAgreement: Double = 0.92
    ): HeadingCalibration? {
        if (minimumSamples < 3 || samples.size < minimumSamples) return null
        if (!minimumAgreement.isFinite() || minimumAgreement !in 0.0..1.0) return null
        if (samples.any {
                !it.markerScreenDegrees.isFinite() || !it.compassWorldDegrees.isFinite()
            }) return null

        var sumSin = 0.0
        var sumCos = 0.0
        samples.forEach {
            val delta = Math.toRadians(
                HeadingCalibration.normalize(it.compassWorldDegrees - it.markerScreenDegrees)
            )
            sumSin += sin(delta)
            sumCos += cos(delta)
        }
        val resultant = sqrt(sumSin * sumSin + sumCos * sumCos) / samples.size
        if (!resultant.isFinite() || resultant < minimumAgreement) return null

        val offset = HeadingCalibration.normalize(Math.toDegrees(atan2(sumSin, sumCos)))
        return HeadingCalibration(offset, resultant, samples.size)
    }
}
