package com.nova.deltaassistant

import kotlin.math.atan2

/**
 * Converts calibrated map-space positions and player forward direction into a
 * clockwise HUD bearing. Map axes follow bitmap coordinates: +X right, +Y down.
 *
 * The inputs must already be calibrated into the same map coordinate frame;
 * screen-space marker candidates are not valid substitutes.
 */
object NavigationBearingCalculator {
    fun relativeBearingDegrees(
        playerX: Double,
        playerY: Double,
        targetX: Double,
        targetY: Double,
        playerForwardDegreesOnMap: Double
    ): Double? {
        val values = listOf(playerX, playerY, targetX, targetY, playerForwardDegreesOnMap)
        if (values.any { !it.isFinite() }) return null
        if (playerX !in 0.0..1.0 || playerY !in 0.0..1.0 ||
            targetX !in 0.0..1.0 || targetY !in 0.0..1.0
        ) return null

        val dx = targetX - playerX
        val dy = targetY - playerY
        if (dx * dx + dy * dy < 1e-10) return null

        val targetAngle = Math.toDegrees(atan2(dy, dx))
        return normalize(targetAngle - playerForwardDegreesOnMap)
    }

    fun normalize(degrees: Double): Double =
        ((degrees % 360.0) + 360.0) % 360.0
}
