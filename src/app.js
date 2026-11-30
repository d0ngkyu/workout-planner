import { EXERCISES, videoLink, unitLabel } from './exercises.js';
import { ROUTINES, RECOVERY, phaseMinutes, routineFor, phaseProgress, PHASE_NAMES, PROGRAMS, MORNING, DAY_NAMES, dayKind, dateKey, defaultLevels, applyProgress, streakDays, skipsThisWeek, isOverdue } from './plan.js';
import { mountArt } from './figure.js';
import { MUSCLES, bodyMapSvg, artHighlight, short } from './bodymap.js';
import { GUIDE } from './guide-content.js';
import { computeGrowth, mood, quests, dayXp, STAGES, BADGES, ITEMS, XP, toggleEquip, itemSource } from './grow.js';
import { characterSvg, SPECIES, SLOTS, ITEM_SLOT } from './character.js';
import { parseCsv, analyze, positionAt, playClock, placeName, dayList } from './timeline.js';
import { searchFoods, findFood, mealFromItems } from './foods.js';
import { createCloud, errText } from './cloud.js';
import { weeklyReport, reportComment, mondayOf } from './report.js';
import { fmtPace, fmtTime, records, routeSvg, runXp, paceOf, runKcal, defaultStride, calibrateStride } from './run.js';
import { createTracker, webSources, readDraft, draftToRun, kmVoice, probeGps, GPS_READY } from './runtrack.js';
import { targetKcal, macros, bmi, bmiLabel, burnKcal, dayTotals, mealKcal, latestWeight, MEALS, weeksToGoal, levelTargets, LEVELS } from './profile.js';
import { startOnboarding, goalCardHtml, curveSvg } from './onboarding.js';

const KEY = 'wp:v1';
// 안드로이드 앱이면 네이티브 알림 모듈을 불러온다 (웹에서는 불러오지 않음)
let native = null;
let cloud = null, cloudStatus = { state: 'off' };
const $ = (s, el = document) => el.querySelector(s);
const view = $('#view'), overlay = $('#overlay');

// ---------- 저장 ----------
function fresh() {
  return { program: { phase: 1, since: dateKey(new Date()), place: 'home' }, levels: defaultLevels(), okStreak: {}, log: {}, morning: {},
    settings: { remindAt: '22:00', morningAt: '07:10', notify: false }, nag: {}, startedAt: dateKey(new Date()) };
}
function load() {
  const f = fresh();
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && typeof s === 'object') {
      const st = { ...f, ...s, levels: { ...f.levels, ...s.levels }, settings: { ...f.settings, ...s.settings } };
      st.program ||= { phase: 1, since: st.startedAt || dateKey(new Date()), place: 'home' };
      return st;
    }
  } catch { /* 손상된 저장값은 새로 시작 */ }
  return f;
}
let S = load();
if (!localStorage.getItem(KEY)) save(); // 시작일 기록
S.program ||= { phase: 1, since: S.startedAt || dateKey(new Date()), place: 'home' };
let rescheduleTimer = 0;
function save(touch = true) {
  if (touch) S.updatedAt = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { toast('저장 공간 문제로 기록을 못 남겼어요'); }
  if (touch) cloud?.push();
  if (native) { clearTimeout(rescheduleTimer); rescheduleTimer = setTimeout(() => { native.reschedule(S); native.updateWidget(widgetSnapshot()); }, 300); }
}

// ---------- 공통 ----------
function toast(msg) {
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
  document.body.append(t); setTimeout(() => t.remove(), 2600);
}
function target(id) { return S.levels[id] ?? EXERCISES[id].start; }
function amount(id) {
  const ex = EXERCISES[id];
  return ex.sets > 1 && !ex.sides ? `${ex.sets}세트 × ${target(id)}${unitLabel(ex)}` : ex.sides ? `좌우 각 ${target(id)}${ex.unit}` : `${target(id)}${unitLabel(ex)}`;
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
const TITLES = { today: '오늘', guide: '운동 자세', grow: '키우기', history: '기록', settings: '설정' };
document.querySelectorAll('.tabs button').forEach((b) => b.addEventListener('click', () => { tab = b.dataset.tab; render(); }));

function render() {
  document.querySelectorAll('.tabs button').forEach((b) => b.toggleAttribute('aria-current', b.dataset.tab === tab));
  $('#title').textContent = TITLES[tab];
  const st = streakDays(S.log, now());
  $('#streak').textContent = st ? `🔥 ${st}일 연속` : '';
  ({ today: renderToday, guide: renderGuide, grow: renderGrow, history: renderHistory, settings: renderSettings })[tab]();
  const g = computeGrowth(S, EXERCISES, now());
  const gb = document.querySelector('[data-tab=grow]'); if (gb) gb.firstChild.textContent = g.stage.id === 'egg' ? '🥚' : '🌱';
  window.scrollTo(0, 0);
}

// ---------- 오늘 ----------
function itemList(items) {
  return `<ul class="list">${items.map((id) => `<li><button data-ex="${id}">${EXERCISES[id].name}</button><span class="pill">${amount(id)}</span></li>`).join('')}</ul>`;
}
function bindExLinks(root) {
  root.querySelectorAll('[data-ex]').forEach((b) => b.addEventListener('click', () => openGuide(b.dataset.ex)));
}

let viewDate = null; // 홈에서 보고 있는 날짜 (null = 오늘)
const curDay = () => viewDate || now();
const curKey = () => dateKey(curDay());
function shiftDay(n) {
  const d = new Date(curDay()); d.setDate(d.getDate() + n);
  viewDate = dateKey(d) === todayKey() ? null : d; render();
}
const fmtMD = (d) => `${d.getMonth() + 1}.${d.getDate()}`;
const curWeight = (key = curKey()) => latestWeight(S.weights, S.profile?.weight ?? null, key);

function renderToday() {
  const d = curDay(), key = curKey(), isToday = key === todayKey(), k = dayKind(d), r = routineFor(k, S.program), entry = S.log[key];
  const prev = new Date(d); prev.setDate(d.getDate() - 1);
  const next = new Date(d); next.setDate(d.getDate() + 1);
  const parts = [];

  parts.push(`<div class="daybar"><button data-day="-1">‹ ${fmtMD(prev)} ${DAY_NAMES[prev.getDay()]}</button>
    <b>${fmtMD(d)} ${isToday ? '<span class="today-pill">오늘</span>' : DAY_NAMES[d.getDay()]}</b>
    <button data-day="1" ${isToday ? 'disabled' : ''}>${fmtMD(next)} ${DAY_NAMES[next.getDay()]} ›</button></div>`);

  if (!S.profile) {
    parts.push(`<section class="panel p-white"><h2 class="p-title">맞춤 계획 받기</h2><p class="p-sub">몇 가지만 답하면 목표 칼로리·기간·탄단지를 계산해드려요.</p>
      <button class="pbtn dark" data-onboard>내 정보 입력하기</button></section>`);
  }

  // 단계 진행
  const pp = phaseProgress(S.log, S.program, d);
  if (isToday && pp.ready) parts.push(`<section class="panel p-gold"><h2 class="p-title">🎓 다음 단계로 갈 준비 완료!</h2>
    <p class="p-sub">${pp.weeks}주 동안 근력 운동 ${pp.sessions}번을 해냈어요. 같은 운동만 하면 효과가 줄어요. 새 운동으로 올라가 볼까요?</p>
    <button class="pbtn dark" data-nextphase>${PHASE_NAMES[pp.phase]}로 올라가기</button></section>`);
  // 1) 오늘 운동
  const overdue = isToday && isOverdue(S.log, d, S.settings.remindAt);
  let work;
  if (k === 'rest') work = `<div class="p-head"><h2 class="p-title">오늘 운동</h2></div><div class="p-hero">😴</div><p class="p-big">쉬는 날</p><p class="p-sub center">근육은 쉬는 동안 자라요. 푹 쉬어요.</p>
    ${S.recovery?.[key] ? '<p class="p-line">🛁 회복 스트레칭 완료 ✅</p>' : isToday ? `<button class="pbtn light" data-recovery>🛁 회복 스트레칭 ${phaseMinutes(RECOVERY, EXERCISES)}분 (선택 · +${XP.recovery} XP)</button>` : ''}`;
  else if (entry?.status === 'done') work = `<div class="p-head"><h2 class="p-title">오늘 운동</h2><span class="p-chip">완료 ✅</span></div><p class="p-big">${r.title}</p><p class="p-sub center">${entry.mini ? '5분 버전 · ' : ''}${entry.minutes ? `${entry.minutes}분 · ` : ''}잘했어요!</p>${itemList(r.items)}`;
  else if (entry?.status === 'skipped') work = `<div class="p-head"><h2 class="p-title">오늘 운동</h2><span class="p-chip">건너뜀</span></div><p class="p-big">${r.title}</p><p class="p-sub center">이유: ${entry.reason}</p>${isToday ? '<button class="pbtn light" data-undo>그래도 지금 할래요</button>' : ''}`;
  else work = `<div class="p-head"><h2 class="p-title">오늘 운동</h2><span class="p-chip">${k === 'strength' ? PHASE_NAMES[(S.program.phase || 1) - 1].split(' · ')[0] + ' · ' : ''}${DAY_NAMES[d.getDay()]}요일</span></div>
    ${overdue ? `<button class="p-alarm" data-routine>⏰ 아직 안 했어요! 지금 하면 ${r.minutes}분이면 끝나요 ›</button>` : ''}
    <p class="p-big">${r.title}</p>${itemList(r.items)}
    ${isToday ? '<button class="pbtn light" data-routine>운동 보기 ›</button><button class="plink" data-skip>오늘은 못 해요</button>' : `<button class="pbtn light" data-routine>운동 미리 보기 ›</button><p class="p-sub center">${key < todayKey() ? '기록 없음' : '예정'}</p>`}`;
  parts.push(`<section class="panel p-navy ${overdue ? 'shake' : ''}">${work}</section>`);

  // 2) 나의 활동
  const kg = curWeight();
  const dayRuns = (S.runs || []).filter((r) => dateKey(new Date(r.start)) === key);
  const runMin = dayRuns.reduce((a, r) => a + Math.round(r.sec / 60), 0), runKm = dayRuns.reduce((a, r) => a + r.dist, 0) / 1000;
  const mins = (entry?.status === 'done' && !entry.fromRun ? entry.minutes || 0 : 0) + (S.morningMin?.[key] || 0) + runMin;
  const burn = (entry?.status === 'done' && !entry.fromRun ? burnKcal(entry.mini ? 'mini' : entry.kind, kg, entry.minutes || 0) : 0) + burnKcal('morning', kg, S.morningMin?.[key] || 0) + dayRuns.reduce((a, r) => a + (r.kcal || 0), 0);
  parts.push(`<section class="panel p-green"><div class="p-head"><h2 class="p-title">나의 활동</h2></div>
    <p class="p-q">오늘 내 운동 시간은?</p><p class="p-num">${mins}<small>분</small></p>
    <p class="p-line">🔥 소모량 <b>${kg ? `${burn}kcal` : '체중 입력 필요'}</b></p>
    <div class="p-row"><span>🏃 GPS 러닝·걷기${runKm ? ` · ${runKm.toFixed(2)}km` : ''}</span>${isToday ? `<button class="pbtn mini light" data-newrun>${['cardio', 'outdoor'].includes(k) ? '걷기 기록' : '기록하기'}</button>` : '<b>-</b>'}</div>
    <div class="p-row"><span>☀️ 아침 자세 스트레칭</span>${S.morning[key] ? '<b>완료 ✅</b>' : isToday ? '<button class="pbtn mini light" data-morning>3분 시작</button>' : '<b>-</b>'}</div></section>`);

  // 3) 나의 하루 (식단)
  const meals = S.meals?.[key] || {}, tot = dayTotals(meals);
  const tk = S.profile ? targetKcal(S.profile) : null, mac = tk ? macros(tk, S.profile.diet) : null;
  const bar = (k2, label) => `<div class="mbar"><small>${label}</small><i><b style="width:${mac ? Math.min(100, (tot[k2] / mac[k2]) * 100) : 0}%"></b></i><span>${tot[k2]}${mac ? ` / ${mac[k2]}` : ''}g</span></div>`;
  parts.push(`<section class="panel p-blue"><div class="p-head"><h2 class="p-title">나의 하루</h2></div>
    <p class="p-num">${tot.kcal}<small> / ${tk ?? '-'} kcal</small></p>
    <p class="p-line">🔥 ${burn}kcal 소모 · ${tk ? (tk + burn - tot.kcal >= 0 ? `<b class="good">${tk + burn - tot.kcal}kcal</b> 더 먹을 수 있어요` : `<b class="over">${tot.kcal - tk - burn}kcal</b> 넘었어요`) : '목표를 설정하면 계산돼요'}</p>
    <div class="mbars">${bar('carb', '탄수')}${bar('protein', '단백질')}${bar('fat', '지방')}</div>
    <div class="meals">${MEALS.map((m) => { const v = meals[m.id]; return `<button class="meal" data-meal="${m.id}"><span class="me">${m.emoji}</span><span class="plus">${v ? '✎' : '+'}</span>
      <b>${m.label}</b><small>${v?.fasted ? `✔ ${m.skip}` : v ? `${mealKcal(v)}kcal${v.items?.length ? ` · ${v.items.map((x) => x.name).slice(0, 2).join(', ')}${v.items.length > 2 ? ' 외' : ''}` : ''}` : `○ ${m.skip}?`}</small></button>`; }).join('')}</div></section>`);

  // 4) 나의 변화 (체중)
  const w = curWeight(), prevW = latestWeight(S.weights, S.profile?.weight ?? null, dateKey(prev));
  const b = w && S.profile?.height ? bmi(w, S.profile.height) : null;
  parts.push(`<section class="panel p-orange"><div class="p-head"><h2 class="p-title">나의 변화</h2></div>
    ${w ? `<p class="p-q">이전보다 ${prevW && w !== prevW ? `${w < prevW ? '-' : '+'}${Math.abs(Math.round((w - prevW) * 10) / 10)}` : '-0'}kg</p><p class="p-num">${w}<small> kg</small></p>` : '<p class="p-num">-<small> kg</small></p>'}
    ${b ? `<p class="p-line">😊 나의 BMI ${b} · ${bmiLabel(b)}</p>` : ''}
    ${S.profile?.goalWeight && w ? `<p class="p-line">🎯 목표 ${S.profile.goalWeight}kg까지 ${Math.max(0, Math.round((w - S.profile.goalWeight) * 10) / 10)}kg</p>` : ''}
    <button class="pbtn light" data-weight>${S.weights?.[key] ? '수정하기' : '체중 기록하기'}</button></section>`);

  // 5) 물
  const cups = S.water?.[key] || 0;
  parts.push(`<section class="panel p-sky"><div class="p-head"><h2 class="p-title">물</h2><span class="p-chip">💧 2L 마시기 도전!</span></div>
    <div class="water"><button data-water="-1" aria-label="한 컵 빼기">−</button><p class="p-num">${(cups * 0.25).toFixed(2).replace(/0$/, '')}<small>L</small></p><button data-water="1" aria-label="한 컵 더하기">+</button></div>
    <p class="p-sub center">컵 크기 250ml · ${cups}잔</p></section>`);

  if (isToday && (d.getDay() === 0 || (d.getDay() === 1 && d.getHours() < 12))) parts.push(`<section class="panel p-white"><h2 class="p-title">📊 ${d.getDay() === 0 ? '이번 주' : '지난주'} 리포트가 나왔어요</h2>
    <p class="p-sub">한 주 동안 얼마나 했는지 확인해 보세요.</p><button class="pbtn dark" data-report>리포트 보기</button></section>`);
  // 이번 주
  const monday = new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7));
  const week = [1, 2, 3, 4, 5, 6, 0].map((wd, idx) => {
    const x = new Date(monday); x.setDate(monday.getDate() + idx);
    const e = S.log[dateKey(x)], kk = dayKind(x);
    const icon = kk === 'rest' ? '😴' : e?.status === 'done' ? '✅' : e?.status === 'skipped' ? '❌' : { strength: '💪', cardio: '🚶', outdoor: '🌳' }[kk];
    return `<span class="${dateKey(x) === key ? 't' : ''}">${DAY_NAMES[wd]}<br>${icon}</span>`;
  }).join('');
  parts.push(`<section class="panel p-white"><h2 class="p-title">이번 주</h2><div class="cal" style="margin-top:10px">${week}</div>
    <p class="tip">💪 근력 · 🚶 걷기+스트레칭 · 🌳 야외 걷기 · 😴 휴식</p></section>`);

  view.innerHTML = parts.join('');
  bindExLinks(view);
  view.querySelectorAll('[data-day]').forEach((x) => x.addEventListener('click', () => shiftDay(+x.dataset.day)));
  view.querySelectorAll('[data-start]').forEach((x) => x.addEventListener('click', () => startSession(r.items, 'main')));
  $('[data-morning]', view)?.addEventListener('click', () => startSession(MORNING, 'morning'));
  $('[data-skip]', view)?.addEventListener('click', askSkip);
  $('[data-undo]', view)?.addEventListener('click', () => { delete S.log[todayKey()]; save(); startSession(r.items, 'main'); });
  $('[data-onboard]', view)?.addEventListener('click', openOnboarding);
  view.querySelectorAll('[data-routine]').forEach((x) => x.addEventListener('click', () => openRoutine(d)));
  $('[data-recovery]', view)?.addEventListener('click', () => startSession(RECOVERY, 'recovery'));
  $('[data-newrun]', view)?.addEventListener('click', () => openRunStart(['cardio', 'outdoor'].includes(k) ? 'walk' : 'run'));
  $('[data-report]', view)?.addEventListener('click', () => { reportWeek = d.getDay() === 1 ? 1 : 0; tab = 'history'; render(); });
  $('[data-nextphase]', view)?.addEventListener('click', () => setPhase((S.program.phase || 1) + 1));
  $('[data-weight]', view).addEventListener('click', () => editWeight(key));
  view.querySelectorAll('[data-meal]').forEach((x) => x.addEventListener('click', () => editMeal(key, x.dataset.meal)));
  view.querySelectorAll('[data-water]').forEach((x) => x.addEventListener('click', () => {
    S.water ||= {}; S.water[key] = Math.max(0, (S.water[key] || 0) + +x.dataset.water); save(); render();
  }));
}

