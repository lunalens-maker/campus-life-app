package com.campus.lifeapp;

import android.app.Dialog;
import android.graphics.Color;
import android.os.Build;
import android.view.Gravity;
import android.view.KeyEvent;
import android.view.ViewGroup;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.SslErrorHandler;
import android.net.http.SslError;
import android.util.Log;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONObject;

@CapacitorPlugin(name = "CampusAcademic")
public class CampusAcademicPlugin extends Plugin {
    private static final String SCHOOL_BASE = "https://jw.jxvcie.edu.cn:17230";
    private static final String START_URL = SCHOOL_BASE + "/yjw/pages/kcb/home_schedule.html";

    private Dialog dialog;
    private WebView webView;
    private PluginCall pendingCall;
    private boolean resultSent = false;
    @PluginMethod
    public void syncAcademicData(PluginCall call) {
        if (pendingCall != null) {
            call.reject("教务同步正在进行中");
            return;
        }
        pendingCall = call;
        resultSent = false;
        getActivity().runOnUiThread(this::showSchoolLogin);
    }

    private void showSchoolLogin() {
        LinearLayout root = new LinearLayout(getActivity());
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(Color.WHITE);

        LinearLayout header = new LinearLayout(getActivity());
        header.setGravity(Gravity.CENTER_VERTICAL);
        header.setPadding(18, 10, 14, 10);
        header.setBackgroundColor(Color.rgb(29, 86, 150));

        TextView title = new TextView(getActivity());
        title.setText("连接 i智慧工院");
        title.setTextColor(Color.WHITE);
        title.setTextSize(18);
        title.setLayoutParams(new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1));
        header.addView(title);

        Button close = new Button(getActivity());
        close.setText("返回");
        close.setTextColor(Color.WHITE);
        close.setBackgroundColor(Color.TRANSPARENT);
        close.setOnClickListener(v -> finishWithError("已取消学校账号连接"));
        header.addView(close);

        ProgressBar progress = new ProgressBar(getActivity(), null, android.R.attr.progressBarStyleHorizontal);
        progress.setMax(100);
        progress.setIndeterminate(false);

