// 앱이 꺼져 있어도 오는 예약 알림 목록 (안드로이드 앱 전용, 순수 함수 → 테스트 가능)
import { ROUTINES, dayKind, dateKey } from './plan.js';

export const NAG_MINUTES = [0, 30, 60, 90, 120]; // 운동 알림 후 다시 알리는 간격
export const DAYS_AHEAD = 14;

function at(day, hhmm, plusMin = 0) {
  const [h, m] = hhmm.split(':').map(Number);
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), h, m + plusMin);
}
// 날짜+종류로 겹치지 않는 숫자 id (안드로이드 알림 id는 32비트 정수)
export function notifId(day, kind, n = 0) {
  const base = Number(dateKey(day).replace(/-/g, '').slice(2)); // 예: 261130
  return base * 100 + (kind === 'morning' ? 90 : n);
}

// state: { log, morning, settings:{remindAt, morningAt} }
export function buildSchedule(state, now = new Date(), days = DAYS_AHEAD) {
  const out = [];
  const { remindAt, morningAt } = state.settings;
  for (let i = 0; i < days; i++) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    const key = dateKey(day), kind = dayKind(day);
    if (morningAt && !state.morning?.[key]) {
      const t = at(day, morningAt);
      if (t > now) out.push({ id: notifId(day, 'morning'), at: t, title: '☀️ 아침 자세 스트레칭', body: '가슴 펴기 + 턱 당기기 3분이면 끝!' });
    }
    if (kind === 'rest' || state.log?.[key]) continue; // 쉬는 날·이미 완료/건너뜀
    const r = ROUTINES[kind];
    NAG_MINUTES.forEach((plus, n) => {
      const t = at(day, remindAt, plus);
      if (t <= now) return;
      out.push({
        id: notifId(day, 'workout', n), at: t,
        title: n === 0 ? '💪 운동할 시간이에요' : `⏰ 아직 운동 안 했어요! (${n}번째 알림)`,
        body: n === 0 ? `${r.title} ${r.minutes}분. 지금 시작하면 금방 끝나요.` : `${r.title} ${r.minutes}분. 끝낼 때까지 계속 알려줄게요.`,
      });
    });
  }
  return out;
}
