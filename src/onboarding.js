// 첫 설정: 질문 하나씩 → 계획 만드는 중 → 추천 계획 → 식단 → 탄단지 → 나의 목표(서명)
import { SEXES, GOALS, HABITS, LEVELS, ACTIVITY, SPEEDS, WATER, DIETS, bmr, tdee, targetKcal, weeksToGoal, macros, bmi, bmiLabel, weightCurve } from './profile.js';

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function optionCards(list, selected, { multi = false, desc = false } = {}) {
  const on = (id) => (multi ? selected?.includes(id) : selected === id);
  return `<div class="ob-options">${list.map((o) => `<button class="ob-opt ${on(o.id) ? 'on' : ''}" data-v="${o.id}" aria-pressed="${on(o.id)}">
    <span class="ob-emoji">${o.emoji}</span><span><b>${o.label}</b>${desc && o.desc ? `<small>${o.desc}</small>` : ''}</span></button>`).join('')}</div>`;
}

// 체중 곡선 SVG
export function curveSvg(start, goal, weeks) {
  const pts = weightCurve(start, goal, Math.max(weeks, 1), 6);
  const hi = Math.max(start, goal) + 2, lo = Math.min(start, goal) - 2;
  const x = (i) => 20 + (i / 6) * 300, y = (kg) => 20 + ((hi - kg) / (hi - lo || 1)) * 120;
  // 부드러운 곡선 (S자 감소)
  const path = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(start + (goal - start) * (0.5 - Math.cos(Math.PI * i / 6) / 2)).toFixed(1)}`).join(' ');
  return `<svg class="curve" viewBox="0 0 340 170" role="img" aria-label="${start}kg에서 ${goal}kg까지">
    <defs><linearGradient id="cg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b7bff" stop-opacity=".25"/><stop offset="1" stop-color="#2b7bff" stop-opacity="0"/></linearGradient></defs>
    <path d="${path} L320,160 L20,160 Z" fill="url(#cg)"/><path d="${path}" fill="none" stroke="#2b7bff" stroke-width="3" stroke-linecap="round"/>
    <circle cx="20" cy="${y(start)}" r="6" fill="#7fb0ff"/><circle cx="320" cy="${y(goal)}" r="6" fill="#2b7bff"/>
    <g font-size="13" font-weight="800" fill="#fff"><rect x="2" y="${y(start) - 34}" rx="8" width="56" height="24" fill="#7fb0ff"/><text x="30" y="${y(start) - 17}" text-anchor="middle">${start}kg</text>
    <rect x="282" y="${y(goal) - 34}" rx="8" width="56" height="24" fill="#2b7bff"/><text x="310" y="${y(goal) - 17}" text-anchor="middle">${goal}kg</text></g>
    <text x="20" y="168" font-size="11" fill="#8b9099">지금</text><text x="320" y="168" font-size="11" fill="#8b9099" text-anchor="end">약 ${weeks}주 후</text></svg>`;
}

export function goalCardHtml(p, signed) {
  const t = targetKcal(p), m = macros(t, p.diet);
  return `<div class="goal-card"><h2 class="goal-title">🏅 나의 목표 🏅</h2>
    <div class="goal-who">${p.sex === 'f' ? '여' : '남'} / ${esc(p.age)}세 · ${esc(p.height)}cm · 활동량 ${ACTIVITY.find((a) => a.id === p.activity)?.label ?? '-'} · ${DIETS.find((d) => d.id === p.diet)?.label ?? '일반'}식단</div>
    <div class="goal-grid"><div><small>시작 체중</small><b>${esc(p.weight)} kg</b></div><div class="arrow">→</div><div><small>목표 체중</small><b>${esc(p.goalWeight)} kg</b></div>
      <div><small>목표 칼로리</small><b>${t} kcal</b></div><div></div><div><small>목표 탄단지</small><b>${m.pct.carb}:${m.pct.protein}:${m.pct.fat}</b></div></div>
    <div class="goal-sign"><span>${new Date(p.signedAt || Date.now()).toLocaleDateString('ko-KR')}</span><span>(서명)</span>
      <button class="stamp ${signed ? 'on' : ''}" data-sign aria-label="서명하기">${signed ? '서명<br>완료' : '눌러서<br>서명'}</button></div></div>`;
}

export function startOnboarding(overlay, current, { onDone, onSkip }) {
  const p = {
    sex: null, age: '', height: '', weight: '', goalWeight: '', goals: [], habits: [], level: null, activity: null,
    speed: 'rec', water: null, diet: 'normal', remindAt: '22:00', ...current,
  };
  let i = 0;
  const num = (k, unit, ph, min, max) => `<label class="ob-num"><input type="number" inputmode="decimal" data-k="${k}" value="${esc(p[k])}" placeholder="${ph}" min="${min}" max="${max}"><span>${unit}</span></label>`;
  const valid = {
    body: () => p.age >= 10 && p.age <= 100 && p.height >= 100 && p.height <= 230 && p.weight >= 30 && p.weight <= 250,
    goalw: () => p.goalWeight >= 30 && p.goalWeight <= 250,
  };

  const steps = [
    { id: 'sex', title: '성별을 알려주세요', sub: '기초대사량 계산에 필요해요', html: () => optionCards(SEXES, p.sex), pick: 'sex', ok: () => p.sex },
    { id: 'body', title: '나이와 키, 몸무게는요?', sub: '이 정보는 내 폰에만 저장돼요', html: () => num('age', '세', '예: 30', 10, 100) + num('height', 'cm', '예: 170', 100, 230) + num('weight', 'kg', '예: 70', 30, 250), ok: valid.body },
    { id: 'goals', title: '어떤 몸을 원하나요?', sub: '여러 개 선택할 수 있어요', html: () => optionCards(GOALS, p.goals, { multi: true }), multi: 'goals', ok: () => p.goals.length },
    { id: 'habits', title: '평소에 어떤 운동을 하나요?', sub: '여러 개 선택할 수 있어요', html: () => optionCards(HABITS, p.habits, { multi: true }), multi: 'habits', ok: () => p.habits.length },
    { id: 'level', title: '피트니스 레벨이<br>어떻게 되나요?', sub: '운동 강도를 맞춰 드릴게요', html: () => `<div class="ob-options">${LEVELS.map((l) => `<button class="ob-opt ${p.level === l.id ? 'on' : ''}" data-v="${l.id}" aria-pressed="${p.level === l.id}">
      <span class="ob-emoji bolts">${[1, 2, 3].map((n) => `<i class="${n <= l.bolts ? 'on' : ''}">⚡</i>`).join('')}</span><span><b>${l.label}</b><small>${l.desc}</small></span></button>`).join('')}</div>`, pick: 'level', ok: () => p.level },
    { id: 'activity', title: '평소 활동량을 알려주세요', sub: '', html: () => optionCards(ACTIVITY, p.activity, { desc: true }), pick: 'activity', ok: () => p.activity },
    { id: 'goalw', title: '목표 체중은요?', sub: () => (p.weight ? `지금 ${p.weight}kg · BMI ${bmi(+p.weight, +p.height)} (${bmiLabel(bmi(+p.weight, +p.height))})` : ''),
      html: () => num('goalWeight', 'kg', '예: 65', 30, 250) + (p.goalWeight && p.height ? `<p class="ob-hint">목표 BMI ${bmi(+p.goalWeight, +p.height)} · ${bmiLabel(bmi(+p.goalWeight, +p.height))}</p>` : ''), ok: valid.goalw },
    { id: 'speed', when: () => +p.goalWeight < +p.weight, title: () => `${p.goalWeight}kg를 얼마나 빨리<br>달성하고 싶나요?`, sub: '원하는 수준에 맞는 계획을 세워드릴게요',
      html: () => { const pr = prof(); return `<div class="ob-speed"><div class="big-blue">${weeksToGoal(pr)}주<small>면</small></div><p>달성할 것으로 예상돼요</p>
        <input type="range" min="0" max="2" step="1" value="${SPEEDS.findIndex((s) => s.id === p.speed)}" data-range aria-label="속도">
        <div class="ob-speed-labels">${SPEEDS.map((s) => `<span>${s.label}</span>`).join('')}</div>
        ${p.speed === 'fast' ? '<p class="ob-hint warn">빠른 감량은 근육 손실·요요가 올 수 있어요. 처음엔 추천 속도를 권해요.</p>' : ''}</div>`; }, ok: () => true },
    { id: 'water', title: '하루에 물은<br>얼마나 마시나요?', sub: '물은 신진대사를 높여 체중 관리에 중요해요', html: () => optionCards(WATER, p.water), pick: 'water', ok: () => p.water },
    { id: 'remind', title: '운동 알림은<br>몇 시에 받을까요?', sub: '운동할 때까지 30분마다 다시 알려줘요', html: () => `<label class="ob-num"><input type="time" data-k="remindAt" value="${esc(p.remindAt)}"><span></span></label>`, ok: () => p.remindAt },
  ];
  const active = () => steps.filter((s) => !s.when || s.when());
  const prof = () => ({ ...p, age: +p.age, height: +p.height, weight: +p.weight, goalWeight: +p.goalWeight });
  const val = (v) => (typeof v === 'function' ? v() : v);

  function frame(inner, { back = true, progress = null, button = '다음', disabled = false, dark = false, skip = false } = {}) {
    overlay.innerHTML = `<div class="ob ${dark ? 'dark' : ''}">
      <div class="ob-top">${back ? '<button class="ob-back" data-back aria-label="뒤로">←</button>' : '<span></span>'}${skip ? '<button class="ob-skip" data-skip>나중에 하기</button>' : ''}</div>
      ${progress != null ? `<div class="ob-progress"><i style="width:${progress}%"></i></div>` : ''}
      <div class="ob-body">${inner}</div>
      ${button ? `<div class="ob-bottom"><button class="ob-next" data-next ${disabled ? 'disabled' : ''}>${button}</button></div>` : ''}</div>`;
    overlay.hidden = false; document.body.style.overflow = 'hidden'; overlay.scrollTop = 0;
  }

  function showStep() {
    const list = active(), s = list[i];
    frame(`<h1 class="ob-title">${val(s.title)}</h1>${val(s.sub) ? `<p class="ob-sub">${val(s.sub)}</p>` : ''}${s.html()}`,
      { back: i > 0 || !!onSkip, skip: i === 0 && !!onSkip, progress: ((i + 1) / (list.length + 1)) * 100, disabled: !s.ok() });
    const next = overlay.querySelector('[data-next]');
    const refresh = () => { next.disabled = !s.ok(); };
    overlay.querySelectorAll('.ob-opt').forEach((b) => b.addEventListener('click', () => {
      if (s.pick) { p[s.pick] = b.dataset.v; showStep(); if (s.id !== 'water') setTimeout(go, 220); return; }
      const arr = p[s.multi], v = b.dataset.v;
      if (v === 'none') p[s.multi] = arr.includes('none') ? [] : ['none'];
      else p[s.multi] = arr.includes(v) ? arr.filter((x) => x !== v) : [...arr.filter((x) => x !== 'none'), v];
      showStep();
    }));
    overlay.querySelectorAll('[data-k]').forEach((inp) => inp.addEventListener('input', () => {
      p[inp.dataset.k] = inp.value; refresh();
      if (s.id === 'goalw') { const h = overlay.querySelector('.ob-hint'); const v = bmi(+p.goalWeight, +p.height);
        if (p.goalWeight >= 30) { if (h) h.textContent = `목표 BMI ${v} · ${bmiLabel(v)}`; else inp.closest('label').insertAdjacentHTML('afterend', `<p class="ob-hint">목표 BMI ${v} · ${bmiLabel(v)}</p>`); } }
    }));
    overlay.querySelector('[data-range]')?.addEventListener('input', (e) => { p.speed = SPEEDS[+e.target.value].id; showStep(); });
    next.addEventListener('click', go);
    overlay.querySelector('[data-back]')?.addEventListener('click', () => { if (i === 0) return onSkip?.(); i--; showStep(); });
    overlay.querySelector('[data-skip]')?.addEventListener('click', () => onSkip?.());
    overlay.querySelector('input')?.focus({ preventScroll: true });
  }
  function go() {
    const list = active();
    if (!list[i].ok()) return;
    if (i < list.length - 1) { i++; showStep(); } else loading();
  }

  function loading() {
    const pr = prof();
    const lines = [`${pr.age}세 ${pr.sex === 'f' ? '여성' : '남성'}`, `키 ${pr.height}cm, 현재 체중 ${pr.weight}kg`, `목표 체중 ${pr.goalWeight}kg`,
      `목표는 ${p.goals.map((g) => GOALS.find((x) => x.id === g)?.label).join(', ')}`, `평소 활동량 ${ACTIVITY.find((a) => a.id === p.activity)?.label}`];
    frame(`<div class="ob-loading"><div class="spot">🏋️</div><div class="pct" data-pct>0%</div><div class="bar"><i data-bar></i></div>
      <p>추천 계획 만드는 중…</p><div class="ob-lines" data-lines></div></div>`, { back: false, dark: true, button: '추천 계획 확인하기', disabled: true });
    const pct = overlay.querySelector('[data-pct]'), bar = overlay.querySelector('[data-bar]'), box = overlay.querySelector('[data-lines]'), btn = overlay.querySelector('[data-next]');
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let n = reduce ? 100 : 0;
    const tick = () => {
      n = Math.min(100, n + 4); pct.textContent = `${n}%`; bar.style.width = `${n}%`;
      const show = Math.ceil((n / 100) * lines.length);
      while (box.children.length < show) box.insertAdjacentHTML('afterbegin', `<p>${esc(lines[box.children.length])}</p>`);
      if (n >= 100) { btn.disabled = false; return; }
      setTimeout(tick, 60);
    };
    tick();
    btn.addEventListener('click', result);
  }

  function result() {
    const pr = prof(), w = weeksToGoal(pr);
    frame(`<h1 class="ob-title">추천 계획 완성!<br>${w ? `<span class="blue">약 ${w}주</span>면 목표를 달성해요` : '<span class="blue">지금 체중을 유지</span>하며 몸을 만들어요'}</h1>
      <ul class="ob-kcal"><li><span>🔥 내 기초 대사량</span><b>${bmr(pr)}kcal</b></li><li><span>👟 내 활동 대사량</span><b>${tdee(pr)}kcal</b></li></ul>
      <div class="ob-target"><span>목표 칼로리</span><b>${targetKcal(pr)}kcal</b></div>
      ${w ? curveSvg(pr.weight, pr.goalWeight, w) : ''}
      <p class="ob-hint">운동을 꾸준히 하면 근육이 늘어 기초대사량도 올라가요. 목표는 설정에서 언제든 바꿀 수 있어요.</p>`, { button: '다음으로', back: false });
    overlay.querySelector('[data-next]').addEventListener('click', diet);
  }

  function diet() {
    frame(`<h1 class="ob-title">마지막으로<br>식단 계획 선택!</h1><p class="ob-sub">식단에 맞는 탄단지 섭취량도 계산해 볼게요</p>${optionCards(DIETS, p.diet, { desc: true })}`, { button: '다음', back: false });
    overlay.querySelectorAll('.ob-opt').forEach((b) => b.addEventListener('click', () => { p.diet = b.dataset.v; macroStep(); }));
    overlay.querySelector('[data-next]').addEventListener('click', macroStep);
  }

  function macroStep() {
    const t = targetKcal(prof()), m = macros(t, p.diet);
    const row = (k, label, mul) => `<div class="ob-macro"><small>${label}</small><div class="row"><span class="box">${m[k]} <i>g</i></span><span class="mul">× ${mul}</span><span class="kc"><b>${m.kcal[k]}kcal</b><small>${m.pct[k]}%</small></span></div></div>`;
    frame(`<h1 class="ob-title">추천 탄단지<br>계산 완료! 🥩🍎🍠</h1>${row('carb', '순탄수', 4)}${row('protein', '단백질', 4)}${row('fat', '지방', 9)}
      <div class="ob-total"><span>🔥 내 목표 칼로리</span><b>${t}kcal</b></div>`, { button: '다음', back: true });
    overlay.querySelector('[data-back]').addEventListener('click', diet);
    overlay.querySelector('[data-next]').addEventListener('click', goalCard);
  }

  function goalCard() {
    let signed = false;
    const draw = () => {
      frame(goalCardHtml({ ...prof(), signedAt: Date.now() }, signed) + `<p class="ob-hint">${signed ? '약속했어요! 이제 시작해요 💪' : '도장을 눌러 나와의 약속에 서명해주세요'}</p>`, { button: '시작하기', disabled: !signed, back: false });
      overlay.querySelector('[data-sign]').addEventListener('click', () => { signed = true; navigator.vibrate?.(40); draw(); });
      overlay.querySelector('[data-next]').addEventListener('click', () => onDone({ ...prof(), signedAt: Date.now() }));
    };
    draw();
  }

  showStep();
}
