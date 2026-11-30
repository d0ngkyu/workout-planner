// 직접 그린 캐릭터들 — 종류(콩·고양이·강아지·병아리·공룡·토끼), 단계(알→전설), 기분, 근육(힘), 아이템에 따라 모습이 바뀐다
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

// 키울 수 있는 캐릭터 종류 (모두 이 앱에서 직접 그린 원본)
export const SPECIES = {
  bean: { name: '근육콩', kind: '콩', color: '#ffb27a', dark: '#c8733e' },
  cat: { name: '냥근이', kind: '고양이', color: '#f7a440', dark: '#c06a12' },
  dog: { name: '멍근이', kind: '강아지', color: '#e8c08e', dark: '#8a5a2b' },
  chick: { name: '삐약근', kind: '병아리', color: '#ffd84d', dark: '#d69a00' },
  dino: { name: '근룡이', kind: '공룡', color: '#7fd08a', dark: '#2e8a45' },
  bunny: { name: '토근이', kind: '토끼', color: '#f6eef6', dark: '#c98fb4' },
};
const fillS = (c) => `style="fill:${c}"`;

// 종류별 몸 뒤(behind)·앞(front) 그림
function parts(sp, c, d) {
  const sk = `class="skin" ${fillS(c)}`;
  switch (sp) {
    case 'cat': return {
      behind: `<path d="M140 172 q44 -6 32 -56" class="ln" style="stroke:${c};stroke-width:12"/>`,
      front: `<path d="M64 80 L66 34 L94 54 Z M136 80 L134 34 L106 54 Z" ${sk}/><path d="M70 66 L71 46 L86 56Z M130 66 L129 46 L114 56Z" style="fill:#ff9fb0"/>
        <path d="M92 58 v9 M100 55 v11 M108 58 v9" class="ln" style="stroke:${d}"/><path d="M62 100 h-20 M62 106 l-18 5 M138 100 h20 M138 106 l18 5" class="ln" style="stroke-width:2"/>` };
    case 'dog': return {
      behind: `<path d="M142 168 q26 -4 28 -30" class="ln" style="stroke:${c};stroke-width:11"/>`,
      front: `<ellipse cx="60" cy="82" rx="12" ry="24" transform="rotate(18 60 82)" class="skin" ${fillS(d)}/><ellipse cx="140" cy="82" rx="12" ry="24" transform="rotate(-18 140 82)" class="skin" ${fillS(d)}/>
        <ellipse cx="100" cy="99" rx="6" ry="4.5" class="eye"/><ellipse cx="118" cy="66" rx="10" ry="8" style="fill:${d};opacity:.35"/>` };
    case 'chick': return {
      behind: '',
      front: `<path d="M98 47 q-6 -14 4 -20 M102 47 q6 -12 14 -12" class="ln"/><path d="M93 97 L107 97 L100 105Z" style="fill:#ff9a2e;stroke:#2b2b2b;stroke-width:2;stroke-linejoin:round"/>
        <path d="M56 130 q-12 6 -10 20 q10 -2 14 -10" ${sk}/>` };
    case 'dino': return {
      behind: `<path d="M138 150 q40 8 50 -6 q-14 20 -48 22Z" ${sk}/>`,
      front: `<path d="M82 54 l6 -16 l7 13Z M96 48 l6 -17 l7 16Z M110 51 l7 -15 l5 17Z" class="skin" ${fillS(d)}/><ellipse cx="100" cy="150" rx="26" ry="22" style="fill:#d9f5c9;opacity:.8"/>` };
    case 'bunny': return {
      behind: `<ellipse cx="82" cy="30" rx="11" ry="30" transform="rotate(-8 82 30)" ${sk}/><ellipse cx="118" cy="30" rx="11" ry="30" transform="rotate(8 118 30)" ${sk}/>
        <ellipse cx="82" cy="32" rx="5" ry="21" transform="rotate(-8 82 32)" style="fill:#ffb3c8"/><ellipse cx="118" cy="32" rx="5" ry="21" transform="rotate(8 118 32)" style="fill:#ffb3c8"/>
        <circle cx="146" cy="170" r="10" class="skin" style="fill:#fff"/>`,
      front: `<path d="M96 108 v5 h8 v-5" style="fill:#fff;stroke:#2b2b2b;stroke-width:1.5"/>` };
    default: return { behind: '', front: '' };
  }
}

