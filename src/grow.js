// 캐릭터 키우기: 기록에서 경험치·레벨·능력치·배지를 계산한다 (순수 함수 → 테스트 가능)
import { dayKind, dateKey } from './plan.js';
import { runXp } from './run.js';

const runsOn = (S, key) => (S.runs || []).filter((r) => dateKey(new Date(r.start)) === key);

export const XP = {
  workout: 100, mini: 40, warm: 15, cool: 15, morning: 20, recovery: 30,
  meal: 5, mealMax: 20, water: 10, weight: 10, streakPer: 5, streakCap: 10, levelUp: 30,
};
export const WATER_GOAL = 8; // 250ml × 8 = 2L

// 레벨 n → n+1 에 필요한 경험치. 갈수록 많이 필요하다(오래 꾸준히 해야 자람):
// 100, 158, 232, 322, 428 … Lv.10→11 약 1,300 · Lv.20→21 약 4,300 · Lv.30→31 약 9,000
export function needFor(level) { const k = level - 1; return Math.round(100 + 50 * k + 8 * k * k); }
export function levelFromXp(xp) {
  let level = 1, base = 0;
  while (xp >= base + needFor(level)) { base += needFor(level); level++; }
  const need = needFor(level);
  return { level, into: xp - base, need, pct: Math.round(((xp - base) / need) * 100) };
}
export function xpForLevel(level) { let t = 0; for (let l = 1; l < level; l++) t += needFor(l); return t; }

export const STAGES = [
  { id: 'egg', name: '알', from: 1, desc: '운동을 하면 알이 따뜻해져요' },
  { id: 'baby', name: '아기', from: 3, desc: '꼬물꼬물 태어났어요!' },
  { id: 'kid', name: '꼬마', from: 6, desc: '팔다리에 힘이 붙기 시작했어요' },
  { id: 'teen', name: '청년', from: 11, desc: '근육이 보이기 시작해요' },
  { id: 'king', name: '근육왕', from: 18, desc: '누가 봐도 운동하는 몸!' },
  { id: 'legend', name: '전설', from: 26, desc: '꾸준함의 전설이 되었어요' },
];
export function stageOf(level) { return [...STAGES].reverse().find((s) => level >= s.from); }

