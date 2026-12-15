# 零号大坝替代互动地图图层审计（2026-12-15）

## 本轮发现

新增独立交叉核验来源：Delta Force Database 的 Zero Dam Operations Interactive Map。

页面公开显示：
- 316 markers
- 35 layers
- 10 linked data
- Mode: Operations

页面图层可见分类与数量：

将页面列出的全部分类数字相加，恰好等于 316（24 个撤离/出生标记 + 268 个容器标记 + 24 个额外标记）。这说明该页面的 316 总数可由当前展示的图层分类完整解释；其中容器分类小计为 268，但它仍然只是该社区数据库的地图标记数，不是每局实际刷新容器数。

### 撤离与出生
- Industrial Elevator：3
- Paid Extract：1
- Random Extract：2
- Conditional Extract：2
- Normal Extract：2
- Spawn：14

### 容器
- Safe：15
- Computer：18
- Server：9
- Travel Bag：18
- Small Safebox：3
- Weapon Crate：3
- Computer Case：18
- Large Weapon Crate：11
- Ammo Crate：13
- Tool Cabinet：17
- Large Tool Box：21
- Lab Coat：11
- Clothing：11
- Military Medkit：9
- Medical Pile：5
- Briefcase：8
- Premium Storage：3
- Drawers：4
- Courier Carton：5
- Flight Case：6
- Dumpster：5
- Field Supply：12
- Bird Nest：22
- Stash：10
- Suitcase：5
- Cement Truck：6

### 额外标记
- Keycard Door：12
- Boss：6
- Secret Crate：6

## 重要解释

1. 316 是该站点页面的 marker 总量指标，页面还单独列出 35 layers；不能把 316 直接解释为容器数量或每局刷新数量。
2. 容器类别统计来自该页面的图层控件。其分类命名与官方地图/其他第三方存在差异，例如 Large Weapon Crate、LG Weapon Crate、Small Safebox、Small Safe 等，需要建立统一 taxonomy 映射，不能仅凭名称合并。
3. 页面显示 Bird Nest 与 Secret Crate；本项目不纳入协议箱/黄金鸟窝奖励链。普通 Bird Nest 是否纳入需按普通容器定义核验；Secret Crate 暂不纳入正式资源路线，待确认是否属于排除项。
4. 页面公开文本没有显示单个 marker 的 X/Y、楼层和逐点名称，因此本轮只记录类别层统计，不生成任何坐标。
5. 地图索引中 Brakkesh、Layali Grove、Space City、Tide Prison 显示 0 markers / 0 categories；这表示该数据库当前页面没有可见标记数据，不代表游戏地图没有资源。
6. 本页面是社区贡献数据，非官方数据。未确认是否针对 S12 Aurora 国服完成逐点复核；先标记 source_only / version_unverified。

## 与现有零号大坝数据的关系

- 不覆盖此前已记录的官方图层/第三方分类审计。
- 作为独立来源加入来源矩阵，用于发现类别遗漏、名称差异和数量冲突。
- 不将该站点数量与官方图层、DFCarry、TH.GL 数量相加。
- 后续如取得逐点 marker 及其坐标，需要记录 source、mode、category、x/y、coordinate system、floor、capture date 和 verification status，再决定是否进入 NOVA 可导航数据库。

## 当前项目决策

- 可用于零号大坝容器 taxonomy 交叉核验。
- 不可直接作为 S12 当前点位坐标库。
- 不可据此生成导航路线。
- 继续优先寻找可公开查看的单点坐标或用户原始地图截图，并逐点录入自有数据。

## Source

- Delta Force Database map index: https://deltaforcedb.com/maps/
- Zero Dam Interactive Map: https://deltaforcedb.com/maps/zerodam/


## 与官方地图转录分类的差异核对（补充）

SenseOS 对官方地图工具的 Genesis 赛季转录显示：Zero Dam Easy 为 280 个容器标记、Normal 为 278 个容器标记；其 28 类表中包含 Locker、Climbing Bag、Premium Suitcase 等分类。Delta Force Database 本页列出 26 个容器图层、268 个容器标记，未单列 Locker 与 Climbing Bag，并使用 Suitcase、Stash 等不同名称。

因此不能把本页 268 解释为官方 280/278 的“缺失 10–12 个点位”，因为：
- 来源、数据版本和地图口径不同；
- 类别命名/合并方式不同；
- 官方转录为 Genesis 赛季，非 S12 当前数据；
- Delta Force Database 未公开逐点坐标与每个类别的 marker identity。

当前可确认的是“类别结构不完全一致”，而不是“少了某些确定点位”。后续核对需按容器语义建立 taxonomy 映射，并逐点确认，不按总数差额补点。
