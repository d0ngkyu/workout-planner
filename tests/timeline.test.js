import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCsv, analyze, positionAt, playClock, placeName, pathLength } from '../src/timeline.js';

const M = 111195, LAT = 37.5;
const P = (n, e, t, acc = 10) => ({ t, lat: LAT + n / M, lng: 127 + e / (M * Math.cos(LAT * Math.PI / 180)), acc, spd: -1 });
const MIN = 60e3;
// 하루: 집 8시간(15분마다) → 걸어서 2km(30분) → 회사 9시간 → 차로 10km(25분) → 집
function day() {
  const pts = []; let t = 0;
  for (; t <= 8 * 60 * MIN; t += 15 * MIN) pts.push(P(Math.random() * 20, Math.random() * 20, t, 30));
  for (let i = 1; i <= 80; i++) pts.push(P(i * 25, 0, t + i * 22.5e3)); t += 30 * MIN;
  for (const end = t + 9 * 60 * MIN; t <= end; t += 15 * MIN) pts.push(P(2000 + Math.random() * 20, Math.random() * 20, t, 30));
  for (let i = 1; i <= 100; i++) pts.push(P(2000 - i * 20, i * 80, t + i * 10e3 + (i > 40 && i < 50 ? 0 : 0))); t += 18 * MIN;
  for (const end = t + 3 * 60 * MIN; t <= end; t += 15 * MIN) pts.push(P(0, 8000, t, 30));
  return pts;
}

test('CSV 읽기', () => {
  const p = parseCsv('2000,37.5,127.0,12,1.2\n1000,37.6,127.1,8,-1\nbad\n');
  assert.equal(p.length, 2); assert.equal(p[0].t, 1000); assert.equal(p[1].acc, 12);
});

test('하루 기록: 머문 곳 3곳, 이동 2번(걷기·차), 거리', () => {
  const a = analyze(day());
  assert.equal(a.stays.length, 3, JSON.stringify(a.stays.map((s) => (s.to - s.from) / MIN)));
  assert.equal(a.moves.length, 2);
  assert.equal(a.moves[0].mode.id, 'walk'); assert.equal(a.moves[1].mode.id, 'car');
  assert.ok(Math.abs(a.moves[0].dist - 2000) < 120, `걷기 ${a.moves[0].dist}`);
  assert.ok(Math.abs(a.moves[1].dist - Math.hypot(2000, 8000)) < 400, `차 ${a.moves[1].dist}`);
});

test('제자리 흔들림은 거리에 안 들어감', () => {
  const pts = Array.from({ length: 50 }, (_, i) => P(Math.sin(i) * 12, Math.cos(i) * 12, i * 30e3, 20));
  assert.ok(pathLength(pts) < 60);
});

test('재생 위치·시간축(머문 시간은 빨리)', () => {
  const pts = [P(0, 0, 0), P(100, 0, 100e3)];
  const q = positionAt(pts, 50e3); assert.ok(Math.abs((q.lat - LAT) * M - 50) < 1);
  const a = analyze(day()), clock = playClock(a);
  const tWalk = a.moves[0].from, half = clock(0.5);
  assert.ok(half > tWalk, '절반 지점은 이미 집을 나온 뒤');
  assert.equal(clock(0), a.points[0].t); assert.equal(clock(1), a.points.at(-1).t);
});

test('장소 이름', () => {
  assert.equal(placeName([{ lat: LAT, lng: 127, name: '집' }], P(50, 50, 0)), '집');
  assert.equal(placeName([{ lat: LAT, lng: 127, name: '집' }], P(900, 0, 0)), null);
});

test('밤사이 끊긴 기록은 이동으로 안 셈', () => {
  const pts = [P(0, 0, 0), P(0, 0, 20 * MIN), P(5000, 0, 10 * 60 * MIN), P(5000, 0, 10 * 60 * MIN + 20 * MIN)];
  const a = analyze(pts);
  assert.equal(a.moves.length, 0); assert.equal(a.stays.length, 2);
});
