package com.mrylyb.classgrid;

import android.content.ClipData;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.provider.Settings;
import android.os.SystemClock;

import androidx.core.content.FileProvider;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.io.InputStream;
import java.io.ByteArrayOutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.Arrays;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.function.BiConsumer;

final class UpdateManager {
    private static final String REPO = "Mr-Y-LYB/classgrid-android";
    private static final String API = "https://api.github.com/repos/" + REPO + "/releases/latest";
    private static final String RAW_FEED = "https://raw.githubusercontent.com/" + REPO + "/main/update.json";
    private static final String CDN_FEED = "https://cdn.jsdelivr.net/gh/" + REPO + "@main/update.json";
    private static final String ASSET_PREFIX = "https://github.com/" + REPO + "/releases/download/";
    private static final String RAW_APK = "https://raw.githubusercontent.com/" + REPO + "/main/downloads/";
    private static final String CDN_APK = "https://cdn.jsdelivr.net/gh/" + REPO + "@main/downloads/";
    private static final String GCORE_APK = "https://gcore.jsdelivr.net/gh/" + REPO + "@main/downloads/";
    private static final String TESTINGCF_APK = "https://testingcf.jsdelivr.net/gh/" + REPO + "@main/downloads/";
    private final MainActivity activity;
    private final ExecutorService worker;
    private final BiConsumer<String, String> callback;
    private boolean checking;
    private boolean manualRequested;
    private boolean downloading;
    private File pendingInstall;
    private long lastAutoCheckAt;
    private boolean lastAutoFailed;
    private String promptedVersion = "";

    UpdateManager(MainActivity activity, ExecutorService worker, BiConsumer<String, String> callback) {
        this.activity = activity;
        this.worker = worker;
        this.callback = callback;
    }

    void check(boolean manual) { check(manual, false); }

    void checkOnNetworkAvailable() { check(false, true); }

    private synchronized void check(boolean manual, boolean networkAvailable) {
        if (checking) {
            if (manual) manualRequested = true;
            return;
        }
        if (!manual && (downloading || pendingInstall != null)) return;
        long now = SystemClock.elapsedRealtime();
        if (!manual && lastAutoCheckAt != 0 && now - lastAutoCheckAt < (lastAutoFailed ? 15000 : 60000)
            && !(networkAvailable && lastAutoFailed)) return;
        lastAutoCheckAt = now;
        checking = true;
        manualRequested = manual;
        worker.execute(() -> {
            JSONObject response = new JSONObject();
            try {
                JSONObject release = loadRelease();
                String version = release.optString("tag_name", "").replaceFirst("^[vV]", "");
                if (!version.matches("\\d+\\.\\d+\\.\\d+") || compareVersion(version, currentVersion()) <= 0) {
                    response.put("available", false);
                } else {
                    JSONArray assets = release.optJSONArray("assets");
                    JSONObject apk = null;
                    if (assets != null) for (int i = 0; i < assets.length(); i++) {
                        JSONObject candidate = assets.optJSONObject(i);
                        if (candidate == null) continue;
                        String name = candidate.optString("name", "").toLowerCase(Locale.ROOT);
                        if (name.endsWith(".apk") && name.contains(version.toLowerCase(Locale.ROOT))) {
                            apk = candidate;
                            break;
                        }
                    }
                    if (apk == null) throw new IllegalStateException("该版本尚无 APK 安装包");
                    String url = apk.optString("browser_download_url", "");
                    String digest = apk.optString("digest", "");
                    if (!url.startsWith(ASSET_PREFIX) || !digest.matches("sha256:[a-fA-F0-9]{64}"))
                        throw new IllegalStateException("安装包地址或校验值无效");
                    response.put("available", true);
                    response.put("version", version);
                    response.put("notes", release.optString("body", "").substring(0,
                        Math.min(800, release.optString("body", "").length())));
                    response.put("url", url);
                    response.put("digest", digest);
                    response.put("size", apk.optLong("size", 0));
                }
            } catch (Exception e) {
                response = new JSONObject();
                try { response.put("error", e.getMessage() == null ? "检查更新失败" : e.getMessage()); }
                catch (Exception ignored) {}
            }
            boolean showManual;
            boolean suppressPrompt;
            synchronized (this) {
                showManual = manualRequested;
                manualRequested = false;
                checking = false;
                lastAutoFailed = response.has("error");
                String version = response.optString("version", "");
                suppressPrompt = !showManual && response.optBoolean("available") && version.equals(promptedVersion);
                if (response.optBoolean("available")) promptedVersion = version;
            }
            try { response.put("manual", showManual); } catch (Exception ignored) {}
            if (!suppressPrompt) callback.accept("onUpdateCheck", response.toString());
        });
    }

