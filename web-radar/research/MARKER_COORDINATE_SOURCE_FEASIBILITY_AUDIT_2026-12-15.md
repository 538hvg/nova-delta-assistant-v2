# 逐点坐标来源可行性审计（2026-12-15）

## 本轮结论

本轮目标从“地图资源分类总数”转向“能否取得每个 marker 的独立坐标、类别与楼层”。

目前发现两个值得继续核验的公开地图来源：

1. **DFCarry Map Tool**：页面说明可点击图标查看 X/Y 坐标，并宣称地图坐标持续更新、采用最新赛季数据。网页文本抓取只能看到筛选器和空的 X/Y 占位，未能从静态页面提取逐点记录。因此它是强候选坐标来源，但本轮尚未导出任何点位。
2. **TH.GL Interactive Map / Points of Interest**：页面搜索索引在 2026-12-10 的更新摘要称覆盖六张地图，POI 指标出现 484；但打开的指南页面返回旧缓存内容，显示 2026-10-08、507 个 POI、10 个地图/楼层入口。两者数字与更新时间冲突，不能把 484 或 507 当作当前准确点位总数。其地图交互页面可能含逐点坐标，但当前可读文本没有暴露坐标数据。
3. **官方 PlayDeltaForce Map Tool**：可见地图选择仅零号大坝、长弓溪谷、航天基地、巴克什，并提供普通/机密/绝密难度与资源类别筛选；当前可读页面没有潮汐监狱和 AZ3 的入口，也没有直接导出的逐点坐标文本。官方工具适合做地图类别/官方标记交叉验证，不足以单独覆盖六图。
4. **SenseOS 对官方地图工具的转录**：可用于旧版本分类数量交叉核对，但其页面明确说明所转录地图位置属于 Genesis 赛季，且缺少潮汐监狱、AZ3；不可作为 S12 当前坐标依据。

## 来源冲突与使用规则

- TH.GL 2026-12-10 搜索摘要中的“484”与指南页面旧缓存“507 / 2026-10-08”冲突。保留为 source_conflict，待重新加载地图页或取得逐点列表后再定。
- DFCarry 声称坐标跟随最新赛季更新，但本轮未取得可核验的原始 marker JSON/CSV；暂记为 coordinate_source_candidate，不写入正式坐标库。
- 官方地图工具可见范围不足六图；不得把缺少的 Tide Prison / AZ3 当作“没有资源点”。
- 图层类别总数、POI 数、地图上的 marker 数、每局实际刷新的容器数是不同指标，不得混算。
- 逐点记录必须有原始来源、地图、难度/模式、类别、X/Y、楼层（如适用）、采集日期和核验状态。缺少坐标或楼层时留空并标记待核验，不得按文字方位猜坐标。
- 本项目只继续制作合规的静态地图资源/路线辅助。不会复用或接入公开仓库中以读取游戏进程、玩家/物品实时透视为目的的外挂采集链路。

## 本轮可确认的工作状态

- 已确认公开坐标地图来源的存在与其页面自述。
- 未取得任何可验证的 Brakkesh 单点坐标导出。
- 未将第三方点位写入正式地图数据。
- 下一步应优先检查 DFCarry/TH.GL 的公开地图交互数据是否可由页面正常导出，或使用用户提供的地图图层截图逐点人工数字化；导入前需要先建立来源与楼层字段，避免坐标错层。

## Sources

- DFCarry Map Tool: https://dfcarry.com/map
- DFCarry embedded map: https://dfcarry.com/map-tool/map.html?embed=1&lang=en
- TH.GL Points of Interest: https://deltaforce.th.gl/guides/Points%20of%20Interest?map=Brakkesh
- TH.GL Delta Force tools and 2026-12-10 changelog: https://www.th.gl/zh-CN/apps/delta-force
- Official map tool: https://www.playdeltaforce.com/act/mapswiki/
- SenseOS transcription: https://senseos.gg/wiki/delta-force/interactive-map/
