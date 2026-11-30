import { EXERCISES, videoLink } from './exercises.js';
import { ROUTINES, MORNING, DAY_NAMES, dayKind, dateKey, defaultLevels, applyProgress, streakDays, skipsThisWeek, isOverdue } from './plan.js';
import { mountArt } from './figure.js';
import { MUSCLES, bodyMapSvg } from './bodymap.js';

const KEY = 'wp:v1';
// 안드로이드 앱이면 네이티브 알림 모듈을 불러온다 (웹에서는 불러오지 않음)
let native = null;
const $ = (s, el = document) => el.querySelector(s);
const view = $('#view'), overlay = $('#overlay');

// ---------- 저장 ----------
function fresh() {
  return { levels: defaultLevels(), okStreak: {}, log: {}, morning: {},
    settings: { remindAt: '22:00', morningAt: '07:10', notify: false }, nag: {}, startedAt: dateKey(new Date()) };
}
function load() {
  const f = fresh();
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && typeof s === 'object') return { ...f, ...s, levels: { ...f.levels, ...s.levels }, settings: { ...f.settings, ...s.settings } };
  } catch { /* 손상된 저장값은 새로 시작 */ }
  return f;
}
let S = load();
if (!localStorage.getItem(KEY)) save(); // 시작일 기록
let rescheduleTimer = 0;
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { toast('저장 공간 문제로 기록을 못 남겼어요'); }
  if (native) { clearTimeout(rescheduleTimer); rescheduleTimer = setTimeout(() => native.reschedule(S), 300); }
}

// ---------- 공통 ----------
function toast(msg) {
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
  document.body.append(t); setTimeout(() => t.remove(), 2600);
}
function target(id) { return S.levels[id] ?? EXERCISES[id].start; }
function amount(id) {
  const ex = EXERCISES[id];
  return ex.sets > 1 ? `${ex.sets}세트 × ${target(id)}${ex.unit}` : `${target(id)}${ex.unit}`;
}
function beep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = 880; o.connect(g); g.connect(ctx.destination);
    g.gain.setValueAtTime(0.3, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
    o.start(); o.stop(ctx.currentTime + 0.5);
  } catch { /* 소리 불가 기기 */ }
  navigator.vibrate?.([200, 100, 200]);
}
const now = () => new Date();
const todayKey = () => dateKey(now());

// ---------- 탭 ----------
let tab = 'today';
const TITLES = { today: '오늘', guide: '운동 자세', history: '기록', settings: '설정' };
document.querySelectorAll('.tabs button').forEach((b) => b.addEventListener('click', () => { tab = b.dataset.tab; render(); }));

function render() {
  document.querySelectorAll('.tabs button').forEach((b) => b.toggleAttribute('aria-current', b.dataset.tab === tab));
  $('#title').textContent = TITLES[tab];
  const st = streakDays(S.log, now());
  $('#streak').textContent = st ? `🔥 ${st}일 연속` : '';
  ({ today: renderToday, guide: renderGuide, history: renderHistory, settings: renderSettings })[tab]();
  window.scrollTo(0, 0);
}

// ---------- 오늘 ----------
function itemList(items) {
  return `<ul class="list">${items.map((id) => `<li><button data-ex="${id}">${EXERCISES[id].name}</button><span class="pill">${amount(id)}</span></li>`).join('')}</ul>`;
}
function bindExLinks(root) {
  root.querySelectorAll('[data-ex]').forEach((b) => b.addEventListener('click', () => openGuide(b.dataset.ex)));
}

