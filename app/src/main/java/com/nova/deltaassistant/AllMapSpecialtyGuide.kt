package com.nova.deltaassistant

enum class GuideEvidence {
    MULTI_SOURCE, SINGLE_SOURCE, CONTAINER_ROUTE, NEEDS_VERIFICATION
}

enum class GuidePositionType {
    FIXED_SPOT, CONTAINER_ROUTE, PROBABILITY_AREA, AREA_HINT
}

enum class GuideCoordinateStatus {
    TEXT_ONLY, MAP_CALIBRATED
}

data class MapSpecialtyEntry(
    val mapId: String,
    val mapName: String,
    val itemName: String,
    val area: String,
    val details: String,
    val evidence: GuideEvidence,
    val source: String,
    val positionType: GuidePositionType = GuidePositionType.FIXED_SPOT,
    val coordinateStatus: GuideCoordinateStatus = GuideCoordinateStatus.TEXT_ONLY,
    val requiresAccess: Boolean = false
)

/**
 * Cross-map specialty high-value loot reference.
 * Descriptions are human-readable navigation hints, not calibrated map coordinates.
 * Evidence labels intentionally distinguish multi-source reports from single-source leads.
 */
object AllMapSpecialtyGuide {
    val mapNames = listOf(
        "零号大坝", "长弓溪谷", "巴克什", "航天基地", "潮汐监狱", "AZ3 / 超临界"
    )

