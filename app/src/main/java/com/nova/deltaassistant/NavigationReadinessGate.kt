package com.nova.deltaassistant

/**
 * Evidence required before a computed bearing may be shown as live navigation.
 * A visually stable minimap marker is not, by itself, a calibrated map position.
 */
data class NavigationReadinessInput(
    val currentMapName: String?,
    val targetMapName: String?,
    val mapRecognitionUnique: Boolean,
    val targetVerification: Verification,
    val playerMapX: Double?,
    val playerMapY: Double?,
    val playerForwardDegreesOnMap: Double?,
    val poseConfidence: Int,
    val headingStable: Boolean,
    val poseCapturedAtMs: Long,
    val nowMs: Long,
    val maxPoseAgeMs: Long = 1_500L
)

enum class NavigationBlockReason {
    MAP_NOT_UNIQUE,
    MAP_MISMATCH,
    TARGET_NOT_VERIFIED,
    PLAYER_POSITION_MISSING,
    PLAYER_POSITION_INVALID,
    HEADING_MISSING,
    HEADING_UNSTABLE,
    POSE_CONFIDENCE_TOO_LOW,
    POSE_STALE,
    POSE_TIMESTAMP_INVALID,
    READY
}

data class NavigationReadinessDecision(
    val ready: Boolean,
    val reason: NavigationBlockReason
)

/**
 * Fail-closed gate: missing or stale evidence blocks the arrow rather than
 * displaying a plausible-looking but potentially incorrect direction.
 */
object NavigationReadinessGate {
    fun evaluate(input: NavigationReadinessInput): NavigationReadinessDecision {
        fun blocked(reason: NavigationBlockReason) = NavigationReadinessDecision(false, reason)

        if (!input.mapRecognitionUnique || input.currentMapName.isNullOrBlank()) {
            return blocked(NavigationBlockReason.MAP_NOT_UNIQUE)
        }
        if (input.targetMapName.isNullOrBlank() || input.currentMapName != input.targetMapName) {
            return blocked(NavigationBlockReason.MAP_MISMATCH)
        }
        if (input.targetVerification != Verification.VERIFIED) {
            return blocked(NavigationBlockReason.TARGET_NOT_VERIFIED)
        }
        val x = input.playerMapX
        val y = input.playerMapY
        if (x == null || y == null) return blocked(NavigationBlockReason.PLAYER_POSITION_MISSING)
        if (!x.isFinite() || !y.isFinite() || x !in 0.0..1.0 || y !in 0.0..1.0) {
            return blocked(NavigationBlockReason.PLAYER_POSITION_INVALID)
        }
        val heading = input.playerForwardDegreesOnMap
            ?: return blocked(NavigationBlockReason.HEADING_MISSING)
        if (!heading.isFinite() || heading !in 0.0..360.0) {
            return blocked(NavigationBlockReason.HEADING_MISSING)
        }
        if (!input.headingStable) return blocked(NavigationBlockReason.HEADING_UNSTABLE)
        if (input.poseConfidence !in 80..100) {
            return blocked(NavigationBlockReason.POSE_CONFIDENCE_TOO_LOW)
        }
        if (input.poseCapturedAtMs <= 0L || input.nowMs < input.poseCapturedAtMs) {
            return blocked(NavigationBlockReason.POSE_TIMESTAMP_INVALID)
        }
        if (input.maxPoseAgeMs < 0L || input.nowMs - input.poseCapturedAtMs > input.maxPoseAgeMs) {
            return blocked(NavigationBlockReason.POSE_STALE)
        }
        return NavigationReadinessDecision(true, NavigationBlockReason.READY)
    }
}
