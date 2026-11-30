// 브라우저 화면 검사 (선택): npm i playwright 후 node tests/e2e-browser.mjs http://localhost:8765/ <스크린샷폴더>
import { chromium } from 'playwright';
const url = process.argv[2], out = process.argv[3];
const browser = await chromium.launch({ args: ['--no-sandbox'] });
const errors = [];
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => m.type() === 'error' && !m.text().includes('404') && errors.push(m.text()));
page.on('dialog', (d) => d.accept());
const check = (c, msg) => { if (!c) errors.push('검사 실패: ' + msg); };
await page.clock.install({ time: new Date(2026, 10, 30, 21, 0) });
await page.goto(url);
let n = 0; const shot = async (name) => page.screenshot({ path: `${out}/${String(++n).padStart(2, '0')}-${name}.png` });
await page.waitForSelector('.ob-title'); await shot('ob-sex');
await page.click('.ob-opt[data-v=m]'); await page.clock.runFor(400);
await page.fill('[data-k=age]', '29'); await page.fill('[data-k=height]', '176'); await page.fill('[data-k=weight]', '90'); await shot('ob-body');
await page.click('[data-next]');
await page.click('.ob-opt[data-v=diet]'); await page.click('.ob-opt[data-v=muscle]'); await shot('ob-goals'); await page.click('[data-next]');
await page.click('.ob-opt[data-v=home]'); await page.click('[data-next]');
await shot('ob-level'); await page.click('.ob-opt[data-v=beginner]'); await page.clock.runFor(400);
await shot('ob-activity'); await page.click('.ob-opt[data-v=vlow]'); await page.clock.runFor(400);
await page.fill('[data-k=goalWeight]', '75'); await shot('ob-goalw'); await page.click('[data-next]');
check((await page.textContent('.big-blue')).includes('32주'), '추천 속도 32주'); await shot('ob-speed');
await page.click('[data-next]');
await page.click('.ob-opt[data-v=mid]'); await page.clock.runFor(400); await page.click('[data-next]');
await shot('ob-remind'); await page.click('[data-next]');
await page.clock.runFor(800); await shot('ob-loading'); await page.clock.runFor(3000);
await page.click('[data-next]'); await shot('ob-result');
const res = await page.textContent('.ob-body');
check(res.includes('1860kcal') && res.includes('2046kcal') && res.includes('1535kcal') && res.includes('약 32주'), '추천 계획 수치');
await page.click('[data-next]'); await shot('ob-diet');
await page.click('.ob-opt[data-v=normal]'); await shot('ob-macro');
check((await page.textContent('.ob-body')).includes('219'), '탄단지 219g');
await page.click('[data-next]');
check(await page.isDisabled('[data-next]'), '서명 전 시작 불가'); await page.click('[data-sign]'); await shot('ob-goalcard');
await page.click('[data-next]');
await page.waitForSelector('.panel'); await shot('home-top');
const st = await page.evaluate(() => JSON.parse(localStorage.getItem('wp:v1')));
check(st.profile?.weight === 90 && st.profile.goalWeight === 75 && st.weights['2026-11-30'] === 90, '프로필·첫 체중 저장');
check((await page.textContent('.p-blue')).includes('1535'), '하루 목표 칼로리 표시');
// 식사 기록
await page.click('[data-meal=lunch]'); await page.fill('[data-q]', '닭가슴'); await page.click('[data-add="닭가슴살"]'); await page.fill('[data-q]', '밥'); await page.click('[data-add="흰쌀밥"]'); await page.click('[data-inc="0"]'); await page.click('summary'); await page.fill('[data-f=kcal]', '75'); await shot('meal-sheet'); await page.click('[data-ok]');
const ml = await page.evaluate(() => JSON.parse(localStorage.getItem('wp:v1')).meals['2026-11-30'].lunch);
check(ml.kcal === 165 + 310 + 75 && ml.items.length === 2, '음식 검색 합계 ' + ml.kcal);
await page.click('[data-meal=breakfast]'); await page.click('[data-fast]');
check((await page.textContent('.p-blue')).includes('550'), '식사 칼로리 반영');
// 물
await page.click('[data-water="1"]'); await page.click('[data-water="1"]');
check((await page.textContent('.p-sky')).includes('0.5'), '물 0.5L');
// 운동
await page.click('[data-routine] >> nth=0'); await page.waitForSelector('.rcard'); await shot('routine'); await page.click('[data-go-start]');
await page.clock.runFor(60000);
for (let g = 0; g < 160; g++) {
  if (await page.isVisible('text=오늘 운동 완료!') && await page.isVisible('[data-close]')) break;
  if (await page.isVisible('[data-done]')) { await page.click('[data-done]'); await page.clock.runFor(30000); continue; }
  if (await page.isVisible('[data-skiprest]')) { await page.click('[data-skiprest]'); continue; }
  if (await page.isVisible('[data-go]:not([disabled])')) { await page.click('[data-go]'); await page.clock.runFor(61000); continue; }
  await page.clock.runFor(500);
}
await shot('celebrate');
check((await page.textContent('.xp-gain')).includes('XP'), '경험치 표시');
await page.click('[data-close]');
const st2 = await page.evaluate(() => JSON.parse(localStorage.getItem('wp:v1')));
check(st2.log['2026-11-30'].warm && st2.log['2026-11-30'].cool, '준비·마무리 완료 기록');
check(st2.log['2026-11-30'].results.squat?.length === 3 && !st2.log['2026-11-30'].results.armcircle, '본 운동만 진행도 기록');
const act = await page.textContent('.p-green');
check(!act.includes('0분') || act.includes('분'), '활동 분'); check(/[1-9]\d*kcal/.test(act), '소모 칼로리 > 0: ' + act.replace(/\s+/g, ' '));
await page.screenshot({ path: `${out}/${String(++n).padStart(2, '0')}-home-full.png`, fullPage: true });
// 체중
await page.click('[data-weight]'); await page.fill('[data-w]', '89.4'); await page.click('[data-ok]');
check((await page.textContent('.p-orange')).includes('89.4'), '체중 수정'); check((await page.textContent('.p-orange')).includes('-0.6'), '이전보다 -0.6');
// 날짜 이동
await page.click('[data-day="-1"]'); check((await page.textContent('.daybar')).includes('11.29'), '어제로 이동'); await shot('yesterday');
await page.click('[data-day="1"]');
await page.click('[data-tab=grow]'); await page.waitForSelector('.sp-grid'); await shot('pick-species');
await page.click('[data-sp=cat]'); await page.waitForSelector('.grow-hero');
check(await page.isVisible('.grow-hero .sp-cat'), '고양이 선택');
check((await page.textContent('.g-name')).includes('냥근이'), '고양이 기본 이름');
check((await page.$$('.item')).length >= 16 && (await page.$$('.item.lock')).length >= 10, '아이템 16종(잠금 표시)');
check(await page.isVisible('.item.on[data-item=headband]'), '첫 운동 머리띠 자동 착용');
await page.click('[data-species]'); await page.click('[data-sp=dino]'); check(await page.isVisible('.grow-hero .sp-dino'), '캐릭터 바꾸기');
await page.screenshot({ path: `${out}/${String(++n).padStart(2, '0')}-grow.png`, fullPage: true });
check((await page.textContent('.grow-hero')).includes('Lv.'), '레벨 표시'); check(await page.isVisible('.badge.on'), '첫 배지');
await page.click('[data-chara]'); await page.click('[data-tab=history]'); await page.screenshot({ path: `${out}/${String(++n).padStart(2, '0')}-history.png`, fullPage: true });
await page.click('[data-tab=settings]'); await shot('settings');
check(await page.isVisible('[data-cloud-email]'), '자동 백업 로그인 칸');
await page.click('[data-place=gym]'); await page.click('[data-tab=today]');
check((await page.textContent('.p-navy')).includes('레그 프레스'), '헬스장 루틴으로 바뀜');
await page.click('[data-tab=settings]'); await page.click('[data-place=home]');
await page.click('[data-tab=history]'); check(await page.isVisible('.report'), '주간 리포트'); await shot('report');
await page.reload(); await page.waitForSelector('.panel');
check(!(await page.isVisible('.ob-title')), '재방문 시 첫 설정 안 뜸');
const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
check(!overflow, '가로 넘침 없음');
// 일요일 회복 스트레칭
await page.clock.setSystemTime(new Date(2026, 11, 6, 15)); await page.setViewportSize({ width: 390, height: 844 }); await page.reload(); await page.waitForSelector('.panel');
await page.click('[data-recovery]');
for (let g = 0; g < 150; g++) {
  if (await page.isVisible('.celebrate')) break;
  if (await page.isVisible('[data-done]')) { await page.click('[data-done]'); continue; }
  if (await page.isVisible('[data-skiprest]')) { await page.click('[data-skiprest]'); continue; }
  if (await page.isVisible('[data-go]:not([disabled])')) { await page.click('[data-go]'); await page.clock.runFor(61000); continue; }
  await page.clock.runFor(500);
}
await page.screenshot({ path: `${out}/99-recovery-end.png` });
check(await page.isVisible('text=회복 스트레칭 끝!'), '회복 스트레칭 완료');
await page.click('[data-close]');
console.log(errors.length ? 'ERRORS\n' + errors.join('\n') : 'ALL OK');
await browser.close();
