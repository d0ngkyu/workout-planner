import test from 'node:test';
import assert from 'node:assert/strict';
import { createPipeline, createKalman, elevationGain, qualityOf, defaultStride, calibrateStride } from '../src/run.js';

const LAT = 37.52, LNG = 126.93, M = 111195;
// 고정 시드 난수 (테스트가 매번 같게)
function rng(seed = 7) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }
const gauss = (r) => { const u = r() || 1e-9, v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const at = (north, east, t, acc, alt) => ({ lat: LAT + north / M, lng: LNG + east / (M * Math.cos(LAT * Math.PI / 180)), t, acc, alt });

test('제자리에서 GPS가 ±5m 흔들려도 거리는 거의 0', () => {
  const r = rng(1), p = createPipeline({ type: 'run', startT: 0 });
  for (let i = 0; i < 300; i++) p.feed(at(gauss(r) * 5, gauss(r) * 5, i * 1000, 8));
  const s = p.summary(300000);
  assert.ok(s.dist < 30, `제자리 거리 ${s.dist}m`);
});

test('흔들리는 직선 1km(3.3m/s, ±4m)는 3% 이내', () => {
  const r = rng(2), p = createPipeline({ type: 'run', startT: 0 });
  const v = 3.3, n = Math.ceil(1000 / v);
  for (let i = 0; i <= n; i++) p.feed(at(Math.min(1000, i * v) + gauss(r) * 4, gauss(r) * 4, i * 1000, 6));
  const s = p.summary(n * 1000);
  assert.ok(Math.abs(s.dist - 1000) <= 30, `거리 ${s.dist}m`);
});

test('신호등 30초 멈춤은 자동 일시정지로 이동 시간에서 빠짐', () => {
  const r = rng(3), p = createPipeline({ type: 'run', startT: 0 });
  const ev = [];
  let t = 0, d = 0;
  for (; t < 150000; t += 1000) { d += 3.3; ev.push(p.feed(at(d + gauss(r) * 2, gauss(r) * 2, t, 5))); }
  for (const end = t + 30000; t < end; t += 1000) ev.push(p.feed(at(d + gauss(r) * 2, gauss(r) * 2, t, 5)));
  for (const end = t + 150000; t < end; t += 1000) { d += 3.3; ev.push(p.feed(at(d + gauss(r) * 2, gauss(r) * 2, t, 5))); }
  const s = p.summary(t);
  assert.ok(ev.includes('autopause') && ev.includes('autoresume'));
  assert.ok(s.total - s.sec >= 20 && s.total - s.sec <= 40, `빠진 시간 ${s.total - s.sec}초`);
  assert.ok(Math.abs(s.dist - d) / d < 0.05, `거리 ${s.dist} / ${Math.round(d)}`);
  const off = createPipeline({ type: 'run', autoPause: false, startT: 0 });
  assert.equal(off.feed(at(0, 0, 0, 5)), 'move');
});

test('수동 일시정지 시간은 빠지고, 그 사이 이동은 안 셈', () => {
  const p = createPipeline({ type: 'walk', startT: 0 });
  let t = 0;
  for (; t <= 60000; t += 1000) p.feed(at(t / 1000 * 1.3, 0, t, 5));
  p.pause(t);
  for (const end = t + 60000; t < end; t += 1000) p.feed(at(78 + (t - 60000) / 1000 * 1.3, 0, t, 5));
  p.resume(t);
  const base = (t - 60000) / 1000 * 1.3 + 78;
  for (const end = t + 60000; t <= end; t += 1000) p.feed(at(base + (t - 120000) / 1000 * 1.3, 0, t, 5));
  const s = p.summary(t);
  assert.ok(Math.abs(s.sec - 120) <= 3, `이동 시간 ${s.sec}`);
  assert.ok(s.dist > 140 && s.dist < 175, `거리 ${s.dist}`);
});

test('터널(30초 끊김)과 부정확한 점은 기록 품질을 낮춤', () => {
  const good = createPipeline({ type: 'run', startT: 0 }), bad = createPipeline({ type: 'run', startT: 0 });
  for (let i = 0; i < 200; i++) good.feed(at(i * 3.3, 0, i * 1000, 5));
  for (let i = 0; i < 200; i++) { if (i > 80 && i < 112) continue; bad.feed(at(i * 3.3, 0, i * 1000, i % 2 ? 25 : 8)); }
  const g = good.summary(200000).quality, b = bad.summary(200000).quality;
  assert.equal(g.label, '좋음');
  assert.ok(b.score < g.score && b.label !== '좋음', JSON.stringify(b));
  assert.equal(qualityOf({ n: 0 }).label, '없음');
});

test('고도 상승: 흔들림은 무시, 실제 오르막만', () => {
  const r = rng(4);
  const flat = Array.from({ length: 100 }, () => 30 + gauss(r) * 2);
  assert.ok(elevationGain(flat) <= 4, `평지 ${elevationGain(flat)}`);
  const hill = Array.from({ length: 100 }, (_, i) => 30 + Math.min(i, 50) * 0.6 + gauss(r) * 1.5);
  const g = elevationGain(hill);
  assert.ok(g >= 24 && g <= 36, `언덕 ${g}`);
  assert.equal(elevationGain([1, 2]), null);
});

test('칼만: 첫 점 그대로, 이후 정확도 낮은 점은 덜 반영', () => {
  const k = createKalman(3);
  const a = k.process(at(0, 0, 0, 5));
  assert.ok(Math.abs(a.lat - LAT) < 1e-9);
  const b = k.process(at(50, 0, 1000, 30));
  const moved = (b.lat - LAT) * M;
  assert.ok(moved > 0 && moved < 25, `반영 ${moved}`);
});

test('트레드밀 보폭: 키로 추정, 기계 거리로 보정', () => {
  assert.equal(defaultStride('walk', 170), 0.71);
  assert.equal(defaultStride('run', 180), 1.17);
  assert.equal(calibrateStride(2000, 1500), 0.75);
  assert.equal(calibrateStride(10, 1500), null);
});

test('꺾이는 길(ㄱ자 400m+400m, 직각 2번)도 5% 이내', () => {
  const r = rng(5), p = createPipeline({ type: 'run', startT: 0 });
  const v = 3.0, legs = [[1, 0], [0, 1], [1, 0]]; let n = 0, e = 0, t = 0;
  for (const [dn, de] of legs) for (let i = 0; i < 400 / v; i++) { n += dn * v; e += de * v; t += 1000; p.feed(at(n + gauss(r) * 3, e + gauss(r) * 3, t, 5)); }
  const s = p.summary(t), real = 1200;
  assert.ok(Math.abs(s.dist - real) / real < 0.05, `거리 ${s.dist}/${real}`);
});
