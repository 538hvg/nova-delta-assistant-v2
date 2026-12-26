# 三张地图旧层级数据交叉核查（2026-12-15）

## 目的与结论

本文件把可读的官方地图工具转录数据按容器类别拆开，作为历史基线/核查清单，供后续与 S12 当前地图逐点比对。**不是 S12 当前点位清单，不得直接导入正式雷达坐标层或当前路线规划。**

SenseOS 对官方 Level Infinite 地图工具的转录注明读取日期为 2026-11-05，且点位位置仍属于 Genesis 赛季；Layali Grove 2.0、Space City 2.0 等后续改动可能未反映。Brakkesh 2.0 又在 S12 重做 Babel 与 Central Command。来源能给出类别数量和区域名，但不等于当前客户端坐标。

## A. 长弓溪谷（旧称 Layali Grove）历史类别基线

四个版本总量：Easy 414、Easy + Plane Crash 409、Normal 418、Normal + Plane Crash 413。四种版本均列 22 个出生点、8 个撤离点、2 个 Boss。

类别数量（Easy / Easy+坠机 / Normal / Normal+坠机）：

| 类别 | Easy | Easy+坠机 | Normal | Normal+坠机 |
|---|---:|---:|---:|---:|
| Safe | 8 | 8 | 8 | 8 |
| Small Safe | 10 | 10 | 10 | 10 |
| Server | 12 | 12 | 12 | 12 |
| Computer | 16 | 16 | 16 | 16 |
| Computer Case | 16 | 17 | 16 | 17 |
| Weapon Crate | 2 | 2 | 2 | 2 |
| Large Weapon Crate | 17 | 16 | 17 | 16 |
| Ammo Crate | 19 | 16 | 19 | 16 |
| Tool Cabinet | 13 | 12 | 13 | 12 |
| Large Toolbox | 27 | 28 | 27 | 28 |
| Piece of Clothing (Lab Coat) | 13 | 14 | 13 | 14 |
| Piece of Clothing | 18 | 18 | 19 | 19 |
| Med Kit | 17 | 18 | 17 | 18 |
| Pile of Medical Supplies | 8 | 9 | 11 | 12 |
| Travel Bag | 17 | 15 | 17 | 15 |
| Briefcase | 19 | 22 | 19 | 22 |
| Locker | 17 | 17 | 17 | 17 |
| Premium Storage Box | 4 | 4 | 4 | 4 |
| Drawer | 2 | 2 | 2 | 2 |
| Climbing Bag | 8 | 5 | 8 | 5 |
| Courier Carton | 32 | 32 | 32 | 32 |
| Flight Case | 9 | 9 | 9 | 9 |
| Trash Can | 8 | 8 | 8 | 8 |
| Cement Truck | 5 | 5 | 5 | 5 |
| Field Supply Box | 19 | 15 | 19 | 15 |
| Bird Nest | 46 | 46 | 46 | 46 |
| Hidden Stash | 14 | 14 | 14 | 14 |
| Premium Suitcase | 18 | 19 | 18 | 19 |

旧来源区域名：Storage Center、Gharbi Building、Substation、Haavk WSR Lab、Cargo Havoc、Manor House、Small Train Station、Checkpoint、Desert Trails Farm、Ghurab Desolation、Blue Wharf、Transnova Station、Sparkling Empress Hotel、Aminya Village。

**S12状态：待重建。** 2026-11-07的2.0改动涉及河道、出生点、边界、掩体与火车撤离；旧类别计数只能提示逐类检查什么，不能用作当前地图总量。坠机/森林火灾等分支也要独立版本化，不能把分支差异混成常驻点位。

## B. 航天基地（Space City）历史类别基线

来源为 Genesis 赛季官方地图工具转录：Normal 239 容器、9 出生点；Hard 294 容器、9 出生点、3 撤离点。旧转录列出的区域名：Dormitory Area、Central Command Zone、Central Command Bridge、Industrial Zone、Water Tank Station、Centrifuge Facility、Buoyancy Lab、Test Range、Black Chamber、CEO Office、Central Garden、Horizontal Test Track、Launch Area。

类别数量（Normal / Hard）：

| 类别 | Normal | Hard |
|---|---:|---:|
| Safe | 8 | 8 |
| Small Safe | 4 | 6 |
| Server | 6 | 8 |
| Computer | 3 | 3 |
| Computer Bag | 6 | 6 |
| Computer Case | 10 | 16 |
| Weapon Crate | 4 | 4 |
| Large Weapon Crate | 13 | 15 |
| Ammo Crate | 13 | 15 |
| Tool Cabinet | 7 | 9 |
| Large Toolbox | 17 | 24 |
| Piece of Clothing (Lab Coat) | 13 | 14 |
| Piece of Clothing | 20 | 21 |
| Med Kit | 8 | 13 |
| Pile of Medical Supplies | 7 | 8 |
| Travel Bag | 10 | 10 |
| Briefcase | 6 | 8 |
| Locker | 8 | 8 |
| Premium Storage Box | 10 | 12 |
| Drawer | 14 | 18 |
| Climbing Bag | 4 | 7 |
| Courier Carton | 17 | 17 |
| Flight Case | 8 | 11 |
| Trash Can | 5 | 5 |
| Field Supply Box | 8 | 8 |
| Bird Nest | 3 | 4 |
| Hidden Stash | 4 | 6 |
| Premium Suitcase | 3 | 10 |

