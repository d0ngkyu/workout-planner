# 안드로이드 설치 앱 (APK)

- 앱 ID `io.github.d0ngkyu.workout`, 이름 "운동 플래너", Capacitor 8, Android 7 이상. 화면은 웹과 같은 소스(src/)를 `npm run mobile:sync`로 www/에 묶어 넣는다.
- 웹과 다른 점: `src/native.js`가 앞으로 14일 운동 알림(22:00부터 30분 간격 5번, 완료/건너뛴 날·일요일 제외)과 아침 스트레칭 알림을 **폰에 예약**한다. 앱을 꺼둬도 온다. 앱 열 때·기록·설정 변경 때 다시 예약. 정확한 시간 알림(SCHEDULE_EXACT_ALARM) 허용을 요청한다.
- 빌드: GitHub Actions `Android APK`가 서명 전 APK를 artifact `workout-android-unsigned`(30일)로 만든다. **서명 전 파일은 설치 불가.**

## 서명 (담당: Claude — 2026-11-30 사용자 결정)
- 업데이트 때 기록이 지워지지 않으려면 **항상 같은 키**와 증가하는 versionCode로 서명해야 한다. 키를 새로 만들거나 앱 삭제를 업데이트 방법으로 안내하지 않는다.
- 키는 플래너와 같은 방식으로 사용자 PC에만 보관한다: `.tools/signing/workout.p12`(Git 무시), 암호는 같은 Windows 사용자의 DPAPI 파일. 플래너 키(planner.p12)는 재사용하지 않는다(앱마다 별도 키). 서명 도구는 planner 저장소의 `scripts/SignApk.java`(apksig) 방식을 따른다.
- 키·암호는 Git/채팅/허브에 올리지 않는다. 원격 백업이 아니므로 PC 초기화 전 키 복구 방법을 따로 준비해야 한다.
- 서명은 Claude가 PC에 연결된 상태(Claude 데스크톱 앱에서 폴더 연결)에서만 할 수 있다. 클라우드 세션에서는 서명 불가.
- 서명 후 기록: versionCode/versionName, 소스 커밋, Actions run, APK SHA256, 서명 검증 결과.

## 배포
서명된 APK는 GitHub Pages `downloads/`에 올리고 설치 안내 페이지를 둔다(첫 서명 때 추가 예정).

## 임시 서명 설치 파일 (WORKOUT-012, 정식 키 생기기 전까지)
- main에 올라가면 Actions가 디버그 키로 서명한 APK를 만들어 릴리스 `test-build`에 올린다: https://github.com/d0ngkyu/workout-planner/releases/tag/test-build
- 디버그 키는 빌드마다 새로 생겨서 업데이트는 덮어 설치가 안 됨 → 기존 앱 삭제 후 설치. 삭제 전 자동 백업 로그인으로 기록 보존.
- 정식 키(workout.p12, PC)로 바꿀 때도 한 번은 삭제 후 설치가 필요하다. 그 뒤로는 덮어 설치 가능.
