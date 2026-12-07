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

    private data class MapShortcut(val id: String, val label: String, val url: String)
    private val mapShortcuts = listOf(
        MapShortcut("zero_dam", "零号大坝", "https://dfloadout.gg/zh/ban-do/dap-nuoc-zero"),
        MapShortcut("layali_grove", "长弓溪谷", "https://dfloadout.gg/zh/ban-do/thung-lung-layali"),
        MapShortcut("space_city", "航天基地", "https://dfloadout.gg/zh/ban-do/tram-khong-gian"),
        MapShortcut("brakkesh", "巴克什", "https://dfloadout.gg/zh/ban-do/brakkesh"),
        MapShortcut("tide_prison", "潮汐监狱", "https://dfloadout.gg/zh/ban-do/nguc-giam-thuy-trieu"),
        MapShortcut("az3", "AZ3", "https://dfloadout.gg/zh/ban-do/az3")
    )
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
                if (uri.scheme == "https" && (host == "dfloadout.gg" || host.endsWith(".dfloadout.gg"))) {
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

            override fun onPageFinished(view: WebView, url: String) {
                status.text = "互动地图已打开 · 可切换物资图层、楼层、出生点与撤离点"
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
        val initialMap = mapShortcuts.firstOrNull { it.id == requestedMap }
        if (initialMap != null) openMap(initialMap)
        else webView.loadUrl("https://dfloadout.gg/zh/ban-do")
    }

    private fun openMap(map: MapShortcut) {
        status.text = "正在打开地图互动页面…"
        webView.loadUrl(map.url)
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