旧撤离类别：Hard 的 Rocket Task Extraction、Test Track Bagless Extraction、Helicopter Lever Extraction；不能把旧版本撤离状态直接套用到当前模式。另有 2026-09-05官方改动：15分钟后在 Black Chamber 或 Buoyancy Lab出现第三个开关点，任意拉动其中两个开启直升机撤离；Test Range开关位置调整，Centrifuge Facility与Dock掩体改变，Squad Desmoulins增加专属电梯与撤离点。需核实 CN 客户端和当前模式。

**S12状态：旧类别清单，不是当前坐标层。** S12 航天基地已有 2.0/位置变化相关更新；必须重新校准区域和容器位置，旧数量仅作漏项检查。逐层数据不能作为当前总资源点位。

## C. 巴克什（Brakkesh）历史类别基线

Genesis 赛季官方地图工具转录：Easy 445 容器、Normal 471 容器；两种版本均列 11 出生点、3 撤离点。旧区域名：Ahsarah Camp、Royal Museum、Cherry Town、Brakkesh Market、Azure Town、Brakkesh Grand Hammam、Blue River Hotel、Parking Lot、Athanya Ruins。

类别数量（Easy / Normal）：

| 类别 | Easy | Normal |
|---|---:|---:|
| Safe | 11 | 19 |
| Small Safe | 13 | 22 |
| Server | 4 | 4 |
| Computer | 7 | 7 |
| Computer Bag | 5 | 5 |
| Computer Case | 11 | 11 |
| Weapon Crate | 5 | 6 |
| Large Weapon Crate | 18 | 18 |
| Ammo Crate | 18 | 18 |
| Tool Cabinet | 15 | 15 |
| Large Toolbox | 34 | 34 |
| Piece of Clothing (Lab Coat) | 11 | 11 |
| Piece of Clothing | 15 | 15 |
| Med Kit | 15 | 15 |
| Pile of Medical Supplies | 9 | 10 |
| Travel Bag | 47 | 47 |
| Briefcase | 22 | 24 |
| Locker | 15 | 15 |
| Premium Storage Box | 19 | 20 |
| Drawer | 15 | 15 |
| Climbing Bag | 16 | 18 |
| Courier Carton | 43 | 43 |
| Flight Case | 7 | 7 |
| Trash Can | 6 | 6 |
| Field Supply Box | 16 | 16 |
| Bird Nest | 12 | 12 |
| Hidden Stash | 12 | 12 |
| Premium Suitcase | 24 | 26 |

旧撤离：Road to the Grove（无背包条件）、Hammam Lever、Outside New Tower of Babel Lever。旧出生点编号：East 108/201/202/203/205/207/208；West 101/102/103/104。均需 S12 客户端复核。

**S12状态：强制隔离旧点位。** Brakkesh 2.0重做 New Tower of Babel 与 Central Command Zone。2026-11-12攻略明确提示塔区与撤离细节来自 S11 测试服，不能作为 2.0 现状。当前可把类别数量作为审计清单，但不导入旧塔楼安全箱、钥匙房、撤离点和出生点坐标。

## D. 数据库落地规则

1. 以上三张图数据统一标记为 historical_reference，来源版本为 Genesis/legacy_official_map_transcription。
2. 每条容器类别记录保留 map_variant、difficulty、source_count、source_date、verification_status；禁止直接覆盖 S12 current 表。
3. 地图重做后，必须逐点校准：容器类别、坐标、楼层、可达路径、模式/难度、是否固定/随机。
4. “总容器数”与类别数量求和出现差异时，保留原始来源值并单独记差异，不自行修正。
5. 坐标缺失时保持 null/未映射；不可从区域文字、截图缩略图或计数反推坐标。
6. 不包含协议箱、黄金鸟窝奖励链、物资价格或背包估价功能。

## Sources

- SenseOS, Delta Force Interactive Map, read 2026-11-05; explicitly says marker positions are Genesis-season and later reworks may not be reflected: https://senseos.gg/wiki/delta-force/interactive-map/
- SenseOS, Delta Force Maps, checked 2026-11-15; records later Space City and Brakkesh changes: https://senseos.gg/wiki/delta-force/maps/
- Gamermir, Brakkesh 2.0 guide, published 2026-11-12; says Babel and Central Command were reworked and tower/extract details derive from S11 test server: https://www.gamermir.com/delta-force/articles/delta-force-brakkesh-2-0-map
- THGL interactive map index, last updated 2026-12-10; counts locations across maps but not a current container-coordinate export: https://deltaforce.th.gl/
