// 맞춤 계획 계산 (순수 함수 → 테스트 가능)
// 기초대사량: Mifflin-St Jeor 식. 목표 칼로리는 활동대사량에서 속도별로 줄이되 최소치 아래로는 내리지 않는다.

export const SEXES = [{ id: 'm', label: '남성', emoji: '🙋‍♂️' }, { id: 'f', label: '여성', emoji: '🙋‍♀️' }];
export const GOALS = [
  { id: 'diet', label: '다이어트', emoji: '🔥' }, { id: 'muscle', label: '근육 늘리기', emoji: '💪' },
  { id: 'stamina', label: '체력 키우기', emoji: '🫀' }, { id: 'posture', label: '자세 교정', emoji: '🧍' },
];
export const HABITS = [
  { id: 'gym', label: '헬스 (근력 운동)', emoji: '🏋️' }, { id: 'home', label: '홈트', emoji: '🏠' },
  { id: 'walk', label: '걷기 / 등산', emoji: '🚶' }, { id: 'yoga', label: '요가 / 스트레칭', emoji: '🧘' },
  { id: 'none', label: '아직 안 해요', emoji: '🌱' },
];
export const LEVELS = [
  { id: 'beginner', label: '초급', desc: '6개월 미만 경험', emoji: '⚡', bolts: 1, mul: 1 },
  { id: 'mid', label: '중급', desc: '6개월 이상 2년 미만 경험', emoji: '⚡⚡', bolts: 2, mul: 1.25 },
  { id: 'adv', label: '상급', desc: '2년 이상 경험', emoji: '⚡⚡⚡', bolts: 3, mul: 1.5 },
];
// 실력 수준에 맞춘 시작 목표 (step 단위로 반올림, 최대치 이하)
export function levelTargets(exercises, levelId) {
  const mul = LEVELS.find((l) => l.id === levelId)?.mul ?? 1, out = {};
  for (const [id, ex] of Object.entries(exercises)) {
    const step = ex.step || 1;
    out[id] = ex.step ? Math.min(ex.max, Math.round((ex.start * mul) / step) * step) : ex.start;
  }
  return out;
}
export const ACTIVITY = [
  { id: 'vlow', label: '매우 적음', desc: '활동이 거의 없는 집돌이 집순이', emoji: '🛌', f: 1.1 },
  { id: 'low', label: '적음', desc: '주로 앉아있는 학생이나 직장인', emoji: '💻', f: 1.2 },
  { id: 'mid', label: '보통', desc: '주 2~3회 정도 운동하는 꾸준러', emoji: '🏃', f: 1.375 },
  { id: 'high', label: '많음', desc: '매일 뛰거나 운동하는 갓생러', emoji: '💪', f: 1.55 },
  { id: 'vhigh', label: '매우 많음', desc: '육체 노동 혹은 운동 관련 직업인', emoji: '🔥', f: 1.725 },
];
export const SPEEDS = [
  { id: 'slow', label: '느리게', deficit: 0.15 }, { id: 'rec', label: '추천', deficit: 0.25 }, { id: 'fast', label: '빠르게', deficit: 0.35 },
];
export const WATER = [
  { id: 'high', label: '2L 이상', emoji: '🥛' }, { id: 'mid', label: '1L ~ 2L', emoji: '🥤' }, { id: 'low', label: '1L 미만', emoji: '💧' },
];
export const DIETS = [
  { id: 'normal', label: '일반', desc: '균형 잡힌 탄단지 구성', emoji: '🍚', c: 0.57, p: 0.18, f: 0.25 },
  { id: 'workout', label: '운동', desc: '단백질을 늘려 근육 생성에 집중', emoji: '🍗', c: 0.40, p: 0.40, f: 0.20 },
  { id: 'lowcarb', label: '저탄수', desc: '탄수화물을 줄이고 단백질·지방 위주', emoji: '🥑', c: 0.30, p: 0.35, f: 0.35 },
];
export const MIN_KCAL = { m: 1500, f: 1200 }; // 이보다 낮게 권하지 않음
const KG_KCAL = 7700;                         // 체지방 1kg ≈ 7,700kcal

const find = (list, id) => list.find((x) => x.id === id);

