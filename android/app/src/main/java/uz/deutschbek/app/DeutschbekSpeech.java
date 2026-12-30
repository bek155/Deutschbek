package uz.deutschbek.app;

import android.speech.tts.TextToSpeech;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.Locale;

@CapacitorPlugin(name = "DeutschbekSpeech")
public class DeutschbekSpeech extends Plugin {
    private TextToSpeech speaker;
    private boolean ready;

    @Override public void load() {
        speaker = new TextToSpeech(getContext(), status -> {
            if (status == TextToSpeech.SUCCESS && speaker != null) {
                ready = speaker.setLanguage(Locale.GERMANY) >= TextToSpeech.LANG_AVAILABLE;
            }
        });
    }

    @PluginMethod public void speak(PluginCall call) {
        String text = call.getString("text");
        if (text == null || text.trim().isEmpty() || text.length() > 4000) {
            call.reject("Invalid text"); return;
        }
        getActivity().runOnUiThread(() -> {
            if (!ready || speaker == null) { call.reject("German voice unavailable"); return; }
            int result = speaker.speak(text, Boolean.TRUE.equals(call.getBoolean("queue")) ? TextToSpeech.QUEUE_ADD : TextToSpeech.QUEUE_FLUSH, null, call.getCallbackId());
            if (result == TextToSpeech.ERROR) call.reject("Speech failed");
            else call.resolve();
        });
    }

    @PluginMethod public void stop(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            if (speaker != null) speaker.stop();
            call.resolve();
        });
    }

    @Override protected void handleOnDestroy() {
        if (speaker != null) { speaker.stop(); speaker.shutdown(); speaker = null; }
        ready = false;
    }
}
