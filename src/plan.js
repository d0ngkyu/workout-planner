// 주간 계획과 점진적 증가 규칙 (화면과 분리된 순수 함수 — tests/에서 검사)
import { EXERCISES } from './exercises.js';

export const ROUTINES = {
  strength: { title: '근력 운동', minutes: 35, items: ['squat', 'pushup', 'bridge', 'superman', 'plank'],
    warmup: ['armcircle', 'catcow', 'legswing', 'highknee'], cooldown: ['quadstretch', 'hamstring', 'hipflexor', 'shoulder', 'child'] },
  cardio: { title: '걷기 + 자세 스트레칭', minutes: 30, items: ['walk20', 'chest', 'chintuck', 'catcow'],
    warmup: ['armcircle', 'legswing'], cooldown: ['calfstretch', 'quadstretch', 'hamstring'] },
  outdoor: { title: '야외 걷기', minutes: 50, items: ['walk45'], warmup: ['armcircle', 'legswing'], cooldown: ['calfstretch', 'quadstretch', 'hamstring', 'hipflexor'] },
  rest: { title: '쉬는 날', minutes: 0, items: [], warmup: [], cooldown: [] },
};
// 4주 단계 프로그램: 근력 운동 날의 본 운동만 바뀐다
export const PROGRAMS = {
  home: [['squat', 'pushup', 'bridge', 'superman', 'plank'], ['revlunge', 'pushup', 'slbridge', 'birddog', 'sideplank'], ['bulgarian', 'declinepush', 'slbridge', 'supermanhold', 'shouldertap']],
  gym: [['legpress', 'chestpress', 'latpulldown', 'machinerow', 'plank'], ['gobletsquat', 'chestpress', 'latpulldown', 'machinerow', 'sideplank'], ['gobletsquat', 'revlunge', 'chestpress', 'latpulldown', 'machinerow', 'shouldertap']],
};
export const PHASE_NAMES = ['1단계 · 기초 다지기', '2단계 · 한 단계 업', '3단계 · 실력자'];
export const PHASE_WEEKS = 4, PHASE_SESSIONS = 10;
export function routineFor(kind, program = {}) {
  const r = ROUTINES[kind];
  if (kind !== 'strength') return r;
  const place = program.place === 'gym' ? 'gym' : 'home', phase = Math.min(2, Math.max(0, (program.phase || 1) - 1));
  return { ...r, title: place === 'gym' ? '헬스장 근력 운동' : r.title, items: PROGRAMS[place][phase] };
}
// 다음 단계로 갈 준비: 이번 단계 시작 후 4주 이상 + 근력 운동 10회 이상
export function phaseProgress(log, program = {}, today = new Date()) {
  const since = program.since || '0000-00-00';
  const sessions = Object.entries(log).filter(([k, e]) => k >= since && e.status === 'done' && e.kind === 'strength' && !e.mini).length;
  const [y, m, d] = since === '0000-00-00' ? [today.getFullYear(), today.getMonth() + 1, today.getDate()] : since.split('-').map(Number);
  const weeks = Math.floor((today - new Date(y, m - 1, d)) / (7 * 864e5));
  const phase = program.phase || 1;
  return { phase, weeks, sessions, ready: phase < 3 && weeks >= PHASE_WEEKS && sessions >= PHASE_SESSIONS };
}
// 쉬는 날·근육통 있는 날 하는 회복 스트레칭 (선택, 약 10분)
export const RECOVERY = ['catcow', 'child', 'hipflexor', 'hamstring', 'quadstretch', 'shoulder', 'chest', 'calfstretch'];
// 대략적인 시간(분)
export function phaseMinutes(ids, EX) {
  let sec = 0;
  for (const id of ids) { const e = EX[id]; sec += (e.unit === '초' ? e.start : e.unit === '분' ? e.start * 60 : e.start * 3) * e.sets + (e.rest || 0) * (e.sets - 1) + 10; }
  return Math.max(1, Math.round(sec / 60));
}
// 일=0 … 토=6
export const WEEK = { 0: 'rest', 1: 'strength', 2: 'cardio', 3: 'strength', 4: 'cardio', 5: 'strength', 6: 'outdoor' };
export const MORNING = ['chest', 'chintuck'];
export const DAY_NAMES = ['일', '월', '화', '수', '목', '금', '토'];

export function dayKind(date) { return WEEK[date.getDay()]; }

export function dateKey(d) {
  const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, '0'), day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function defaultLevels() {
  const out = {};
  for (const [id, ex] of Object.entries(EXERCISES)) out[id] = ex.start;
  return out;
}

// results: { 운동id: [세트별 수행량] }. 모든 세트가 목표 이상이면 성공.
// 2회 연속 성공하면 목표를 step만큼 올린다(최대 max).
export function applyProgress(levels, okStreak, results) {
  const nextLevels = { ...levels }, nextStreak = { ...okStreak }, changes = [];
  for (const [id, sets] of Object.entries(results)) {
    const ex = EXERCISES[id];
    if (!ex || !ex.step || !Array.isArray(sets) || sets.length === 0) continue;
    const target = levels[id] ?? ex.start;
    const ok = sets.length >= ex.sets && sets.every((v) => Number(v) >= target);
    nextStreak[id] = ok ? (okStreak[id] || 0) + 1 : 0;
    if (ok && nextStreak[id] >= 2 && target < ex.max) {
      nextLevels[id] = Math.min(ex.max, target + ex.step);
      nextStreak[id] = 0;
      changes.push({ id, from: target, to: nextLevels[id] });
    }
  }
  return { levels: nextLevels, okStreak: nextStreak, changes };
}

// 연속 기록: 오늘부터 거꾸로, 쉬는 날은 건너뛰고 '완료'인 날만 센다.
// 오늘이 아직 안 끝났으면 오늘은 세지 않고 어제부터 본다.
export function streakDays(log, today) {
  let n = 0;
  const d = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (log[dateKey(d)]?.status !== 'done') d.setDate(d.getDate() - 1);
  for (let i = 0; i < 400; i++) {
    if (dayKind(d) !== 'rest') {
      if (log[dateKey(d)]?.status === 'done') n++;
      else break;
    }
    d.setDate(d.getDate() - 1);
  }
  return n;
}

// 이번 주(월요일 시작) 건너뛴 횟수
export function skipsThisWeek(log, today) {
  const d = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const back = (d.getDay() + 6) % 7;
  let n = 0;
  for (let i = 0; i <= back; i++) {
    const x = new Date(d); x.setDate(d.getDate() - i);
    if (log[dateKey(x)]?.status === 'skipped') n++;
  }
  return n;
}

// 알림 시각이 지났는데 오늘 운동을 안 했는지
export function isOverdue(log, now, remindAt) {
  if (dayKind(now) === 'rest') return false;
  if (log[dateKey(now)]) return false;
  const [h, m] = remindAt.split(':').map(Number);
  return now.getHours() * 60 + now.getMinutes() >= h * 60 + m;
}
