package com.allenhart.chiefsdata;

import android.content.Context;
import android.content.SharedPreferences;

import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;

public final class ChiefsRepository {
    private static final String API_URL = "https://chiefs-uniform-api.chiefs-uniform-api.workers.dev/";
    private static final String PREFS = "chiefs_uniform_prefs";
    private static final long CACHE_TTL_MS = 15L * 60L * 1000L; // 15 minutes

    public static final class Status {
        public final int encodedValue;     // 1..4 (non-game-day) or 11..14 (game-day)
        public final boolean isGameDay;
        public final String uniformLabel;
        public final String gameSummary;
        public final String source;
        public final int testOverride;     // 0 = Live Auto, 11..14 = Force Test Uniform
        public final long lastFetchMs;

        public Status(int encodedValue, boolean isGameDay, String uniformLabel,
                      String gameSummary, String source, int testOverride, long lastFetchMs) {
            this.encodedValue = encodedValue;
            this.isGameDay = isGameDay;
            this.uniformLabel = uniformLabel;
            this.gameSummary = gameSummary;
            this.source = source;
            this.testOverride = testOverride;
            this.lastFetchMs = lastFetchMs;
        }

        public int effectiveEncodedValue() {
            return testOverride > 0 ? testOverride : encodedValue;
        }
    }

    public static Status getCached(Context ctx) {
        SharedPreferences sp = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        int encoded = sp.getInt("encodedValue", 1);
        boolean isGameDay = sp.getBoolean("isGameDay", false);
        String label = sp.getString("uniformLabel", "Red on White");
        String game = sp.getString("gameSummary", "KC Chiefs");
        String source = sp.getString("source", "cached");
        int override = sp.getInt("testOverride", 0);
        long lastFetch = sp.getLong("lastFetchMs", 0L);
        return new Status(encoded, isGameDay, label, game, source, override, lastFetch);
    }

    public static void setTestOverride(Context ctx, int value) {
        ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
                .edit()
                .putInt("testOverride", value)
                .apply();
    }

    public static int cycleTestOverride(Context ctx) {
        int current = getCached(ctx).testOverride;
        int next;
        switch (current) {
            case 0:  next = 11; break; // Force Red on White
            case 11: next = 12; break; // Force White on Red
            case 12: next = 13; break; // Force Red on Red
            case 13: next = 14; break; // Force White on White
            default: next = 0;  break; // Back to Live Auto
        }
        setTestOverride(ctx, next);
        return next;
    }

    public static String labelForCode(int code) {
        int base = code > 10 ? code - 10 : code;
        switch (base) {
            case 1: return "Red on White";
            case 2: return "White on Red";
            case 3: return "Red on Red";
            case 4: return "White on White";
            default: return "Red on White";
        }
    }

    public static Status fetchLatest(Context ctx, boolean forceRefresh) {
        Status cached = getCached(ctx);
        long now = System.currentTimeMillis();
        if (!forceRefresh && cached.lastFetchMs > 0 && (now - cached.lastFetchMs) < CACHE_TTL_MS) {
            return cached;
        }

        HttpURLConnection conn = null;
        try {
            URL url = new URL(forceRefresh ? (API_URL + "?refresh=1") : API_URL);
            conn = (HttpURLConnection) url.openConnection();
            conn.setRequestMethod("GET");
            conn.setConnectTimeout(8000);
            conn.setReadTimeout(8000);
            conn.setRequestProperty("User-Agent", "allenhart-watchface-android/1.0");

            if (conn.getResponseCode() == 200) {
                StringBuilder sb = new StringBuilder();
                try (BufferedReader br = new BufferedReader(new InputStreamReader(conn.getInputStream()))) {
                    String line;
                    while ((line = br.readLine()) != null) {
                        sb.append(line);
                    }
                }
                JSONObject json = new JSONObject(sb.toString());
                int encoded = json.optInt("encodedValue", 1);
                boolean isGameDay = json.optBoolean("isGameDay", false);
                String label = json.optString("uniformLabel", labelForCode(encoded));
                String source = json.optString("source", "api");

                String gameSummary = "Off-Season";
                JSONObject gameObj = json.optJSONObject("game");
                JSONObject nextObj = json.optJSONObject("nextGame");
                if (isGameDay && gameObj != null) {
                    gameSummary = "GAME DAY: " + gameObj.optString("shortName", "KC");
                } else if (nextObj != null) {
                    gameSummary = "Next: " + nextObj.optString("shortName", "KC")
                            + " (" + nextObj.optString("dateCentral", "") + ")";
                } else if (gameObj != null) {
                    gameSummary = "Last: " + gameObj.optString("shortName", "KC");
                }

                SharedPreferences sp = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
                int override = sp.getInt("testOverride", 0);
                sp.edit()
                        .putInt("encodedValue", encoded)
                        .putBoolean("isGameDay", isGameDay)
                        .putString("uniformLabel", label)
                        .putString("gameSummary", gameSummary)
                        .putString("source", source)
                        .putLong("lastFetchMs", now)
                        .apply();

                return new Status(encoded, isGameDay, label, gameSummary, source, override, now);
            }
        } catch (Exception ignored) {
            // Offline or transient network error -> safely serve cached value
        } finally {
            if (conn != null) conn.disconnect();
        }
        return cached;
    }
}
