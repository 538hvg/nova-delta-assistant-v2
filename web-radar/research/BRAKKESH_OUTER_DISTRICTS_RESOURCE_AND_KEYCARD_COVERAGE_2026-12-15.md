# 巴克什非核心城区资源区域覆盖与房卡分布审计（2026-12-15）

## 本轮目标与结论

本轮把巴克什皇家博物馆、蓝河酒店、大浴场之外的区域作为下一批资源核查范围，重点是 Brakkesh Market、Cherry Town、Azure Town、Ahsarah Camp、Parking Lot、Athanya Ruins，以及南部 Helipad / Loading / Water Storage / New Tower of Babel 周边。

目前公开交互地图能确认区域筛选名称和全图资源类别，但可读文本没有给出这些区域的逐类别 marker 数量、marker ID、楼层和坐标。故本文件建立区域覆盖清单和已知房卡分布，不伪造资源点坐标，不把区域总数估算成容器点位。

## 1. 地图区域清单

DFLoadout 普通巴克什页面提供以下 9 个区域筛选按钮：
1. Ahsarah Camp（阿萨拉营地）
2. Royal Museum（皇家博物馆）
3. Cherry Town（樱桃小镇）
4. Brakkesh Market（巴克什集市）
5. Azure Town（蓝色小镇）
6. Brakkesh Grand Hammam（大浴场）
7. Blue River Hotel（蓝河酒店）
8. Parking Lot（停车场）
9. Athanya Ruins（阿萨拉遗迹）

较新的 Brakkesh 2.0 社区区域地图另外将 Helipad Area、Loading Area、Water Storage Area、New Tower of Babel 列为独立区域。它们属于南部地图结构，尤其 New Tower of Babel 在 S12 已完全重做。不能将旧版巴别塔内部路线、容器点位和楼层数据直接并入当前数据库。

## 2. 全图资源类别基线（普通难度）

DFLoadout 当前普通地图页面可读到以下全图 marker 数量。它们仅作为每类资源的地图层总量核对基线，不是本轮区域点位数量：

| 类别 | 全图数量 |
|---|---:|
| 保险柜 | 19 |
| 小保险箱 | 22 |
| 服务器 | 4 |
| 电脑 | 7 |
| 电脑机箱 | 11 |
| 电脑包 | 5 |
| 武器箱 | 6 |
| 大武器箱 | 18 |
| 弹药箱 | 18 |
| 工具柜 | 15 |
| 大工具盒 | 34 |
| 实验服/白大褂 | 11 |
| 衣物点 | 15 |
| 医疗包 | 15 |
| 医疗物资堆 | 10 |
| 旅行袋 | 47 |
| 手提箱 | 24 |
| 储物柜 | 15 |
| 高级储物箱 | 20 |
| 抽屉柜 | 15 |
| 登山包 | 18 |
| 快递箱 | 43 |
| 航空箱 | 7 |
| 垃圾箱 | 6 |
| 野外物资箱 | 16 |
| 鸟窝 | 12 |
| 藏匿物 | 12 |
| 高级旅行箱 | 26 |

地图页面同时显示 11 个出生点、2 个拉杆撤离点和 1 个条件撤离点。以上是地图层标记，不等于每局必定开放/刷新。

## 3. 非核心区域已知房卡线索

TimeSaver 对 Brakkesh 2.0 的房卡分布摘要列出：
- Cherry Town / West Town 方向：West Town Residential Bedroom（紫卡）。
- Azure Town / East Town 方向：East Town Residential Bedroom（紫卡）。
- 两个房间在房卡数据库中各作为一个房卡房间收录。

但社区文章的“West Town / East Town”命名与 DFLoadout 的“Cherry Town / Azure Town”筛选标签并非完全相同的标准字段。本轮不直接断言 West Town Residential Bedroom 就是 Cherry Town 内某栋建筑，也不将 East Town 房间直接映射到 Azure Town，直到地图门点/底图对照完成。

另外，18 张地图房卡清单中还包含 Underground Vault Storage（神话品质），但其具体区域归属不能仅凭名称推断；本轮不将其放入博物馆或巴别塔区域。

## 4. 南部区域版本隔离

S12 Season Aurora 于 2026-11-10 上线，官方更新说明 New Tower of Babel / Babel 地形和 Central Command Zone 布局已重做。社区指南指出：
- 8 张房卡属于 New Tower of Babel 相关区域（7 个房间 + Power Supply Access Gate）。
- CEO Conference Room 等部分门卡对应多个门点。
- 全图锁门 marker 数量不能当作房卡房间数量。
- 旧版楼层、入口、开关、撤离拉杆、出生点和容器位置尤其容易因重做失效。

