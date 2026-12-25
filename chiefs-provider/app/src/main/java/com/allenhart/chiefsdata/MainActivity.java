package com.allenhart.chiefsdata;

import android.app.Activity;
import android.content.ComponentName;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.Bundle;
import android.view.Gravity;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import androidx.wear.watchface.complications.datasource.ComplicationDataSourceUpdateRequester;

import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class MainActivity extends Activity {

    private final ExecutorService executor = Executors.newSingleThreadExecutor();
    private TextView statusText;
    private TextView uniformText;
    private Button testBtn;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        ScrollView scroll = new ScrollView(this);
        scroll.setBackgroundColor(Color.parseColor("#080D1A"));
        scroll.setFillViewport(true);

        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setGravity(Gravity.CENTER);
        root.setPadding(36, 44, 36, 48);

        TextView title = new TextView(this);
        title.setText("CHIEFS MODE");
        title.setTextColor(Color.parseColor("#00D9FF"));
        title.setTextSize(15f);
        title.setTypeface(Typeface.DEFAULT_BOLD);
        title.setGravity(Gravity.CENTER);
        root.addView(title);

        statusText = new TextView(this);
        statusText.setTextColor(Color.parseColor("#CEDBF0"));
        statusText.setTextSize(12f);
        statusText.setGravity(Gravity.CENTER);
        statusText.setPadding(0, 10, 0, 4);
        root.addView(statusText);

        uniformText = new TextView(this);
        uniformText.setTextColor(Color.parseColor("#FFB81C"));
        uniformText.setTextSize(14f);
        uniformText.setTypeface(Typeface.DEFAULT_BOLD);
        uniformText.setGravity(Gravity.CENTER);
        uniformText.setPadding(0, 2, 0, 14);
        root.addView(uniformText);

        Button refreshBtn = makePillButton("Sync Now", "#16223D", "#00D9FF");
        refreshBtn.setOnClickListener(v -> refreshFromApi(true));
        root.addView(refreshBtn);

        LinearLayout.LayoutParams spacer = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, 12);
        android.view.View gap = new android.view.View(this);
        gap.setLayoutParams(spacer);
        root.addView(gap);

        testBtn = makePillButton("Mode: Live Auto", "#3A0710", "#FFB81C");
        testBtn.setOnClickListener(v -> {
            ChiefsRepository.cycleTestOverride(getApplicationContext());
            pushComplicationUpdate();
            renderStatus(ChiefsRepository.getCached(getApplicationContext()));
        });
        root.addView(testBtn);

        scroll.addView(root);
        setContentView(scroll);

        renderStatus(ChiefsRepository.getCached(getApplicationContext()));
        refreshFromApi(false);
    }

    private Button makePillButton(String label, String bgHex, String textHex) {
        Button b = new Button(this);
        b.setText(label);
        b.setAllCaps(false);
        b.setTextColor(Color.parseColor(textHex));
        b.setTextSize(12.5f);
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(Color.parseColor(bgHex));
        bg.setCornerRadius(40f);
        bg.setStroke(2, Color.parseColor(textHex));
        b.setBackground(bg);
        b.setPadding(24, 12, 24, 12);
        return b;
    }

    private void refreshFromApi(boolean force) {
        statusText.setText("Syncing KC schedule...");
        executor.execute(() -> {
            ChiefsRepository.Status s = ChiefsRepository.fetchLatest(getApplicationContext(), force);
            pushComplicationUpdate();
            runOnUiThread(() -> renderStatus(s));
        });
    }

    private void pushComplicationUpdate() {
        ComplicationDataSourceUpdateRequester requester = ComplicationDataSourceUpdateRequester.create(
                getApplicationContext(),
                new ComponentName(getApplicationContext(), ChiefsUniformComplicationService.class)
        );
        requester.requestUpdateAll();
    }

    private void renderStatus(ChiefsRepository.Status s) {
        if (s.testOverride > 0) {
            statusText.setText("TEST PREVIEW ACTIVE");
            uniformText.setText(ChiefsRepository.labelForCode(s.testOverride));
            testBtn.setText("Test: " + ChiefsRepository.labelForCode(s.testOverride));
        } else {
            statusText.setText(s.gameSummary);
            uniformText.setText((s.isGameDay ? "Active: " : "Ready: ") + s.uniformLabel);
            testBtn.setText("Mode: Live Auto");
        }
    }

    @Override
    protected void onDestroy() {
        super.onDestroy();
        executor.shutdownNow();
    }
}