    synchronized void download(String url, String digest, String version) {
        if (downloading) {
            progress("已有下载任务正在进行");
            return;
        }
        if (url == null || !url.startsWith(ASSET_PREFIX)
            || digest == null || !digest.matches("sha256:[a-fA-F0-9]{64}")
            || version == null || !version.matches("\\d+\\.\\d+\\.\\d+")
            || compareVersion(version, currentVersion()) <= 0) {
            result(false, "更新信息无效", true);
            return;
        }
        downloading = true;
        progress("正在连接下载源…");
        worker.execute(() -> {
            File temp = null;
            try {
                File dir = new File(activity.getCacheDir(), "updates");
                if (!dir.exists() && !dir.mkdirs()) throw new IllegalStateException("无法保存安装包");
                temp = new File(dir, "classgrid-download.apk");
                File apk = new File(dir, "classgrid-update.apk");
                String assetName = "ClassGrid-v" + version + ".apk";
                // 源顺序按国内实测速度排：gcore → testingcf → jsDelivr → raw（常被墙）→ GitHub 直链（慢）。
                // 单源超时放宽到读 30 秒：实测 gcore 3.6 秒完成，jsDelivr 主站偶尔 60 秒以上仍会超时。
                ApkDownloader.download(Arrays.asList(
                    GCORE_APK + assetName,
                    TESTINGCF_APK + assetName,
                    CDN_APK + assetName,
                    "https://cdn.jsdelivr.net/gh/" + REPO + "@v" + version + "/downloads/" + assetName,
                    RAW_APK + assetName,
                    url), digest, temp,
                    true, 10000, 30000, new ApkDownloader.Progress() {
                        @Override public void status(String message) { progress(message); }
                        @Override public void percent(int value) {
                            callback.accept("onUpdateProgress", "{\"percent\":" + value + "}");
                        }
                    });
                progress("正在校验安装包…");
                verifyPackage(temp, version);
                if (apk.exists() && !apk.delete()) throw new IllegalStateException("无法替换旧安装包");
                if (!temp.renameTo(apk)) throw new IllegalStateException("无法保存安装包");
                File ready = apk;
                activity.runOnUiThread(() -> install(ready));
            } catch (Exception e) {
                if (temp != null) temp.delete();
                result(false, e.getMessage() == null ? "更新失败" : e.getMessage(), true);
            } finally {
                synchronized (this) { downloading = false; }
            }
        });
    }

    private void verifyPackage(File apk, String version) throws Exception {
        PackageManager pm = activity.getPackageManager();
        PackageInfo candidate = pm.getPackageArchiveInfo(apk.getAbsolutePath(), PackageManager.GET_SIGNATURES);
        PackageInfo installed = pm.getPackageInfo(activity.getPackageName(), PackageManager.GET_SIGNATURES);
        if (candidate == null || !activity.getPackageName().equals(candidate.packageName)
            || !version.equals(candidate.versionName) || candidate.versionCode <= installed.versionCode
            || candidate.signatures == null || installed.signatures == null
            || candidate.signatures.length != installed.signatures.length)
            throw new IllegalStateException("安装包版本或签名不匹配");
        for (int i = 0; i < candidate.signatures.length; i++)
            if (!candidate.signatures[i].equals(installed.signatures[i]))
                throw new IllegalStateException("安装包签名不匹配");
    }

