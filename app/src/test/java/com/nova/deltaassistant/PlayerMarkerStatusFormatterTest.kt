package com.nova.deltaassistant

import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class PlayerMarkerStatusFormatterTest {
    @Test fun refusesToReportHeadingBeforeMinimapIsStable() {
        val status = PlayerMarkerStatusFormatter.format(
            PlayerMarkerCandidate(0.5, 0.5, 90.0, 80, 12),
            minimapReady = false
        )
        assertTrue(status.contains("暂不分析方向"))
        assertFalse(status.contains("90"))
    }

    @Test fun candidateDoesNotBecomeConfirmedNavigationHeading() {
        val status = PlayerMarkerStatusFormatter.format(
            PlayerMarkerCandidate(0.5, 0.5, 90.0, 80, 12),
            minimapReady = true
        )
        assertTrue(status.contains("未确认真实玩家箭头"))
        assertTrue(status.contains("导航方向未锁定"))
        assertFalse(status.contains("90°"))
    }

    @Test fun missingCandidateDoesNotReuseOldDirection() {
        assertTrue(
            PlayerMarkerStatusFormatter.format(null, true)
                .contains("未发现可信亮色标记")
        )
    }

    @Test fun refusesToProbePlayerMarkerUntilGameplayIsConfirmed() {
        val status = PlayerMarkerStatusFormatter.format(
            candidate = null,
            minimapReady = true,
            gameplayReady = false
        )
        assertTrue(status.contains("尚未确认处于对局"))
        assertFalse(status.contains("未发现可信亮色标记"))
    }
}