// 오늘 운동 상세: 큰 제목 + 몸 그림 + 운동 카드 목록 + 아래 고정 시작 버튼
const PART_TAG = (muscles) => {
  const legs = ['quads', 'glutes', 'hamstrings', 'calves'].some((m) => muscles.includes(m));
  const upper = ['chest', 'triceps', 'shoulders', 'upperback', 'lowerback', 'abs'].some((m) => muscles.includes(m));
  return legs && upper ? '전신' : legs ? '하체' : upper ? '상체' : '스트레칭';
};
function openRoutine(d = now()) {
  const k = dayKind(d), r = routineFor(k, S.program), isToday = dateKey(d) === todayKey(), entry = S.log[dateKey(d)];
  if (k === 'rest') return toast('오늘은 쉬는 날이에요');
  const primary = [...new Set(r.items.flatMap((id) => EXERCISES[id].muscles.primary))];
  const secondary = [...new Set(r.items.flatMap((id) => EXERCISES[id].muscles.secondary))].filter((m) => !primary.includes(m));
  const kg = curWeight(), kcal = burnKcal(k, kg, r.minutes);
  const lv = LEVELS.find((l) => l.id === S.profile?.level);
  const card = (id) => { const ex = EXERCISES[id]; return `<button class="rcard ${ex.phase ? 'small' : ''}" data-ex="${id}">
      <span class="rthumb">${ex.art ? artHighlight(ex.art, GUIDE[id]?.hlFrame, GUIDE[id]?.hl, ex.muscles) : '<span class="noart">🧍</span>'}<i>?</i></span>
      <span class="rinfo"><b>${ex.name}</b><span>${ex.sets > 1 ? `${ex.sets} 세트 × ${target(id)}${ex.unit}` : `${target(id)}${ex.unit}`}</span>
      <small>${ex.muscles.primary.map(short).join(' · ')}</small></span></button>`; };
  const cards = r.items.map(card).join('');
  const wm = phaseMinutes(r.warmup, EXERCISES), cm = phaseMinutes(r.cooldown, EXERCISES);
  showOverlay(`<div class="routine">
    <div class="r-top"><button class="ob-back" data-close aria-label="뒤로">←</button></div>
    <div class="r-hero"><div><p class="r-day">${DAY_NAMES[d.getDay()]}요일</p><h1 class="r-title">${r.title}</h1><span class="r-tag">${PART_TAG([...primary, ...secondary])}</span></div>
      <div class="r-body">${bodyMapSvg({ primary, secondary })}</div></div>
    <div class="r-info"><div><small>예상 시간</small><b>${r.minutes + wm + cm}분</b></div><div><small>소모 칼로리</small><b>${kg ? `약 ${kcal}kcal` : '-'}</b></div><div><small>레벨</small><b>${lv ? lv.label : '초급'}</b></div></div>
    <h2 class="r-count">🔥 준비 운동 <small>약 ${wm}분 · +${XP.warm} XP</small></h2>
    <p class="r-why">몸을 데우고 관절을 깨워 부상을 줄이고, 본 운동이 더 잘 돼요.</p>
    <div class="r-list">${r.warmup.map(card).join('')}</div>
    <h2 class="r-count">💪 본 운동 ${r.items.length}개 <small>+${XP.workout} XP</small></h2>
    <div class="r-list">${cards}</div>
    <h2 class="r-count">🧘 마무리 스트레칭 <small>약 ${cm}분 · +${XP.cool} XP</small></h2>
    <p class="r-why">쓴 근육을 늘려 굳지 않게 하고, 심박을 천천히 내려요.</p>
    <div class="r-list">${r.cooldown.map(card).join('')}</div>
    <p class="tip center">카드를 누르면 자세 설명을 볼 수 있어요</p>
    <div class="r-bottom">${isToday && !entry ? '<button class="ob-next blue" data-go-start>시작</button>' : `<button class="ob-next" data-close>${entry?.status === 'done' ? '오늘 완료 ✅' : '닫기'}</button>`}</div></div>`);
  overlay.querySelectorAll('[data-close]').forEach((x) => x.addEventListener('click', closeOverlay));
  overlay.querySelectorAll('[data-ex]').forEach((x) => x.addEventListener('click', () => openGuide(x.dataset.ex, () => openRoutine(d))));
  $('[data-go-start]', overlay)?.addEventListener('click', () => startSession(r.items, 'main'));
}

function setPhase(n, place = S.program.place) {
  const prev = routineFor('strength', S.program).items;
  S.program = { phase: n, since: todayKey(), place };
  // 새로 들어온 운동은 실력 수준에 맞춘 시작 목표, 계속하는 운동은 지금 목표 유지
  const lv = S.profile?.level ? levelTargets(EXERCISES, S.profile.level) : {};
  for (const id of routineFor('strength', S.program).items) if (!prev.includes(id) && S.levels[id] == null) S.levels[id] = lv[id] ?? EXERCISES[id].start;
  save(); render(); toast(`${PHASE_NAMES[n - 1]}${place === 'gym' ? ' · 헬스장' : ''} 시작! 💪`);
}

