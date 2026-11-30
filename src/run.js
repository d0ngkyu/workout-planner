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
export const MIN_STEP = 2;                         // 이보다 짧은 이동은 제자리 떨림으로 보고 거리에 안 넣음(m, 칼만 보정 뒤 기준)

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

// ===== 정확도 보완 (WORKOUT-011) =====
// 칼만 필터(등속 모델): 위치와 속도를 같이 추정해서 흔들림을 줄인다.
// 정확도가 낮은 점일수록 덜 믿음. qa = 예상 가속 정도(m/s²)
export function createKalman(qa = 1.5) {
  let o = null, t = 0;
  const ax = () => ({ x: 0, v: 0, p00: 0, p01: 0, p11: 0 });
  const X = ax(), Y = ax();
  function step(k, z, dt, r) {
    if (dt > 0) {
      k.x += k.v * dt;
      const q = qa * qa, d2 = dt * dt;
      const p00 = k.p00 + dt * (2 * k.p01 + dt * k.p11) + q * d2 * d2 / 4;
      const p01 = k.p01 + dt * k.p11 + q * d2 * dt / 2;
      k.p00 = p00; k.p01 = p01; k.p11 += q * d2;
    }
    const sInv = 1 / (k.p00 + r), g0 = k.p00 * sInv, g1 = k.p01 * sInv, y = z - k.x;
    k.x += g0 * y; k.v += g1 * y;
    const p00 = k.p00, p01 = k.p01;
    k.p00 = (1 - g0) * p00; k.p01 = (1 - g0) * p01; k.p11 -= g1 * p01;
  }
  return {
    process(p) {
      const acc = Math.max(1, p.acc || 1), r = acc * acc;
      if (!o) {
        o = { lat: p.lat, lng: p.lng, kx: 111195 * Math.cos((p.lat * Math.PI) / 180), ky: 111195 };
        for (const k of [X, Y]) { k.p00 = r; k.p11 = 25; }
        t = p.t;
        return { lat: p.lat, lng: p.lng, t: p.t, acc, alt: p.alt, v: 0, vc: 0 };
      }
      const dt = Math.max(0, (p.t - t) / 1000); t = Math.max(t, p.t);
      if (dt > 30) { X.p11 = Y.p11 = 25; } // 오래 끊겼다 오면 속도 다시 추정
      step(X, (p.lng - o.lng) * o.kx, dt, r);
      step(Y, (p.lat - o.lat) * o.ky, dt, r);
      return { lat: o.lat + Y.x / o.ky, lng: o.lng + X.x / o.kx, t: p.t, acc: Math.sqrt((X.p00 + Y.p00) / 2), alt: p.alt, v: Math.hypot(X.v, Y.v), vc: Math.sqrt(Math.max(0, X.v * X.v + Y.v * Y.v - (X.p11 + Y.p11))) }; // vc: 잡음 몫을 뺀 보수적 속도(멈춤 판정용)
    },
  };
}

// 멈춤 판정 속도(m/s): 이보다 느리면 멈춘 것, 다시 이보다 빠르면 출발
export const STOP_SPEED = { run: 0.6, walk: 0.35 }, MOVE_SPEED = { run: 1.0, walk: 0.6 };
export const PAUSE_WINDOW = 8000; // 최근 8초 이동으로 판단

// 고도 상승(m): 5점 이동평균 + 4m 이상 변할 때만 셈(흔들림 무시)
export function elevationGain(alts) {
  const a = alts.filter((x) => typeof x === 'number' && isFinite(x));
  if (a.length < 5) return null;
  const sm = a.map((_, i) => { const w = a.slice(Math.max(0, i - 2), i + 3); return w.reduce((s, x) => s + x, 0) / w.length; });
  let gain = 0, base = sm[0];
  for (const v of sm) { if (v - base >= 4) { gain += v - base; base = v; } else if (base - v >= 4) base = v; }
  return Math.round(gain);
}

// 기록 품질: 정확한 점 비율 + 신호 끊김
export function qualityOf({ n, good, gaps }) {
  if (!n) return { label: '없음', score: 0 };
  const ratio = good / n, score = Math.max(0, Math.round(ratio * 100 - gaps * 15));
  return { label: score >= 70 ? '좋음' : score >= 40 ? '보통' : '약함', score };
}