function renderToday() {
  const d = now(), k = dayKind(d), r = ROUTINES[k], entry = S.log[todayKey()];
  const parts = [];

  if (isOverdue(S.log, d, S.settings.remindAt)) {
    parts.push(`<div class="card alarm"><h2>⏰ 아직 오늘 운동을 안 했어요!</h2>
      <p class="sub">지금 시작하면 ${r.minutes}분이면 끝나요. 미루면 내일 더 하기 싫어져요.</p>
      <button class="btn" style="background:#fff;color:var(--bad)" data-start>지금 바로 시작</button></div>`);
  }

  if (!S.morning[todayKey()]) {
    parts.push(`<div class="card"><div class="row"><div><h2>☀️ 아침 자세 스트레칭</h2><p class="sub">가슴 펴기 + 턱 당기기 · 3분</p></div>
      <button class="btn ghost" style="flex:0 0 auto;width:auto;padding:0 16px;margin:0" data-morning>시작</button></div></div>`);
  }

  if (k === 'rest') {
    parts.push(`<div class="card"><h2>😴 오늘은 쉬는 날</h2><p class="sub">근육은 쉬는 동안 자라요. 푹 쉬고, 저녁에 다음 주 운동 요일만 확인해두세요.</p></div>`);
  } else if (entry?.status === 'done') {
    parts.push(`<div class="card done"><h2>✅ 오늘 운동 완료!</h2><p class="sub">${r.title}${entry.mini ? ' (5분 버전)' : ''} · 잘했어요. 내일도 이 시간에 만나요.</p>${itemList(r.items)}</div>`);
  } else if (entry?.status === 'skipped') {
    parts.push(`<div class="card"><h2>오늘은 건너뛰었어요</h2><p class="sub">이유: ${entry.reason}. 내일은 꼭 해요!</p>
      <button class="btn ghost" data-undo>그래도 지금 할래요</button></div>`);
  } else {
    parts.push(`<div class="card"><p class="sub">${DAY_NAMES[d.getDay()]}요일 · 약 ${r.minutes}분</p><h2 class="big">${r.title}</h2>
      ${itemList(r.items)}<p class="tip">운동 이름을 누르면 자세 설명을 볼 수 있어요.</p>
      <button class="btn" data-start>운동 시작</button>
      <button class="btn ghost" data-skip>오늘은 못 해요</button></div>`);
  }

  // 이번 주 미리보기
  const monday = new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7));
  const week = [1, 2, 3, 4, 5, 6, 0].map((wd, idx) => {
    const x = new Date(monday); x.setDate(monday.getDate() + idx);
    const e = S.log[dateKey(x)], kk = dayKind(x);
    const icon = kk === 'rest' ? '😴' : e?.status === 'done' ? '✅' : e?.status === 'skipped' ? '❌' : { strength: '💪', cardio: '🚶', outdoor: '🌳' }[kk];
    return `<span class="${dateKey(x) === todayKey() ? 't' : ''}">${DAY_NAMES[wd]}<br>${icon}</span>`;
  }).join('');
  parts.push(`<div class="card"><h2>이번 주</h2><div class="cal" style="margin-top:8px">${week}</div>
    <p class="tip">💪 근력 · 🚶 걷기+스트레칭 · 🌳 야외 걷기 · 😴 휴식</p></div>`);

  view.innerHTML = parts.join('');
  bindExLinks(view);
  view.querySelectorAll('[data-start]').forEach((b) => b.addEventListener('click', () => startSession(r.items, 'main')));
  $('[data-morning]', view)?.addEventListener('click', () => startSession(MORNING, 'morning'));
  $('[data-skip]', view)?.addEventListener('click', askSkip);
  $('[data-undo]', view)?.addEventListener('click', () => { delete S.log[todayKey()]; save(); startSession(r.items, 'main'); });
}

function askSkip() {
  const n = skipsThisWeek(S.log, now());
  showOverlay(`<h2 class="big">정말 못 하나요?</h2>
    ${n ? `<p class="warn"><b>이번 주 벌써 ${n}번 건너뛰었어요.</b> 습관은 이럴 때 무너져요.</p>` : ''}
    <p class="sub">이유를 골라주세요.</p>
    <div class="reasons">
      <button data-r="귀찮아요">😑 그냥 귀찮아요</button>
      <button data-r="너무 피곤해요">🥱 너무 피곤해요</button>
      <button data-r="야근·약속">🏢 야근·약속이 있어요</button>
      <button data-r="몸이 아파요">🤕 몸이 아파요</button>
    </div>
    <button class="btn ghost" data-close>돌아가서 운동할게요</button>`);
  overlay.querySelectorAll('[data-r]').forEach((b) => b.addEventListener('click', () => {
    const reason = b.dataset.r;
    if (reason === '몸이 아파요') return recordSkip(reason);
    // 아픈 게 아니면 5분 버전을 한 번 더 권한다
    showOverlay(`<h2 class="big">딱 5분만 해볼까요?</h2>
      <p class="sub">스쿼트 1세트 + 플랭크 1번이면 끝이에요. 해도 오늘 완료로 쳐줄게요.</p>
      <button class="btn" data-mini>좋아요, 5분만</button>
      <button class="btn ghost" data-no>그래도 오늘은 쉴게요</button>`);
    $('[data-mini]', overlay).addEventListener('click', () => startSession(['squat', 'plank'], 'mini'));
    $('[data-no]', overlay).addEventListener('click', () => recordSkip(reason));
  }));
  $('[data-close]', overlay).addEventListener('click', closeOverlay);
}
function recordSkip(reason) {
  S.log[todayKey()] = { status: 'skipped', reason, at: Date.now(), kind: dayKind(now()) };
  save(); closeOverlay(); toast('기록했어요. 내일은 꼭!');
}