// 아래에서 올라오는 입력 창
function sheet(html, onReady) {
  showOverlay(`<div class="sheet-wrap"><div class="sheet"><i class="grab"></i>${html}</div></div>`);
  overlay.classList.add('dim');
  $('.sheet-wrap', overlay).addEventListener('click', (e) => { if (e.target.classList.contains('sheet-wrap')) closeOverlay(); });
  onReady?.($('.sheet', overlay));
}
function editWeight(key) {
  const cur = S.weights?.[key] ?? curWeight(key) ?? '';
  sheet(`<h2 class="sheet-title">${key === todayKey() ? '오늘' : key} 체중</h2>
    <label class="ob-num"><input type="number" inputmode="decimal" step="0.1" min="30" max="250" value="${cur}" data-w><span>kg</span></label>
    <button class="ob-next" data-ok>저장</button>${S.weights?.[key] ? '<button class="plink dark" data-del>이 날 기록 지우기</button>' : ''}`, (el) => {
    const inp = $('[data-w]', el); inp.focus(); inp.select();
    $('[data-ok]', el).addEventListener('click', () => {
      const v = Math.round(parseFloat(inp.value) * 10) / 10;
      if (!(v >= 30 && v <= 250)) return toast('30~250kg 사이로 입력해주세요');
      S.weights ||= {}; S.weights[key] = v; save(); closeOverlay(); toast('체중을 기록했어요');
    });
    $('[data-del]', el)?.addEventListener('click', () => { delete S.weights[key]; save(); closeOverlay(); });
  });
}
function editMeal(key, id) {
  const m = MEALS.find((x) => x.id === id), v = S.meals?.[key]?.[id] || {};
  let items = (v.items || []).map((x) => ({ ...x }));
  // 예전 방식(숫자만 입력)으로 기록한 값은 '직접 입력'으로 이어받는다
  const extra = v.items ? { ...(v.extra || {}) } : { kcal: v.kcal, carb: v.carb, protein: v.protein, fat: v.fat };
  const f = (k, label, unit) => `<label class="mf"><span>${label}</span><input type="number" inputmode="numeric" min="0" data-f="${k}" value="${extra[k] ?? ''}" placeholder="0"><small>${unit}</small></label>`;
  sheet(`<h2 class="sheet-title">${m.emoji} ${m.label}</h2>
    <button class="fast ${v.fasted ? 'on' : ''}" data-fast>✔ ${m.skip}</button>
    <label class="food-search"><span>🔍</span><input type="search" placeholder="음식 검색 (예: 닭가슴살, 김밥)" data-q autocomplete="off"></label>
    <div class="food-results" data-results></div>
    <div class="food-picked" data-picked></div>
    <details class="manual" ${!v.items && (v.kcal || v.carb) ? 'open' : ''}><summary>✏️ 직접 입력 (목록에 없는 음식)</summary>
      ${f('kcal', '칼로리', 'kcal')}${f('carb', '탄수화물', 'g')}${f('protein', '단백질', 'g')}${f('fat', '지방', 'g')}</details>
    <p class="tip">음식 칼로리는 1회 분량 기준 대략적인 값이에요.</p>
    <button class="ob-next" data-ok>저장</button>${S.meals?.[key]?.[id] ? '<button class="plink dark" data-del>기록 지우기</button>' : ''}`, (el) => {
    const res = $('[data-results]', el), picked = $('[data-picked]', el), q = $('[data-q]', el);
    const row = (fd, extraHtml = '') => `<div class="food-row"><div><b>${fd.name}</b><small>${fd.serving} · ${fd.kcal}kcal · 탄${fd.carb} 단${fd.protein} 지${fd.fat}</small></div>${extraHtml}</div>`;
    function drawResults() {
      const list = q.value.trim() ? searchFoods(q.value) : (S.recentFoods || []).map(findFood).filter(Boolean).slice(0, 8);
      res.innerHTML = (q.value.trim() ? '' : list.length ? '<p class="food-h">최근 먹은 음식</p>' : '') +
        (list.length ? list.map((fd) => row(fd, `<button class="food-add" data-add="${fd.name}" aria-label="${fd.name} 추가">+</button>`)).join('') : q.value.trim() ? '<p class="tip">목록에 없어요. 아래 직접 입력을 써주세요.</p>' : '');
      res.querySelectorAll('[data-add]').forEach((b) => b.addEventListener('click', () => {
        const it = items.find((x) => x.name === b.dataset.add);
        if (it) it.q += 1; else items.push({ name: b.dataset.add, q: 1 });
        navigator.vibrate?.(15); drawPicked();
      }));
    }
    function drawPicked() {
      const tot = mealFromItems(items, {});
      picked.innerHTML = items.length ? `<p class="food-h">담은 음식 · ${tot.kcal}kcal</p>` + items.map((it, n) => { const fd = findFood(it.name); return row(fd, `<div class="qty"><button data-dec="${n}">−</button><b>${it.q}</b><button data-inc="${n}">+</button></div>`); }).join('') : '';
      picked.querySelectorAll('[data-dec]').forEach((b) => b.addEventListener('click', () => { const it = items[+b.dataset.dec]; it.q = Math.round((it.q - 0.5) * 2) / 2; if (it.q <= 0) items.splice(+b.dataset.dec, 1); drawPicked(); }));
      picked.querySelectorAll('[data-inc]').forEach((b) => b.addEventListener('click', () => { items[+b.dataset.inc].q += 0.5; drawPicked(); }));
    }
    q.addEventListener('input', drawResults); drawResults(); drawPicked();
    const put = (val) => { S.meals ||= {}; S.meals[key] ||= {}; if (val) S.meals[key][id] = val; else delete S.meals[key][id]; save(); closeOverlay(); };
    $('[data-fast]', el).addEventListener('click', () => put({ fasted: true }));
    $('[data-ok]', el).addEventListener('click', () => {
      const ex = {}; el.querySelectorAll('[data-f]').forEach((i) => { const n = Math.max(0, Math.round(+i.value || 0)); if (n) ex[i.dataset.f] = n; });
      if (!items.length && !Object.keys(ex).length) return put(null);
      S.recentFoods = [...new Set([...items.map((x) => x.name), ...(S.recentFoods || [])])].slice(0, 20);
      put({ items, extra: ex, ...mealFromItems(items, ex) });
    });
    $('[data-del]', el)?.addEventListener('click', () => put(null));
  });
}

function openOnboarding() {
  startOnboarding(overlay, S.profile ? { ...S.profile, remindAt: S.settings.remindAt } : { remindAt: S.settings.remindAt }, {
    onDone: (p) => {
      const { remindAt, ...profile } = p;
      // 아직 운동 기록이 없으면 실력 수준에 맞춰 시작 목표를 정한다 (기존 진행도는 덮어쓰지 않음)
      const levelChanged = profile.level && profile.level !== S.profile?.level;
      if (levelChanged && !Object.values(S.log).some((e) => e.status === 'done')) { S.levels = { ...S.levels, ...levelTargets(EXERCISES, profile.level) }; S.okStreak = {}; }
      S.profile = profile; S.settings.remindAt = remindAt;
      S.weights ||= {}; if (!S.weights[todayKey()]) S.weights[todayKey()] = profile.weight;
      save(); closeOverlay(); toast('맞춤 계획이 완성됐어요 💪');
    },
    onSkip: () => { S.onboardSkipped = true; save(); closeOverlay(); },
  });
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
  cleanupOverlay(); overlay.classList.remove('dim');
  overlay.innerHTML = `<div>${html}</div>`; overlay.hidden = false; overlay.scrollTop = 0;
  document.body.style.overflow = 'hidden';
}
function closeOverlay() {
  cleanupOverlay(); overlay.classList.remove('dim'); overlay.hidden = true; overlay.innerHTML = ''; document.body.style.overflow = '';
  wake?.release?.(); wake = null; render();
}

// ---------- 자세 안내 ----------
function fig(el, id, strip = true) { return el ? mountArt(el, EXERCISES[id].art, { strip }) : () => {}; }
function muscleChips(id, onlyMain = false) {
  const { primary, secondary } = EXERCISES[id].muscles;
  const p = primary.map((m) => `<span class="chip hot">${short(m)}</span>`).join('');
  const s = onlyMain ? '' : secondary.map((m) => `<span class="chip warm">${short(m)}</span>`).join('');
  return `<div class="chips">${p}${s}</div>`;
}
function guideHtml(id) {
  const ex = EXERCISES[id], g = GUIDE[id] || {}, mu = ex.muscles;
  const nm = ex.name.replace(/\s*\(.*\)/, '');
  const verb = ex.stretch ? '늘어나는' : '쓰는';
  const vari = (g.variations || []).map((v) => `<div class="g-var"><span class="g-var-tag ${v.dir}">${v.dir === 'easier' ? '쉽게' : '어렵게'}</span>
    ${v.art ? `<span class="vimg"><img src="art/${v.art}/frame-2.svg" alt=""></span>` : ''}<b>${v.name}</b><p>${v.desc}</p></div>`).join('');
  return `<article class="guide">
    <span class="g-chip">${ex.part}</span>
    <h1 class="g-title">${ex.name}</h1>
    ${g.alias ? `<p class="g-alias">다른 이름: ${g.alias}</p>` : ''}
    <h2 class="g-h">${nm}이란?</h2>
    <blockquote class="g-quote">${g.about || ''}</blockquote>
    ${ex.art ? '<div data-fig></div>' : ''}
    <div class="g-goal">🎯 내 목표 <b>${amount(id)}</b></div>

    <h2 class="g-h">${nm}은 어떻게 하나요?</h2>
    <h3 class="g-h3">준비 자세</h3><ol class="g-ol">${(g.setup || []).map((x) => `<li>${x}</li>`).join('')}</ol>
    <h3 class="g-h3">동작 수행</h3><ol class="g-ol">${ex.steps.map((x) => `<li>${x}</li>`).join('')}</ol>
    <div class="g-points"><h3>💡 기억해 둘 포인트</h3><ul>${(g.points || []).map((x) => `<li>${x}</li>`).join('')}</ul><p>🌬️ 호흡: ${ex.breath}</p></div>

    <h2 class="g-h">흔한 실수</h2>
    <ul class="g-mistakes">${(g.mistakes || []).map((m) => `<li><i>!</i><div><b>${m.t}</b><p>${m.d}</p></div></li>`).join('')}</ul>

    <h2 class="g-h">${ex.stretch ? '늘어나는 근육' : '사용 근육'}</h2>
    <div class="g-muscles">
      ${ex.art ? artHighlight(ex.art, g.hlFrame, g.hl, mu, { cls: 'big' }) + '<p class="g-cap">빨간 부분이 이 운동에서 ' + verb + ' 근육이에요</p>' : ''}
      <div class="g-legend"><span><i class="lp"></i>주요 근육</span><span><i class="ls"></i>보조 근육</span></div>
      ${bodyMapSvg(mu)}
      <div class="g-lists"><div><h4><i class="lp"></i>주요 근육</h4>${mu.primary.map((m) => `<p>${MUSCLES[m]}</p>`).join('')}</div>
        <div><h4><i class="ls"></i>보조 근육</h4>${mu.secondary.map((m) => `<p>${MUSCLES[m]}</p>`).join('') || '<p>-</p>'}</div></div>
      <p class="g-note">ⓘ 몸 표면을 단순화한 그림이에요. 깊은 근육은 표시되지 않을 수 있어요.</p>
    </div>

    ${vari ? `<h2 class="g-h">변형 동작</h2><div class="g-vars">${vari}</div>` : ''}

    ${(g.faq || []).length ? `<h2 class="g-h">자주 묻는 질문</h2>${g.faq.map((f) => `<details class="g-faq"><summary>${f.q}</summary><p>${f.a}</p></details>`).join('')}` : ''}
    <p class="tip"><a href="${videoLink(id)}" target="_blank" rel="noopener">▶ 유튜브에서 자세 영상 찾아보기</a></p>
    <p class="g-note">그림: Everkinetic·Workout Guide (CC BY-SA 4.0) · 근육 지도 좌표: react-body-highlighter (MIT)</p>
  </article>`;
}
function openGuide(id, back = null) {
  showOverlay(`${guideHtml(id)}<button class="btn ghost" data-close>${back ? '← 운동 목록으로' : '닫기'}</button>`);
  stopFigure = fig($('[data-fig]', overlay), id);
  $('[data-close]', overlay).addEventListener('click', () => (back ? back() : closeOverlay()));
}
function renderGuide() {
  const curItems = routineFor('strength', S.program).items, ph = S.program.phase || 1;
  const others = [...new Set([...PROGRAMS.home.flat(), ...PROGRAMS.gym.flat()])].filter((id) => !curItems.includes(id));
  const groups = [[`💪 지금 근력 운동 (${PHASE_NAMES[ph - 1].split(' · ')[0]}${S.program.place === 'gym' ? ' · 헬스장' : ''})`, curItems], ['🔥 준비 운동 (운동 전)', ['armcircle', 'catcow', 'legswing', 'highknee']],
    ['🧘 마무리 스트레칭 (운동 후)', ['quadstretch', 'hamstring', 'hipflexor', 'shoulder', 'calfstretch', 'child']], ['🧍 자세 교정', ['chest', 'chintuck']], ['🚶 걷기', ['walk20', 'walk45']], ['📈 다른 단계·헬스장 운동 (미리 보기)', others]];
  const recov = `<div class="card recov"><h2>🛁 회복 방법</h2><p class="sub">근육은 운동할 때가 아니라 쉬는 동안 자라요.</p>
    <details><summary>😴 잠: 하루 7시간 이상</summary><p>잠잘 때 성장호르몬이 나와 근육이 회복돼요. 운동은 잠들기 1시간 전까지 끝내는 게 좋아요.</p></details>
    <details><summary>🍗 단백질: 끼니마다 손바닥 하나</summary><p>근육 회복에는 단백질이 필요해요. 닭가슴살·계란·두부·생선·우유 등을 끼니마다 조금씩 나눠 드세요. 운동 후 1~2시간 안에 한 번 챙기면 좋아요.</p></details>
    <details><summary>💧 물: 하루 2L</summary><p>땀으로 빠진 물을 채워 주세요. 홈 화면의 물 카드로 기록할 수 있어요.</p></details>
    <details><summary>😣 근육통이 있을 때</summary><p>운동 1~2일 뒤 뻐근한 건 정상(지연성 근육통)이에요. 가벼운 걷기와 회복 스트레칭을 하면 더 빨리 풀려요. 찌르듯 아프거나, 붓거나, 관절이 아프면 그 부위 운동은 쉬고 계속되면 병원에 가세요.</p></details>
    <details><summary>🗓️ 쉬는 날 (일요일)</summary><p>완전히 누워만 있기보다 10분 회복 스트레칭이나 가벼운 산책이 회복을 도와요. 홈 화면의 '회복 스트레칭'을 눌러 보세요.</p></details>
    <button class="btn" data-recovery-start>🛁 회복 스트레칭 시작 (${phaseMinutes(RECOVERY, EXERCISES)}분)</button></div>`;
  view.innerHTML = recov + groups.map(([t, ids]) => `<div class="card"><h2>${t}</h2><ul class="list">${ids.map((id) => `<li><button data-ex="${id}">${EXERCISES[id].name}<br><span class="sub">${EXERCISES[id].muscles.primary.map(short).join(' · ')}</span></button><span class="pill">${amount(id)}</span></li>`).join('')}</ul></div>`).join('') +
    '<p class="tip">그림을 누르면 멈추고, 아래 작은 그림으로 단계별로 볼 수 있어요. 처음엔 거울 앞에서 천천히 해보세요.</p>';
  bindExLinks(view);
  $('[data-recovery-start]', view)?.addEventListener('click', () => startSession(RECOVERY, 'recovery'));
}