    val entries = listOf(
        MapSpecialtyEntry(
            "zero_dam", "零号大坝", "非洲之心", "行政楼东楼·经理室",
            "目前公开攻略集中指向经理室内 3 个露天检查位置：\n1. 进门右手边地面\n2. 里屋办公桌桌面\n3. 左侧大保险箱后方柜子隔间。\n建议按进门→办公桌→保险箱后侧顺序检查；经理室有门禁条件。",
            GuideEvidence.MULTI_SOURCE,
            "https://www.18183.com/gonglue/202608/caubfvc2.html ；https://www.gc.com.cn/game/sjzxdfeizhouzhixin.htm",
            requiresAccess = true
        ),
        MapSpecialtyEntry(
            "zero_dam", "零号大坝", "其他高价值露天物资", "游客中心 / 变电站 / 军营 / 水泥厂 / 行政楼",
            "社区攻略还整理了刀片服务器、燃料电池、军用终端、金条、军用炸药等固定检查位置。这些是高价值物资点，不应全部误标为地图专属大红。",
            GuideEvidence.SINGLE_SOURCE,
            "https://www.bulexiu.com/n/33262.html",
            positionType = GuidePositionType.AREA_HINT
        ),
        MapSpecialtyEntry(
            "layali_grove", "长弓溪谷", "非洲之心", "全图容器搜寻",
            "公开攻略称长弓溪谷没有非洲之心露天固定点位，主要通过容器获取。不要把网上未经核实的“21 个稳定出红点”直接当成固定特产点。",
            GuideEvidence.CONTAINER_ROUTE,
            "https://www.gc.com.cn/game/sjzxdfeizhouzhixin.htm",
            positionType = GuidePositionType.CONTAINER_ROUTE
        ),
        MapSpecialtyEntry(
            "layali_grove", "长弓溪谷", "其他红色收藏品", "古堡 / 密室 / 高价值容器",
            "目前先作为高价值容器与密室路线线索，不将普通容器坐标冒充某件大红的固定刷新点。后续需要逐项核对物品名称、房间和楼层。",
            GuideEvidence.NEEDS_VERIFICATION,
            "https://www.18183.com/gonglue/202606/oc6etirj.html",
            positionType = GuidePositionType.AREA_HINT
        ),
        MapSpecialtyEntry(
            "brakkesh", "巴克什", "测距仪", "蓝调山城东城民宅二楼",
            "二楼卧室沙发靠墙一侧；进入民宅后上二楼检查。属于巴克什地图专属大红的公开固定点位线索。",
            GuideEvidence.MULTI_SOURCE,
            "https://gl.ali213.net/html/2026-4/1768379.html ；https://www.goupapp.com/guide/46"
        ),
        MapSpecialtyEntry(
            "brakkesh", "巴克什", "测距仪", "大浴场一楼小包间",
            "进入大浴场后找弹药箱与单人沙发之间的夹缝地面；优先顺路检查。",
            GuideEvidence.MULTI_SOURCE,
            "https://gl.ali213.net/html/2026-4/1768379.html ；https://www.goupapp.com/guide/46"
        ),
        MapSpecialtyEntry(
            "brakkesh", "巴克什", "测距仪", "集市二楼 / 蓝汀旅馆二楼",
            "集市二楼武器箱对面墙角；蓝汀旅馆二楼楼梯旁小房间/屏风附近。不同攻略对房间描述略有差异，进图时按地标复核。",
            GuideEvidence.MULTI_SOURCE,
            "https://gl.ali213.net/html/2026-4/1768379.html ；https://www.goupapp.com/guide/46"
        ),
        MapSpecialtyEntry(
            "brakkesh", "巴克什", "测距仪", "皇家博物馆 / 巴别塔",
            "社区攻略还标出博物馆二楼武器箱附近，以及巴别塔内部拉闸房服务器旁、海洋区跑步机、塔顶沙发等点位。楼层和房间入口较复杂，按分区逐个核对。",
            GuideEvidence.SINGLE_SOURCE,
            "https://www.goupapp.com/guide/46"
        ),
        MapSpecialtyEntry(
            "brakkesh", "巴克什", "非洲之心", "大浴场 / 皇家博物馆 / 蓝汀旅馆 / 巴别塔",
            "公开攻略列出巴克什多个露天点位，包含大浴场、博物馆、蓝汀旅馆、巴别塔等区域；具体房间与柜面需对照原图核验。",
            GuideEvidence.SINGLE_SOURCE,
            "https://www.gc.com.cn/game/sjzxdfeizhouzhixin.htm"
        ),
        MapSpecialtyEntry(
            "space_city", "航天基地", "火箭燃料", "牢区·组装室",
            "优先检查组装室货架中间、半圆筒上方、大圆筒下方黄色地面及大圆筒内部；继续检查下楼处箱子上方和附近地面。",
            GuideEvidence.MULTI_SOURCE,
            "https://post.smzdm.com/p/avg836l4/ ；https://www.njeis.cn/news/5637.html"
        ),
        MapSpecialtyEntry(
            "space_city", "航天基地", "火箭燃料", "牢区·打印室",
            "检查小二层大圆筒内部、左侧箱子上方和地面、工具柜旁及另一侧下楼处大圆筒内部。",
            GuideEvidence.MULTI_SOURCE,
            "https://post.smzdm.com/p/avg836l4/ ；https://www.njeis.cn/news/5637.html"
        ),
        MapSpecialtyEntry(
            "space_city", "航天基地", "火箭燃料", "中控楼",
            "进门左右两侧地面/箱子旁；继续穿过会议室，检查会议室后两个箱子之间。",
            GuideEvidence.MULTI_SOURCE,
            "https://post.smzdm.com/p/avg836l4/ ；https://www.njeis.cn/news/5637.html"
        ),
        MapSpecialtyEntry(
            "space_city", "航天基地", "火箭燃料", "核心区·蓝室 / 黑室 / 浮力室 / 离心机室",
            "蓝室负一层拉闸点附近箱子旁与收纳盒旁；黑室机械工作平台上方和航空箱左侧；浮力室大坑第二个圆筒角落；离心机室二楼房间角落。",
            GuideEvidence.SINGLE_SOURCE,
            "https://post.smzdm.com/p/avg836l4/ ；https://www.dvg.cn/danjigl/117076.html"
        ),
        MapSpecialtyEntry(
            "space_city", "航天基地", "卫星天线", "宿舍区 / 离心机室 / 浮力室 / 水平试车场",
            "宿舍房间桌面、柜子与展架；离心机室一楼拉闸点周边桌面和长廊货架；浮力室二楼医务间及相连房间；水平试车场丢包撤离点附近办公室。",
            GuideEvidence.SINGLE_SOURCE,
            "https://m.ali213.net/news/gl2511/1716183.html ；https://www.dvg.cn/danjigl/117076.html"
        ),
        MapSpecialtyEntry(
            "tide_prison", "潮汐监狱", "海洋之泪", "生活区 / 电梯井 / 三级监狱卡房 / 医疗区 / 办公区",
            "攻略列出 10 个露天检查点：生活区澡堂柜子下、电梯井下小台子、三级监狱卡房内两处、格赫罗斯审判卡房、三监楼下医疗推车、医疗区供电闸旁桌子、办公区深处小桌、顶层办公间、典狱长办公室大保险右侧花盆。部分点位需要权限卡。",
            GuideEvidence.SINGLE_SOURCE,
            "https://www.18183.com/gonglue/202607/5sbgtvva.html",
            requiresAccess = true
        ),
        MapSpecialtyEntry(
            "tide_prison", "潮汐监狱", "雷明顿打字机", "办公室暗门 / 典狱长收藏室 / 行政区 / 中控区 / 牢房C区 / 洗衣房",
            "专属大红公开攻略整理 8 个固定刷新区域。重点检查典狱长办公室电脑解锁的暗门、收藏室、办公室负一层、行政区一楼、中控区供电房、牢房 C 区二楼和洗衣房淋浴池等。",
            GuideEvidence.MULTI_SOURCE,
            "https://www.taptap.cn/moment/790620711700925117 ；https://shouyou.3dmgame.com/gl/617195.html",
            requiresAccess = true
        ),
        MapSpecialtyEntry(
            "az3", "AZ3 / 超临界", "浓缩铀样本 / 反应堆冷却核心", "西区 / 核心中区 / 东区",
            "社区攻略整理了 15 个露天专属大红检查位，西区 6 个、中区 3 个、东区 6 个。优先路线线索包括应急火电站西侧仓库货架、老科学院二楼设备房等；其余点位需对照攻略地图图示逐一落图。",
            GuideEvidence.SINGLE_SOURCE,
            "https://www.gc.com.cn/game/sjzxdaz3hdzdahongsxd.htm ；https://www.18183.com/gonglue/202607/vgof7ka2.html"
        ),
        MapSpecialtyEntry(
            "az3", "AZ3 / 超临界", "等离子切割机", "乏燃料处理厂 / 应急火电站 / 仿星器研究所",
            "S12 攻略称该物品可从各类容器随机掉落，也有露天概率点；列出的 AZ3 位置包括乏燃料处理厂旁红房一层、应急火电站复活点右侧房间、仿星器研究所下方仓库二层。属于概率点，不是必刷承诺。",
            GuideEvidence.SINGLE_SOURCE,
            "https://www.yangtuoyou.com/article/9283.html",
            positionType = GuidePositionType.PROBABILITY_AREA
        )
    )

    fun entriesForMap(mapName: String): List<MapSpecialtyEntry> =
        entries.filter { it.mapName == mapName }
}
