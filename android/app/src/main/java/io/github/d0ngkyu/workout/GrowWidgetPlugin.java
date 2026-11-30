package io.github.d0ngkyu.workout;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** 앱(JS)이 키우기 상태를 저장하면 바탕화면 위젯을 다시 그린다. */
@CapacitorPlugin(name = "GrowWidget")
public class GrowWidgetPlugin extends Plugin {
    @PluginMethod public void update(PluginCall call) {
        String data = call.getString("data", "{}");
        getContext().getSharedPreferences("grow_widget", 0).edit()
            .putString("data", data).putLong("updated", System.currentTimeMillis()).apply();
        GrowWidgetProvider.refresh(getContext());
        call.resolve();
    }
}
