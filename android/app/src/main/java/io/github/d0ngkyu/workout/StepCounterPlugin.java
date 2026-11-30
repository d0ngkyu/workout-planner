package io.github.d0ngkyu.workout;

import android.Manifest;
import android.content.Context;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.os.Build;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

/** 폰의 걸음 센서(TYPE_STEP_COUNTER)로 러닝 중 걸음 수를 센다. 케이던스 계산용. */
@CapacitorPlugin(name = "StepCounter", permissions = {
    @Permission(alias = "activity", strings = { Manifest.permission.ACTIVITY_RECOGNITION })
})
public class StepCounterPlugin extends Plugin implements SensorEventListener {
    private SensorManager manager;
    private float base = -1f, latest = -1f;

    @PluginMethod public void start(PluginCall call) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q && getPermissionState("activity") != PermissionState.GRANTED) {
            requestPermissionForAlias("activity", call, "permissionDone");
            return;
        }
        begin(call);
    }

    @PermissionCallback private void permissionDone(PluginCall call) {
        if (getPermissionState("activity") == PermissionState.GRANTED) begin(call);
        else { JSObject r = new JSObject(); r.put("available", false); call.resolve(r); }
    }

    private void begin(PluginCall call) {
        manager = (SensorManager) getContext().getSystemService(Context.SENSOR_SERVICE);
        Sensor sensor = manager == null ? null : manager.getDefaultSensor(Sensor.TYPE_STEP_COUNTER);
        JSObject r = new JSObject();
        if (sensor == null) { r.put("available", false); call.resolve(r); return; }
        base = -1f; latest = -1f;
        manager.registerListener(this, sensor, SensorManager.SENSOR_DELAY_NORMAL);
        r.put("available", true);
        call.resolve(r);
    }

    @PluginMethod public void get(PluginCall call) {
        JSObject r = new JSObject();
        r.put("steps", base < 0 || latest < 0 ? 0 : Math.round(latest - base));
        call.resolve(r);
    }

    @PluginMethod public void stop(PluginCall call) {
        if (manager != null) manager.unregisterListener(this);
        call.resolve();
    }

    @Override public void onSensorChanged(SensorEvent event) {
        latest = event.values[0];
        if (base < 0) base = latest;
    }

    @Override public void onAccuracyChanged(Sensor sensor, int accuracy) { }

    @Override protected void handleOnDestroy() {
        if (manager != null) manager.unregisterListener(this);
    }
}
