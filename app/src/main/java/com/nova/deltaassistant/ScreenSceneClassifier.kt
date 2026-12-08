package com.nova.deltaassistant

data class SceneEvidence(
    val scene: String,
    val confidence: Int,
    val matchedSignals: List<String>
)

/** Conservative scene classification from visible OCR text only. */
object ScreenSceneClassifier {
    fun detect(text: String): String = analyze(text).scene

    fun analyze(text: String): SceneEvidence {
        val evidence = text.lines()
            .filterNot {
                it.contains("NOVA", ignoreCase = true) ||
                    it.contains("导航助手") ||
                    it.contains("出生点：") ||
                    it.contains("出生区域：") ||
                    it.contains("具体出生编号：") ||
                    it.contains("路线：")
            }
            .joinToString(" ")
            .replace(Regex("[\\s，。:：|丨]+"), "")

        val deploymentSignals = listOf("选择出生点", "行动准备", "部署倒计时", "确认部署")
        val extractionSignals = listOf("撤离倒计时", "正在撤离", "撤离成功")
        val matchSignals = listOf("背包", "生命值", "战备", "弹药")

        fun matches(signals: List<String>) = signals.filter { evidence.contains(it) }

        val deployment = matches(deploymentSignals)
        val extraction = matches(extractionSignals)
        val inMatch = matches(matchSignals)

        return when {
            deployment.isNotEmpty() -> SceneEvidence("部署界面", (55 + deployment.size * 15).coerceAtMost(95), deployment)
            extraction.isNotEmpty() -> SceneEvidence("撤离阶段", (60 + extraction.size * 20).coerceAtMost(95), extraction)
            // Generic labels such as “背包” and “弹药” can also appear in menus.
            // Require the more specific health HUD plus another independent signal
            // before enabling live marker probing; false negatives are safer than
            // showing a fabricated player heading in a lobby.
            inMatch.contains("生命值") && inMatch.size >= 2 ->
                SceneEvidence("对局界面", (45 + inMatch.size * 15).coerceAtMost(90), inMatch)
            else -> SceneEvidence("场景未确认", 0, emptyList())
        }
    }
}


/** Rejects stale OCR scene evidence after recognition stops updating. */
object SceneEvidenceFreshness {
    const val MAX_AGE_MS = 6_000L

    fun isFresh(lastUpdatedAtMs: Long, nowMs: Long, maxAgeMs: Long = MAX_AGE_MS): Boolean =
        lastUpdatedAtMs > 0L && maxAgeMs >= 0L &&
            nowMs >= lastUpdatedAtMs && nowMs - lastUpdatedAtMs <= maxAgeMs
}
