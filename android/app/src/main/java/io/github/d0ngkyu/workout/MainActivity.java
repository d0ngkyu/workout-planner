package io.github.d0ngkyu.workout;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override public void onCreate(android.os.Bundle savedInstanceState) {
        registerPlugin(GrowWidgetPlugin.class);
        registerPlugin(StepCounterPlugin.class);
        registerPlugin(TimelinePlugin.class);
        super.onCreate(savedInstanceState);
    }
}