// ---------- 운동 진행 ----------
async function startSession(items, mode) {
  try { wake = await navigator.wakeLock?.request('screen'); } catch { wake = null; }
  const r0 = routineFor(dayKind(now()), S.program);
  const withPhases = mode === 'main' && S.settings.warmcool !== false;
  const plan = [
    ...(withPhases ? r0.warmup.map((id) => ({ id, phase: 'warmup' })) : []),
    ...items.map((id) => ({ id, phase: mode === 'recovery' ? 'cooldown' : 'main' })),
    ...(withPhases ? r0.cooldown.map((id) => ({ id, phase: 'cooldown' })) : []),
  ].map((p) => ({ ...p, sets: mode === 'mini' ? 1 : EXERCISES[p.id].sets }));
  const done = { warmup: 0, cooldown: 0 }, total = { warmup: plan.filter((p) => p.phase === 'warmup').length, cooldown: plan.filter((p) => p.phase === 'cooldown').length };
  const before = computeGrowth(S, EXERCISES, now());
  const PHASE = { warmup: '🔥 준비 운동', main: '💪 본 운동', cooldown: '🧘 마무리 스트레칭' };
  const results = {}, startedAt = Date.now();
  let i = 0, set = 0;

  const skipPhase = () => { const ph = plan[i].phase; while (i < plan.length && plan[i].phase === ph) i++; set = 0; if (i >= plan.length) finish(); else showSet(); };
  const header = () => `<div class="phase-bar"><span class="phase ${plan[i].phase}">${PHASE[plan[i].phase]}</span>${plan[i].phase !== 'main' && mode === 'main' ? `<button class="plink dark" data-skipphase>${plan[i].phase === 'warmup' ? '준비 운동 건너뛰기' : '마무리 건너뛰기'}</button>` : ''}</div>
    <div class="row"><p class="sub">${i + 1}/${plan.length} · ${EXERCISES[plan[i].id].name}</p>
    <button class="btn ghost" style="flex:0 0 auto;width:auto;margin:0;padding:0 14px" data-quit>그만</button></div>
    <div class="dots">${plan.map((_, n) => `<i class="${n <= i ? 'on' : ''}"></i>`).join('')}</div>`;

  function bindQuit() {
    $('[data-skipphase]', overlay)?.addEventListener('click', skipPhase);
    $('[data-quit]', overlay)?.addEventListener('click', () => {
      if (confirm('지금 그만두면 오늘 기록이 저장되지 않아요. 그만할까요?')) closeOverlay();
    });
  }

  function showSet() {
    const { id, sets } = plan[i], ex = EXERCISES[id], goal = target(id);
    const setLabel = ex.sides ? (set === 0 ? '왼쪽' : '오른쪽') : sets > 1 ? `세트 ${set + 1}/${sets}` : '';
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
    const { id, sets, phase } = plan[i];
    if (phase === 'main') (results[id] ||= []).push(v);
    set++;
    const lastSet = set >= sets, lastItem = i === plan.length - 1;
    if (lastSet) { if (done[phase] != null) done[phase]++; set = 0; i++; }
    if (lastSet && lastItem) return finish();
    const restSecs = EXERCISES[id].rest;
    if (!restSecs) return showSet();
    let left = restSecs;
    const next = plan[i];
    showOverlay(`${header()}<div class="card" style="text-align:center"><h2>숨 고르기</h2>
      <div class="timer" data-t>${left}</div>
      <p class="sub">다음: ${EXERCISES[next.id].name}${EXERCISES[next.id].sides ? (set === 0 ? ' · 왼쪽' : ' · 오른쪽') : next.sets > 1 ? ` · 세트 ${set + 1}/${next.sets}` : ''}</p>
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
    const minutes = Math.max(1, Math.round((Date.now() - startedAt) / 60000));
    const warm = total.warmup > 0 && done.warmup >= total.warmup, cool = total.cooldown > 0 && done.cooldown >= total.cooldown;
    if (mode === 'morning') {
      S.morning[todayKey()] = true; S.morningMin ||= {}; S.morningMin[todayKey()] = minutes;
    } else if (mode === 'recovery') {
      S.recovery ||= {}; S.recovery[todayKey()] = minutes;
    } else {
      if (mode === 'main') {
        const r = applyProgress(S.levels, S.okStreak, results);
        S.levels = r.levels; S.okStreak = r.okStreak; changes = r.changes;
      }
      S.log[todayKey()] = { status: 'done', mini: mode === 'mini', results, minutes, warm, cool, at: Date.now(), kind: dayKind(now()) };
    }
    save();
    const up = changes.map((c) => `<li><span>${EXERCISES[c.id].name}</span><span class="pill">${c.from} → ${c.to}${EXERCISES[c.id].unit}</span></li>`).join('');
    const after = computeGrowth(S, EXERCISES, now());
    const gained = after.xp - before.xp, newBadges = BADGES.filter((b) => after.badges.includes(b.id) && !before.badges.includes(b.id));
    const evolved = after.stage.id !== before.stage.id;
    const title = { morning: '아침 스트레칭 끝!', recovery: '회복 스트레칭 끝!' }[mode] || '오늘 운동 완료!';
    showOverlay(`<div class="celebrate">
      <div class="cel-chara">${characterSvg({ stage: after.stage.id, face: 'happy', species: S.species, items: wornItems(after), power: after.stats.power, flex: true, size: 170 })}</div>
      <h2 class="big">${title}</h2>
      <p class="xp-gain">+${gained} XP</p>
      <div class="xpbar big"><i style="width:${before.level === after.level ? before.pct : 0}%" data-fill="${after.pct}"></i></div>
      <p class="sub">Lv.${after.level} · 다음 레벨까지 ${after.need - after.into} XP</p>
      ${after.level > before.level ? `<div class="lvup">🎊 레벨 업! Lv.${before.level} → Lv.${after.level}</div>` : ''}
      ${evolved ? `<div class="lvup evolve">✨ 진화! ${before.stage.name} → ${after.stage.name}</div>` : ''}
      ${newBadges.map((b) => `<div class="newbadge"><span>${b.emoji}</span><div><b>새 배지: ${b.name}</b><small>${b.desc}${b.item ? ` · ${ITEMS[b.item].emoji} ${ITEMS[b.item].name} 획득!` : ''}</small></div></div>`).join('')}
      ${mode === 'main' && !(warm && cool) && S.settings.warmcool !== false ? '<p class="tip">💡 준비 운동과 마무리까지 하면 +30 XP 더 받아요</p>' : ''}
      ${up ? `<h3 style="margin-top:8px">💪 실력이 늘었어요! 다음부터 목표 UP</h3><ul class="list">${up}</ul>` : ''}
      <p class="sub">${mode === 'main' || mode === 'mini' ? `🔥 ${streakDays(S.log, now())}일 연속` : ''}</p>
      <button class="ob-next" data-close>확인</button></div>`);
    beep();
    setTimeout(() => { const f = $('[data-fill]', overlay); if (f) f.style.width = f.dataset.fill + '%'; }, 300);
    $('[data-close]', overlay).addEventListener('click', closeOverlay);
  }

  showSet();
}

// ---------- 키우기 ----------
// 바탕화면 위젯에 보낼 요약
function widgetSnapshot() {
  const d = now(), g = computeGrowth(S, EXERCISES, d), md = mood(S, d);
  return { date: dateKey(d), name: charaName(), species: S.species || 'bean', level: g.level, stage: g.stage.id, stageName: g.stage.name, pct: g.pct,
    mood: md.text, sad: md.face === 'sad' || md.face === 'meh', todayDone: S.log?.[dateKey(d)]?.status === 'done', streak: g.counts.curStreak, remindAt: S.settings.remindAt };
}
const STAT_NAMES = { power: ['💪 힘', '근력 운동'], stamina: ['🫀 체력', '걷기·유산소'], flex: ['🧘 유연성', '스트레칭'], grit: ['🔥 꾸준함', '최고 연속'] };
let flexPose = false;
function charaName() { return S.charaName || SPECIES[S.species || 'bean'].name; }
// 착용 중인 아이템: 가진 것만, 자리마다 하나. 새로 얻은 아이템은 그 자리가 비어 있으면 자동 착용
function wornItems(g) {
  const seen = new Set(S.seenItems || []);
  let eq = (S.equip || g.items.slice()).filter((x) => g.items.includes(x));
  eq = eq.filter((x, i) => !eq.slice(i + 1).some((y) => ITEM_SLOT[y] === ITEM_SLOT[x]));
  for (const it of g.items) if (!seen.has(it) && !eq.some((x) => ITEM_SLOT[x] === ITEM_SLOT[it])) eq.push(it);
  S.equip = eq; S.seenItems = [...new Set([...seen, ...g.items])];
  return eq;
}

function openSpeciesPicker(g, first) {
  const cur = S.species || 'bean';
  showOverlay(`<div class="pick-sp"><div class="r-top"><button class="ob-back" data-close aria-label="닫기">${first ? '' : '←'}</button></div>
    <h1 class="ob-title">${first ? '누구를 키울까요?' : '키울 캐릭터 고르기'}</h1>
    <p class="ob-sub">언제든 바꿀 수 있어요. 레벨·경험치·아이템은 그대로 이어져요.</p>
    <div class="sp-grid">${Object.entries(SPECIES).map(([id, sp]) => `<button class="sp-opt ${id === cur ? 'on' : ''}" data-sp="${id}">
      ${characterSvg({ species: id, stage: g.stage.id === 'egg' ? 'baby' : g.stage.id, face: 'happy', power: g.stats.power, size: 96 })}<b>${sp.name}</b><small>${sp.kind}</small></button>`).join('')}</div></div>`);
  $('[data-close]', overlay).addEventListener('click', () => { if (first) { S.species = cur; save(); } closeOverlay(); renderGrow(); });
  overlay.querySelectorAll('[data-sp]').forEach((b) => b.addEventListener('click', () => {
    const old = charaName(), wasDefault = !S.charaName || S.charaName === SPECIES[S.species || 'bean'].name;
    S.species = b.dataset.sp; if (wasDefault) delete S.charaName;
    save(); closeOverlay(); renderGrow(); toast(`${charaName()}${old !== charaName() ? '(으)로 바꿨어요' : ' 그대로예요'}`);
  }));
}

function renderGrow() {
  const g = computeGrowth(S, EXERCISES, now()), md = mood(S, now()), key = todayKey();
  const equip = wornItems(g);
  const sp = S.species || 'bean';
  const nextStage = STAGES.find((st) => st.from > g.level);
  const q = quests(S, key, dayKind(now()));
  const todayXp = dayXp(S, key).reduce((a, [, v]) => a + v, 0);
  const name = charaName();
  const allItems = Object.keys(ITEMS);
  view.innerHTML = `<section class="grow-hero stage-${g.stage.id}">
      <div class="g-top"><span class="g-lv">Lv.${g.level}</span><button class="g-name" data-rename>${name} ✎</button><span class="g-stage">${g.stage.name}</span></div>
      <div class="bubble">${md.text}</div>
      <button class="chara-btn" data-chara aria-label="캐릭터 누르기">${characterSvg({ species: sp, stage: g.stage.id, face: md.face, items: equip, power: g.stats.power, flex: flexPose, size: 210 })}</button>
      <div class="xpbar"><i style="width:${g.pct}%"></i></div>
      <p class="g-xp">${g.into} / ${g.need} XP · 다음 레벨까지 ${g.need - g.into} XP${nextStage ? ` · Lv.${nextStage.from}에 <b>${nextStage.name}</b>(으)로 진화` : ''}</p>
      <button class="g-switch" data-species>🔄 다른 캐릭터 키우기 (${SPECIES[sp].kind})</button>
    </section>

    <section class="card"><div class="row"><h2>📋 오늘의 퀘스트</h2><span class="pill">오늘 +${todayXp} XP</span></div>
      <ul class="quests">${q.map((x) => `<li class="${x.done ? 'done' : ''}"><span class="chk">${x.done ? '✔' : ''}</span><span>${x.name}</span><b>+${x.xp}</b></li>`).join('')}</ul>
      <p class="tip">연속으로 운동하면 하루 최대 +${XP.streakPer * XP.streakCap} XP 보너스! 지금 ${g.counts.curStreak}일 연속. 레벨이 오를수록 다음 레벨까지 필요한 경험치가 커져요 — 꾸준함이 답!</p></section>

    <section class="card"><h2>🎒 아이템 <small class="sub">${g.items.length}/${allItems.length} · 착용 ${equip.length}/${Object.keys(SLOTS).length}자리</small></h2>
      <p class="sub">자리(머리·얼굴·목·등·손·발 등)마다 하나씩 착용할 수 있어요. 누르면 착용/해제.</p>
      <div class="items">${allItems.map((it) => { const own = g.items.includes(it), on = equip.includes(it);
        return `<button class="item ${on ? 'on' : ''} ${own ? '' : 'lock'}" data-item="${it}" ${own ? '' : 'disabled'}><span>${own ? ITEMS[it].emoji : '🔒'}</span>${ITEMS[it].name}<small>${own ? `${SLOTS[ITEM_SLOT[it]]} · ${on ? '착용 중' : '착용하기'}` : itemSource(it)}</small></button>`; }).join('')}</div></section>

    <section class="card"><h2>📊 능력치</h2>
      ${Object.entries(g.stats).map(([k, v]) => `<div class="stat"><span>${STAT_NAMES[k][0]}</span><i><b style="width:${v}%"></b></i><small>${v}</small></div>`).join('')}
      <p class="tip">힘이 오를수록 팔 근육이 커지고, 청년 단계부터 복근이 보여요.</p></section>

    <section class="card"><h2>🥚 진화 단계</h2><div class="stages">${STAGES.map((st) => `<div class="st ${g.level >= st.from ? 'on' : ''} ${st.id === g.stage.id ? 'cur' : ''}">
      <div class="st-pic">${g.level >= st.from ? characterSvg({ species: sp, stage: st.id, face: 'smile', size: 56 }) : '<span>?</span>'}</div><b>${st.name}</b><small>Lv.${st.from}</small></div>`).join('')}</div></section>

    <section class="card"><h2>🏅 배지 <small class="sub">${g.badges.length}/${BADGES.length}</small></h2><div class="badges">${BADGES.map((b) => `<div class="badge ${g.badges.includes(b.id) ? 'on' : ''}" title="${b.desc}">
      <span>${g.badges.includes(b.id) ? b.emoji : '🔒'}</span><b>${b.name}</b><small>${b.desc}${b.item ? ` · ${ITEMS[b.item].emoji}` : ''}</small></div>`).join('')}</div></section>

    <section class="card"><h2>📱 바탕화면 위젯</h2>${native ? `<p class="sub">폰 바탕화면 빈 곳을 길게 누르기 → <b>위젯</b> → <b>운동 플래너</b> → <b>캐릭터 키우기</b>를 끌어다 놓으면, 캐릭터와 오늘 운동 여부가 바탕화면에 보여요.</p>` : '<p class="sub">위젯은 <b>설치 앱(APK)</b>에서 쓸 수 있어요. 바탕화면에 캐릭터·레벨·오늘 운동 여부가 떠요.</p>'}</section>`;
  $('[data-chara]', view).addEventListener('click', () => { flexPose = !flexPose; navigator.vibrate?.(30); renderGrow(); });
  $('[data-species]', view).addEventListener('click', () => openSpeciesPicker(g, false));
  $('[data-rename]', view).addEventListener('click', () => {
    const v = prompt('캐릭터 이름을 지어 주세요', name);
    if (v && v.trim()) { S.charaName = v.trim().slice(0, 10); save(); renderGrow(); }
  });
  view.querySelectorAll('[data-item]').forEach((b) => b.addEventListener('click', () => {
    S.equip = toggleEquip(equip, b.dataset.item, ITEM_SLOT); save(); renderGrow();
  }));
  if (!S.species) openSpeciesPicker(g, true);
}

// ---------- 러닝·걷기 GPS 기록 ----------
let leafletP = null;
function loadLeaflet() {
  if (window.L) return Promise.resolve(window.L);
  if (leafletP) return leafletP;
  leafletP = new Promise((ok, no) => {
    const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'vendor/leaflet/leaflet.css'; document.head.append(css);
    const js = document.createElement('script'); js.src = 'vendor/leaflet/leaflet.js'; js.onload = () => ok(window.L); js.onerror = no; document.head.append(js);
  });
  return leafletP;
}
async function makeMap(el, path = [], { live = false } = {}) {
  if (!el) return null;
  try {
    const L = await loadLeaflet();
    const map = L.map(el, { zoomControl: false, attributionControl: true, dragging: !live || true });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>' }).addTo(map);
    const line = L.polyline(path, { color: '#ff5a1f', weight: 5, opacity: 0.9 }).addTo(map);
    if (path.length >= 2) { map.fitBounds(line.getBounds(), { padding: [24, 24] }); L.circleMarker(path[0], { radius: 6, color: '#fff', fillColor: '#2fb36b', fillOpacity: 1, weight: 2 }).addTo(map); L.circleMarker(path.at(-1), { radius: 6, color: '#fff', fillColor: '#ff4d4f', fillOpacity: 1, weight: 2 }).addTo(map); }
    else map.setView(path[0] || [37.5665, 126.978], path[0] ? 16 : 11);
    setTimeout(() => map.invalidateSize(), 50);
    return { map, line, L };
  } catch { el.innerHTML = '<p class="map-off">지도를 불러오지 못했어요 (인터넷 연결 확인)</p>'; return null; }
}

// 지도에 내 현재 위치(파란 점 + 오차 범위) 표시. 처음 한 번은 그 자리로 지도를 옮긴다
function showHere(m, p, follow = true) {
  if (!m || !p) return;
  const ll = [p.lat, p.lng];
  if (!m.here) {
    m.hereAcc = m.L.circle(ll, { radius: p.acc || 20, color: '#2f7bff', weight: 1, fillColor: '#2f7bff', fillOpacity: 0.12 }).addTo(m.map);
    m.here = m.L.circleMarker(ll, { radius: 8, color: '#fff', weight: 3, fillColor: '#2f7bff', fillOpacity: 1 }).addTo(m.map);
    m.map.setView(ll, 17, { animate: false });
  } else { m.here.setLatLng(ll); m.hereAcc.setLatLng(ll).setRadius(p.acc || 20); if (follow) m.map.panTo(ll, { animate: false }); }
}

function runOpts() { S.runOpts = { autoPause: true, ...(S.runOpts || {}) }; return S.runOpts; }
function strideFor(type) { return S.stride?.[type] || defaultStride(type, S.profile?.height); }

function openRunStart(defType) {
  const kind = dayKind(now()), opts = runOpts();
  const srcs = native?.runSources || webSources;
  showOverlay(`<div class="run-start">
    <div class="r-top"><button class="ob-back" data-close aria-label="뒤로">←</button></div>
    <h1 class="ob-title">GPS로 기록하기</h1><p class="ob-sub">지나온 길·거리·페이스·케이던스를 기록해요</p>
    <div class="ob-options"><button class="ob-opt ${defType !== 'walk' ? 'on' : ''}" data-type="run"><span class="ob-emoji">🏃</span><span><b>러닝</b><small>달리기 · 페이스·1km 구간·최고 기록</small></span></button>
      <button class="ob-opt ${defType === 'walk' ? 'on' : ''}" data-type="walk"><span class="ob-emoji">🚶</span><span><b>걷기</b><small>빠르게 걷기·산책·가벼운 등산</small></span></button></div>
    <div class="seg run-where"><button class="on" data-where="out">🌳 밖에서 (GPS)</button><button data-where="tread">🏠 트레드밀 (실내)</button></div>
    <div class="rs-map" data-smap></div>
    <div class="gps-ready" data-ready><span class="dot"></span><div><b data-rtitle>GPS 찾는 중…</b><small data-rsub>밖에서 하늘이 보이는 곳에 잠깐 서 있어 주세요</small></div></div>
    <label class="tgl-row" data-aprow><span><b>자동 일시정지</b><small>신호등 등에서 멈추면 시간을 멈춰요</small></span><input type="checkbox" data-autopause ${opts.autoPause ? 'checked' : ''}></label>
    <div class="run-tips" data-tips><p>📍 GPS가 '준비됨'이 되면 출발하세요. 처음 10~20초는 위치가 흔들려요.</p>
      ${native ? '<p>📱 화면을 꺼도 계속 기록돼요. 알림줄에 "기록 중"이 떠 있는 동안 기록 중이에요.</p>' : '<p class="warn"><b>웹 버전:</b> 화면이 꺼지면 기록이 멈춰요. 화면을 켜둔 채로 들고 다니거나, 설치 앱을 쓰세요.</p>'}
      <p>🔊 1km마다 거리와 페이스를 소리로 알려줘요.</p>
      ${['cardio', 'outdoor'].includes(kind) && S.log[todayKey()]?.status !== 'done' ? '<p>✅ 오늘은 걷기 날! 15분 이상 기록하면 오늘 운동 완료로 처리할 수 있어요.</p>' : ''}</div>
    <div class="run-tips hide" data-ttips><p>👟 휴대폰을 주머니에 넣고 걸음 수 × 보폭으로 거리를 재요.</p>
      <p>🎯 끝나고 기계에 나온 거리를 입력하면 내 보폭을 맞춰서 다음부터 더 정확해져요. <span data-stride></span></p></div>
    <div class="r-bottom"><button class="ob-next blue" data-go-run>시작</button></div></div>`);
  let type = defType === 'walk' ? 'walk' : 'run', where = 'out', ready = false, stopProbe = null, smap = null, lastFix = null;
  makeMap($('[data-smap]', overlay), []).then((m) => { smap = m; if (lastFix) showHere(smap, lastFix); });
  const q = (k) => $(`[data-${k}]`, overlay);
  const go = q('go-run');
  function paint(acc) {
    const box = q('ready'); if (!box) return;
    if (where === 'tread') { box.classList.add('hide'); go.textContent = '시작'; return; }
    box.classList.remove('hide');
    ready = acc != null && acc <= GPS_READY;
    box.classList.toggle('ok', ready); box.classList.toggle('mid', acc != null && !ready && acc <= 50);
    q('rtitle').textContent = acc == null ? 'GPS 찾는 중…' : ready ? `GPS 준비됨 (오차 약 ${Math.round(acc)}m)` : `GPS 잡는 중 (오차 약 ${Math.round(acc)}m)`;
    q('rsub').textContent = ready ? '지금 출발하면 정확하게 기록돼요' : '건물·나무에서 조금 떨어지면 빨리 잡혀요';
    go.textContent = ready ? '시작' : '그냥 시작 (정확도 낮음)';
  }
  const probe = () => { stopProbe?.(); stopProbe = probeGps(srcs, (p) => { lastFix = p; paint(p.acc); showHere(smap, p); }, (m) => { if (q('rsub')) q('rsub').textContent = m; }); };
  const showStride = () => { q('stride').textContent = `지금 보폭: ${Math.round(strideFor(type) * 100)}cm${S.stride?.[type] ? ' (보정됨)' : ' (키로 추정)'}`; };
  overlay.querySelectorAll('[data-type]').forEach((b) => b.addEventListener('click', () => { type = b.dataset.type; overlay.querySelectorAll('[data-type]').forEach((x) => x.classList.toggle('on', x === b)); showStride(); }));
  overlay.querySelectorAll('[data-where]').forEach((b) => b.addEventListener('click', () => {
    where = b.dataset.where; overlay.querySelectorAll('[data-where]').forEach((x) => x.classList.toggle('on', x === b));
    const t = where === 'tread';
    q('tips').classList.toggle('hide', t); q('ttips').classList.toggle('hide', !t); q('aprow').classList.toggle('hide', t); q('smap').classList.toggle('hide', t);
    if (t) { stopProbe?.(); stopProbe = null; } else probe();
    paint(null); showStride();
  }));
  q('autopause').addEventListener('change', (e) => { opts.autoPause = e.target.checked; save(); });
  const leave = () => { stopProbe?.(); stopProbe = null; };
  q('close').addEventListener('click', () => { leave(); closeOverlay(); });
  go.addEventListener('click', () => { leave(); runCountdown(type, { treadmill: where === 'tread', autoPause: opts.autoPause }); });
  showStride(); paint(null); probe();
}

function runCountdown(type, o = {}) {
  let n = 3;
  showOverlay(`<div class="run-count"><b data-n>3</b><p>${type === 'walk' ? '걷기' : '러닝'} 시작!</p></div>`);
  const el = $('[data-n]', overlay);
  ticker = setInterval(() => { n--; if (n > 0) { el.textContent = n; navigator.vibrate?.(60); } else { clearInterval(ticker); ticker = null; runLive(type, o); } }, 1000);
}

async function runLive(type, o = {}) {
  const before = computeGrowth(S, EXERCISES, now());
  const kg = latestWeight(S.weights, S.profile?.weight ?? null, todayKey());
  showOverlay(`<div class="run-live">
    <div class="rl-top"><span class="gps" data-gps>📡 GPS 찾는 중…</span><span class="rl-type">${o.treadmill ? '🏠 트레드밀 · ' : ''}${type === 'walk' ? '🚶 걷기' : '🏃 러닝'}</span></div>
    ${o.treadmill ? '<div class="rl-tread">👟 걸음으로 거리를 재는 중</div>' : '<div class="rl-map" data-map></div>'}
    <div class="rl-dist"><b data-dist>0.00</b><small>km</small></div>
    <div class="rl-grid"><div><small>시간</small><b data-time>0:00</b></div><div><small>평균 페이스</small><b data-avg>--'--"</b></div>
      <div><small>현재 페이스</small><b data-pace>--'--"</b></div><div><small>케이던스</small><b data-cad>-</b></div></div>
    <p class="rl-msg" data-msg></p>
    <div class="rl-btns"><button class="rl-pause" data-pause>⏸ 일시정지</button><button class="rl-stop" data-stop>■ 종료</button></div></div>`);
  const m = o.treadmill ? null : await makeMap($('[data-map]', overlay), [], { live: true });
  const q = (k) => $(`[data-${k}]`, overlay);
  let lastLen = 0;
  const tracker = createTracker({
    type, kg, sources: native?.runSources || webSources, treadmill: !!o.treadmill, autoPause: o.autoPause !== false, stride: strideFor(type),
    onPause: (ev) => { navigator.vibrate?.(80); tracker.speak(ev === 'autopause' ? '자동 일시정지' : '다시 기록할게요'); },
    onError: (msg) => { const e = q('msg'); if (e) e.textContent = msg; },
    onKm: (km, pace) => { navigator.vibrate?.([200, 100, 200]); tracker.speak(kmVoice(km, pace, type)); toast(`${km}km! 페이스 ${fmtPace(pace)}`); },
    onTick: (sn) => {
      if (!q('dist')) return;
      q('dist').textContent = (sn.dist / 1000).toFixed(2);
      q('time').textContent = fmtTime(sn.sec);
      q('avg').textContent = fmtPace(sn.avgPace);
      q('pace').textContent = fmtPace(sn.pace);
      q('cad').textContent = sn.steps && sn.sec > 30 ? Math.round(sn.steps / (sn.sec / 60)) : '-';
      q('gps').textContent = sn.manual ? '⏸ 일시정지' : sn.auto ? '⏸ 자동 일시정지 · 움직이면 다시 시작' : o.treadmill ? `👟 ${sn.steps}걸음` : sn.gpsOk ? `📡 GPS 좋음${sn.acc ? ` ±${Math.round(sn.acc)}m` : ''}` : '📡 GPS 찾는 중…';
      q('gps').classList.toggle('ok', (o.treadmill || sn.gpsOk) && !sn.paused);
      if (sn.gpsOk && q('msg').textContent) q('msg').textContent = '';
      if (m && sn.points.length !== lastLen) {
        lastLen = sn.points.length;
        m.line.setLatLngs(sn.points.map((p) => [p.lat, p.lng]));
      }
      showHere(m, sn.here);
    },
  });
  await tracker.start();
  q('pause').addEventListener('click', () => {
    const p = tracker.snapshot().manual;
    if (p) { tracker.resume(); q('pause').textContent = '⏸ 일시정지'; } else { tracker.pause(); q('pause').textContent = '▶ 다시 시작'; }
  });
  q('stop').addEventListener('click', async () => {
    if (!confirm('기록을 끝낼까요?')) return;
    let run = await tracker.stop();
    if (run.treadmill) run = treadmillFix(run);
    if (run.dist < 50 && !confirm('움직인 거리가 50m도 안 돼요. 그래도 저장할까요?')) { closeOverlay(); return; }
    finishRun(run, before);
  });
}

// 트레드밀: 기계에 나온 거리를 받으면 그 거리로 저장하고 내 보폭을 보정한다
function treadmillFix(run) {
  const ans = prompt(`트레드밀 화면에 나온 거리를 km로 입력해 주세요 (예: 2.35)\n모르면 비워 두세요. 걸음으로 잰 거리: ${(run.dist / 1000).toFixed(2)}km`, '');
  const km = parseFloat(String(ans || '').replace(',', '.'));
  if (!(km > 0.05 && km < 100)) return run;
  const m = Math.round(km * 1000), st = calibrateStride(run.steps, m);
  if (st) { S.stride = { ...(S.stride || {}), [run.type]: st }; toast(`보폭을 ${Math.round(st * 100)}cm로 맞췄어요`); }
  const kg = latestWeight(S.weights, S.profile?.weight ?? null, todayKey());
  return { ...run, dist: m, pace: paceOf(m, run.sec), kcal: runKcal(run.type, kg, m), splits: [], best1k: null, best5k: null, machine: true, stride: st || run.stride };
}

function finishRun(run, before) {
  const prevRec = records(S.runs || []);
  S.runs = [...(S.runs || []), run];
  const kind = dayKind(new Date(run.start)), key = dateKey(new Date(run.start));
  const canComplete = ['cardio', 'outdoor'].includes(kind) && S.log[key]?.status !== 'done' && run.sec >= 900;
  if (canComplete) S.log[key] = { status: 'done', kind, minutes: Math.round(run.sec / 60), results: {}, fromRun: run.id, at: Date.now() };
  save();
  const after = computeGrowth(S, EXERCISES, now());
  const newBest = [];
  if (run.type === 'run' && run.best1k && (!prevRec.best1k || run.best1k < prevRec.best1k)) newBest.push(`1km 최고 기록 ${fmtPace(run.best1k)}`);
  if (run.type === 'run' && run.best5k && (!prevRec.best5k || run.best5k < prevRec.best5k)) newBest.push(`5km 최고 기록 ${fmtTime(run.best5k)}`);
  if (run.dist > prevRec.longest && prevRec.count) newBest.push(`최장 거리 ${(run.dist / 1000).toFixed(2)}km`);
  showOverlay(`<div class="run-done">${runDetailHtml(run)}
    <div class="celebrate small"><p class="xp-gain">+${after.xp - before.xp} XP</p>
      ${after.level > before.level ? `<div class="lvup">🎊 레벨 업! Lv.${before.level} → Lv.${after.level}</div>` : ''}
      ${newBest.map((b) => `<div class="newbadge"><span>🏅</span><div><b>새 기록!</b><small>${b}</small></div></div>`).join('')}
      ${canComplete ? '<div class="newbadge"><span>✅</span><div><b>오늘 걷기 운동 완료!</b><small>GPS 기록으로 오늘 운동을 채웠어요</small></div></div>' : ''}
      ${BADGES.filter((b) => after.badges.includes(b.id) && !before.badges.includes(b.id)).map((b) => `<div class="newbadge"><span>${b.emoji}</span><div><b>새 배지: ${b.name}</b><small>${b.desc}</small></div></div>`).join('')}</div>
    <button class="ob-next" data-close>확인</button></div>`);
  makeMap($('[data-map]', overlay), run.path);
  $('[data-close]', overlay).addEventListener('click', closeOverlay);
}

function runDetailHtml(run) {
  const d = new Date(run.start);
  const maxS = Math.max(...run.splits, 1);
  return `<div class="run-detail"><p class="sub">${d.toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'short' })} ${d.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })} · ${run.treadmill ? '🏠 트레드밀 · ' : ''}${run.type === 'walk' ? '🚶 걷기' : '🏃 러닝'}</p>
    <h1 class="rd-dist">${(run.dist / 1000).toFixed(2)}<small> km</small></h1>
    ${run.treadmill ? '' : '<div class="rd-map" data-map></div>'}
    ${run.quality ? `<p class="rd-q q-${run.quality.label === '좋음' ? 'good' : run.quality.label === '보통' ? 'mid' : 'low'}">기록 품질 <b>${run.quality.label}</b><small>${run.quality.label === '좋음' ? 'GPS 신호가 좋았어요' : run.quality.label === '보통' ? '신호가 가끔 흔들렸어요. 거리 오차가 조금 있을 수 있어요' : '신호가 약했어요(건물·터널 등). 거리가 실제와 다를 수 있어요'}</small></p>` : ''}
    ${run.treadmill ? `<p class="rd-q q-mid">${run.machine ? '트레드밀 화면 거리로 저장했어요' : '걸음 × 보폭으로 잰 거리예요'}${run.stride ? ` · 보폭 ${Math.round(run.stride * 100)}cm` : ''}</p>` : ''}
    <div class="rl-grid light"><div><small>시간</small><b>${fmtTime(run.sec)}</b></div><div><small>평균 페이스</small><b>${fmtPace(run.pace)}</b></div>
      <div><small>케이던스</small><b>${run.cadence ? `${run.cadence}<i>spm</i>` : '-'}</b></div><div><small>칼로리</small><b>${run.kcal ? `${run.kcal}<i>kcal</i>` : '-'}</b></div>
      <div><small>걸음</small><b>${run.steps || '-'}</b></div><div><small>1km 최고</small><b>${run.best1k ? fmtPace(run.best1k) : '-'}</b></div>
      ${run.total && run.total - run.sec >= 10 ? `<div><small>전체 시간</small><b>${fmtTime(run.total)}</b></div><div><small>멈춘 시간</small><b>${fmtTime(run.total - run.sec)}</b></div>` : ''}
      ${run.elev != null ? `<div><small>고도 상승</small><b>${run.elev}<i>m</i></b></div>` : ''}</div>
    ${run.splits.length ? `<h3 class="rd-h">1km 구간</h3><div class="splits">${run.splits.map((s, i) => `<div><span>${i + 1}km</span><i><b style="width:${Math.round((s / maxS) * 100)}%"></b></i><em>${fmtPace(s)}</em></div>`).join('')}</div>` : ''}
    <p class="tip">케이던스는 1분당 걸음 수예요. 러닝은 보통 160~180이 효율적이에요.${run.total && run.total - run.sec >= 10 ? ' 시간·페이스는 멈춘 시간을 뺀 이동 시간 기준이에요.' : ''}</p></div>`;
}

function openRun(id) {
  const run = (S.runs || []).find((r) => r.id === id); if (!run) return;
  showOverlay(`<div class="run-done"><div class="r-top"><button class="ob-back" data-close aria-label="뒤로">←</button></div>${runDetailHtml(run)}
    <button class="btn ghost" data-delrun>이 기록 지우기</button><button class="ob-next" data-close>닫기</button></div>`);
  makeMap($('[data-map]', overlay), run.path);
  overlay.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', closeOverlay));
  $('[data-delrun]', overlay).addEventListener('click', () => { if (confirm('이 기록을 지울까요? 되돌릴 수 없어요.')) { S.runs = S.runs.filter((r) => r.id !== id); save(); closeOverlay(); } });
}

function runsSectionHtml() {
  const runs = [...(S.runs || [])].sort((a, b) => b.start - a.start), rec = records(runs);
  return `<section class="card runs"><div class="row"><h2>🏃 러닝·걷기 기록</h2><button class="pill-btn" data-newrun>+ 기록하기</button></div>
    ${runs.length ? `<div class="rec-grid"><div><small>누적 거리</small><b>${rec.totalKm}km</b></div><div><small>최장 거리</small><b>${(rec.longest / 1000).toFixed(1)}km</b></div>
      <div><small>1km 최고</small><b>${rec.best1k ? fmtPace(rec.best1k) : '-'}</b></div><div><small>5km 최고</small><b>${rec.best5k ? fmtTime(rec.best5k) : '-'}</b></div></div>
    <div class="run-list">${runs.slice(0, 30).map((r) => `<button class="run-item" data-run="${r.id}">${routeSvg(r.path, 90, 64)}<div><b>${(r.dist / 1000).toFixed(2)}km · ${r.type === 'walk' ? '걷기' : '러닝'}</b>
      <small>${new Date(r.start).toLocaleDateString('ko-KR', { month: 'numeric', day: 'numeric', weekday: 'short' })} · ${fmtTime(r.sec)} · ${fmtPace(r.pace)}/km${r.cadence ? ` · ${r.cadence}spm` : ''}</small></div></button>`).join('')}</div>`
    : '<p class="sub">아직 기록이 없어요. 밖에서 걷거나 달릴 때 GPS로 기록해 보세요.</p>'}</section>`;
}

// ---------- 이동 기록 (상시 위치 기록 + 타임랩스) ----------
const tlSrc = () => window.__TLDEMO || native?.timeline || null;
const hhmm = (t) => new Date(t).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', hour12: false });
const durTxt = (ms) => { const m = Math.round(ms / 60e3); return m >= 60 ? `${Math.floor(m / 60)}시간${m % 60 ? ` ${m % 60}분` : ''}` : `${m}분`; };

async function trackStatus() { const src = tlSrc(); if (!src) return null; try { return await src.status(); } catch { return null; } }

// 기록 탭 카드
function trackCardHtml(st) {
  const on = st?.enabled;
  return `<section class="card track"><div class="row"><h2>📍 이동 기록</h2>${st ? `<span class="pill ${on ? 'ok' : ''}">${on ? '기록 중' : '꺼짐'}</span>` : ''}</div>
    <p class="sub">${!st ? '내가 다닌 곳을 자동으로 기록해 타임랩스로 보여줘요. <b>설치 앱(APK)</b>에서만 기록돼요.' : on ? '앱을 꺼도 다닌 곳이 자동으로 기록돼요. 지난 날짜를 골라 타임랩스로 볼 수 있어요.' : '켜 두면 앱을 꺼도 다닌 곳이 자동으로 기록돼요. 설정에서 켤 수 있어요.'}</p>
    <div class="row gap">${st ? '<button class="btn" data-tl-open>▶ 타임랩스 보기</button>' : ''}${st && !on ? '<button class="btn ghost" data-tl-setup>켜기</button>' : ''}</div></section>`;
}

// 설정 카드: 켜기/끄기 + 끊기지 않게 하는 항목 점검
function trackSettingsHtml(st) {
  if (!st) return `<div class="card"><h2>📍 이동 기록</h2><p class="sub">다닌 곳 자동 기록·타임랩스는 <b>설치 앱(APK)</b>에서 쓸 수 있어요.</p></div>`;
  const chk = (ok, label, btn, hint) => `<li class="${ok ? 'ok' : ''}"><span>${ok ? '✅' : '⚠️'}</span><div><b>${label}</b>${ok ? '' : `<small>${hint}</small>`}</div>${ok ? '' : btn}</li>`;
  return `<div class="card tl-set"><h2>📍 이동 기록</h2>
    <label class="tgl-row"><span><b>다닌 곳 자동 기록</b><small>앱을 꺼도 기록돼요. 알림줄에 작은 '이동 기록' 알림이 떠 있어요(옆으로 밀어 숨겨도 기록은 계속돼요).</small></span><input type="checkbox" data-tl-toggle ${st.enabled ? 'checked' : ''}></label>
    ${st.enabled ? `<ul class="tl-chk">
      ${chk(st.background, "위치 '항상 허용'", '<button class="pill-btn" data-tl-bg>설정</button>', "위치 권한에서 '항상 허용'을 골라야 앱을 껐을 때도 기록돼요")}
      ${chk(st.battery, '배터리 제한 없음', '<button class="pill-btn" data-tl-batt>설정</button>', '폰이 배터리를 아끼려고 기록을 멈추지 않게 해요 (삼성: 배터리 → 제한 없음)')}
      ${chk(st.activity, '움직임 감지', '<button class="pill-btn" data-tl-app>설정</button>', "'신체 활동' 권한을 허용하면 멈춰 있을 때 GPS를 꺼서 배터리를 아껴요")}
    </ul>` : ''}
    <p class="tip">🔋 멈춰 있을 땐 GPS를 끄고, 움직일 때만 기록해요. 기록은 이 폰 안에만 저장돼요.</p>
    <button class="btn ghost danger" data-tl-clear>이동 기록 모두 지우기</button></div>`;
}

function bindTrack(root, rerender) {
  const src = tlSrc(); if (!src) return;
  $('[data-tl-open]', root)?.addEventListener('click', () => openTimelapse());
  $('[data-tl-setup]', root)?.addEventListener('click', () => { tab = 'settings'; render(); });
  $('[data-tl-toggle]', root)?.addEventListener('change', async (e) => {
    try {
      if (e.target.checked) { const st = await src.enable(); if (!st.background) { toast("다음 화면에서 위치를 '항상 허용'으로 골라 주세요"); await src.askBackground(); } }
      else await src.disable();
    } catch (err) { toast(err?.message || '켜지 못했어요. 위치 권한을 확인해 주세요'); }
    rerender();
  });
  $('[data-tl-bg]', root)?.addEventListener('click', async () => { await src.askBackground(); rerender(); });
  $('[data-tl-batt]', root)?.addEventListener('click', async () => { await src.askBattery(); setTimeout(rerender, 1500); });
  $('[data-tl-app]', root)?.addEventListener('click', () => src.openAppSettings());
  $('[data-tl-clear]', root)?.addEventListener('click', async () => { if (confirm('이 폰에 저장된 이동 기록을 모두 지울까요? 되돌릴 수 없어요.')) { await src.clear({}); toast('이동 기록을 지웠어요'); } });
}

async function loadTrack(from, to) {
  const src = tlSrc(), pts = [];
  for (const d of dayList(from, to)) { try { pts.push(...parseCsv((await src.day({ date: d })).csv)); } catch { /* 없는 날 */ } }
  return analyze(pts.sort((a, b) => a.t - b.t));
}

async function openTimelapse() {
  let range = 'day', base = new Date(now()); base.setHours(0, 0, 0, 0);
  let durSec = 30, playing = false, f = 0, raf = 0, A = null, clock = null, mp = null, prog = null, dot = null;
  showOverlay(`<div class="tl">
    <div class="r-top"><button class="ob-back" data-close aria-label="닫기">←</button><h2 class="tl-title">이동 타임랩스</h2></div>
    <div class="seg" data-range><button data-r="day" class="on">하루</button><button data-r="week">일주일</button><button data-r="month">한 달</button></div>
    <div class="tl-date"><button data-prev aria-label="이전">◀</button><b data-label></b><button data-next aria-label="다음">▶</button></div>
    <div class="tl-map" data-map></div>
    <div class="tl-now"><b data-clock>--:--</b><span data-doing></span></div>
    <input type="range" min="0" max="1000" value="0" class="tl-slider" data-slider>
    <div class="tl-ctl"><button class="tl-play" data-play>▶ 재생</button>
      <div class="seg small" data-speed><button data-s="60">천천히</button><button data-s="30" class="on">보통</button><button data-s="12">빠르게</button></div></div>
    <div class="tl-sum" data-sum></div>
    <div class="tl-list" data-list></div></div>`);
  const q = (k) => $(`[data-${k}]`, overlay);
  const span = () => {
    const from = new Date(base), to = new Date(base);
    if (range === 'week') from.setDate(from.getDate() - 6);
    if (range === 'month') { from.setDate(1); to.setMonth(to.getMonth() + 1, 0); }
    return [from, to];
  };
  const label = () => { const [a, b] = span(), o = { month: 'long', day: 'numeric' };
    return range === 'day' ? a.toLocaleDateString('ko-KR', { ...o, weekday: 'short' }) : range === 'month' ? `${a.getFullYear()}년 ${a.getMonth() + 1}월` : `${a.toLocaleDateString('ko-KR', o)} ~ ${b.toLocaleDateString('ko-KR', o)}`; };
  const stop = () => { playing = false; cancelAnimationFrame(raf); const b = q('play'); if (b) b.textContent = '▶ 재생'; };
  function draw() {
    if (!A || !A.points.length || !mp) return;
    const t = clock(f), pos = positionAt(A.points, t);
    prog.setLatLngs([...A.points.slice(0, pos.idx + 1).map((p) => [p.lat, p.lng]), [pos.lat, pos.lng]]);
    dot.setLatLng([pos.lat, pos.lng]);
    q('clock').textContent = `${range === 'day' ? '' : new Date(t).toLocaleDateString('ko-KR', { month: 'numeric', day: 'numeric' }) + ' '}${hhmm(t)}`;
    const stay = A.stays.find((x) => t >= x.from && t <= x.to), mv = A.moves.find((x) => t >= x.from && t <= x.to);
    q('doing').textContent = stay ? `🏠 ${placeName(S.places, stay) || '머무는 중'}` : mv ? `${mv.mode.emoji} ${mv.mode.name}` : '';
    q('slider').value = Math.round(f * 1000);
  }
  function tick(prev) {
    raf = requestAnimationFrame((ts) => {
      if (!playing) return;
      const dt = prev ? (ts - prev) / 1000 : 0;
      f = Math.min(1, f + dt / durSec); draw();
      if (f >= 1) { stop(); return; }
      tick(ts);
    });
  }
  async function load() {
    stop(); f = 0;
    q('label').textContent = label();
    const [from, to] = span();
    q('next').disabled = to >= new Date(now()).setHours(0, 0, 0, 0);
    A = await loadTrack(from, to); clock = playClock(A);
    const el = q('map'); el.innerHTML = ''; el.className = 'tl-map'; el.removeAttribute('tabindex');
    if (mp?.map) { mp.map.remove(); }
    mp = null;
    if (!A.points.length) {
      el.innerHTML = '<p class="map-off">이 기간에는 기록이 없어요</p>';
      q('sum').innerHTML = ''; q('list').innerHTML = ''; q('clock').textContent = '--:--'; q('doing').textContent = '';
      return;
    }
    mp = await makeMap(el, A.points.map((p) => [p.lat, p.lng]));
    if (mp) {
      mp.line.setStyle({ color: '#9aa3b2', weight: 4, opacity: 0.45 });
      prog = mp.L.polyline([], { color: '#ff5a1f', weight: 5 }).addTo(mp.map);
      for (const st of A.stays) mp.L.circleMarker([st.lat, st.lng], { radius: 7, color: '#fff', weight: 2, fillColor: '#3a6df0', fillOpacity: 0.9 }).addTo(mp.map);
      dot = mp.L.circleMarker([A.points[0].lat, A.points[0].lng], { radius: 9, color: '#fff', weight: 3, fillColor: '#ff5a1f', fillOpacity: 1 }).addTo(mp.map);
    }
    q('sum').innerHTML = `<div><small>이동 거리</small><b>${(A.dist / 1000).toFixed(1)}<i>km</i></b></div><div><small>이동 시간</small><b>${durTxt(A.moveSec * 1000)}</b></div><div><small>머문 곳</small><b>${A.stays.length}<i>곳</i></b></div>`;
    const items = [...A.stays.map((x) => ({ ...x, kind: 'stay' })), ...A.moves.map((x) => ({ ...x, kind: 'move' }))].sort((a, b) => a.from - b.from);
    q('list').innerHTML = items.map((x, n) => x.kind === 'stay'
      ? `<button class="tl-item stay" data-seek="${x.from}"><span>🏠</span><div><b>${placeName(S.places, x) || '머문 곳'}</b><small>${hhmm(x.from)}~${hhmm(x.to)} · ${durTxt(x.to - x.from)}</small></div><i data-name="${n}" role="button">이름</i></button>`
      : `<button class="tl-item" data-seek="${x.from}"><span>${x.mode.emoji}</span><div><b>${x.mode.name} ${(x.dist / 1000).toFixed(1)}km</b><small>${hhmm(x.from)}~${hhmm(x.to)} · ${durTxt(x.sec * 1000)}</small></div></button>`).join('');
    overlay.querySelectorAll('[data-seek]').forEach((b) => b.addEventListener('click', (e) => {
      const nm = e.target.closest('[data-name]');
      if (nm) { const x = items[+nm.dataset.name], v = prompt('이 장소 이름 (예: 집, 회사, 헬스장)', placeName(S.places, x) || ''); if (v && v.trim()) { S.places = [...(S.places || []).filter((p) => !(Math.abs(p.lat - x.lat) < 0.0015 && Math.abs(p.lng - x.lng) < 0.0015)), { lat: x.lat, lng: x.lng, name: v.trim().slice(0, 12) }]; save(); load(); } return; }
      stop(); const t = +b.dataset.seek; let lo = 0, hi = 1;
      for (let k = 0; k < 30; k++) { const m = (lo + hi) / 2; if (clock(m) < t) lo = m; else hi = m; }
      f = hi; draw();
    }));
    draw();
  }
  q('close').addEventListener('click', () => { stop(); closeOverlay(); });
  overlay.querySelectorAll('[data-r]').forEach((b) => b.addEventListener('click', () => { range = b.dataset.r; overlay.querySelectorAll('[data-r]').forEach((x) => x.classList.toggle('on', x === b)); load(); }));
  const shift = (k) => { if (range === 'day') base.setDate(base.getDate() + k); else if (range === 'week') base.setDate(base.getDate() + 7 * k); else base.setMonth(base.getMonth() + k, 1); load(); };
  q('prev').addEventListener('click', () => shift(-1));
  q('next').addEventListener('click', () => shift(1));
  overlay.querySelectorAll('[data-s]').forEach((b) => b.addEventListener('click', () => { durSec = +b.dataset.s; overlay.querySelectorAll('[data-s]').forEach((x) => x.classList.toggle('on', x === b)); }));
  q('play').addEventListener('click', () => { if (!A?.points.length) return; if (playing) return stop(); if (f >= 1) f = 0; playing = true; q('play').textContent = '⏸ 멈춤'; tick(0); });
  q('slider').addEventListener('input', (e) => { stop(); f = +e.target.value / 1000; draw(); });
  await load();
}

// ---------- 기록 ----------
let reportWeek = 0;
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
  // 체중 변화 그래프
  const wk = Object.keys(S.weights || {}).sort().slice(-30);
  let wchart = '<p class="sub">체중을 기록하면 그래프가 그려져요.</p>';
  if (wk.length >= 2) {
    const vals = wk.map((k) => S.weights[k]), goal = S.profile?.goalWeight;
    const hi = Math.max(...vals, goal || 0) + 1, lo = Math.min(...vals, goal || 999) - 1;
    const x = (i) => 10 + (i / (wk.length - 1)) * 300, y = (v) => 10 + ((hi - v) / (hi - lo)) * 110;
    wchart = `<svg class="wchart" viewBox="0 0 320 140">${goal ? `<line x1="10" x2="310" y1="${y(goal)}" y2="${y(goal)}" stroke="#2b7bff" stroke-dasharray="4 4"/><text x="310" y="${y(goal) - 4}" text-anchor="end" font-size="10" fill="#2b7bff">목표 ${goal}kg</text>` : ''}
      <polyline fill="none" stroke="#ff7a3d" stroke-width="3" stroke-linejoin="round" points="${vals.map((v, i) => `${x(i)},${y(v)}`).join(' ')}"/>
      ${vals.map((v, i) => `<circle cx="${x(i)}" cy="${y(v)}" r="3" fill="#ff7a3d"/>`).join('')}
      <text x="10" y="136" font-size="10" fill="#8b9099">${wk[0].slice(5)}</text><text x="310" y="136" font-size="10" fill="#8b9099" text-anchor="end">${wk.at(-1).slice(5)} · ${vals.at(-1)}kg</text></svg>`;
  }
  const mon = mondayOf(d); mon.setDate(mon.getDate() - 7 * reportWeek);
  const pm = new Date(mon); pm.setDate(pm.getDate() - 7);
  const rep = weeklyReport(S, mon), prev = weeklyReport(S, pm);
  const diff = (a, b, unit = '', better = 1) => (b == null || a == null || a === b ? '' : `<em class="${(a - b) * better > 0 ? 'up' : 'down'}">${a > b ? '▲' : '▼'} ${Math.abs(Math.round((a - b) * 10) / 10)}${unit}</em>`);
  const md = (k) => k.slice(5).replace('-', '.');
  const reportHtml = `<section class="report"><div class="rep-head"><button data-week="1" aria-label="지난주">‹</button>
      <div><h2>📊 ${reportWeek === 0 ? '이번 주' : reportWeek === 1 ? '지난주' : `${reportWeek}주 전`} 리포트</h2><small>${md(rep.from)} ~ ${md(rep.to)}</small></div>
      <button data-week="-1" ${reportWeek === 0 ? 'disabled' : ''} aria-label="다음 주">›</button></div>
    <div class="rep-ring"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="50" class="ring-bg"/><circle cx="60" cy="60" r="50" class="ring" style="stroke-dasharray:${Math.round(3.14 * 100 * rep.rate / 100)} 400"/></svg>
      <div><b>${rep.rate}%</b><small>운동 ${rep.done}/${rep.planned}일</small></div></div>
    <div class="rep-days">${rep.days.map((x, i) => `<span class="${x.status === 'done' ? 'd' : x.status === 'skipped' ? 's' : x.kind === 'rest' ? 'r' : ''}">${['월', '화', '수', '목', '금', '토', '일'][i]}</span>`).join('')}</div>
    <p class="rep-comment">${reportComment(rep, prev)}</p>
    <div class="rep-grid">
      <div><small>운동 시간</small><b>${rep.minutes}분</b>${diff(rep.minutes, prev.minutes, '분')}</div>
      <div><small>소모 칼로리</small><b>${rep.burn}kcal</b>${diff(rep.burn, prev.burn)}</div>
      <div><small>체중 변화</small><b>${rep.weightChange == null ? '-' : `${rep.weightChange > 0 ? '+' : ''}${rep.weightChange}kg`}</b></div>
      <div><small>하루 평균 섭취</small><b>${rep.avgKcal ?? '-'}${rep.avgKcal ? 'kcal' : ''}</b>${rep.target && rep.avgKcal ? `<em class="${rep.avgKcal <= rep.target ? 'up' : 'down'}">목표 ${rep.target}</em>` : ''}</div>
      <div><small>스트레칭</small><b>${rep.stretches}번</b>${diff(rep.stretches, prev.stretches, '번')}</div>
      <div><small>얻은 경험치</small><b>+${rep.xp} XP</b>${diff(rep.xp, prev.xp)}</div>
    </div>
    <p class="tip">${rep.runs ? `🏃 GPS 기록 ${rep.runs}번 · ${rep.runKm}km · ` : ''}식사 기록 ${rep.mealDays}일 · 물 2L ${rep.waterDays}일 · 건너뜀 ${rep.skipped}번</p></section>`;
  view.innerHTML = `${reportHtml}${runsSectionHtml()}<div data-trackcard></div>${S.profile ? `<section class="panel p-white">${goalCardHtml(S.profile, true)}</section>` : ''}
    <div class="card"><h2>체중 변화</h2>${wchart}</div>
    <div class="card"><div class="row" style="text-align:center">
      <div><div class="big">${streakDays(S.log, d)}</div><p class="sub">연속 일수</p></div>
      <div><div class="big">${monthDone}</div><p class="sub">이번 달</p></div>
      <div><div class="big">${done}</div><p class="sub">전체</p></div></div></div>
    <div class="card"><h2>최근 5주</h2><div class="cal" style="margin-top:8px">${cells}</div>
      <p class="tip">초록 완료 · 빨강 건너뜀 · 빨간 테두리 놓침(시작일 이후) · 흐림 휴식</p></div>
    <div class="card"><h2>지금 내 목표</h2>${itemList(routineFor('strength', S.program).items)}
      <p class="tip">모든 세트를 목표만큼 2번 연속 해내면 목표가 자동으로 올라가요.</p></div>`;
  bindExLinks(view);
  $('[data-newrun]', view)?.addEventListener('click', () => openRunStart());
  view.querySelectorAll('[data-run]').forEach((b) => b.addEventListener('click', () => openRun(b.dataset.run)));
  view.querySelectorAll('[data-week]').forEach((b) => b.addEventListener('click', () => { reportWeek = Math.max(0, reportWeek + +b.dataset.week); renderHistory(); }));
  trackStatus().then((st) => { const box = $('[data-trackcard]', view); if (!box || tab !== 'history') return; box.innerHTML = trackCardHtml(st); bindTrack(box, renderHistory); });
}

// ---------- 설정 ----------
async function renderSettings() {
  const st = S.settings;
  const perm = native ? await native.notifyStatus() : 'Notification' in window ? Notification.permission : 'unsupported';
  const tlst = await trackStatus();
  if (tab !== 'settings') return;
  view.innerHTML = `<div class="card"><h2>⏰ 알림</h2>
      <label class="field">운동 알림 (월~토)<input type="time" data-k="remindAt" value="${st.remindAt}"></label>
      <label class="field">아침 스트레칭 알림<input type="time" data-k="morningAt" value="${st.morningAt}"></label>
      <p class="tip">${native && perm === 'inexact' && st.notify ? '⚠️ 알림은 켜졌지만 \'정확한 시간 알림\'이 꺼져 있어 몇 분 늦을 수 있어요. 아래 버튼을 다시 눌러 허용해주세요.' : perm === 'granted' && st.notify ? '✅ 알림 켜짐 — 운동할 때까지 30분마다 다시 알려줘요.' : perm === 'denied' ? '❌ 알림이 차단돼 있어요. 휴대폰 설정 → 앱 → Chrome → 알림에서 허용해주세요.' : perm === 'unsupported' ? '이 브라우저는 알림을 지원하지 않아요.' : '아래 버튼을 눌러 알림을 허용해주세요.'}</p>
      <button class="btn" data-notify>${st.notify && perm === 'granted' ? '알림 테스트 보내기' : '알림 켜기'}</button>
      ${native ? '<p class="tip">📱 설치 앱이라 앱을 꺼둬도 정해진 시간에 알림이 와요.</p>' : '<p class="warn"><b>참고:</b> 웹 버전은 앱을 완전히 닫아두면 알림이 늦거나 안 올 수 있어요. 설치 앱(APK)을 쓰면 꺼져 있어도 와요.</p>'}</div>
    <div class="card"><h2>📈 운동 프로그램</h2>
      <div class="seg"><button data-place="home" class="${S.program.place !== 'gym' ? 'on' : ''}">🏠 집</button><button data-place="gym" class="${S.program.place === 'gym' ? 'on' : ''}">🏋️ 헬스장</button></div>
      <div class="seg">${PHASE_NAMES.map((n, i) => `<button data-phase="${i + 1}" class="${(S.program.phase || 1) === i + 1 ? 'on' : ''}">${n.split(' · ')[0]}</button>`).join('')}</div>
      <p class="tip">${(() => { const pp = phaseProgress(S.log, S.program, now()); return `${PHASE_NAMES[pp.phase - 1]} · ${pp.weeks}주차 · 근력 운동 ${pp.sessions}회 (다음 단계 조건: 4주 + 10회)`; })()}</p>
      <p class="tip">근력 운동 날의 본 운동만 바뀌어요. 걷기·스트레칭은 그대로예요.</p></div>
    <div class="card"><h2>🔥 준비·마무리 운동</h2><label class="field">본 운동 앞뒤에 자동으로 넣기<input type="checkbox" data-warmcool ${S.settings.warmcool !== false ? 'checked' : ''}></label>
      <p class="tip">켜두면 부상이 줄고 경험치도 +30 더 받아요.</p></div>
    <div class="card"><h2>🎯 내 정보·목표</h2><p class="sub">${S.profile ? `목표 ${S.profile.goalWeight}kg · 하루 ${targetKcal(S.profile)}kcal${weeksToGoal(S.profile) ? ` · 약 ${weeksToGoal(S.profile)}주` : ''}` : '아직 설정하지 않았어요.'}</p>
      <button class="btn" data-reprofile>${S.profile ? '다시 설정하기' : '맞춤 계획 만들기'}</button></div>
    <div data-tlset>${trackSettingsHtml(tlst)}</div>
    <div class="card cloud"><h2>☁️ 자동 백업</h2>${cloudCard()}</div>
    <div class="card"><h2>💾 기록 백업 파일</h2><p class="sub">파일로 직접 저장하거나 불러올 수 있어요.</p>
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
  $('[data-reprofile]', view).addEventListener('click', openOnboarding);
  bindCloud(view);
  bindTrack(view, renderSettings);
  view.querySelectorAll('[data-place]').forEach((b) => b.addEventListener('click', () => { if (b.dataset.place !== (S.program.place || 'home')) setPhase(S.program.phase || 1, b.dataset.place); }));
  view.querySelectorAll('[data-phase]').forEach((b) => b.addEventListener('click', () => { const n = +b.dataset.phase; if (n !== (S.program.phase || 1) && confirm(`${PHASE_NAMES[n - 1]}(으)로 바꿀까요?`)) setPhase(n); }));
  $('[data-warmcool]', view).addEventListener('change', (e) => { S.settings.warmcool = e.target.checked; save(); toast(e.target.checked ? '준비·마무리 운동을 넣을게요' : '본 운동만 할게요'); });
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

