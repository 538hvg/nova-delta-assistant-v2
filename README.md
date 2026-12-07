# NOVA Delta Assistant V2

Android companion app for Delta Force Operations navigation.

## Implemented in the current development build

- Six map families: 零号大坝、长弓溪谷、航天基地、巴克什、潮汐监狱、AZ3 / 超临界.
- Draggable floating panel with collapse, expand, close, and live capture/OCR status.
- User-authorized Android MediaProjection capture.
- On-device Chinese ML Kit OCR, throttled to approximately one frame analysis per 1.2 seconds.
- OCR text evidence can identify a map name when the name appears in visible game UI.
- Conservative OCR scene labels: deployment, in-match, extraction, or unconfirmed.
- Region-name text candidates are shown only when the OCR actually contains those names; multiple matches remain candidates and are not treated as a confirmed player position.
- Region and extraction-condition text references for all six maps.
- Embedded community interactive map viewer, plus shortcuts to the official map tool.
- Dijkstra route planner that refuses unverified points and unverified connections.
- GitHub Actions build, unit tests, and debug APK artifact.

## Latest development changes — V2.55.0

- Added 34 time-limited Metal Gear Δ crossover cardboard-box candidate checks across five maps (Dam 6, Longbow 8, Brakkesh 6, Space City 6, AZ3 8); the event ends 2026-12-17. Tide Prison and Dam Night Ops are excluded; box drops are probabilistic, and all exact location entries are visibly marked NEEDS_VERIFICATION because public guides differ on some positions.
- Brakkesh includes seven older-season Babel Tower checks for the shared three-collectible pool (万金泪冠 / 纵横 / 天圆地方), all marked NEEDS_VERIFICATION for S12. Longbow Valley includes 15 S11 Ayul coffee-machine checks, 8 S11 fish-moon badge-scepter (鱼月徽权杖首) checks, and 15 S11 fish-moon scepter (鱼月权杖) leads; all 38 are marked NEEDS_VERIFICATION for S12.
- Seven S10-era AZ3 item leads are available as historical references but explicitly marked `NEEDS_VERIFICATION`, not as confirmed S12 drops.
- Verified imported route points and edges now require HTTPS provenance, map revision, and confidence metadata; a graph mixing map revisions is rejected.
- Explicit sample saving/JPEG encoding runs off the service main thread, and OCR shutdown defers bitmap/recognizer cleanup until an in-flight ML Kit task completes.

## Current limitations — this is not yet the finished automatic navigation product

- OCR is a first-stage screen-text recognizer, not a trained game HUD/minimap classifier.
- Random spawn-point recognition, minimap localization, high-value loot/red-item recognition, keycard recognition, and live turn-by-turn guidance are not complete.
- The built-in map catalog has region/extraction text references but **no verified map coordinates, map images, spawn points, loot coordinates, keycard coordinates, or walkable route edges**. A separate six-map text guide contains 261 item/room-level candidate checks; those entries are not coordinate nodes and cannot drive turn-by-turn routing.
- Region OCR results are candidates only. They do not prove the player's exact position.
- Extraction references are text-only; actual exit availability and conditions must be checked in the current match.
- The embedded community map viewer is an online reference, not a locally cached coordinate database. It opens each of the six current map pages directly and exposes their floor/layer filters.

## Data provenance

Region and extraction text references were transcribed from:
https://cn.nbtesportsclub.online/games/Delta/maps

Community interactive map reference:
https://dfloadout.gg/zh/ban-do

Official map tool:
https://www.playdeltaforce.com/events/mapswiki/ja/index.html

The app does not redistribute third-party map images or claim that text-only references are exact coordinates.

## Safety and accuracy

NOVA is an external companion. It does not inject into the game, read process memory, alter game files, automate combat, or provide hidden-information overlays. Screen capture requires Android system consent. Screen frames are processed locally; no frame-upload function is implemented. Only verified points and connections may be used by the route planner.

## Build

Requires JDK 17, Android SDK Platform 35, and Gradle 8.9.

Run: `gradle :app:testDebugUnitTest :app:assembleDebug --no-daemon`

A successful GitHub Actions run publishes the debug APK as the `NOVA-Delta-Assistant-debug` artifact.

## V2.8.0：小地图候选区域探测

