package com.nova.deltaassistant

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class NavigationReadinessGateTest {
    private fun validInput() = NavigationReadinessInput(
        currentMapName = "零号大坝",
        targetMapName = "零号大坝",
        mapRecognitionUnique = true,
        targetVerification = Verification.VERIFIED,
        playerMapX = 0.45,
        playerMapY = 0.62,
        playerForwardDegreesOnMap = 270.0,
        poseConfidence = 92,
        headingStable = true,
        poseCapturedAtMs = 10_000L,
        nowMs = 10_500L
    )

    @Test fun verifiedFreshPoseAllowsNavigation() {
        val decision = NavigationReadinessGate.evaluate(validInput())
        assertTrue(decision.ready)
        assertEquals(NavigationBlockReason.READY, decision.reason)
    }

    @Test fun ambiguousMapBlocksNavigation() {
        val decision = NavigationReadinessGate.evaluate(validInput().copy(mapRecognitionUnique = false))
        assertFalse(decision.ready)
        assertEquals(NavigationBlockReason.MAP_NOT_UNIQUE, decision.reason)
    }

    @Test fun mapMismatchBlocksNavigation() {
        val decision = NavigationReadinessGate.evaluate(validInput().copy(targetMapName = "航天基地"))
        assertEquals(NavigationBlockReason.MAP_MISMATCH, decision.reason)
    }

    @Test fun provisionalTargetBlocksNavigation() {
        val decision = NavigationReadinessGate.evaluate(validInput().copy(targetVerification = Verification.PROVISIONAL))
        assertEquals(NavigationBlockReason.TARGET_NOT_VERIFIED, decision.reason)
    }

    @Test fun minimapScreenCoordinatesCannotSubstituteForMapPosition() {
        val decision = NavigationReadinessGate.evaluate(validInput().copy(playerMapX = null, playerMapY = null))
        assertEquals(NavigationBlockReason.PLAYER_POSITION_MISSING, decision.reason)
    }

    @Test fun invalidCoordinatesBlockNavigation() {
        val decision = NavigationReadinessGate.evaluate(validInput().copy(playerMapX = 1.2))
        assertEquals(NavigationBlockReason.PLAYER_POSITION_INVALID, decision.reason)
    }

    @Test fun unstableHeadingBlocksNavigation() {
        val decision = NavigationReadinessGate.evaluate(validInput().copy(headingStable = false))
        assertEquals(NavigationBlockReason.HEADING_UNSTABLE, decision.reason)
    }

    @Test fun lowConfidenceBlocksNavigation() {
        val decision = NavigationReadinessGate.evaluate(validInput().copy(poseConfidence = 79))
        assertEquals(NavigationBlockReason.POSE_CONFIDENCE_TOO_LOW, decision.reason)
    }

    @Test fun stalePoseBlocksNavigation() {
        val decision = NavigationReadinessGate.evaluate(validInput().copy(nowMs = 12_000L))
        assertEquals(NavigationBlockReason.POSE_STALE, decision.reason)
    }

    @Test fun futurePoseTimestampBlocksNavigation() {
        val decision = NavigationReadinessGate.evaluate(validInput().copy(poseCapturedAtMs = 11_000L))
        assertEquals(NavigationBlockReason.POSE_TIMESTAMP_INVALID, decision.reason)
    }
}
