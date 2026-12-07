package com.nova.deltaassistant

/** Conservative scene classification from visible OCR text only. */
object ScreenSceneClassifier {
    fun detect(text: String): String {
        val evidence = text.lines()
            .filterNot {
                it.contains("NOVA", ignoreCase = true) ||
                    it.contains("导航助手") ||
                    it.contains("出生点：") ||
                    it.contains("路线：")
            }
            .joinToString(" ")

        return when {
            evidence.contains("选择出生点") ||
                evidence.contains("行动准备") ||
                evidence.contains("部署倒计时") -> "部署界面"
            evidence.contains("撤离倒计时") ||
                evidence.contains("正在撤离") -> "撤离阶段"
            evidence.contains("背包") ||
                evidence.contains("生命值") ||
                evidence.contains("战备") -> "对局界面"
            else -> "场景未确认"
        }
    }
}