- 屏幕帧在本机分析四角区域的圆形边缘与纹理差异，给出小地图 HUD 候选区域及视觉评分。
- 结果只代表候选裁剪区域，不代表玩家坐标、朝向或出生点；没有可靠候选时明确显示未发现。
- 当前尚未完成玩家箭头识别、地图配准和坐标定位。后续必须用真实游戏截图样本校准，不能把候选区域当作导航位置。
- 图像仅在用户授权的 MediaProjection 会话中处理，不上传。

## V2.9.0：小地图中心标记候选探测

- 在已检测的小地图候选区域中心附近，搜索紧凑的高亮连通形状。
- 对候选形状估算质心、外伸方向、面积与形状评分，并在悬浮窗显示候选证据。
- 方向角以屏幕坐标系计量（右方 0°、下方 90°）；它只是形状外伸方向，不等同于已确认的玩家朝向。
- 目前不提供玩家世界坐标、不声称已识别玩家箭头；误检需用真实游戏画面样本校准。

## V2.10.0：全屏九宫格小地图搜索

- 小地图候选搜索从四角扩展为全屏九宫格重叠区域，兼顾顶部、底部与屏幕中部 HUD 布局。
- 每帧仍仅对最高评分区域做候选输出；评分不是识别准确率，不能据此认定小地图或玩家位置。

## V2.11.0：多帧标记候选平滑

- 将最近最多 5 帧的候选位置与方向做短窗口平滑，减轻单帧噪声。
- 位置突变时重置跟踪；连续丢失候选后清空，避免长期保留过期位置。
- 该机制只稳定可见图像候选，不代表已确认玩家身份或世界坐标。

## V2.12.0：手动小地图区域校准

- 主界面新增小地图区域选择：自动、上/中/下 × 左/中/右九个区域。
- 设置保存在应用本地偏好中，屏幕识别服务启动时读取；运行中更改也会即时影响后续帧分析。
- 手动锁定区域可减少搜索范围，但若选择错误区域，识别器不会自动替用户猜测正确位置。


## V2.13.0：用户手动保存识别样本

- 悬浮窗新增“保存当前识别样本”按钮；只有用户主动点击时才保存最近一次分析帧。
- Android 10 及以上保存到系统相册的 Pictures/NOVA；Android 8–9 保存到应用专属 Pictures/NOVA 目录。
- 样本只在本机保存，不会自动采集归档、不上传服务器；停止采集或服务销毁时释放内存中的临时帧。
- 保存状态会显示在悬浮窗与诊断报告中，便于用户确认是否成功。
- 真实游戏画面样本仍需人工检查后才能用于校准；候选检测结果不会因此自动升级为已验证定位。


## V2.14.0：样本一键分享

- 新增“分享最近保存的样本”入口，使用 Android 系统分享面板发送用户此前手动保存的 JPEG。
- 仅分享最近一次明确保存的图片，不会在后台自动采集、保存或上传。
- Android 10 及以上通过 MediaStore 内容 URI 授权接收方只读访问；Android 8–9 保留本地保存，需用户自行从应用专属目录取出。
- 分享入口不会自动选择接收方；用户必须在系统分享面板中自行确认。


## V2.15.0：多目标顺路规划基础

- 新增独立的“地图特产大红”点位类别，与一般高价值物资、房卡和撤离点分开管理。
- 路线规划支持从一个起点勾选多个目标，并可选最终撤离点。
- 目标访问顺序在已核实路网内自动优化；目标数量不超过 12 个时使用精确子集动态规划，更多目标使用快速近似排序。
- 路线只经过 VERIFIED 点位与 VERIFIED 路线连接；没有完整路网时明确提示，不会用直线距离伪装可走路线。
- 物资刷新状态不参与规划：地图点代表“值得检查的位置”，是否实际刷出由玩家自行判断。
- 当前内置地图目录仍未导入真实点位坐标和道路连接，因此需要先完成公开地图数据整理与坐标/路网校准，功能才会生成可用实战路线。


## V2.35.0：悬浮窗直达路线工具与 AZ3 概率点拆分

- 悬浮窗新增“打开本地图路线/点位工具”，根据 OCR 识别或已选地图直接打开对应 DGH 容器路线参考页。
- AZ3 等离子切割机拆分为乏燃料处理厂、应急火电站和仿星器研究所 3 个概率检查位置，明确不保证刷新。

## V2.34.0：从目标清单直达容器路线工具

