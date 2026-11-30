package com.ebd.dictionary;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.ClipboardManager;
import android.content.ClipData;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Bundle;
import android.provider.Settings;
import android.speech.RecognizerIntent;
import android.speech.tts.TextToSpeech;
import android.view.WindowManager;
import android.webkit.*;
import android.util.Base64;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.PBEKeySpec;
import java.security.KeyStore;
import java.security.SecureRandom;
import java.security.spec.KeySpec;
import java.io.*;
import java.util.*;

public class MainActivity extends Activity {
    static final String HOST = "appassets.androidplatform.net";
    WebView wv; TextToSpeech tts; boolean ttsReady = false;
    ValueCallback<Uri[]> fileCb; String pendingName, pendingText;
    static final int R_VOICE = 1, R_SAVE = 2, R_OPEN = 3, R_CHOOSE = 4;
    static final String SECURE_PREFS = "ebd_secure_storage";
    static final String AES_ALIAS = "EBD_GEMINI_API_KEY_AES";

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE);
        tts = new TextToSpeech(this, new TextToSpeech.OnInitListener(){public void onInit(int st){ ttsReady = (st == TextToSpeech.SUCCESS); }});
        wv = new WebView(this);
        setContentView(wv);
        WebSettings s = wv.getSettings();
        s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false); s.setMediaPlaybackRequiresUserGesture(false);
        wv.setBackgroundColor(0xFFF3F4FA);
        wv.addJavascriptInterface(new Bridge(), "Android");
        wv.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if (!HOST.equals(u.getHost())) return null;
                String p = u.getPath(); if (p == null || p.equals("/")) p = "/index.html";
                p = p.substring(1);
                try {
                    InputStream in = getAssets().open("www/" + p);
                    String mime = "application/octet-stream";
                    if (p.endsWith(".html")) mime = "text/html"; else if (p.endsWith(".js")) mime = "application/javascript";
                    else if (p.endsWith(".css")) mime = "text/css"; else if (p.endsWith(".json")) mime = "application/json";
                    else if (p.endsWith(".svg")) mime = "image/svg+xml"; else if (p.endsWith(".woff2")) mime = "font/woff2";
                    else if (p.endsWith(".gz")) mime = "application/gzip"; else if (p.endsWith(".png")) mime = "image/png";
                    WebResourceResponse res = new WebResourceResponse(mime, "utf-8", in);
                    Map<String,String> h = new HashMap<>(); h.put("Access-Control-Allow-Origin", "*");
                    res.setResponseHeaders(h);
                    return res;
                } catch (IOException e) { return new WebResourceResponse("text/plain", "utf-8", 404, "Not found", new HashMap<String,String>(), new ByteArrayInputStream(new byte[0])); }
            }
            @Override public boolean shouldOverrideUrlLoading(WebView v, String url) {
                if (HOST.equals(Uri.parse(url).getHost())) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); } catch (Exception e) {}
                return true;
            }
        });
        wv.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView w, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (fileCb != null) fileCb.onReceiveValue(null);
                fileCb = cb;
                try { startActivityForResult(p.createIntent(), R_CHOOSE); } catch (Exception e) { fileCb = null; return false; }
                return true;
            }
        });
        wv.loadUrl("https://" + HOST + "/index.html");
    }

    void js(final String code) { runOnUiThread(new Runnable(){public void run(){ wv.evaluateJavascript(code, null); }}); }
    static String q(String s) { return org.json.JSONObject.quote(s); }

    SharedPreferences securePrefs() { return getSharedPreferences(SECURE_PREFS, MODE_PRIVATE); }
    boolean validPin(String pin) { return pin != null && pin.matches("[0-9]{6}"); }
    boolean validRecoveryPassword(String password) { return password != null && password.length() >= 8 && password.length() <= 128; }
    String b64(byte[] value) { return Base64.encodeToString(value, Base64.NO_WRAP); }
    byte[] unb64(String value) { return Base64.decode(value, Base64.NO_WRAP); }

    byte[] hashPin(String pin, byte[] salt) throws Exception {
        PBEKeySpec spec = new PBEKeySpec(pin.toCharArray(), salt, 120000, 256);
        try {
            return SecretKeyFactory.getInstance("PBKDF2WithHmacSHA1").generateSecret(spec).getEncoded();
        } finally {
            spec.clearPassword();
        }
    }
    boolean verifyPinInternal(String pin) {
        if (!validPin(pin)) return false;
        try {
            SharedPreferences p = securePrefs();
            long lockUntil = p.getLong("pin_lock_until", 0L);
            if (System.currentTimeMillis() < lockUntil) return false;
            String salt = p.getString("pin_salt", null), hash = p.getString("pin_hash", null);
            if (salt == null || hash == null) return false;
            byte[] actual = hashPin(pin, unb64(salt)), expected = unb64(hash);
            if (actual.length != expected.length) return false;
            int diff = 0; for (int i = 0; i < actual.length; i++) diff |= actual[i] ^ expected[i];
            if (diff == 0) {
                p.edit().remove("pin_failures").remove("pin_lock_until").apply();
                return true;
            }
            int failures = p.getInt("pin_failures", 0) + 1;
            SharedPreferences.Editor edit = p.edit().putInt("pin_failures", failures);
            if (failures >= 5) edit.putLong("pin_lock_until", System.currentTimeMillis() + 60000L).putInt("pin_failures", 0);
            edit.apply();
            return false;
        } catch (Exception e) { return false; }
    }
    SecretKey getOrCreateAesKey() throws Exception {
        KeyStore ks = KeyStore.getInstance("AndroidKeyStore"); ks.load(null);
        if (ks.containsAlias(AES_ALIAS)) return (SecretKey) ks.getKey(AES_ALIAS, null);
        KeyGenerator kg = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
        kg.init(new KeyGenParameterSpec.Builder(AES_ALIAS, KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
            .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
            .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
            .setRandomizedEncryptionRequired(true).build());
        return kg.generateKey();
    }
    boolean saveEncryptedApiKey(String value) {
        try {
            Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
            c.init(Cipher.ENCRYPT_MODE, getOrCreateAesKey());
            byte[] encrypted = c.doFinal(value.getBytes("UTF-8"));
            securePrefs().edit().putString("gemini_iv", b64(c.getIV())).putString("gemini_cipher", b64(encrypted)).apply();
            return true;
        } catch (Exception e) { return false; }
    }
    String readEncryptedApiKey() {
        try {
            SharedPreferences p = securePrefs();
            String iv = p.getString("gemini_iv", null), data = p.getString("gemini_cipher", null);
            if (iv == null || data == null) return null;
            Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
            c.init(Cipher.DECRYPT_MODE, getOrCreateAesKey(), new GCMParameterSpec(128, unb64(iv)));
            return new String(c.doFinal(unb64(data)), "UTF-8");
        } catch (Exception e) { return null; }
    }

    class Bridge {
        boolean verifyRecoveryInternal(String password) {
            if (!validRecoveryPassword(password)) return false;
            try {
                SharedPreferences p = securePrefs();
                long lockUntil = p.getLong("recovery_lock_until", 0L);
                if (System.currentTimeMillis() < lockUntil) return false;
                String salt = p.getString("recovery_salt", null), hash = p.getString("recovery_hash", null);
                if (salt == null || hash == null) return false;
                byte[] actual = hashPin(password, unb64(salt)), expected = unb64(hash);
                if (actual.length != expected.length) return false;
                int diff = 0; for (int i = 0; i < actual.length; i++) diff |= actual[i] ^ expected[i];
                if (diff == 0) { p.edit().remove("recovery_failures").remove("recovery_lock_until").apply(); return true; }
                int failures = p.getInt("recovery_failures", 0) + 1;
                SharedPreferences.Editor edit = p.edit().putInt("recovery_failures", failures);
                if (failures >= 5) edit.putLong("recovery_lock_until", System.currentTimeMillis() + 60000L).putInt("recovery_failures", 0);
                edit.apply();
                return false;
            } catch (Exception e) { return false; }
        }
        @JavascriptInterface public String getApiSecurityState() {
            SharedPreferences p = securePrefs();
            org.json.JSONObject o = new org.json.JSONObject();
            try {
                o.put("hasPin", p.contains("pin_salt") && p.contains("pin_hash"));
                o.put("hasRecovery", p.contains("recovery_salt") && p.contains("recovery_hash"));
                o.put("hasKey", p.contains("gemini_cipher") && p.contains("gemini_iv"));
            } catch (Exception e) {}
            return o.toString();
        }
        @JavascriptInterface public boolean createApiPin(String pin) {
            if (!validPin(pin)) return false;
            SharedPreferences p = securePrefs();
            if (p.contains("pin_hash")) return false;
            try {
                byte[] salt = new byte[16]; new SecureRandom().nextBytes(salt);
                byte[] hash = hashPin(pin, salt);
                p.edit().putString("pin_salt", b64(salt)).putString("pin_hash", b64(hash))
                    .remove("recovery_salt").remove("recovery_hash")
                    .remove("pin_failures").remove("pin_lock_until").apply();
                return true;
            } catch (Exception e) { return false; }
        }
        @JavascriptInterface public boolean resetApiSecurity(String pin) {
            if (!verifyPinInternal(pin)) return false;
            try {
                KeyStore ks = KeyStore.getInstance("AndroidKeyStore");
                ks.load(null);
                if (ks.containsAlias(AES_ALIAS)) ks.deleteEntry(AES_ALIAS);
                securePrefs().edit()
                    .remove("pin_salt").remove("pin_hash")
                    .remove("recovery_salt").remove("recovery_hash")
                    .remove("gemini_iv").remove("gemini_cipher")
                    .remove("pin_failures").remove("pin_lock_until")
                    .remove("recovery_failures").remove("recovery_lock_until")
                    .apply();
                return true;
            } catch (Exception e) { return false; }
        }
        @JavascriptInterface public boolean verifyApiPin(String pin) { return verifyPinInternal(pin); }
        @JavascriptInterface public boolean setGeminiApiKey(String pin, String value) {
            if (!verifyPinInternal(pin) || value == null) return false;
            String key = value.trim();
            if (key.length() < 10 || key.length() > 512) return false;
            return saveEncryptedApiKey(key);
        }
        // Search reads the locally encrypted key without prompting for PIN on every lookup.
        // The key remains encrypted at rest with Android Keystore AES-GCM.
        @JavascriptInterface public String getGeminiApiKeyForSearch() {
            return readEncryptedApiKey();
        }
        @JavascriptInterface public String getGeminiApiKey(String pin) {
            if (!verifyPinInternal(pin)) return null;
            return readEncryptedApiKey();
        }
        @JavascriptInterface public boolean removeGeminiApiKey(String pin) {
            if (!verifyPinInternal(pin)) return false;
            securePrefs().edit().remove("gemini_iv").remove("gemini_cipher").apply();
            return true;
        }
        @JavascriptInterface public boolean changeApiPin(String oldPin, String newPin) {
            if (!verifyPinInternal(oldPin) || !validPin(newPin)) return false;
            try {
                byte[] salt = new byte[16]; new SecureRandom().nextBytes(salt);
                byte[] hash = hashPin(newPin, salt);
                securePrefs().edit().putString("pin_salt", b64(salt)).putString("pin_hash", b64(hash))
                    .remove("pin_failures").remove("pin_lock_until").apply();
                return true;
            } catch (Exception e) { return false; }
        }
        @JavascriptInterface public String getClipboardText() {
            try {
                ClipboardManager cm = (ClipboardManager) getSystemService(CLIPBOARD_SERVICE);
                if (cm == null || !cm.hasPrimaryClip()) return "";
                ClipData clip = cm.getPrimaryClip();
                if (clip == null || clip.getItemCount() == 0) return "";
                CharSequence text = clip.getItemAt(0).coerceToText(MainActivity.this);
                return text == null ? "" : text.toString();
            } catch (Exception e) { return ""; }
        }
        @JavascriptInterface public boolean setGeminiApiKey(String pin, String value) {
            if (!verifyPinInternal(pin) || value == null) return false;
            String key = value.trim();
            if (key.length() < 10 || key.length() > 512) return false;
            return saveEncryptedApiKey(key);
        }
        // Search reads the locally encrypted key without prompting for PIN on every lookup.
        // The key remains encrypted at rest with Android Keystore AES-GCM.
        @JavascriptInterface public String getGeminiApiKeyForSearch() {
            return readEncryptedApiKey();
        }
        @JavascriptInterface public String getGeminiApiKey(String pin) {
            if (!verifyPinInternal(pin)) return null;
            return readEncryptedApiKey();
        }
        @JavascriptInterface public boolean removeGeminiApiKey(String pin) {
            if (!verifyPinInternal(pin)) return false;
            securePrefs().edit().remove("gemini_iv").remove("gemini_cipher").apply();
            return true;
        }
        @JavascriptInterface public boolean changeApiPin(String oldPin, String recoveryPassword, String newPin) {
            if (!verifyPinInternal(oldPin) || !verifyRecoveryInternal(recoveryPassword) || !validPin(newPin)) return false;
            try {
                byte[] salt = new byte[16]; new SecureRandom().nextBytes(salt);
                byte[] hash = hashPin(newPin, salt);
                securePrefs().edit().putString("pin_salt", b64(salt)).putString("pin_hash", b64(hash)).apply();
                return true;
            } catch (Exception e) { return false; }
        }
        @JavascriptInterface public void speak(final String text, final double rate, final double pitch, final String loc) {
            runOnUiThread(new Runnable(){public void run(){
                if (!ttsReady) return;
                String[] p = loc.split("-");
                Locale l = p.length > 1 ? new Locale(p[0], p[1]) : new Locale(p[0]);
                int r = tts.isLanguageAvailable(l);
                if (r >= 0) tts.setLanguage(l);
                tts.setSpeechRate((float) rate); tts.setPitch((float) pitch);
                tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "u");
            }});
        }
        @JavascriptInterface public void listen(final String lang) {
            runOnUiThread(new Runnable(){public void run(){
                Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
                i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
                i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, lang);
                try { startActivityForResult(i, R_VOICE); } catch (ActivityNotFoundException e) { js("window.onAndroidSpeech('');toast&&0"); }
            }});
        }
        @JavascriptInterface public void saveFile(final String name, final String text, final boolean share) {
            pendingName = name; pendingText = text;
            runOnUiThread(new Runnable(){public void run(){
                Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                i.addCategory(Intent.CATEGORY_OPENABLE); i.setType("application/json"); i.putExtra(Intent.EXTRA_TITLE, name);
                startActivityForResult(i, R_SAVE);
            }});
        }
        @JavascriptInterface public void pickFile() {
            runOnUiThread(new Runnable(){public void run(){
                Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                i.addCategory(Intent.CATEGORY_OPENABLE); i.setType("*/*");
                startActivityForResult(i, R_OPEN);
            }});
        }
        @JavascriptInterface public void openSettings() {
            runOnUiThread(new Runnable(){public void run(){ try { startActivity(new Intent(Settings.ACTION_SETTINGS)); } catch (Exception e) {} }});
        }
        @JavascriptInterface public void openUrl(final String u) {
            runOnUiThread(new Runnable(){public void run(){ try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(u))); } catch (Exception e) {} }});
        }
        @JavascriptInterface public void share(final String t) {
            runOnUiThread(new Runnable(){public void run(){
                Intent i = new Intent(Intent.ACTION_SEND); i.setType("text/plain"); i.putExtra(Intent.EXTRA_TEXT, t);
                startActivity(Intent.createChooser(i, "Share"));
            }});
        }
    }

    @Override protected void onActivityResult(int req, int res, Intent d) {
        super.onActivityResult(req, res, d);
        if (req == R_CHOOSE) {
            if (fileCb != null) { fileCb.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(res, d)); fileCb = null; }
        } else if (req == R_VOICE) {
            String t = "";
            if (res == RESULT_OK && d != null) { ArrayList<String> a = d.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS); if (a != null && !a.isEmpty()) t = a.get(0); }
            js("window.onAndroidSpeech(" + q(t) + ")");
        } else if (req == R_SAVE && res == RESULT_OK && d != null && d.getData() != null) {
            try (OutputStream o = getContentResolver().openOutputStream(d.getData())) { o.write(pendingText.getBytes("UTF-8")); js("toast&&0"); } catch (Exception e) {}
            pendingText = null;
        } else if (req == R_OPEN && res == RESULT_OK && d != null && d.getData() != null) {
            try (InputStream in = getContentResolver().openInputStream(d.getData())) {
                ByteArrayOutputStream bo = new ByteArrayOutputStream(); byte[] buf = new byte[8192]; int n;
                while ((n = in.read(buf)) > 0) bo.write(buf, 0, n);
                js("window.onAndroidFile(" + q(bo.toString("UTF-8")) + ")");
            } catch (Exception e) {}
        }
    }

    @Override public void onBackPressed() {
        wv.evaluateJavascript("window.androidBack&&window.androidBack()", new ValueCallback<String>(){public void onReceiveValue(String v){ if (!"true".equals(v)) finish(); }});
    }
    @Override protected void onDestroy() { if (tts != null) tts.shutdown(); super.onDestroy(); }
}
