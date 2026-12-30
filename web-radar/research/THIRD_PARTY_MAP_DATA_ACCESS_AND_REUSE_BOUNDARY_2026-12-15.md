# 第三方地图逐点数据可访问性与复用边界（2026-12-15）

## 本轮关键发现

### 1. DFCarry：坐标可见，但尚无公开批量导出证据

DFCarry 地图工具页面明确说明：
- 可点击图标查看拾取条件和 X/Y 坐标；
- 页面自述坐标持续更新、跟随最新赛季；
- 坐标/地图图像/图标归因于 Delta Force community map data。

本轮打开嵌入地图后，网页可读层只暴露地图、筛选器、搜索框和 X/Y 空值占位。没有拿到公开的 CSV/JSON 下载入口，也没有获得逐点坐标响应。因此：
- 可作为人工逐点核验来源；
- 不能声称已经批量抓取；
- 不得将页面坐标描述为已导入 NOVA；
- 若未来手动读取单点，需记录页面、地图、筛选条件、点名、类别、X/Y、楼层（如有）和采集日期，并遵守来源条款。

### 2. DF3dMapTool：六图 POI / 楼层 / 2D 坐标功能齐全，但明确禁止未经许可提取资产

公开仓库 README 显示该工具包含六图（零号大坝、长弓溪谷、巴克什、潮汐监狱、AZ3、航天基地）、POI 分类与楼层筛选、2D 俯视图和世界坐标/像素双向投影。
但其地图数据包使用 DMAP 加密容器；仓库声明地图数据仅供程序内查看，并明确写明未经许可禁止复制、再分发或在程序外提取资产。

因此本项目不破解、不绕过加密、不提取其 DMAP/GLB/POI 数据，不将其数据包或坐标复制进 NOVA。可将其作为人工视觉交叉核验参考，且不能假定其数据与 S12 国服完全一致。该工具 README 还说明移动端触屏适配不在范围内，不能直接视为 NOVA 手机雷达前端。

### 3. TH.GL：公开互动地图覆盖范围广，但总数口径仍需拆解

TH.GL 工具页当前自述互动地图包含 12 张地图、1,327 个地点，并支持筛选、已发现标记和自定义路线。此前搜索摘要曾出现 484 个 POI 的更新口径；不同页面/索引数字不能直接比较，可能存在地图范围、地点类型或缓存时间差异。
本轮没有导出 TH.GL 的单点坐标，也没有证明其公开数据许可允许批量复制到第三方项目。故仅作为在线人工核验来源，不自动搬运其数据库。

## 对 NOVA 的实际决策

1. **首选：自有数据录入流程。** 对用户提供的地图截图/图层逐点数字化，保留原图、地图、楼层、类别、坐标基准和置信度。
2. **辅助：DFCarry / TH.GL / DF3dMapTool 页面人工交叉检查。** 只有在能清楚看到单个标记及其坐标、且来源许可允许时，才录入单点。
3. **禁止：** 破解或绕过第三方加密数据包；未经许可批量复制第三方资产/坐标；把静态地图点位伪装成每局动态刷新或实时玩家位置。
4. **数据字段最低要求：** map_id、mode、floor_id、poi_id、poi_name、category、x、y、coordinate_system、source_url、source_capture_date、verification_status、confidence、notes。
5. **状态标签：** verified_in_game、verified_source、cross_checked、unverified、legacy_quarantined。无 X/Y 时不创建可导航点。

## 本轮确认 / 未确认

- 已确认 DFCarry 页面支持单点 X/Y 展示，但未确认批量导出。
- 已确认 DF3dMapTool 有六图 POI/楼层/投影能力；同时确认其作者明确禁止未经许可提取与再分发数据资产。
- 已确认 TH.GL 工具页当前自述 12 图 1,327 个地点；未确认该数量与先前 484 POI 的统计口径一致。
- 本轮未获得任何新的可验证巴克什 X/Y 坐标；没有新增正式点位数据。

## Sources

- DFCarry map: https://dfcarry.com/map
- DFCarry embedded map: https://dfcarry.com/map-tool/map.html?embed=1&lang=en
- DF3dMapTool repository: https://github.com/MapleEve/DF3dMapTool
- TH.GL Delta Force tools: https://www.th.gl/zh-CN/apps/delta-force
- TH.GL update log: https://deltaforce.th.gl/zh-CN
