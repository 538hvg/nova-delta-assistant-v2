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
            require(map.points.map { it.id }.toSet().size == map.points.size) {
                "${map.name} 存在重复点位 ID"
            }
            val pointsById = map.points.associateBy { it.id }
            val pointIds = pointsById.keys
            val coveredDirections = mutableSetOf<Pair<String, String>>()
            map.connections.forEach { edge ->
                require(edge.from.isNotBlank() && edge.to.isNotBlank()) {
                    "${map.name} 的路线端点不能为空"
                }
                require(edge.from in pointIds && edge.to in pointIds) {
                    "${map.name} 的路线引用了不存在的点位：${edge.from} → ${edge.to}"
                }
                require(edge.from != edge.to) {
                    "${map.name} 存在自环路线：${edge.from}"
                }
                if (edge.verification == Verification.VERIFIED) {
                    require(
                        pointsById[edge.from]?.verification == Verification.VERIFIED &&
                            pointsById[edge.to]?.verification == Verification.VERIFIED
                    ) {
                        "${map.name} 的已验证路线连接了未验证点位：${edge.from} → ${edge.to}"
                    }
                }
                val directions = if (edge.bidirectional) {
                    listOf(edge.from to edge.to, edge.to to edge.from)
                } else {
                    listOf(edge.from to edge.to)
                }
                require(directions.none { it in coveredDirections }) {
                    "${map.name} 存在重复或冲突路线：${edge.from} → ${edge.to}"
                }
                coveredDirections.addAll(directions)
            }
        }
    }
}
