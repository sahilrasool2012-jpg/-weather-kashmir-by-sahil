package com.sahil.weatherkashmir;

import android.app.Activity;
import android.graphics.Bitmap;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.webkit.*;
import android.widget.*;

public class MainActivity extends Activity {
    private WebView web;
    private LinearLayout cover;
    private ProgressBar spinner;
    private TextView message;
    private boolean failed;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        FrameLayout root = new FrameLayout(this);
        root.setFitsSystemWindows(true);
        root.setBackgroundColor(0xFF071426);

        web = new WebView(this);
        web.setBackgroundColor(0xFF071426);
        web.setVisibility(View.INVISIBLE);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);

        cover = new LinearLayout(this);
        cover.setOrientation(LinearLayout.VERTICAL);
        cover.setGravity(Gravity.CENTER);
        ImageView logo = new ImageView(this);
        logo.setImageResource(R.drawable.ic_launcher);
        cover.addView(logo, 300, 300);
        message = new TextView(this);
        message.setTextColor(0xFFFFFFFF);
        message.setTextSize(20);
        message.setGravity(Gravity.CENTER);
        message.setPadding(40, 40, 40, 40);
        message.setText("Weather Kashmir");
        cover.addView(message);
        spinner = new ProgressBar(this);
        cover.addView(spinner);
        cover.setOnClickListener(v -> {
            if (failed) {
                message.setText("Weather Kashmir");
                spinner.setVisibility(View.VISIBLE);
                web.reload();
            }
        });

        web.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageStarted(WebView v, String url, Bitmap icon) {
                failed = false;
            }
            @Override
            public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
                if (!r.isForMainFrame()) return;
                failed = true;
                web.setVisibility(View.INVISIBLE);
                cover.setVisibility(View.VISIBLE);
                spinner.setVisibility(View.GONE);
                message.setText("No internet connection\nTap to try again");
            }
            @Override
            public void onPageFinished(WebView v, String url) {
                if (failed) return;
                cover.setVisibility(View.GONE);
                web.setVisibility(View.VISIBLE);
            }
        });

        root.addView(web);
        root.addView(cover);
        setContentView(root);
        web.loadUrl("https://weather-kashmir-by-sahil.vercel.app/");
    }

    @Override
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }
}