// GPS 처리 파이프라인 (시간은 모두 점의 t, ms). 측정기와 테스트가 같이 쓴다.
export function createPipeline({ type = 'run', autoPause = true, startT = 0 } = {}) {
  const qa = type === 'walk' ? 0.5 : 0.5;
  let kal = createKalman(qa);
  const s = { points: [], segs: [{ d: 0, t: 0 }], dist: 0, start: startT, pausedMs: 0, pauseFrom: null, manual: false, auto: false,
    prev: null, rejects: 0, recent: [], anchor: null, alts: [], n: 0, good: 0, gaps: 0, lastFix: null, km: 0, autoCount: 0 };
  const activeSec = (t) => Math.max(0, (t - s.start - s.pausedMs - (s.pauseFrom != null ? t - s.pauseFrom : 0)) / 1000);
  function setPause(kind, on, t) {
    const was = s.manual || s.auto;
    s[kind] = on;
    const now = s.manual || s.auto;
    if (!was && now) s.pauseFrom = t;
    if (was && !now && s.pauseFrom != null) { s.pausedMs += t - s.pauseFrom; s.pauseFrom = null; }
  }
  return {
    state: s, activeSec,
    pause(t) { setPause('manual', true, t); },
    resume(t) { setPause('manual', false, t); s.fresh = true; s.recent = []; },
    feed(p) {
      s.n++; if (p.acc <= 10) s.good++;
      if (s.lastFix && p.t - s.lastFix > 15000) s.gaps++;
      s.lastFix = p.t;
      if (!p || p.acc > MAX_ACC) return null;
      // 튐: 직전 위치에서 말이 안 되게 빠르면 버림(5번 연속이면 새 위치를 믿고 다시 시작)
      if (s.prev) {
        const dt = (p.t - s.prev.t) / 1000;
        if (dt <= 0) return null;
        if (dt < 10 && distM(s.prev, p) / dt > MAX_SPEED[type]) {
          if (++s.rejects < 5) return null;
          kal = createKalman(qa); s.prev = null;
        }
      }
      s.rejects = 0;
      const q = kal.process(p);
      if (typeof p.alt === 'number' && !s.manual && !s.auto) s.alts.push(p.alt);
      if (s.manual) { s.prev = q; return null; }
      // 자동 일시정지: 추정 속도도 느리고 최근 8초 동안 거의 안 움직였으면 멈춤.
      // 멈춘 자리에서 충분히(10m 또는 오차 2배) 벗어나면 다시 출발하고, 벗어난 거리도 더함
      s.recent.push(q);
      while (s.recent.length > 2 && q.t - s.recent[0].t > PAUSE_WINDOW) s.recent.shift();
      if (autoPause && s.n > 3) {
        if (!s.auto) {
          const span = q.t - s.recent[0].t, moved = distM(s.recent[0], q);
          if (span >= PAUSE_WINDOW - 1500 && q.vc < STOP_SPEED[type] && moved < Math.max(5, q.acc * 1.5)) {
            setPause('auto', true, s.recent[0].t + 3000); s.autoCount++; s.anchor = { lat: q.lat, lng: q.lng, k: 1 }; s.prev = q; return 'autopause';
          }
        } else {
          // 멈춘 동안 위치들의 평균을 기준점으로 (흔들림에 덜 속음), 3번 연속 벗어나야 출발
          const c = s.anchor; c.k++; if (c.k <= 30) { c.lat += (q.lat - c.lat) / c.k; c.lng += (q.lng - c.lng) / c.k; }
          const d = distM(c, q);
          s.out = d > Math.max(12, q.acc * 2.5) ? (s.out || 0) + 1 : 0;
          if (s.out >= 3) {
            s.out = 0;
            const back = (d / Math.max(q.v, MOVE_SPEED[type])) * 1000;
            setPause('auto', false, Math.max(s.pauseFrom, q.t - back));
            s.dist += d; s.segs.push({ d: s.dist, t: activeSec(q.t) }); s.prev = q; s.points.push(q); s.recent = [q];
            return 'autoresume';
          }
        }
      }
      if (s.auto) { s.prev = q; return null; }
      // 거리: 짧은 간격은 추정 속도×시간(흔들림이 쌓이지 않음), 신호가 끊겼다 오면 직선 거리
      let add = 0;
      if (s.prev && !s.fresh) {
        const dt = (q.t - s.prev.t) / 1000;
        add = dt <= 5 ? q.v * dt : distM(s.prev, q);
      }
      s.fresh = false; s.prev = q; s.points.push(q);
      if (add > 0) {
        s.dist += add; s.segs.push({ d: s.dist, t: activeSec(q.t) });
        const km = Math.floor(s.dist / 1000);
        if (km > s.km) { s.km = km; return 'km'; }
      }
      return 'move';
    },
    summary(endT, extra = {}) {
      const out = summarize({ type, points: s.points, segs: s.segs, steps: extra.steps || 0, startedAt: s.start, endedAt: endT, movingSec: activeSec(endT), kg: extra.kg });
      return { ...out, total: Math.round((endT - s.start) / 1000), elev: elevationGain(s.alts), quality: qualityOf(s), autoPauses: s.autoCount };
    },
  };
}

// 트레드밀: 걸음 × 보폭. 보폭 기본값은 키로 추정, 기계 거리로 보정하면 그 값을 씀
export function defaultStride(type, heightCm) { const h = (heightCm || 170) / 100; return Math.round((type === 'walk' ? 0.415 : 0.65) * h * 100) / 100; }
export function calibrateStride(steps, machineMeters) { return steps > 50 && machineMeters > 100 ? Math.round((machineMeters / steps) * 1000) / 1000 : null; }
