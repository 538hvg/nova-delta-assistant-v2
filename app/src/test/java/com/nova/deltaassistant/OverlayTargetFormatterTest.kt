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
    fun marksGuideRowsAsTextOnlyUntilMapCoordinatesAreCalibrated() {
        val result = OverlayTargetFormatter.format(
            "卫星天线|航天基地宿舍区|2F|0|FIXED_PROBABILITY_SPOT|检查二楼指定桌面|MULTI_SOURCE|TEXT_ONLY",
            1,
            2
        )
        assertTrue(result.contains("坐标：未校准（仅文字指引）"))
    }

    @Test
    fun marksCalibratedRowsOnlyWhenExplicitlyDeclared() {
        val result = OverlayTargetFormatter.format(
            "测试点|区域|1F|0|FIXED_SPOT|检查点位|MULTI_SOURCE|MAP_CALIBRATED",
            1,
            1
        )
        assertTrue(result.contains("坐标：已校准"))
    }

    @Test
    fun keepsCompatibilityWithPreviouslySavedRows() {
        val result = OverlayTargetFormatter.format(
            "火箭燃料|组装室|1F|1|检查舱体旁地面",
            1,
            3
        )
        assertTrue(result.contains("有特殊进入/事件条件"))
        assertTrue(result.contains("检查舱体旁地面"))
    }
}
