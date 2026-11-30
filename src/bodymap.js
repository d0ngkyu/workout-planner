// 근육 이름과 앞·뒤 근육 지도, 사람 그림 위 근육 표시
import { MUSCLE_POLYS } from './muscle-data.js';

export const MUSCLES = {
  chest: '대흉근 (가슴)', shoulders: '삼각근 (어깨)', biceps: '상완이두근 (팔 앞)', triceps: '상완삼두근 (팔 뒤)', forearms: '전완근 (아래팔)',
  abs: '복직근 (복근)', obliques: '복사근 (옆구리)', neck: '심부 목굴곡근 (목 앞)', traps: '승모근 (목 뒤·어깨 위)', upperback: '능형근·광배근 (등 위쪽)',
  lowerback: '척추기립근 (허리)', glutes: '대둔근 (엉덩이)', quads: '대퇴사두근 (허벅지 앞)', hamstrings: '햄스트링 (허벅지 뒤)', calves: '비복근 (종아리)',
};
export const short = (m) => MUSCLES[m].replace(/.*\((.*)\)/, '$1');

function side(list, muscles, dx, label) {
  const cls = (m) => (muscles.primary.includes(m) ? 'mp' : muscles.secondary.includes(m) ? 'ms' : m === 'head' ? 'mh' : 'mn');
  return `<g transform="translate(${dx} 12)">` +
    list.map(([m, pts]) => pts.map((p) => `<polygon class="${cls(m)}" data-m="${m}" points="${p}"/>`).join('')).join('') +
    `<text x="50" y="-2" text-anchor="middle">${label}</text></g>`;
}
export function regionsOf(view) { return MUSCLE_POLYS[view].map(([m]) => m); }

export function bodyMapSvg(muscles) {
  return `<svg class="bodymap" viewBox="-2 0 214 214" role="img" aria-label="주요 근육: ${muscles.primary.map(short).join(', ')}">` +
    `<defs><pattern id="hatch" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="3" height="3" class="hatch-bg"/><line x1="0" y1="0" x2="0" y2="3" class="hatch-line"/></pattern></defs>` +
    side(MUSCLE_POLYS.front, muscles, 0, '앞면') + side(MUSCLE_POLYS.back, muscles, 110, '뒷면') + '</svg>';
}

// 실제 사람 그림 위에 근육 칠하기 (그림은 512×512, hl = [[근육, cx, cy, rx, ry, 회전], ...])
export function artHighlight(artId, frame, hl, muscles, { cls = '' } = {}) {
  if (!artId) return '';
  const shapes = (hl || []).map(([m, cx, cy, rx, ry, rot = 0]) =>
    `<ellipse class="${muscles.primary.includes(m) ? 'hp' : 'hs'}" cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" transform="rotate(${rot} ${cx} ${cy})"/>`).join('');
  return `<div class="hl-art ${cls}"><svg viewBox="0 0 512 512" aria-hidden="true"><filter id="soft"><feGaussianBlur stdDeviation="5"/></filter><g filter="url(#soft)">${shapes}</g></svg>` +
    `<img src="art/${artId}/frame-${frame || 1}.svg" alt="근육 위치를 표시한 운동 그림"></div>`;
}
