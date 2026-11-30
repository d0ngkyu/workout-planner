// 바탕화면 위젯용 캐릭터 PNG 만들기 (단계 × 기분). 필요: rsvg-convert
// 사용: node scripts/widget-images.mjs
import { characterSvg } from '../src/character.js';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const css = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8').match(/\.shadow\{[\s\S]*?\.sprout\{[^}]*\}/)[0];
const out = new URL('../android/app/src/main/res/drawable-nodpi/', import.meta.url).pathname;
mkdirSync(out, { recursive: true });
const power = { egg: 0, baby: 10, kid: 30, teen: 60, king: 90, legend: 100 };
for (const stage of Object.keys(power)) for (const [suffix, face] of [['happy', 'smile'], ['sad', 'sad']]) {
  const svg = characterSvg({ stage, face, power: power[stage], size: 200 }).replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" `).replace(/>/, `><style>${css}</style>`);
  const tmp = `/tmp/chara_${stage}_${suffix}.svg`;
  writeFileSync(tmp, svg);
  execFileSync('rsvg-convert', ['-w', '256', '-h', '282', tmp, '-o', `${out}chara_${stage}_${suffix}.png`]);
}
console.log('위젯 이미지 생성 완료');
