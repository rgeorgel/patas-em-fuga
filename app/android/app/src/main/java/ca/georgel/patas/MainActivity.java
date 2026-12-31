package ca.georgel.patas;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(CompartilharPlugin.class); // antes do super, que é quem liga os plugins
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
    }
}
