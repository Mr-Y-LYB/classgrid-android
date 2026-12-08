package com.mrylyb.classgrid;

/**
 * UpdateManager 的离线测试。
 *
 * 只覆盖不依赖 org.json 的部分：versionCode / compareVersion，以及「从多个镜像清单里
 * 取版本最高」这条规则的等价实现。pickHighest 本身的行为与这里的 selection() 一致
 * （遍历、跳过 null、比较 versionCode、取严格更大者），改逻辑时两边要一起改。
 *
 * 之所以不在 JVM 上直接跑 pickHighest：android.jar 里的 org.json 是桩实现，
 * 实例化 JSONObject 会抛 "Stub!"，而本地 Gradle 缓存里没有真实的 org.json 依赖。
 */
public final class UpdateManagerTest {
    private static void check(boolean value, String message) {
        if (!value) throw new AssertionError(message);
    }

    /** pickHighest 的等价实现：索引 0 当作 null 位用于覆盖「空槽」。 */
    private static int selection(String[] tags) {
        int bestIndex = -1;
        int bestVersion = -1;
        for (int i = 0; i < tags.length; i++) {
            if (tags[i] == null) continue;
            int version = UpdateManager.versionCode(tags[i].replaceFirst("^[vV]", ""));
            if (version > bestVersion) { bestVersion = version; bestIndex = i; }
        }
        return bestIndex;
    }

    public static void main(String[] args) {
        // ---- versionCode：MAJOR*10000 + MINOR*100 + PATCH
        check(UpdateManager.versionCode("2.4.0") == 20400, "2.4.0 -> 20400");
        check(UpdateManager.versionCode("2.3.1") == 20301, "2.3.1 -> 20301");
        check(UpdateManager.versionCode("1.0.0") == 10000, "1.0.0 -> 10000");
        check(UpdateManager.versionCode("10.2.3") == 100203, "10.2.3 -> 100203");
        check(UpdateManager.versionCode("bad") == -1, "malformed -> -1");
        check(UpdateManager.versionCode("2.4") == -1, "incomplete -> -1");
        check(UpdateManager.versionCode("") == -1, "empty -> -1");

        // ---- 排序必须与 compareVersion 一致，否则「有更新」判断会错
        check(UpdateManager.versionCode("2.4.0") > UpdateManager.versionCode("2.3.1"),
            "2.4.0 newer than 2.3.1");
        check(UpdateManager.versionCode("2.3.10") > UpdateManager.versionCode("2.3.9"),
            "2.3.10 newer than 2.3.9");
        check(UpdateManager.versionCode("10.0.0") > UpdateManager.versionCode("9.9.9"),
            "major version dominates");
        check(UpdateManager.compareVersion("2.4.0", "2.3.1") > 0, "compareVersion upward");
        check(UpdateManager.compareVersion("2.3.1", "2.3.1") == 0, "compareVersion equal");
        check(UpdateManager.compareVersion("2.2.9", "2.3.0") < 0, "compareVersion downward");

        // ---- 多镜像取最高：顺序无关、跳过空槽
        check(selection(new String[]{"v2.3.1", "v2.4.0", "v2.2.1"}) == 1,
            "picks v2.4.0 from an unordered set");
        check(selection(new String[]{"v2.4.0", "v2.3.1", "v2.2.1"}) == 0,
            "picks the same winner when it arrives first");
        check(selection(new String[]{null, "v2.2.1", null}) == 1, "skips empty slots");
        check(selection(new String[]{null, null}) == -1, "all empty -> nothing");
        check(selection(new String[0]) == -1, "empty array -> nothing");
        check(selection(new String[]{"V2.4.0"}) == 0, "leading V normalised");

        // ---- 全源失败必须「无结果」，不能退化成「已是最新」
        check(selection(new String[]{null, null, null, null, null}) == -1,
            "total mirror failure yields no release, so the UI reports an error instead of 'latest'");

        System.out.println("UpdateManager version and release-selection tests passed");
    }
}