    private void install(File apk) {
        try {
            if (!activity.getPackageManager().canRequestPackageInstalls()) {
                pendingInstall = apk;
                result(false, "请允许 ClassGrid 安装应用，返回后继续", false);
                Intent settings = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                    Uri.parse("package:" + activity.getPackageName()));
                activity.startActivity(settings);
                return;
            }
            pendingInstall = null;
            Uri uri = FileProvider.getUriForFile(activity,
                activity.getPackageName() + ".fileprovider", apk);
            Intent intent = new Intent(Intent.ACTION_VIEW);
            intent.setDataAndType(uri, "application/vnd.android.package-archive");
            intent.setClipData(ClipData.newRawUri("ClassGrid更新", uri));
            intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            activity.startActivity(intent);
            result(true, "请在系统安装界面确认更新", false);
        } catch (Exception e) {
            pendingInstall = null;
            result(false, "无法打开系统安装界面", true);
        }
    }

    void resumePendingInstall() {
        if (pendingInstall == null) return;
        if (activity.getPackageManager().canRequestPackageInstalls()) install(pendingInstall);
        else {
            pendingInstall = null;
            result(false, "尚未获得安装权限，可重试或在浏览器下载", true);
        }
    }

    void openInBrowser(String url) {
        if (url == null || !url.startsWith(ASSET_PREFIX)) {
            result(false, "下载地址无效", true);
            return;
        }
        activity.runOnUiThread(() -> {
            try {
                Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
                intent.addCategory(Intent.CATEGORY_BROWSABLE);
                activity.startActivity(intent);
                synchronized (this) { promptedVersion = ""; lastAutoCheckAt = 0; }
                result(true, "已在浏览器打开下载地址", false);
            } catch (Exception e) {
                result(false, "无法打开浏览器", true);
            }
        });
    }

    private void progress(String message) {
        JSONObject obj = new JSONObject();
        try { obj.put("message", message); } catch (Exception ignored) {}
        callback.accept("onUpdateProgress", obj.toString());
    }

    private void result(boolean ok, String message, boolean retryOnResume) {
        if (retryOnResume) synchronized (this) {
            promptedVersion = "";
            lastAutoCheckAt = 0;
            lastAutoFailed = true;
        }
        JSONObject obj = new JSONObject();
        try { obj.put("ok", ok); obj.put("message", message); } catch (Exception ignored) {}
        callback.accept("onUpdateDownload", obj.toString());
    }

    /**
     * 各镜像对 @main 的缓存节奏不一样（实测同一个版本，cdn.jsdelivr.net 已是新版，
     * gcore / testingcf 还停在上一版）。所以不能「取第一个成功的清单」——那样会被
     * 旧缓存挡住，表现为「明明发了新版却提示已是最新」。这里把所有源都问一遍，取版本号最大的。
     *
     * 并发而不是串行：实测同一网络下 cdn.jsdelivr.net 会整轮超时（每轮 10 秒），
     * 而其余四个镜像都在 1.5 秒内返回。串行时一个慢源就把首次检查拖到 7-9 秒，
     * 用户看到的就是「转圈很久然后报错」。并发后取最先到达的最高版本即可。
     */
    private JSONObject loadRelease() throws Exception {
        String stamp = "?t=" + (System.currentTimeMillis() / 3600000);
        String[] feeds = {
            CDN_FEED + stamp,
            "https://gcore.jsdelivr.net/gh/" + REPO + "@main/update.json" + stamp,
            "https://testingcf.jsdelivr.net/gh/" + REPO + "@main/update.json" + stamp,
            RAW_FEED,
            API
        };
        final int count = feeds.length;
        final JSONObject[] results = new JSONObject[count];
        final String[] errors = new String[count];
        final Thread[] threads = new Thread[count];
        final java.util.concurrent.CountDownLatch done =
            new java.util.concurrent.CountDownLatch(count);
        // 只要有一个源回来了，就只再等这么久收其它源；拿不到就当它们超时。
        final java.util.concurrent.CountDownLatch anySuccess =
            new java.util.concurrent.CountDownLatch(1);

        for (int i = 0; i < count; i++) {
            final int slot = i;
            final String feed = feeds[i];
            Thread thread = new Thread(() -> {
                try {
                    JSONObject release = new JSONObject(readJson(feed));
                    if (!release.has("tag_name") || release.optJSONArray("assets") == null)
                        throw new IllegalStateException("版本信息格式无效");
                    synchronized (results) { results[slot] = release; }
                    anySuccess.countDown();
                } catch (Exception e) {
                    synchronized (results) {
                        errors[slot] = e.getMessage() == null ? "连接失败" : e.getMessage();
                    }
                } finally {
                    done.countDown();
                }
            }, "classgrid-update-" + i);
            thread.setDaemon(true);
            threads[i] = thread;
            thread.start();
        }

        // 第一个成功的源到达后，再给其余源 2.5 秒宽限（用于取到更高版本号）；
        // 全都没回来时最多等 9 秒。这样既不会因慢源拖很久，也不会漏掉更新版。
        boolean anyOk = anySuccess.await(9, java.util.concurrent.TimeUnit.SECONDS);
        if (anyOk) done.await(2500, java.util.concurrent.TimeUnit.MILLISECONDS);

        JSONObject best = null;
        String firstError = "";
        synchronized (results) {
            best = pickHighest(results);
            for (int i = 0; i < count; i++) {
                if (results[i] == null && errors[i] != null) { firstError = errors[i]; break; }
            }
        }
        // 还卡着的连接没有价值了，直接打断，避免后台线程继续占着网络。
        for (Thread thread : threads) {
            if (thread != null && thread.isAlive()) thread.interrupt();
        }

        if (best != null) return best;
        if (firstError.isEmpty()) firstError = "连接失败";
        throw new IllegalStateException("更新服务暂不可用（" + firstError + "）");
    }

    /**
     * 在已拿到的若干清单里挑 tag 版本号最高的一个；空数组或无有效条目返回 null。
     * 单独抽出来是为了能离线测试「多个镜像返回不同版本时取哪个」这条规则。
     */
    static JSONObject pickHighest(JSONObject[] releases) {
        if (releases == null) return null;
        JSONObject best = null;
        int bestVersion = -1;
        for (JSONObject release : releases) {
            if (release == null) continue;
            int version = versionCode(release.optString("tag_name", "").replaceFirst("^[vV]", ""));
            if (version > bestVersion) { bestVersion = version; best = release; }
        }
        return best;
    }

    /** 2.3.1 → 20301，用于比较清单版本高低。 */
    static int versionCode(String version) {
        try {
            String[] parts = version.split("\\.");
            return Integer.parseInt(parts[0]) * 10000 + Integer.parseInt(parts[1]) * 100 + Integer.parseInt(parts[2]);
        } catch (Exception ignored) { return -1; }
    }

    private String readJson(String url) throws Exception {
        HttpURLConnection conn = (HttpURLConnection) new URL(url).openConnection();
        conn.setConnectTimeout(6000);
        conn.setReadTimeout(8000);
        conn.setRequestProperty("User-Agent", "ClassGrid/" + currentVersion());
        conn.setRequestProperty("Accept", url.startsWith(API) ? "application/vnd.github+json" : "application/json");
        conn.setRequestProperty("Cache-Control", "no-cache");
        try {
            int code = conn.getResponseCode();
            if (code != 200) {
                String limited = "0".equals(conn.getHeaderField("X-RateLimit-Remaining"))
                    ? "（请求次数受限）" : "";
                throw new IllegalStateException("HTTP " + code + limited);
            }
            if (!"https".equals(conn.getURL().getProtocol()))
                throw new IllegalStateException("更新地址不安全");
            try (InputStream in = conn.getInputStream(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
                byte[] bytes = new byte[8192];
                int count;
                while ((count = in.read(bytes)) != -1) {
                    if (out.size() + count > 1024 * 1024) throw new IllegalStateException("更新信息过大");
                    out.write(bytes, 0, count);
                }
                return out.toString(java.nio.charset.StandardCharsets.UTF_8.name());
            }
        } finally { conn.disconnect(); }
    }

    static int compareVersion(String a, String b) {
        String[] left = a.split("\\."), right = b.split("\\.");
        for (int i = 0; i < 3; i++) {
            int x = Integer.parseInt(left[i]), y = Integer.parseInt(right[i]);
            if (x != y) return Integer.compare(x, y);
        }
        return 0;
    }

    private String currentVersion() {
        try {
            return activity.getPackageManager().getPackageInfo(activity.getPackageName(), 0).versionName;
        } catch (Exception e) {
            return "0.0.0";
        }
    }

}

