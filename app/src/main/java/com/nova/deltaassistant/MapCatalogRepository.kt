package com.nova.deltaassistant

import android.content.Context
import android.net.Uri
import org.json.JSONObject
import java.io.File
import java.io.ByteArrayOutputStream
import java.io.InputStream

class MapCatalogRepository(private val context: Context) {
    companion object {
        // Bound untrusted document-provider imports on memory-constrained phones.
        private const val MAX_IMPORT_BYTES = 2 * 1024 * 1024
    }

    private val importedFile: File
        get() = File(File(context.filesDir, "maps").apply { mkdirs() }, "imported_catalog.json")

    fun load(): List<DeltaMap> {
        val base = parseCatalog(context.assets.open("maps/catalog.json").bufferedReader().use { it.readText() })
        if (!importedFile.isFile) return base
        // Never silently discard a user's imported route database. Surface corruption
        // to the caller so the UI can explain the problem instead of showing an empty catalog.
        val imported = parseCatalog(importedFile.readText()).also {
            MapDataValidator.validate(it, base)
        }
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
        val raw = context.contentResolver.openInputStream(uri)?.use { input ->
            readImportText(input)
        } ?: error("无法读取所选文件")
        val base = parseCatalog(context.assets.open("maps/catalog.json").bufferedReader().use { it.readText() })
        val imported = parseCatalog(raw)
        MapDataValidator.validate(imported, base)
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

    /**
     * Read imported content with a hard byte ceiling. Document providers may be
     * backed by cloud storage, so a reported file size is not a safe bound.
     */
    private fun readImportText(input: InputStream): String {
        val output = ByteArrayOutputStream()
        val buffer = ByteArray(8 * 1024)
        var total = 0
        while (true) {
            val count = input.read(buffer)
            if (count < 0) break
            total += count
            require(total <= MAX_IMPORT_BYTES) {
                "地图 JSON 超过 2 MB，请删除无关内容后重新导入"
            }
            output.write(buffer, 0, count)
        }
        return output.toString(Charsets.UTF_8.name())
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
                            type = enumValue(p.optString("type")),
                            x = p.getDouble("x"),
                            y = p.getDouble("y"),
                            verification = enumValue(p.optString("verification")),
                            note = p.optString("note"),
                            floor = p.optString("floor", "UNKNOWN"),
                            coordinateMapVersion = p.optString("coordinate_map_version").takeIf { it.isNotBlank() },
                            coordinateSource = p.optString("coordinate_source").takeIf { it.isNotBlank() },
                            coordinateConfidence = if (p.has("coordinate_confidence") && !p.isNull("coordinate_confidence")) p.getDouble("coordinate_confidence") else null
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
                            verification = enumValue(edge.optString("verification")),
                            bidirectional = edge.optBoolean("bidirectional", true),
                            requiresAccess = edge.optBoolean("requires_access", false),
                            accessCondition = edge.optString("access_condition"),
                            mapVersion = edge.optString("map_version").takeIf { it.isNotBlank() },
                            source = edge.optString("source").takeIf { it.isNotBlank() },
                            confidence = if (edge.has("confidence") && !edge.isNull("confidence")) edge.getDouble("confidence") else null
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

    private inline fun <reified T : Enum<T>> enumValue(raw: String): T {
        require(raw.isNotBlank()) { "枚举字段不能为空" }
        return enumValueOf<T>(raw.uppercase())
    }
}
