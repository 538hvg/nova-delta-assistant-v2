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
                        val type = enumValue<PointType>(p.optString("type"), PointType.LANDMARK)
                        val verification = enumValue<Verification>(p.optString("verification"), Verification.UNKNOWN)
                        add(MapPoint(
                            id = p.getString("id"),
                            name = p.optString("name", p.getString("id")),
                            type = type,
                            x = p.getDouble("x"),
                            y = p.getDouble("y"),
                            verification = verification,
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
                val variantsJson = map.optJSONArray("variants")
                val variants = buildList {
                    if (variantsJson != null) for (j in 0 until variantsJson.length()) add(variantsJson.getString(j))
                }
                add(DeltaMap(
                    id = map.getString("id"),
                    name = map.getString("name"),
                    imageAsset = map.optString("image_asset").takeIf { it.isNotBlank() },
                    points = points,
                    connections = edges,
                    variants = variants,
                    dataStatus = map.optString("status", "POINTS_PENDING")
                ))
            }
        }
    }

    private inline fun <reified T : Enum<T>> enumValue(raw: String, fallback: T): T =
        runCatching { enumValueOf<T>(raw.uppercase()) }.getOrDefault(fallback)
}
