// 가짜 GPS로 러닝 기록 검사 (선택): npm i playwright 후 node tests/run-browser.mjs (서버: python3 -m http.server 8765, 결과 폴더 /tmp/s11)
import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--no-sandbox'] });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, geolocation: { latitude: 37.52, longitude: 126.93, accuracy: 5 }, permissions: ['geolocation'] });
const p = await ctx.newPage();
const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
p.on('dialog', (d) => (d.type() === 'prompt' ? d.accept('1.20') : d.accept()));
await p.addInitScript(() => { const w = navigator.geolocation.watchPosition.bind(navigator.geolocation); window.__ev = []; navigator.geolocation.watchPosition = (ok, er, o) => w((pos) => { window.__ev.push([pos.coords.latitude, pos.timestamp, pos.coords.accuracy]); ok(pos); }, er, o); });
await p.addInitScript(() => localStorage.setItem('wp:v1', JSON.stringify({ onboardSkipped: true, profile: { sex: 'm', age: 29, height: 176, weight: 90, goalWeight: 75, activity: 'vlow', speed: 'rec', diet: 'normal' } })));
await p.goto('http://localhost:8765/'); await p.waitForSelector('.panel');
await p.click('[data-newrun]'); await p.waitForSelector('[data-go-run]'); await p.screenshot({ path: '/tmp/s11/1-start.png' });
await p.waitForFunction(() => document.querySelector('[data-rtitle]')?.textContent.includes('준비됨'), null, { timeout: 8000 }); console.log('ready:', await p.textContent('[data-rtitle]'), '/', await p.textContent('[data-go-run]'));
await p.screenshot({ path: '/tmp/s11/1b-ready.png' });
await p.click('[data-type=run]'); await p.click('[data-go-run]');
await p.waitForSelector('[data-dist]', { timeout: 8000 });
let la = 37.52, ln = 126.93;
let sawAuto = '';
for (let i = 1; i <= 190; i++) { if (i <= 80) la += 2 / 111195; else if (i > 110) ln += 2 / 88200; if (i === 105) { sawAuto = await p.textContent('[data-gps]'); await p.screenshot({ path: '/tmp/s11/2a-auto.png' }); } await ctx.setGeolocation({ latitude: la, longitude: ln, accuracy: 5 }); await p.waitForTimeout(600); if (i === 170) await p.screenshot({ path: '/tmp/s11/2-live.png' }); }
await p.waitForTimeout(1200);
const shown = await p.textContent('[data-dist]');
const ev = await p.evaluate(() => window.__ev); console.log('events', ev.length, 'first', ev.slice(0,3), 'gaps', ev.slice(140,146).map((e,i,a)=> i? e[1]-a[i-1][1]:0), 'last', ev.slice(-2));
await p.click('[data-stop]'); await p.waitForSelector('.run-done'); await p.waitForTimeout(800); await p.screenshot({ path: '/tmp/s11/3-done.png', fullPage: false });
const st = await p.evaluate(() => JSON.parse(localStorage.getItem('wp:v1')));
const run = st.runs?.[0];
console.log('auto chip:', sawAuto);
console.log('shown', shown, 'total', run?.total, 'elev', run?.elev, 'quality', JSON.stringify(run?.quality), 'autoPauses', run?.autoPauses, 'saved dist', run?.dist, 'sec', run?.sec, 'pace', Math.round(run?.pace), 'path pts', run?.path.length);
await p.click('[data-close]'); await p.click('[data-tab=history]'); await p.waitForSelector('.run-item'); await p.screenshot({ path: '/tmp/s11/4-list.png', fullPage: true });
await p.click('.run-item'); await p.waitForSelector('.rd-dist'); await p.screenshot({ path: '/tmp/s11/5-detail.png', fullPage: true });
await p.click('[data-close]');
// 트레드밀
await p.click('[data-newrun]'); await p.waitForSelector('[data-where=tread]'); await p.click('[data-where=tread]'); await p.screenshot({ path: '/tmp/s11/6-tread.png' });
await p.click('[data-go-run]'); await p.waitForSelector('.rl-tread', { timeout: 8000 }); await p.waitForTimeout(2500); await p.screenshot({ path: '/tmp/s11/7-tread-live.png' });
await p.click('[data-stop]'); await p.waitForSelector('.run-done'); await p.screenshot({ path: '/tmp/s11/8-tread-done.png' });
const st2 = await p.evaluate(() => JSON.parse(localStorage.getItem('wp:v1')));
const tr = st2.runs?.find((r) => r.treadmill); console.log('treadmill run', tr?.dist, tr?.machine, tr?.pace && Math.round(tr.pace));
console.log(errs.length ? errs.join('\n') : 'NO ERRORS'); await b.close();
