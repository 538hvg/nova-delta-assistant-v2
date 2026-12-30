# DFLoadout 六地图图层与实时定位能力核查（2026-12-15）

## 结论

DFLoadout 当前公开地图页覆盖六张 Operations 地图。页面提供供给点类别、分组计数、出生/撤离层、楼层筛选和“Live position Beta”。其说明为：分享游戏屏幕或窗口（16:9），从小地图读取玩家位置；图像在用户设备本地处理，不发送到服务端。该功能是第三方工具现成功能，不代表 NOVA 已实现，也不构成对其地图数据或代码的再利用授权。

12/09/2026 更新日志称六图实时定位均可用：零号大坝室内楼层、长弓多层建筑与坠机事件、航天基地中央指挥区域/断桥、巴克什皇家博物馆、潮汐监狱 1F–4F、AZ3 室内楼层。小地图 No Signal 时，部分页面说明会保留最后一次位置；巴克什页面明确说无信号/关闭时定位暂停。应统一按“暂停/保持最后位置，不代表仍在实时跟踪”处理。

## 各地图当前页面公开图层快照

以下是页面当前所选难度/变体的页面计数，不是每局刷新数，也不是所有难度合并总数。计数口径属于 DFLoadout 自身，不能与其他地图站点的 marker 总数直接相加或相减。

### 零号大坝（Easy）
- Supplies：28 类图层。
- 类别计数：Safe 15、Hidden Stash 10、Drawer 6、Locker 13、Large Toolbox 24、Computer 19、Computer Case 20、Climbing Bag 1、Large Weapon Crate 11、Ammo Crate 13、Server 9、Premium Storage Box 2、Tool Cabinet 32、Premium Suitcase 6、Flight Case 6、Courier Carton 8、Trash Can 5、Travel Bag 24、Bird Nest 24、Cement Truck 6、Briefcase 8、Weapon Crates 3、Small Safe 3、Piece of Clothing 23、Med Kit 9、Pile of Medical Supplies 5、Field Supply Box 13、Combination Lock 3。
- Insertion：14；Extraction 图层类别计数：Regular 2、Elevator 3、Paid 1、Unequip Backpack 2、Chance 2；Boss 1；Keycard Room 13；Gold Coin Pile 20（任务/收集类别，NOVA 按既定范围不纳入黄金鸟窝/协议箱奖励链）。
- 楼层筛选：Administrative Area B1/1F/2F。
- 12/09 Live position；室内楼层支持说明。

### 长弓溪谷（Easy）
- Supplies：27 类图层。主要计数：Safe 8、Hidden Stash 14、Drawer 2、Locker 17、Large Toolbox 28、Computer 18、Computer Case 16、Climbing Bag 8、Large Weapon Crate 17、Ammo Crate 19、Server 12、Premium Storage Box 4、Tool Cabinet 16、Premium Suitcase 18、Flight Case 9、Courier Carton 34、Trash Can 8、Travel Bag 17、Bird Nest 46、Cement Truck 5、Briefcase 19、Weapon Crates 2、Small Safe 10、Piece of Clothing 31、Med Kit 17、Pile of Medical Supplies 8、Field Supply Box 19。页面另列若干 0 计数旧类别，必须保留为零/历史待核，不要补入活动点。
- Insertion 22；Extraction：Regular 4、Paid 1、Chance 2、Train 1；Boss 2。
- 多层筛选：Sparkling Empress Hotel 1F/2F；Haavk WSR Lab B1/1F/2F/3F/4F。
- 页面路径当前为 Longbow Valley Easy；不能据此宣称已覆盖 Longbow 2.0。旧版/坠机事件必须与当前赛季版本隔离。

### 航天基地（Normal）
- Supplies：27 类图层。Safe 9、Hidden Stash 7、Drawer 16、Locker 8、Large Toolbox 18、Computer 5、Computer Bag 6、Computer Case 12、Climbing Bag 7、Large Weapon Crate 13、Ammo Crate 13、Server 6、Premium Storage Box 15、Tool Cabinet 9、Premium Suitcase 6、Flight Case 8、Courier Carton 21、Trash Can 5、Travel Bag 14、Bird Nest 7、Briefcase 10、Weapon Crates 4、Small Safe 4、Piece of Clothing 33、Med Kit 8、Pile of Medical Supplies 7、Field Supply Box 8。
- Insertion 9；Extraction：Lever 1、Task 1、Drop-Bag 1。
- Live position 支持 Space City，含 Bridge Break 与 Central Command；页面此快照为 Normal，Hard/Bridge Break 需另行独立核验。

