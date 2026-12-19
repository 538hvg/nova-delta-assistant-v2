# NOVA 六图资源并行研究：12月地图数据源更新批次（2026-12-15）

## 本批新增来源与重要结论

本批重点检查了 DFLoadout 互动地图在 2026-12-03 至 2026-12-09 的地图重建与点位更新，并补充潮汐监狱、AZ3可见资源图层。它是第三方地图数据，不等同于国服官方坐标或当前对局必刷保证；正式导入前仍需核对国服客户端、模式和底图。

来源：
- DFLoadout AZ3普通地图及更新日志：https://dfloadout.gg/en/ban-do/az3
- DFLoadout 潮汐监狱地图：https://dfloadout.gg/en/ban-do/nguc-giam-thuy-trieu
- DFLoadout地图索引：https://dfloadout.gg/zh/ban-do
- Delta Game Hub六图地图索引：https://www.deltagamehub.com/maps
- 官方S12版本说明（全球服公告，不能替代国服版本核验）：https://store.steampowered.com/news/app/2507950/view/676261964507253470?l=japanese

## 1. 12月地图源变更（影响全部地图）

DFLoadout更新日志显示：
- 2026-12-03：重建地图，增加室内楼层、点位列表、辐射区域、门卡锁房和当日密码房链接；新增潮汐监狱与AZ3地图。
- 2026-12-05：重新校准标记并重组建筑楼层；增加航天基地“断桥”事件分支、长弓“森林火灾+坠机”事件分支；移除巴克什Hard、潮汐监狱Easy、AZ3 Hard三个旧变体。
- 2026-12-09：增加潮汐监狱1F-4F室内实时位置；巴克什皇家博物馆室内楼层实时位置；航天基地断桥和中控大楼实时位置；长弓不同事件分支及多层建筑楼层位置；AZ3室内楼层实时位置。
- 零号大坝室内楼层实时位置也在同一更新日志中确认。
- 实时定位依赖屏幕上可见的小地图；小地图无信号或关闭时会停留在最后一次识别位置，不能把旧位置当成持续实时坐标。

数据解释：
1. 这些是第三方地图工具的功能/数据更新记录，不是游戏官方对每个物资点坐标的认证。
2. “移除变体”是该工具的版本/数据范围变更，不足以单独证明国服也没有对应难度；NOVA仍须按国服当前模式列表确认。
3. 六图的楼层和实时定位现在有了较新的共同参照，但不代表六图所有资源点都已逐点复核。

## 2. 潮汐监狱：补充可见图层清单

DFLoadout当前页面显示Hard变体、28类资源图层，全部图层合计标记如下（原页面英文类别保留以免误译合并）：

| 类别 | 标记数 |
|---|---:|
| Safe | 15 |
| Hidden Stash | 5 |
| Drawer | 20 |
| Locker | 7 |
| Large Toolbox | 21 |
| Computer | 8 |
| Computer Bag | 7 |
| Computer Case | 17 |
| Climbing Bag | 23 |
| Large Weapon Crate | 17 |
| Ammo Crate | 16 |
| Server | 11 |
| Premium Storage Box | 25 |
| Tool Cabinet | 29 |
| Premium Suitcase | 26 |
| Flight Case | 10 |
| Courier Carton | 47 |
| Travel Bag | 28 |
| Bird Nest | 10 |
| Briefcase | 22 |
| DF Clam | 31 |
| Toilet | 20 |
| Weapon Crates | 5 |
| Small Safe | 25 |
| Piece of Clothing | 26 |
| Med Kit | 11 |
| Pile of Medical Supplies | 7 |
| Field Supply Box | 15 |

同页还显示：
- 插入点14个标记。
- 撤离图层：Lever Extraction Point（Pull 2 Levers）3、Drop-Bag Extraction Point 1、Delayed Extraction Point 1；页面合计显示3/3个撤离图层开启。
- 楼层筛选：全图、1F、2F、3F、4F。
- 区域快速定位项包括卸货区、东西侧上层入口、电梯井、行政区、医疗实验区、禁闭区、牢区、施工区、潮汐控制室、东岛、东西检查站、水库区、放风区、水动力排水区。

重要限制：
- 页面标题标注Hard；国服模式名称和适用难度仍待核验。
- 28类图层数是地图标记数，不是单局刷新数，也不表示每个容器一定有物资。
- DF Clam、Toilet等类别先作为来源原始分类保留，不能擅自并入普通容器类别。
- 14个插入点与既有其他来源9个出生点的差异，必须保留来源/版本/模式字段，不取平均、不拼接。
- 撤离图层数量是类别图层数，不是撤离点总数；单个图层可能包含多个点。