// ---------- 오버레이 ----------
let stopFigure = null, ticker = null, wake = null;
function cleanupOverlay() { stopFigure?.(); stopFigure = null; clearInterval(ticker); ticker = null; }
function showOverlay(html) {
  cleanupOverlay();
  overlay.innerHTML = `<div>${html}</div>`; overlay.hidden = false; overlay.scrollTop = 0;
  document.body.style.overflow = 'hidden';
}
function closeOverlay() {
  cleanupOverlay(); overlay.hidden = true; overlay.innerHTML = ''; document.body.style.overflow = '';
  wake?.release?.(); wake = null; render();
}

// ---------- 자세 안내 ----------
function fig(el, id, strip = true) { return mountArt(el, EXERCISES[id].art, { strip }); }
function muscleChips(id, short = false) {
  const { primary, secondary } = EXERCISES[id].muscles;
  const p = primary.map((m) => `<span class="chip hot">${MUSCLES[m]}</span>`).join('');
  const s = short ? '' : secondary.map((m) => `<span class="chip warm">${MUSCLES[m]}</span>`).join('');
  return `<div class="chips">${p}${s}</div>`;
}
function guideHtml(id) {
  const ex = EXERCISES[id];
  return `<div class="card"><div data-fig></div>
    <p class="sub" style="margin-top:8px">${ex.part}</p><h2 class="big">${ex.name}</h2>
    <div class="muscle-box"><h3>${ex.stretch ? '🔥 늘어나는(풀리는) 곳' : '🔥 자극되는 곳'}</h3>
      ${bodyMapSvg(ex.muscles)}${muscleChips(id)}
      <p class="legend"><i class="lp"></i>${ex.stretch ? '주로 늘어남' : '주 자극'} <i class="ls"></i>함께 쓰임</p></div>
    <p><b>내 목표:</b> ${amount(id)}</p>
    <ol class="steps">${ex.steps.map((s) => `<li>${s}</li>`).join('')}</ol>
    <div class="warn"><b>이건 조심!</b><ul style="padding-left:18px;margin-top:4px">${ex.mistakes.map((m) => `<li>${m}</li>`).join('')}</ul></div>
    <p class="tip">🌬️ 호흡: ${ex.breath}</p><p class="tip">🙂 힘들면: ${ex.easier}</p>${ex.easierArt ? `<div class="easier-art"><img src="art/${ex.easierArt}/frame-2.svg" alt="쉬운 버전 자세"></div>` : ''}
    <p class="tip"><a href="${videoLink(id)}" target="_blank" rel="noopener">▶ 유튜브에서 자세 영상 찾아보기</a></p></div>`;
}
function openGuide(id) {
  showOverlay(`${guideHtml(id)}<button class="btn ghost" data-close>닫기</button>`);
  stopFigure = fig($('[data-fig]', overlay), id);
  $('[data-close]', overlay).addEventListener('click', closeOverlay);
}
function renderGuide() {
  const groups = [['💪 근력 (월·수·금)', ROUTINES.strength.items], ['🧘 자세 교정·스트레칭', ['chest', 'chintuck', 'catcow']], ['🚶 걷기', ['walk20', 'walk45']]];
  view.innerHTML = groups.map(([t, ids]) => `<div class="card"><h2>${t}</h2><ul class="list">${ids.map((id) => `<li><button data-ex="${id}">${EXERCISES[id].name}<br><span class="sub">${EXERCISES[id].muscles.primary.map((m) => MUSCLES[m]).join(' · ')}</span></button><span class="pill">${amount(id)}</span></li>`).join('')}</ul></div>`).join('') +
    '<p class="tip">그림을 누르면 멈추고, 아래 작은 그림으로 단계별로 볼 수 있어요. 처음엔 거울 앞에서 천천히 해보세요.</p>';
  bindExLinks(view);
}

