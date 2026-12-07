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
            require(map.dataStatus.isNotBlank() && map.dataStatus.length <= 64) {
                "${map.name} 的数据状态为空或过长"
            }
            validateLabels(map.name, "版本", map.variants)
            validateLabels(map.name, "区域", map.regions)
            validateLabels(map.name, "撤离参考", map.extractionReferences)
            require(map.points.all { it.id.isNotBlank() && it.name.isNotBlank() }) {
                "${map.name} 存在空白点位 ID 或名称"
            }
            require(map.points.map { it.id }.toSet().size == map.points.size) {
                "${map.name} 存在重复点位 ID"
            }
            val pointsById = map.points.associateBy { it.id }
            val pointIds = pointsById.keys
            val edgeKeys = mutableSetOf<String>()
            map.connections.forEach { edge ->
                require(edge.from.isNotBlank() && edge.to.isNotBlank()) {
                    "${map.name} 的路线端点不能为空"
                }
                require(edge.from in pointIds && edge.to in pointIds) {
                    "${map.name} 的路线引用了不存在的点位：${edge.from} → ${edge.to}"
                }
                require(edge.from != edge.to) { "${map.name} 存在起点和终点相同的无效路线边：${edge.from}" }
                if (edge.verification == Verification.VERIFIED) {
                    require(pointsById[edge.from]?.verification == Verification.VERIFIED &&
                        pointsById[edge.to]?.verification == Verification.VERIFIED) {
                        "${map.name} 的已核实路线连接了未核实点位：${edge.from} → ${edge.to}"
                    }
                }
                val key = if (edge.bidirectional) listOf(edge.from, edge.to).sorted().joinToString("|")
                    else "${edge.from}->${edge.to}"
                require(edgeKeys.add(key)) { "${map.name} 存在重复路线边：${edge.from} → ${edge.to}" }
                require(edge.accessCondition.length <= 256) {
                    "${map.name} 的路线门禁说明过长"
                }
            }
        }
    }

    private fun validateLabels(mapName: String, label: String, values: List<String>) {
        require(values.all { it.isNotBlank() && it.length <= 160 }) {
            "${mapName} 的${label}名称为空或过长"
        }
        require(values.toSet().size == values.size) {
            "${mapName} 存在重复${label}名称"
        }
    }
}
