// 앞·뒤 몸 그림에 운동별 자극 부위를 색칠한다 (화면 없이도 쓰는 순수 함수 → 테스트 가능)
export const MUSCLES = {
  chest: '가슴', shoulders: '어깨', biceps: '팔 앞(이두)', triceps: '팔 뒤(삼두)', forearms: '아래팔',
  abs: '복근', obliques: '옆구리', neck: '목 앞(깊은 목근육)', traps: '목 뒤·승모근', upperback: '등 위쪽',
  lowerback: '허리', glutes: '엉덩이', quads: '허벅지 앞', hamstrings: '허벅지 뒤', calves: '종아리',
};

// [근육, 모양] — 모양은 타원 [cx, cy, rx, ry, 회전] 또는 path 문자열. x는 0~100 기준(뒤 그림은 +100)
const FRONT = [
  ['neck', [50, 27, 4, 4]],
  ['shoulders', [31, 39, 7, 6, -20]], ['shoulders', [69, 39, 7, 6, 20]],
  ['chest', [41, 47, 9, 7]], ['chest', [59, 47, 9, 7]],
  ['biceps', [25, 55, 4.5, 11]], ['biceps', [75, 55, 4.5, 11]],
  ['forearms', [22, 84, 4, 11]], ['forearms', [78, 84, 4, 11]],
  ['abs', 'M43 57 h14 a2 2 0 0 1 2 2 v28 q-9 6 -18 0 v-28 a2 2 0 0 1 2 -2z'],
  ['obliques', [36, 72, 3.5, 12]], ['obliques', [64, 72, 3.5, 12]],
  ['quads', [41, 120, 7, 17]], ['quads', [59, 120, 7, 17]],
  ['calves', [41, 158, 4, 12]], ['calves', [59, 158, 4, 12]],
];
const BACK = [
  ['traps', 'M38 33 q12 -6 24 0 l-6 14 h-12z'],
  ['shoulders', [31, 39, 7, 6, -20]], ['shoulders', [69, 39, 7, 6, 20]],
  ['upperback', [40, 57, 9, 12, 8]], ['upperback', [60, 57, 9, 12, -8]],
  ['lowerback', [50, 81, 9, 8]],
  ['triceps', [25, 55, 4.5, 11]], ['triceps', [75, 55, 4.5, 11]],
  ['forearms', [22, 84, 4, 11]], ['forearms', [78, 84, 4, 11]],
  ['glutes', [42, 101, 8.5, 8.5]], ['glutes', [58, 101, 8.5, 8.5]],
  ['hamstrings', [41, 126, 6.5, 14]], ['hamstrings', [59, 126, 6.5, 14]],
  ['calves', [41, 156, 5.5, 12]], ['calves', [59, 156, 5.5, 12]],
];
// 몸 바탕(실루엣)
const BODY = [
  '<circle cx="50" cy="13" r="9"/>', '<rect x="46" y="21" width="8" height="9" rx="2"/>',
  '<path d="M30 33 Q50 28 70 33 L67 92 Q50 98 33 92 Z"/>', '<path d="M33 89 H67 L66 107 H34 Z"/>',
  '<rect x="19" y="35" width="12" height="36" rx="6"/>', '<rect x="69" y="35" width="12" height="36" rx="6"/>',
  '<rect x="17" y="70" width="10" height="30" rx="5"/>', '<rect x="73" y="70" width="10" height="30" rx="5"/>',
  '<circle cx="22" cy="104" r="4"/>', '<circle cx="78" cy="104" r="4"/>',
  '<rect x="33" y="100" width="16" height="42" rx="8"/>', '<rect x="51" y="100" width="16" height="42" rx="8"/>',
  '<rect x="35" y="140" width="12" height="34" rx="6"/>', '<rect x="53" y="140" width="12" height="34" rx="6"/>',
  '<ellipse cx="41" cy="178" rx="6" ry="3"/>', '<ellipse cx="59" cy="178" rx="6" ry="3"/>',
].join('');

function shape(s) {
  if (typeof s === 'string') return `<path d="${s}"/>`;
  const [cx, cy, rx, ry, rot = 0] = s;
  return `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"${rot ? ` transform="rotate(${rot} ${cx} ${cy})"` : ''}/>`;
}
function side(list, muscles, dx, label) {
  const cls = (m) => (muscles.primary.includes(m) ? 'mp' : muscles.secondary.includes(m) ? 'ms' : 'mn');
  return `<g transform="translate(${dx} 0)"><g class="silhouette">${BODY}</g>` +
    list.map(([m, s]) => shape(s).replace(/^<(\w+)/, `<$1 class="${cls(m)}" data-m="${m}"`)).join('') +
    `<text x="50" y="194" text-anchor="middle">${label}</text></g>`;
}

export function regionsOf(view) { return (view === 'front' ? FRONT : BACK).map(([m]) => m); }

export function bodyMapSvg(muscles) {
  return `<svg class="bodymap" viewBox="0 0 200 198" role="img" aria-label="자극 부위: ${muscles.primary.map((m) => MUSCLES[m]).join(', ')}">` +
    side(FRONT, muscles, 0, '앞') + side(BACK, muscles, 100, '뒤') + '</svg>';
}

// 막대 그림에서 색칠할 마디: 주 자극이 있는 곳은 hot, 보조는 warm
const SEG = {
  legs: ['quads', 'glutes', 'hamstrings', 'calves'],
  arms: ['chest', 'shoulders', 'biceps', 'triceps', 'forearms'],
  body: ['chest', 'abs', 'obliques', 'upperback', 'lowerback', 'traps'],
  head: ['neck', 'traps'],
};
export function segmentHeat(muscles) {
  const out = {};
  for (const [seg, list] of Object.entries(SEG)) {
    out[seg] = list.some((m) => muscles.primary.includes(m)) ? 'hot' : list.some((m) => muscles.secondary.includes(m)) ? 'warm' : '';
  }
  return out;
}
