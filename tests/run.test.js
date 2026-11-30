import test from 'node:test';
import assert from 'node:assert/strict';
import { distM, acceptPoint, fmtPace, fmtTime, splits, bestEffort, simplify, summarize, runXp, records, routeSvg, createStepDetector, cadence } from '../src/run.js';

// 서울 여의도 근처에서 북쪽으로 직선 이동하는 가짜 경로 (위도 1도 ≈ 111km)
const LAT = 37.52, LNG = 126.93, M_PER_DEG = 111195;
const pt = (m, t, acc = 5) => ({ lat: LAT + m / M_PER_DEG, lng: LNG, t, acc });

test('두 점 거리 (하버사인)', () => {
  assert.ok(Math.abs(distM(pt(0, 0), pt(1000, 0)) - 1000) < 1);
});
test('GPS 점 거르기: 부정확·튐·제자리 떨림', () => {
  assert.equal(acceptPoint(null, pt(0, 0)).ok, true);
  assert.equal(acceptPoint(pt(0, 0), pt(10, 3000, 80)).ok, false, '정확도 낮음');
  assert.equal(acceptPoint(pt(0, 0), pt(100, 3000)).ok, false, '3초에 100m = 튐');
  assert.equal(acceptPoint(pt(0, 0), pt(1, 3000)).ok, false, '1m 떨림');
  const r = acceptPoint(pt(0, 0), pt(9, 3000));
  assert.ok(r.ok && Math.abs(r.add - 9) < 0.1);
  assert.equal(acceptPoint(pt(0, 0), pt(15, 3000), 'walk').ok, false, '걷기는 5m/s 이상 튐');
});
test('표시 형식', () => {
  assert.equal(fmtPace(390), "6'30\""); assert.equal(fmtPace(null), "--'--\"");
  assert.equal(fmtTime(65), '1:05'); assert.equal(fmtTime(3725), '1:02:05');
  assert.equal(cadence(1700, 600), 170);
});
test('1km 구간과 최고 기록', () => {
  // 처음 1km 6분, 다음 1km 5분, 마지막 0.5km 3분
  const segs = [{ d: 0, t: 0 }, { d: 1000, t: 360 }, { d: 2000, t: 660 }, { d: 2500, t: 840 }];
  assert.deepEqual(splits(segs), [360, 300]);
  assert.equal(bestEffort(segs, 1000), 300);
  assert.equal(bestEffort(segs, 5000), null);
});
test('요약·경로 줄이기·경험치·최고 기록·미리보기', () => {
  const points = [], segs = [{ d: 0, t: 0 }];
  for (let i = 0; i <= 600; i++) points.push(pt(i * 5, i * 2000)); // 3km, 2초마다 5m (2.5m/s)
  for (let i = 1; i <= 600; i++) segs.push({ d: i * 5, t: i * 2 });
  const s = summarize({ type: 'run', points, segs, steps: 3400, startedAt: 1, endedAt: 1200001, movingSec: 1200, kg: 90 });
  assert.equal(s.dist, 3000); assert.equal(Math.round(s.pace), 400); assert.equal(s.splits.length, 3);
  assert.equal(s.kcal, 270); assert.equal(s.cadence, 170);
  assert.ok(s.path.length <= 3, '직선은 양 끝만 남음: ' + s.path.length);
  assert.equal(runXp(s), 75);
  assert.equal(runXp({ dist: 20000 }), 150);
  const rec = records([s, { ...s, id: 2, dist: 5200, best5k: 1700, best1k: 330 }]);
  assert.equal(rec.longest, 5200); assert.equal(rec.best1k, 330); assert.equal(rec.totalKm, 8.2);
  assert.match(routeSvg(s.path), /<polyline/);
});
test('경로 줄이기는 꺾인 곳을 남긴다', () => {
  const p = [pt(0, 0), { lat: LAT + 500 / M_PER_DEG, lng: LNG, t: 1, acc: 5 }, { lat: LAT + 500 / M_PER_DEG, lng: LNG + 0.005, t: 2, acc: 5 }];
  assert.equal(simplify(p).length, 3);
});
test('가속도 걸음 세기', () => {
  const d = createStepDetector();
  let t = 0;
  for (let i = 0; i < 10; i++) { d.feed(0, 0, 9.8, t); t += 150; d.feed(0, 3, 12.5, t); t += 150; d.feed(0, 0, 9.5, t); t += 150; }
  assert.equal(d.steps, 10);
});
