package com.nova.deltaassistant

import android.content.Context
import org.json.JSONObject

class MapCatalogRepository(private val context: Context) {
    fun load(): List<DeltaMap> {
        val raw = context.assets.open("maps/catalog.json").bufferedReader().use { it.readText() }
        val root = JSONObject(raw)
        require(root.optInt("schema_version") == 1) { "Unsupported map catalog schema" }
        val maps = root.optJSONArray("maps") ?: return emptyList()
        return buildList {
            for (i in 0 until maps.length()) {
                val map = maps.getJSONObject(i)
                val pointsJson = map.optJSONArray("points")
                val points = buildList {
                    if (pointsJson != null) for (j in 0 until pointsJson.length()) {
                        val p = pointsJson.getJSONObject(j)
                        add(MapPoint(
                            id = p.getString("id"),
                            name = p.optString("name", p.getString("id")),
                            type = enumValue(p.optString("type"), PointType.LANDMARK),
                            x = p.getDouble("x"),
                            y = p.getDouble("y"),
                            verification = enumValue(p.optString("verification"), Verification.UNKNOWN),
                            note = p.optString("note")
                        ))
                    }
                }
                val edgesJson = map.optJSONArray("connections")
                val edges = buildList {
                    if (edgesJson != null) for (j in 0 until edgesJson.length()) {
                        val edge = edgesJson.getJSONObject(j)
                        add(MapConnection(
                            from = edge.getString("from"),
                            to = edge.getString("to"),
                            cost = edge.getDouble("cost"),
                            verification = enumValue(edge.optString("verification"), Verification.UNKNOWN)
                        ))
                    }
                }
                add(DeltaMap(
                    id = map.getString("id"),
                    name = map.getString("name"),
                    imageAsset = map.optString("image_asset").takeIf { it.isNotBlank() },
                    points = points,
                    connections = edges,
                    variants = readStrings(map.optJSONArray("variants")),
                    dataStatus = map.optString("status", "POINTS_PENDING"),
                    regions = readStrings(map.optJSONArray("regions")),
                    extractionReferences = readStrings(map.optJSONArray("extraction_references"))
                ))
            }
        }
    }

    private fun readStrings(array: org.json.JSONArray?): List<String> = buildList {
        if (array != null) for (i in 0 until array.length()) add(array.getString(i))
    }

    private inline fun <reified T : Enum<T>> enumValue(raw: String, fallback: T): T =
        runCatching { enumValueOf<T>(raw.uppercase()) }.getOrDefault(fallback)
}