export const BADGES = [
  { id: 'first', emoji: '🎉', name: '첫 운동', desc: '처음으로 운동을 끝냈어요', test: (s) => s.workouts >= 1, item: 'headband' },
  { id: 'streak3', emoji: '🔥', name: '3일 연속', desc: '쉬는 날 빼고 3일 연속', test: (s) => s.bestStreak >= 3 },
  { id: 'streak7', emoji: '🗓️', name: '일주일 연속', desc: '7일 연속 운동', test: (s) => s.bestStreak >= 7, item: 'cape' },
  { id: 'streak30', emoji: '🏆', name: '한 달 연속', desc: '30일 연속 운동', test: (s) => s.bestStreak >= 30, item: 'crown' },
  { id: 'w10', emoji: '💪', name: '운동 10회', desc: '운동을 10번 끝냈어요', test: (s) => s.workouts >= 10, item: 'sneakers' },
  { id: 'w30', emoji: '🥈', name: '운동 30회', desc: '운동을 30번 끝냈어요', test: (s) => s.workouts >= 30, item: 'wristband' },
  { id: 'w100', emoji: '🥇', name: '운동 100회', desc: '운동을 100번 끝냈어요', test: (s) => s.workouts >= 100, item: 'belt' },
  { id: 'fullweek', emoji: '🌟', name: '한 주 완주', desc: '월~토 계획을 모두 해냈어요', test: (s) => s.fullWeeks >= 1, item: 'medal' },
  { id: 'levelup', emoji: '📈', name: '실력 상승', desc: '운동 목표가 처음 올라갔어요', test: (s) => s.levelUps >= 1, item: 'dumbbell' },
  { id: 'warmcool', emoji: '🧘', name: '정석 운동러', desc: '준비·마무리까지 10번 챙겼어요', test: (s) => s.fullSessions >= 10 },
  { id: 'morning7', emoji: '☀️', name: '아침형 인간', desc: '아침 스트레칭 7번', test: (s) => s.mornings >= 7, item: 'sunglasses' },
  { id: 'recovery3', emoji: '🛁', name: '회복도 실력', desc: '회복 스트레칭 3번', test: (s) => s.recoveries >= 3, item: 'scarf' },
  { id: 'water7', emoji: '💧', name: '물 2L 7일', desc: '물 2L를 7일 마셨어요', test: (s) => s.waterDays >= 7, item: 'bottle' },
  { id: 'meal7', emoji: '🍽️', name: '식단 일기 7일', desc: '7일 동안 식사를 기록했어요', test: (s) => s.mealDays >= 7 },
  { id: 'comeback', emoji: '💫', name: '다시 일어서기', desc: '건너뛴 다음 날 다시 운동', test: (s) => s.comebacks >= 1 },
  { id: 'run1', emoji: '🏃', name: '첫 러닝', desc: 'GPS로 처음 달리기·걷기를 기록했어요', test: (s) => s.runs >= 1, item: 'cap' },
  { id: 'run5k', emoji: '🎽', name: '5km 완주', desc: '한 번에 5km를 움직였어요', test: (s) => s.longestRun >= 5000, item: 'headphones' },
  { id: 'run50', emoji: '🗺️', name: '누적 50km', desc: '기록한 거리가 50km를 넘었어요', test: (s) => s.runKm >= 50 },
  { id: 'kg1', emoji: '⚖️', name: '첫 1kg', desc: '시작보다 1kg 감량', test: (s) => s.lostKg >= 1 },
  { id: 'kg5', emoji: '🎯', name: '5kg 감량', desc: '시작보다 5kg 감량', test: (s) => s.lostKg >= 5, item: 'trophy' },
];
export const ITEMS = {
  headband: { name: '머리띠', emoji: '🎀' }, cap: { name: '러닝 모자', emoji: '🧢' }, crown: { name: '왕관', emoji: '👑' },
  halo: { name: '빛나는 링', emoji: '😇' }, sunglasses: { name: '선글라스', emoji: '🕶️' }, headphones: { name: '헤드폰', emoji: '🎧' },
  medal: { name: '메달', emoji: '🏅' }, scarf: { name: '목도리', emoji: '🧣' }, cape: { name: '망토', emoji: '🦸' }, wings: { name: '날개', emoji: '🪽' },
  dumbbell: { name: '덤벨', emoji: '🏋️' }, bottle: { name: '물병', emoji: '🧴' }, trophy: { name: '트로피', emoji: '🏆' },
  wristband: { name: '손목 밴드', emoji: '⌚' }, belt: { name: '챔피언 벨트', emoji: '🥋' }, sneakers: { name: '운동화', emoji: '👟' },
};
// 레벨로 얻는 아이템
export const LEVEL_ITEMS = [{ level: 15, item: 'wings' }, { level: 26, item: 'halo' }];
// 아이템을 어디서 얻는지 (잠긴 아이템 안내용)
export function itemSource(id) {
  const b = BADGES.find((x) => x.item === id); if (b) return `배지 '${b.name}'`;
  const l = LEVEL_ITEMS.find((x) => x.item === id); return l ? `Lv.${l.level}` : '';
}
// 착용 토글: 같은 자리의 다른 아이템은 벗는다
export function toggleEquip(equip, id, slotOf) {
  if (equip.includes(id)) return equip.filter((x) => x !== id);
  return [...equip.filter((x) => slotOf[x] !== slotOf[id]), id];
}

const prevDay = (key) => { const [y, m, d] = key.split('-').map(Number); return dateKey(new Date(y, m - 1, d - 1)); };

