import test from 'node:test';
import assert from 'node:assert/strict';
import { levelFromXp, needFor, xpForLevel, toggleEquip, itemSource, ITEMS, stageOf, computeGrowth, mood, quests, dayXp, XP } from '../src/grow.js';
import { EXERCISES } from '../src/exercises.js';

test('레벨: 100, 258, 490 … 에서 오르고 갈수록 어려워진다', () => {
  assert.equal(levelFromXp(0).level, 1); assert.equal(levelFromXp(99).level, 1);
  assert.equal(levelFromXp(100).level, 2); assert.equal(levelFromXp(258).level, 3); assert.equal(levelFromXp(489).level, 3);
  assert.equal(levelFromXp(490).level, 4);
  assert.ok(needFor(20) > needFor(10) * 3, '후반이 훨씬 어려움');
  assert.equal(levelFromXp(xpForLevel(26)).level, 26);
  assert.equal(levelFromXp(125).pct, 16);
});
test('진화 단계', () => {
  assert.equal(stageOf(1).id, 'egg'); assert.equal(stageOf(3).id, 'baby'); assert.equal(stageOf(11).id, 'teen'); assert.equal(stageOf(30).id, 'legend');
});
test('하루 경험치 내역과 합계', () => {
  const S = { log: { '2026-11-30': { status: 'done', kind: 'strength', warm: true, cool: true } }, morning: { '2026-11-30': true },
    meals: { '2026-11-30': { lunch: { kcal: 500 }, dinner: { kcal: 600 } } }, water: { '2026-11-30': 8 }, weights: { '2026-11-30': 90 }, levels: {} };
  const items = dayXp(S, '2026-11-30');
  assert.equal(items.reduce((a, [, v]) => a + v, 0), 100 + 15 + 15 + 20 + 10 + 10 + 10);
  const g = computeGrowth(S, EXERCISES, new Date(2026, 10, 30, 23));
  assert.equal(g.xp, 180 + XP.streakPer); // 첫날 연속 보너스 1×5
  assert.ok(g.badges.includes('first')); assert.ok(g.items.includes('headband'));
});
test('연속·한 주 완주·다시 일어서기 배지', () => {
  const log = {};
  for (const d of [23, 24, 25, 26, 27, 28]) log[`2026-11-${d}`] = { status: 'done', kind: 'strength' }; // 월~토
  log['2026-12-01'] = { status: 'skipped', reason: '귀찮아요' };
  log['2026-12-02'] = { status: 'done', kind: 'cardio' };
  const g = computeGrowth({ log, levels: {} }, EXERCISES, new Date(2026, 11, 2, 23));
  assert.equal(g.counts.bestStreak, 6); assert.equal(g.counts.fullWeeks, 1); assert.equal(g.counts.comebacks, 1);
  assert.ok(g.badges.includes('fullweek') && g.badges.includes('streak3') && g.badges.includes('comeback'));
  assert.equal(g.counts.curStreak, 1);
});
test('운동 목표 상승과 감량', () => {
  const g = computeGrowth({ log: {}, levels: { squat: 16, pushup: 8 }, profile: { weight: 90 }, weights: { '2026-11-01': 90, '2026-11-30': 88.8 } }, EXERCISES);
  assert.equal(g.counts.levelUps, 2); assert.equal(g.counts.lostKg, 1.2); assert.ok(g.badges.includes('kg1') && g.badges.includes('levelup'));
});
test('기분과 오늘의 퀘스트', () => {
  const S = { log: { '2026-11-27': { status: 'done' } } };
  assert.equal(mood(S, new Date(2026, 10, 30, 10)).face, 'meh'); // 토 하나 놓침
  assert.equal(mood({ log: { '2026-11-26': { status: 'done' } } }, new Date(2026, 10, 30, 10)).face, 'sad'); // 금·토 놓침
  assert.equal(mood({ log: { '2026-11-30': { status: 'done' } } }, new Date(2026, 10, 30)).face, 'happy');
  assert.equal(mood({}, new Date(2026, 11, 6)).face, 'calm'); // 일요일
  const q = quests({ log: {}, water: { '2026-11-30': 8 } }, '2026-11-30', 'strength');
  assert.ok(q.find((x) => x.name.startsWith('물')).done); assert.equal(q[0].done, false);
});

import { weeklyReport, reportComment, mondayOf } from '../src/report.js';
test('주간 리포트: 계획 대비 달성률·시간·체중 변화·한 줄 평', () => {
  const S = {
    profile: { sex: 'm', age: 29, height: 176, weight: 90, goalWeight: 75, activity: 'vlow', speed: 'rec', diet: 'normal' },
    log: { '2026-11-30': { status: 'done', kind: 'strength', minutes: 40, warm: true, cool: true }, '2026-12-01': { status: 'skipped' }, '2026-12-02': { status: 'done', kind: 'strength', minutes: 35 } },
    weights: { '2026-11-30': 90, '2026-12-05': 89.2 }, meals: { '2026-11-30': { lunch: { kcal: 600 } }, '2026-12-01': { dinner: { kcal: 800 } } }, morning: {}, water: {},
  };
  const mon = mondayOf(new Date(2026, 11, 3));
  assert.equal(dateKeyOf(mon), '2026-11-30');
  const r = weeklyReport(S, mon);
  assert.equal(r.planned, 6); assert.equal(r.done, 2); assert.equal(r.skipped, 1); assert.equal(r.rate, 33);
  assert.equal(r.minutes, 75); assert.equal(r.weightChange, -0.8); assert.equal(r.avgKcal, 700); assert.equal(r.stretches, 2);
  assert.ok(r.burn > 0 && r.xp > 0);
  assert.match(reportComment(r, { done: 1 }), /지난주보다 1번/);
  assert.match(reportComment({ ...r, rate: 100 }), /전부/);
});
function dateKeyOf(d) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }

test('러닝 기록도 경험치·체력·배지에 반영', () => {
  const S = { log: {}, levels: {}, runs: [{ id: '1', type: 'run', start: new Date(2026, 10, 30, 7).getTime(), dist: 5200, sec: 1800 }] };
  const g = computeGrowth(S, EXERCISES, new Date(2026, 10, 30, 9));
  assert.equal(g.xp, 30 + 5 * 15);
  assert.ok(g.badges.includes('run1') && g.badges.includes('run5k'));
  assert.ok(g.stats.stamina > 0);
});

test('아이템: 같은 자리는 하나만, 모든 아이템에 자리·얻는 곳이 있음', async () => {
  const { ITEM_SLOT, SLOTS, SPECIES, characterSvg } = await import('../src/character.js');
  assert.deepEqual(toggleEquip(['headband', 'cape'], 'cap', ITEM_SLOT), ['cape', 'cap']);
  assert.deepEqual(toggleEquip(['cap'], 'cap', ITEM_SLOT), []);
  for (const id of Object.keys(ITEMS)) { assert.ok(SLOTS[ITEM_SLOT[id]], id); assert.ok(itemSource(id), id); }
  assert.ok(Object.keys(ITEMS).length >= 16 && Object.keys(SLOTS).length >= 10);
  for (const sp of Object.keys(SPECIES)) for (const st of ['egg', 'baby', 'legend']) assert.match(characterSvg({ species: sp, stage: st, items: Object.keys(ITEMS) }), /^<svg/);
});
