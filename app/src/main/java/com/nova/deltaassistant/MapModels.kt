package com.nova.deltaassistant

enum class PointType { SPAWN, HIGH_VALUE_LOOT, SPECIALTY_LOOT, KEYCARD, EXTRACTION, LANDMARK, DANGER }
enum class Verification { VERIFIED, PROVISIONAL, UNKNOWN }

data class MapPoint(
    val id: String,
    val name: String,
    val type: PointType,
    val x: Double,
    val y: Double,
    val verification: Verification,
    val note: String = "",
    /** 楼层标识；未校准时保持 UNKNOWN。 */
    val floor: String = "UNKNOWN"
) {
    init {
        require(x in 0.0..1.0 && y in 0.0..1.0) { "Map coordinates must be normalized to [0, 1]" }
    }
}

data class MapConnection(
    val from: String,
    val to: String,
    val cost: Double,
    val verification: Verification = Verification.UNKNOWN,
    /** false 表示只能 from → to 通行。 */
    val bidirectional: Boolean = true,
    /** 需要钥匙、门禁或任务条件时，默认路线不擅自穿越。 */
    val requiresAccess: Boolean = false,
    val accessCondition: String = ""
) {
    init { require(cost.isFinite() && cost > 0.0) { "Connection cost must be finite and positive" } }
}

data class DeltaMap(
    val id: String,
    val name: String,
    val imageAsset: String?,
    val points: List<MapPoint>,
    val connections: List<MapConnection>,
    val variants: List<String> = emptyList(),
    val dataStatus: String = "POINTS_PENDING",
    val regions: List<String> = emptyList(),
    val extractionReferences: List<String> = emptyList(),
    /** Exact image used to calibrate coordinates; absent means coordinates are not eligible. */
    val canonicalMapAssetFile: String? = null,
    val canonicalMapSha256: String? = null
)
