package io.github.d0ngkyu.workout;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.widget.RemoteViews;
import org.json.JSONObject;
import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.Locale;

/** 바탕화면 '키우기' 위젯: 캐릭터, 레벨, 경험치 막대, 오늘 운동 여부, 연속 일수. */
public class GrowWidgetProvider extends AppWidgetProvider {
    @Override public void onUpdate(Context context, AppWidgetManager manager, int[] ids) { refresh(context); }

    static int image(Context context, String species, String stage, boolean happy) {
        String name = "chara_" + species + "_" + stage + (happy ? "_happy" : "_sad");
        int id = context.getResources().getIdentifier(name, "drawable", context.getPackageName());
        if (id == 0) id = context.getResources().getIdentifier("chara_bean_" + stage + (happy ? "_happy" : "_sad"), "drawable", context.getPackageName());
        return id != 0 ? id : R.drawable.chara_bean_egg_happy;
    }

    public static void refresh(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int[] ids = manager.getAppWidgetIds(new ComponentName(context, GrowWidgetProvider.class));
        SharedPreferences prefs = context.getSharedPreferences("grow_widget", 0);
        String today = new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date());
        int dow = Calendar.getInstance().get(Calendar.DAY_OF_WEEK); // 1=일요일
        String name = "근육콩", species = "bean", stage = "egg", stageName = "알", title = "Lv.1", mood = "앱을 열어 캐릭터를 만나 보세요", status = "운동하면 캐릭터가 자라요", footer = "열기 →";
        int pct = 0;
        boolean happy = true;
        try {
            JSONObject d = new JSONObject(prefs.getString("data", "{}"));
            if (d.has("level")) {
                name = d.optString("name", name);
                stage = d.optString("stage", stage);
                species = d.optString("species", species);
                stageName = d.optString("stageName", stageName);
                pct = d.optInt("pct", 0);
                title = "Lv." + d.optInt("level", 1) + " " + stageName;
                int streak = d.optInt("streak", 0);
                boolean sameDay = today.equals(d.optString("date"));
                boolean done = sameDay && d.optBoolean("todayDone", false);
                if (dow == Calendar.SUNDAY) {
                    status = "😴 오늘은 쉬는 날 · 회복 스트레칭 +30XP";
                    mood = "푹 쉬고 내일 같이 운동해요!";
                } else if (done) {
                    status = "✅ 오늘 운동 완료!" + (streak > 0 ? " 🔥" + streak + "일 연속" : "");
                    mood = sameDay ? d.optString("mood", "오늘도 해냈다!") : "오늘도 해냈다!";
                } else {
                    status = "💪 오늘 운동 아직이에요 · " + d.optString("remindAt", "22:00") + " · +100XP";
                    mood = sameDay ? d.optString("mood", "같이 운동해요!") : "오늘 운동하면 경험치 +100!";
                    happy = sameDay ? !d.optBoolean("sad", false) : d.optInt("missed", 0) < 1;
                }
                footer = streak > 0 && !done ? "🔥 연속 " + streak + "일 · 끊기지 않게! →" : "앱 열기 →";
            }
        } catch (Exception ignored) { /* 아직 앱에서 저장한 상태가 없음 */ }

        Intent launch = new Intent(context, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent open = PendingIntent.getActivity(context, 8200, launch, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        for (int id : ids) {
            RemoteViews view = new RemoteViews(context.getPackageName(), R.layout.grow_widget);
            view.setImageViewResource(R.id.grow_chara, image(context, species, stage, happy));
            view.setTextViewText(R.id.grow_name, name);
            view.setTextViewText(R.id.grow_level, title);
            view.setProgressBar(R.id.grow_xp, 100, Math.max(0, Math.min(100, pct)), false);
            view.setTextViewText(R.id.grow_mood, mood);
            view.setTextViewText(R.id.grow_status, status);
            view.setTextViewText(R.id.grow_footer, footer);
            view.setOnClickPendingIntent(R.id.grow_root, open);
            manager.updateAppWidget(id, view);
        }
    }
}
