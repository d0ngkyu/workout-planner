// 러닝·걷기 측정기: GPS·걸음·음성을 묶는다. 앱(네이티브)이면 화면이 꺼져도 되는 플러그인을 쓰고, 웹이면 브라우저 기능을 쓴다.
import { createPipeline, paceOf, fmtPace, summarize, createStepDetector } from './run.js';

// ----- 웹 브라우저용 -----
export const webSources = {
  async startGeo(cb, onErr) {
    if (!navigator.geolocation) { onErr('이 기기는 위치 기능을 지원하지 않아요'); return null; }
    return navigator.geolocation.watchPosition(
      (p) => cb({ lat: p.coords.latitude, lng: p.coords.longitude, t: p.timestamp || Date.now(), acc: p.coords.accuracy ?? 99, alt: p.coords.altitude ?? undefined }),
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

// 시작 전 GPS 확인: 정확도(m)를 계속 알려준다. 돌려주는 함수로 멈춘다.
export function probeGps(sources, onFix, onErr) {
  let id = null, dead = false;
  Promise.resolve(sources.startGeo((p) => onFix?.(p), (m) => onErr?.(m))).then((x) => { id = x; if (dead) sources.stopGeo(id); });
  return () => { dead = true; if (id != null) sources.stopGeo(id); };
}
export const GPS_READY = 20; // 이 정확도(m) 안쪽이면 출발해도 좋음

// treadmill: true 이면 GPS 없이 걸음 × 보폭(stride, m)으로 거리를 잰다
export function createTracker({ type = 'run', kg = null, sources = webSources, autoPause = true, treadmill = false, stride = 0.75, onTick, onKm, onPause, onError }) {
  const startedAt = Date.now();
  const pipe = createPipeline({ type, autoPause: autoPause && !treadmill, startT: startedAt });
  const ps = pipe.state;
  const st = { type, treadmill, steps: 0, gpsOk: false, acc: null, km: 0, here: null };
  let geoId = null, stepSrc = null, timer = null, wake = null, stepBase = 0;
  const paused = () => ps.manual || ps.auto;

  function onPoint(p) {
    st.acc = p.acc; st.gpsOk = p.acc <= 35; st.here = { lat: p.lat, lng: p.lng, acc: p.acc };
    const ev = pipe.feed(p);
    if (ev === 'km') onKm?.(ps.km, lastKmPace());
    if (ev === 'autopause' || ev === 'autoresume') { onPause?.(ev); onTick?.(snapshot()); }
  }
  function treadTick() {
    if (ps.manual) return;
    const d = Math.round(st.steps * stride * 10) / 10;
    if (d > ps.dist) {
      ps.dist = d; ps.segs.push({ d, t: pipe.activeSec(Date.now()) });
      const km = Math.floor(d / 1000);
      if (km > ps.km) { ps.km = km; onKm?.(km, lastKmPace()); }
    }
  }
  function lastKmPace() {
    const segs = ps.segs, end = segs[segs.length - 1];
    const startD = Math.max(0, end.d - 1000);
    const a = [...segs].reverse().find((x) => x.d <= startD) || segs[0];
    return paceOf(end.d - a.d, end.t - a.t);
  }
  // 최근 200m 기준 현재 페이스
  function curPace() {
    const segs = ps.segs, end = segs[segs.length - 1];
    if (end.d < 50 || ps.auto) return null;
    const a = [...segs].reverse().find((x) => end.d - x.d >= 200) || segs[0];
    return paceOf(end.d - a.d, end.t - a.t);
  }
  function snapshot() {
    const t = Date.now(), sec = pipe.activeSec(t);
    return { ...st, dist: ps.dist, sec, total: (t - startedAt) / 1000, paused: paused(), manual: ps.manual, auto: ps.auto,
      pace: curPace(), avgPace: paceOf(ps.dist, sec), points: ps.points, startedAt };
  }
  function saveDraft() {
    try { localStorage.setItem(DRAFT, JSON.stringify({ type, kg, treadmill, points: ps.points, segs: ps.segs, steps: st.steps, startedAt, movingSec: pipe.activeSec(Date.now()) })); } catch { /* 공간 부족 */ }
  }

  return {
    async start() {
      wake = await sources.keepAwake?.();
      if (!treadmill) geoId = await sources.startGeo(onPoint, (m) => onError?.(m));
      try { stepSrc = await sources.startSteps(); stepBase = (await stepSrc.get()) || 0; } catch { stepSrc = null; if (treadmill) onError?.('걸음 센서를 쓸 수 없어요. 끝난 뒤 기계에 나온 거리를 입력해 주세요'); }
      let n = 0;
      timer = setInterval(async () => {
        if (stepSrc && !ps.manual) { try { st.steps = Math.max(st.steps, ((await stepSrc.get()) || 0) - stepBase); } catch { /* 센서 없음 */ } }
        if (treadmill) treadTick();
        onTick?.(snapshot());
        if (++n % 10 === 0) saveDraft();
      }, 1000);
      onTick?.(snapshot());
    },
    pause() { if (ps.manual) return; pipe.pause(Date.now()); onTick?.(snapshot()); },
    resume() { if (!ps.manual) return; pipe.resume(Date.now()); if (stepSrc) stepSrc.get().then((v) => { stepBase = (v || 0) - st.steps; }).catch(() => {}); onTick?.(snapshot()); },
    async stop() {
      clearInterval(timer); sources.stopGeo(geoId); stepSrc?.stop?.(); try { wake?.release?.(); } catch { /* 무시 */ }
      localStorage.removeItem(DRAFT);
      const out = pipe.summary(Date.now(), { steps: st.steps, kg });
      if (treadmill) { out.treadmill = true; out.stride = stride; out.quality = null; out.elev = null; out.path = []; }
      return out;
    },
    snapshot,
    speak: (t) => sources.speak?.(t),
  };
}

export function readDraft() { try { return JSON.parse(localStorage.getItem(DRAFT)); } catch { return null; } }
export function draftToRun(d) { localStorage.removeItem(DRAFT); return summarize({ ...d, endedAt: d.startedAt + d.movingSec * 1000 }); }
export function kmVoice(km, pace, type) { return `${km}킬로미터. ${type === 'walk' ? '' : '최근 1킬로미터 '}페이스 ${fmtPace(pace).replace("'", '분 ').replace('"', '초')}.`; }
