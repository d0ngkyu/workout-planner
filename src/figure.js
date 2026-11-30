// 막대 사람 그림: 두 자세 사이를 부드럽게 오가며 움직임을 보여준다.
const NS = 'http://www.w3.org/2000/svg';
const JOINTS = ['head', 'sh', 'mid', 'el', 'hand', 'hip', 'knee', 'foot'];

function withMid(f) { return { ...f, mid: f.mid || [(f.sh[0] + f.hip[0]) / 2, (f.sh[1] + f.hip[1]) / 2] }; }

export function mountFigure(container, frames, { period = 2600, heat = {} } = {}) {
  const a = withMid(frames[0]), b = withMid(frames[1]);
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.setAttribute('class', 'figure');
  svg.setAttribute('role', 'img');
  svg.innerHTML = '<line class="ground" x1="2" y1="91" x2="98" y2="91"/>' +
    `<polyline class="body ${heat.body || ''}" data-p="sh,mid,hip"/><polyline class="limb ${heat.arms || ''}" data-p="sh,el,hand"/>` +
    `<polyline class="limb ${heat.legs || ''}" data-p="hip,knee,foot"/><circle class="head ${heat.head || ''}" r="6"/>`;
  container.replaceChildren(svg);
  const lines = [...svg.querySelectorAll('polyline')];
  const head = svg.querySelector('circle');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let raf = 0, t0 = performance.now();

  function draw(t) {
    const pos = {};
    for (const j of JOINTS) pos[j] = [a[j][0] + (b[j][0] - a[j][0]) * t, a[j][1] + (b[j][1] - a[j][1]) * t];
    for (const l of lines) l.setAttribute('points', l.dataset.p.split(',').map((j) => pos[j].join(',')).join(' '));
    head.setAttribute('cx', pos.head[0]); head.setAttribute('cy', pos.head[1]);
  }
  function loop(now) {
    if (!svg.isConnected) return;
    const phase = ((now - t0) % period) / period;            // 0→1
    const tri = phase < 0.5 ? phase * 2 : 2 - phase * 2;      // 0→1→0
    draw(0.5 - Math.cos(Math.PI * tri) / 2);                  // 부드럽게
    raf = requestAnimationFrame(loop);
  }
  if (reduce) draw(1); else raf = requestAnimationFrame(loop);
  return () => cancelAnimationFrame(raf);
}
