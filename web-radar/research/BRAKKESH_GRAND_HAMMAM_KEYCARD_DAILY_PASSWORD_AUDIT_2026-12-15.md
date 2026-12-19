# 巴克什大浴场房卡房间与每日密码门审计（2026-12-15）

## 本轮结论

巴克什大浴场（Brakkesh Grand Hammam / Old Bath）可确认有两个常驻房卡房间：
- Old Bath VIP Room：红卡，地图 1 个门点。
- Old Bath Diner：紫卡，地图 1 个门点。

当前每日密码资料把巴克什密码门定位在“大浴场北侧”。密码每日变化，NOVA 只保存门的位置/区域，不保存当天密码。社区攻略给出的房卡房间楼层和方位有参考价值，但没有完成 S12 游戏内复核，暂不作为确定楼层坐标。

## 1. 两个房卡房间

| 房间 | 房卡品质 | 门点数 | 证据 |
|---|---|---:|---|
| Old Bath VIP Room（旧浴场 VIP 室） | 红 | 1 | TH.gl 房卡数据库：Found at 1 location |
| Old Bath Diner（旧浴场餐厅） | 紫 | 1 | TH.gl 房卡数据库：Found at 1 location |

TH.gl 房卡索引将两间房归入 Old Bath 区域；每个门点代表一扇锁门，不代表房间内部容器数量。两张卡均列为 20 次使用。

## 2. 楼层与方位线索（未核验）

GameWith 2026-11-03 社区攻略给出的旧浴场房卡位置：
- Old Bath Diner：大浴场南侧二楼。
- Old Bath VIP Room：大浴场北侧三楼。

同一攻略还提到北侧浴场区域存在每日密码门线索，但未提供可用于 NOVA 的精确坐标。以上楼层/方位目前属于社区文字攻略，不是当前 S12 地图 marker 的可读坐标，也未完成游戏内逐门核验。

数据状态：
- room_identity: community_and_keycard_db_confirmed
- door_marker_count: 1_each
- floor_hint: legacy_guide_unverified
- x_y: null
- active_routing: false（楼层与坐标尚未验证）

## 3. 每日密码门

Delta Force Items Database 页面标注来源日期为 2026-12-15，列出 Brakkesh 当日密码门区域为 North side of the Hammam（大浴场北侧）。页面所示当日数字密码不写入本项目常驻数据，原因是密码会每日轮换。

NOVA 正式数据只保留：
- map_id: brakkesh
- region_id: grand_hammam
- door_type: daily_combination_lock
- location_hint: north_side_of_hammam
- exact_coordinate: null
- password_value: null
- password_policy: never_persist_daily_code
- source_date: 2026-12-15
- verification_status: source_location_only

密码门与房卡门必须分开建模：密码门不是 Old Bath VIP Room，也不是 Old Bath Diner；不要把每日密码门算作第三个房卡房间。

## 4. 普通资源容器覆盖

SenseOS 对官方互动地图工具的转录列出巴克什普通难度 471 个资源容器标记、28 类；其中大浴场是 9 个可筛选区域之一。但公开转录没有给出 Grand Hammam 单区逐类别数量。不得把全图数量按区域比例分摊。

需要在交互地图中选择 Grand Hammam / Old Bath 区域，逐类检查：
- 保险柜、小保险箱
- 服务器、电脑、电脑机箱、电脑包
- 武器箱、大武器箱、弹药箱
- 医疗包、医疗物资堆、实验服/衣物
- 工具柜、大工具盒
- 旅行袋、手提箱、高级旅行箱、登山包
- 储物柜、高级储物箱、抽屉柜
- 快递箱、航空箱、垃圾箱、野外物资箱
- 鸟窝、藏匿物

当前不能从公开文字可靠确认这些类别在大浴场内部的具体数量、楼层和坐标。

## 5. 大浴场撤离点注意事项

官方地图工具转录显示 Brakkesh 有 Hammam Lever Extraction Point，需拉动两个拉杆；这是撤离机制，不是资源容器或密码门。旧攻略关于拉杆具体位置、计时与路线可能属于旧布局，尤其 Brakkesh 2.0 后应重新核对。NOVA 暂只保留“存在浴场拉杆撤离机制”的来源线索，不导入旧版拉杆坐标。

## 6. 当前待核验

1. 在 S12 当前对局确认 VIP 室和餐厅的门、楼层、内部布局。
2. 对照当前交互地图筛选 Grand Hammam，逐个登记所有普通资源 marker。
3. 在当日对局确认密码门是否仍在北侧、门外具体地标和通行路线；只保存位置，不保存密码。
4. 核对浴场双拉杆撤离机制当前触发方式与位置。
5. 获取可读 marker 原始 ID 或截图后，再将点位投影到 NOVA 底图；未获得原始数据前不伪造 x/y。

## 来源

- TH.gl Brakkesh keycard guide：Old Bath VIP Room（红卡）和 Old Bath Diner（紫卡），各 1 个地图门点。
- TH.gl keycard database：Old Bath VIP Room、Old Bath Diner 各自的卡片详情与区域归属。
- GameWith，2026-11-03：旧浴场餐厅南侧二楼、VIP 室北侧三楼的社区方位/楼层线索；未确认 S12。
- Delta Force Items Database，来源日期 2026-12-15：Brakkesh 当日密码门位置为大浴场北侧；当天密码不保存。
- SenseOS 官方互动地图转录：Brakkesh 普通 471 个资源容器标记、28 类；Grand Hammam 为可筛选区域；浴场拉杆撤离点需要两个拉杆。
- TimeSaver Brakkesh 2.0 guide，2026-11-17：S12 巴别塔重做背景；提醒旧地图细节需要核验。

## Web source URLs

- https://deltaforce.th.gl/guides/all-brakkesh-keycards
- https://deltaforce.th.gl/db/keycards/item_15050400005
- https://deltaforce.th.gl/db/keycards/item_15050400010
- https://gamewith.jp/deltaforce/561418
- https://deltaforceitems.com/daily-passwords/
- https://senseos.gg/wiki/delta-force/interactive-map/
- https://timesaver.gg/blog/delta-force-brakkesh-map-loot-extraction-guide
