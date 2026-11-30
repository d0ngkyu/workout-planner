package io.github.d0ngkyu.workout;

import android.content.Context;
import java.io.BufferedReader;
import java.io.File;
import java.io.FileReader;
import java.io.FileWriter;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Date;
import java.util.List;
import java.util.Locale;

/** 이동 기록 저장소: 앱 내부 폴더 timeline/날짜.csv 에 "시각ms,위도,경도,정확도m,속도m/s" 한 줄씩. 폰 밖으로 보내지 않는다. */
public class TimelineStore {
    static File dir(Context c) { File d = new File(c.getFilesDir(), "timeline"); if (!d.exists()) d.mkdirs(); return d; }
    static String day(long t) { return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date(t)); }

    static synchronized void append(Context c, long t, double lat, double lng, float acc, float speed) {
        try (FileWriter w = new FileWriter(new File(dir(c), day(t) + ".csv"), true)) {
            w.write(t + "," + String.format(Locale.US, "%.6f,%.6f", lat, lng) + "," + Math.round(acc) + "," + String.format(Locale.US, "%.1f", speed) + "\n");
        } catch (Exception ignored) { }
    }

    static synchronized String read(Context c, String day) {
        File f = new File(dir(c), day + ".csv");
        if (!f.exists()) return "";
        StringBuilder sb = new StringBuilder();
        try (BufferedReader r = new BufferedReader(new FileReader(f))) { String line; while ((line = r.readLine()) != null) sb.append(line).append('\n'); } catch (Exception ignored) { }
        return sb.toString();
    }

    /** 날짜별 저장된 줄 수 (오래된 → 최근) */
    static synchronized List<String[]> days(Context c) {
        File[] fs = dir(c).listFiles((d, n) -> n.endsWith(".csv"));
        List<String[]> out = new ArrayList<>();
        if (fs == null) return out;
        Arrays.sort(fs);
        for (File f : fs) {
            int n = 0;
            try (BufferedReader r = new BufferedReader(new FileReader(f))) { while (r.readLine() != null) n++; } catch (Exception ignored) { }
            out.add(new String[] { f.getName().replace(".csv", ""), String.valueOf(n) });
        }
        return out;
    }

    static synchronized void delete(Context c, String day) {
        if (day == null) { File[] fs = dir(c).listFiles(); if (fs != null) for (File f : fs) f.delete(); }
        else new File(dir(c), day + ".csv").delete();
    }
}