// 하루 단위 경험치 내역
export function dayXp(S, key) {
  const items = [];
  const e = S.log?.[key];
  if (e?.status === 'done') {
    items.push(['운동 완료', e.mini ? XP.mini : XP.workout]);
    if (e.warm) items.push(['준비 운동', XP.warm]);
    if (e.cool) items.push(['마무리 스트레칭', XP.cool]);
  }
  if (S.morning?.[key]) items.push(['아침 스트레칭', XP.morning]);
  if (S.recovery?.[key]) items.push(['회복 스트레칭', XP.recovery]);
  const meals = Object.keys(S.meals?.[key] || {}).length;
  if (meals) items.push([`식사 기록 ${meals}개`, Math.min(XP.mealMax, meals * XP.meal)]);
  if ((S.water?.[key] || 0) >= WATER_GOAL) items.push(['물 2L', XP.water]);
  if (S.weights?.[key] != null) items.push(['체중 기록', XP.weight]);
  for (const r of runsOn(S, key)) items.push([`${r.type === 'walk' ? '걷기' : '러닝'} ${(r.dist / 1000).toFixed(1)}km`, runXp(r)]);
  return items;
}

export function computeGrowth(S, EX, today = new Date()) {
  const keys = new Set([...Object.keys(S.log || {}), ...Object.keys(S.morning || {}), ...Object.keys(S.recovery || {}),
    ...Object.keys(S.meals || {}), ...Object.keys(S.water || {}), ...Object.keys(S.weights || {}), ...(S.runs || []).map((r) => dateKey(new Date(r.start)))]);
  const sorted = [...keys].sort();
  let xp = 0;
  const st = { workouts: 0, strength: 0, cardio: 0, mornings: 0, recoveries: 0, stretches: 0, waterDays: 0, mealDays: 0,
    fullSessions: 0, bestStreak: 0, curStreak: 0, comebacks: 0, fullWeeks: 0, levelUps: 0, lostKg: 0,
    runs: (S.runs || []).length, runKm: Math.round((S.runs || []).reduce((a, r) => a + r.dist, 0) / 100) / 10, longestRun: Math.max(0, ...(S.runs || []).map((r) => r.dist)) };
  // 연속 기록(쉬는 날은 건너뜀)을 날짜순으로 계산
  let run = 0;
  for (const k of sorted) {
    for (const [, v] of dayXp(S, k)) xp += v;
    const e = S.log?.[k];
    if (e?.status === 'done') {
      st.workouts++;
      if (e.kind === 'strength') st.strength++; else if (e.kind === 'cardio' || e.kind === 'outdoor') st.cardio++;
      if (e.warm && e.cool) st.fullSessions++;
      st.stretches += (e.warm ? 1 : 0) + (e.cool ? 1 : 0);
      // 직전 '운동하는 날'이 완료였는지
      let p = prevDay(k), guard = 0;
      while (guard++ < 7) { const [y, m, d] = p.split('-').map(Number); if (dayKind(new Date(y, m - 1, d)) !== 'rest') break; p = prevDay(p); }
      run = S.log?.[p]?.status === 'done' ? run + 1 : 1;
      if (S.log?.[p]?.status === 'skipped') st.comebacks++;
      st.bestStreak = Math.max(st.bestStreak, run);
      xp += Math.min(run, XP.streakCap) * XP.streakPer; // 연속 보너스
    }
    if (S.morning?.[k]) { st.mornings++; st.stretches++; }
    if (S.recovery?.[k]) { st.recoveries++; st.stretches++; }
    if ((S.water?.[k] || 0) >= WATER_GOAL) st.waterDays++;
    if (Object.keys(S.meals?.[k] || {}).length) st.mealDays++;
  }
  // 한 주 완주: 월~토 6일이 모두 완료인 주
  const weeks = new Set(Object.keys(S.log || {}).map((k) => { const [y, m, d] = k.split('-').map(Number); const dt = new Date(y, m - 1, d); dt.setDate(dt.getDate() - ((dt.getDay() + 6) % 7)); return dateKey(dt); }));
  for (const mon of weeks) {
    const [y, m, d] = mon.split('-').map(Number);
    if ([0, 1, 2, 3, 4, 5].every((i) => S.log?.[dateKey(new Date(y, m - 1, d + i))]?.status === 'done')) st.fullWeeks++;
  }
  // 운동 목표 상승 횟수
  for (const [id, lv] of Object.entries(S.levels || {})) { const ex = EX[id]; if (ex?.step && lv > ex.start) st.levelUps += Math.round((lv - ex.start) / ex.step); }
  xp += st.levelUps * XP.levelUp;
  // 감량
  const wk = Object.keys(S.weights || {}).sort();
  const startW = S.profile?.weight ?? (wk.length ? S.weights[wk[0]] : null);
  if (startW && wk.length) st.lostKg = Math.max(0, Math.round((startW - S.weights[wk.at(-1)]) * 10) / 10);
  // 현재 연속(오늘 미완료면 어제까지)
  st.curStreak = curStreak(S.log || {}, today);

  const lv = levelFromXp(xp);
  const stage = stageOf(lv.level);
  const badges = BADGES.filter((b) => b.test(st)).map((b) => b.id);
  const items = [...BADGES.filter((b) => b.item && badges.includes(b.id)).map((b) => b.item), ...LEVEL_ITEMS.filter((x) => lv.level >= x.level).map((x) => x.item)];
  // 능력치 (0~100): 힘=근력 횟수, 체력=걷기 횟수, 유연성=스트레칭 횟수, 꾸준함=최고 연속
  const stat = (n, full) => Math.min(100, Math.round((n / full) * 100));
  const stats = { power: stat(st.strength, 40), stamina: stat(st.cardio + st.runs, 40), flex: stat(st.stretches, 80), grit: stat(st.bestStreak, 30) };
  return { xp, ...lv, stage, stats, counts: st, badges, items };
}

