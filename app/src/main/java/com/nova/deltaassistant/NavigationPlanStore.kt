package com.nova.deltaassistant

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

data class PlannedNavigationStop(
    val id: String,
    val name: String,
    val x: Double,
    val y: Double,
    val floor: String = "UNKNOWN",
    val type: String = "LANDMARK"
)

data class NavigationPlan(
    val mapName: String,
    val stops: List<PlannedNavigationStop>,
    val currentIndex: Int
) {
    val currentStop: PlannedNavigationStop?
        get() = stops.getOrNull(currentIndex)
}

/** Persists the verified route order selected in the map planner. */
object NavigationPlanStore {
    private const val PREFS = "nova_navigation"
    private const val KEY_PLAN = "verified_plan"

    fun save(context: Context, mapName: String, stops: List<MapPoint>) {
        require(mapName.isNotBlank())
        require(stops.isNotEmpty())
        require(stops.all { it.verification == Verification.VERIFIED })
        val array = JSONArray()
        stops.forEach { point ->
            array.put(JSONObject().apply {
                put("id", point.id)
                put("name", point.name)
                put("x", point.x)
                put("y", point.y)
                put("floor", point.floor)
                put("type", point.type.name)
            })
        }
        val json = JSONObject().apply {
            put("map", mapName)
            put("stops", array)
            put("index", 0)
        }
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .edit().putString(KEY_PLAN, json.toString()).apply()
    }

    fun load(context: Context): NavigationPlan? {
        val raw = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY_PLAN, null)
            ?: return null
        return runCatching {
            val json = JSONObject(raw)
            val array = json.getJSONArray("stops")
            val stops = buildList {
                for (i in 0 until array.length()) {
                    val item = array.getJSONObject(i)
                    val x = item.getDouble("x")
                    val y = item.getDouble("y")
                    require(x.isFinite() && y.isFinite() && x in 0.0..1.0 && y in 0.0..1.0)
                    add(PlannedNavigationStop(
                        item.getString("id"),
                        item.getString("name"),
                        x,
                        y,
                        item.optString("floor", "UNKNOWN"),
                        item.optString("type", "LANDMARK")
                    ))
                }
            }
            require(stops.isNotEmpty())
            NavigationPlan(
                json.getString("map"),
                stops,
                json.optInt("index", 0).coerceIn(0, stops.size)
            )
        }.getOrNull()
    }

    fun advance(context: Context) = updateIndex(context) { index, size -> (index + 1).coerceAtMost(size) }
    fun previous(context: Context) = updateIndex(context) { index, _ -> (index - 1).coerceAtLeast(0) }

    fun clear(context: Context) {
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().remove(KEY_PLAN).apply()
    }

    private fun updateIndex(context: Context, transform: (Int, Int) -> Int) {
        val plan = load(context) ?: return
        val next = transform(plan.currentIndex, plan.stops.size)
        val raw = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY_PLAN, null)
            ?: return
        runCatching {
            val json = JSONObject(raw)
            json.put("index", next)
            context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
                .edit().putString(KEY_PLAN, json.toString()).apply()
        }
    }
}
