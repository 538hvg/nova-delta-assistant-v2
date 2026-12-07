package com.nova.deltaassistant

import android.content.Context
import android.net.Uri
import org.json.JSONObject
import java.io.File

class MapCatalogRepository(private val context: Context) {
    private val importedFile: File
        get() = File(File(context.filesDir, "maps").apply { mkdirs() }, "imported_catalog.json")

    fun load(): List<DeltaMap> {
        val base = parseCatalog(context.assets.open("maps/catalog.json").bufferedReader().use { it.readText() })
        if (!importedFile.isFile) return base
        val imported = runCatching {
            parseCatalog(importedFile.readText()).also { validateImported(it, base) }
        }.getOrElse { return base }
        val importedById = imported.associateBy { it.id }
        return base.map { original ->
            val added = importedById[original.id] ?: return@map original
            added.copy(
                variants = added.variants.ifEmpty { original.variants },
                regions = added.regions.ifEmpty { original.regions },
                extractionReferences = added.extractionReferences.ifEmpty { original.extractionReferences },
                dataStatus = added.dataStatus.takeIf { it != "POINTS_PENDING" } ?: original.dataStatus
            )
        }
    }

    fun importFrom(uri: Uri): Int {
        val raw = context.contentResolver.openInputStream(uri)?.bufferedReader()?.use { it.readText() }
            ?: error("无法读取所选文件")
        val base = parseCatalog(context.assets.open("maps/catalog.json").bufferedReader().use { it.readText() })
        val imported = parseCatalog(raw)
        validateImported(imported, base)
        require(imported.isNotEmpty()) { "文件中没有地图数据" }
        val merged = JSONObject(raw).toString(2)
        importedFile.parentFile?.mkdirs()
        val temp = File(importedFile.parentFile, "imported_catalog.tmp")
        val backup = File(importedFile.parentFile, "imported_catalog.bak")
        java.io.FileOutputStream(temp).use { output ->
            output.write(merged.toByteArray(Charsets.UTF_8))
            output.fd.sync()
        }
        if (backup.exists()) backup.delete()
        val hadPrevious = importedFile.exists()
        if (hadPrevious) check(importedFile.renameTo(backup)) { "无法备份旧地图数据" }
        if (!temp.renameTo(importedFile)) {
            if (hadPrevious) backup.renameTo(importedFile)
            error("保存地图数据失败，已尝试恢复旧数据")
        }
        backup.delete()
        return imported.sumOf { it.points.size }
    }

    private fun validateImported(imported: List<DeltaMap>, base: List<DeltaMap>) {
        val allowedMapIds = base.map { it.id }.toSet()
        require(imported.map { it.id }.toSet().size == imported.size) { "地图 ID 重复" }
        imported.forEach { map ->
            require(map.id in allowedMapIds) { "未知地图 ID：${map.id}" }
            require(map.points.map { it.id }.toSet().size == map.points.size) { "${map.name} 存在重复点位 ID" }
            val pointIds = map.points.map { it.id }.toSet()
            map.connections.forEach { edge ->
                require(edge.from in pointIds && edge.to in pointIds) {
                    "${map.name} 的路线引用了不存在的点位：${edge.from} → ${edge.to}"
                }
            }
        }
    }

    private fun parseCatalog(raw: String): List<DeltaMap> {
        val root = JSONObject(raw)
        require(root.optInt("schema_version") == 1) { "不支持的地图数据版本" }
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

    private inline fun <reified T : Enum<T>> enumValue(raw: String, fallback: T): T {
        if (raw.isBlank()) return fallback
        return enumValueOf<T>(raw.uppercase())
    }
}
