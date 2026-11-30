// 실제 사람 그림 3장을 1→2→3→2… 순서로 넘기며 움직임을 보여준다. 누르면 멈춤/재생.
import { artFrames } from './exercises.js';

export function mountArt(container, artId, { speed = 750, strip = true } = {}) {
  const frames = artFrames(artId);
  if (!frames.length) { container.replaceChildren(); return () => {}; }
  const box = document.createElement('div');
  box.className = strip ? 'art' : 'art compact';
  box.innerHTML = `<div class="art-main" role="button" tabindex="0" aria-label="누르면 멈춤/재생">
      ${frames.map((src, i) => `<img src="${src}" alt="동작 ${i + 1}단계" ${i ? 'hidden' : ''} decoding="async">`).join('')}
      <span class="art-state">▶ 움직이는 중 · 누르면 멈춤</span></div>
    <div class="art-strip">${frames.map((src, i) => `<button data-i="${i}" aria-label="${i + 1}단계 보기"><img src="${src}" alt=""><span>${i + 1}</span></button>`).join('')}</div>`;
  container.replaceChildren(box);
  const imgs = [...box.querySelectorAll('.art-main img')], thumbs = [...box.querySelectorAll('.art-strip button')];
  const state = box.querySelector('.art-state');
  const order = [0, 1, 2, 1];
  let step = 0, timer = 0, playing = !matchMedia('(prefers-reduced-motion: reduce)').matches;

  function show(i) {
    imgs.forEach((im, n) => { im.hidden = n !== i; });
    thumbs.forEach((t, n) => t.classList.toggle('on', n === i));
  }
  function play() {
    clearInterval(timer); playing = true; state.textContent = '▶ 움직이는 중 · 누르면 멈춤';
    timer = setInterval(() => { if (!box.isConnected) return clearInterval(timer); step = (step + 1) % order.length; show(order[step]); }, speed);
  }
  function pause(i) { clearInterval(timer); playing = false; state.textContent = '⏸ 멈춤 · 누르면 다시 움직여요'; if (i != null) show(i); }
  const main = box.querySelector('.art-main');
  main.addEventListener('click', () => (playing ? pause() : play()));
  main.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); main.click(); } });
  thumbs.forEach((t) => t.addEventListener('click', () => pause(Number(t.dataset.i))));
  show(0);
  if (playing) play(); else pause(0);
  return () => clearInterval(timer);
}
