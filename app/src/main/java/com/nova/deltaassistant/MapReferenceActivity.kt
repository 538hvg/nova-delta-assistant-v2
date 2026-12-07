package com.nova.deltaassistant

import android.annotation.SuppressLint
import android.app.Activity
import android.content.Intent
import android.graphics.Bitmap
import android.net.Uri
import android.os.Bundle
import android.view.View
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Button
import android.widget.LinearLayout
import android.widget.HorizontalScrollView
import android.widget.ProgressBar
import android.widget.TextView

class MapReferenceActivity : Activity() {
    companion object {
        const val EXTRA_MAP_ID = "extra_map_id"
        const val EXTRA_SOURCE_MODE = "extra_source_mode"
    }

    private data class MapShortcut(
        val id: String,
        val label: String,
        val lootUrl: String,
        val routeUrl: String,
        val regionUrl: String,
        val specialtyMapUrl: String
    )
    private val mapShortcuts = listOf(
        MapShortcut("zero_dam", "零号大坝", "https://dfloadout.gg/zh/ban-do/dap-nuoc-zero", "https://www.deltagamehub.com/maps/zero-dam-loot-route", "https://www.deltagamehub.com/maps/zero-dam-starter-route", "https://www.3839.com/hykb/hykb_tools/sjz/shijie/index.html"),
        MapShortcut("layali_grove", "长弓溪谷", "https://dfloadout.gg/zh/ban-do/thung-lung-layali", "https://www.deltagamehub.com/maps/longbow-loot-route", "https://www.deltagamehub.com/maps/longbow-valley-loot-route", "https://www.3839.com/hykb/hykb_tools/sjz/cgxg/index.html"),
        MapShortcut("space_city", "航天基地", "https://dfloadout.gg/zh/ban-do/tram-khong-gian", "https://www.deltagamehub.com/maps/space-base-loot-route", "https://www.deltagamehub.com/maps/space-base-high-risk-route", "https://www.3839.com/hykb/hykb_tools/sjz/htjd/index.html"),
        MapShortcut("brakkesh", "巴克什", "https://dfloadout.gg/zh/ban-do/brakkesh", "https://www.deltagamehub.com/maps/brakkesh-loot-route", "https://www.deltagamehub.com/maps/brakkesh-extraction-route", "https://www.3839.com/hykb/hykb_tools/sjz/baksh/index.html"),
        MapShortcut("tide_prison", "潮汐监狱", "https://dfloadout.gg/zh/ban-do/nguc-giam-thuy-trieu", "https://www.deltagamehub.com/maps/tide-prison-extraction-capacity", "https://www.deltagamehub.com/maps/tide-prison-extraction-capacity", "https://www.3839.com/hykb/hykb_tools/sjz/cxjy/index.html"),
        MapShortcut("az3", "AZ3", "https://dfloadout.gg/zh/ban-do/az3", "https://www.deltagamehub.com/maps/az3-nuclear-plant-starter-route", "https://www.deltagamehub.com/maps/az3-nuclear-plant-starter-route", "https://www.3839.com/hykb/hykb_tools/sjz/kdz/index.html")
    )
    private var selectedMap: MapShortcut? = null
    private var sourceMode = 0
    private var currentUrl = ""
    private lateinit var webView: WebView
    private lateinit var progress: ProgressBar
    private lateinit var status: TextView

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(8), dp(8), dp(8), dp(8))
        }
        val header = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
        }
        header.addView(Button(this).apply {
            text = "返回"
            setOnClickListener { finish() }
        })
        header.addView(Button(this).apply {
            text = "浏览器打开"
            textSize = 11f
            setOnClickListener {
                if (currentUrl.startsWith("https://")) {
                    startActivity(Intent(Intent.ACTION_VIEW, android.net.Uri.parse(currentUrl)))
                }
            }
        })
        status = TextView(this).apply {
            text = "正在加载社区互动地图…"
            textSize = 12f
            setPadding(dp(8), dp(12), 0, 0)
        }
        header.addView(status, LinearLayout.LayoutParams(0, -2, 1f))
        root.addView(header)

        val mapPicker = HorizontalScrollView(this).apply { isHorizontalScrollBarEnabled = false }
        val mapButtons = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
        mapShortcuts.forEach { shortcut ->
            mapButtons.addView(Button(this).apply {
                text = shortcut.label
                textSize = 12f
                setOnClickListener { openMap(shortcut) }
            }, LinearLayout.LayoutParams(-2, dp(42)).apply { marginEnd = dp(6) })
        }
        mapPicker.addView(mapButtons)
        root.addView(mapPicker)

        val sourcePicker = HorizontalScrollView(this).apply { isHorizontalScrollBarEnabled = false }
        val sourceButtons = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
        listOf(
            "物资互动图" to 0,
            "物资路线参考" to 1,
            "区域/出生/撤离" to 2,
            "六图分层点位总图" to 3,
            "露天刷红/采集路线" to 4
        ).forEach { (label, mode) ->
            sourceButtons.addView(Button(this).apply {
                text = label
                textSize = 10f
                setOnClickListener {
                    sourceMode = mode
                    openCurrentMap()
                }
            }, LinearLayout.LayoutParams(-2, dp(40)).apply { marginEnd = dp(6) })
        }
        sourcePicker.addView(sourceButtons)
        root.addView(sourcePicker)

        progress = ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal).apply {
            max = 100
            visibility = View.VISIBLE
        }
        root.addView(progress, LinearLayout.LayoutParams(-1, dp(3)))

        webView = WebView(this)
        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            loadWithOverviewMode = true
            useWideViewPort = true
            javaScriptCanOpenWindowsAutomatically = false
            setSupportMultipleWindows(false)
            allowFileAccess = false
            allowContentAccess = false
            mixedContentMode = android.webkit.WebSettings.MIXED_CONTENT_NEVER_ALLOW
        }
        webView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                val uri = request.url
                val host = uri.host.orEmpty()
                if (uri.scheme == "https" && (
                    host == "dfloadout.gg" || host.endsWith(".dfloadout.gg") ||
                    host == "deltagamehub.com" || host.endsWith(".deltagamehub.com") ||
                    host == "yunmaku.com" || host.endsWith(".yunmaku.com") ||
                    host == "3839.com" || host.endsWith(".3839.com")
                )) {
                    return false
                }
                if (uri.scheme == "https") {
                    startActivity(Intent(Intent.ACTION_VIEW, uri))
                }
                return true
            }

            override fun onPageStarted(view: WebView, url: String, favicon: Bitmap?) {
                currentUrl = url
                status.text = "正在加载地图资料…"
                progress.visibility = View.VISIBLE
            }

            override fun onReceivedError(
                view: WebView,
                request: WebResourceRequest,
                error: android.webkit.WebResourceError
            ) {
                if (request.isForMainFrame) {
                    status.text = "地图加载失败 · 检查网络后重新选择资料源"
                    progress.visibility = View.GONE
                }
            }

            override fun onPageFinished(view: WebView, url: String) {
                status.text = when {
                    url.contains("3839.com") ->
                        "露天刷红/高价值资源图 · 可查特产、卡房与楼层；采集路线主要覆盖突破素材/门卡，部分功能受好游快爆/微信登录限制"
                    url.contains("yunmaku.com") ->
                        "六图分层点位总图 · 可切换地图、难度、楼层和点位类别；特产物资刷新仍以当局为准"
                    url.contains("dfloadout.gg") ->
                        "物资互动图 · 可切换容器图层与楼层，物资刷新以当局为准"
                    url.contains("longbow") ->
                        "长弓物资坐标为 S11 前历史基线，2.0 后不可直接套用"
                    url.contains("az3-nuclear") ->
                        "AZ3 社区分层图 · 点位与楼层供参考，入口连通需当局确认"
                    url.contains("tide-prison") ->
                        "潮汐监狱撤离容量参考 · 规则和开放状态以本局为准"
                    sourceMode == 1 ->
                        "社区物资路线参考 · 出生距离序按公开坐标锚点排序，不代表实际步行路线"
                    else ->
                        "区域/出生/撤离参考 · 坐标锚点不代表实际安全步行路线"
                }
                progress.visibility = View.GONE
            }
        }
        webView.webChromeClient = object : WebChromeClient() {
            override fun onProgressChanged(view: WebView, newProgress: Int) {
                progress.progress = newProgress
                progress.visibility = if (newProgress >= 100) View.GONE else View.VISIBLE
            }
        }
        root.addView(webView, LinearLayout.LayoutParams(-1, 0, 1f))
        setContentView(root)

        sourceMode = intent.getIntExtra(EXTRA_SOURCE_MODE, 0).coerceIn(0, 4)
        val requestedMap = intent.getStringExtra(EXTRA_MAP_ID)
        selectedMap = mapShortcuts.firstOrNull { it.id == requestedMap }
        if (selectedMap != null) openCurrentMap()
        else {
            currentUrl = "https://dfloadout.gg/zh/ban-do"
            webView.loadUrl(currentUrl)
        }
    }

    private fun openMap(map: MapShortcut) {
        selectedMap = map
        openCurrentMap()
    }

    private fun openCurrentMap() {
        val map = selectedMap ?: return
        status.text = when (sourceMode) {
            0 -> "正在打开物资互动地图…"
            1 -> "正在打开物资路线参考…"
            2 -> "正在打开区域与出生/撤离参考…"
            3 -> "正在打开六图分层点位总图…"
            else -> "正在打开露天刷红/采集路线…"
        }
        val url = when (sourceMode) {
            0 -> map.lootUrl
            1 -> map.routeUrl
            2 -> map.regionUrl
            3 -> "https://www.yunmaku.com/map"
            else -> map.specialtyMapUrl
        }
        currentUrl = url
        webView.loadUrl(url)
    }

    @Deprecated("Deprecated by Android; retained for compatibility")
    override fun onBackPressed() {
        if (::webView.isInitialized && webView.canGoBack()) webView.goBack() else super.onBackPressed()
    }

    private fun dp(value: Int): Int = (value * resources.displayMetrics.density).toInt()

    override fun onDestroy() {
        if (::webView.isInitialized) {
            webView.stopLoading()
            webView.loadUrl("about:blank")
            webView.destroy()
        }
        super.onDestroy()
    }
}
