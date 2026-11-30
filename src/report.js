// 주간 리포트 (월~일). 순수 함수 → 테스트 가능
import { dayKind, dateKey } from './plan.js';
import { dayTotals, targetKcal, burnKcal, latestWeight } from './profile.js';
import { dayXp } from './grow.js';

export function mondayOf(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7)); }

export function weeklyReport(S, monday) {
  const days = Array.from({ length: 7 }, (_, i) => new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i));
  const keys = days.map(dateKey);
  const r = { from: keys[0], to: keys[6], planned: 0, done: 0, skipped: 0, minutes: 0, burn: 0, stretches: 0, xp: 0,
    mealDays: 0, avgKcal: null, runKm: 0, runs: 0, target: S.profile ? targetKcal(S.profile) : null, waterDays: 0, weightStart: null, weightEnd: null, days: [] };
  let kcalSum = 0;
  for (let i = 0; i < 7; i++) {
    const k = keys[i], e = S.log?.[k], kind = dayKind(days[i]);
    if (kind !== 'rest') r.planned++;
    const kg = latestWeight(S.weights, S.profile?.weight ?? null, k);
    if (e?.status === 'done') {
      r.done++; r.minutes += e.minutes || 0; r.burn += burnKcal(e.mini ? 'mini' : e.kind, kg, e.minutes || 0);
      r.stretches += (e.warm ? 1 : 0) + (e.cool ? 1 : 0);
    } else if (e?.status === 'skipped') r.skipped++;
    if (S.morning?.[k]) { r.stretches++; r.minutes += S.morningMin?.[k] || 0; }
    if (S.recovery?.[k]) { r.stretches++; r.minutes += S.recovery[k] || 0; }
    const meals = S.meals?.[k] || {};
    if (Object.keys(meals).length) { r.mealDays++; kcalSum += dayTotals(meals).kcal; }
    if ((S.water?.[k] || 0) >= 8) r.waterDays++;
    if (S.weights?.[k] != null) { if (r.weightStart == null) r.weightStart = S.weights[k]; r.weightEnd = S.weights[k]; }
    for (const run of (S.runs || []).filter((x) => dateKey(new Date(x.start)) === k)) {
      r.runs++; r.runKm += run.dist / 1000; r.burn += run.kcal || 0;
      if (!(e?.fromRun === run.id)) r.minutes += Math.round(run.sec / 60);
    }
    r.xp += dayXp(S, k).reduce((a, [, v]) => a + v, 0);
    r.days.push({ key: k, kind, status: e?.status || null });
  }
  if (r.weightStart == null) { const w = latestWeight(S.weights, null, keys[0]); if (w != null) r.weightStart = w; }
  r.runKm = Math.round(r.runKm * 10) / 10;
  r.avgKcal = r.mealDays ? Math.round(kcalSum / r.mealDays) : null;
  r.rate = r.planned ? Math.round((r.done / r.planned) * 100) : 0;
  r.weightChange = r.weightStart != null && r.weightEnd != null ? Math.round((r.weightEnd - r.weightStart) * 10) / 10 : null;
  return r;
}

// 한 줄 평
export function reportComment(r, prev) {
  if (r.rate >= 100) return '🏆 계획한 운동을 전부 해냈어요! 최고의 한 주!';
  if (r.rate >= 80) return '🔥 거의 다 했어요. 이 페이스면 목표에 금방 가요.';
  if (prev && r.done > prev.done) return `📈 지난주보다 ${r.done - prev.done}번 더 운동했어요. 잘 하고 있어요!`;
  if (r.rate >= 50) return '🙂 절반 넘게 했어요. 다음 주엔 한 번만 더 해봐요.';
  if (r.done > 0) return '🌱 시작이 반! 다음 주엔 월·수·금 근력만이라도 꼭 챙겨요.';
  return '💤 이번 주는 쉬었네요. 다음 주 월요일, 5분 버전부터 다시 시작해요.';
}
