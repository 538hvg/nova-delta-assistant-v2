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
    val requiresAccess: Boolean = false,
    val floor: String = "未注明"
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
        MapSpecialtyEntry("brakkesh", "巴克什", "测距仪", "大浴场一楼小包间",
            "进大浴场后找掀帘地毯包间，检查弹药箱与沙发之间的地面。", GuideEvidence.MULTI_SOURCE,
            "https://www.66game.cn/article/31839.html ；https://gl.ali213.net/html/2026-4/1768379.html", floor = "1F"),
        MapSpecialtyEntry("brakkesh", "巴克什", "测距仪", "蓝调山城·东城民宅二楼",
            "从可进入的窗户进入民宅，上楼到二层，检查双沙发附近。", GuideEvidence.MULTI_SOURCE,
            "https://www.66game.cn/article/31839.html ；https://gl.ali213.net/html/2026-4/1768379.html", floor = "2F"),
        MapSpecialtyEntry("brakkesh", "巴克什", "测距仪", "巴克什集市鸟窝二楼",
            "从集市沿右侧小路到二楼区域，检查鸟窝房间角落及武器箱对面。", GuideEvidence.MULTI_SOURCE,
            "https://www.66game.cn/article/31839.html ；https://gl.ali213.net/html/2026-4/1768379.html", floor = "2F"),
        MapSpecialtyEntry("brakkesh", "巴克什", "测距仪", "蓝汀旅馆二楼楼梯旁",
            "由南门进入旅馆，走靠近南门的楼梯上二楼，检查小房间屏风附近。", GuideEvidence.MULTI_SOURCE,
            "https://www.66game.cn/article/31839.html ；https://www.taptap.cn/moment/800124426648552828", floor = "2F"),
        MapSpecialtyEntry("brakkesh", "巴克什", "测距仪", "皇家博物馆二号展厅",
            "上二楼，寻找墙面标有数字 2 的二号展厅，检查武器箱旁。", GuideEvidence.MULTI_SOURCE,
            "https://www.66game.cn/article/31839.html ；https://gl.ali213.net/html/2026-4/1768379.html", floor = "2F"),
        MapSpecialtyEntry("brakkesh", "巴克什", "测距仪", "任务奖励房·大保险旁",
            "进入攻略所指任务奖励房，检查大保险箱旁边地面；房间名称需按当前版本地图核对。", GuideEvidence.SINGLE_SOURCE,
            "https://www.66game.cn/article/31839.html", requiresAccess = true),
        MapSpecialtyEntry("brakkesh", "巴克什", "测距仪", "巴别塔·内审讯室",
            "进入巴别塔内部审讯室，检查沙发座位附近。", GuideEvidence.SINGLE_SOURCE,
            "https://www.66game.cn/article/31839.html", requiresAccess = true),
        MapSpecialtyEntry("brakkesh", "巴克什", "测距仪", "巴别塔·撤离闸旁",
            "到巴别塔内部撤离闸区域，检查闸门附近可交互区域。", GuideEvidence.SINGLE_SOURCE,
            "https://www.66game.cn/article/31839.html", requiresAccess = true),
        MapSpecialtyEntry("brakkesh", "巴克什", "测距仪", "海洋监测厅跑步机",
            "在海洋监测厅内检查跑步机位置；该区域也有其他高价值物品线索。", GuideEvidence.SINGLE_SOURCE,
            "https://www.66game.cn/article/31839.html", requiresAccess = true),
        MapSpecialtyEntry("brakkesh", "巴克什", "测距仪", "巴别塔塔顶沙发",
            "按巴别塔内部楼层路线到塔顶，检查沙发附近。", GuideEvidence.SINGLE_SOURCE,
            "https://www.66game.cn/article/31839.html", requiresAccess = true),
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
        MapSpecialtyEntry("space_city", "航天基地", "卫星天线", "宿舍区三栋一楼",
            "逐栋检查一楼进门左侧柜子、右侧桌子和靠窗展柜；三个位置分开查看。", GuideEvidence.SINGLE_SOURCE,
            "https://www.dvg.cn/danjigl/117076.html", floor = "1F"),
        MapSpecialtyEntry("space_city", "航天基地", "卫星天线", "宿舍区二楼房间",
            "逐间检查二楼房间桌面、架子与鞋柜顶部。", GuideEvidence.SINGLE_SOURCE,
            "https://www.dvg.cn/danjigl/117076.html", floor = "2F"),
        MapSpecialtyEntry("space_city", "航天基地", "卫星天线", "离心机室一楼",
            "检查拉闸点旁桌面、左侧台阶与地面，再沿长廊查看两侧桌子和货架。", GuideEvidence.SINGLE_SOURCE,
            "https://www.dvg.cn/danjigl/117076.html", floor = "1F"),
        MapSpecialtyEntry("space_city", "航天基地", "卫星天线", "浮力室二楼医务间",
            "检查医务室及相连小房间的沙发、水台、梯子下方；再查看沙地门进入后的沙发与地面。", GuideEvidence.SINGLE_SOURCE,
            "https://www.dvg.cn/danjigl/117076.html", floor = "2F"),
        MapSpecialtyEntry("space_city", "航天基地", "卫星天线", "水平试车场办公室",
            "沿丢包撤离点附近办公室逐桌检查；攻略指出多个办公桌面有刷新线索。", GuideEvidence.SINGLE_SOURCE,
            "https://www.dvg.cn/danjigl/117076.html"),
        MapSpecialtyEntry("space_city", "航天基地", "卫星天线", "中心集市台阶",
            "经过中心集市时检查台阶位置；来源称为高概率线索，但不保证本局刷新。", GuideEvidence.SINGLE_SOURCE,
            "https://www.dvg.cn/danjigl/117076.html", positionType = GuidePositionType.PROBABILITY_AREA),
        MapSpecialtyEntry("tide_prison", "潮汐监狱", "海洋之泪", "生活区澡堂柜子下方",
            "进入生活区澡堂，检查进门正前方柜子下方。", GuideEvidence.SINGLE_SOURCE,
            "https://www.18183.com/gonglue/202607/5u5tacd3.html", floor = "1F"),
        MapSpecialtyEntry("tide_prison", "潮汐监狱", "海洋之泪", "黑潮电梯井底部小台子",
            "从电梯井下到底部，沿水下管道朝屏蔽区方向前进，穿过航空箱后上楼梯，检查旁边台面。", GuideEvidence.SINGLE_SOURCE,
            "https://www.18183.com/gonglue/202607/5u5tacd3.html", floor = "地下"),
        MapSpecialtyEntry("tide_prison", "潮汐监狱", "海洋之泪", "三级监狱权限卡房·点位一",
            "进入三级监狱权限卡房，检查大保险箱对角一侧的露天位置。", GuideEvidence.SINGLE_SOURCE,
            "https://www.18183.com/gonglue/202607/5sbgtvva.html", requiresAccess = true),
        MapSpecialtyEntry("tide_prison", "潮汐监狱", "海洋之泪", "三级监狱权限卡房·点位二",
            "同一三级监狱权限卡房还有第二个露天检查位；按原攻略地图图示复核具体柜面。", GuideEvidence.SINGLE_SOURCE,
            "https://www.18183.com/gonglue/202607/5sbgtvva.html", requiresAccess = true),
        MapSpecialtyEntry("tide_prison", "潮汐监狱", "海洋之泪", "格赫罗斯审判卡房",
            "进入格赫罗斯审判卡房后检查露天刷新位；需要对应首领/房卡条件。", GuideEvidence.SINGLE_SOURCE,
            "https://www.18183.com/gonglue/202607/5sbgtvva.html", requiresAccess = true),
        MapSpecialtyEntry("tide_prison", "潮汐监狱", "海洋之泪", "三监楼下医疗推车",
            "到三监楼下方医疗区域，检查医疗推车附近。", GuideEvidence.SINGLE_SOURCE,
            "https://www.18183.com/gonglue/202607/5sbgtvva.html"),
        MapSpecialtyEntry("tide_prison", "潮汐监狱", "海洋之泪", "医疗区供电闸旁桌面",
            "在医疗区寻找供电闸，检查旁边桌面。", GuideEvidence.SINGLE_SOURCE,
            "https://www.18183.com/gonglue/202607/5sbgtvva.html"),
        MapSpecialtyEntry("tide_prison", "潮汐监狱", "海洋之泪", "办公区深处小桌",
            "进入办公区深处，检查小桌面。", GuideEvidence.SINGLE_SOURCE,
            "https://www.18183.com/gonglue/202607/5sbgtvva.html"),
        MapSpecialtyEntry("tide_prison", "潮汐监狱", "海洋之泪", "办公区顶层办公间",
            "沿办公区楼层路线到顶层办公间，检查室内露天位置；楼层编号待对照分层图确认。", GuideEvidence.SINGLE_SOURCE,
            "https://www.18183.com/gonglue/202607/5sbgtvva.html", requiresAccess = true),
        MapSpecialtyEntry("tide_prison", "潮汐监狱", "海洋之泪", "典狱长办公室大保险右侧花盆",
            "在典狱长办公室找到大保险箱，检查其右侧花盆。", GuideEvidence.SINGLE_SOURCE,
            "https://www.18183.com/gonglue/202607/5sbgtvva.html", requiresAccess = true),
        MapSpecialtyEntry("tide_prison", "潮汐监狱", "雷明顿打字机", "典狱长办公室暗门内右侧",
            "先破解办公室电脑开启暗门，进入后检查右侧位置。", GuideEvidence.MULTI_SOURCE,
            "https://www.taptap.cn/moment/790620711700925117 ；https://shouyou.3dmgame.com/gl/617195.html", requiresAccess = true),
        MapSpecialtyEntry("tide_prison", "潮汐监狱", "雷明顿打字机", "典狱长收藏室左侧展台",
            "使用收藏室对应进入条件，进门后检查左侧展台。", GuideEvidence.MULTI_SOURCE,
            "https://www.taptap.cn/moment/790620711700925117 ；https://shouyou.3dmgame.com/gl/617195.html", requiresAccess = true),
        MapSpecialtyEntry("tide_prison", "潮汐监狱", "雷明顿打字机", "办公室负一楼木板堆",
            "从办公室区域下到负一层，检查左侧缺口外的木板堆附近。", GuideEvidence.SINGLE_SOURCE,
            "https://www.taptap.cn/moment/790620711700925117", floor = "B1"),
        MapSpecialtyEntry("tide_prison", "潮汐监狱", "雷明顿打字机", "行政区一楼房间",
            "行政区一楼寻找靠近破坏铁门房间的另一间房，检查室内位置。", GuideEvidence.MULTI_SOURCE,
            "https://www.taptap.cn/moment/790620711700925117 ；https://shouyou.3dmgame.com/gl/617195.html", floor = "1F"),
        MapSpecialtyEntry("tide_prison", "潮汐监狱", "雷明顿打字机", "中控区供电房沙发一",
            "完成供电系统破解后上二楼，检查供电解除位置后方第一张沙发。", GuideEvidence.MULTI_SOURCE,
            "https://www.taptap.cn/moment/790620711700925117 ；https://shouyou.3dmgame.com/gl/617195.html", requiresAccess = true, floor = "2F"),
        MapSpecialtyEntry("tide_prison", "潮汐监狱", "雷明顿打字机", "中控区供电房沙发二",
            "同一供电房后方第二张沙发也属于独立检查位置。", GuideEvidence.MULTI_SOURCE,
            "https://www.taptap.cn/moment/790620711700925117 ；https://shouyou.3dmgame.com/gl/617195.html", requiresAccess = true, floor = "2F"),
        MapSpecialtyEntry("tide_prison", "潮汐监狱", "雷明顿打字机", "牢房C区二楼床铺",
            "进入牢房 C 区二楼旁的免费房间，检查床铺上方及床沿。", GuideEvidence.MULTI_SOURCE,
            "https://www.taptap.cn/moment/790620711700925117 ；https://shouyou.3dmgame.com/gl/617195.html", floor = "2F"),
        MapSpecialtyEntry("tide_prison", "潮汐监狱", "雷明顿打字机", "洗衣房淋浴池左侧隔间",
            "到洗衣房前方淋浴池，检查左侧数个小隔间地面。", GuideEvidence.MULTI_SOURCE,
            "https://www.taptap.cn/moment/790620711700925117 ；https://shouyou.3dmgame.com/gl/617195.html"),
        MapSpecialtyEntry("az3", "AZ3 / 超临界", "浓缩铀样本 / 反应堆冷却核心", "海水处理区下方洞口",
            "从海水处理区下方进入洞口，检查洞内下方位置。", GuideEvidence.MULTI_SOURCE,
            "https://gl.ali213.net/html/2026-7/1787667.html ；https://www.18183.com/gonglue/202608/nkl131eg.html", floor = "地下"),
        MapSpecialtyEntry("az3", "AZ3 / 超临界", "浓缩铀样本 / 反应堆冷却核心", "仿星器研究所负一楼第二房间",
            "从左上角入口进入，右转下楼梯，检查右手第二个房间左侧角落。", GuideEvidence.MULTI_SOURCE,
            "https://gl.ali213.net/html/2026-7/1787667.html ；https://www.18183.com/gonglue/202608/nkl131eg.html", floor = "B1", requiresAccess = true),
        MapSpecialtyEntry("az3", "AZ3 / 超临界", "浓缩铀样本 / 反应堆冷却核心", "海水处理区上方洞道",
            "从上方洞口进入，直行后左转进房，再右转沿通道下左侧楼梯，检查背后位置。", GuideEvidence.MULTI_SOURCE,
            "https://gl.ali213.net/html/2026-7/1787667.html ；https://www.18183.com/gonglue/202608/nkl131eg.html", floor = "地下"),
        MapSpecialtyEntry("az3", "AZ3 / 超临界", "浓缩铀样本 / 反应堆冷却核心", "右上角随机撤离点房屋二楼",
            "从上方进入房屋，右转上二楼，检查中间左手工具箱位置；旁边储物柜也可顺手查看。", GuideEvidence.MULTI_SOURCE,
            "https://gl.ali213.net/html/2026-7/1787667.html ；https://www.18183.com/gonglue/202608/nkl131eg.html", floor = "2F"),
        MapSpecialtyEntry("az3", "AZ3 / 超临界", "浓缩铀样本 / 反应堆冷却核心", "废水堆放区上入口办公室",
            "从上入口进入左手房间，检查最里面办公桌下方。", GuideEvidence.MULTI_SOURCE,
            "https://gl.ali213.net/html/2026-7/1787667.html ；https://www.18183.com/gonglue/202608/nkl131eg.html", floor = "1F"),
        MapSpecialtyEntry("az3", "AZ3 / 超临界", "浓缩铀样本 / 反应堆冷却核心", "废水堆放区蓝色桶房",
            "从出生点方向攀上两个箱子，再上黄色梯子，检查右侧蓝色桶房内右手位置。", GuideEvidence.MULTI_SOURCE,
            "https://gl.ali213.net/html/2026-7/1787667.html ；https://www.18183.com/gonglue/202608/nkl131eg.html"),
        MapSpecialtyEntry("az3", "AZ3 / 超临界", "浓缩铀样本 / 反应堆冷却核心", "运输仓库前方大箱子",
            "从攻略所示入口进入，检查最前方大箱子顶部。", GuideEvidence.MULTI_SOURCE,
            "https://gl.ali213.net/html/2026-7/1787667.html ；https://www.18183.com/gonglue/202608/nkl131eg.html"),
        MapSpecialtyEntry("az3", "AZ3 / 超临界", "浓缩铀样本 / 反应堆冷却核心", "乏燃料处理厂底层左侧房间",
            "从入口进入左转到底，进入左侧房间，检查前方桌面。", GuideEvidence.MULTI_SOURCE,
            "https://gl.ali213.net/html/2026-7/1787667.html ；https://www.18183.com/gonglue/202608/nkl131eg.html", floor = "1F"),
        MapSpecialtyEntry("az3", "AZ3 / 超临界", "浓缩铀样本 / 反应堆冷却核心", "老科学院二楼右侧第一房间",
            "进门后走右侧楼梯上二楼，进入右手第一个房间，检查右手台面。", GuideEvidence.MULTI_SOURCE,
            "https://gl.ali213.net/html/2026-7/1787667.html ；https://www.18183.com/gonglue/202608/nkl131eg.html", floor = "2F"),
        MapSpecialtyEntry("az3", "AZ3 / 超临界", "浓缩铀样本 / 反应堆冷却核心", "乏燃料处理厂二楼右侧尽头",
            "从入口进入上前方楼梯，检查二楼右手尽头处。", GuideEvidence.MULTI_SOURCE,
            "https://gl.ali213.net/html/2026-7/1787667.html ；https://www.18183.com/gonglue/202608/nkl131eg.html", floor = "2F"),
        MapSpecialtyEntry("az3", "AZ3 / 超临界", "浓缩铀样本 / 反应堆冷却核心", "应急火电站左侧仓库一层货架",
            "从仓库入口进入，检查左前方一层货架。", GuideEvidence.MULTI_SOURCE,
            "https://gl.ali213.net/html/2026-7/1787667.html ；https://www.18183.com/gonglue/202608/nkl131eg.html", floor = "1F"),
        MapSpecialtyEntry("az3", "AZ3 / 超临界", "浓缩铀样本 / 反应堆冷却核心", "应急火电站左侧仓库二层货架",
            "同一仓库内检查 11 号位置右侧的二层货架。", GuideEvidence.MULTI_SOURCE,
            "https://gl.ali213.net/html/2026-7/1787667.html ；https://www.18183.com/gonglue/202608/nkl131eg.html", floor = "2F"),
        MapSpecialtyEntry("az3", "AZ3 / 超临界", "浓缩铀样本 / 反应堆冷却核心", "石棺上方付费撤离点灰白建筑",
            "从付费撤离点入口向左走到灰白色建筑，检查黄色楼梯右侧箱子上方。", GuideEvidence.MULTI_SOURCE,
            "https://gl.ali213.net/html/2026-7/1787667.html ；https://www.18183.com/gonglue/202608/nkl131eg.html", floor = "1F"),
        MapSpecialtyEntry("az3", "AZ3 / 超临界", "浓缩铀样本 / 反应堆冷却核心", "核心反应堆左侧入口升降梯",
            "从核心反应堆左侧入口进入，检查进门左前方升降梯上。", GuideEvidence.MULTI_SOURCE,
            "https://gl.ali213.net/html/2026-7/1787667.html ；https://www.18183.com/gonglue/202608/nkl131eg.html", floor = "1F", requiresAccess = true),
        MapSpecialtyEntry("az3", "AZ3 / 超临界", "浓缩铀样本 / 反应堆冷却核心", "核心反应堆左前方台子后",
            "在 14 号位置左前方进入建筑，检查台子后方位置。", GuideEvidence.MULTI_SOURCE,
            "https://gl.ali213.net/html/2026-7/1787667.html ；https://www.18183.com/gonglue/202608/nkl131eg.html", floor = "1F", requiresAccess = true),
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