// ---------- 자동 백업 ----------
function cloudCard() {
  const c = cloudStatus, when = c.lastPush ? new Date(c.lastPush).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';
  if (c.user) return `<p class="sub">✅ <b>${c.user}</b> 계정으로 자동 저장 중</p><p class="tip">${c.state === 'error' ? `⚠️ ${c.message}` : when ? `마지막 백업: ${when}` : '백업 확인 중…'}</p>
    <p class="tip">폰을 바꾸거나 앱을 지웠다 깔아도, 같은 계정으로 로그인하면 기록이 돌아와요.</p>
    <div class="row"><button class="btn ghost" data-cloud-now>지금 백업</button><button class="btn ghost" data-cloud-out>로그아웃</button></div>`;
  return `<p class="sub">로그인하면 기록이 인터넷에 자동으로 저장돼요. <b>플래너 앱과 같은 계정</b>을 쓰면 돼요.</p>
    ${c.state === 'error' ? `<p class="warn">${c.message}</p>` : ''}${c.state === 'checking' ? '<p class="tip">연결 중…</p>' : ''}
    <label class="mf"><span>이메일</span><input type="email" autocomplete="email" data-cloud-email placeholder="you@example.com"></label>
    <label class="mf"><span>비밀번호</span><input type="password" autocomplete="current-password" data-cloud-pw placeholder="6자 이상"></label>
    <div class="row"><button class="btn" data-cloud-in>로그인</button><button class="btn ghost" data-cloud-new>새로 가입</button></div>
    <button class="plink dark" data-cloud-reset>비밀번호를 잊었어요</button>`;
}
function bindCloud(root) {
  const em = $('[data-cloud-email]', root), pw = $('[data-cloud-pw]', root);
  const go = async (register) => {
    if (!em.value || !pw.value) return toast('이메일과 비밀번호를 입력해 주세요');
    cloudStatus = { ...cloudStatus, state: 'checking' }; renderSettings();
    try { await cloud.signIn(em.value.trim(), pw.value, register); toast(register ? '가입했어요! 자동 백업을 시작해요' : '로그인했어요'); }
    catch (e) { cloudStatus = { state: 'error', message: errText(e) }; renderSettings(); }
  };
  $('[data-cloud-in]', root)?.addEventListener('click', () => go(false));
  $('[data-cloud-new]', root)?.addEventListener('click', () => go(true));
  $('[data-cloud-reset]', root)?.addEventListener('click', async () => {
    if (!em.value) return toast('이메일을 먼저 입력해 주세요');
    try { await cloud.reset(em.value.trim()); toast('비밀번호 재설정 메일을 보냈어요'); } catch (e) { toast(errText(e)); }
  });
  $('[data-cloud-now]', root)?.addEventListener('click', () => { cloud.push(true); toast('백업했어요'); });
  $('[data-cloud-out]', root)?.addEventListener('click', async () => { if (confirm('로그아웃하면 자동 백업이 멈춰요. 이 폰의 기록은 그대로 남아요.')) { await cloud.signOut(); renderSettings(); } });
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
      const r = routineFor(dayKind(d), S.program);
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

function startCloud() {
  cloud = createCloud({
    getState: () => S,
    onStatus: (st) => { cloudStatus = st; if (tab === 'settings' && overlay.hidden) renderSettings(); },
    onRemoteNewer: (data, at) => {
      const when = new Date(at).toLocaleString('ko-KR');
      if (confirm(`인터넷에 더 최근 기록(${when})이 있어요. 이 폰의 기록 대신 불러올까요?\n(취소하면 이 폰의 기록을 인터넷에 덮어써요)`)) {
        localStorage.setItem(KEY, JSON.stringify(data)); S = load(); save(false); render(); toast('기록을 불러왔어요');
      } else { S.updatedAt = Date.now(); save(false); cloud.push(true); }
    },
  });
  cloud.start();
}

async function init() {
  startCloud();
  if (window.Capacitor?.isNativePlatform?.()) {
    try {
      native = await import('./native.js');
      await native.setupNative(() => { if (overlay.hidden) render(); native.reschedule(S); native.updateWidget(widgetSnapshot()); });
      native.reschedule(S); native.updateWidget(widgetSnapshot());
    } catch { native = null; }
  } else if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  render();
  checkReminders();
  if (!S.profile && !S.onboardSkipped) openOnboarding();
  const draft = readDraft();
  if (draft && draft.segs?.length > 1 && confirm('끝내지 못한 GPS 기록이 있어요. 저장할까요?')) { S.runs = [...(S.runs || []), draftToRun(draft)]; save(); render(); toast('기록을 저장했어요'); }
  else if (draft) localStorage.removeItem('wp:runDraft');
}
init();
