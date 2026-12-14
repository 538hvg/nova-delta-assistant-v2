# 巴克什 2.0 当前版本核对与旧点位隔离（2026-12-15）

## 本轮结论

S12「极光/Aurora」自 2026-11-10 上线后，巴克什进入 Brakkesh 2.0：
- 新巴别塔区域完全重做。
- 中央指挥区布局调整。
- 控制室入口变化、上层更早开放、两翼之间新增封闭通道。
- 新增 Ahsarah / Haavk 阵营冲突玩法。
官方 S12 更新说明确认巴克什有重大地图更新；第三方对 2.0 的结构细节进一步整理，但具体逐点坐标仍需客户端校准。

## A. 当前版可确认的结构信息

| 项目 | 当前可确认信息 | 可信度/处理 |
|---|---|---|
| 版本 | S12 Aurora / Brakkesh 2.0，2026-11-10起 | 官方版本信息；current |
| New Tower of Babel | 已重做 | 官方确认；旧楼层图全部隔离 |
| Central Command Zone | 布局已调整 | 官方确认；旧区域点位隔离 |
| 控制室入口 | 后门/入口方案变化 | 开发日志的二手整理；待客户端验证 |
| 上层通行 | 上层更早开放 | 开发日志的二手整理；待客户端验证 |
| 两翼连接 | 新增封闭通道 | 开发日志的二手整理；待客户端验证 |
| Babel 两翼 | 海洋侧与医疗侧视觉区分 | 开发日志的二手整理；可作识别线索，不作坐标 |
| 阵营玩法 | Haavk Corp 与 Ahsarah Guard | 当前赛季玩法；活动时效需单独标记 |

## B. 当前区域索引（只作名称检索，不是坐标）

社区地图数据整理出以下区域，可用于雷达区域筛选词典；其中 Babel 内部已重做，俯视图不可当作楼层平面图。

| 区域 | 大致方位/描述 | 当前处理 |
|---|---|---|
| Brakkesh Grand Hammam | 北部中央，三层浴场 | 外部区域索引；室内逐点待校准 |
| Azure Town | 东北角居民区 | 区域索引 |
| Cherry Town | 西北居民区 | 区域索引 |
| Blue River Hotel | 西侧酒店，两个室内楼层 | 区域索引；楼层细节待校准 |
| Parking Lot | 中北部停车区域 | 区域索引 |
| Brakkesh Market | 中北部市场 | 区域索引 |
| Ahsarah Camp | 东侧军事营地 | 区域索引 |
| Royal Museum | 地图中央，含地下层 | 区域索引；地下点位待校准 |
| Helipad Area | 西南侧围墙区域 | 区域索引 |
| Loading Area | 西南侧、Babel以西 | 区域索引 |
| Water Storage Area | 东南侧水罐/码头附近 | 区域索引 |
| New Tower of Babel | 南侧海岸塔楼群 | 2.0重做区；旧内部坐标禁用 |

## C. 钥匙卡/房间线索：保留候选，不宣称当前坐标有效

社区数据库列出 18 张地图钥匙卡，其中 17 张用于房间，1 张为 New Tower of Babel Power Supply Access Card（用于打开 Babel Access Gate）。总计 34 道锁门，但“一张卡对应一个房间标记”不等于“只开一道门”。

### 旧/社区钥匙房名录

| 区域 | 房间/门名称 | 数量 | S12状态 |
|---|---|---:|---|
| New Tower of Babel | CEO Conference Room | 1 | 2.0重做区，坐标与房间结构待核 |
| New Tower of Babel | Biological Data Server Room | 1 | 2.0重做区，待核 |
| New Tower of Babel | Interrogation Room No.1 | 1 | 2.0重做区，待核 |
| New Tower of Babel | Ocean Monitoring Hall | 1 | 2.0重做区，待核 |
| New Tower of Babel | Relink Implantation Surgery Room | 1 | 2.0重做区，待核 |
| New Tower of Babel | Medical Conference Room | 1 | 2.0重做区，待核 |
| New Tower of Babel | Outpatient Room | 1 | 2.0重做区，待核 |
| New Tower of Babel | Power Supply Access Gate | 1 | 2.0重做区，门/卡用途待客户端复核 |
| Royal Museum | Museum Exhibition Suite | 1 | 社区点位，待核 |
| Royal Museum | Museum Abandoned Exhibition Hall | 1 | 社区点位，待核 |
| Royal Museum | Museum Surveillance Room | 1 | 社区点位，待核 |
| Blue River Hotel | Hotel Dining Room | 1 | 社区点位，待核 |
| Blue River Hotel | Hotel Staff Break Room | 1 | 社区点位，待核 |
| Grand Hammam | Old Bath VIP Room | 1 | 社区点位，待核 |
| Grand Hammam | Old Bath Diner | 1 | 社区点位，待核 |
| Underground Vault | Underground Vault Storage | 1 | 社区点位，待核 |
| West Town | West Town Residential Bedroom | 1 | 社区点位，待核 |
| East Town | East Town Residential Bedroom | 1 | 社区点位，待核 |

