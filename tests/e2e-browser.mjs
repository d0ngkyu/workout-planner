// 브라우저 화면 검사 (선택): npm i playwright 후 node tests/e2e-browser.mjs http://localhost:8765/ <스크린샷폴더>
import { chromium } from 'playwright';
const url = process.argv[2], out = process.argv[3];
const browser = await chromium.launch({ args: ['--no-sandbox'] });
const errors = [];
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
page.on('dialog', (d) => d.accept());
await page.clock.install({ time: new Date(2026, 10, 30, 22, 10) }); // 월요일 22:10
await page.goto(url);
const shot = (n) => page.screenshot({ path: `${out}/${n}.png` });
const check = (c, msg) => { if (!c) { errors.push('검사 실패: ' + msg); } };
await page.waitForSelector('.card');
check(await page.isVisible('text=아직 오늘 운동을 안 했어요'), '22시 이후 경고 배너');
check(await page.isVisible('text=근력 운동'), '월요일=근력');
await shot('1-today');
await page.click('text=스쿼트'); await page.waitForSelector('.figure polyline');
await page.clock.runFor(800); await shot('2-guide');
await page.click('[data-close]');
// 운동 진행
await page.click('[data-start] >> nth=1');
for (let guard = 0; guard < 40; guard++) {
  if (await page.isVisible('text=오늘 운동 완료!') && await page.isVisible('[data-close]')) break;
  if (guard === 1) await shot('3-session');
  if (await page.isVisible('[data-done]')) { await page.click('[data-done]'); continue; }
  if (await page.isVisible('[data-skiprest]')) { if (guard === 2) await shot('4-rest'); await page.click('[data-skiprest]'); continue; }
  if (await page.isVisible('[data-go]')) { await page.click('[data-go]'); await page.clock.runFor(21000); continue; }
  await page.clock.runFor(500);
}
check(await page.isVisible('text=오늘 운동 완료!'), '완료 화면');
await shot('5-finish');
await page.click('[data-close]');
check(await page.isVisible('text=✅ 오늘 운동 완료'), '오늘 카드 완료 표시');
check(!(await page.isVisible('text=아직 오늘 운동을 안 했어요')), '완료 후 경고 사라짐');
const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('wp:v1')));
check(saved.log['2026-11-30']?.status === 'done' && saved.log['2026-11-30'].results.squat.length === 3, '기록 저장');
check(saved.okStreak.squat === 1, '진행도 1회 성공');
await page.click('[data-tab=history]'); await shot('6-history');
check((await page.textContent('#streak')).includes('1일'), '연속 표시');
await page.click('[data-tab=settings]'); await shot('7-settings');
// 재방문 유지
await page.reload(); await page.waitForSelector('.card');
check(await page.isVisible('text=✅ 오늘 운동 완료'), '새로고침 후 유지');
// 화요일: 건너뛰기 흐름
await page.clock.setFixedTime(new Date(2026, 11, 1, 22, 30)); await page.reload(); await page.waitForSelector('.card');
check(await page.isVisible('text=걷기 + 자세 스트레칭'), '화요일=걷기');
await page.click('[data-skip]'); await shot('8-skip');
await page.click('[data-r=귀찮아요]');
check(await page.isVisible('text=딱 5분만'), '귀찮음 → 5분 권유');
await page.click('[data-no]');
const s2 = await page.evaluate(() => JSON.parse(localStorage.getItem('wp:v1')));
check(s2.log['2026-12-01']?.status === 'skipped', '건너뜀 기록');
// 넓은 화면/일요일
await page.setViewportSize({ width: 1280, height: 800 });
await page.clock.setFixedTime(new Date(2026, 11, 6, 15)); await page.reload(); await page.waitForSelector('.card');
check(await page.isVisible('text=오늘은 쉬는 날'), '일요일 휴식'); await shot('9-sunday-wide');
const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
check(!overflow, '가로 넘침 없음');
console.log(errors.length ? 'ERRORS\n' + errors.join('\n') : 'ALL OK');
await browser.close();
