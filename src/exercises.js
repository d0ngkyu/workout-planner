// 운동·자세 안내 데이터. 그림 좌표는 옆에서 본 모습(가로 100 x 세로 100, 바닥 y=90).
// frames[0] → frames[1] 사이를 오가며 움직임을 보여준다.
const P = (o) => o;

export const EXERCISES = {
  squat: {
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
    frames: [
      P({ head: [50, 17], sh: [50, 29], el: [60, 33], hand: [72, 33], hip: [50, 55], knee: [50, 72], foot: [50, 90] }),
      P({ head: [43, 37], sh: [45, 49], el: [57, 50], hand: [69, 50], hip: [32, 66], knee: [52, 70], foot: [49, 90] }),
    ],
  },
  pushup: {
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
    frames: [
      P({ head: [85, 52], sh: [76, 56], el: [76, 72], hand: [76, 88], hip: [44, 71], knee: [28, 78], foot: [12, 86] }),
      P({ head: [86, 71], sh: [76, 75], el: [64, 79], hand: [76, 88], hip: [44, 80], knee: [28, 83], foot: [12, 86] }),
    ],
  },
  bridge: {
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
    frames: [
      P({ head: [12, 82], sh: [22, 85], el: [32, 87], hand: [42, 87], hip: [48, 84], knee: [62, 66], foot: [70, 88] }),
      P({ head: [12, 82], sh: [22, 84], el: [32, 87], hand: [42, 87], hip: [46, 67], knee: [63, 63], foot: [70, 88] }),
    ],
  },
  superman: {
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
    frames: [
      P({ head: [15, 82], sh: [26, 85], el: [15, 86], hand: [4, 86], hip: [56, 86], knee: [72, 87], foot: [88, 87] }),
      P({ head: [14, 74], sh: [26, 79], el: [15, 75], hand: [4, 71], hip: [56, 85], knee: [72, 82], foot: [88, 78] }),
    ],
  },
  plank: {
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
    frames: [
      P({ head: [85, 66], sh: [76, 70], el: [76, 87], hand: [88, 87], hip: [44, 77], knee: [28, 81], foot: [12, 86] }),
      P({ head: [85, 65], sh: [76, 69], el: [76, 87], hand: [88, 87], hip: [44, 76], knee: [28, 81], foot: [12, 86] }),
    ],
  },
  walk20: {
    muscles: { primary: ['quads', 'calves', 'glutes'], secondary: ['hamstrings', 'abs'] },
    name: '빠르게 걷기 20분', part: '체력·다이어트', kind: 'time', unit: '분', sets: 1, start: 20, step: 5, max: 40,
    rest: 0,
    steps: ['약간 숨이 차지만 대화는 가능한 속도로.', '팔을 자연스럽게 앞뒤로 흔들어요.', '가슴 펴고 시선은 10m 앞.'],
    mistakes: ['고개 숙이고 폰 보며 걷기 → 시선은 앞'],
    breath: '편하게, 코로 들이쉬고 입으로 내쉬기',
    easier: '10분씩 두 번 나눠 걷기',
    frames: [
      P({ head: [50, 17], sh: [50, 29], el: [44, 42], hand: [40, 54], hip: [50, 55], knee: [56, 72], foot: [60, 90] }),
      P({ head: [50, 17], sh: [50, 29], el: [56, 42], hand: [60, 54], hip: [50, 55], knee: [45, 72], foot: [40, 90] }),
    ],
  },
  walk45: {
    muscles: { primary: ['quads', 'calves', 'glutes'], secondary: ['hamstrings', 'abs'] },
    name: '야외 걷기 45분', part: '체력·다이어트', kind: 'time', unit: '분', sets: 1, start: 45, step: 5, max: 60,
    rest: 0,
    steps: ['공원·동네를 빠르게 걸어요.', '가벼운 등산도 좋아요.', '물 챙기기.'],
    mistakes: ['처음부터 너무 빠르게 → 처음 5분은 천천히'],
    breath: '대화 가능한 정도로',
    easier: '30분부터 시작',
    frames: null, // walk20 그림 사용
  },
  chest: {
    muscles: { primary: ['chest', 'shoulders'], secondary: ['upperback'] }, stretch: true,
    name: '가슴 펴기', part: '자세 교정 (굽은 어깨)', kind: 'time', unit: '초', sets: 2, start: 30, step: 0, max: 30,
    rest: 10,
    steps: ['서서 양손을 등 뒤에서 깍지 껴요.', '어깨를 뒤로 모으고 가슴을 앞으로 내밀어요.', '팔을 살짝 아래로 뻗으며 30초 유지.'],
    mistakes: ['허리를 젖힘 → 배에 살짝 힘'],
    breath: '천천히 깊게',
    easier: '문틀에 팔을 대고 몸을 앞으로 기울이기',
    frames: [
      P({ head: [50, 17], sh: [50, 29], el: [50, 43], hand: [50, 56], hip: [50, 55], knee: [50, 72], foot: [50, 90] }),
      P({ head: [52, 16], sh: [51, 29], el: [43, 42], hand: [38, 54], hip: [50, 55], knee: [50, 72], foot: [50, 90] }),
    ],
  },
  chintuck: {
    muscles: { primary: ['neck'], secondary: ['traps'] },
    name: '턱 당기기', part: '자세 교정 (거북목)', kind: 'reps', unit: '회', sets: 1, start: 10, step: 0, max: 10,
    rest: 0,
    steps: ['바르게 앉거나 서요.', '턱을 아래로 숙이지 말고, 뒤로 수평으로 당겨 이중턱을 만들어요.', '3초 버티고 풀기.'],
    mistakes: ['고개를 숙임 → 수평으로 뒤로'],
    breath: '편하게',
    easier: '벽에 뒤통수를 대고 하기',
    frames: [
      P({ head: [57, 18], sh: [50, 29], el: [50, 43], hand: [50, 56], hip: [50, 55], knee: [50, 72], foot: [50, 90] }),
      P({ head: [50, 17], sh: [50, 29], el: [50, 43], hand: [50, 56], hip: [50, 55], knee: [50, 72], foot: [50, 90] }),
    ],
  },
  catcow: {
    muscles: { primary: ['lowerback', 'upperback'], secondary: ['abs'] }, stretch: true,
    name: '고양이-소 자세', part: '허리·등 풀기', kind: 'reps', unit: '회', sets: 1, start: 10, step: 0, max: 10,
    rest: 0,
    steps: ['네발 자세: 손은 어깨 아래, 무릎은 엉덩이 아래.', '숨 내쉬며 등을 둥글게 말고 배꼽을 봐요(고양이).', '숨 들이쉬며 등을 내리고 시선은 앞(소).'],
    mistakes: ['너무 빠르게 → 숨에 맞춰 천천히'],
    breath: '말 때 내쉬고, 펼 때 들이쉬기',
    easier: '움직임을 작게',
    frames: [
      P({ head: [79, 71], sh: [70, 63], mid: [52, 53], el: [70, 76], hand: [70, 88], hip: [34, 63], knee: [34, 88], foot: [14, 88] }),
      P({ head: [81, 55], sh: [70, 64], mid: [52, 70], el: [70, 76], hand: [70, 88], hip: [34, 63], knee: [34, 88], foot: [14, 88] }),
    ],
  },
};

export function framesOf(id) {
  const ex = EXERCISES[id];
  return ex.frames || EXERCISES.walk20.frames;
}

export function videoLink(id) {
  const q = encodeURIComponent(`${EXERCISES[id].name.replace(/\s*\(.*\)/, '')} 올바른 자세 초보`);
  return `https://www.youtube.com/results?search_query=${q}`;
}
