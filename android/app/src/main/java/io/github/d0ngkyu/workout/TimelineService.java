package io.github.d0ngkyu.workout;

import android.Manifest;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.content.pm.ServiceInfo;
import android.location.Location;
import android.os.Build;
import android.os.IBinder;
import android.os.Looper;
import androidx.core.app.NotificationCompat;
import androidx.core.content.ContextCompat;
import com.google.android.gms.location.ActivityRecognition;
import com.google.android.gms.location.ActivityTransition;
import com.google.android.gms.location.ActivityTransitionRequest;
import com.google.android.gms.location.DetectedActivity;
import com.google.android.gms.location.FusedLocationProviderClient;
import com.google.android.gms.location.LocationCallback;
import com.google.android.gms.location.LocationRequest;
import com.google.android.gms.location.LocationResult;
import com.google.android.gms.location.LocationServices;
import com.google.android.gms.location.Priority;
import java.util.ArrayList;
import java.util.List;

/**
 * 상시 이동 기록 (포그라운드 서비스, 알림 '조용히').
 * 배터리 절약: 멈춰 있으면 GPS를 끄고 저전력(와이파이·기지국) 위치를 가끔만, 움직이면 GPS를 20초·25m 간격으로.
 * 위치는 2분씩 모아서 받는다(배칭). 폰의 움직임 감지(Activity Transition)로 멈춤/이동을 빨리 알아챈다.
 */
public class TimelineService extends Service {
    static final String CH = "timeline", PREFS = "timeline";
    static final String ACT_STILL = "io.github.d0ngkyu.workout.TL_STILL", ACT_MOVE = "io.github.d0ngkyu.workout.TL_MOVE";
    static final int NOTI_ID = 7701;
    static volatile String mode = "off";

    private FusedLocationProviderClient fused;
    private Location lastSaved, anchor;
    private long anchorT = 0;
    private final LocationCallback cb = new LocationCallback() {
        @Override public void onLocationResult(LocationResult r) { for (Location l : r.getLocations()) onLocation(l); }
    };

    static boolean enabled(Context c) { return c.getSharedPreferences(PREFS, 0).getBoolean("enabled", false); }
    static void setEnabled(Context c, boolean on) { c.getSharedPreferences(PREFS, 0).edit().putBoolean("enabled", on).apply(); }

