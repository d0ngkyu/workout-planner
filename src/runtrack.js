// 러닝·걷기 측정기: GPS·걸음·음성을 묶는다. 앱(네이티브)이면 화면이 꺼져도 되는 플러그인을 쓰고, 웹이면 브라우저 기능을 쓴다.
import { acceptPoint, paceOf, fmtPace, summarize, createStepDetector } from './run.js';

// ----- 웹 브라우저용 -----
export const webSources = {
  async startGeo(cb, onErr) {
    if (!navigator.geolocation) { onErr('이 기기는 위치 기능을 지원하지 않아요'); return null; }
    return navigator.geolocation.watchPosition(
      (p) => cb({ lat: p.coords.latitude, lng: p.coords.longitude, t: p.timestamp || Date.now(), acc: p.coords.accuracy ?? 99 }),
      (e) => onErr(e.code === 1 ? '위치 권한이 꺼져 있어요. 브라우저 설정에서 위치를 허용해 주세요' : 'GPS 신호를 찾는 중이에요'),
      { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 });
  },
  stopGeo(id) { if (id != null) navigator.geolocation.clearWatch(id); },
  async startSteps() {
    const det = createStepDetector();
    try { if (typeof DeviceMotionEvent?.requestPermission === 'function') await DeviceMotionEvent.requestPermission(); } catch { /* 거부 */ }
    const h = (e) => { const a = e.accelerationIncludingGravity; if (a) det.feed(a.x || 0, a.y || 0, a.z || 0, e.timeStamp || performance.now()); };
    window.addEventListener('devicemotion', h);
    return { get: async () => det.steps, stop: () => window.removeEventListener('devicemotion', h) };
  },
  speak(text) {
    try { const u = new SpeechSynthesisUtterance(text); u.lang = 'ko-KR'; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch { /* 음성 미지원 */ }
  },
  async keepAwake() { try { return await navigator.wakeLock?.request('screen'); } catch { return null; } },
};

const DRAFT = 'wp:runDraft';

export function createTracker({ type = 'run', kg = null, sources = webSources, onTick, onKm, onError }) {
  const st = { type, points: [], segs: [{ d: 0, t: 0 }], dist: 0, startedAt: Date.now(), activeMs: 0, resumedAt: Date.now(), paused: false, prev: null, km: 0, steps: 0, gpsOk: false, rejects: 0 };
  let geoId = null, stepSrc = null, timer = null, wake = null, stepBase = 0;
  const activeSec = () => (st.activeMs + (st.paused ? 0 : Date.now() - st.resumedAt)) / 1000;

  function onPoint(p) {
    if (st.paused) return;
    st.gpsOk = p.acc <= 35;
    const r = acceptPoint(st.prev, p, type);
    if (!r.ok) {
      if (!st.prev && p.acc <= 35) st.prev = p;
      // 정확한 점이 계속 '튐'으로 거절되면(터널 후 재수신 등) 기준점을 새로 잡는다(거리는 더하지 않음)
      else if (p.acc <= 35 && st.prev && (p.t - st.prev.t) > 1000 && ++st.rejects >= 5) { st.prev = p; st.rejects = 0; }
      return;
    }
    st.rejects = 0;
    st.points.push(p); st.prev = p;
    if (r.add) {
      st.dist += r.add; st.segs.push({ d: st.dist, t: activeSec() });
      const km = Math.floor(st.dist / 1000);
      if (km > st.km) { st.km = km; onKm?.(km, lastKmPace()); }
    }
  }
  function lastKmPace() {
    const segs = st.segs, end = segs[segs.length - 1];
    const startD = Math.max(0, end.d - 1000);
    const a = [...segs].reverse().find((s) => s.d <= startD) || segs[0];
    return paceOf(end.d - a.d, end.t - a.t);
  }
  // 최근 200m 기준 현재 페이스
  function curPace() {
    const segs = st.segs, end = segs[segs.length - 1];
    if (end.d < 50) return null;
    const a = [...segs].reverse().find((s) => end.d - s.d >= 200) || segs[0];
    return paceOf(end.d - a.d, end.t - a.t);
  }
  function snapshot() {
    const sec = activeSec();
    return { ...st, sec, pace: curPace(), avgPace: paceOf(st.dist, sec), points: st.points };
  }
  function saveDraft() {
    try { localStorage.setItem(DRAFT, JSON.stringify({ type, kg, points: st.points, segs: st.segs, steps: st.steps, startedAt: st.startedAt, movingSec: activeSec() })); } catch { /* 공간 부족 */ }
  }

  return {
    async start() {
      wake = await sources.keepAwake?.();
      geoId = await sources.startGeo(onPoint, (m) => onError?.(m));
      try { stepSrc = await sources.startSteps(); stepBase = (await stepSrc.get()) || 0; } catch { stepSrc = null; }
      let n = 0;
      timer = setInterval(async () => {
        if (stepSrc && !st.paused) { try { st.steps = Math.max(st.steps, ((await stepSrc.get()) || 0) - stepBase); } catch { /* 센서 없음 */ } }
        onTick?.(snapshot());
        if (++n % 10 === 0) saveDraft();
      }, 1000);
      onTick?.(snapshot());
    },
    pause() { if (st.paused) return; st.activeMs += Date.now() - st.resumedAt; st.paused = true; onTick?.(snapshot()); },
    resume() { if (!st.paused) return; st.paused = false; st.resumedAt = Date.now(); st.prev = null; onTick?.(snapshot()); },
    async stop() {
      if (!st.paused) { st.activeMs += Date.now() - st.resumedAt; st.paused = true; }
      clearInterval(timer); sources.stopGeo(geoId); stepSrc?.stop?.(); try { wake?.release?.(); } catch { /* 무시 */ }
      localStorage.removeItem(DRAFT);
      return summarize({ type, points: st.points, segs: st.segs, steps: st.steps, startedAt: st.startedAt, endedAt: Date.now(), movingSec: st.activeMs / 1000, kg });
    },
    snapshot,
    speak: (t) => sources.speak?.(t),
  };
}

export function readDraft() { try { return JSON.parse(localStorage.getItem(DRAFT)); } catch { return null; } }
export function draftToRun(d) { localStorage.removeItem(DRAFT); return summarize({ ...d, endedAt: d.startedAt + d.movingSec * 1000 }); }
export function kmVoice(km, pace, type) { return `${km}킬로미터. ${type === 'walk' ? '' : '최근 1킬로미터 '}페이스 ${fmtPace(pace).replace("'", '분 ').replace('"', '초')}.`; }
