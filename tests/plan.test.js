import test from 'node:test';
import assert from 'node:assert/strict';
import { applyProgress, streakDays, skipsThisWeek, isOverdue, dayKind, dateKey, defaultLevels, ROUTINES, WEEK } from '../src/plan.js';
import { EXERCISES, artFrames } from '../src/exercises.js';
import { existsSync, readFileSync } from 'node:fs';

test('요일별 계획: 월수금 근력, 화목 걷기, 토 야외, 일 휴식', () => {
  assert.equal(dayKind(new Date(2026, 10, 30)), 'strength'); // 월
  assert.equal(dayKind(new Date(2026, 11, 1)), 'cardio');    // 화
  assert.equal(dayKind(new Date(2026, 11, 5)), 'outdoor');   // 토
  assert.equal(dayKind(new Date(2026, 11, 6)), 'rest');      // 일
});

test('모든 계획 운동은 데이터가 있고, 그림이 있으면 3장 모두 존재한다', () => {
  for (const k of Object.values(WEEK)) for (const id of ROUTINES[k].items) {
    const ex = EXERCISES[id];
    assert.ok(ex, id);
    for (const f of artFrames(ex.art)) assert.ok(existsSync(new URL('../' + f, import.meta.url)), f);
    if (id !== 'chintuck') assert.equal(artFrames(ex.art).length, 3, id + ' 그림');
  }
  assert.ok(existsSync(new URL('../art/pushup-knee/frame-2.svg', import.meta.url)));
});

test('오프라인 저장 목록에 모든 그림이 들어 있다', () => {
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  for (const ex of Object.values(EXERCISES)) for (const f of artFrames(ex.art)) assert.ok(sw.includes(f), f);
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

import { MUSCLES, bodyMapSvg, regionsOf } from '../src/bodymap.js';
test('모든 운동에 자극 부위가 있고, 근육 지도에 그 부위가 그려진다', () => {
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

import { buildSchedule, notifId } from '../src/schedule.js';
const base = { log: {}, morning: {}, settings: { remindAt: '22:00', morningAt: '07:10', notify: true } };
test('예약 알림: 월요일 아침 9시 기준 오늘 22:00부터 30분 간격 5번', () => {
  const now = new Date(2026, 10, 30, 9, 0);
  const today = buildSchedule(base, now, 1);
  assert.deepEqual(today.map((n) => (n.at - new Date(2026, 10, 30)) / 60000), [1320, 1350, 1380, 1410, 1440]);
  assert.ok(today[0].title.includes('운동할 시간'));
});
test('예약 알림: 완료한 날·쉬는 날 제외, 지난 시간 제외, id 겹치지 않음', () => {
  const now = new Date(2026, 10, 30, 22, 40);
  const s = buildSchedule({ ...base, log: { '2026-12-01': { status: 'done' } } }, now, 7);
  assert.equal(s.filter((n) => n.at >= now && n.at <= new Date(2026, 11, 1, 0, 0)).length, 3); // 23:00, 23:30, 00:00
  assert.ok(!s.some((n) => n.at.getDate() === 1 && n.at.getHours() >= 22)); // 화 완료
  assert.ok(!s.some((n) => n.at.getDate() === 6 && n.at.getHours() >= 22)); // 일 휴식
  assert.equal(new Set(s.map((n) => n.id)).size, s.length);
  assert.ok(s.every((n) => n.id < 2 ** 31));
  assert.ok(s.some((n) => n.id === notifId(new Date(2026, 11, 1), 'morning')));
});

import { GUIDE } from '../src/guide-content.js';
test('운동 설명서: 모든 운동에 준비 자세·포인트·실수·변형이 있고, 그림 근육 표시는 주/보조 근육 안에 있다', () => {
  for (const [id, ex] of Object.entries(EXERCISES)) {
    const g = GUIDE[id];
    assert.ok(g && g.about && g.setup.length && g.points.length && g.mistakes.length && g.variations.length, id);
    if (ex.phase) assert.equal(ex.step, 0, id + ' 준비·마무리는 목표 증가 없음');
    for (const [m, cx, cy] of g.hl || []) {
      assert.ok([...ex.muscles.primary, ...ex.muscles.secondary].includes(m), `${id}:${m}`);
      assert.ok(cx > 0 && cx < 512 && cy > 0 && cy < 512);
    }
    if (ex.art && !ex.phase) assert.ok(g.hl?.length, id + ' 그림 표시');
  }
});

import { RECOVERY, phaseMinutes } from '../src/plan.js';
test('모든 요일 루틴의 준비·마무리 운동과 회복 루틴이 데이터에 있다', () => {
  for (const r of Object.values(ROUTINES)) for (const id of [...r.warmup, ...r.cooldown]) assert.ok(EXERCISES[id], id);
  for (const id of RECOVERY) assert.ok(EXERCISES[id], id);
  const m = phaseMinutes(ROUTINES.strength.warmup, EXERCISES);
  assert.ok(m >= 2 && m <= 8, '준비 운동 약 ' + m + '분');
});

import { routineFor, phaseProgress, PROGRAMS } from '../src/plan.js';
test('단계 프로그램: 집/헬스장 1~3단계 운동이 모두 있고, 4주+10회면 다음 단계 준비', () => {
  for (const list of [...PROGRAMS.home, ...PROGRAMS.gym]) for (const id of list) assert.ok(EXERCISES[id], id);
  assert.deepEqual(routineFor('strength', {}).items, PROGRAMS.home[0]);
  assert.deepEqual(routineFor('strength', { place: 'gym', phase: 3 }).items, PROGRAMS.gym[2]);
  assert.equal(routineFor('cardio', { place: 'gym', phase: 2 }), ROUTINES.cardio);
  const log = {};
  for (let i = 0; i < 12; i++) log[dateKey(new Date(2026, 10, 2 + i * 2))] = { status: 'done', kind: 'strength' };
  assert.equal(phaseProgress(log, { phase: 1, since: '2026-11-02' }, new Date(2026, 10, 28)).ready, false); // 3주
  const p = phaseProgress(log, { phase: 1, since: '2026-11-02' }, new Date(2026, 10, 30));
  assert.equal(p.ready, true); assert.equal(p.sessions, 12);
  assert.equal(phaseProgress(log, { phase: 3, since: '2026-11-02' }, new Date(2026, 11, 30)).ready, false); // 마지막 단계
});
