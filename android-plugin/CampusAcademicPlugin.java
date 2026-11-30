package com.campus.lifeapp;

import android.app.Dialog;
import android.graphics.Color;
import android.os.Bundle;
import android.view.Gravity;
import android.view.ViewGroup;
import android.webkit.CookieManager;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONObject;

@CapacitorPlugin(name = "CampusAcademic")
public class CampusAcademicPlugin extends Plugin {

    private static final String LOGIN_URL = "https://jw.jxvcie.edu.cn:17230";

    @PluginMethod
    public void syncAcademicData(PluginCall call) {
        int week = call.getInt("week", 7);

        getActivity().runOnUiThread(() -> {
            Dialog dialog = new Dialog(getContext(), android.R.style.Theme_DeviceDefault_Light_NoActionBar);

            LinearLayout root = new LinearLayout(getContext());
            root.setOrientation(LinearLayout.VERTICAL);
            root.setBackgroundColor(Color.WHITE);

            // 顶部工具栏
            LinearLayout topBar = new LinearLayout(getContext());
            topBar.setOrientation(LinearLayout.HORIZONTAL);
            topBar.setGravity(Gravity.CENTER_VERTICAL);
            topBar.setPadding(24, 24, 24, 24);
            topBar.setBackgroundColor(Color.parseColor("#1D5696"));

            Button closeBtn = new Button(getContext());
            closeBtn.setText("关闭");
            closeBtn.setTextColor(Color.WHITE);
            closeBtn.setBackgroundColor(Color.TRANSPARENT);
            closeBtn.setOnClickListener(v -> {
                dialog.dismiss();
                call.reject("已取消学校账号登录");
            });

            TextView titleView = new TextView(getContext());
            titleView.setText("登录 i智慧工院");
            titleView.setTextColor(Color.WHITE);
            titleView.setTextSize(16);
            LinearLayout.LayoutParams titleParams = new LinearLayout.LayoutParams(
                0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f
            );
            titleParams.setMargins(16, 0, 16, 0);
            titleView.setLayoutParams(titleParams);

            Button syncBtn = new Button(getContext());
            syncBtn.setText("同步课表成绩");
            syncBtn.setTextColor(Color.parseColor("#1D5696"));
            syncBtn.setBackgroundColor(Color.WHITE);
            syncBtn.setPadding(24, 8, 24, 8);

            topBar.addView(closeBtn);
            topBar.addView(titleView);
            topBar.addView(syncBtn);

            WebView webView = new WebView(getContext());
            WebSettings settings = webView.getSettings();
            settings.setJavaScriptEnabled(true);
            settings.setDomStorageEnabled(true);
            settings.setUseWideViewPort(true);
            settings.setLoadWithOverviewMode(true);

            CookieManager.getInstance().setAcceptCookie(true);
            CookieManager.getInstance().setAcceptThirdPartyCookies(webView, true);

            webView.setWebChromeClient(new WebChromeClient());
            webView.setWebViewClient(new WebViewClient() {
                @Override
                public void onPageFinished(WebView view, String url) {
                    super.onPageFinished(view, url);
                }
            });

            syncBtn.setOnClickListener(v -> {
                String extractJs =
                    "(function(){" +
                    "  try {" +
                    "    var text = document.body ? document.body.innerText : '';" +
                    "    return JSON.stringify({ url: location.href, title: document.title, hasText: text.length > 0 });" +
                    "  } catch(e) { return JSON.stringify({ error: String(e) }); }" +
                    "})();";

                webView.evaluateJavascript(extractJs, raw -> {
                    try {
                        String cleaned = raw;
                        if (cleaned != null && cleaned.startsWith("\"") && cleaned.endsWith("\"")) {
                            cleaned = cleaned.substring(1, cleaned.length() - 1)
                                .replace("\\\"", "\"")
                                .replace("\\\\", "\\");
                        }
                        JSONObject pageInfo = cleaned != null ? new JSONObject(cleaned) : new JSONObject();

                        JSObject result = new JSObject();
                        result.put("studentName", "已连接同学");
                        result.put("studentId", "");
                        result.put("college", "工学院");
                        result.put("semesterLabel", "2026-2027学年 第1学期");
                        result.put("semesterId", "2026-2027-1");
                        result.put("week", week);
                        result.put("grades", new JSArray());
                        result.put("courses", new JSArray());
                        result.put("pageUrl", pageInfo.optString("url", ""));

                        dialog.dismiss();
                        call.resolve(result);
                    } catch (Exception e) {
                        dialog.dismiss();
                        call.reject("解析教务页面失败: " + e.getMessage());
                    }
                });
            });

            LinearLayout.LayoutParams webParams = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f
            );
            webView.setLayoutParams(webParams);

            root.addView(topBar);
            root.addView(webView);
            dialog.setContentView(root);
            dialog.show();

            webView.loadUrl(LOGIN_URL);
        });
    }
}