### 巴克什（Normal）
- Supplies：27 类图层。Safe 21、Hidden Stash 12、Drawer 15、Locker 15、Large Toolbox 35、Computer 8、Computer Bag 5、Computer Case 12、Climbing Bag 18、Large Weapon Crate 18、Ammo Crate 18、Server 4、Premium Storage Box 23、Tool Cabinet 15、Premium Suitcase 26、Flight Case 7、Courier Carton 43、Trash Can 6、Travel Bag 47、Bird Nest 12、Briefcase 24、Weapon Crates 6、Small Safe 22、Piece of Clothing 26、Med Kit 15、Pile of Medical Supplies 10、Field Supply Box 16。
- Insertion 11；Extraction：双拉杆 2、丢包 2、任务撤离 1；Boss 1。
- 楼层：Royal Museum B1/1F/2F。
- Live position 支持皇家博物馆楼层；小地图无信号/关闭时会暂停。

### 潮汐监狱（Hard）
- Supplies：28 类图层。Safe 15、Hidden Stash 5、Drawer 20、Locker 7、Large Toolbox 21、Computer 8、Computer Bag 7、Computer Case 17、Climbing Bag 23、Large Weapon Crate 17、Ammo Crate 16、Server 11、Premium Storage Box 25、Tool Cabinet 29、Premium Suitcase 26、Flight Case 10、Courier Carton 47、Travel Bag 28、Bird Nest 10、Briefcase 22、DF Clam 31、Toilet 20、Weapon Crates 5、Small Safe 25、Piece of Clothing 26、Med Kit 11、Pile of Medical Supplies 7、Field Supply Box 15。
- Insertion 14；Extraction：双拉杆类别 3、丢包 1、延迟撤离 1。
- 楼层筛选 1F/2F/3F/4F；Live position 室内支持。

### AZ3（Easy）
- Supplies 页面显示 60/60 layers，包含普通容器、辐射污染区容器与核电站专属物件。
- 页面列出的主要普通类别包括：Emergency Bay 2、SF Stack 1、Fuel Storage Tank 1、Industrial Metal Storage Box 29、Nuclear Fuel Backpack 32、ReactorBase 1、Stellarator Control Column 1、TokamakPanel 1、Wastewater Purifier 1、Safe 6、Hidden Stash 35、Drawer 20、Locker 31、Large Toolbox 31、Computer 6、Computer Bag 10、Computer Case 33、Climbing Bag 5、Large Weapon Crate 18、Ammo Crate 19、Server 19、Premium Storage Box 11、Tool Cabinet 51、Premium Suitcase 11、Flight Case 3、Courier Carton 82、Trash Can 21、Travel Bag 46、Bird Nest 18、Cement Truck 8、Briefcase 17、Weapon Crates 3、Small Safe 4、Piece of Clothing 20、Med Kit 3、Pile of Medical Supplies 14、Field Supply Box 19、Insulated Medicine Box 16、Radiation Waste Bin 10、Radioactive Storage Box 11、Shielding Box 17、Waste Bin 3、Protective Suit 7；污染区还有独立子图层。
- 页面明确说明辐射范围未验证，只显示中心点；此项不可作为精确危险区边界。
- 页面包含辐射区 Off/Random/East/West 选项；提示每局 50% 东/西，但该机制仍须当前国服实机核对。
- Live position 室内楼层支持。

## 对 NOVA 的工程意义

1. 可以把“PC 端读取游戏小地图截图 -> 地图坐标定位 -> 手机网页显示”列为优先验证路线。第三方页面说明其本地处理、不上传图像；NOVA 自己实现时也应默认本地处理。
2. 用户此前遇到的“出生点/小地图识别不准”不能因第三方页面支持 Live position 就视为解决。NOVA 需要使用用户实际国服截图建立测试集，按地图、缩放、旋转、HUD比例、室内楼层、No Signal分别测准确率。
3. 必须实现定位状态：实时有效、低置信度、暂时无信号、保留最后位置、地图/楼层不匹配。失去信号时不能把旧坐标显示成实时位置。
4. 不要将 DFLoadout 私有页面脚本、数据文件或地图资产直接复制进 NOVA。公开页面可用于研究功能和分类口径；正式数据仍需自有截图、允许复用的公开来源和人工核验。
5. 当前公开文本可见图层名称和类别计数，但地图本体依赖 JavaScript，网页文本抽取未显示逐点 X/Y。因此本次没有提取或伪造任何逐点坐标。
6. 当前页面是 Easy/Normal/Hard 单个快照。S12国服实际难度、地图版本、事件变体应逐项核验；长弓 2.0 是重点风险。

## Sources
- https://dfloadout.gg/en/ban-do/dap-nuoc-zero
- https://dfloadout.gg/en/ban-do/thung-lung-layali
- https://dfloadout.gg/en/ban-do/tram-khong-gian
- https://dfloadout.gg/en/ban-do/brakkesh
- https://dfloadout.gg/en/ban-do/nguc-giam-thuy-trieu
- https://dfloadout.gg/en/ban-do/az3
- https://dfloadout.gg/zh
