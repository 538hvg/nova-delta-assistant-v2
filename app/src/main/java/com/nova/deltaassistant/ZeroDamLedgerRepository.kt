package com.nova.deltaassistant

import android.content.Context
import org.json.JSONObject

/** Read-only ledger loader; unlocated references never become routable MapPoints. */
data class LedgerRegion(val regionId: String, val name: String, val floor: String, val evidenceGrade: String)

data class LedgerRecord(
    val recordId: String,
    val category: String,
    val displayName: String,
    val region: String,
    val gameMode: String,
    val sourceModeLabel: String,
    val accessCondition: String,
    val spawnSemantics: String,
    val evidenceGrade: String,
    val x: Double?,
    val y: Double?,
    val floor: String,
    val sourceUrl: String,
    val sourceCheckedAt: String,
    val gameCheckedAt: String?,
    val canonicalMapSha256: String?,
    val notes: String
) {
    val hasCalibratedCoordinates: Boolean get() = x != null && y != null
}

data class ZeroDamLedger(
    val ledgerStatus: String,
    val gameVersion: String,
    val canonicalMapAssetFile: String?,
    val canonicalMapSha256: String?,
    val regions: List<LedgerRegion>,
    val extractionReferences: List<LedgerRecord>,
    val records: List<LedgerRecord>
) {
    val allRecords: List<LedgerRecord> get() = extractionReferences + records
}

class ZeroDamLedgerRepository(private val context: Context) {
    fun load(): ZeroDamLedger {
        val root = context.assets.open("maps/zero_dam_ledger.json")
            .bufferedReader().use { it.readText() }.let(::JSONObject)

        require(root.optInt("schema_version") == 1) { "不支持的零号大坝台账版本" }
        require(root.optString("map_id") == "zero_dam") { "台账地图 ID 不匹配" }

        val regions = readArray(root, "region_index") { item ->
            LedgerRegion(
                regionId = item.getString("region_id"),
                name = item.getString("name"),
                floor = item.optString("floor", "UNKNOWN"),
                evidenceGrade = item.optString("evidence_grade", "UNKNOWN")
            )
        }
        val extractionReferences = readArray(root, "extraction_references", ::parseRecord)
        val records = readArray(root, "records", ::parseRecord)
        val allRecords = extractionReferences + records

        require(regions.map { it.regionId }.toSet().size == regions.size) {
            "零号大坝台账存在重复区域 ID"
        }
        require(allRecords.all { it.recordId.isNotBlank() }) { "台账记录 ID 不能为空" }
        require(allRecords.map { it.recordId }.toSet().size == allRecords.size) {
            "零号大坝台账存在重复记录 ID"
        }
        allRecords.forEach { record ->
            require((record.x == null) == (record.y == null)) {
                "记录 ${record.recordId} 的坐标必须同时为空或同时存在"
            }
            if (record.x != null && record.y != null) {
                require(record.x.isFinite() && record.y.isFinite() &&
                    record.x in 0.0..1.0 && record.y in 0.0..1.0) {
                    "记录 ${record.recordId} 的坐标超出归一化范围"
                }
                require(record.canonicalMapSha256?.isNotBlank() == true) {
                    "记录 ${record.recordId} 有坐标但缺少底图 SHA-256"
                }
            }
        }

        return ZeroDamLedger(
            ledgerStatus = root.optString("ledger_status", "UNKNOWN"),
            gameVersion = root.optString("game_version", "UNKNOWN"),
            canonicalMapAssetFile = root.optJSONObject("canonical_map_asset")?.nullableString("file"),
            canonicalMapSha256 = root.optJSONObject("canonical_map_asset")?.nullableString("sha256"),
            regions = regions,
            extractionReferences = extractionReferences,
            records = records
        )
    }

    private fun parseRecord(item: JSONObject) = LedgerRecord(
        recordId = item.getString("record_id"),
        category = item.optString("category", "UNKNOWN"),
        displayName = item.optString("display_name", item.getString("record_id")),
        region = item.optString("region", "UNKNOWN"),
        gameMode = item.optString("game_mode", "UNKNOWN"),
        sourceModeLabel = item.optString("source_mode_label", "UNKNOWN"),
        accessCondition = item.optString("access_condition", "UNKNOWN"),
        spawnSemantics = item.optString("spawn_semantics", "UNKNOWN"),
        evidenceGrade = item.optString("evidence_grade", "UNKNOWN"),
        x = item.nullableDouble("x"),
        y = item.nullableDouble("y"),
        floor = item.optString("floor", "UNKNOWN"),
        sourceUrl = item.optString("source_url", ""),
        sourceCheckedAt = item.optString("source_checked_at", ""),
        gameCheckedAt = item.nullableString("game_checked_at"),
        canonicalMapSha256 = item.nullableString("canonical_map_sha256"),
        notes = item.optString("notes", "")
    )

    private fun <T> readArray(root: JSONObject, key: String, transform: (JSONObject) -> T): List<T> {
        val array = root.optJSONArray(key) ?: return emptyList()
        return buildList {
            for (index in 0 until array.length()) add(transform(array.getJSONObject(index)))
        }
    }

    private fun JSONObject.nullableDouble(key: String): Double? {
        if (!has(key) || isNull(key)) return null
        return optDouble(key).takeIf { it.isFinite() }
    }

    private fun JSONObject.nullableString(key: String): String? {
        if (!has(key) || isNull(key)) return null
        return optString(key).takeIf { it.isNotBlank() && it != "null" }
    }
}
