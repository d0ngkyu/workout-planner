// 상시 이동 기록 해석: 머문 곳·이동 구간·거리, 타임랩스 재생용 위치 계산 (순수 함수 → 테스트 가능)
import { distM } from './run.js';
import { dateKey } from './plan.js';

export const STAY_RADIUS = 120;   // 이 반경 안에 있으면 같은 곳(m)
export const STAY_MIN = 10 * 60e3; // 이만큼 머물면 '머문 곳'
export const GAP = 30 * 60e3;      // 이보다 오래 기록이 없으면 끊긴 것으로 봄

// 네이티브 CSV("t,lat,lng,acc,spd") → 점 목록
export function parseCsv(csv) {
  return String(csv || '').split('\n').map((l) => l.split(',')).filter((a) => a.length >= 4)
    .map(([t, lat, lng, acc, spd]) => ({ t: +t, lat: +lat, lng: +lng, acc: +acc, spd: spd == null ? -1 : +spd }))
    .filter((p) => isFinite(p.t) && isFinite(p.lat) && isFinite(p.lng)).sort((a, b) => a.t - b.t);
}

// 이동 수단 추정 (평균 속도 m/s)
export function modeOf(speed) {
  if (speed < 2.3) return { id: 'walk', emoji: '🚶', name: '걷기' };
  if (speed < 6.5) return { id: 'bike', emoji: '🚲', name: '자전거·달리기' };
  return { id: 'car', emoji: '🚗', name: '차·대중교통' };
}

// 머문 곳과 이동 구간으로 나누기
export function analyze(points) {
  const pts = points.filter((p) => !(p.acc > 150));
  const stays = [];
  let i = 0;
  while (i < pts.length) {
    // i부터 같은 곳(중심에서 STAY_RADIUS 안)에 계속 있던 끝 j 찾기
    let lat = pts[i].lat, lng = pts[i].lng, n = 1, j = i;
    while (j + 1 < pts.length && distM({ lat, lng }, pts[j + 1]) <= STAY_RADIUS) { j++; n++; lat += (pts[j].lat - lat) / n; lng += (pts[j].lng - lng) / n; }
    // 머문 곳 가장자리(막 떠나거나 막 도착한 점)는 이동 구간으로 돌려줌
    const near = (k) => distM({ lat, lng }, pts[k]) <= Math.max(40, pts[k].acc || 0);
    let a = i, b = j;
    while (b > a && !near(b)) b--;
    while (a < b && !near(a)) a++;
    if (pts[b].t - pts[a].t >= STAY_MIN) { stays.push({ from: pts[a].t, to: pts[b].t, lat, lng, i: a, j: b }); i = b + 1; } else i++;
  }
  // 이동 구간: 머문 곳 사이 (처음·끝 포함)
  const moves = [];
  const bounds = [{ j: -1, to: null }, ...stays, { i: pts.length }];
  for (let k = 0; k + 1 < bounds.length; k++) {
    const a = bounds[k].j + 1 - (k > 0 ? 1 : 0), b = bounds[k + 1].i + (k + 1 < bounds.length - 1 ? 1 : 0);
    // 기록이 30분 넘게 끊긴 곳(폰 꺼짐·밤사이)에서 나눔 → 끊긴 시간을 이동으로 세지 않음
    const whole = pts.slice(Math.max(0, a), Math.min(pts.length, b));
    const parts = [[]];
    for (const p of whole) { const cur = parts.at(-1); if (cur.length && p.t - cur.at(-1).t > GAP) parts.push([p]); else cur.push(p); }
    for (const seg of parts) {
    if (seg.length < 2) continue;
    const dist = pathLength(seg), sec = (seg.at(-1).t - seg[0].t) / 1000;
    if (dist < 150) continue;
    // 이동 수단은 평균보다 빠른 구간(상위 20%) 속도로 판단 (신호 대기 등으로 평균이 낮아지는 것 보정)
    const sp = []; for (let k = 1; k < seg.length; k++) { const dt = (seg[k].t - seg[k - 1].t) / 1000; if (dt > 0 && dt < 600) sp.push(distM(seg[k - 1], seg[k]) / dt); }
    sp.sort((x, y) => x - y);
    const fast = sp.length ? sp[Math.floor(sp.length * 0.8)] : sec > 0 ? dist / sec : 0;
    moves.push({ from: seg[0].t, to: seg.at(-1).t, dist: Math.round(dist), sec, speed: sec > 0 ? dist / sec : 0, mode: modeOf(Math.max(fast * 0.85, sec > 0 ? dist / sec : 0)), points: seg });
    }
  }
  return { points: pts, stays, moves, dist: moves.reduce((a, m) => a + m.dist, 0), moveSec: moves.reduce((a, m) => a + m.sec, 0) };
}

// 경로 길이: 정확도보다 작은 흔들림은 빼고 잼
export function pathLength(seg) {
  let d = 0, last = seg[0];
  for (let k = 1; k < seg.length; k++) {
    const p = seg[k], step = distM(last, p);
    if (step >= Math.max(25, Math.min(p.acc || 0, last.acc || 0))) { d += step; last = p; }
  }
  return d;
}

// 재생: 시각 t에서의 위치(점 사이를 시간 비율로 이어 그림)
export function positionAt(pts, t) {
  if (!pts.length) return null;
  if (t <= pts[0].t) return { lat: pts[0].lat, lng: pts[0].lng, idx: 0 };
  let lo = 0, hi = pts.length - 1;
  if (t >= pts[hi].t) return { lat: pts[hi].lat, lng: pts[hi].lng, idx: hi };
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (pts[m].t <= t) lo = m; else hi = m; }
  const a = pts[lo], b = pts[hi], f = (t - a.t) / (b.t - a.t || 1);
  return { lat: a.lat + (b.lat - a.lat) * f, lng: a.lng + (b.lng - a.lng) * f, idx: lo };
}

// 재생 시간축: 머문 시간은 빠르게 넘기고 이동한 시간 위주로 보여줌
// 반환: 진행률(0~1) → 실제 시각
export function playClock(analysis, stayWeight = 0.08) {
  const { points, stays } = analysis;
  if (points.length < 2) return () => points[0]?.t ?? 0;
  const start = points[0].t, end = points.at(-1).t;
  const parts = []; let cur = start;
  for (const s of stays) { if (s.from > cur) parts.push([cur, s.from, 1]); parts.push([Math.max(cur, s.from), s.to, stayWeight]); cur = Math.max(cur, s.to); }
  if (end > cur) parts.push([cur, end, 1]);
  // 끊긴 시간(1시간 넘게 기록 없음)도 빠르게
  const w = parts.map(([a, b, k]) => (b - a) * k), total = w.reduce((x, y) => x + y, 0) || 1;
  return (f) => {
    let need = Math.max(0, Math.min(1, f)) * total;
    for (let k = 0; k < parts.length; k++) { if (need <= w[k] || k === parts.length - 1) { const [a, b] = parts[k]; return a + (b - a) * Math.min(1, need / (w[k] || 1)); } need -= w[k]; }
    return end;
  };
}

// 이름 붙인 장소 찾기
export function placeName(places, p) {
  let best = null;
  for (const pl of places || []) { const d = distM(pl, p); if (d <= 200 && (!best || d < best.d)) best = { ...pl, d }; }
  return best?.name || null;
}

export function dayList(from, to) { const out = []; const d = new Date(from); while (d <= to) { out.push(dateKey(d)); d.setDate(d.getDate() + 1); } return out; }
