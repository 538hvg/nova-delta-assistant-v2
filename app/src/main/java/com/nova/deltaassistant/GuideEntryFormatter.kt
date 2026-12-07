package com.nova.deltaassistant

/** Keeps text-only search hints distinct from calibrated map coordinates. */
enum class GuideNavigationReadiness {
    COORDINATE_READY, FIXED_CHECK_HINT, AREA_ONLY, CONTAINER_SEARCH, NEEDS_REVIEW
}

object GuideEntryFormatter {
    fun readiness(entry: MapSpecialtyEntry): GuideNavigationReadiness {
        // Review-only leads must never look like actionable fixed check points.
        if (entry.evidence == GuideEvidence.NEEDS_VERIFICATION) {
            return GuideNavigationReadiness.NEEDS_REVIEW
        }
        if (entry.coordinateStatus == GuideCoordinateStatus.MAP_CALIBRATED &&
            entry.normalizedX != null && entry.normalizedY != null &&
            !entry.coordinateMapVersion.isNullOrBlank()
        ) return GuideNavigationReadiness.COORDINATE_READY
        return when (entry.positionType) {
            GuidePositionType.FIXED_SPOT, GuidePositionType.FIXED_PROBABILITY_SPOT ->
                GuideNavigationReadiness.FIXED_CHECK_HINT
            GuidePositionType.PROBABILITY_AREA, GuidePositionType.AREA_HINT ->
                GuideNavigationReadiness.AREA_ONLY
            GuidePositionType.CONTAINER_ROUTE -> GuideNavigationReadiness.CONTAINER_SEARCH
        }
    }

    fun selectionLabel(entry: MapSpecialtyEntry): String {
        val prefix = when (readiness(entry)) {
            GuideNavigationReadiness.COORDINATE_READY -> "已校准坐标"
            GuideNavigationReadiness.FIXED_CHECK_HINT -> "固定检查线索·无坐标"
            GuideNavigationReadiness.AREA_ONLY -> "区域线索·无坐标"
            GuideNavigationReadiness.CONTAINER_SEARCH -> "容器搜索·无坐标"
            GuideNavigationReadiness.NEEDS_REVIEW -> "待核对·无坐标"
        }
        val access = if (entry.requiresAccess) "（门禁/钥匙）" else ""
        return "[$prefix] " + entry.itemName + "｜" + entry.area + "｜" + entry.floor + access
    }
}