export function bmr({ sex, age, height, weight }) {
  return Math.round(10 * weight + 6.25 * height - 5 * age + (sex === 'f' ? -161 : 5));
}
export function tdee(p) { return Math.round(bmr(p) * (find(ACTIVITY, p.activity)?.f ?? 1.2)); }

export function targetKcal(p) {
  const t = tdee(p);
  if (!(p.goalWeight < p.weight)) return t; // 감량 목표가 아니면 유지 칼로리
  const d = find(SPEEDS, p.speed)?.deficit ?? 0.25;
  return Math.max(MIN_KCAL[p.sex] ?? 1200, Math.round(t * (1 - d)));
}

// 목표 체중까지 걸리는 주 수 (감량이 아니면 0)
export function weeksToGoal(p) {
  const lose = p.weight - p.goalWeight;
  const daily = tdee(p) - targetKcal(p);
  if (!(lose > 0) || daily <= 0) return 0;
  return Math.round((lose * KG_KCAL) / (daily * 7));
}

export function macros(kcal, dietId = 'normal') {
  const d = find(DIETS, dietId) ?? DIETS[0];
  return {
    carb: Math.round((kcal * d.c) / 4), protein: Math.round((kcal * d.p) / 4), fat: Math.round((kcal * d.f) / 9),
    pct: { carb: Math.round(d.c * 100), protein: Math.round(d.p * 100), fat: Math.round(d.f * 100) },
    kcal: { carb: Math.round(kcal * d.c), protein: Math.round(kcal * d.p), fat: Math.round(kcal * d.f) },
  };
}

export function bmi(weight, height) { return Math.round((weight / (height / 100) ** 2) * 10) / 10; }
// 대한비만학회 기준
export function bmiLabel(v) { return v < 18.5 ? '저체중' : v < 23 ? '정상' : v < 25 ? '비만 전단계' : v < 30 ? '1단계 비만' : v < 35 ? '2단계 비만' : '3단계 비만'; }

// 운동 소모 칼로리 = MET × 체중(kg) × 시간(h)
export const MET = { strength: 5.0, cardio: 3.8, outdoor: 4.3, mini: 5.0, morning: 2.3 };
export function burnKcal(kind, kg, minutes) { return kg && minutes ? Math.round((MET[kind] ?? 3.5) * kg * (minutes / 60)) : 0; }

// 식사 기록 합계: meals = { breakfast:{kcal,carb,protein,fat,fasted}, ... }
export const MEALS = [
  { id: 'breakfast', label: '아침', emoji: '☀️', skip: '단식했어요' }, { id: 'lunch', label: '점심', emoji: '🌤️', skip: '단식했어요' },
  { id: 'dinner', label: '저녁', emoji: '🌙', skip: '단식했어요' }, { id: 'snack', label: '간식', emoji: '🍰', skip: '참았어요' },
];
export function mealKcal(m) {
  if (!m || m.fasted) return 0;
  if (m.kcal) return Number(m.kcal);
  return Math.round((Number(m.carb) || 0) * 4 + (Number(m.protein) || 0) * 4 + (Number(m.fat) || 0) * 9);
}
export function dayTotals(meals = {}) {
  const t = { kcal: 0, carb: 0, protein: 0, fat: 0 };
  for (const m of Object.values(meals)) {
    if (!m || m.fasted) continue;
    t.kcal += mealKcal(m);
    for (const k of ['carb', 'protein', 'fat']) t[k] += Number(m[k]) || 0;
  }
  return t;
}

// 체중 곡선 점 (주 단위)
export function weightCurve(start, goal, weeks, n = 6) {
  return Array.from({ length: n + 1 }, (_, i) => ({ week: Math.round((weeks * i) / n), kg: Math.round((start + ((goal - start) * i) / n) * 10) / 10 }));
}

// 가장 최근 체중 (weights = { 'YYYY-MM-DD': kg })
export function latestWeight(weights = {}, fallback = null, upTo = '9999-12-31') {
  const keys = Object.keys(weights).filter((k) => k <= upTo).sort();
  return keys.length ? Number(weights[keys[keys.length - 1]]) : fallback;
}
