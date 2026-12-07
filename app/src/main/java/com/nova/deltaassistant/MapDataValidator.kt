package com.nova.deltaassistant

object MapDataValidator {
    fun validate(imported: List<DeltaMap>, base: List<DeltaMap>) {
        require(imported.isNotEmpty()) { "文件中没有地图数据" }
        val allowedMaps = base.associateBy { it.id }
        require(imported.all { it.id.isNotBlank() && it.name.isNotBlank() }) {
            "地图 ID 和名称不能为空"
        }
        require(imported.map { it.id }.toSet().size == imported.size) { "地图 ID 重复" }

        imported.forEach { map ->
            val canonical = allowedMaps[map.id]
            require(canonical != null) { "未知地图 ID：${map.id}" }
            require(map.name == canonical.name) {
                "地图 ${map.id} 的名称与内置地图目录不一致"
            }
            require(map.points.all { it.id.isNotBlank() && it.name.isNotBlank() }) {
                "${map.name} 存在空白点位 ID 或名称"
            }
            require(map.points.map { it.id }.toSet().size == map.points.size) {
                "${map.name} 存在重复点位 ID"
            }
            map.points.filter { it.verification == Verification.VERIFIED }.forEach { point ->
                require(!point.coordinateMapVersion.isNullOrBlank() &&
                    point.coordinateSource?.startsWith("https://") == true && point.coordinateConfidence != null) {
                    "${map.name} 的已核实点位 ${point.name} 缺少底图版本、坐标来源或置信度"
                }
            }
            val pointsById = map.points.associateBy { it.id }
            val edgeKeys = mutableSetOf<Triple<String, String, Boolean>>()
            map.connections.forEach { edge ->
                require(edge.from.isNotBlank() && edge.to.isNotBlank()) {
                    "${map.name} 的路线端点不能为空"
                }
                require(edge.from != edge.to) {
                    "${map.name} 存在无效自环路线：${edge.from}"
                }
                require(edge.from in pointsById && edge.to in pointsById) {
                    "${map.name} 的路线引用了不存在的点位：${edge.from} → ${edge.to}"
                }
                val edgeKey = if (edge.bidirectional) {
                    val endpoints = listOf(edge.from, edge.to).sorted()
                    Triple(endpoints[0], endpoints[1], true)
                } else {
                    Triple(edge.from, edge.to, false)
                }
                require(edgeKeys.add(edgeKey)) {
                    "${map.name} 存在重复路线：${edge.from} → ${edge.to}"
                }
                if (edge.verification == Verification.VERIFIED) {
                    require(!edge.mapVersion.isNullOrBlank() && edge.source?.startsWith("https://") == true &&
                        edge.confidence != null) {
                        "${map.name} 的已核实路线 ${edge.from} → ${edge.to} 缺少底图版本、路线来源或置信度"
                    }
                    require(pointsById.getValue(edge.from).verification == Verification.VERIFIED &&
                        pointsById.getValue(edge.to).verification == Verification.VERIFIED) {
                        "${map.name} 的已核实路线连接了未核实点位：${edge.from} → ${edge.to}"
                    }
                }
                if (edge.requiresAccess) {
                    require(edge.accessCondition.isNotBlank()) {
                        "${map.name} 的受限路线缺少通行条件：${edge.from} → ${edge.to}"
                    }
                }
            }
            val verifiedMapVersions = buildSet {
                map.points.filter { it.verification == Verification.VERIFIED }
                    .mapNotNullTo(this) { it.coordinateMapVersion }
                map.connections.filter { it.verification == Verification.VERIFIED }
                    .mapNotNullTo(this) { it.mapVersion }
            }
            require(verifiedMapVersions.size <= 1) {
                "${map.name} 的已核实点位和路线混用了不同底图版本：${verifiedMapVersions.joinToString()}"
            }
        }
    }
}