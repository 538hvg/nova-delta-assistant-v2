package com.nova.deltaassistant

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class MapNameMatcherTest {
    @Test
    fun recognizesMapNameFromVisibleText() {
        assertEquals("零号大坝", MapNameMatcher.detect("烽火地带\n零号大坝\n行动开始"))
        assertEquals("AZ3", MapNameMatcher.detect("AZ3 核电站"))
    }

    @Test
    fun doesNotTreatOverlaySelectedMapAsScreenEvidence() {
        assertNull(MapNameMatcher.detect("NOVA 导航助手\n地图：零号大坝\n出生点：等待识别"))
    }

    @Test
    fun returnsNullWhenNoMapNameIsVisible() {
        assertNull(MapNameMatcher.detect("弹药不足\n撤离倒计时"))
    }
}
