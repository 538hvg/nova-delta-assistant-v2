package com.nova.deltaassistant

/**
 * Builds a map-icon-to-compass angular mapping only from same-frame stable observations.
 * This is an orientation calibration aid, not a player world-position estimator.
 */
class LiveHeadingCalibrationTracker(
    private val windowSize: Int = 12,
    private val minimumSamples: Int = 4,
    private val minimumMarkerConfidence: Int = 45,
    private val minimumCompassConfidence: Int = 70
) {
    private val samples = ArrayDeque<HeadingCalibrationSample>()

    init {
        require(windowSize in 4..40)
        require(minimumSamples in 4..windowSize)
        require(minimumMarkerConfidence in 25..100)
        require(minimumCompassConfidence in 1..100)
    }

    @Synchronized
    fun update(
        marker: PlayerMarkerCandidate?,
        compass: CompassHudReading?
    ): HeadingCalibration? {
        if (marker == null || compass == null ||
            marker.confidence < minimumMarkerConfidence ||
            compass.confidence < minimumCompassConfidence ||
            !marker.headingDegrees.isFinite() ||
            marker.headingDegrees !in 0.0..360.0 ||
            compass.headingDegrees !in 0..359
        ) {
            samples.clear()
            return null
        }

        samples.addLast(
            HeadingCalibrationSample(
                markerScreenDegrees = marker.headingDegrees,
                compassWorldDegrees = compass.headingDegrees.toDouble()
            )
        )
        while (samples.size > windowSize) samples.removeFirst()
        return MapHeadingCalibrator.fit(samples.toList(), minimumSamples, 0.92)
    }

    @Synchronized
    fun reset() {
        samples.clear()
    }
}
