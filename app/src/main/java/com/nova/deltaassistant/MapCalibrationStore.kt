package com.nova.deltaassistant

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

/**
 * Persists only explicitly supplied, verified minimap-to-canonical-map anchors.
 * A calibration is scoped to both map and variant; it is never reused across
 * variants or silently inferred from a player-marker candidate.
 */
class MapCalibrationStore(context: Context) {
    companion object {
        private const val PREFS = "nova_map_calibrations_v1"
        private const val SCHEMA_VERSION = 1
        private const val MIN_ANCHORS = 4
        private const val MAX_ANCHORS = 64
        private const val MAX_RMS_ERROR = 0.01
    }

    private val preferences = context.applicationContext
        .getSharedPreferences(PREFS, Context.MODE_PRIVATE)

    data class LoadedCalibration(
        val mapId: String,
        val variant: String,
        val anchors: List<CalibrationAnchor>,
        val transform: MapCoordinateTransform
    )

    @Synchronized
    fun save(
        mapId: String,
        variant: String,
        anchors: List<CalibrationAnchor>
    ): LoadedCalibration? {
        val key = storageKey(mapId, variant) ?: return null
        if (anchors.size !in MIN_ANCHORS..MAX_ANCHORS) return null
        val stableAnchors = anchors.toList()
        val transform = MapCoordinateCalibrator.fit(stableAnchors, MAX_RMS_ERROR) ?: return null

        val anchorArray = JSONArray()
        stableAnchors.forEach { anchor ->
            anchorArray.put(JSONObject()
                .put("source_x", anchor.sourceX)
                .put("source_y", anchor.sourceY)
                .put("map_x", anchor.mapX)
                .put("map_y", anchor.mapY))
        }
        val payload = JSONObject()
            .put("schema_version", SCHEMA_VERSION)
            .put("map_id", mapId)
            .put("variant", variant)
            .put("anchors", anchorArray)

        val saved = preferences.edit().putString(key, payload.toString()).commit()
        if (!saved) return null
        return LoadedCalibration(mapId, variant, stableAnchors, transform)
    }

    @Synchronized
    fun load(mapId: String, variant: String): LoadedCalibration? {
        val key = storageKey(mapId, variant) ?: return null
        val encoded = preferences.getString(key, null) ?: return null
        return runCatching {
            val payload = JSONObject(encoded)
            require(payload.optInt("schema_version", -1) == SCHEMA_VERSION)
            require(payload.optString("map_id") == mapId)
            require(payload.optString("variant") == variant)
            val array = payload.getJSONArray("anchors")
            require(array.length() in MIN_ANCHORS..MAX_ANCHORS)
            val anchors = (0 until array.length()).map { index ->
                val item = array.getJSONObject(index)
                CalibrationAnchor(
                    sourceX = item.getDouble("source_x"),
                    sourceY = item.getDouble("source_y"),
                    mapX = item.getDouble("map_x"),
                    mapY = item.getDouble("map_y")
                )
            }
            val transform = MapCoordinateCalibrator.fit(anchors, MAX_RMS_ERROR)
                ?: throw IllegalArgumentException("Calibration anchors failed validation")
            LoadedCalibration(mapId, variant, anchors, transform)
        }.getOrElse {
            // Corrupt, stale-schema, or mismatched data must never become a live pose.
            preferences.edit().remove(key).commit()
            null
        }
    }

    @Synchronized
    fun clear(mapId: String, variant: String): Boolean {
        val key = storageKey(mapId, variant) ?: return false
        return preferences.edit().remove(key).commit()
    }

    private fun storageKey(mapId: String, variant: String): String? {
        if (!mapId.matches(Regex("[a-z0-9_]{2,40}"))) return null
        if (!variant.matches(Regex("[a-zA-Z0-9._-]{1,32}"))) return null
        return "$mapId::$variant"
    }
}