function curStreak(log, today) {
  let n = 0;
  const d = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (log[dateKey(d)]?.status !== 'done') d.setDate(d.getDate() - 1);
  for (let i = 0; i < 400; i++) {
    if (dayKind(d) !== 'rest') { if (log[dateKey(d)]?.status === 'done') n++; else break; }
    d.setDate(d.getDate() - 1);
  }
  return n;
}

// 캐릭터 기분: 마지막 운동 이후 지난 '운동하는 날' 수
export function mood(S, today = new Date()) {
  const key = dateKey(today);
  if (S.log?.[key]?.status === 'done') return { face: 'happy', text: '오늘도 해냈다! 몸이 튼튼해지는 게 느껴져요 💪' };
  let missed = 0;
  const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
  for (let i = 0; i < 14; i++) {
    if (dayKind(d) !== 'rest') { if (S.log?.[dateKey(d)]?.status === 'done') break; missed++; }
    d.setDate(d.getDate() - 1);
  }
  if (dayKind(today) === 'rest') return { face: 'calm', text: '오늘은 쉬는 날! 회복 스트레칭하면 저도 같이 쉴게요 🛁' };
  if (missed === 0) return { face: 'smile', text: '오늘 운동하면 경험치 +100! 같이 해요 🙌' };
  if (missed === 1) return { face: 'meh', text: '어제 운동을 못 했어요… 오늘은 꼭 같이 해요!' };
  return { face: 'sad', text: `${missed}일째 운동을 못 했어요 😢 근육이 줄어들 것 같아요…` };
}

// 오늘의 퀘스트 (성취감용 체크리스트)
export function quests(S, key, kind) {
  const e = S.log?.[key];
  const meals = Object.keys(S.meals?.[key] || {}).length;
  const list = [];
  if (kind !== 'rest') {
    list.push({ name: '오늘 운동 완료', xp: XP.workout, done: e?.status === 'done' });
    list.push({ name: '준비 운동', xp: XP.warm, done: !!e?.warm });
    list.push({ name: '마무리 스트레칭', xp: XP.cool, done: !!e?.cool });
  } else list.push({ name: '회복 스트레칭', xp: XP.recovery, done: !!S.recovery?.[key] });
  list.push({ name: '아침 자세 스트레칭', xp: XP.morning, done: !!S.morning?.[key] });
  list.push({ name: `식사 기록 (${meals}/4)`, xp: XP.mealMax, done: meals >= 4 });
  list.push({ name: `물 2L (${S.water?.[key] || 0}/${WATER_GOAL}잔)`, xp: XP.water, done: (S.water?.[key] || 0) >= WATER_GOAL });
  list.push({ name: '체중 기록', xp: XP.weight, done: S.weights?.[key] != null });
  return list;
}