## 3. AZ3核电站：补充普通变体图层

DFLoadout AZ3普通变体页面显示：
- 60类资源图层。
- 14个插入点标记。
- 撤离图层：Regular Extraction Point 4、Paid Extraction Point 1、Conditional Extraction Point: Unequip Backpack 3、Chance to activate the extraction point 2。
- 门卡锁房图层：AZ3 Passkey 23。
- 清洁室/洗消相关工具图层：Cleaning Room 16。
- 楼层选择：反应堆1F/2F/3F；老科学院1F/2F；压水堆1F/2F。
- 辐射区选项：Off、Random、East、West；页面写明每局东/西各50%，但范围未验证，页面仅显示中心区域。

页面显示的普通变体60类资源标记：
- Emergency Bay 2；SF Stack 1；Fuel Storage Tank 1；Industrial Metal Storage Box 29；Nuclear Fuel Backpack 32；ReactorBase 1；Stellarator Control Column 1；TokamakPanel 1；Wastewater Purifier 1；
- Safe 6；Hidden Stash 35；Drawer 20；Locker 31；Large Toolbox 31；Computer 6；Computer Bag 10；Computer Case 33；Climbing Bag 5；Large Weapon Crate 18；Ammo Crate 19；Server 19；Premium Storage Box 11；Tool Cabinet 51；Premium Suitcase 11；Flight Case 3；Courier Carton 82；Trash Can 21；Travel Bag 46；Bird Nest 18；Cement Truck 8；Briefcase 17；Weapon Crates 3；Small Safe 4；Piece of Clothing 20；Med Kit 3；Pile of Medical Supplies 14；Field Supply Box 19；Insulated Medicine Box 16；Radiation Waste Bin 10；Radioactive Storage Box 11；Shielding Box 17；Waste Bin 3；Protective Suit 7；
- 污染区专属图层：Piece of Clothing 3；Drawer 3；Courier Carton 38；Safe 43；Industrial Metal Storage Box 8；Large Toolbox 1；Premium Storage Box 9；Travel Bag 14；Small Safe 9；Server 8；Radioactive Storage Box 1；Computer Bag 1；Computer Case 17；Climbing Bag 7；Field Supply Box 1；Large Weapon Crate 1；Locker 30。

重要限制：
1. 该页面为AZ3普通变体，不是AZ3-超临界。污染区图层和辐射区选择必须作为该页面所标模式单独处理；不得把它们直接套到超临界。
2. 页面的“AZ3 Passkey 23”是锁房/密钥图层总标记，和既有社区攻略中“23处露天密钥候选位置”可能不是同一统计对象；不能直接视为相互验证。
3. 普通地图有14个插入点，与旧来源的出生点计数不同，须逐点核对来源模式与地图版本。
4. 辐射区每局50%东/50%西是该第三方页面的规则描述，未取得国服实测前标记为外部来源待验证。
5. 60类资源图层是类别数量，不是60个点；各类后面的数字才是该页面报告的标记数。污染区子类需与普通图层分开，避免重复统计。

## 4. 对六图并行研究台账的调整

- 六图均进入“12月室内楼层与实时位置可用性”核查，不再把楼层资料只当作AZ3/潮汐监狱的特殊需求。
- 潮汐监狱新增一套28类资源图层基线，待与其他地图源、国服模式逐类比对。
- AZ3新增普通变体的60类图层清单；普通/超临界严格隔离。
- 长弓溪谷的渔村/坠机旧统计仍标记为S11前基线；新出现的森林火灾/坠机组合需要单独建立事件分支，不把旧数量沿用。
- 航天基地断桥分支需与普通中控区域分开核对；皇家博物馆楼层实时定位只适用于巴克什当前地图结构，不能沿用旧巴别塔坐标。
- 旧地图来源与12月新地图源出现数量差异时，按“来源版本/模式/图层定义/地图覆盖范围”拆开，不取平均数。

## 5. 本批尚未完成的验证

- 六图所有类别的逐点坐标尚未导出或逐点映射。
- 当前国服每个地图模式的名称、难度和事件分支仍需客户端截图确认。
- 潮汐监狱14插入点、3个双拉闸撤离图层、1个丢包撤离图层和1个延迟撤离图层需逐点展开。
- AZ3普通变体的23个Passkey标记与既有22条文字候选的关系未确定；污染区资源点是否会在普通局出现，不能推断。
- 当前所有第三方容器点仍是地图标记，不是物品刷新概率或实际战利品保证。
