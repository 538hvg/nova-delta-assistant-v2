package com.nova.deltaassistant

/** OCR token with coordinates normalized to the analyzed full-screen frame. */
data class CompassTextToken(
    val text: String,
    val centerX: Double,
    val centerY: Double
)

data class CompassHudReading(
    val headingDegrees: Int,
    val confidence: Int,
    val sourceText: String
)

/**
 * Reads only explicit compass-degree text from the upper HUD band.
 * It deliberately does not infer a heading from arbitrary numbers or scene text.
 */
object CompassHudProbe {
    private val degreePattern = Regex("(?<!\\d)([0-3]?\\d?\\d)\\s*°")

    fun detect(tokens: List<CompassTextToken>): CompassHudReading? {
        val candidates = tokens.mapNotNull { token ->
            if (token.centerY !in 0.0..0.24 || token.centerX !in 0.12..0.88) return@mapNotNull null
            val match = degreePattern.find(token.text) ?: return@mapNotNull null
            val degrees = match.groupValues[1].toIntOrNull() ?: return@mapNotNull null
            if (degrees !in 0..359) return@mapNotNull null
            CompassHudReading(degrees, 82, token.text.take(16))
        }
        return candidates.maxByOrNull { it.confidence }
    }
}
