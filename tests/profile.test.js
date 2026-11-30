import test from 'node:test';
import assert from 'node:assert/strict';
import { bmr, tdee, targetKcal, weeksToGoal, macros, bmi, bmiLabel, burnKcal, dayTotals, latestWeight, weightCurve, MIN_KCAL } from '../src/profile.js';

const p = { sex: 'm', age: 29, height: 176, weight: 90, goalWeight: 75, activity: 'vlow', speed: 'rec' };

test('기초·활동 대사량, 목표 칼로리, 기간 (참고 앱 계산과 같은 값)', () => {
  assert.equal(bmr(p), 1860);
  assert.equal(tdee(p), 2046);
  assert.equal(targetKcal(p), 1535);
  assert.equal(weeksToGoal(p), 32);
});
test('탄단지 (일반 식단)', () => {
  const m = macros(1535, 'normal');
  assert.deepEqual([m.carb, m.protein, m.fat], [219, 69, 43]);
  assert.deepEqual(m.pct, { carb: 57, protein: 18, fat: 25 });
});
test('속도가 빠를수록 기간이 짧고, 최소 칼로리 아래로는 안 내려감', () => {
  assert.ok(weeksToGoal({ ...p, speed: 'fast' }) < weeksToGoal(p));
  assert.ok(weeksToGoal({ ...p, speed: 'slow' }) > weeksToGoal(p));
  const small = { sex: 'f', age: 40, height: 150, weight: 50, goalWeight: 45, activity: 'vlow', speed: 'fast' };
  assert.equal(targetKcal(small), MIN_KCAL.f);
});
test('감량 목표가 아니면 유지 칼로리, 기간 0', () => {
  assert.equal(targetKcal({ ...p, goalWeight: 90 }), tdee(p));
  assert.equal(weeksToGoal({ ...p, goalWeight: 95 }), 0);
});
test('BMI와 단계', () => {
  assert.equal(bmi(90, 176), 29.1);
  assert.equal(bmiLabel(29.1), '1단계 비만');
  assert.equal(bmiLabel(22), '정상');
});
test('운동 소모 칼로리, 식사 합계, 최근 체중, 곡선', () => {
  assert.equal(burnKcal('strength', 90, 30), 225);
  assert.equal(burnKcal('strength', null, 30), 0);
  const t = dayTotals({ breakfast: { fasted: true }, lunch: { kcal: 600, protein: 30 }, dinner: { carb: 50, protein: 30, fat: 10 } });
  assert.deepEqual(t, { kcal: 600 + 410, carb: 50, protein: 60, fat: 10 });
  assert.equal(latestWeight({ '2026-11-01': 91, '2026-11-20': 89.5 }, 90), 89.5);
  assert.equal(latestWeight({}, 90), 90);
  const c = weightCurve(90, 75, 32);
  assert.equal(c[0].kg, 90); assert.equal(c.at(-1).kg, 75); assert.equal(c.at(-1).week, 32);
});

import { levelTargets } from '../src/profile.js';
import { EXERCISES } from '../src/exercises.js';
test('실력 수준별 시작 목표: 초급=기본, 상급은 더 높고 최대치 이하', () => {
  const b = levelTargets(EXERCISES, 'beginner'), a = levelTargets(EXERCISES, 'adv');
  assert.equal(b.squat, EXERCISES.squat.start); assert.equal(b.pushup, 8);
  assert.ok(a.squat > b.squat && a.pushup > b.pushup);
  for (const [id, ex] of Object.entries(EXERCISES)) assert.ok(a[id] <= ex.max, id);
  assert.equal(a.chintuck, EXERCISES.chintuck.start); // 늘리지 않는 운동
});
