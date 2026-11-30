// 직접 그린 캐릭터 '근육콩' — 단계(알→전설), 기분, 근육(힘 능력치), 아이템에 따라 모습이 바뀐다
const FACES = {
  happy: '<path d="M88 104 q12 12 24 0" class="ln"/>', smile: '<path d="M90 106 q10 8 20 0" class="ln"/>',
  calm: '<path d="M92 107 h16" class="ln"/>', meh: '<path d="M91 108 q9 -4 18 0" class="ln"/>',
  sad: '<path d="M90 110 q10 -9 20 0" class="ln"/><path d="M76 96 q-2 6 2 9" class="tear"/>',
};
const EYES = {
  happy: '<path d="M78 92 q5 -6 10 0 M112 92 q5 -6 10 0" class="ln"/>',
  default: '<circle cx="83" cy="92" r="4.5" class="eye"/><circle cx="117" cy="92" r="4.5" class="eye"/><circle cx="84.5" cy="90.5" r="1.5" fill="#fff"/><circle cx="118.5" cy="90.5" r="1.5" fill="#fff"/>',
  sad: '<path d="M78 90 l10 3 M122 90 l-10 3" class="ln"/><circle cx="83" cy="95" r="3.5" class="eye"/><circle cx="117" cy="95" r="3.5" class="eye"/>',
};

export function characterSvg({ stage = 'egg', face = 'smile', items = [], power = 0, size = 220, flex = false } = {}) {
  const has = (i) => items.includes(i);
  if (stage === 'egg') {
    const crack = face === 'happy' || power > 0;
    return `<svg class="chara egg" viewBox="0 0 200 220" width="${size}" height="${size * 1.1}" role="img" aria-label="알 단계 캐릭터">
      <ellipse cx="100" cy="200" rx="46" ry="8" class="shadow"/>
      <g class="bob"><path d="M100 40 C62 40 46 110 50 150 C54 186 146 186 150 150 C154 110 138 40 100 40Z" class="eggshell"/>
      <circle cx="82" cy="90" r="8" class="spot"/><circle cx="120" cy="120" r="11" class="spot"/><circle cx="90" cy="150" r="6" class="spot"/>
      ${crack ? '<path d="M70 118 l12 -8 l8 10 l10 -12 l10 10 l12 -8" class="crack"/>' : ''}</g></svg>`;
  }
  const scale = { baby: 0.72, kid: 0.85, teen: 0.95, king: 1.05, legend: 1.1 }[stage] ?? 0.9;
  const m = Math.min(1, power / 100); // 근육 정도
  const big = ['teen', 'king', 'legend'].includes(stage);
  const bicep = 7 + m * 9 + (big ? 4 : 0);
  const skin = stage === 'legend' ? 'legend' : 'skin';
  const armL = flex ? 'M58 120 q-22 -6 -24 -34' : 'M58 122 q-18 12 -16 34';
  const armR = flex ? 'M142 120 q22 -6 24 -34' : 'M142 122 q18 12 16 34';
  const handL = flex ? [34, 84] : [42, 158];
  const handR = flex ? [166, 84] : [158, 158];
  const bicepL = flex ? [44, 104] : [50, 138];
  const bicepR = flex ? [156, 104] : [150, 138];
  return `<svg class="chara ${stage}" viewBox="0 0 200 220" width="${size}" height="${size * 1.1}" role="img" aria-label="${stage} 단계 캐릭터">
    <ellipse cx="100" cy="204" rx="${48 * scale}" ry="8" class="shadow"/>
    <g class="bob" transform="translate(100 200) scale(${scale}) translate(-100 -200)">
      ${has('cape') ? '<path d="M70 96 L40 196 Q100 214 160 196 L130 96 Z" class="cape"/>' : ''}
      <path d="M78 176 v18 q0 6 8 6 h6 v-24 M122 176 v18 q0 6 -8 6 h-6 v-24" class="${skin} leg"/>
      ${has('sneakers') ? '<path d="M74 192 h22 q6 0 6 8 h-30 q-4 -8 2 -8Z M104 192 h22 q6 0 4 8 h-30 q0 -8 4 -8Z" class="shoe"/>' : ''}
      <path d="${armL}" class="${skin} arm"/><path d="${armR}" class="${skin} arm"/>
      <circle cx="${bicepL[0]}" cy="${bicepL[1]}" r="${bicep}" class="${skin}"/><circle cx="${bicepR[0]}" cy="${bicepR[1]}" r="${bicep}" class="${skin}"/>
      <circle cx="${handL[0]}" cy="${handL[1]}" r="7" class="${skin}"/><circle cx="${handR[0]}" cy="${handR[1]}" r="7" class="${skin}"/>
      ${has('dumbbell') ? `<g class="dumb" transform="translate(${handR[0]} ${handR[1]})"><rect x="-14" y="-2.5" width="28" height="5" rx="2"/><rect x="-18" y="-9" width="7" height="18" rx="2"/><rect x="11" y="-9" width="7" height="18" rx="2"/></g>` : ''}
      <path d="M100 46 C66 46 54 84 54 124 C54 166 74 184 100 184 C126 184 146 166 146 124 C146 84 134 46 100 46Z" class="${skin} body"/>
      ${big ? '<path d="M92 128 v34 M108 128 v34 M86 140 h28 M86 152 h28" class="abs"/><path d="M74 118 q13 8 26 0 q13 8 26 0" class="pec"/>' : ''}
      <ellipse cx="74" cy="104" rx="7" ry="4" class="blush"/><ellipse cx="126" cy="104" rx="7" ry="4" class="blush"/>
      ${face === 'happy' ? EYES.happy : face === 'sad' ? EYES.sad : EYES.default}
      ${FACES[face] || FACES.smile}
      ${has('headband') ? '<path d="M58 74 q42 -18 84 0 v10 q-42 -18 -84 0Z" class="band"/><path d="M140 78 l14 -4 l-4 12Z" class="band"/>' : ''}
      ${has('medal') ? '<path d="M92 112 l8 22 l8 -22" class="ribbon"/><circle cx="100" cy="138" r="8" class="medal"/>' : ''}
      ${has('crown') ? '<path d="M78 52 l6 -22 l10 14 l6 -18 l6 18 l10 -14 l6 22Z" class="crown"/>' : ''}
      ${stage === 'baby' ? '<path d="M100 46 q-4 -12 6 -16" class="ln sprout"/>' : ''}
    </g></svg>`;
}
