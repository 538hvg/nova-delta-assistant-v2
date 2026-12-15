# 巴克什蓝河酒店房卡房间与资源图层审计（2026-12-15）

## 本轮结论

蓝河酒店当前可确认两个房卡房间：Hotel Dining Room（红卡，2 个地图门点）和 Hotel Staff Break Room（紫卡，1 个地图门点）。公开资料将蓝河酒店描述为两层建筑，但没有可靠公开文本把两个门点、房间内部容器逐一映射到具体楼层与坐标。本文件只登记已确认的房间/门点事实，不把旧攻略描述转成 S12 雷达资源坐标。

## 1. 房卡房间与门点

| 房间 | 房卡品质 | 地图门点数 | 来源状态 |
|---|---|---:|---|
| Hotel Dining Room（酒店餐厅） | 红 | 2 | TH.gl 房卡数据库明确显示 Found at 2 locations |
| Hotel Staff Break Room（酒店员工休息室） | 紫 | 1 | TH.gl 房卡数据库明确显示 Found at 1 location |

TH.gl 房卡地图索引将两间房归入 Hotel 区域。地图门点是 Locked Point / 房间入口标记，不是房间内的容器数量。不得把餐厅的 2 个门点误记为 2 个餐厅，也不得把员工休息室 1 个门点理解为内部只有 1 个容器。

员工休息室地图页可见一个原始门点链接 ID：keycard_room@-471691:362634。该 ID 属于第三方地图内部标识，不是 NOVA 的标准化 x/y 坐标；在取得底图投影与坐标转换规则前，禁止直接写入雷达坐标字段。餐厅页的 2 个门点目前没有在可读文本中暴露完整原始 ID。

## 2. 楼层与建筑结构

社区地图指南将 Blue River Hotel 描述为两层建筑。TH.gl 员工休息室页最近可见更新为 2026-11-30，酒店房卡页显示 Hotel Dining Room 有两个门点；这些信息不能推出餐厅/休息室分别位于哪一层，也不能证明两门点都在同一层。

字段建议：
- building_id: blue_river_hotel
- floor_count_hint: 2
- floor_id: null（逐房间待核验）
- room_id: hotel_dining_room / hotel_staff_break_room
- door_marker_count: 2 / 1
- coordinate_status: source_id_only_or_unavailable
- active_routing: false（坐标/楼层未完成核验）

## 3. 酒店资源类别覆盖边界

DFLoadout 普通巴克什页面公开全图资源类别计数，但没有在可读文本中提供 Blue River Hotel 单区分项。可作为全图类别核对的包括保险柜、小保险箱、服务器、电脑、电脑机箱、电脑包、武器箱、大武器箱、弹药箱、工具柜、大工具盒、实验服、衣物、医疗包、医疗物资堆、旅行袋、手提箱、储物柜、高级储物箱、抽屉柜、登山包、快递箱、航空箱、垃圾箱、野外物资箱、鸟窝、藏匿物和高级旅行箱。

这些数字不应按建筑比例分摊给酒店。需要在可交互地图中选择 Blue River Hotel 区域并逐类读取 marker，或由用户提供当前地图截图/录屏后逐点复核。

## 4. 旧攻略线索的处理

旧社区攻略曾提到酒店餐厅内有保险柜×1、白大褂搜索点×2、小保险箱×1，以及员工休息室在蓝河以西民宅一楼。当前来源不足以证明这组描述对应 S12 现行酒店布局，尤其不能把“员工休息室”与“蓝河以西民宅一楼”的描述混为同一个已核实坐标。

因此旧攻略只保留为：
- source_status: legacy_guide_unverified
- season_scope: pre-S12_or_unknown
- floor_status: unverified
- coordinate_status: unavailable
- active_routing: false

不得把旧攻略数量并入当前地图统计，也不得用作雷达语音播报点。

## 5. 排除项与数据边界

本审计只研究常驻房卡房间和普通资源容器。限时活动/谜题奖励箱、协议箱及其奖励链不纳入 NOVA 常驻资源层；即使第三方文章把酒店相关一次性奖励称为 crate，也不因此加入常驻容器数据库。

## 6. 下一步

1. 获取 Blue River Hotel 区域逐 marker 列表或当前版本地图截图。
2. 按楼层逐项核验保险柜、小保险箱、电脑/服务器、武器/弹药、医疗、工具柜、衣物、旅行袋/手提箱/储物柜等类别。
3. 在游戏内确认餐厅两个入口和员工休息室入口，记录 B1/1F/2F（按游戏实际楼层命名）及地图坐标。
4. 酒店完成后继续核对大浴场两个房卡房间与每日密码房位置。

## 来源

- TH.gl Brakkesh keycard guide：Hotel Dining Room（红卡，2 个地图位置）、Hotel Staff Break Room（紫卡，1 个地图位置）。
- TH.gl Hotel Staff Break Room 地图页：页面最近可见更新 2026-11-30；显示 1 个门点的原始链接 ID。
- TH.gl Hotel Dining Room keycard 数据库：明确显示 Found at 2 locations。
- TimeSaver Brakkesh 2.0 guide：蓝河酒店为两层建筑；属于社区地图资料，未提供逐房间楼层坐标。
- DFLoadout 普通巴克什地图：提供全图资源类别/数量与区域筛选，不提供可读文本形式的酒店分区容器统计。

## Web source URLs

- https://deltaforce.th.gl/guides/all-brakkesh-keycards
- https://deltaforce.th.gl/maps/Brakkesh/Locked%20Point/Hotel%20Staff%20Break%20Room
- https://deltaforce.th.gl/db/keycards/item_15050400006
- https://deltaforce.th.gl/db/keycards/item_15050400007
- https://timesaver.gg/blog/delta-force-brakkesh-map-loot-extraction-guide
- https://dfloadout.gg/en/ban-do/az3
