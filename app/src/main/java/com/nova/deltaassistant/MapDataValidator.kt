package com.nova.deltaassistant

object MapDataValidator {
    fun validate(imported: List<DeltaMap>, base: List<DeltaMap>) {
        require(imported.isNotEmpty()) { "文件中没有地图数据" }
        val allowedMapIds = base.map { it.id }.toSet()
        require(imported.all { it.id.isNotBlank() && it.name.isNotBlank() }) {
            "地图 ID 和名称不能为空"
        }
        require(imported.map { it.id }.toSet().size == imported.size) { "地图 ID 重复" }

        imported.forEach { map ->
            require(map.id in allowedMapIds) { "未知地图 ID：${map.id}" }
            require(map.points.all { it.id.isNotBlank() && it.name.isNotBlank() }) {
                "${map.name} 存在空白点位 ID 或名称"
            }
            if (map.points.isNotEmpty()) {
                require(map.canonicalMapAssetFile?.startsWith("maps/") == true) {
                    "${map.name} 含坐标点位但未绑定规范底图文件"
                }
                require(map.canonicalMapSha256?.matches(Regex("^[0-9a-fA-F]{64}$")) == true) {
                    "${map.name} 含坐标点位但规范底图 SHA-256 无效"
                }
            }
            require(map.points.map { it.id }.toSet().size == map.points.size) {
                "${map.name} 存在重复点位 ID"
            }
            val pointIds = map.points.map { it.id }.toSet()
            map.connections.forEach { edge ->
                require(edge.from.isNotBlank() && edge.to.isNotBlank()) {
                    "${map.name} 的路线端点不能为空"
                }
                require(edge.from in pointIds && edge.to in pointIds) {
                    "${map.name} 的路线引用了不存在的点位：${edge.from} → ${edge.to}"
                }
            }
        }
    }
}