注意：上表是社区数据库/攻略名录的候选线索，不是当前版本逐门验收清单。Babel 的 8 张卡/门线索属于重做区，必须逐个在 S12 客户端复核；不可直接把旧坐标或旧楼层号写入正式图层。其余区域的房间也不能因为不在 Babel 就自动视为未变更。

## D. 当前地图数量口径

- THGL 2026-12-10 首页：Brakkesh 71 locations。这是地图全部位置条目，不等于 71 个容器，也不能作为资源容器总数。
- 旧官方互动地图转录（Genesis 赛季）：Easy 445、Normal 471 个容器标记，28 类；另有 11 个出生点、3 个撤离点。该来源明确说明标记位置属于 Genesis 赛季。
- Delta Force Database 的 Brakkesh 当前页面显示 0 markers / 0 categories，说明该数据源尚未提供可用 Brakkesh 点位，不能把 0 理解为游戏内没有资源点。
- 因此当前 S12 Brakkesh 资源容器总量：未验证。正式数据库不填入 445/471 作为 current count。

## E. 当前撤离/出生点处理

旧官方地图转录列出的出生点：East 108、201、202、203、205、207、208；West 101、102、103、104。旧撤离：Road to the Grove、Hammam Lever、Outside New Tower of Babel Lever。它们均为 Genesis 旧标记，特别是 Babel 撤离与楼层结构已受 2.0 重做影响。

正式雷达规则：
1. 旧出生/撤离点统一标记 historical_reference，不得作为当前导航目标。
2. 新出生点、撤离点必须以当前 S12 客户端截图或可靠当前地图数据逐个校准后再启用。
3. 撤离条件、可用难度、是否背包限制、开关/倒计时都作为独立字段，不从旧攻略继承。
4. 当前未取得可验证坐标的点，坐标保持 null，不用区域描述推算。

## F. 物资点与红色物资策略

- 当前可确认的社区攻略指出高价值物资主要集中在室内与锁门房间；这是区域优先级线索，不是红色物资保证刷新。
- 直升机 Boss 的坠毁 Flight Case 属于动态事件容器候选；坠毁位置随击落地点变化，不能标成固定坐标。
- 普通红色物资的随机候选区域与地图专属红色物资必须分开。未找到当前赛季可靠证据前，不将任何物品写成巴克什地图特产固定刷新。
- 用户要求排除协议箱与黄金鸟窝奖励链；本文件不收录这些机制。

## G. 下一步逐点采集清单

1. 当前 S12 客户端核对 12 个区域边界，先完成 Babel、Central Command Zone、Royal Museum、Grand Hammam。
2. 逐楼层核验 Babel 两翼入口、封闭通道、楼梯/电梯/上下层连通；不复用旧 Babel 楼层图。
3. 逐张检查 18 张钥匙卡与 17 个房间用途，确认门是否仍在、是否改名、是否新增多门开启关系。
4. 重新记录出生点、撤离点和触发条件。
5. 每个资源容器逐点记录：容器类别、坐标、楼层、区域、模式/难度、固定/随机、是否锁门、是否事件动态点、证据来源、验证日期。
6. 用 THGL 71 个全部位置条目作“待核对对象集合”的入口，不把其数字当容器数量；若可访问逐点地图数据，再导出 marker ID 和坐标。
7. 在 S12 客户端完成前，当前版点位仍标记为 unverified。

## Sources

- Official Garena S12 Aurora patch notes, 2026-11-10, confirms major Brakkesh map update: https://deltaforce.garena.com/en/news/announcement/GWPGVY
- Gamermir, Brakkesh 2.0, 2026-11-12; clearly flags old tower/extract layout as Season 11 private-test material: https://www.gamermir.com/delta-force/articles/delta-force-brakkesh-2-0-map
- TimeSaver, Brakkesh 2.0 and keycard rooms, updated 2026-11-17; community room pins and 18-keycard/34-door data, with explicit warning that Babel pins may predate rework: https://timesaver.gg/blog/delta-force-brakkesh-map-loot-extraction-guide
- THGL interactive map index, 2026-12-10; Brakkesh 71 all-location entries, not a loot-container count: https://deltaforce.th.gl/
- SenseOS transcription of Level Infinite official map tool, read 2026-11-05; Genesis marker-position caveat and old Brakkesh counts: https://senseos.gg/wiki/delta-force/interactive-map/