- 修正地图资料源模型的区域 URL 类型声明。
- 从多目标清单打开地图时，默认直达当前地图的官方容器路线/点位工具；仍可在页面顶部切换到 DFLoadout 或区域/撤离图。

## V2.33.0：三类地图资料源

- 六张地图均可在 DFLoadout 物资互动图、Delta Game Hub 官方容器区域工具、区域/出生/撤离参考之间切换。
- 零号大坝、长弓溪谷、巴克什和航天基地可直接打开对应容器路线判断器；潮汐监狱打开撤离容量参考；AZ3 打开三层社区分层地图。
- DGH 的出生侧区域排序基于区域锚点直线距离，不是安全步行路径；长弓旧物资数据明确标记为 S11 前基线。

## V2.52.0：检查清单资料来源可直接点击

- 多目标检查清单的来源 URL 改为可点击链接，能直接打开对应攻略核对具体位置与配图。
- 长清单放入可滚动区域，避免六图多目标和多个来源链接挤出对话框。

## V2.51.0：补入 AZ3 专属红珊瑚容器路线

- AZ3 新增“天然红珊瑚雕件”4 组容器型高价值检查区域：RBMK 主楼、辐射深坑、仿星地下研究室金卡房、老科学院三楼控制室。
- 明确标记为容器路线，不冒充露天固定刷新点；门卡、模式与实际掉落以当局为准。

## V2.50.0：补齐长弓专属大红线索（后续已扩充）

- 最初录入咖啡机两个有文字描述的位置和四条权杖河岸区域线索。
- V2.54.0 已将咖啡机扩充到 15 个酒店候选检查位、权杖扩充到 8 个有公开文字描述的候选检查位。
- 所有位置仍为文字级检查线索，不冒充精准坐标；物资刷新以当局为准。

## V2.49.0：修正多目标路线成本的单向与门禁判断

- 多目标路径总成本现在严格遵循道路方向，不会把单向连接反向计入。
- 默认忽略需要钥匙/门禁的连接；只有显式启用受限通行时才计入成本。
- 新增单向反向边、门禁平行边与显式授权三组回归测试。

## V2.48.0：防止悬浮窗文字污染 OCR 区域识别

- 区域识别和场景分类现在统一排除 NOVA 悬浮窗自身文字，尤其是“出生区域候选”与“具体出生编号”行。
- 防止悬浮窗已经显示某个区域后，OCR 又把自己的文字当成游戏内区域证据，造成循环误识别。
- 新增区域匹配与场景分类回归测试。

## V2.47.0：悬浮窗分开直达路线与特产大红地图

- 悬浮窗增加独立的“特产大红/露天刷红地图”按钮，按当前识别地图直达对应地图资源图层。
- 原路线参考入口改名为“出生点/物资路线参考”，两种资料源不再混在一个按钮里。

## V2.46.0：部署界面出生区域候选识别

- OCR 只有在识别到部署界面时，才会把可见地图区域文字列为“出生区域候选”。
- 多个区域文字会并列显示，不会擅自确定具体出生编号；非部署界面不显示出生候选。
- 诊断报告和悬浮窗同步显示候选，明确标注这是 OCR 区域线索，不是精确出生点坐标。

## V2.45.0：校正社区路线资料来源标注

- 将 Delta Game Hub 相关入口明确标为“物资路线参考”，不再误称为官方工具。
- 出生点距离序说明改为公开坐标锚点排序，明确不是实际步行路线。

## V2.44.0：外部地图浏览器回退与路线范围说明

- 地图资料页新增“浏览器打开”，当 WebView 内登录或功能受限时，可直接交给系统浏览器/对应应用打开当前地图页。
- 明确说明好游快爆资源采集路线主要覆盖突破素材与门卡，不宣称能自动规划所有特产大红；特产大红仍按专属点位清单逐项检查。
- 状态栏提示第三方登录/微信环境限制，避免把外部地图工具的功能范围说大。

## V2.43.0：悬浮窗显示点位性质与资料等级

- 多目标清单保存到悬浮窗时，同时携带点位类型与证据等级。
- 悬浮窗现在区分固定检查点、固定位置概率刷新、概率区域、容器路线和待核对资料，并显示多来源/单来源等级。
- 保留旧版本已保存清单的兼容解析，不会因为新增字段导致旧目标详情错位。

## V2.42.0：直达露天刷红与资源采集路线

