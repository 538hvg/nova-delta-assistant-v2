package com.nova.deltaassistant

import org.junit.Assert.assertTrue
import org.junit.Assert.assertEquals
import org.junit.Test

class OverlayRouteFormatterTest {
    @Test fun showsCurrentAndNextVerifiedWaypoint() {
        val result = OverlayRouteFormatter.format(
            "零号大坝",
            listOf("军营出生点", "水泥厂", "行政楼东楼", "撤离点"),
            1
        )
        assertTrue(result.contains("路线点 2/4"))
        assertTrue(result.contains("当前位置：水泥厂"))
        assertTrue(result.contains("下一站：行政楼东楼"))
    }

    @Test fun reportsCompletedRouteWithoutIndexOverflow() {
        val result = OverlayRouteFormatter.format("航天基地", listOf("出生点", "卫星楼"), 99)
        assertTrue(result.contains("已到达路线终点（2/2）"))
    }

    @Test fun showsOrderedObjectivesAlongsideVerifiedPath() {
        val result = OverlayRouteFormatter.format(
            "零号大坝",
            listOf("军营出生点", "水泥厂", "行政楼东楼", "撤离点"),
            1,
            listOf("航空箱", "机密服务器", "撤离点")
        )
        assertTrue(result.contains("目标顺序：航空箱 → 机密服务器 → 撤离点"))
    }

    @Test fun limitsObjectiveSummaryToEightEntries() {
        val targets = (1..10).map { "目标$it" }
        val result = OverlayRouteFormatter.format("零号大坝", listOf("出生点"), 0, targets)
        assertTrue(result.contains("目标8"))
        assertTrue(!result.contains("目标9"))
    }

    @Test fun emptyPathDoesNotInventNavigation() {
        assertEquals("未设置已核实路线", OverlayRouteFormatter.format("零号大坝", emptyList(), 0))
    }
}
