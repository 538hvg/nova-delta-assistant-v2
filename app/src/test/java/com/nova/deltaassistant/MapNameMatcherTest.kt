package com.nova.deltaassistant

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class MapNameMatcherTest {
    @Test
    fun recognizesMapNameFromVisibleText() {
        assertEquals("零号大坝", MapNameMatcher.detect("烽火地带\n零号大坝\n行动开始"))
        assertEquals("AZ3 / 超临界", MapNameMatcher.detect("AZ3 核电站"))
        assertEquals("AZ3 / 超临界", MapNameMatcher.detect("超临界区域"))
        assertEquals("航天基地", MapNameMatcher.detect("当前地图：航天基地"))
        assertEquals("长弓溪谷", MapNameMatcher.detect("长弓溪谷"))
        assertEquals("巴克什", MapNameMatcher.detect("巴克什"))
        assertEquals("潮汐监狱", MapNameMatcher.detect("潮汐监狱"))
    }

    @Test
    fun doesNotTreatOverlaySelectedMapAsScreenEvidence() {
        assertNull(MapNameMatcher.detect("NOVA 导航助手\nNOVA地图：零号大坝\n出生点：等待识别"))
    }

    @Test
    fun returnsNullWhenNoMapNameIsVisible() {
        assertNull(MapNameMatcher.detect("弹药不足\n撤离倒计时"))
    }

    @Test
    fun rejectsConflictingMapNamesInFullScreenOcr() {
        assertNull(MapNameMatcher.detect("零号大坝\\n航天基地"))
    }
}
