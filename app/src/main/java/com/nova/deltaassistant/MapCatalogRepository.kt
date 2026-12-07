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
            importedFile.inputStream().use { input ->
                parseCatalog(BoundedJsonReader.read(input)).also { MapDataValidator.validate(it, base) }
            }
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
        val raw = context.contentResolver.openInputStream(uri)?.use { input ->
            BoundedJsonReader.read(input)
        } ?: error("无法读取所选文件")
        val base = parseCatalog(context.assets.open("maps/catalog.json").bufferedReader().use { it.readText() })
        val imported = parseCatalog(raw)
        MapDataValidator.validate(imported, base)
        require(imported.isNotEmpty()) { "文件中没有地图数据" }
        val merged = JSONObject(raw).toString(2)

        val parent = checkNotNull(importedFile.parentFile) { "地图数据目录无效" }
        if (!parent.isDirectory && !parent.mkdirs() && !parent.isDirectory) {
            error("无法创建地图数据目录")
        }
        val temp = File(parent, "imported_catalog.tmp")
        val backup = File(parent, "imported_catalog.bak")

        try {
            if (temp.exists()) check(temp.delete()) { "无法清理上次导入留下的临时文件" }
            java.io.FileOutputStream(temp).use { output ->
                output.write(merged.toByteArray(Charsets.UTF_8))
                output.fd.sync()
            }

            // Do not discard the previous backup unless it can actually be removed.
            if (backup.exists()) check(backup.delete()) { "无法清理旧地图数据备份" }

            val hadPrevious = importedFile.exists()
            var previousMoved = false
            try {
                if (hadPrevious) {
                    check(importedFile.renameTo(backup)) { "无法备份旧地图数据" }
                    previousMoved = true
                }
                check(temp.renameTo(importedFile)) { "无法将新地图数据写入正式文件" }
            } catch (failure: Throwable) {
                if (previousMoved) {
                    val restored = !importedFile.exists() && backup.renameTo(importedFile)
                    if (!restored) {
                        throw IllegalStateException(
                            "保存失败，自动恢复也失败；旧数据备份仍保留在 ${backup.name}",
                            failure
                        )
                    }
                    throw IllegalStateException("保存地图数据失败，旧数据已恢复", failure)
                }
                throw IllegalStateException("保存地图数据失败，原数据未被替换", failure)
            }

            // A failed backup cleanup must not turn a successful import into a reported failure.
            if (previousMoved) backup.delete()
            return imported.sumOf { it.points.size }
        } finally {
            // Covers write failures and failed renames without touching the installed catalog.
            if (temp.exists()) temp.delete()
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
                            type = enumValue(p.optString("type")),
                            x = p.getDouble("x"),
                            y = p.getDouble("y"),
                            verification = enumValue(p.optString("verification")),
                            note = p.optString("note"),
                            floor = p.optString("floor", "UNKNOWN")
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
                            accessCondition = edge.optString("access_condition")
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
