package com.turkceogreniyorum.app;

import android.Manifest;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;

import androidx.core.content.ContextCompat;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

@CapacitorPlugin(
    name = "TurkishSpeech",
    permissions = {
        @Permission(
            strings = { Manifest.permission.RECORD_AUDIO },
            alias = "microphone"
        )
    }
)
public class TurkishSpeechPlugin extends Plugin {
    private TextToSpeech tts;
    private boolean ttsReady = false;
    private int turkishSupportCode = TextToSpeech.LANG_NOT_SUPPORTED;
    private final Handler mainHandler = new Handler(Looper.getMainLooper());

    private final List<String> chunkQueue = new ArrayList<>();
    private int currentChunkIndex = 0;
    private float currentRate = 0.95f;
    private float currentPitch = 1.0f;
    private String playbackState = "idle"; // idle | playing | paused
    private String currentUtteranceId = "";

    private SpeechRecognizer speechRecognizer;

    @Override
    public void load() {
        super.load();
        initTts();
    }

    private void initTts() {
        mainHandler.post(() -> {
            if (tts != null) {
                try { tts.shutdown(); } catch (Exception ignored) {}
            }
            ttsReady = false;
            tts = new TextToSpeech(getContext(), status -> {
                if (status == TextToSpeech.SUCCESS) {
                    Locale trLocale = new Locale("tr", "TR");
                    turkishSupportCode = tts.isLanguageAvailable(trLocale);
                    if (turkishSupportCode < TextToSpeech.LANG_AVAILABLE) {
                        turkishSupportCode = tts.isLanguageAvailable(new Locale("tr"));
                    }
                    if (turkishSupportCode >= TextToSpeech.LANG_AVAILABLE) {
                        tts.setLanguage(trLocale);
                    }
                    ttsReady = true;
                    setupUtteranceListener();
                } else {
                    ttsReady = false;
                    turkishSupportCode = TextToSpeech.LANG_NOT_SUPPORTED;
                }
            });
        });
    }

