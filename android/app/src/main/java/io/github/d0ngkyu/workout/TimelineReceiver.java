package io.github.d0ngkyu.workout;

import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import com.google.android.gms.location.ActivityTransition;
import com.google.android.gms.location.ActivityTransitionEvent;
import com.google.android.gms.location.ActivityTransitionResult;
import com.google.android.gms.location.DetectedActivity;

/** 폰 재시작 뒤 다시 기록 시작 + 움직임 감지(멈춤/이동)를 서비스에 전달 */
public class TimelineReceiver extends BroadcastReceiver {
    static final String ACT_TRANSITION = "io.github.d0ngkyu.workout.TL_TRANSITION";

    static PendingIntent transitionIntent(Context c) {
        Intent i = new Intent(c, TimelineReceiver.class).setAction(ACT_TRANSITION);
        int f = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0);
        return PendingIntent.getBroadcast(c, 77, i, f);
    }

    @Override public void onReceive(Context c, Intent intent) {
        String a = intent.getAction();
        if (Intent.ACTION_BOOT_COMPLETED.equals(a) || Intent.ACTION_MY_PACKAGE_REPLACED.equals(a)) {
            if (TimelineService.enabled(c)) TimelineService.start(c);
            return;
        }
        if (ACT_TRANSITION.equals(a) && ActivityTransitionResult.hasResult(intent)) {
            ActivityTransitionResult r = ActivityTransitionResult.extractResult(intent);
            if (r == null || !TimelineService.enabled(c)) return;
            ActivityTransitionEvent last = r.getTransitionEvents().get(r.getTransitionEvents().size() - 1);
            boolean still = last.getActivityType() == DetectedActivity.STILL && last.getTransitionType() == ActivityTransition.ACTIVITY_TRANSITION_ENTER;
            Intent s = new Intent(c, TimelineService.class).setAction(still ? TimelineService.ACT_STILL : TimelineService.ACT_MOVE);
            try { if (Build.VERSION.SDK_INT >= 26) c.startForegroundService(s); else c.startService(s); } catch (Exception ignored) { }
        }
    }
}