        webView = new WebView(getActivity());
        webView.getSettings().setJavaScriptEnabled(true);
        webView.getSettings().setDomStorageEnabled(true);
        webView.getSettings().setDatabaseEnabled(true);
        webView.getSettings().setAllowFileAccess(false);
        webView.getSettings().setAllowContentAccess(false);
        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onProgressChanged(WebView view, int newProgress) {
                progress.setProgress(newProgress);
                progress.setVisibility(newProgress >= 100 ? android.view.View.GONE : android.view.View.VISIBLE);
            }
        });
        CookieManager cookieManager = CookieManager.getInstance();
        cookieManager.setAcceptCookie(true);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            cookieManager.setAcceptThirdPartyCookies(webView, true);
        }
        webView.addJavascriptInterface(new AcademicBridge(), "CampusAcademicBridge");
        webView.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                if (url != null && url.startsWith(SCHOOL_BASE + "/")) {
                    view.evaluateJavascript(buildSyncScript(), null);
                }
            }

            @Override
            public void onReceivedSslError(WebView view, SslErrorHandler handler, SslError error) {
                handler.cancel();
                String host = "unknown";
                try { host = android.net.Uri.parse(error.getUrl()).getHost(); } catch (Exception ignored) { }
                Log.e("CampusAcademic", "TLS certificate validation failed; primaryError="
                        + error.getPrimaryError() + ", host=" + host);
                finishWithError("学校登录页面的 HTTPS 证书验证失败，已安全停止连接（错误代码 "
                        + error.getPrimaryError() + "）。");
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                android.net.Uri uri = request.getUrl();
                String host = uri.getHost();
                boolean schoolHost = host != null && (host.equalsIgnoreCase("jxvcie.edu.cn") || host.toLowerCase().endsWith(".jxvcie.edu.cn"));
                return !"https".equalsIgnoreCase(uri.getScheme()) || !schoolHost;
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                android.net.Uri uri = android.net.Uri.parse(url);
                String host = uri.getHost();
                boolean schoolHost = host != null && (host.equalsIgnoreCase("jxvcie.edu.cn") || host.toLowerCase().endsWith(".jxvcie.edu.cn"));
                return !"https".equalsIgnoreCase(uri.getScheme()) || !schoolHost;
            }
        });

        root.addView(header, new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));
        root.addView(progress, new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, 4));
        root.addView(webView, new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, 0, 1));

        dialog = new Dialog(getActivity(), android.R.style.Theme_Material_Light_NoActionBar_Fullscreen);
        dialog.setContentView(root);
        dialog.setOnKeyListener((d, keyCode, event) -> {
            if (keyCode == KeyEvent.KEYCODE_BACK && event.getAction() == KeyEvent.ACTION_UP) {
                finishWithError("已取消学校账号连接");
                return true;
            }
            return false;
        });
        dialog.setOnCancelListener(d -> finishWithError("已取消学校账号连接"));
        dialog.show();
        if (dialog.getWindow() != null) {
            dialog.getWindow().setLayout(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT);
        }
        webView.loadUrl(START_URL);
    }

    private String buildSyncScript() {
        return "(async function(){"
                + "try{"
                + "if(window.__campusSyncStarted)return;window.__campusSyncStarted=true;"
                + "let session=null;"
                + "for(let i=0;i<90;i++){"
                + "try{const r=await fetch('/api/mobile/cas/getUser',{credentials:'include'});"
                + "const j=await r.json();"
                + "if(j&&j.data&&j.data.accessToken&&j.data.userInfo){session=j.data;break;}}catch(e){}"
                + "await new Promise(resolve=>setTimeout(resolve,1000));"
                + "}"
                + "if(!session){window.__campusSyncStarted=false;return;}"
                + "const token=session.accessToken,user=session.userInfo;"
                + "const get=async p=>{const r=await fetch(p,{credentials:'include'});if(!r.ok)throw new Error('读取教务数据失败 HTTP '+r.status);return r.json();};"
                + "const post=async(p,b)=>{const r=await fetch(p,{method:'POST',credentials:'include',headers:{'Content-Type':'application/json','accessToken':token},body:JSON.stringify(b)});if(!r.ok)throw new Error('读取教务数据失败 HTTP '+r.status);return r.json();};"
                + "const semReply=await get('/api/baseInfo/mobile/common/querySemester');"
                + "if(String(semReply.code)!=='200'||!Array.isArray(semReply.data))throw new Error('获取学期列表失败');"
                + "const sem=semReply.data.find(x=>String(x.isCurrentSemester)==='1')||semReply.data[0];"
                + "if(!sem)throw new Error('学校没有返回学期信息');"
                + "const weekReply=await get('/api/baseInfo/mobile/common/queryCurrentSemesterWeekList');"
                + "const weekRows=Array.isArray(weekReply.data)?weekReply.data:[];"
                + "const weekCodes=Array.from(new Set(weekRows.map(x=>Number(x.code||x.week||x.weekNum)).filter(x=>Number.isFinite(x)&&x>0&&x<=30))).sort((a,b)=>a-b);"
                + "if(!weekCodes.length)throw new Error('学校没有返回有效周次');"
                + "const weekRow=weekRows.find(x=>String(x.flag)==='1')||weekRows.find(x=>Number(x.code||x.week||x.weekNum)===weekCodes[0]);"
                + "const week=Number(weekRow&& (weekRow.code||weekRow.week||weekRow.weekNum))||weekCodes[0];"
                + "const academicYearSemester=String(sem.academicYearPk)+'-'+String(sem.semesterCode);"
                + "const studentId=String(user.userId||user.userNumber||'');"
                + "const allGrades=[];"
                + "for(const gradeSem of semReply.data){try{const sr=await post('/api/score/mobile/scoremange/query',{semesterId:String(gradeSem.semesterId),studentId:studentId});"
                + "if(String(sr.code)==='200'){for(const row of ((sr.data&&sr.data.scoreList)||[])){allGrades.push(Object.assign({},row,{semesterLabel:String(gradeSem.semesterName||'')}));}}}catch(e){}}"
                + "const allCourses=[],timeRows=[];"
                + "for(const queryWeek of weekCodes){"
                + "const cr=await post('/api/arrange/mobile/courseSchedule/courseSchedule',{academicYearSemester:academicYearSemester,userId:String(user.userId||''),userType:String(user.userType||''),weeks:[queryWeek]});"
                + "if(String(cr.code)!=='200')throw new Error('读取第 '+queryWeek+' 周课表失败');"
                + "const data=cr.data||{},rows=Array.isArray(data)?data:(data.course||data.courses||data.list||data.records||[]);"
                + "if(Array.isArray(data.time))timeRows.push(...data.time);"
                + "if(Array.isArray(rows))for(const row of rows)allCourses.push(Object.assign({},row,{__queriedWeek:queryWeek}));"
                + "}"
                + "const payload={studentName:String(user.name||''),studentId:String(user.userNumber||user.userId||''),college:String(user.departmentName||''),semesterLabel:String(sem.semesterName||''),semesterId:String(sem.semesterId||''),week:week,grades:allGrades,courses:{course:allCourses,time:timeRows}};"
                + "window.CampusAcademicBridge.onData(JSON.stringify(payload));"
                + "}catch(e){window.__campusSyncStarted=false;window.CampusAcademicBridge.onError(String(e&&e.message||e));}"
                + "})();";
    }

    private class AcademicBridge {
        @JavascriptInterface
        public void onData(String json) {
            if (resultSent) return;
            resultSent = true;
            getActivity().runOnUiThread(() -> {
                try {
                    JSONObject object = new JSONObject(json);
                    JSObject result = JSObject.fromJSONObject(object);
                    if (pendingCall != null) pendingCall.resolve(result);
                    dismissDialog();
                } catch (Exception e) {
                    finishWithError("教务数据解析失败");
                }
            });
        }

        @JavascriptInterface
        public void onError(String message) {
            if (resultSent) return;
            resultSent = true;
            finishWithError(message == null || message.isEmpty() ? "同步教务数据失败" : message);
        }
    }

    private void finishWithError(String message) {
        getActivity().runOnUiThread(() -> {
            if (pendingCall != null) {
                pendingCall.reject(message);
                pendingCall = null;
            }
            resultSent = true;
            dismissDialog();
        });
    }

    private void dismissDialog() {
        if (webView != null) {
            webView.stopLoading();
            webView.removeJavascriptInterface("CampusAcademicBridge");
            webView.destroy();
            webView = null;
        }
        if (dialog != null && dialog.isShowing()) dialog.dismiss();
        dialog = null;
        pendingCall = null;
    }
}