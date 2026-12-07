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
    companion object { const val EXTRA_MAP_ID = "extra_map_id" }

    private data class MapShortcut(
        val id: String,
        val label: String,
        val lootUrl: String,
        val regionUrl: String
    )
    private val mapShortcuts = listOf(
        MapShortcut("zero_dam", "零号大坝", "https://dfloadout.gg/zh/ban-do/dap-nuoc-zero", "https://www.deltagamehub.com/maps/zero-dam-starter-route"),
        MapShortcut("layali_grove", "长弓溪谷", "https://dfloadout.gg/zh/ban-do/thung-lung-layali", "https://www.deltagamehub.com/maps/longbow-valley-loot-route"),
        MapShortcut("space_city", "航天基地", "https://dfloadout.gg/zh/ban-do/tram-khong-gian", "https://www.deltagamehub.com/maps/space-base-high-risk-route"),
        MapShortcut("brakkesh", "巴克什", "https://dfloadout.gg/zh/ban-do/brakkesh", "https://www.deltagamehub.com/maps/brakkesh-extraction-route"),
        MapShortcut("tide_prison", "潮汐监狱", "https://dfloadout.gg/zh/ban-do/nguc-giam-thuy-trieu", "https://www.deltagamehub.com/maps/tide-prison-extraction-capacity"),
        MapShortcut("az3", "AZ3", "https://dfloadout.gg/zh/ban-do/az3", "https://www.deltagamehub.com/maps/az3-nuclear-plant-starter-route")
    )
    private var selectedMap: MapShortcut? = null
    private var useRegionSource = false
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

        val sourcePicker = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
        sourcePicker.addView(Button(this).apply {
            text = "物资/容器/楼层"
            textSize = 11f
            setOnClickListener {
                useRegionSource = false
                openCurrentMap()
            }
        }, LinearLayout.LayoutParams(0, dp(40), 1f))
        sourcePicker.addView(Button(this).apply {
            text = "区域/出生点/撤离"
            textSize = 11f
            setOnClickListener {
                useRegionSource = true
                openCurrentMap()
            }
        }, LinearLayout.LayoutParams(0, dp(40), 1f))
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
                    host == "deltagamehub.com" || host.endsWith(".deltagamehub.com")
                )) {
                    return false
                }
                if (uri.scheme == "https") {
                    startActivity(Intent(Intent.ACTION_VIEW, uri))
                }
                return true
            }

            override fun onPageStarted(view: WebView, url: String, favicon: Bitmap?) {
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
                status.text = if (url.contains("deltagamehub.com")) {
                    if (url.contains("longbow-valley")) {
                        "区域/出生/撤离参考 · 长弓坐标为 S11 前历史基线，2.0 后不可直接套用"
                    } else {
                        "区域/出生/撤离参考 · 坐标锚点不代表实际安全步行路线"
                    }
                } else {
                    "物资/容器互动图 · 可切换物资图层与楼层，刷新以当局为准"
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

        val requestedMap = intent.getStringExtra(EXTRA_MAP_ID)
        selectedMap = mapShortcuts.firstOrNull { it.id == requestedMap }
        if (selectedMap != null) openCurrentMap()
        else webView.loadUrl("https://dfloadout.gg/zh/ban-do")
    }

    private fun openMap(map: MapShortcut) {
        selectedMap = map
        openCurrentMap()
    }

    private fun openCurrentMap() {
        val map = selectedMap ?: return
        status.text = if (useRegionSource) "正在打开区域与出生/撤离参考…" else "正在打开物资互动地图…"
        webView.loadUrl(if (useRegionSource) map.regionUrl else map.lootUrl)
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
