# 안드로이드 설치 앱 (APK)

- 앱 ID `io.github.d0ngkyu.workout`, 이름 "운동 플래너", Capacitor 8, Android 7 이상. 화면은 웹과 같은 소스(src/)를 `npm run mobile:sync`로 www/에 묶어 넣는다.
- 웹과 다른 점: `src/native.js`가 앞으로 14일 운동 알림(22:00부터 30분 간격 5번, 완료/건너뛴 날·일요일 제외)과 아침 스트레칭 알림을 **폰에 예약**한다. 앱을 꺼둬도 온다. 앱 열 때·기록·설정 변경 때 다시 예약. 정확한 시간 알림(SCHEDULE_EXACT_ALARM) 허용을 요청한다.
- 빌드: GitHub Actions `Android APK`가 서명 전 APK를 artifact `workout-android-unsigned`(30일)로 만든다. **서명 전 파일은 설치 불가.**

## 서명 (담당: Codex — 2026-12-03 사용자 인계)
- 업데이트 때 기록이 지워지지 않으려면 **항상 같은 키**와 증가하는 versionCode로 서명해야 한다. 키를 새로 만들거나 앱 삭제를 업데이트 방법으로 안내하지 않는다.
- 키는 플래너와 같은 방식으로 사용자 PC에만 보관한다: `.tools/signing/workout.p12`(Git 무시), 암호는 같은 Windows 사용자의 DPAPI 파일. 플래너 키(planner.p12)는 재사용하지 않는다(앱마다 별도 키). 서명 도구는 planner 저장소의 `scripts/SignApk.java`(apksig) 방식을 따른다.
- 키·암호는 Git/채팅/허브에 올리지 않는다. 원격 백업이 아니므로 PC 초기화 전 키 복구 방법을 따로 준비해야 한다.
- 서명은 키가 있는 PC에서 수행한다. 현재 위치는 아래 WORKOUT-015 기록을 따른다. 클라우드에 키를 올리지 않는다.
- 서명 후 기록: versionCode/versionName, 소스 커밋, Actions run, APK SHA256, 서명 검증 결과.

## 배포
정식 APK와 설치 안내: https://d0ngkyu.github.io/workout-planner/downloads/ (WORKOUT-015 게시 검증 결과는 TASKS 참조).

## 임시 서명 설치 파일 (WORKOUT-012, 정식 키 생기기 전까지)
- main에 올라가면 Actions가 디버그 키로 서명한 APK를 만들어 릴리스 `test-build`에 올린다: https://github.com/d0ngkyu/workout-planner/releases/tag/test-build
- 디버그 키는 빌드마다 새로 생겨서 업데이트는 덮어 설치가 안 됨 → 기존 앱 삭제 후 설치. 삭제 전 자동 백업 로그인으로 기록 보존.
- 정식 키(workout.p12, PC)로 바꿀 때도 한 번은 삭제 후 설치가 필요하다. 그 뒤로는 덮어 설치 가능.


## WORKOUT-015 · 정식 키 / 0.6.0 (2026-12-03)
- PC 키: `C:/Users/PC/Documents/Codex/signing/workout/workout.p12`, alias `workout`, PKCS12/RSA4096, 유효 12,000일. 예전 planner 폴더는 현 PC에 없어 저장소 외부의 전용 위치 사용. 플래너 키 재사용 없음.
- 암호: 같은 폴더 `workout-password.dpapi`, 현재 Windows 사용자 DPAPI. 폴더 ACL은 현재 사용자/SYSTEM만 허용. 키/암호는 GitHub에 없음.
- 서명 도구: `scripts/SignApk.java`, Google Maven apksig 8.13.0. `WORKOUT_KEY_PASSWORD` 프로세스 환경변수로만 전달. DPAPI 파일을 읽을 때 `.Trim()` 후 복호화.
- 입력: main `fb256b1f420d66ed6e5e871d5f3a302047f5a5f4`, Actions [46912925259](https://github.com/d0ngkyu/workout-planner/actions/runs/46912925259), `workout-android-unsigned/app-release-unsigned.apk`.
- package `io.github.d0ngkyu.workout`, versionName **0.6.0**, versionCode **6** (APK 바이너리 manifest 직접 확인).
- APK SHA256: `2acbeea345e5577a975edcb98ee476dd2fd9eaec1bc8599640bd1988fbaf3f44`.
- 인증서 SHA256: `e0a3f7dcca9f015de83fcdc8ac3f8e7a185abce259214e95f58f876d84688d68`.
- PC 검증: ApkVerifier 성공, v2/v3 true, warnings []; 원본 ZIP 항목 677개 byte-for-byte 보존. Actions 테스트/빌드 성공. 실제 폰 설치·백그라운드 기능은 미검증.

### 키 백업 (아직 외부 백업 미실행)
- DPAPI 파일만 다른 PC에 복사하면 복호화되지 않는다. 원본 p12와 DPAPI 단순 복사만으로 PC 초기화 대비가 완료되는 것도 아니다.
- 현재 PC에서 `scripts/Backup-WorkoutKey.ps1`을 대화형 실행하여 USB 등 다른 저장장치에 새 암호로 PKCS12를 내보낸다. 스크립트는 원본을 변경하지 않고, 기존 파일 덮어쓰기를 거부하며, 내보낸 키를 다시 열어 인증서 지문을 확인한다.
- 새 백업 암호는 비밀번호 관리자에 별도 보관. USB를 안전하게 분리해 보관한다. 키나 암호를 채팅/GitHub에 올리지 않는다.
- 복구 시 백업 p12와 백업 암호로 동일 alias `workout` 키를 사용하고 위 인증서 지문을 대조한다. 새 PC의 DPAPI는 새로 만들어야 한다. 서명 키 자체를 새로 생성하면 기존 정식 앱 업데이트가 안 된다.
- 백업 도구 구문 검사는 수행했으나 실제 USB 내보내기는 사용자가 저장장치와 암호를 입력해야 하므로 미완료.