- 地图参考入口和多目标清单按钮统一命名为“露天刷红/采集路线”。
- 打开所选地图对应的好游快爆资源图层，可查露天刷红、高价值资源、卡房、楼层，并使用页面提供的资源采集路线功能。
- 页面部分功能需要好游快爆账号或对应入口环境，NOVA 不代替第三方登录。

## V2.41.0：区分固定位置与概率刷新

- 新增“固定位置（概率刷新）”类型：明确表示家具/桌面/地面检查位置固定，但物品并非每局必出。
- S12 零号大坝等离子切割机、中子探测器，以及 AZ3 对应点位改用该类型；长弓溪谷的大范围高价值区域仍保留概率区域分类。
- 多目标清单同时显示固定位置性质与刷新概率，避免把“固定点位”误解成“固定出货”。

## V2.40.0：检查清单直达对应地图红点图层

- 在特产大红多目标检查清单中增加直达按钮，按当前地图自动打开对应的好游快爆地图页面与“高价值/露天刷红”资源图层。
- 修复地图资料页启动参数范围，允许通过 Intent 直接打开第 4 号资料源，不再被错误限制为前 3 种模式。

## V2.39.0：补入 S12 中子探测器与大坝切割机点位

- 零号大坝新增等离子切割机 4 个露天概率检查点：行政楼停车场东侧、坝顶滑索右侧、水泥厂办公室、丢包管道深处。
- 零号大坝新增中子探测器 4 个露天概率检查点；AZ3 新增 3 个对应检查点。
- 全部标记为概率刷新、非必出；来源与楼层说明随条目展示，坐标仍待底图逐点校准。

## V2.38.0：六地图专属刷红图层入口

- 每张地图增加好游快爆对应的独立资源地图页面：零号大坝、长弓溪谷、航天基地、巴克什、潮汐监狱、AZ3。
- 新增“露天刷红/高价值资源图”资料源入口，可直接查看刷红点、高价值资源、钥匙房、隐藏资源、撤离点、出生点与楼层/地下区域切换。
- 仅作为外部地图参考，不抓取或复制第三方点位资产；部分功能可能要求好游快爆登录，数据版本以其页面更新为准。

## V2.37.0：特产点位坐标校准防错

- 特产点位模型加入归一化 X/Y 与底图版本字段。
- 只有同时具备成对坐标、有效范围和底图版本的条目，才允许标记为 MAP_CALIBRATED。
- 当前未完成地图图像逐点校准的条目继续保持 TEXT_ONLY，不会因误标状态而进入精准导航。
- 新增坐标缺失、单轴坐标和缺少底图版本的校验测试。

## V2.36.0：接入六图分层点位参考源

- 地图资料页新增“六图分层点位总图”入口，打开云码库六图互动地图。
- 支持在外部地图资料中切换六张地图、难度、楼层与点位分类；不抓取或复制第三方地图资产。
- 页面状态明确提示：地图点位与楼层是外部参考，特产物资是否刷新仍以当局为准。

## V2.35.0：补齐长弓溪谷露天高价值检查位

- 长弓溪谷新增 13 组露天高价值检查位，覆盖哈夫克雷达站、变电站、阿米娅小镇、沙径牧场、坠机之地、皇后酒店、蓝港码头、荒废村庄与野区。
- 这批资料明确归类为“概率型高价值检查位”，不冒充地图专属特产大红，也不宣称必刷；坐标仍未校准。
- 新增测试防止长弓溪谷再次退化成只有房卡点的文字清单。

## V2.33.0：路线边支持单向通行与门禁条件

- 地图点位增加楼层字段，未标定时保持 UNKNOWN。
- 道路连接增加单向/双向属性、钥匙门禁条件与说明；默认寻路不会穿过未满足的门禁。
- 多目标路线成本计算同步遵循单向道路，避免把单向连接反向当作可走路线。
- 地图 JSON 导入兼容新增可选字段，旧版地图数据仍按双向、无门禁处理。
- 新增单向连接、门禁绕行与授权通行单元测试。

## V2.32.0：火箭燃料细化为 12 个检查点

- 航天基地火箭燃料从 4 个大区域拆分为 12 个独立检查点，覆盖组装室、打印室、中控楼、蓝室、黑室、浮力室深坑和离心机室。
- 采用 2026-11-18 的新攻略补充房间内物件参照与楼层提示；均标为单来源线索，不承诺每局刷新。
- 多选列表标题直接显示楼层与门禁条件，选点时更容易区分。