// ---------- 운동 진행 ----------
async function startSession(items, mode) {
  try { wake = await navigator.wakeLock?.request('screen'); } catch { wake = null; }
  const plan = items.map((id) => ({ id, sets: mode === 'mini' ? 1 : EXERCISES[id].sets }));
  const results = {};
  let i = 0, set = 0;

  const header = () => `<div class="row"><p class="sub">${i + 1}/${plan.length} · ${EXERCISES[plan[i].id].name}</p>
    <button class="btn ghost" style="flex:0 0 auto;width:auto;margin:0;padding:0 14px" data-quit>그만</button></div>
    <div class="dots">${plan.map((_, n) => `<i class="${n <= i ? 'on' : ''}"></i>`).join('')}</div>`;

  function bindQuit() {
    $('[data-quit]', overlay)?.addEventListener('click', () => {
      if (confirm('지금 그만두면 오늘 기록이 저장되지 않아요. 그만할까요?')) closeOverlay();
    });
  }

  function showSet() {
    const { id, sets } = plan[i], ex = EXERCISES[id], goal = target(id);
    const setLabel = sets > 1 ? `세트 ${set + 1}/${sets}` : '';
    const cue = `<p class="warn"><b>자세 포인트:</b> ${ex.mistakes[0]}</p>`;
    if (ex.kind === 'reps') {
      let val = goal;
      showOverlay(`${header()}<div class="card"><div data-fig></div>
        <h2 class="big" style="margin-top:8px">${ex.name} <span class="sub">${setLabel}</span></h2>
        <p class="sub">목표 ${goal}${ex.unit} · 한 개씩 천천히</p>${muscleChips(id, true)}${cue}
        <div class="counter"><button data-m aria-label="하나 빼기">−</button><output>${val}</output><button data-p aria-label="하나 더하기">+</button></div>
        <p class="tip" style="text-align:center">실제로 한 개수로 맞춘 뒤 눌러주세요</p>
        <button class="btn okb" data-done>세트 완료</button>
        <button class="btn ghost" data-how>자세 자세히 보기</button></div>`);
      const out = $('output', overlay);
      $('[data-m]', overlay).addEventListener('click', () => { val = Math.max(0, val - 1); out.textContent = val; });
      $('[data-p]', overlay).addEventListener('click', () => { val += 1; out.textContent = val; });
      $('[data-done]', overlay).addEventListener('click', () => finishSet(val));
    } else {
      const secs = ex.unit === '분' ? goal * 60 : goal;
      let left = secs, running = false;
      const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
      showOverlay(`${header()}<div class="card"><div data-fig></div>
        <h2 class="big" style="margin-top:8px">${ex.name} <span class="sub">${setLabel}</span></h2>${muscleChips(id, true)}${cue}
        <div class="timer" data-t>${fmt(left)}</div>
        <button class="btn" data-go>시작</button>
        <button class="btn ghost" data-end>여기까지 할게요</button>
        <button class="btn ghost" data-how>자세 자세히 보기</button></div>`);
      const tEl = $('[data-t]', overlay), go = $('[data-go]', overlay);
      go.addEventListener('click', () => {
        if (running) return; running = true; go.textContent = '진행 중…'; go.disabled = true;
        const endAt = Date.now() + left * 1000;
        ticker = setInterval(() => {
          left = Math.max(0, Math.round((endAt - Date.now()) / 1000)); tEl.textContent = fmt(left);
          if (left === 0) { clearInterval(ticker); ticker = null; beep(); finishSet(goal); }
        }, 250);
      });
      $('[data-end]', overlay).addEventListener('click', () => {
        const doneSecs = secs - left;
        finishSet(ex.unit === '분' ? Math.floor(doneSecs / 60) : doneSecs);
      });
    }
    stopFigure = fig($('[data-fig]', overlay), id, false);
    bindQuit();
    $('[data-how]', overlay).addEventListener('click', () => {
      showOverlay(`${guideHtml(id)}<button class="btn" data-back>돌아가기</button>`);
      stopFigure = fig($('[data-fig]', overlay), id);
      $('[data-back]', overlay).addEventListener('click', showSet);
    });
  }

  function finishSet(v) {
    const { id, sets } = plan[i];
    (results[id] ||= []).push(v);
    set++;
    const lastSet = set >= sets, lastItem = i === plan.length - 1;
    if (lastSet) { set = 0; i++; }
    if (lastSet && lastItem) return finish();
    const restSecs = EXERCISES[id].rest;
    if (!restSecs) return showSet();
    let left = restSecs;
    const next = plan[i];
    showOverlay(`${header()}<div class="card" style="text-align:center"><h2>숨 고르기</h2>
      <div class="timer" data-t>${left}</div>
      <p class="sub">다음: ${EXERCISES[next.id].name}${next.sets > 1 ? ` · 세트 ${set + 1}/${next.sets}` : ''}</p>
      <button class="btn" data-skiprest>바로 다음</button></div>`);
    bindQuit();
    const tEl = $('[data-t]', overlay), endAt = Date.now() + left * 1000;
    ticker = setInterval(() => {
      left = Math.max(0, Math.round((endAt - Date.now()) / 1000)); tEl.textContent = left;
      if (left === 0) { clearInterval(ticker); ticker = null; beep(); showSet(); }
    }, 250);
    $('[data-skiprest]', overlay).addEventListener('click', showSet);
  }

  function finish() {
    let changes = [];
    if (mode === 'morning') {
      S.morning[todayKey()] = true;
    } else {
      if (mode === 'main') {
        const r = applyProgress(S.levels, S.okStreak, results);
        S.levels = r.levels; S.okStreak = r.okStreak; changes = r.changes;
      }
      S.log[todayKey()] = { status: 'done', mini: mode === 'mini', results, at: Date.now(), kind: dayKind(now()) };
    }
    save();
    const up = changes.map((c) => `<li><span>${EXERCISES[c.id].name}</span><span class="pill">${c.from} → ${c.to}${EXERCISES[c.id].unit}</span></li>`).join('');
    showOverlay(`<div class="card done" style="text-align:center"><p style="font-size:56px">🎉</p>
      <h2 class="big">${mode === 'morning' ? '아침 스트레칭 끝!' : '오늘 운동 완료!'}</h2>
      <p class="sub">${mode === 'morning' ? '어깨 펴고 출근해요.' : `🔥 ${streakDays(S.log, now())}일 연속이에요. 오늘은 푹 자요.`}</p>
      ${up ? `<h2 style="margin-top:14px">💪 실력이 늘었어요! 다음부터 목표 UP</h2><ul class="list">${up}</ul>` : ''}
      <button class="btn" data-close>확인</button></div>`);
    beep();
    $('[data-close]', overlay).addEventListener('click', closeOverlay);
  }

  showSet();
}

