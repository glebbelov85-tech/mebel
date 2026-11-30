package ru.naumov.mebelshik;

import android.Manifest;
import android.content.ActivityNotFoundException;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.util.Base64;

import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.Locale;

/**
 * Мост приложения "Мебельщик" к телефону:
 *  - распознавание речи системной службой (как Web Speech API в браузере: start / result / error / end);
 *  - голос ответов (синтез речи телефона);
 *  - сохранение файлов в "Загрузки";
 *  - открытие внешних ссылок (WhatsApp, Telegram, сайты) в своих приложениях.
 */
@CapacitorPlugin(
    name = "Mebel",
    permissions = {
        @Permission(alias = "mic", strings = { Manifest.permission.RECORD_AUDIO }),
        @Permission(alias = "storage", strings = { Manifest.permission.WRITE_EXTERNAL_STORAGE })
    }
)
public class MebelPlugin extends Plugin {

    // ===================== распознавание речи =====================
    private SpeechRecognizer recognizer;
    private int sessionId = 0;
    private boolean sessionEnded = true;

    private void emit(int id, String type, JSObject extra) {
        JSObject o = extra != null ? extra : new JSObject();
        o.put("id", id);
        o.put("type", type);
        notifyListeners("golos", o);
    }

    private void endSession(int id) {
        if (id == sessionId && !sessionEnded) {
            sessionEnded = true;
            emit(id, "end", null);
        }
    }

    @PluginMethod
    public void listenStart(PluginCall call) {
        if (getPermissionState("mic") != PermissionState.GRANTED) {
            requestPermissionForAlias("mic", call, "micPermsCallback");
            return;
        }
        doListen(call);
    }

    @PermissionCallback
    private void micPermsCallback(PluginCall call) {
        if (getPermissionState("mic") == PermissionState.GRANTED) doListen(call);
        else call.reject("Нет разрешения на микрофон (permission)");
    }

