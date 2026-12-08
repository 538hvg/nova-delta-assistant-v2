package com.nova.deltaassistant

import org.junit.Assert.assertEquals
import org.junit.Test

class ScreenSceneClassifierTest {
    @Test
    fun sceneEvidenceExpiresWhenOcrStopsUpdating() {
        assertEquals(true, SceneEvidenceFreshness.isFresh(10_000L, 16_000L))
        assertEquals(false, SceneEvidenceFreshness.isFresh(10_000L, 16_001L))
        assertEquals(false, SceneEvidenceFreshness.isFresh(0L, 1_000L))
        assertEquals(false, SceneEvidenceFreshness.isFresh(10_000L, 9_999L))
    }

    @Test
    fun identifiesDeploymentScreen() {
        assertEquals("部署界面", ScreenSceneClassifier.detect("烽火地带\n选择出生点\n确认部署"))
    }

    @Test
    fun identifiesInMatchScreen() {
        assertEquals("对局界面", ScreenSceneClassifier.detect("背包\n生命值\n弹药"))
    }

    @Test
    fun doesNotTreatSingleGenericBackpackLabelAsConfirmedGameplay() {
        assertEquals("场景未确认", ScreenSceneClassifier.detect("背包"))
    }

    @Test
    fun genericBackpackAndAmmoLabelsDoNotConfirmGameplayWithoutHealthHud() {
        assertEquals("场景未确认", ScreenSceneClassifier.detect("背包\n弹药"))
    }

    @Test
    fun requiresHealthHudAndAnotherSignalForGameplay() {
        assertEquals("对局界面", ScreenSceneClassifier.detect("生命值\n弹药"))
    }

    @Test
    fun identifiesExtractionPhase() {
        assertEquals("撤离阶段", ScreenSceneClassifier.detect("撤离倒计时 00:10"))
    }

    @Test
    fun doesNotInferSceneFromAssistantOverlay() {
        assertEquals("场景未确认", ScreenSceneClassifier.detect("NOVA 导航助手\n出生点：尚未定位\n路线：等待目标"))
    }

    @Test
    fun reportsEvidenceAndHigherConfidenceForMultipleSignals() {
        val result = ScreenSceneClassifier.analyze("选择出生点\n部署倒计时\n确认部署")
        assertEquals("部署界面", result.scene)
        assertEquals(95, result.confidence)
        assertEquals(3, result.matchedSignals.size)
    }

    @Test
    fun doesNotUseAssistantOverlayAsSceneEvidence() {
        val result = ScreenSceneClassifier.analyze("NOVA 导航助手\n出生点：尚未定位\n路线：等待目标")
        assertEquals("场景未确认", result.scene)
        assertEquals(0, result.confidence)
    }
}