// 아이템: 같은 자리(slot)에는 하나만 착용
export const SLOTS = { head: '머리', top: '머리 위', face: '얼굴', ears: '귀', neck: '목', back: '등', handR: '오른손', handL: '왼손', wrist: '손목', waist: '허리', feet: '발' };
export const ITEM_SLOT = { headband: 'head', cap: 'head', crown: 'head', halo: 'top', sunglasses: 'face', headphones: 'ears', medal: 'neck', scarf: 'neck',
  cape: 'back', wings: 'back', dumbbell: 'handR', bottle: 'handL', trophy: 'handL', wristband: 'wrist', belt: 'waist', sneakers: 'feet' };

export function characterSvg({ species = 'bean', stage = 'egg', face = 'smile', items = [], power = 0, size = 220, flex = false } = {}) {
  const has = (i) => items.includes(i);
  const S = SPECIES[species] || SPECIES.bean, c = S.color, d = S.dark, spot = species === 'bunny' ? d : c;
  if (stage === 'egg') {
    const crack = face === 'happy' || power > 0;
    return `<svg class="chara st-egg sp-${species}" viewBox="0 0 200 220" width="${size}" height="${size * 1.1}" role="img" aria-label="${S.kind} 알">
      <ellipse cx="100" cy="200" rx="46" ry="8" class="shadow"/>
      <g class="bob"><path d="M100 40 C62 40 46 110 50 150 C54 186 146 186 150 150 C154 110 138 40 100 40Z" class="eggshell"/>
      <circle cx="82" cy="90" r="8" class="spot" ${fillS(spot)}/><circle cx="120" cy="120" r="11" class="spot" ${fillS(spot)}/><circle cx="90" cy="150" r="6" class="spot" ${fillS(spot)}/>
      ${crack ? '<path d="M70 118 l12 -8 l8 10 l10 -12 l10 10 l12 -8" class="crack"/>' : ''}</g></svg>`;
  }
  const scale = { baby: 0.72, kid: 0.85, teen: 0.95, king: 1.05, legend: 1.1 }[stage] ?? 0.9;
  const m = Math.min(1, power / 100); // 근육 정도
  const big = ['teen', 'king', 'legend'].includes(stage);
  const bicep = 7 + m * 9 + (big ? 4 : 0);
  const sk = `class="skin${stage === 'legend' ? ' gold' : ''}" ${fillS(c)}`;
  const armStyle = `style="stroke:${c}"`;
  const armL = flex ? 'M58 120 q-22 -6 -24 -34' : 'M58 122 q-18 12 -16 34';
  const armR = flex ? 'M142 120 q22 -6 24 -34' : 'M142 122 q18 12 16 34';
  const handL = flex ? [34, 84] : [42, 158];
  const handR = flex ? [166, 84] : [158, 158];
  const bicepL = flex ? [44, 104] : [50, 138];
  const bicepR = flex ? [156, 104] : [150, 138];
  const P = parts(species, c, d);
  const legC = species === 'chick' ? '#ff9a2e' : c;
  return `<svg class="chara st-${stage} sp-${species}" viewBox="0 0 200 220" width="${size}" height="${size * 1.1}" role="img" aria-label="${S.kind} ${stage} 단계 캐릭터">
    <ellipse cx="100" cy="204" rx="${48 * scale}" ry="8" class="shadow"/>
    <g class="bob" transform="translate(100 200) scale(${scale}) translate(-100 -200)">
      ${stage === 'legend' ? '<circle cx="100" cy="118" r="88" class="aura"/>' : ''}
      ${has('wings') ? '<path d="M64 112 q-58 -40 -50 24 q22 -10 50 2Z M136 112 q58 -40 50 24 q-22 -10 -50 2Z" class="wing"/>' : ''}
      ${has('cape') ? '<path d="M70 96 L40 196 Q100 214 160 196 L130 96 Z" class="cape"/>' : ''}
      ${P.behind}
      <path d="M78 176 v18 q0 6 8 6 h6 v-24 M122 176 v18 q0 6 -8 6 h-6 v-24" class="skin leg" ${fillS(legC)}/>
      ${has('sneakers') ? '<path d="M74 192 h22 q6 0 6 8 h-30 q-4 -8 2 -8Z M104 192 h22 q6 0 4 8 h-30 q0 -8 4 -8Z" class="shoe"/>' : ''}
      <path d="${armL}" class="skin arm" ${armStyle}/><path d="${armR}" class="skin arm" ${armStyle}/>
      <circle cx="${bicepL[0]}" cy="${bicepL[1]}" r="${bicep}" ${sk}/><circle cx="${bicepR[0]}" cy="${bicepR[1]}" r="${bicep}" ${sk}/>
      <circle cx="${handL[0]}" cy="${handL[1]}" r="7" ${sk}/><circle cx="${handR[0]}" cy="${handR[1]}" r="7" ${sk}/>
      ${has('wristband') ? `<circle cx="${handL[0]}" cy="${handL[1]}" r="8.5" class="wband"/><circle cx="${handR[0]}" cy="${handR[1]}" r="8.5" class="wband"/>` : ''}
      ${has('dumbbell') ? `<g class="dumb" transform="translate(${handR[0]} ${handR[1]})"><rect x="-14" y="-2.5" width="28" height="5" rx="2"/><rect x="-18" y="-9" width="7" height="18" rx="2"/><rect x="11" y="-9" width="7" height="18" rx="2"/></g>` : ''}
      ${has('bottle') ? `<g transform="translate(${handL[0]} ${handL[1]})"><rect x="-6" y="-24" width="12" height="26" rx="4" class="bottle"/><rect x="-4" y="-29" width="8" height="6" rx="1.5" class="bottle-cap"/></g>` : ''}
      ${has('trophy') ? `<g transform="translate(${handL[0]} ${handL[1]})"><path d="M-10 -28 h20 v8 q0 12 -10 12 q-10 0 -10 -12Z M-3 -8 h6 v6 h-6Z M-8 -2 h16 v5 h-16Z" class="medal"/></g>` : ''}
      <path d="M100 46 C66 46 54 84 54 124 C54 166 74 184 100 184 C126 184 146 166 146 124 C146 84 134 46 100 46Z" ${sk.replace('class="skin', 'class="skin body')}/>
      ${big ? `<path d="M92 128 v34 M108 128 v34 M86 140 h28 M86 152 h28" class="abs"/><path d="M74 118 q13 8 26 0 q13 8 26 0" class="pec" style="stroke:${d}"/>` : ''}
      ${has('belt') ? '<path d="M56 152 q44 14 88 0 v11 q-44 14 -88 0Z" class="belt"/><rect x="92" y="155" width="16" height="13" rx="2" class="medal"/>' : ''}
      ${P.front}
      <ellipse cx="74" cy="104" rx="7" ry="4" class="blush"/><ellipse cx="126" cy="104" rx="7" ry="4" class="blush"/>
      ${face === 'happy' ? EYES.happy : face === 'sad' ? EYES.sad : EYES.default}
      ${species === 'chick' ? '' : FACES[face] || FACES.smile}
      ${species === 'chick' && face === 'sad' ? '<path d="M76 96 q-2 6 2 9" class="tear"/>' : ''}
      ${has('sunglasses') ? '<g class="shades"><rect x="71" y="84" width="24" height="14" rx="6"/><rect x="105" y="84" width="24" height="14" rx="6"/><path d="M95 89 h10 M71 88 l-10 -3 M129 88 l10 -3"/></g>' : ''}
      ${has('scarf') ? '<path d="M60 114 q40 18 80 0 v11 q-40 18 -80 0Z M118 126 l6 28 l11 -3 l-5 -27Z" class="scarf"/>' : ''}
      ${has('headband') ? '<path d="M58 74 q42 -18 84 0 v10 q-42 -18 -84 0Z" class="band"/><path d="M140 78 l14 -4 l-4 12Z" class="band"/>' : ''}
      ${has('cap') ? '<path d="M62 72 q38 -46 76 0Z" class="capc"/><path d="M100 70 h50 q2 9 -14 10 h-36Z" class="capc"/><circle cx="100" cy="44" r="4" class="capc"/>' : ''}
      ${has('headphones') ? '<path d="M56 92 q44 -78 88 0" class="hp-band"/><rect x="46" y="80" width="14" height="24" rx="6" class="hp-cup"/><rect x="140" y="80" width="14" height="24" rx="6" class="hp-cup"/>' : ''}
      ${has('medal') ? '<path d="M92 112 l8 22 l8 -22" class="ribbon"/><circle cx="100" cy="138" r="8" class="medal"/>' : ''}
      ${has('crown') ? '<path d="M78 52 l6 -22 l10 14 l6 -18 l6 18 l10 -14 l6 22Z" class="crown"/>' : ''}
      ${has('halo') ? '<ellipse cx="100" cy="22" rx="28" ry="7" class="halo"/>' : ''}
      ${stage === 'baby' && species === 'bean' ? '<path d="M100 46 q-4 -12 6 -16" class="ln sprout"/>' : ''}
    </g></svg>`;
}
