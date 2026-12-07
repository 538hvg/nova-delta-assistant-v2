package com.nova.deltaassistant

import org.junit.Assert.assertTrue
import org.junit.Test

class OverlayTargetFormatterTest {
    @Test
    fun showsFixedProbabilityAndEvidenceForNewRows() {
        val result = OverlayTargetFormatter.format(
            "中子探测器|军营二楼桌面|2F|0|FIXED_PROBABILITY_SPOT|检查最里面的桌面|SINGLE_SOURCE",
            2,
            5
        )
        assertTrue(result.contains("2/5"))
        assertTrue(result.contains("固定位置 · 概率刷新"))
        assertTrue(result.contains("单来源线索"))
        assertTrue(result.contains("检查最里面的桌面"))
    }

    @Test
    fun keepsCompatibilityWithPreviouslySavedRows() {
        val result = OverlayTargetFormatter.format(
            "火箭燃料|组装室|1F|1|检查舱体旁地面",
            1,
            3
        )
        assertTrue(result.contains("需门禁/钥匙/任务条件"))
        assertTrue(result.contains("检查舱体旁地面"))
    }
}
