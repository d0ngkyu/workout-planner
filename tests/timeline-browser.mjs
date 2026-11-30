// 이동 타임랩스 화면 검사 (선택): node tests/timeline-browser.mjs http://localhost:8765/ <스크린샷폴더>
// 네이티브 Timeline 플러그인 대신 window.__TLDEMO(가짜 하루 기록)를 넣어 화면을 확인한다.
import { chromium } from 'playwright';
const url = process.argv[2], out = process.argv[3];
const browser = await chromium.launch({ args: ['--no-sandbox'] });
const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
const errors = [];
p.on('pageerror', (e) => errors.push(String(e)));
p.on('dialog', (d) => (d.type() === 'prompt' ? d.accept('회사') : d.accept()));
const check = (c, m) => { if (!c) errors.push('검사 실패: ' + m); };
await p.addInitScript(() => {
  const M = 111195, LAT = 37.5665, LNG = 126.978, MIN = 60e3;
  const P = (n, e, t, acc = 10) => `${t},${(LAT + n / M).toFixed(6)},${(LNG + e / 88200).toFixed(6)},${acc},-1`;
  function day(d0) {
    const rows = []; let t = d0;
    for (const end = d0 + 8 * 60 * MIN; t <= end; t += 15 * MIN) rows.push(P(Math.random() * 15, Math.random() * 15, t, 25));
    for (let i = 1; i <= 80; i++) rows.push(P(i * 25, i * 5, t + i * 22.5e3)); t += 30 * MIN;
    for (const end = t + 9 * 60 * MIN; t <= end; t += 15 * MIN) rows.push(P(2000 + Math.random() * 15, 400 + Math.random() * 15, t, 25));
    for (let i = 1; i <= 100; i++) rows.push(P(2000 - i * 25, 400 + i * 60, t + i * 10e3)); t += 18 * MIN;
    for (const end = t + 2 * 60 * MIN; t <= end; t += 15 * MIN) rows.push(P(-500, 6400, t, 25));
    return rows.join('\n');
  }
  const key = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  let enabled = false;
  window.__TLDEMO = {
    async status() { return { enabled, mode: enabled ? 'still' : 'off', location: true, background: enabled, activity: true, battery: false }; },
    async enable() { enabled = true; return this.status(); }, async disable() { enabled = false; return this.status(); },
    async askBackground() { return this.status(); }, async askBattery() {}, async openAppSettings() {}, async clear() {},
    async day({ date }) { const t = new Date(); t.setHours(0, 0, 0, 0); for (let k = 0; k < 3; k++) { const d = new Date(t); d.setDate(d.getDate() - k); if (key(d) === date) { d.setHours(0, 0, 0, 0); return { csv: day(d.getTime()) }; } } return { csv: '' }; },
  };
  localStorage.setItem('wp:v1', JSON.stringify({ startedAt: '2026-11-01', log: {}, levels: {}, settings: { remindAt: '22:00', morningAt: '07:10' }, profile: null, onboardSkipped: true, species: 'bean' }));
});
await p.goto(url);
await p.waitForSelector('.tabs');
await p.click('[data-tab=history]'); await p.waitForSelector('[data-tl-setup]');
await p.screenshot({ path: `${out}/1-history-card.png` });
await p.click('[data-tl-setup]'); await p.waitForSelector('[data-tl-toggle]');
await p.check('[data-tl-toggle]'); await p.waitForSelector('.tl-chk');
await p.screenshot({ path: `${out}/2-settings.png`, fullPage: true });
check((await p.$$('.tl-chk li:not(.ok)')).length === 1, '배터리만 설정 필요로 표시');
await p.click('[data-tab=history]'); await p.waitForSelector('[data-tl-open]'); await p.click('[data-tl-open]');
await p.waitForSelector('.tl-item');
const sum = await p.textContent('[data-sum]'); console.log('sum:', sum);
check((await p.$$('.tl-item.stay')).length === 3, '머문 곳 3곳');
check((await p.$$('.tl-item:not(.stay)')).length === 2, '이동 2번');
await p.screenshot({ path: `${out}/3-timelapse.png`, fullPage: true });
await p.click('[data-s="12"]'); await p.click('[data-play]'); await p.waitForTimeout(5000);
await p.screenshot({ path: `${out}/4-playing.png` });
const c1 = await p.textContent('[data-clock]'); console.log('clock while playing:', c1, await p.textContent('[data-doing]'));
await p.click('[data-play]');
await p.click('.tl-item.stay >> nth=1 >> [data-name]'); await p.waitForTimeout(300);
check((await p.textContent('.tl-list')).includes('회사'), '장소 이름 붙이기');
await p.click('.tl-item:not(.stay) >> nth=1'); console.log('seek clock:', await p.textContent('[data-clock]'), await p.textContent('[data-doing]'));
await p.click('[data-r=week]'); await p.waitForSelector('.tl-item'); console.log('week:', await p.textContent('[data-label]'), await p.textContent('[data-sum]'));
await p.screenshot({ path: `${out}/5-week.png` });
await p.click('[data-r=day]'); await p.click('[data-prev]'); await p.click('[data-prev]'); await p.click('[data-prev]'); await p.waitForTimeout(500);
check((await p.textContent('[data-map]')).includes('기록이 없어요'), '기록 없는 날 안내');
console.log(errors.length ? 'ERRORS\n' + errors.join('\n') : 'NO ERRORS');
await browser.close();
