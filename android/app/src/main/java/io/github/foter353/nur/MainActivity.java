package io.github.foter353.nur;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        // Вёрстка рассчитана на обычный масштаб, а размер текста Корана меняется в самом приложении
        getBridge().getWebView().getSettings().setTextZoom(100);
    }
}