    private void setupUtteranceListener() {
        if (tts == null) return;
        tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
            @Override
            public void onStart(String utteranceId) {
                if (!utteranceId.equals(currentUtteranceId)) return;
                JSObject ev = new JSObject();
                ev.put("state", "playing");
                ev.put("chunkIndex", currentChunkIndex);
                ev.put("totalChunks", chunkQueue.size());
                notifyListeners("ttsState", ev);
            }

            @Override
            public void onDone(String utteranceId) {
                if (!utteranceId.equals(currentUtteranceId)) return;
                mainHandler.post(() -> {
                    if (!"playing".equals(playbackState)) return;
                    currentChunkIndex++;
                    if (currentChunkIndex < chunkQueue.size()) {
                        speakCurrentChunk();
                    } else {
                        playbackState = "idle";
                        JSObject ev = new JSObject();
                        ev.put("state", "idle");
                        ev.put("completed", true);
                        notifyListeners("ttsState", ev);
                    }
                });
            }

            @Override
            public void onError(String utteranceId) {
                if (!utteranceId.equals(currentUtteranceId)) return;
                mainHandler.post(() -> {
                    playbackState = "idle";
                    JSObject ev = new JSObject();
                    ev.put("state", "error");
                    ev.put("message", "Android sesli okuma başlatılamadı.");
                    notifyListeners("ttsState", ev);
                });
            }
        });
    }

    @PluginMethod
    public void checkTts(PluginCall call) {
        JSObject ret = new JSObject();
        boolean hasTurkish = ttsReady && turkishSupportCode >= TextToSpeech.LANG_AVAILABLE;
        boolean missingData = turkishSupportCode == TextToSpeech.LANG_MISSING_DATA;
        ret.put("supported", ttsReady);
        ret.put("turkishInstalled", hasTurkish);
        ret.put("missingData", missingData);
        ret.put("state", playbackState);
        if (!ttsReady) {
            ret.put("message", "Cihazda Android Metin Okuma (TTS) motoru başlatılamadı.");
        } else if (!hasTurkish) {
            ret.put("message", "Cihazınızda Türkçe ses paketi yüklü değil. Ayarlar > Metin-Konuşma bölümünden Türkçe ses verisini indirebilirsiniz.");
        } else {
            ret.put("message", "Android Türkçe sesli okuma hazır.");
        }
        call.resolve(ret);
    }

    @PluginMethod
    public void openTtsSettings(PluginCall call) {
        mainHandler.post(() -> {
            try {
                Intent intent = new Intent("com.android.settings.TTS_SETTINGS");
                intent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(intent);
                call.resolve();
            } catch (Exception ex) {
                try {
                    Intent installIntent = new Intent(TextToSpeech.Engine.ACTION_INSTALL_TTS_DATA);
                    installIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    getContext().startActivity(installIntent);
                    call.resolve();
                } catch (Exception ex2) {
                    call.reject("TTS ayarları açılamadı: " + ex2.getMessage());
                }
            }
        });
    }

    @PluginMethod
    public void speak(PluginCall call) {
        String text = call.getString("text", "");
        float rate = call.getFloat("rate", 0.95f);
        float pitch = call.getFloat("pitch", 1.0f);

        if (text == null || text.trim().isEmpty()) {
            call.reject("Okunacak metin boş.");
            return;
        }
        if (!ttsReady || tts == null) {
            initTts();
            call.reject("Android ses motoru hazırlanıyor, birkaç saniye sonra tekrar deneyin.");
            return;
        }
        if (turkishSupportCode == TextToSpeech.LANG_MISSING_DATA || turkishSupportCode < TextToSpeech.LANG_AVAILABLE) {
            JSObject errData = new JSObject();
            errData.put("code", "TURKISH_VOICE_MISSING");
            call.reject("Cihazda Türkçe ses paketi eksik. Ayarlardan Türkçe sesi yükleyin.", "TURKISH_VOICE_MISSING");
            return;
        }

        mainHandler.post(() -> {
            tts.stop();
            chunkQueue.clear();
            String[] parts = text.split("(?<=[.!?])\\s+");
            for (String p : parts) {
                String trimmed = p.trim();
                if (!trimmed.isEmpty()) chunkQueue.add(trimmed);
            }
            if (chunkQueue.isEmpty()) chunkQueue.add(text.trim());

            currentChunkIndex = 0;
            currentRate = Math.max(0.5f, Math.min(2.0f, rate));
            currentPitch = Math.max(0.6f, Math.min(1.6f, pitch));
            playbackState = "playing";
            speakCurrentChunk();

            JSObject ret = new JSObject();
            ret.put("started", true);
            ret.put("chunks", chunkQueue.size());
            call.resolve(ret);
        });
    }

    private void speakCurrentChunk() {
        if (tts == null || currentChunkIndex >= chunkQueue.size()) return;
        String chunk = chunkQueue.get(currentChunkIndex);
        currentUtteranceId = UUID.randomUUID().toString();
        tts.setLanguage(new Locale("tr", "TR"));
        tts.setSpeechRate(currentRate);
        tts.setPitch(currentPitch);
        tts.speak(chunk, TextToSpeech.QUEUE_FLUSH, null, currentUtteranceId);
    }

    @PluginMethod
    public void pause(PluginCall call) {
        mainHandler.post(() -> {
            if ("playing".equals(playbackState) && tts != null) {
                playbackState = "paused";
                currentUtteranceId = "";
                tts.stop();
                JSObject ev = new JSObject();
                ev.put("state", "paused");
                notifyListeners("ttsState", ev);
            }
            JSObject ret = new JSObject();
            ret.put("state", playbackState);
            call.resolve(ret);
        });
    }

    @PluginMethod
    public void resume(PluginCall call) {
        mainHandler.post(() -> {
            if ("paused".equals(playbackState) && tts != null && currentChunkIndex < chunkQueue.size()) {
                playbackState = "playing";
                speakCurrentChunk();
                JSObject ev = new JSObject();
                ev.put("state", "playing");
                notifyListeners("ttsState", ev);
            }
            JSObject ret = new JSObject();
            ret.put("state", playbackState);
            call.resolve(ret);
        });
    }

    @PluginMethod
    public void stop(PluginCall call) {
        mainHandler.post(() -> {
            playbackState = "idle";
            currentUtteranceId = "";
            chunkQueue.clear();
            currentChunkIndex = 0;
            if (tts != null) {
                try { tts.stop(); } catch (Exception ignored) {}
            }
            JSObject ev = new JSObject();
            ev.put("state", "idle");
            notifyListeners("ttsState", ev);
            call.resolve();
        });
    }

    @PluginMethod
    public void checkMicPermission(PluginCall call) {
        boolean granted = ContextCompat.checkSelfPermission(getContext(), Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED;
        JSObject ret = new JSObject();
        ret.put("granted", granted);
        ret.put("speechRecognizerAvailable", SpeechRecognizer.isRecognitionAvailable(getContext()));
        call.resolve(ret);
    }

    @PluginMethod
    public void requestMicPermission(PluginCall call) {
        if (getPermissionState("microphone") == PermissionState.GRANTED) {
            JSObject ret = new JSObject();
            ret.put("granted", true);
            call.resolve(ret);
            return;
        }
        requestPermissionForAlias("microphone", call, "micPermissionCallback");
    }

    @PermissionCallback
    private void micPermissionCallback(PluginCall call) {
        boolean granted = getPermissionState("microphone") == PermissionState.GRANTED;
        JSObject ret = new JSObject();
        ret.put("granted", granted);
        call.resolve(ret);
    }

    @PluginMethod
    public void startListening(PluginCall call) {
        if (getPermissionState("microphone") != PermissionState.GRANTED) {
            requestPermissionForAlias("microphone", call, "listenAfterPermission");
            return;
        }
        startRecognizerInternal(call);
    }

    @PermissionCallback
    private void listenAfterPermission(PluginCall call) {
        if (getPermissionState("microphone") != PermissionState.GRANTED) {
            call.reject("Mikrofon izni reddedildi. Sesli konuşma için cihaz ayarlarından mikrofon izni verebilir veya metin kutusuna yazarak devam edebilirsiniz.", "MIC_DENIED");
            return;
        }
        startRecognizerInternal(call);
    }

    private void startRecognizerInternal(PluginCall call) {
        String lang = call.getString("language", "tr-TR");
        mainHandler.post(() -> {
            if (!SpeechRecognizer.isRecognitionAvailable(getContext())) {
                call.reject("Cihazda konuşma tanıma servisi bulunamadı. Metin girişini kullanabilirsiniz.");
                return;
            }
            if (speechRecognizer != null) {
                try { speechRecognizer.destroy(); } catch (Exception ignored) {}
            }
            speechRecognizer = SpeechRecognizer.createSpeechRecognizer(getContext());
            speechRecognizer.setRecognitionListener(new RecognitionListener() {
                @Override public void onReadyForSpeech(Bundle params) {}
                @Override public void onBeginningOfSpeech() {}
                @Override public void onRmsChanged(float rmsdB) {}
                @Override public void onBufferReceived(byte[] buffer) {}
                @Override public void onEndOfSpeech() {
                    JSObject ev = new JSObject();
                    ev.put("ended", true);
                    notifyListeners("sttEnd", ev);
                }

                @Override
                public void onError(int error) {
                    String msg = "Ses algılanamadı (kod " + error + "). Metin girişiyle devam edebilirsiniz.";
                    if (error == SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS) {
                        msg = "Mikrofon izni gerekli.";
                    } else if (error == SpeechRecognizer.ERROR_NO_MATCH || error == SpeechRecognizer.ERROR_SPEECH_TIMEOUT) {
                        msg = "Ses algılanamadı. Mikrofona yakın konuşup tekrar deneyin.";
                    }
                    JSObject ev = new JSObject();
                    ev.put("error", msg);
                    notifyListeners("sttError", ev);
                }

                @Override
                public void onResults(Bundle results) {
                    ArrayList<String> matches = results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                    if (matches != null && !matches.isEmpty()) {
                        JSObject ev = new JSObject();
                        ev.put("transcript", matches.get(0));
                        notifyListeners("sttResult", ev);
                    }
                }

                @Override
                public void onPartialResults(Bundle partialResults) {
                    ArrayList<String> matches = partialResults.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                    if (matches != null && !matches.isEmpty()) {
                        JSObject ev = new JSObject();
                        ev.put("transcript", matches.get(0));
                        notifyListeners("sttPartial", ev);
                    }
                }

                @Override public void onEvent(int eventType, Bundle params) {}
            });

            Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
            intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
            intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, lang);
            intent.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
            speechRecognizer.startListening(intent);
            call.resolve();
        });
    }

    @PluginMethod
    public void stopListening(PluginCall call) {
        mainHandler.post(() -> {
            if (speechRecognizer != null) {
                try { speechRecognizer.stopListening(); } catch (Exception ignored) {}
            }
            call.resolve();
        });
    }

    @Override
    protected void handleOnPause() {
        super.handleOnPause();
        mainHandler.post(() -> {
            if ("playing".equals(playbackState) && tts != null) {
                playbackState = "paused";
                currentUtteranceId = "";
                tts.stop();
                JSObject ev = new JSObject();
                ev.put("state", "paused");
                notifyListeners("ttsState", ev);
            }
        });
    }

    @Override
    protected void handleOnDestroy() {
        if (tts != null) {
            try { tts.shutdown(); } catch (Exception ignored) {}
        }
        if (speechRecognizer != null) {
            try { speechRecognizer.destroy(); } catch (Exception ignored) {}
        }
        super.handleOnDestroy();
    }
}
