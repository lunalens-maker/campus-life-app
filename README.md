# 校园助手（Campus Life App）

校园生活 App，当前已通过 Android 原生 WebView 接入 i智慧工院成绩和课表同步；其他服务模块仍是本地演示。

## 当前接入状态

- **i智慧工院成绩、课表：真实接入。** 在「我的 → 学校登录并同步成绩、课表」中登录学校统一认证页，成功后读取学期、成绩和所选周课表。登录凭据由学校页面处理，应用不把学校密码写入源码。
- **完美校园电费、住理生活水控、自助洗衣：未接真实接口。** 页面和操作目前用于演示，不应当作实际余额、电费或设备控制结果。
- **考试、通知、选课：示例数据。** 尚未接入学校对应接口。
- 成绩、课表和偏好保存在设备本地；卸载应用或重置数据可能清除本机数据。

## 开发运行

```bash
npm install
npm run dev
```

## 检查与构建

```bash
npm run build
npm test
```

在 Windows 上生成 Android 调试 APK：

```bash
npm run android:build
```

命令会先构建 Web 前端、同步 Capacitor Android 工程，再运行 `scripts/prepare-android.mjs`，将仓库内的原生教务插件与学校 HTTPS 信任配置复制到生成工程，最后调用 Gradle。APK 输出在：

```
android/app/build/outputs/apk/debug/app-debug.apk
```

要求安装 Node.js、JDK 17 或 21、Android SDK，并配置 `ANDROID_HOME` / `ANDROID_SDK_ROOT`。GitHub Actions 使用 Java 21 运行 Gradle；准备脚本将应用源码编译级别固定为 Java 17，兼容本地 JDK 17。

## 原生教务同步

- 插件源码：`android-plugin/CampusAcademicPlugin.java`、`android-plugin/MainActivity.java`
- 学校 CA 与 Android 网络安全配置：`android-plugin/res/`
- 准备脚本：`scripts/prepare-android.mjs`
- API：学校认证用户信息、学期列表、学期周次、成绩、课表。
- TLS 证书验证保持开启；若学校更换证书颁发机构，需要更新仓库里的 CA 资源。

请勿提交 Reqable/Charles HAR、登录 Cookie、accessToken、密码或个人成绩数据。

## 发布与 OTA

GitHub Actions 在推送到 `main` / `master` 或手动触发时构建调试 APK，并发布 GitHub Release。应用内版本检查从 jsDelivr 镜像读取 `version.json`，下载链接指向最新 Release。版本号需同步更新 `package.json`、`package-lock.json`、`version.json` 与 `src/pages/ProfilePage.tsx` 中的 `APP_VERSION`。