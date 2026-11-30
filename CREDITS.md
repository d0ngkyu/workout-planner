# 그림 출처 (Credits)

`art/` 폴더의 운동 그림은 아래 작품을 **변경 없이** 복사한 것이다. 라이선스는 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)이며, 이 폴더의 그림도 같은 라이선스를 따른다. 앱에서는 밝은 화면일 때 CSS로 색만 반전해 보여준다.

- 원작 포즈: [Everkinetic](https://github.com/everkinetic/data) (CC BY-SA 4.0)
- 추가 동작·프레임: [Workout Guide](https://github.com/bryllim/workout-guide) by [Bryl Lim](https://bryllim.com) (CC BY-SA 4.0), 커밋 aac599224bb9780305239607ef98540b7e0ce389

| 앱 폴더 | Workout Guide 원본 |
|---|---|
| art/squat | bodyweight-squat |
| art/pushup | push-up |
| art/pushup-knee | knee-push-up |
| art/bridge | glute-bridge |
| art/superman | superman |
| art/plank | plank |
| art/walk | walking |
| art/chest | doorway-chest-stretch |
| art/catcow | cat-cow-stretch |
| art/armcircle | arm-circles |
| art/legswing | leg-swings-stretch |
| art/highknee | high-knees |
| art/hamstring | hamstring-stretch |
| art/quadstretch | standing-quad-stretch |
| art/child | childs-pose |
| art/shoulder | cross-body-shoulder-stretch |
| art/hipflexor | kneeling-hip-flexor-stretch |
| art/calfstretch | wall-calf-stretch |
| art/revlunge | reverse-lunge |
| art/slbridge | single-leg-glute-bridge |
| art/birddog | bird-dog |
| art/sideplank | side-plank |
| art/bulgarian | bulgarian-split-squat |
| art/declinepush | decline-push-up |
| art/supermanhold | superman-hold |
| art/shouldertap | plank-shoulder-tap |
| art/legpress | leg-press |
| art/chestpress | machine-chest-press |
| art/latpulldown | lat-pulldown |
| art/machinerow | machine-row |
| art/gobletsquat | goblet-squat |

(이전의 단순 몸 그림은 WORKOUT-007에서 아래 근육 지도로 교체됨)

## 근육 지도 좌표
`src/muscle-data.js`의 앞·뒤 근육 다각형 좌표는 [react-body-highlighter](https://github.com/giavinh79/react-body-highlighter) 2.0.5에서 가져왔다. MIT License, Copyright (c) 2020 GV79. 근육 이름만 이 앱 기준으로 바꿨다. 사람 그림 위 빨간 근육 표시(`src/guide-content.js`의 hl 좌표)는 이 프로젝트에서 직접 그린 것이다.

## 지도
- 지도 표시: [Leaflet](https://leafletjs.com) 1.9.4 (BSD-2-Clause, `vendor/leaflet/LICENSE`)
- 지도 그림: © [OpenStreetMap](https://www.openstreetmap.org/copyright) 기여자 (ODbL). 화면 오른쪽 아래에 출처 표시. 개인 사용 수준의 적은 요청만 보냄.
