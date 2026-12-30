# 巴克什皇家博物馆非保险柜资源与房卡房间审计（2026-12-15）

## 本轮结论

本文件补充皇家博物馆的非保险柜资源研究，并核对三个博物馆房卡房间。公开来源能够证明地图层级/类别覆盖、房卡房间身份和部分门点标记，但不能提供可直接用于 NOVA 的完整逐容器坐标与楼层归属。因此本轮不生成虚构坐标，不把房间内部旧攻略清单冒充 S12 已验证点位。

## 1. 可确认的博物馆资源类别覆盖

DFLoadout 的巴克什普通地图页面列出全图 27 个资源类别（加上其他导航类别），并提供 9 个区域筛选项，其中包括 Royal Museum。普通难度全图资源层数量如下；这些是全图计数，不是博物馆分区计数，也不是每局实际刷新数量：

| 类别 | 普通全图标记数 |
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
| 普通衣物点 | 15 |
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

注意：DFLoadout 当前公开页面显示普通难度 Safe 19 + Small Safe 22；这与 SenseOS 转录的官方地图工具普通难度数量相符。不可把全图数量直接分配给博物馆。

## 2. 博物馆三个房卡房间

TH.gl 房卡数据库列出博物馆三个房间，均各有一个地图位置：

| 房间 | 房卡品质 | 地图门点数 | 本轮状态 |
|---|---|---:|---|
| Museum Exhibition Suite（博物馆展示室） | 红 | 1 | 房间身份与门点存在可确认；内部逐容器坐标未公开 |
| Museum Abandoned Exhibition Hall（博物馆废弃展示厅） | 金 | 1 | 房间身份与门点存在可确认；内部逐容器坐标未公开 |
| Museum Surveillance Room（博物馆监控室） | 金 | 1 | 房间身份与门点存在可确认；内部逐容器坐标未公开 |

TH.gl 三个独立房间地图页的最近可见更新日期为 2026-11-13。页面均显示 Loot Containers 8/29，但该数字出现在地图筛选/图层控件中，不能据此断言每个房间有 8 个容器，也不能推导房间内部容器种类或数量。必须保留为 UI 状态字段，不纳入容器统计。

已发现展示室和废弃展示厅的房卡数据库条目，分别说明该卡用于开启对应房间；它们的公开地图页只提供房间入口/地图链接，没有可直接读取的完整室内容器点位列表。

## 3. 旧攻略内容隔离

旧版攻略曾描述博物馆展示室内有保险柜×1、储物柜×2、工具柜×1、衣物点×2。该描述未能与 S12 当前地图的楼层、坐标和实际房间布局逐项对照。

因此这组信息只登记为：
- source_status: legacy_guide_unverified
- season_scope: pre-S12 / unknown
- coordinate_status: unavailable
- floor_status: unavailable
- active_routing: false

不得将其与当前地图全图的保险柜/工具柜计数相加，也不得在雷达上作为确定刷新点显示。废弃展示厅、监控室目前没有找到同等可靠且可核验的室内容器清单。

## 4. S12 地图版本与楼层定位

DFLoadout 2026-12-09 更新说明其 Brakkesh Live Position 可在皇家博物馆内部识别楼层；该功能需要游戏小地图显示，若小地图无信号或关闭，位置会暂停。2026-12-05 更新说明所有地图 marker 已复核并更精确放置，建筑楼层也重新整理。

这说明博物馆内部楼层定位能力已进入第三方地图工具，但不等于公开文本已经暴露每个资源 marker 的楼层和坐标。NOVA 可以把“博物馆楼层定位可作为后续同步能力验证目标”登记为开发线索；在没有原始点位数据前，不应复制或猜测楼层归属。

## 5. 数据库落地建议

每个资源 marker 至少应包含：
- map_id = brakkesh
- region_id = royal_museum
- marker_kind（safe / small_safe / server / computer / computer_case / computer_bag / weapon_crate / ammo_crate / tool_cabinet / toolbox / clothing / medical / travel_bag / locker / suitcase 等）
- source_id（来源页面或地图 marker 原始 ID）
- source_version / source_updated_at
- difficulty
- floor_id（未知时 null）
- x / y（未知时 null）
- verification_status（verified_current / source_only / legacy_unverified / coordinate_unavailable）
- active_routing（只有当前版本和位置均核验后才允许 true）

房卡房间入口应独立保存为 locked_room_door，不要混入普通容器 marker；一张房卡对应一个房间入口点也不能推断房间里只有一个容器。

## 6. 当前待办

1. 获取可读取的博物馆逐 marker 列表或游戏内截图/录屏，逐个核验 B1、1F、2F 的类别与坐标。
2. 分别核验展示室、废弃展示厅、监控室的室内容器，不沿用旧攻略数量。
3. 将普通地图的博物馆区域筛选与全图 marker 清单逐项交叉，防止漏掉电脑、服务器、武器/弹药、医疗、工具、衣物和各类包箱。
4. 完成博物馆后再按同一方法处理蓝河酒店与大浴场。

## 来源

- DFLoadout 巴克什普通地图：资源类别与全图数量、9 个区域筛选、出生/撤离层；页面更新记录含 2026-12-05 marker 复核与 2026-12-09 博物馆楼层实时定位。
- SenseOS 对 Level Infinite 官方地图工具的转录：巴克什普通难度 471 个容器标记、28 类；可用于交叉核对全图类别数量，不提供博物馆单区坐标。
- TH.gl Brakkesh keycard guide：博物馆三个房卡房间及各自一个地图门点。
- TH.gl 三个博物馆房卡房间地图页：最近可见更新 2026-11-13；显示筛选器状态 Loot Containers 8/29，不将其误读为房间容器数。
- 旧版社区攻略：仅作为历史线索，未验证 S12。

## Web source URLs

- https://dfloadout.gg/en/ban-do/az3
- https://senseos.gg/wiki/delta-force/interactive-map/
- https://deltaforce.th.gl/guides/all-brakkesh-keycards
- https://deltaforce.th.gl/maps/Brakkesh/Locked%20Point/Museum%20Exhibition%20Suite
- https://deltaforce.th.gl/maps/Brakkesh/Locked%20Point/Museum%20Abandoned%20Exhibition%20Hall
- https://deltaforce.th.gl/maps/Brakkesh/Locked%20Point/Museum%20Surveillance%20Room
