import test from 'node:test';
import assert from 'node:assert/strict';
import { applyProgress, streakDays, skipsThisWeek, isOverdue, dayKind, dateKey, defaultLevels, ROUTINES, WEEK } from '../src/plan.js';
import { EXERCISES, framesOf } from '../src/exercises.js';

test('요일별 계획: 월수금 근력, 화목 걷기, 토 야외, 일 휴식', () => {
  assert.equal(dayKind(new Date(2026, 10, 30)), 'strength'); // 월
  assert.equal(dayKind(new Date(2026, 11, 1)), 'cardio');    // 화
  assert.equal(dayKind(new Date(2026, 11, 5)), 'outdoor');   // 토
  assert.equal(dayKind(new Date(2026, 11, 6)), 'rest');      // 일
});

test('모든 계획 운동은 데이터와 그림이 있다', () => {
  for (const k of Object.values(WEEK)) for (const id of ROUTINES[k].items) {
    assert.ok(EXERCISES[id], id);
    const f = framesOf(id);
    assert.equal(f.length, 2);
    for (const j of ['head', 'sh', 'el', 'hand', 'hip', 'knee', 'foot']) assert.ok(Array.isArray(f[0][j]) && Array.isArray(f[1][j]), id + j);
  }
});

test('시작 목표: 사용자 수준(푸시업10·스쿼트15)보다 낮게 시작', () => {
  const lv = defaultLevels();
  assert.ok(lv.pushup <= 10 && lv.squat <= 15);
});

test('2회 연속 성공 시 목표 증가, 실패하면 초기화', () => {
  let lv = defaultLevels(), st = {};
  let r = applyProgress(lv, st, { squat: [12, 12, 12] });
  assert.equal(r.levels.squat, 12); assert.equal(r.okStreak.squat, 1);
  r = applyProgress(r.levels, r.okStreak, { squat: [12, 13, 12] });
  assert.equal(r.levels.squat, 14); assert.deepEqual(r.changes, [{ id: 'squat', from: 12, to: 14 }]);
  r = applyProgress(r.levels, r.okStreak, { squat: [14, 10, 14] });
  assert.equal(r.okStreak.squat, 0); assert.equal(r.levels.squat, 14);
});

test('세트를 덜 하면 성공이 아니다, 최대치는 넘지 않는다', () => {
  let r = applyProgress({ squat: 12 }, { squat: 1 }, { squat: [12, 12] });
  assert.equal(r.levels.squat, 12);
  r = applyProgress({ plank: 90 }, { plank: 1 }, { plank: [90, 90, 90] });
  assert.equal(r.levels.plank, 90);
});

test('연속 기록은 쉬는 날을 건너뛴다', () => {
  const log = {};
  for (const d of [27, 28, 30]) log[dateKey(new Date(2026, 10, d))] = { status: 'done' }; // 금 토 (일휴) 월
  assert.equal(streakDays(log, new Date(2026, 10, 30, 23)), 3);
  assert.equal(streakDays(log, new Date(2026, 11, 1, 10)), 3); // 화요일 아직 안 함 → 어제부터
  log[dateKey(new Date(2026, 10, 28))] = { status: 'skipped' };
  assert.equal(streakDays(log, new Date(2026, 10, 30, 23)), 1);
});

test('이번 주 건너뜀 횟수와 알림 지남 판정', () => {
  const log = { [dateKey(new Date(2026, 11, 1))]: { status: 'skipped' } };
  assert.equal(skipsThisWeek(log, new Date(2026, 11, 2)), 1);
  assert.equal(isOverdue({}, new Date(2026, 10, 30, 22, 5), '22:00'), true);
  assert.equal(isOverdue({}, new Date(2026, 10, 30, 21, 59), '22:00'), false);
  assert.equal(isOverdue({}, new Date(2026, 11, 6, 23), '22:00'), false); // 일요일
});

import { MUSCLES, bodyMapSvg, regionsOf, segmentHeat } from '../src/bodymap.js';
test('모든 운동에 자극 부위가 있고, 몸 그림에 그 부위가 그려진다', () => {
  const drawn = new Set([...regionsOf('front'), ...regionsOf('back')]);
  for (const [id, ex] of Object.entries(EXERCISES)) {
    assert.ok(ex.muscles.primary.length >= 1, id);
    for (const m of [...ex.muscles.primary, ...ex.muscles.secondary]) {
      assert.ok(MUSCLES[m], `${id}:${m} 이름`); assert.ok(drawn.has(m), `${id}:${m} 그림`);
    }
    const svg = bodyMapSvg(ex.muscles);
    for (const m of ex.muscles.primary) assert.match(svg, new RegExp(`class="mp" data-m="${m}"`));
  }
});
test('막대 그림 색칠: 스쿼트는 다리, 푸시업은 팔', () => {
  assert.equal(segmentHeat(EXERCISES.squat.muscles).legs, 'hot');
  assert.equal(segmentHeat(EXERCISES.pushup.muscles).arms, 'hot');
  assert.equal(segmentHeat(EXERCISES.pushup.muscles).legs, '');
});