    private void doListen(PluginCall call) {
        final int id = call.getInt("id", 0);
        final String lang = call.getString("lang", "ru-RU");
        final boolean interim = Boolean.TRUE.equals(call.getBoolean("interim", true));
        if (!SpeechRecognizer.isRecognitionAvailable(getContext())) {
            call.reject("Нет службы распознавания речи");
            return;
        }
        getActivity().runOnUiThread(() -> {
            try {
                // прошлый сеанс закрываем и сообщаем странице, что он закончился
                int prev = sessionId;
                if (recognizer != null) {
                    recognizer.cancel();
                    recognizer.destroy();
                    recognizer = null;
                }
                endSession(prev);

                sessionId = id;
                sessionEnded = false;
                recognizer = SpeechRecognizer.createSpeechRecognizer(getContext());
                recognizer.setRecognitionListener(new Listener(id));
                Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
                intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
                intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, lang);
                intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, lang);
                intent.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, interim);
                intent.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);
                intent.putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, getContext().getPackageName());
                // мастер говорит размеры с паузами - даём договорить
                intent.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS, 2000L);
                intent.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS, 2000L);
                recognizer.startListening(intent);
                call.resolve();
            } catch (Exception e) {
                sessionEnded = true;
                call.reject("Не удалось включить распознавание: " + e.getMessage());
            }
        });
    }

    @PluginMethod
    public void listenStop(PluginCall call) {
        final int id = call.getInt("id", 0);
        getActivity().runOnUiThread(() -> {
            if (recognizer != null && id == sessionId) recognizer.stopListening(); // результат придёт и сеанс закончится сам
            call.resolve();
        });
    }

    @PluginMethod
    public void listenAbort(PluginCall call) {
        final int id = call.getInt("id", 0);
        getActivity().runOnUiThread(() -> {
            if (recognizer != null && id == sessionId) {
                recognizer.cancel();
                endSession(id);
            }
            call.resolve();
        });
    }

    private class Listener implements RecognitionListener {
        private final int id;
        Listener(int id) { this.id = id; }

        @Override public void onReadyForSpeech(Bundle params) { if (id == sessionId) emit(id, "start", null); }
        @Override public void onBeginningOfSpeech() {}
        @Override public void onRmsChanged(float rmsdB) {}
        @Override public void onBufferReceived(byte[] buffer) {}
        @Override public void onEndOfSpeech() {}
        @Override public void onEvent(int eventType, Bundle params) {}

        @Override
        public void onPartialResults(Bundle b) {
            if (id != sessionId || sessionEnded) return;
            String t = first(b);
            if (t != null && !t.isEmpty()) {
                JSObject o = new JSObject();
                o.put("text", t);
                o.put("final", false);
                emit(id, "result", o);
            }
        }

        @Override
        public void onResults(Bundle b) {
            if (id != sessionId || sessionEnded) return;
            String t = first(b);
            if (t != null && !t.isEmpty()) {
                JSObject o = new JSObject();
                o.put("text", t);
                o.put("final", true);
                emit(id, "result", o);
            }
            endSession(id);
        }

        @Override
        public void onError(int code) {
            if (id != sessionId || sessionEnded) return;
            JSObject o = new JSObject();
            o.put("error", errorName(code));
            o.put("message", "code " + code);
            emit(id, "error", o);
            endSession(id);
        }
    }

    private static String first(Bundle b) {
        ArrayList<String> m = b == null ? null : b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
        return m != null && !m.isEmpty() ? m.get(0) : null;
    }

    private static String errorName(int code) {
        switch (code) {
            case SpeechRecognizer.ERROR_NO_MATCH:
            case SpeechRecognizer.ERROR_SPEECH_TIMEOUT:
                return "no-speech";
            case SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS:
                return "not-allowed";
            case SpeechRecognizer.ERROR_NETWORK:
            case SpeechRecognizer.ERROR_NETWORK_TIMEOUT:
            case SpeechRecognizer.ERROR_SERVER:
                return "network";
            case SpeechRecognizer.ERROR_AUDIO:
                return "audio-capture";
            case 12: // ERROR_LANGUAGE_NOT_SUPPORTED
            case 13: // ERROR_LANGUAGE_UNAVAILABLE
                return "language-not-supported";
            default:
                return "aborted"; // ERROR_CLIENT, ERROR_RECOGNIZER_BUSY и прочее - страница просто перезапустит
        }
    }

    // ===================== голос ответов =====================
    private TextToSpeech tts;
    private boolean ttsReady = false;
    private final ArrayList<Object[]> ttsPending = new ArrayList<>();

    private void ensureTts() {
        if (tts != null) return;
        tts = new TextToSpeech(getContext(), status -> {
            ttsReady = status == TextToSpeech.SUCCESS;
            if (ttsReady) {
                tts.setLanguage(new Locale("ru", "RU"));
                for (Object[] p : ttsPending) speakNow((String) p[0], (String) p[1], (Float) p[2], (Float) p[3]);
            } else {
                for (Object[] p : ttsPending) ttsEvent((String) p[1], "error");
            }
            ttsPending.clear();
        });
        tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
            @Override public void onStart(String uid) {}
            @Override public void onDone(String uid) { ttsEvent(uid, "end"); }
            @Override public void onError(String uid) { ttsEvent(uid, "error"); }
            @Override public void onStop(String uid, boolean interrupted) { ttsEvent(uid, "end"); }
        });
    }

    private void ttsEvent(String uid, String type) {
        JSObject o = new JSObject();
        try { o.put("id", Integer.parseInt(uid)); } catch (Exception e) { o.put("id", 0); }
        o.put("type", type);
        notifyListeners("tts", o);
    }

    private void speakNow(String text, String uid, float rate, float pitch) {
        tts.setSpeechRate(rate);
        tts.setPitch(pitch);
        Bundle p = new Bundle();
        tts.speak(text, TextToSpeech.QUEUE_FLUSH, p, uid);
    }

    @PluginMethod
    public void speak(PluginCall call) {
        String text = call.getString("text", "");
        String uid = String.valueOf(call.getInt("id", 0));
        float rate = call.getFloat("rate", 1f);
        float pitch = call.getFloat("pitch", 1f);
        ensureTts();
        if (ttsReady) speakNow(text, uid, rate, pitch);
        else ttsPending.add(new Object[] { text, uid, rate, pitch });
        call.resolve();
    }

    @PluginMethod
    public void speakStop(PluginCall call) {
        if (tts != null) tts.stop();
        ttsPending.clear();
        call.resolve();
    }

    // ===================== файлы в "Загрузки" =====================
    @PluginMethod
    public void saveDownload(PluginCall call) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q && getPermissionState("storage") != PermissionState.GRANTED) {
            requestPermissionForAlias("storage", call, "storagePermsCallback");
            return;
        }
        doSave(call);
    }

    @PermissionCallback
    private void storagePermsCallback(PluginCall call) {
        if (getPermissionState("storage") == PermissionState.GRANTED) doSave(call);
        else call.reject("Нет разрешения на память");
    }

    private void doSave(PluginCall call) {
        String name = call.getString("name", "fajl");
        String mime = call.getString("mime", "application/octet-stream");
        String data = call.getString("data", "");
        try {
            byte[] bytes = Base64.decode(data, Base64.DEFAULT);
            String saved = name;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                ContentResolver cr = getContext().getContentResolver();
                ContentValues v = new ContentValues();
                v.put(MediaStore.Downloads.DISPLAY_NAME, name);
                v.put(MediaStore.Downloads.MIME_TYPE, mime);
                v.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/Мебельщик");
                Uri uri = cr.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                if (uri == null) throw new Exception("нет доступа к Загрузкам");
                try (OutputStream os = cr.openOutputStream(uri)) { os.write(bytes); }
            } else {
                File dir = new File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS), "Мебельщик");
                if (!dir.exists() && !dir.mkdirs()) throw new Exception("не создать папку");
                File f = new File(dir, name);
                int n = 1;
                String base = name.contains(".") ? name.substring(0, name.lastIndexOf('.')) : name;
                String ext = name.contains(".") ? name.substring(name.lastIndexOf('.')) : "";
                while (f.exists()) { f = new File(dir, base + " (" + (n++) + ")" + ext); }
                try (FileOutputStream os = new FileOutputStream(f)) { os.write(bytes); }
                saved = f.getName();
            }
            JSObject r = new JSObject();
            r.put("name", saved);
            r.put("folder", "Загрузки/Мебельщик");
            call.resolve(r);
        } catch (Exception e) {
            call.reject("Не удалось сохранить: " + e.getMessage());
        }
    }

    // ===================== внешние ссылки =====================
    @PluginMethod
    public void openUrl(PluginCall call) {
        String url = call.getString("url", "");
        try {
            Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getActivity().startActivity(i);
            call.resolve();
        } catch (ActivityNotFoundException e) {
            call.reject("Нет приложения для ссылки");
        }
    }

    @Override
    protected void handleOnDestroy() {
        if (recognizer != null) { recognizer.destroy(); recognizer = null; }
        if (tts != null) { tts.shutdown(); tts = null; }
    }
}