// ---------- 기록 ----------
function renderHistory() {
  const d = now(), logs = Object.values(S.log);
  const done = logs.filter((e) => e.status === 'done').length;
  const monthKey = todayKey().slice(0, 7);
  const monthDone = Object.entries(S.log).filter(([k, e]) => k.startsWith(monthKey) && e.status === 'done').length;
  // 5주 달력 (월요일 시작)
  const start = new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7) - 28);
  let cells = ['월', '화', '수', '목', '금', '토', '일'].map((x) => `<b>${x}</b>`).join('');
  for (let n = 0; n < 35; n++) {
    const x = new Date(start); x.setDate(start.getDate() + n);
    const k = dateKey(x), e = S.log[k], future = x > d && k !== todayKey();
    let c = '';
    if (dayKind(x) === 'rest') c = 'r';
    else if (e?.status === 'done') c = 'd';
    else if (e?.status === 'skipped') c = 's';
    else if (!future && k !== todayKey() && k >= (S.startedAt || todayKey())) c = 'm';
    if (k === todayKey()) c += ' t';
    cells += `<span class="${c}" ${future ? 'style="opacity:.35"' : ''}>${x.getDate()}</span>`;
  }
  view.innerHTML = `<div class="card"><div class="row" style="text-align:center">
      <div><div class="big">${streakDays(S.log, d)}</div><p class="sub">연속 일수</p></div>
      <div><div class="big">${monthDone}</div><p class="sub">이번 달</p></div>
      <div><div class="big">${done}</div><p class="sub">전체</p></div></div></div>
    <div class="card"><h2>최근 5주</h2><div class="cal" style="margin-top:8px">${cells}</div>
      <p class="tip">초록 완료 · 빨강 건너뜀 · 빨간 테두리 놓침(시작일 이후) · 흐림 휴식</p></div>
    <div class="card"><h2>지금 내 목표</h2>${itemList(ROUTINES.strength.items)}
      <p class="tip">모든 세트를 목표만큼 2번 연속 해내면 목표가 자동으로 올라가요.</p></div>`;
  bindExLinks(view);
}

