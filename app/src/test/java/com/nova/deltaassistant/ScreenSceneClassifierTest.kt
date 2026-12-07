package com.nova.deltaassistant

import org.junit.Assert.assertEquals
import org.junit.Test

class ScreenSceneClassifierTest {
    @Test
    fun identifiesDeploymentScreen() {
        assertEquals("部署界面", ScreenSceneClassifier.detect("烽火地带\n选择出生点\n确认部署"))
    }

    @Test
    fun identifiesInMatchScreen() {
        assertEquals("对局界面", ScreenSceneClassifier.detect("背包\n生命值\n弹药"))
    }

    @Test
    fun identifiesExtractionPhase() {
        assertEquals("撤离阶段", ScreenSceneClassifier.detect("撤离倒计时 00:10"))
    }

    @Test
    fun doesNotInferSceneFromAssistantOverlay() {
        assertEquals("场景未确认", ScreenSceneClassifier.detect("NOVA 导航助手\n出生点：尚未定位\n路线：等待目标"))
    }
}