    static boolean canRun(Context c) {
        return ContextCompat.checkSelfPermission(c, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
            || ContextCompat.checkSelfPermission(c, Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED;
    }

    static void start(Context c) {
        if (!canRun(c)) return;
        Intent i = new Intent(c, TimelineService.class);
        try { if (Build.VERSION.SDK_INT >= 26) c.startForegroundService(i); else c.startService(i); } catch (Exception ignored) { }
    }
    static void stop(Context c) { c.stopService(new Intent(c, TimelineService.class)); }

    @Override public void onCreate() {
        super.onCreate();
        fused = LocationServices.getFusedLocationProviderClient(this);
    }

    @Override public int onStartCommand(Intent intent, int flags, int startId) {
        Notification n = notification("이동 경로를 기록하고 있어요");
        try {
            if (Build.VERSION.SDK_INT >= 29) startForeground(NOTI_ID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION);
            else startForeground(NOTI_ID, n);
        } catch (Exception e) { stopSelf(); return START_NOT_STICKY; }
        String a = intent == null ? null : intent.getAction();
        if (ACT_STILL.equals(a)) goStill();
        else if (ACT_MOVE.equals(a) || "off".equals(mode)) goMoving();
        if (intent == null || intent.getAction() == null) registerTransitions();
        return START_STICKY;
    }

    private Notification notification(String text) {
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= 26 && nm.getNotificationChannel(CH) == null) {
            NotificationChannel ch = new NotificationChannel(CH, "이동 기록", NotificationManager.IMPORTANCE_MIN);
            ch.setDescription("내가 다닌 곳을 기록하는 동안 표시돼요. 끄려면 앱 설정에서 이동 기록을 꺼 주세요.");
            ch.setShowBadge(false);
            nm.createNotificationChannel(ch);
        }
        Intent open = getPackageManager().getLaunchIntentForPackage(getPackageName());
        PendingIntent pi = PendingIntent.getActivity(this, 0, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        return new NotificationCompat.Builder(this, CH)
            .setSmallIcon(R.mipmap.ic_launcher).setContentTitle("운동 플래너 · 이동 기록").setContentText(text)
            .setOngoing(true).setSilent(true).setPriority(NotificationCompat.PRIORITY_MIN).setContentIntent(pi)
            .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_DEFERRED).build();
    }

    private void request(LocationRequest req) {
        try { fused.removeLocationUpdates(cb); fused.requestLocationUpdates(req, cb, Looper.getMainLooper()); } catch (SecurityException ignored) { }
    }

    /** 움직이는 중: GPS 포함 정확한 위치, 20초 간격·25m 이상 움직였을 때, 2분씩 모아서 */
    void goMoving() {
        mode = "moving";
        anchor = null; anchorT = 0;
        request(new LocationRequest.Builder(Priority.PRIORITY_HIGH_ACCURACY, 20_000)
            .setMinUpdateIntervalMillis(10_000).setMinUpdateDistanceMeters(25).setMaxUpdateDelayMillis(120_000).build());
    }

    /** 멈춰 있음: GPS 끔. 와이파이·기지국 위치를 10분에 한 번, 다른 앱이 받은 위치도 공짜로 받음 */
    void goStill() {
        mode = "still";
        request(new LocationRequest.Builder(Priority.PRIORITY_BALANCED_POWER_ACCURACY, 600_000)
            .setMinUpdateIntervalMillis(120_000).setMaxUpdateDelayMillis(900_000).build());
    }

    void onLocation(Location l) {
        if (l.getAccuracy() > 150) return;
        long t = l.getTime();
        // 저장: 25m 넘게 움직였거나, 15분이 지났을 때
        if (lastSaved == null || lastSaved.distanceTo(l) >= 25 || t - lastSaved.getTime() >= 15 * 60_000) {
            if (lastSaved == null || l.getAccuracy() <= 60 || lastSaved.distanceTo(l) > l.getAccuracy() * 2) {
                TimelineStore.append(this, t, l.getLatitude(), l.getLongitude(), l.getAccuracy(), l.hasSpeed() ? l.getSpeed() : -1);
                lastSaved = l;
            }
        }
        // 움직임 감지 센서가 없거나 늦을 때를 대비해 위치로도 판단
        if ("moving".equals(mode)) {
            if (anchor == null || anchor.distanceTo(l) > 60) { anchor = l; anchorT = t; }
            else if (t - anchorT > 5 * 60_000) goStill(); // 5분 동안 60m 안
        } else if ("still".equals(mode)) {
            if (anchor == null) { anchor = l; anchorT = t; }
            else if (anchor.distanceTo(l) > Math.max(150, l.getAccuracy() * 2)) goMoving();
        }
    }

    private void registerTransitions() {
        if (Build.VERSION.SDK_INT >= 29 && ContextCompat.checkSelfPermission(this, Manifest.permission.ACTIVITY_RECOGNITION) != PackageManager.PERMISSION_GRANTED) return;
        List<ActivityTransition> list = new ArrayList<>();
        list.add(new ActivityTransition.Builder().setActivityType(DetectedActivity.STILL).setActivityTransition(ActivityTransition.ACTIVITY_TRANSITION_ENTER).build());
        list.add(new ActivityTransition.Builder().setActivityType(DetectedActivity.STILL).setActivityTransition(ActivityTransition.ACTIVITY_TRANSITION_EXIT).build());
        for (int type : new int[] { DetectedActivity.WALKING, DetectedActivity.RUNNING, DetectedActivity.ON_BICYCLE, DetectedActivity.IN_VEHICLE })
            list.add(new ActivityTransition.Builder().setActivityType(type).setActivityTransition(ActivityTransition.ACTIVITY_TRANSITION_ENTER).build());
        try { ActivityRecognition.getClient(this).requestActivityTransitionUpdates(new ActivityTransitionRequest(list), TimelineReceiver.transitionIntent(this)); } catch (SecurityException ignored) { }
    }

    @Override public void onDestroy() {
        mode = "off";
        try { fused.removeLocationUpdates(cb); } catch (Exception ignored) { }
        try { ActivityRecognition.getClient(this).removeActivityTransitionUpdates(TimelineReceiver.transitionIntent(this)); } catch (Exception ignored) { }
        super.onDestroy();
    }

    @Override public IBinder onBind(Intent intent) { return null; }
}