// ---------- 설정 ----------
async function renderSettings() {
  const st = S.settings;
  const perm = native ? await native.notifyStatus() : 'Notification' in window ? Notification.permission : 'unsupported';
  if (tab !== 'settings') return;
  view.innerHTML = `<div class="card"><h2>⏰ 알림</h2>
      <label class="field">운동 알림 (월~토)<input type="time" data-k="remindAt" value="${st.remindAt}"></label>
      <label class="field">아침 스트레칭 알림<input type="time" data-k="morningAt" value="${st.morningAt}"></label>
      <p class="tip">${native && perm === 'inexact' && st.notify ? '⚠️ 알림은 켜졌지만 \'정확한 시간 알림\'이 꺼져 있어 몇 분 늦을 수 있어요. 아래 버튼을 다시 눌러 허용해주세요.' : perm === 'granted' && st.notify ? '✅ 알림 켜짐 — 운동할 때까지 30분마다 다시 알려줘요.' : perm === 'denied' ? '❌ 알림이 차단돼 있어요. 휴대폰 설정 → 앱 → Chrome → 알림에서 허용해주세요.' : perm === 'unsupported' ? '이 브라우저는 알림을 지원하지 않아요.' : '아래 버튼을 눌러 알림을 허용해주세요.'}</p>
      <button class="btn" data-notify>${st.notify && perm === 'granted' ? '알림 테스트 보내기' : '알림 켜기'}</button>
      ${native ? '<p class="tip">📱 설치 앱이라 앱을 꺼둬도 정해진 시간에 알림이 와요.</p>' : '<p class="warn"><b>참고:</b> 웹 버전은 앱을 완전히 닫아두면 알림이 늦거나 안 올 수 있어요. 설치 앱(APK)을 쓰면 꺼져 있어도 와요.</p>'}</div>
    <div class="card"><h2>💾 기록 백업</h2><p class="sub">기록은 이 휴대폰에만 저장돼요.</p>
      <div class="row"><button class="btn ghost" data-export>백업 파일 저장</button><button class="btn ghost" data-import>백업 불러오기</button></div>
      <input type="file" accept="application/json" hidden data-file></div>
    ${native ? '' : '<div class="card"><h2>앱 설치</h2><p class="sub">Chrome 메뉴(⋮) → <b>홈 화면에 추가</b>를 누르면 앱처럼 쓸 수 있어요.</p></div>'}
    <div class="card"><h2>그림 출처</h2><p class="sub">운동 그림: <a href="https://github.com/everkinetic/data" target="_blank" rel="noopener">Everkinetic</a>, <a href="https://github.com/bryllim/workout-guide" target="_blank" rel="noopener">Workout Guide</a>(Bryl Lim) · <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.ko" target="_blank" rel="noopener">CC BY-SA 4.0</a>. 원본 그대로 사용, 밝은 화면에서는 색만 반전해 표시.</p></div>
    <button class="btn ghost" data-reset>모든 기록 지우기</button>`;
  view.querySelectorAll('[data-k]').forEach((inp) => inp.addEventListener('change', () => { S.settings[inp.dataset.k] = inp.value; save(); toast('저장했어요'); }));
  $('[data-notify]', view).addEventListener('click', async () => {
    if (native) {
      const r = await native.enableNotifications();
      if (r === 'denied') { toast('알림이 허용되지 않았어요. 휴대폰 설정에서 허용해주세요'); return renderSettings(); }
      S.settings.notify = true; save();
      await native.reschedule(S); await native.testNotification();
      toast('3초 뒤 테스트 알림이 와요'); return renderSettings();
    }
    if (!('Notification' in window)) return toast('알림을 지원하지 않는 브라우저예요');
    const p = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
    if (p !== 'granted') { toast('알림이 허용되지 않았어요'); return renderSettings(); }
    const first = !S.settings.notify;
    S.settings.notify = true; save();
    notify(first ? '알림이 켜졌어요 💪' : '알림 테스트', `매일 ${S.settings.remindAt}에 운동하라고 알려드릴게요.`);
    renderSettings();
  });
  $('[data-export]', view).addEventListener('click', () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' }));
    a.download = `운동기록-${todayKey()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
  const file = $('[data-file]', view);
  $('[data-import]', view).addEventListener('click', () => file.click());
  file.addEventListener('change', async () => {
    try {
      const data = JSON.parse(await file.files[0].text());
      if (!data || typeof data.log !== 'object') throw new Error('형식');
      if (!confirm('지금 기록을 백업 파일 내용으로 바꿀까요?')) return;
      localStorage.setItem(KEY, JSON.stringify(data)); S = load(); toast('불러왔어요'); render();
    } catch { toast('올바른 백업 파일이 아니에요'); }
  });
  $('[data-reset]', view).addEventListener('click', () => {
    if (confirm('모든 운동 기록과 목표가 지워져요. 되돌릴 수 없어요. 지울까요?')) { S = fresh(); save(); render(); }
  });
}

// ---------- 알림 (앱이 열려 있거나 백그라운드에 살아있을 때) ----------
async function notify(title, body) {
  try {
    const reg = await navigator.serviceWorker?.ready;
    if (reg) return reg.showNotification(title, { body, icon: 'icon-192.png', badge: 'icon-192.png', tag: 'workout', renotify: true, vibrate: [300, 100, 300] });
    new Notification(title, { body });
  } catch { /* 무시 */ }
}
// 오늘 날짜의 알림 기록만 남긴다
function todayNag(k) { return Object.fromEntries(Object.entries(S.nag || {}).filter(([key]) => key.endsWith(k))); }
function checkReminders() {
  if (native) return; // 앱은 예약 알림 사용
  if (!S.settings.notify || !('Notification' in window) || Notification.permission !== 'granted') return;
  const d = now(), k = todayKey(), t = Date.now();
  if (isOverdue(S.log, d, S.settings.remindAt)) {
    const last = S.nag[k] || 0;
    if (t - last >= 30 * 60 * 1000) {
      S.nag = { ...todayNag(k), [k]: t }; save();
      const r = ROUTINES[dayKind(d)];
      notify(last ? '⏰ 아직 운동 안 했어요!' : '💪 운동할 시간이에요', `${r.title} ${r.minutes}분. 지금 시작하면 금방 끝나요.`);
    }
  }
  const [mh, mm] = S.settings.morningAt.split(':').map(Number);
  const mk = `m${k}`;
  if (!S.morning[k] && !S.nag[mk] && d.getHours() * 60 + d.getMinutes() >= mh * 60 + mm && d.getHours() < 12) {
    S.nag = { ...todayNag(k), [mk]: t }; save();
    notify('☀️ 아침 자세 스트레칭', '가슴 펴기 + 턱 당기기 3분이면 끝!');
  }
}
setInterval(checkReminders, 30 * 1000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { checkReminders(); if (overlay.hidden) render(); } });

async function init() {
  if (window.Capacitor?.isNativePlatform?.()) {
    try {
      native = await import('./native.js');
      await native.setupNative(() => { if (overlay.hidden) render(); native.reschedule(S); });
      native.reschedule(S);
    } catch { native = null; }
  } else if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  render();
  checkReminders();
}
init();
