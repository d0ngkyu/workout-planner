// 운동·자세 안내 데이터. 그림(art/)은 Everkinetic·Workout Guide의 CC BY-SA 4.0 그림 (CREDITS.md)

export const EXERCISES = {
  squat: {
    art: 'squat',
    muscles: { primary: ['quads', 'glutes'], secondary: ['hamstrings', 'lowerback', 'calves', 'abs'] },
    name: '스쿼트', part: '허벅지·엉덩이', kind: 'reps', unit: '회', sets: 3, start: 12, step: 2, max: 25,
    rest: 60,
    steps: [
      '발을 어깨너비로 벌리고 발끝은 살짝 바깥(11시·1시 방향)으로.',
      '팔을 앞으로 뻗고, 의자에 앉듯 엉덩이를 뒤로 빼며 내려가요.',
      '허벅지가 바닥과 평행할 때까지(힘들면 그 위까지만).',
      '발뒤꿈치로 바닥을 밀며 일어나요.',
    ],
    mistakes: ['무릎이 안쪽으로 모임 → 무릎은 발끝 방향으로', '뒤꿈치가 들림 → 체중은 발 전체에', '허리가 둥글게 말림 → 가슴을 펴고 시선은 앞'],
    breath: '내려갈 때 들이쉬고, 일어날 때 내쉬기',
    easier: '의자 앞에 서서 엉덩이가 의자에 닿으면 일어나기',
  },
  pushup: {
    art: 'pushup',
    muscles: { primary: ['chest', 'triceps'], secondary: ['shoulders', 'abs'] },
    name: '푸시업', part: '가슴·팔·어깨', kind: 'reps', unit: '회', sets: 3, start: 8, step: 2, max: 25,
    rest: 60,
    steps: [
      '손은 어깨너비보다 조금 넓게, 어깨 바로 아래에 둬요.',
      '머리부터 발뒤꿈치까지 일자로(엉덩이가 처지거나 솟지 않게).',
      '팔꿈치를 몸 쪽 45도로 굽히며 가슴이 바닥 가까이 갈 때까지 내려가요.',
      '바닥을 밀어 올라와요.',
    ],
    mistakes: ['엉덩이가 처짐 → 배와 엉덩이에 힘주기', '팔꿈치가 옆으로 쫙 벌어짐 → 45도로', '고개만 숙임 → 목도 몸과 일자'],
    breath: '내려갈 때 들이쉬고, 밀 때 내쉬기',
    easier: '무릎을 바닥에 대고 하기 (몸은 무릎~머리 일자)',
    easierArt: 'pushup-knee',
  },
  bridge: {
    art: 'bridge',
    muscles: { primary: ['glutes'], secondary: ['hamstrings', 'lowerback', 'abs'] },
    name: '엉덩이 들기 (브릿지)', part: '엉덩이·허리', kind: 'reps', unit: '회', sets: 3, start: 12, step: 2, max: 25,
    rest: 45,
    steps: [
      '누워서 무릎을 세우고, 발은 엉덩이 쪽으로 가까이.',
      '팔은 몸 옆 바닥에 편하게.',
      '엉덩이에 힘을 주며 어깨~무릎이 일자가 될 때까지 들어요.',
      '위에서 1초 버티고 천천히 내려와요.',
    ],
    mistakes: ['허리를 과하게 꺾음 → 엉덩이 힘으로만', '발이 너무 멀리 있음 → 발뒤꿈치를 엉덩이 가까이'],
    breath: '올릴 때 내쉬고, 내릴 때 들이쉬기',
    easier: '조금만 올렸다 내리기',
  },
  superman: {
    art: 'superman',
    muscles: { primary: ['lowerback', 'upperback'], secondary: ['glutes', 'hamstrings', 'shoulders'] },
    name: '엎드려 등 들기 (슈퍼맨)', part: '등·자세 교정', kind: 'reps', unit: '회', sets: 3, start: 10, step: 2, max: 20,
    rest: 45,
    steps: [
      '엎드려서 팔을 머리 앞으로 쭉 뻗어요.',
      '시선은 바닥, 목은 길게.',
      '팔·가슴과 다리를 동시에 살짝 들어 2초 버텨요.',
      '천천히 내려와요.',
    ],
    mistakes: ['고개를 확 젖힘 → 시선은 바닥', '너무 높이 들려고 함 → 살짝만 들어도 충분'],
    breath: '들 때 내쉬고, 내릴 때 들이쉬기',
    easier: '팔만, 또는 다리만 번갈아 들기',
  },
  plank: {
    art: 'plank',
    muscles: { primary: ['abs'], secondary: ['obliques', 'shoulders', 'glutes', 'quads'] },
    name: '플랭크', part: '복근·코어', kind: 'time', unit: '초', sets: 3, start: 20, step: 5, max: 90,
    rest: 45,
    steps: [
      '팔꿈치를 어깨 바로 아래에 두고 엎드려요.',
      '발끝으로 몸을 들어 머리~발뒤꿈치를 일자로.',
      '배꼽을 등 쪽으로 당기듯 배에 힘을 줘요.',
      '정해진 시간 동안 버텨요.',
    ],
    mistakes: ['엉덩이가 처짐/솟음 → 일자 유지', '숨을 참음 → 짧게 계속 쉬기'],
    breath: '숨 참지 말고 짧고 일정하게',
    easier: '무릎을 바닥에 대고 하기',
  },
  walk20: {
    art: 'walk',
    muscles: { primary: ['quads', 'calves', 'glutes'], secondary: ['hamstrings', 'abs'] },
    name: '빠르게 걷기 20분', part: '체력·다이어트', kind: 'time', unit: '분', sets: 1, start: 20, step: 5, max: 40,
    rest: 0,
    steps: ['약간 숨이 차지만 대화는 가능한 속도로.', '팔을 자연스럽게 앞뒤로 흔들어요.', '가슴 펴고 시선은 10m 앞.'],
    mistakes: ['고개 숙이고 폰 보며 걷기 → 시선은 앞'],
    breath: '편하게, 코로 들이쉬고 입으로 내쉬기',
    easier: '10분씩 두 번 나눠 걷기',
  },
  walk45: {
    art: 'walk',
    muscles: { primary: ['quads', 'calves', 'glutes'], secondary: ['hamstrings', 'abs'] },
    name: '야외 걷기 45분', part: '체력·다이어트', kind: 'time', unit: '분', sets: 1, start: 45, step: 5, max: 60,
    rest: 0,
    steps: ['공원·동네를 빠르게 걸어요.', '가벼운 등산도 좋아요.', '물 챙기기.'],
    mistakes: ['처음부터 너무 빠르게 → 처음 5분은 천천히'],
    breath: '대화 가능한 정도로',
    easier: '30분부터 시작',
  },
  chest: {
    art: 'chest',
    muscles: { primary: ['chest', 'shoulders'], secondary: ['upperback'] }, stretch: true,
    name: '가슴 펴기 (문틀 스트레칭)', part: '자세 교정 (굽은 어깨)', kind: 'time', unit: '초', sets: 2, start: 30, step: 0, max: 30,
    rest: 10,
    steps: ['문틀 양옆에 팔꿈치를 어깨 높이로 대요.', '한 발을 앞으로 내딛으며 몸을 천천히 앞으로 기울여요.', '가슴 앞쪽이 시원하게 늘어나는 느낌으로 30초 유지.'],
    mistakes: ['허리를 젖힘 → 배에 살짝 힘', '아플 만큼 세게 → 시원한 정도까지만'],
    breath: '천천히 깊게',
    easier: '문틀 없이 양손을 등 뒤에서 깍지 끼고 가슴 펴기',
  },
  chintuck: {
    art: null, // 공개 라이선스 그림 없음 → 설명과 몸 그림으로 안내
    muscles: { primary: ['neck'], secondary: ['traps'] },
    name: '턱 당기기', part: '자세 교정 (거북목)', kind: 'reps', unit: '회', sets: 1, start: 10, step: 0, max: 10,
    rest: 0,
    steps: ['바르게 앉거나 서요.', '턱을 아래로 숙이지 말고, 뒤로 수평으로 당겨 이중턱을 만들어요.', '3초 버티고 풀기.'],
    mistakes: ['고개를 숙임 → 수평으로 뒤로'],
    breath: '편하게',
    easier: '벽에 뒤통수를 대고 하기',
  },
  catcow: {
    art: 'catcow',
    muscles: { primary: ['lowerback', 'upperback'], secondary: ['abs'] }, stretch: true,
    name: '고양이-소 자세', part: '허리·등 풀기', kind: 'reps', unit: '회', sets: 1, start: 10, step: 0, max: 10,
    rest: 0,
    steps: ['네발 자세: 손은 어깨 아래, 무릎은 엉덩이 아래.', '숨 내쉬며 등을 둥글게 말고 배꼽을 봐요(고양이).', '숨 들이쉬며 등을 내리고 시선은 앞(소).'],
    mistakes: ['너무 빠르게 → 숨에 맞춰 천천히'],
    breath: '말 때 내쉬고, 펼 때 들이쉬기',
    easier: '움직임을 작게',
  },
  // ---- 준비 운동 (동적: 몸을 데우고 관절을 깨움) ----
  armcircle: {
    art: 'armcircle', phase: 'warmup', muscles: { primary: ['shoulders'], secondary: ['upperback', 'chest'] },
    name: '팔 돌리기', part: '준비 운동 · 어깨', kind: 'time', unit: '초', sets: 1, start: 30, step: 0, max: 30, rest: 0,
    steps: ['팔을 옆으로 쭉 뻗어요.', '작은 원으로 앞으로 15초 돌려요.', '반대로 뒤로 15초 돌리며 원을 점점 크게.'],
    mistakes: ['어깨를 으쓱 → 어깨는 귀에서 멀리'], breath: '편하게', easier: '팔을 굽혀 손을 어깨에 얹고 돌리기',
  },
  legswing: {
    art: 'legswing', phase: 'warmup', sides: true, muscles: { primary: ['hamstrings', 'quads'], secondary: ['glutes'] },
    name: '다리 앞뒤 흔들기', part: '준비 운동 · 고관절', kind: 'reps', unit: '회', sets: 2, start: 10, step: 0, max: 10, rest: 5,
    steps: ['벽이나 의자를 한 손으로 잡고 옆으로 서요.', '바깥쪽 다리를 앞뒤로 시계추처럼 흔들어요.', '편한 범위에서 점점 크게. 반대쪽도.'],
    mistakes: ['허리를 같이 흔듦 → 상체는 세우고 다리만'], breath: '편하게', easier: '작게 흔들기',
  },
  highknee: {
    art: 'highknee', phase: 'warmup', muscles: { primary: ['quads', 'calves'], secondary: ['abs', 'glutes'] },
    name: '제자리 무릎 들기', part: '준비 운동 · 체온 올리기', kind: 'time', unit: '초', sets: 1, start: 40, step: 0, max: 40, rest: 0,
    steps: ['제자리에서 걷듯 무릎을 번갈아 골반 높이까지 들어요.', '팔도 같이 흔들어요.', '숨이 살짝 찰 정도로.'],
    mistakes: ['쿵쿵 뛰기 → 층간소음·무릎 부담. 발 앞쪽으로 사뿐히'], breath: '리듬에 맞춰 편하게', easier: '제자리 걷기',
  },
  // ---- 마무리 스트레칭 (정적: 늘린 채 유지) ----
  quadstretch: {
    art: 'quadstretch', phase: 'cooldown', sides: true, stretch: true, muscles: { primary: ['quads'], secondary: ['abs'] },
    name: '허벅지 앞 스트레칭', part: '마무리 · 허벅지 앞', kind: 'time', unit: '초', sets: 2, start: 30, step: 0, max: 30, rest: 5,
    steps: ['벽을 한 손으로 잡고 서요.', '한쪽 발목을 잡아 뒤꿈치를 엉덩이 쪽으로 당겨요.', '무릎은 아래를 향하게, 30초 유지. 반대쪽도.'],
    mistakes: ['허리를 젖힘 → 배에 힘, 골반을 살짝 앞으로'], breath: '천천히 깊게', easier: '누워서 옆으로 하기',
  },
  hamstring: {
    art: 'hamstring', phase: 'cooldown', sides: true, stretch: true, muscles: { primary: ['hamstrings'], secondary: ['calves', 'lowerback'] },
    name: '허벅지 뒤 스트레칭', part: '마무리 · 허벅지 뒤', kind: 'time', unit: '초', sets: 2, start: 30, step: 0, max: 30, rest: 5,
    steps: ['낮은 의자나 계단에 한쪽 발뒤꿈치를 올려요.', '허리를 편 채 엉덩이를 뒤로 빼며 상체를 숙여요.', '허벅지 뒤가 당기면 30초 유지. 반대쪽도.'],
    mistakes: ['등을 둥글게 말기 → 허리는 펴고 배꼽을 허벅지 쪽으로'], breath: '천천히 깊게', easier: '바닥에 앉아 한 다리 펴고 숙이기',
  },
  hipflexor: {
    art: 'hipflexor', phase: 'cooldown', sides: true, stretch: true, muscles: { primary: ['quads'], secondary: ['abs', 'glutes'] },
    name: '고관절 앞 스트레칭', part: '마무리 · 오래 앉아 굳은 골반', kind: 'time', unit: '초', sets: 2, start: 30, step: 0, max: 30, rest: 5,
    steps: ['한쪽 무릎을 바닥에 대고 런지 자세를 만들어요.', '뒤쪽 엉덩이를 조이며 골반을 앞으로 살짝 밀어요.', '뒤쪽 다리 앞이 당기면 30초 유지. 반대쪽도.'],
    mistakes: ['허리를 젖히기 → 엉덩이를 조이면 허리 대신 골반 앞이 늘어나요'], breath: '천천히 깊게', easier: '무릎 밑에 수건 깔기',
  },
  shoulder: {
    art: 'shoulder', phase: 'cooldown', sides: true, stretch: true, muscles: { primary: ['shoulders'], secondary: ['upperback', 'triceps'] },
    name: '어깨 스트레칭', part: '마무리 · 어깨', kind: 'time', unit: '초', sets: 2, start: 20, step: 0, max: 20, rest: 5,
    steps: ['한 팔을 가슴 앞으로 가로질러 뻗어요.', '반대 팔로 팔꿈치 위를 몸 쪽으로 당겨요.', '20초 유지. 반대쪽도.'],
    mistakes: ['어깨가 올라감 → 어깨를 내리고 목은 길게'], breath: '천천히 깊게', easier: '살살 당기기',
  },
  calfstretch: {
    art: 'calfstretch', phase: 'cooldown', sides: true, stretch: true, muscles: { primary: ['calves'], secondary: ['hamstrings'] },
    name: '종아리 스트레칭', part: '마무리 · 종아리', kind: 'time', unit: '초', sets: 2, start: 30, step: 0, max: 30, rest: 5,
    steps: ['벽을 두 손으로 밀며 한 발을 뒤로 뻗어요.', '뒤쪽 뒤꿈치를 바닥에 붙인 채 몸을 앞으로 기울여요.', '종아리가 당기면 30초 유지. 반대쪽도.'],
    mistakes: ['뒤꿈치가 들림 → 뒤꿈치를 바닥에 꾹'], breath: '천천히 깊게', easier: '보폭을 줄이기',
  },
  child: {
    art: 'child', phase: 'cooldown', stretch: true, muscles: { primary: ['lowerback', 'upperback'], secondary: ['shoulders', 'glutes'] },
    name: '아이 자세', part: '마무리 · 등·허리 이완', kind: 'time', unit: '초', sets: 1, start: 40, step: 0, max: 40, rest: 0,
    steps: ['무릎을 꿇고 앉아 엉덩이를 발뒤꿈치 쪽으로.', '팔을 앞으로 쭉 뻗으며 이마를 바닥에.', '숨을 천천히 쉬며 40초.'],
    mistakes: ['엉덩이가 들림 → 무릎을 조금 벌리면 편해요'], breath: '배로 천천히', easier: '이마 밑에 베개',
  },
  // ---- 2·3단계 집 운동 ----
  revlunge: {
    art: 'revlunge', perSide: true, muscles: { primary: ['quads', 'glutes'], secondary: ['hamstrings', 'calves', 'abs'] },
    name: '리버스 런지', part: '허벅지·엉덩이 (한 다리씩)', kind: 'reps', unit: '회', sets: 3, start: 8, step: 2, max: 16, rest: 60,
    steps: ['한 발을 뒤로 크게 딛으며 내려가요.', '뒷무릎이 바닥에 닿기 직전까지.', '앞발 뒤꿈치로 밀며 처음 자리로. 다리를 바꿔요.'],
    mistakes: ['앞무릎이 안쪽으로 → 무릎은 발끝 방향'], breath: '내려갈 때 들이쉬고, 올라올 때 내쉬기', easier: '보폭을 줄이고 의자 잡기',
  },
  slbridge: {
    art: 'slbridge', perSide: true, muscles: { primary: ['glutes'], secondary: ['hamstrings', 'lowerback', 'abs'] },
    name: '한 다리 브릿지', part: '엉덩이 (한 다리씩)', kind: 'reps', unit: '회', sets: 3, start: 8, step: 2, max: 15, rest: 45,
    steps: ['누워서 한쪽 무릎은 세우고, 다른 다리는 펴서 들어요.', '세운 발로 바닥을 밀며 엉덩이를 들어요.', '골반이 기울지 않게 1초 버티고 내려와요. 다리를 바꿔요.'],
    mistakes: ['골반이 한쪽으로 기울기 → 양쪽 엉덩이 높이를 맞추기'], breath: '올릴 때 내쉬기', easier: '두 다리 브릿지',
  },
  birddog: {
    art: 'birddog', perSide: true, muscles: { primary: ['lowerback', 'abs'], secondary: ['glutes', 'shoulders'] },
    name: '버드독', part: '허리·코어 (좌우 번갈아)', kind: 'reps', unit: '회', sets: 3, start: 8, step: 2, max: 14, rest: 45,
    steps: ['네발 자세에서 배에 힘을 줘요.', '오른팔과 왼다리를 동시에 쭉 뻗어 2초 버텨요.', '돌아와서 반대쪽. 좌우 한 번씩이 1회.'],
    mistakes: ['허리가 꺾이거나 골반이 돌아감 → 등 위에 컵이 있다고 생각하기'], breath: '뻗을 때 내쉬기', easier: '팔만, 다리만 따로',
  },
  sideplank: {
    art: 'sideplank', sides: true, muscles: { primary: ['obliques'], secondary: ['abs', 'shoulders', 'glutes'] },
    name: '사이드 플랭크', part: '옆구리·코어', kind: 'time', unit: '초', sets: 2, start: 20, step: 5, max: 60, rest: 15,
    steps: ['옆으로 누워 팔꿈치를 어깨 아래에 둬요.', '엉덩이를 들어 머리~발이 일직선이 되게.', '버티고, 반대쪽도.'],
    mistakes: ['엉덩이가 처짐 → 위쪽 골반을 천장으로'], breath: '짧게 계속', easier: '아래쪽 무릎을 바닥에 대기',
  },
  bulgarian: {
    art: 'bulgarian', perSide: true, muscles: { primary: ['quads', 'glutes'], secondary: ['hamstrings', 'calves', 'abs'] },
    name: '불가리안 스플릿 스쿼트', part: '허벅지·엉덩이 (한 다리씩)', kind: 'reps', unit: '회', sets: 3, start: 8, step: 2, max: 15, rest: 60,
    steps: ['의자를 등지고 서서 한 발등을 의자에 올려요.', '앞다리로 수직으로 내려가요.', '앞발 전체로 밀며 올라와요. 다리를 바꿔요.'],
    mistakes: ['앞발이 의자에 너무 가까움 → 내려갔을 때 앞 정강이가 거의 수직이 되게'], breath: '내려갈 때 들이쉬기', easier: '리버스 런지',
  },
  declinepush: {
    art: 'declinepush', muscles: { primary: ['chest', 'shoulders'], secondary: ['triceps', 'abs'] },
    name: '디클라인 푸시업', part: '윗가슴·어깨', kind: 'reps', unit: '회', sets: 3, start: 8, step: 2, max: 20, rest: 60,
    steps: ['발을 의자에 올리고 손은 어깨너비보다 조금 넓게.', '몸을 일직선으로 유지하며 내려가요.', '바닥을 밀어 올라와요.'],
    mistakes: ['엉덩이가 처짐 → 배와 엉덩이에 힘'], breath: '밀 때 내쉬기', easier: '일반 푸시업',
  },
  supermanhold: {
    art: 'supermanhold', muscles: { primary: ['lowerback', 'upperback'], secondary: ['glutes', 'hamstrings', 'shoulders'] },
    name: '슈퍼맨 홀드', part: '등·허리 (버티기)', kind: 'time', unit: '초', sets: 3, start: 15, step: 5, max: 45, rest: 45,
    steps: ['엎드려 팔을 앞으로 뻗어요.', '팔·가슴·다리를 살짝 들어요.', '그대로 버텨요.'],
    mistakes: ['고개 젖히기 → 시선은 바닥'], breath: '짧게 계속', easier: '슈퍼맨(들었다 내리기)',
  },
  shouldertap: {
    art: 'shouldertap', muscles: { primary: ['abs', 'shoulders'], secondary: ['obliques', 'triceps', 'chest', 'glutes'] },
    name: '플랭크 어깨 터치', part: '코어·어깨', kind: 'reps', unit: '회', sets: 3, start: 12, step: 2, max: 30, rest: 45,
    steps: ['팔을 편 플랭크 자세.', '한 손으로 반대쪽 어깨를 터치해요.', '엉덩이가 흔들리지 않게 번갈아. 좌우 합쳐서 셉니다.'],
    mistakes: ['엉덩이가 좌우로 흔들림 → 발을 더 넓게 벌리기'], breath: '짧게 계속', easier: '무릎 대고 하기',
  },
  // ---- 헬스장 ----
  legpress: {
    art: 'legpress', gym: true, muscles: { primary: ['quads', 'glutes'], secondary: ['hamstrings', 'calves'] },
    name: '레그 프레스', part: '헬스장 · 하체', kind: 'reps', unit: '회', sets: 3, start: 12, step: 2, max: 15, rest: 90,
    steps: ['등과 엉덩이를 등받이에 붙이고, 발은 발판 가운데에 어깨너비로.', '안전 손잡이를 풀고 무릎을 90도까지 굽혀요.', '발 전체로 밀어 올려요(무릎을 끝까지 잠그지 않기).'],
    mistakes: ['엉덩이가 등받이에서 뜸 → 내려가는 깊이를 줄이기'], breath: '밀 때 내쉬기', easier: '무게를 낮추기',
  },
  chestpress: {
    art: 'chestpress', gym: true, muscles: { primary: ['chest'], secondary: ['triceps', 'shoulders'] },
    name: '체스트 프레스 머신', part: '헬스장 · 가슴', kind: 'reps', unit: '회', sets: 3, start: 12, step: 2, max: 15, rest: 90,
    steps: ['손잡이가 가슴 높이에 오도록 의자를 맞춰요.', '등을 붙이고 가슴을 편 채 앞으로 밀어요.', '천천히 돌아와요.'],
    mistakes: ['어깨가 앞으로 말림 → 날개뼈를 뒤로 모은 채'], breath: '밀 때 내쉬기', easier: '무게를 낮추기',
  },
  latpulldown: {
    art: 'latpulldown', gym: true, muscles: { primary: ['upperback'], secondary: ['biceps', 'shoulders'] },
    name: '랫 풀다운', part: '헬스장 · 등', kind: 'reps', unit: '회', sets: 3, start: 12, step: 2, max: 15, rest: 90,
    steps: ['허벅지 패드를 맞추고 바를 어깨보다 넓게 잡아요.', '가슴을 펴고 팔꿈치를 옆구리로 끌어내리듯 당겨요.', '바가 턱~윗가슴에 오면 천천히 올려요.'],
    mistakes: ['몸을 뒤로 크게 젖혀 반동 → 살짝만 기울이기'], breath: '당길 때 내쉬기', easier: '무게를 낮추기',
  },
  machinerow: {
    art: 'machinerow', gym: true, muscles: { primary: ['upperback'], secondary: ['biceps', 'shoulders', 'lowerback'] },
    name: '시티드 로우 머신', part: '헬스장 · 등', kind: 'reps', unit: '회', sets: 3, start: 12, step: 2, max: 15, rest: 90,
    steps: ['가슴을 패드에 대거나 허리를 세우고 앉아요.', '팔꿈치를 뒤로 당기며 날개뼈를 모아요.', '천천히 팔을 펴요.'],
    mistakes: ['허리를 앞뒤로 흔들기 → 상체는 고정'], breath: '당길 때 내쉬기', easier: '무게를 낮추기',
  },
  gobletsquat: {
    art: 'gobletsquat', gym: true, muscles: { primary: ['quads', 'glutes'], secondary: ['abs', 'hamstrings', 'calves'] },
    name: '고블릿 스쿼트', part: '헬스장 · 하체', kind: 'reps', unit: '회', sets: 3, start: 10, step: 2, max: 15, rest: 90,
    steps: ['덤벨 한쪽 끝을 두 손으로 가슴 앞에 들어요.', '팔꿈치가 무릎 안쪽을 지나도록 앉아요.', '발 전체로 밀며 일어나요.'],
    mistakes: ['덤벨이 몸에서 멀어짐 → 가슴에 붙이기'], breath: '내려갈 때 들이쉬기', easier: '가벼운 덤벨·맨몸 스쿼트',
  },
};

export function artFrames(artId) {
  return artId ? [1, 2, 3].map((n) => `art/${artId}/frame-${n}.svg`) : [];
}

export function unitLabel(ex) { return ex.perSide ? `${ex.unit}(각 다리)` : ex.unit; }

export function videoLink(id) {
  const q = encodeURIComponent(`${EXERCISES[id].name.replace(/\s*\(.*\)/, '')} 올바른 자세 초보`);
  return `https://www.youtube.com/results?search_query=${q}`;
}