本项目沿用以下隔离规则：
- New Tower of Babel 与 Central Command Zone：S12 新结构待逐项验证。
- 旧版 Babel 资源/房间/路线坐标：legacy_quarantined。
- Helipad、Loading、Water Storage：先核对当前底图，再启用导航。
- 不把限时活动的 faction contact、活动奖励或活动专属点位纳入常驻资源层。

## 5. 逐区核查状态表

| 区域 | 区域筛选可确认 | 房卡线索 | 资源逐点坐标 | 当前处理 |
|---|---|---|---|---|
| Brakkesh Market | 是 | 未确认独立房卡 | 未取得 | 待逐类提取 |
| Cherry Town | 是 | West Town Residential Bedroom 可能相关，但未映射 | 未取得 | 待底图核验 |
| Azure Town | 是 | East Town Residential Bedroom 可能相关，但未映射 | 未取得 | 待底图核验 |
| Ahsarah Camp | 是 | 未确认独立房卡 | 未取得 | 待逐类提取 |
| Parking Lot | 是 | 未确认独立房卡 | 未取得 | 待逐类提取 |
| Athanya Ruins | 是 | 未确认独立房卡 | 未取得 | 待逐类提取 |
| Helipad Area | 新地图区域资料可见 | 未确认 | 未取得 | S12底图核验 |
| Loading Area | 新地图区域资料可见 | 与Babel接近，不据此归属房卡 | 未取得 | S12底图核验 |
| Water Storage Area | 新地图区域资料可见 | 未确认 | 未取得 | S12底图核验 |
| New Tower of Babel | 是 | 8 张相关卡片/门禁线索 | 旧点位隔离 | S12重做后重建 |

“未确认独立房卡”表示本轮公开房卡索引未将专属房间明确归入该区域，不代表该区绝无密码门、随机物资或普通容器。

## 6. 数据结构与计数约束

每个资源点位必须逐点记录，而不是用区域总数生成伪点：
- map_id: brakkesh
- region_id: exact_map_filter_id
- marker_kind: exact_layer_kind
- source_marker_id: nullable
- x/y: nullable
- floor_id: nullable
- source_version / source_updated_at
- difficulty: normal / confidential / unknown
- verification_status: current_marker_verified / source_only / legacy_quarantined / coordinate_unavailable
- active_routing: false until marker and coordinate are verified

计数口径：
- map_layer_total：某张地图某难度的某类图层总 marker 数。
- region_layer_total：某区域某类 marker 数，必须由区域筛选实际读取。
- container_marker_total：容器图层总数，不含出生/撤离/房卡门/密码门/兴趣点。
- per_raid_spawn：每局实际刷新，不能由静态地图 marker 数推断。

## 7. 下一步

1. 先从 Brakkesh Market、Cherry Town、Azure Town 三个区域逐类核查，尤其验证两个住宅房卡房间的实际区域归属。
2. 再核查 Ahsarah Camp、Parking Lot、Athanya Ruins。
3. 最后核查南部 Helipad / Loading / Water Storage 和 S12 新巴别塔周边。
4. 对所有区域统一补充出生点、撤离点、密码门、楼层与通路，但不将其混进容器计数。

## 来源

- DFLoadout Brakkesh Normal：9 个区域筛选项、普通难度 28 类资源 marker 数量、11 个出生点、2 个拉杆撤离点和 1 个条件撤离点。
- SenseOS 对 Level Infinite 官方互动地图工具的转录：官方地图工具所覆盖的 Brakkesh Easy/Normal 地图类别与全图总量；其数据源标记为 Genesis 赛季，因此不能单独证明 S12 巴别塔布局。
- TimeSaver Brakkesh 2.0 guide，更新于 2026-11-17：S12 巴别塔重做、12 个区域名称和 18 张地图房卡分布摘要。
- Deltaforce-maps Brakkesh：区域筛选和楼层筛选入口；公开文本无法确认逐 marker 当前坐标。

## Web source URLs

- https://dfloadout.gg/ban-do/brakkesh
- https://senseos.gg/wiki/delta-force/interactive-map/
- https://timesaver.gg/blog/delta-force-brakkesh-map-loot-extraction-guide
- https://deltaforce-maps.com/brakkesh
- https://deltaforce.arenyze.com/maps/brakkesh
