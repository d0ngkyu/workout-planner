package io.github.d0ngkyu.workout;

import android.Manifest;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.provider.Settings;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

/** 상시 이동 기록 켜기/끄기, 권한, 저장된 기록 읽기 */
@CapacitorPlugin(name = "Timeline", permissions = {
    @Permission(alias = "location", strings = { Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION }),
    @Permission(alias = "background", strings = { Manifest.permission.ACCESS_BACKGROUND_LOCATION }),
    @Permission(alias = "activity", strings = { Manifest.permission.ACTIVITY_RECOGNITION }),
    @Permission(alias = "notify", strings = { Manifest.permission.POST_NOTIFICATIONS })
})
public class TimelinePlugin extends Plugin {
    private boolean granted(String alias) { return getPermissionState(alias) == PermissionState.GRANTED; }

    private JSObject status() {
        JSObject r = new JSObject();
        r.put("enabled", TimelineService.enabled(getContext()));
        r.put("mode", TimelineService.mode);
        r.put("location", granted("location"));
        r.put("background", Build.VERSION.SDK_INT < 29 || granted("background"));
        r.put("activity", Build.VERSION.SDK_INT < 29 || granted("activity"));
        PowerManager pm = (PowerManager) getContext().getSystemService(android.content.Context.POWER_SERVICE);
        r.put("battery", Build.VERSION.SDK_INT < 23 || (pm != null && pm.isIgnoringBatteryOptimizations(getContext().getPackageName())));
        return r;
    }

    @PluginMethod public void status(PluginCall call) { call.resolve(status()); }

    /** 켜기: 위치 → 움직임 감지 → (안드로이드 13+) 알림 → 서비스 시작. '항상 허용'은 따로 askBackground로 */
    @PluginMethod public void enable(PluginCall call) {
        if (!granted("location")) { requestPermissionForAlias("location", call, "afterLocation"); return; }
        afterLocation(call);
    }
    @PermissionCallback private void afterLocation(PluginCall call) {
        if (!granted("location")) { call.reject("위치 권한이 필요해요"); return; }
        if (Build.VERSION.SDK_INT >= 29 && !granted("activity")) { requestPermissionForAlias("activity", call, "afterActivity"); return; }
        afterActivity(call);
    }
    @PermissionCallback private void afterActivity(PluginCall call) {
        if (Build.VERSION.SDK_INT >= 33 && !granted("notify")) { requestPermissionForAlias("notify", call, "finishEnable"); return; }
        finishEnable(call);
    }
    @PermissionCallback private void finishEnable(PluginCall call) {
        TimelineService.setEnabled(getContext(), true);
        TimelineService.start(getContext());
        call.resolve(status());
    }

    /** '항상 허용' (안드로이드 11+는 설정 화면으로 이동) */
    @PluginMethod public void askBackground(PluginCall call) {
        if (Build.VERSION.SDK_INT < 29 || granted("background")) { call.resolve(status()); return; }
        requestPermissionForAlias("background", call, "afterBackground");
    }
    @PermissionCallback private void afterBackground(PluginCall call) {
        if (TimelineService.enabled(getContext())) TimelineService.start(getContext());
        call.resolve(status());
    }

    @PluginMethod public void disable(PluginCall call) {
        TimelineService.setEnabled(getContext(), false);
        TimelineService.stop(getContext());
        call.resolve(status());
    }

    /** 배터리 최적화 제외 요청(삼성 등에서 기록이 끊기지 않게) */
    @PluginMethod public void askBattery(PluginCall call) {
        try {
            Intent i = new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:" + getContext().getPackageName()));
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
        } catch (Exception e) {
            try { Intent i = new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS); i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK); getContext().startActivity(i); } catch (Exception ignored) { }
        }
        call.resolve();
    }

    @PluginMethod public void openAppSettings(PluginCall call) {
        Intent i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getContext().getPackageName()));
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        getContext().startActivity(i);
        call.resolve();
    }

    @PluginMethod public void days(PluginCall call) {
        JSArray a = new JSArray();
        for (String[] d : TimelineStore.days(getContext())) { JSObject o = new JSObject(); o.put("date", d[0]); o.put("n", Integer.parseInt(d[1])); a.put(o); }
        JSObject r = new JSObject(); r.put("days", a); call.resolve(r);
    }

    /** 하루치 기록 (CSV 문자열 그대로 → JS에서 해석) */
    @PluginMethod public void day(PluginCall call) {
        JSObject r = new JSObject(); r.put("csv", TimelineStore.read(getContext(), call.getString("date", ""))); call.resolve(r);
    }

    @PluginMethod public void clear(PluginCall call) {
        TimelineStore.delete(getContext(), call.getString("date"));
        call.resolve();
    }
}