## V2.31.0：地图资料源状态与错误提示

- 长弓溪谷历史 S11 坐标警告只在打开长弓旧版参考页时显示，不再误导其他地图。
- 互动地图主页面加载失败时，状态栏会提示检查网络并重新选择资料源。

## V2.30.0：双地图资料源

- 互动地图增加两种资料源切换：DFLoadout 物资/容器/楼层图，以及 Delta Game Hub 区域/出生点/撤离参考图。
- 六张地图都有对应页面入口；AZ3 参考页提供反应堆分层底图和大量社区点位，但来源说明明确标注未实测通行路线。
- 长弓溪谷区域/撤离页明确标注为 S11 前历史坐标基线，2.0 后不可当作当前路线。
- 两个站点均在应用内 WebView 打开；外部非白名单链接仍交由系统浏览器处理。

## V2.29.0：悬浮窗目标详情与回退

- 保存到悬浮窗的目标现在包含具体检查说明、楼层和门禁条件，不再只显示区域名称。
- 悬浮窗可完成当前目标、前退一个目标或清空本局目标，显示进度与检查提示。
- 单条说明限制显示长度，避免长攻略撑满悬浮窗。

## V2.28.0：地图识别名称归一化

- 六张地图名称识别统一返回目录中的规范名称，修复 AZ3 被识别为“AZ3”或“超临界”后无法匹配本地地图目录的问题。
- 不再粗暴排除所有含“地图”字样的 OCR 行；改为使用 NOVA 前缀标记悬浮窗自己的地图文本，避免自我识别污染。
- 增加六张地图与别名识别单元测试。

## V2.27.0：本局多目标悬浮清单

- 在多目标清单中可将所选特产大红与房卡目标保存到悬浮窗。
- 悬浮窗显示当前目标、目标总数和完成进度；“下一个目标”推进检查进度，“清空本局目标”重置。
- 目标清单只记录玩家选中的检查点，不会误报物资已刷新，也不会伪称为自动路线导航。

## V2.26.0：清单与互动地图联动

- 多目标检查清单新增“打开互动地图”入口，直接跳转到当前所选地图，方便按楼层和物资图层核对清单位置。
- 六张地图均加入至少一条房卡目标的自动化覆盖测试。
- 互动地图状态提示明确说明可切换物资图层、楼层、出生点与撤离点。

## V2.25.0：六图房卡线索补齐

- 长弓溪谷新增检查站、蓝港码头、变电站、坠机变体、钻石皇后酒店等房卡线索，并标记事件变体差异。
- 巴克什新增大浴场、蓝汀旅馆、皇家博物馆、巴别塔等 7 个房卡点。
- 航天基地新增三号宿舍、离心机室、蓝室和总裁办公室等 5 个房卡点。
- 潮汐监狱新增行政楼、牢房区、西侧放风区和图书馆等 6 个房卡点。
- 这些点位来自公开攻略，旧版本线索明确标为单来源或待核对；每局是否刷新仍由游戏决定。

## V2.24.0：多目标纳入房卡点

- 目标手册升级为“特产大红 / 房卡”统一多选，能在同一张地图中同时勾选两类目标。
- 零号大坝新增游客中心、行政楼、变电站、水泥厂和军营的公开房卡刷新线索。
- AZ3 新增 6 个露天房卡刷新位置，覆盖乏燃料处理厂、老科学院、核心反应堆、压水堆与仿星器研究所。
- 多目标清单现在逐项显示位置类型、楼层、资料等级、门禁条件和来源链接。

## V2.23.0：全地图非洲之心点位拆分

- 零号大坝非洲之心拆分为经理室内 3 个独立检查点。
- 巴克什非洲之心拆分为大浴场、博物馆、地下金库、蓝汀旅馆、巴别塔与 RELINK 手术室等 8 条线索；不同攻略对总点位数存在差异，按单来源线索显示，不宣称完全核实。
- 航天基地非洲之心拆分为 8 个独立检查点；潮汐监狱拆分为 9 个独立检查点，加入楼层和门禁提示。
- 长弓溪谷继续明确标注：目前公开交叉来源未发现露天非洲之心固定点，主要按容器搜寻，不把未经核实的所谓固定点加入路线。

