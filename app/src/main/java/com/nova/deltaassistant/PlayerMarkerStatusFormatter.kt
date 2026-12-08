package com.nova.deltaassistant

/**
 * Describes conservative minimap marker evidence without presenting a heuristic
 * shape angle as a calibrated player heading.
 */
object PlayerMarkerStatusFormatter {
    fun format(
        candidate: PlayerMarkerCandidate?,
        minimapReady: Boolean,
        gameplayReady: Boolean = true
    ): String = when {
        !gameplayReady -> "尚未确认处于对局，暂停玩家标记识别，避免大厅 HUD 误报"
        !minimapReady -> "小地图区域尚未连续确认，暂不分析方向，避免误报"
        candidate == null -> "已确认候选区域，但中心未发现可信亮色标记"
        else -> "连续帧发现亮色形状候选，评分 ${candidate.confidence}/100；未确认真实玩家箭头，导航方向未锁定"
    }
}
