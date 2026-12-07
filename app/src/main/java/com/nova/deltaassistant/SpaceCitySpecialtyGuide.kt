package com.nova.deltaassistant

data class SpecialtyGuideSection(
    val title: String,
    val details: String,
    val source: String
)

/**
 * Community-reported inspection locations for Space City specialty loot.
 * These are textual building/room hints, NOT calibrated map coordinates,
 * guaranteed spawns, or navigable road-graph nodes.
 */
object SpaceCitySpecialtyGuide {
    val sections = listOf(
        SpecialtyGuideSection(
            "火箭燃料｜牢区·组装室",
            "【优先固定检查位置】组装室轨道的黄色轨道处，社区点位攻略明确标注可见火箭燃料。\n\n【扩展检查】再看组装室入口附近、火箭舱内部/外侧黄色地板、货架与服务器机房地面；这些属于攻略补充搜索区域，不能与轨道点位视为同等精度。\n\n建议路线顺序：先经过黄色轨道点，再视情况检查舱体和周边。",
            "明确点位参考：https://www.gamersky.com/handbook/202409/1822263.shtml ；扩展搜索参考：https://post.smzdm.com/p/avg836l4/ ；https://www.njeis.cn/news/5637.html"
        ),
        SpecialtyGuideSection(
            "火箭燃料｜牢区·打印室",
            "优先检查：\n• 中间平台及平台箱子顶部\n• 打印室圆筒舱体内部\n• 工具柜附近地面与箱子旁\n• 下楼处圆筒舱周围",
            "社区攻略交叉整理：https://post.smzdm.com/p/avg836l4/ ；https://www.njeis.cn/news/5637.html"
        ),
        SpecialtyGuideSection(
            "火箭燃料｜中控楼",
            "优先检查：\n• 中控楼入口左右两侧箱子旁\n• 一楼大厅左侧贴墙地面\n• 会议室讲台周边及穿过会议室后的箱子之间",
            "社区攻略交叉整理：https://www.njeis.cn/news/5637.html ；https://www.duote.com/tech/202611/885073.html"
        ),
        SpecialtyGuideSection(
            "火箭燃料｜核心区·蓝室与黑室",
            "蓝室：底层箱子背后、过道地面、拉闸隔间附近。\n\n黑室：机械臂高台周边、入口航空箱旁货架及桌面。\n\n这里属于高风险区域，建议先观察再逐点检查。",
            "社区攻略交叉整理：https://www.njeis.cn/news/5637.html ；https://www.duote.com/tech/202611/885073.html"
        ),
        SpecialtyGuideSection(
            "火箭燃料｜核心区·浮力室与离心机室",
            "浮力室：进入深坑，检查航空箱旁圆筒舱内部。\n\n离心机室：检查二楼货架中间、桌椅附近及房间角落；注意精英 AI。",
            "社区攻略交叉整理：https://www.njeis.cn/news/5637.html ；https://www.duote.com/tech/202611/885073.html"
        ),
        SpecialtyGuideSection(
            "卫星天线｜宿舍区",
            "优先检查三栋宿舍楼房间内：\n• 一楼进门左侧柜子\n• 右侧桌面\n• 靠窗展架/展示柜\n• 二楼房间桌面、架子及柜子",
            "社区攻略参考：https://news.17173.com/content/09172025/111809844.shtml ；https://m.ali213.net/news/gl2511/1716183.html"
        ),
        SpecialtyGuideSection(
            "卫星天线｜离心机室",
            "重点检查一楼拉闸点周边：\n• 拉闸点旁桌面\n• 左侧台阶\n• 长廊两侧桌子与货架",
            "社区攻略参考：https://m.ali213.net/news/gl2511/1716183.html ；https://www.dvg.cn/danjigl/117076.html"
        ),
        SpecialtyGuideSection(
            "卫星天线｜浮力室",
            "【优先固定检查位置】浮力室医务间免费房，进门后右手边角落；社区点位攻略明确标注卫星天线位置。\n\n【扩展检查】再看二楼医务室相连小房间的桌面/台面、沙发、水台、梯子下方及沙地门附近地面；这些是补充搜索区域，不代表每处都有固定刷新。\n\n建议路线顺序：先经过免费房右侧角落，再检查相连房间。",
            "明确点位参考：https://www.gamersky.com/handbook/202409/1822263.shtml ；扩展搜索参考：https://m.ali213.net/news/gl2511/1716183.html"
        ),
        SpecialtyGuideSection(
            "卫星天线｜水平试车场",
            "重点检查丢包撤离点附近办公室：\n• 多张办公桌桌面\n• 房间内柜台及桌柜周边",
            "社区攻略参考：https://www.dvg.cn/danjigl/117076.html ；https://m.ali213.net/news/gl2511/1716183.html"
        ),
        SpecialtyGuideSection(
            "卫星天线｜工业区",
            "社区攻略提到组装室二楼密码房也可能出现卫星天线；进入前先确认钥匙/密码条件和本局风险。",
            "社区攻略参考：https://news.17173.com/content/09172025/111809844.shtml"
        )
    )
}
