// 러닝·걷기 기록 계산 (순수 함수 → 테스트 가능)
// 점 형식: { lat, lng, t(ms), acc(m) }

const R = 6371000;
export function distM(a, b) {
  const toR = (d) => (d * Math.PI) / 180;
  const dLat = toR(b.lat - a.lat), dLng = toR(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toR(a.lat)) * Math.cos(toR(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export const MAX_ACC = 35;                         // 이보다 부정확한 GPS 점은 버림(m)
export const MAX_SPEED = { run: 9, walk: 4 };      // 이보다 빠른 이동은 튐으로 보고 버림(m/s)
export const MIN_STEP = 3;                         // 이보다 짧은 이동은 제자리 떨림으로 보고 거리에 안 넣음(m)

// 새 점을 받아들일지 판단하고 늘어난 거리를 돌려준다
export function acceptPoint(prev, p, type = 'run') {
  if (!p || p.acc > MAX_ACC) return { ok: false, add: 0 };
  if (!prev) return { ok: true, add: 0 };
  const d = distM(prev, p), dt = (p.t - prev.t) / 1000;
  if (dt <= 0) return { ok: false, add: 0 };
  if (d / dt > MAX_SPEED[type]) return { ok: false, add: 0 };
  if (d < MIN_STEP) return { ok: false, add: 0 };
  return { ok: true, add: d };
}

export function fmtPace(secPerKm) {
  if (!secPerKm || !isFinite(secPerKm) || secPerKm > 3600) return "--'--\"";
  const s = Math.round(secPerKm);
  return `${Math.floor(s / 60)}'${String(s % 60).padStart(2, '0')}"`;
}
export function fmtTime(sec) {
  sec = Math.max(0, Math.round(sec));
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`;
}
export const paceOf = (meters, sec) => (meters > 0 ? sec / (meters / 1000) : null);

// 1km 구간 기록: segs = [{ d: 누적거리(m), t: 누적 움직인 시간(s) }] 순서대로
export function splits(segs) {
  const out = [];
  let km = 1, lastT = 0;
  for (let i = 1; i < segs.length; i++) {
    while (segs[i].d >= km * 1000) {
      const a = segs[i - 1], b = segs[i];
      const f = (km * 1000 - a.d) / (b.d - a.d || 1);
      const t = a.t + (b.t - a.t) * f;
      out.push(Math.round(t - lastT)); lastT = t; km++;
    }
  }
  return out;
}

// 가장 빠른 구간(예: 1km, 5km) — 누적 거리/시간 곡선에서 창을 밀며 찾는다
export function bestEffort(segs, meters) {
  if (!segs.length || segs[segs.length - 1].d < meters) return null;
  let best = Infinity, j = 0;
  for (let i = 0; i < segs.length; i++) {
    while (j < segs.length && segs[j].d - segs[i].d < meters) j++;
    if (j >= segs.length) break;
    const a = segs[j - 1], b = segs[j];
    const need = segs[i].d + meters, f = (need - a.d) / (b.d - a.d || 1);
    const t = a.t + (b.t - a.t) * f - segs[i].t;
    if (t < best) best = t;
  }
  return isFinite(best) ? Math.round(best) : null;
}

// 칼로리: 달리기 ≈ 체중×거리(km)×1.0, 걷기 ≈ ×0.55 (대략값)
export function runKcal(type, kg, meters) { return kg ? Math.round(kg * (meters / 1000) * (type === 'walk' ? 0.55 : 1.0)) : 0; }
export function cadence(steps, sec) { return steps && sec > 30 ? Math.round(steps / (sec / 60)) : null; }

// 지도 저장용으로 점 줄이기 (더글라스-포커, 허용오차 m)
export function simplify(points, tol = 6) {
  if (points.length < 3) return points.slice();
  const keep = new Uint8Array(points.length); keep[0] = keep[points.length - 1] = 1;
  const stack = [[0, points.length - 1]];
  const lat0 = (points[0].lat * Math.PI) / 180;
  const xy = points.map((p) => [p.lng * 111320 * Math.cos(lat0), p.lat * 110540]);
  while (stack.length) {
    const [a, b] = stack.pop();
    let max = 0, idx = -1;
    const [x1, y1] = xy[a], [x2, y2] = xy[b], L = Math.hypot(x2 - x1, y2 - y1) || 1;
    for (let i = a + 1; i < b; i++) {
      const [x, y] = xy[i], d = Math.abs((y2 - y1) * x - (x2 - x1) * y + x2 * y1 - y2 * x1) / L;
      if (d > max) { max = d; idx = i; }
    }
    if (max > tol && idx > 0) { keep[idx] = 1; stack.push([a, idx], [idx, b]); }
  }
  return points.filter((_, i) => keep[i]);
}

// 기록 요약 만들기
export function summarize({ type, points, segs, steps, startedAt, endedAt, movingSec, kg }) {
  const meters = segs.length ? segs[segs.length - 1].d : 0;
  return {
    id: String(startedAt), type, start: startedAt, end: endedAt, dist: Math.round(meters), sec: Math.round(movingSec),
    pace: paceOf(meters, movingSec), steps: steps || 0, cadence: cadence(steps, movingSec), kcal: runKcal(type, kg, meters),
    splits: splits(segs), best1k: bestEffort(segs, 1000), best5k: bestEffort(segs, 5000),
    path: simplify(points).map((p) => [Math.round(p.lat * 1e6) / 1e6, Math.round(p.lng * 1e6) / 1e6]),
  };
}

// 경험치: 기본 30 + 1km당 15 (최대 150)
export function runXp(run) { return Math.min(150, 30 + Math.floor(run.dist / 1000) * 15); }

// 내 최고 기록
export function records(runs = []) {
  const r = runs.filter((x) => x.type === 'run');
  const min = (k) => r.map((x) => x[k]).filter(Boolean).sort((a, b) => a - b)[0] ?? null;
  return { longest: Math.max(0, ...runs.map((x) => x.dist)), best1k: min('best1k'), best5k: min('best5k'), totalKm: Math.round(runs.reduce((a, x) => a + x.dist, 0) / 100) / 10, count: runs.length };
}

// 경로를 작은 SVG 선으로 (지도 없이 목록에서 미리 보기)
export function routeSvg(path, w = 120, h = 80, pad = 6) {
  if (!path || path.length < 2) return '';
  const lat0 = (path[0][0] * Math.PI) / 180;
  const xy = path.map(([la, ln]) => [ln * Math.cos(lat0), -la]);
  const xs = xy.map((p) => p[0]), ys = xy.map((p) => p[1]);
  const minX = Math.min(...xs), minY = Math.min(...ys), sx = Math.max(...xs) - minX || 1e-9, sy = Math.max(...ys) - minY || 1e-9;
  const k = Math.min((w - pad * 2) / sx, (h - pad * 2) / sy);
  const ox = (w - sx * k) / 2, oy = (h - sy * k) / 2;
  const pts = xy.map(([x, y]) => `${(ox + (x - minX) * k).toFixed(1)},${(oy + (y - minY) * k).toFixed(1)}`);
  return `<svg class="route" viewBox="0 0 ${w} ${h}"><polyline points="${pts.join(' ')}"/><circle class="s" cx="${pts[0].split(',')[0]}" cy="${pts[0].split(',')[1]}" r="3"/><circle class="e" cx="${pts.at(-1).split(',')[0]}" cy="${pts.at(-1).split(',')[1]}" r="3"/></svg>`;
}

// 가속도 센서로 걸음 세기 (웹: 화면 켜져 있을 때)
export function createStepDetector({ threshold = 11.8, minGap = 260 } = {}) {
  let steps = 0, last = -Infinity, above = false;
  return {
    feed(ax, ay, az, t) {
      const m = Math.sqrt(ax * ax + ay * ay + az * az);
      if (m > threshold && !above && t - last > minGap) { steps++; last = t; above = true; }
      else if (m < threshold - 1.5) above = false;
      return steps;
    },
    get steps() { return steps; },
  };
}
