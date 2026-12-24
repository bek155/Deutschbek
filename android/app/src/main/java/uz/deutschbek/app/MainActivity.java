package uz.deutschbek.app;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override public void onCreate(Bundle savedInstanceState) {
        registerPlugin(DeutschbekSpeech.class);
        super.onCreate(savedInstanceState);
    }
}
