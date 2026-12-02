# 협업 현황
| 항목 | 내용 |
|---|---|
| 협업자 | Claude, Codex |
| 현재 통합/배포 담당 | 없음 (WORKOUT-015 Codex 정식 0.6.0 게시 완료·잠금 해제, 2026-12-03; 후속 착수 시 기록) |
| 배포 방식 | GitHub Pages (main 푸시 시 Actions) |
| 데이터 | 폰 브라우저 저장소(localStorage). 서버/계정 없음 |

## 구조
- `index.html`, `src/app.js`(화면), `src/plan.js`(주간 계획·점진적 증가), `src/exercises.js`(운동·자세 안내 데이터), `src/styles.css`
- `sw.js`, `manifest.webmanifest`: 홈 화면 설치·오프라인
- `tests/`: `node --test tests/` 로 실행

## 결정 기록
- 2026-11-30 사용자: 기존 플래너와 **별도 앱**으로 만든다.
- 2026-11-30 Claude: 첫 버전은 설치형 웹앱(PWA). 안드로이드 APK(플래너처럼 Capacitor)는 확실한 백그라운드 알림이 필요해지면 후속(서명 키 관리 필요).