## V2.22.0：多目标检查清单与 AZ3 15 点拆分

- 特产大红手册支持一次勾选多个检查目标，生成同局多目标检查清单；清单不会冒充已计算的道路路线。
- AZ3 两种专属大红的 15 个公开露天点位拆成独立条目，补充入口、楼层、房间与物件地标。
- 航天基地卫星天线从笼统区域拆分为宿舍一楼、宿舍二楼、离心机一楼、浮力室二楼、水平试车场办公室和中心集市台阶等检查组。
- 点位详情显示楼层字段；仍未从底图校准坐标的条目不会进入路线图。

## V2.21.0：六图直达与专属大红点位细化

- 社区互动地图新增六张地图直达按钮；若已在主界面选择地图，会直接打开对应地图页面。
- 潮汐监狱海洋之泪拆分为 10 条独立检查线索；雷明顿打字机拆分为 8 条独立检查线索（供电房两张沙发分别列项）。
- 巴克什测距仪拆分为 10 条独立位置线索，补充楼层、房间入口与室内地标说明。
- 以上为公开攻略描述级点位；尚未从地图底图逐个标定像素坐标，因此仍不进入 VERIFIED 路线图，不会生成伪精确导航。
- DFLoadout 地图页面在 2026-12-05 更新了标记位置和室内楼层组织；NOVA 通过在线地图提供核对入口，不复制第三方地图底图数据。

## V2.18.0：烽火地带全地图特产大红手册

- 特产大红资料从航天基地单图扩展到六张地图：零号大坝、长弓溪谷、巴克什、航天基地、潮汐监狱、AZ3 核电站。
- 新增按地图筛选，再按物品和区域查看的统一入口。
- 当前资料覆盖非洲之心、测距仪、火箭燃料、卫星天线、海洋之泪、雷明顿打字机、浓缩铀样本、反应堆冷却核心、等离子切割机等。
- 每条资料标注证据等级：多来源参考、单来源线索、容器路线、待核对；房间级文字提示不冒充地图坐标。
- 长弓溪谷暂未发现可交叉核验的地图专属露天特产点，先标注非洲之心容器路线与待核对条目，不伪造固定点位。
- 后续工作：将各地图条目逐个对齐合法公开底图与楼层图，再接入多目标路线规划。

## V2.17.0：固定检查位置精度分级

- 火箭燃料：把组装室黄色轨道处标为优先固定检查位置；舱体、货架、服务器机房等仅作为扩展搜索区域。
- 卫星天线：把浮力室医务间免费房进门右侧角落标为优先固定检查位置；相连房间其余位置作为扩展搜索区域。
- 以上位置来自公开社区攻略，不代表每局必刷；仍未完成地图像素坐标校准，不能用于伪精确导航。
- 增加坐标 NaN、Infinity、越界值，以及路线成本 NaN、Infinity、零和负值的拒绝测试。

## V2.16.0：航天基地特产大红点位手册

- 主界面新增航天基地特产大红手册，分区整理火箭燃料与卫星天线的社区报告检查位置。
- 内容按建筑/房间/楼层组织，便于按路线经过时逐项查看；不判断本局是否刷新。
- 所有条目均标注为社区攻略参考，不是官方保证刷新点，也不是已校准的地图坐标或可直接用于导航的路网节点。
- 参考资料：DFLoadout 互动地图（容器/出生点/撤离点图层）；火箭燃料与卫星天线位置攻略来自什么值得买、17173、游侠手游等社区文章。
- 下一步需要将这些房间级提示与合法可用的地图底图/坐标数据对齐，再接入多目标路线规划。

## V2.15.1：路线完整性校验修复

- 修复起点不存在、起点未核实或最终撤离点未核实时，规划结果可能被错误标记为完整的问题。
- 现在无有效路径时 `isComplete` 必定为 false，并将无效起点/终点列入不可达目标，避免界面误报路线可用。
- 增加单元测试覆盖缺失起点与未核实终点场景。


## Route data readiness and safety audit

See [`docs/ROUTE_DATA_READINESS_AUDIT.md`](docs/ROUTE_DATA_READINESS_AUDIT.md) for the 2026-12-07 inventory of specialty-guide records, the current zero-coordinate/zero-road-graph limitation, the data-verification gates required before enabling turn-by-turn routes, and the anti-cheat safety boundary.
