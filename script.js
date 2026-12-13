/* =========================================================
   신나는 1학년 구구단 놀이터 - 동작 스크립트 (script.js)
   1단계: 단 고르기 + 배워보기(묶어 세기 그림 & 한국어 음성 읽기)
   ========================================================= */

// ---------------------------------------------------------
// 1. 단별 테마 데이터 (2단 ~ 9단)
// 각 단마다 아이들이 친근하게 느낄 이모지와 파스텔 색상을 지정합니다.
// ---------------------------------------------------------
const DAN_THEMES = {
  2: { emoji: '🍎', itemName: '사과', color: '#ffe3e3', shadow: '#f8b4b4' },
  3: { emoji: '🍓', itemName: '딸기', color: '#ffdce8', shadow: '#f4abc4' },
  4: { emoji: '🐥', itemName: '병아리', color: '#fff3c4', shadow: '#f3d36b' },
  5: { emoji: '🐸', itemName: '개구리', color: '#dcfce7', shadow: '#9ce2b6' },
  6: { emoji: '🐳', itemName: '고래', color: '#dbeafe', shadow: '#9ec5fe' },
  7: { emoji: '🍇', itemName: '포도', color: '#efe1ff', shadow: '#cba8f5' },
  8: { emoji: '🍊', itemName: '귤', color: '#ffead2', shadow: '#f8be81' },
  9: { emoji: '⭐', itemName: '별', color: '#e0e7ff', shadow: '#a5b4fc' }
};

// ---------------------------------------------------------
// 2. 앱의 현재 상태를 저장하는 변수 모음
// ---------------------------------------------------------
const state = {
  currentDan: 2,        // 현재 보고 있는 단 (2 ~ 9)
  currentStep: 1,       // 현재 곱하는 수 (1 ~ 9)
  soundEnabled: true,   // 소리 켜짐 여부
  isAutoPlaying: false, // '처음부터 다 듣기' 자동 재생 중인지 여부
  autoPlayTimer: null   // 자동 재생 타이머 ID
};

// ---------------------------------------------------------
// 3. HTML 화면 요소(DOM)를 미리 찾아 변수에 담아둡니다
// ---------------------------------------------------------
const homeScreen = document.getElementById('homeScreen');
const learnScreen = document.getElementById('learnScreen');
const danGrid = document.getElementById('danGrid');

const soundToggleBtn = document.getElementById('soundToggleBtn');
const soundIcon = document.getElementById('soundIcon');
const soundLabel = document.getElementById('soundLabel');

const backToHomeBtn = document.getElementById('backToHomeBtn');
const currentDanBadge = document.getElementById('currentDanBadge');
const autoPlayBtn = document.getElementById('autoPlayBtn');

const numDan = document.getElementById('numDan');
const numStep = document.getElementById('numStep');
const numResult = document.getElementById('numResult');
const readingText = document.getElementById('readingText');
const speakAgainBtn = document.getElementById('speakAgainBtn');

const visualExplain = document.getElementById('visualExplain');
const groupsContainer = document.getElementById('groupsContainer');

const prevStepBtn = document.getElementById('prevStepBtn');
const nextStepBtn = document.getElementById('nextStepBtn');
const stepProgress = document.getElementById('stepProgress');
const stepSelector = document.getElementById('stepSelector');

const quizPreviewBtn = document.getElementById('quizPreviewBtn');
const toastMessage = document.getElementById('toastMessage');

// Web Audio API용 오디오 컨텍스트 (버튼 효과음 생성에 사용)
let audioCtx = null;
let toastTimer = null;

// ---------------------------------------------------------
// 4. 숫자 -> 한국어 구구단 발음 변환 함수
// 초등학교에서 실제로 외우는 자연스러운 구구단 리듬으로 바꿔줍니다.
// 예: 2 x 3 = 6 -> "이 삼은 육", 7 x 8 = 56 -> "칠 팔에 오십육"
// ---------------------------------------------------------
const SINO_DIGITS = ['', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구'];

function numberToSinoKorean(num) {
  if (num < 10) {
    return SINO_DIGITS[num];
  }
  const tens = Math.floor(num / 10);
  const ones = num % 10;
  const tensWord = tens === 1 ? '십' : `${SINO_DIGITS[tens]}십`;
  const onesWord = ones === 0 ? '' : SINO_DIGITS[ones];
  return `${tensWord}${onesWord}`;
}

function getKoreanReading(dan, step) {
  const result = dan * step;
  const danWord = SINO_DIGITS[dan];
  const stepWord = SINO_DIGITS[step];
  const resultWord = numberToSinoKorean(result);

  // 한국어 구구단 암송 리듬에 맞춘 연결 말(조사) 붙이기
  let connector = '';
  if (step === 1) {
    connector = '은'; // 예: 이 일은 이, 삼 일은 삼
  } else if (result < 10) {
    if ((dan === 2 && step === 2) || (dan === 3 && step === 2)) {
      connector = '는'; // 예: 이 이는 사, 삼 이는 육
    } else if ((dan === 2 && step === 3) || (dan === 3 && step === 3)) {
      connector = '은'; // 예: 이 삼은 육, 삼 삼은 구
    }
  } else if (step === 6 || step === 7 || step === 8) {
    connector = '에'; // 예: 이 육에 십이, 칠 팔에 오십육
  }

  return `${danWord} ${stepWord}${connector} ${resultWord}`;
}

// ---------------------------------------------------------
// 5. 귀여운 효과음 & 한국어 음성 읽어주기 기능
// ---------------------------------------------------------
function playPopSound(frequency = 523.25) {
  // 소리가 꺼져 있으면 재생하지 않습니다
  if (!state.soundEnabled) return;

  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    if (!audioCtx) {
      audioCtx = new AudioContextClass();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }

    // 실로폰처럼 맑고 짧게 '뾱!' 울리는 소리를 만듭니다
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();

    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(frequency, audioCtx.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(frequency * 1.25, audioCtx.currentTime + 0.08);

    gainNode.gain.setValueAtTime(0.12, audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.14);

    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);

    oscillator.start();
    oscillator.stop(audioCtx.currentTime + 0.15);
  } catch (err) {
    // 일부 브라우저 정책으로 오디오가 제한되어도 앱이 멈추지 않도록 안전하게 넘어갑니다
    console.warn('효과음 재생을 건너뛰었습니다:', err);
  }
}

function speakKorean(text, onEndCallback = null) {
  // 소리가 꺼져 있거나 브라우저가 음성 기능을 지원하지 않을 때 처리
  if (!state.soundEnabled || !('speechSynthesis' in window)) {
    if (onEndCallback) {
      state.autoPlayTimer = setTimeout(onEndCallback, 1600);
    }
    return;
  }

  // 이전에 읽던 소리가 남아있으면 바로 멈추고 새 소리를 읽습니다
  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'ko-KR';
  utterance.rate = 0.92;  // 1학년 아이가 듣기 편하도록 살짝 천천히 읽습니다
  utterance.pitch = 1.12; // 밝고 친근한 목소리 톤으로 설정합니다

  if (onEndCallback) {
    utterance.onend = () => {
      // 한 줄을 다 읽고 0.6초 숨을 고른 뒤 다음 줄로 넘어갑니다
      state.autoPlayTimer = setTimeout(onEndCallback, 600);
    };
    utterance.onerror = () => {
      stopAutoPlay();
    };
  }

  window.speechSynthesis.speak(utterance);
}

// ---------------------------------------------------------
// 6. 안내 토스트 메시지 표시 함수
// ---------------------------------------------------------
function showToast(message) {
  toastMessage.textContent = message;
  toastMessage.classList.add('show');

  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastMessage.classList.remove('show');
  }, 2800);
}

// ---------------------------------------------------------
// 7. 첫 화면: 2단 ~ 9단 카드 목록 생성하기
// ---------------------------------------------------------
function renderDanGrid() {
  danGrid.textContent = '';

  for (let dan = 2; dan <= 9; dan++) {
    const theme = DAN_THEMES[dan];
    const cardBtn = document.createElement('button');
    cardBtn.type = 'button';
    cardBtn.className = 'dan-card';
    // 각 단마다 고유한 파스텔 배경색과 입체 그림자색을 CSS 변수로 전달합니다
    cardBtn.style.setProperty('--card-color', theme.color);
    cardBtn.style.setProperty('--card-shadow', theme.shadow);

    const emojiSpan = document.createElement('span');
    emojiSpan.className = 'dan-card-emoji';
    emojiSpan.textContent = theme.emoji;

    const titleSpan = document.createElement('span');
    titleSpan.className = 'dan-card-title';
    titleSpan.textContent = `${dan}단`;

    const hintSpan = document.createElement('span');
    hintSpan.className = 'dan-card-hint';
    hintSpan.textContent = `${theme.itemName} ${dan}개씩!`;

    cardBtn.appendChild(emojiSpan);
    cardBtn.appendChild(titleSpan);
    cardBtn.appendChild(hintSpan);

    // 카드를 클릭하면 해당 단의 배워보기 화면으로 들어갑니다
    cardBtn.addEventListener('click', () => {
      playPopSound(523.25 + dan * 25);
      openLearnScreen(dan);
    });

    danGrid.appendChild(cardBtn);
  }
}

// ---------------------------------------------------------
// 8. 배워보기 화면: 1~9 바로가기 버튼 생성하기
// ---------------------------------------------------------
function renderStepSelector() {
  stepSelector.textContent = '';

  for (let step = 1; step <= 9; step++) {
    const chipBtn = document.createElement('button');
    chipBtn.type = 'button';
    chipBtn.className = 'step-chip';
    chipBtn.dataset.step = String(step);
    chipBtn.textContent = `× ${step}`;

    chipBtn.addEventListener('click', () => {
      stopAutoPlay();
      playPopSound(440 + step * 35);
      selectStep(step, true);
    });

    stepSelector.appendChild(chipBtn);
  }
}

// ---------------------------------------------------------
// 9. 화면 전환 함수 (첫 화면 <-> 배워보기 화면)
// ---------------------------------------------------------
function openLearnScreen(dan) {
  state.currentDan = dan;
  state.currentStep = 1;
  stopAutoPlay();

  const theme = DAN_THEMES[dan];
  currentDanBadge.textContent = `${theme.emoji} ${dan}단 배워보기`;

  homeScreen.classList.remove('active');
  learnScreen.classList.add('active');

  selectStep(1, true);
}

function backToHome() {
  stopAutoPlay();
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
  playPopSound(440);

  learnScreen.classList.remove('active');
  homeScreen.classList.add('active');
}

// ---------------------------------------------------------
// 10. 현재 곱셈 식 & 묶어 세기 그림 업데이트하기
// ---------------------------------------------------------
function selectStep(step, shouldSpeak = true) {
  state.currentStep = step;
  const dan = state.currentDan;
  const result = dan * step;
  const theme = DAN_THEMES[dan];
  const reading = getKoreanReading(dan, step);

  // 1) 곱셈 식 숫자 업데이트
  numDan.textContent = String(dan);
  numStep.textContent = String(step);
  numResult.textContent = String(result);

  // 결과 숫자가 바뀔 때마다 통통 튀는 애니메이션을 다시 실행합니다
  numResult.style.animation = 'none';
  void numResult.offsetWidth; // 브라우저 화면을 한 번 갱신하여 애니메이션을 초기화합니다
  numResult.style.animation = 'popBounce 0.35s ease';

  // 2) 구구단 읽기 문구 업데이트
  readingText.textContent = `“${reading}!”`;

  // 3) 묶어 세기 친절한 한글 설명 업데이트 (안전한 DOM 요소 생성 방식)
  visualExplain.textContent = '';
  const explainPrefix = document.createTextNode(`${theme.emoji} ${theme.itemName} `);
  const strongDan = document.createElement('strong');
  strongDan.textContent = `${dan}개`;
  const explainMid = document.createTextNode('씩 ');
  const strongStep = document.createElement('strong');
  strongStep.textContent = `${step}묶음`;
  const explainMid2 = document.createTextNode('이면 모두 ');
  const strongResult = document.createElement('strong');
  strongResult.textContent = `${result}개`;
  const explainEnd = document.createTextNode('예요!');

  visualExplain.append(
    explainPrefix,
    strongDan,
    explainMid,
    strongStep,
    explainMid2,
    strongResult,
    explainEnd
  );

  // 4) 묶음 접시 그림 렌더링
  renderVisualGroups(dan, step, theme);

  // 5) 이전/다음 버튼 상태 및 1~9 바로가기 버튼 활성화 표시
  stepProgress.textContent = `${step} / 9`;
  prevStepBtn.disabled = step <= 1;
  nextStepBtn.disabled = step >= 9;

  const chips = stepSelector.querySelectorAll('.step-chip');
  chips.forEach((chip) => {
    const chipStep = Number(chip.dataset.step);
    chip.classList.toggle('active', chipStep === step);
  });

  // 6) 음성으로 또박또박 읽어주기
  if (shouldSpeak) {
    speakKorean(reading);
  }
}

// 묶음 접시(바구니)와 이모지를 화면에 그려주는 함수
function renderVisualGroups(dan, step, theme) {
  groupsContainer.textContent = '';

  for (let groupIndex = 1; groupIndex <= step; groupIndex++) {
    const plate = document.createElement('div');
    plate.className = 'group-plate';
    // 접시가 하나씩 차례대로 뿅뿅 나타나도록 시간차를 줍니다
    plate.style.animationDelay = `${(groupIndex - 1) * 55}ms`;

    const label = document.createElement('span');
    label.className = 'group-label';
    label.textContent = `${groupIndex}묶음`;

    const itemsGrid = document.createElement('div');
    itemsGrid.className = dan === 2 ? 'group-items count-2' : 'group-items';

    // 한 묶음 안에 현재 단(dan)의 개수만큼 이모지를 채웁니다
    for (let i = 0; i < dan; i++) {
      const itemSpan = document.createElement('span');
      itemSpan.className = 'group-emoji';
      itemSpan.textContent = theme.emoji;
      itemsGrid.appendChild(itemSpan);
    }

    plate.appendChild(label);
    plate.appendChild(itemsGrid);
    groupsContainer.appendChild(plate);
  }
}

// ---------------------------------------------------------
// 11. '처음부터 다 듣기' 자동 재생 기능
// 1부터 9까지 순서대로 그림을 보여주며 읽어줍니다.
// ---------------------------------------------------------
function toggleAutoPlay() {
  if (state.isAutoPlaying) {
    stopAutoPlay();
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    return;
  }

  state.isAutoPlaying = true;
  autoPlayBtn.textContent = '⏹️ 멈추기';
  autoPlayBtn.classList.add('playing');

  playSequenceFrom(1);
}

function playSequenceFrom(step) {
  if (!state.isAutoPlaying) return;

  // 화면을 해당 단계로 바꾸되, 아래에서 완료 콜백과 함께 직접 음성을 재생합니다
  selectStep(step, false);

  const reading = getKoreanReading(state.currentDan, step);
  speakKorean(reading, () => {
    if (!state.isAutoPlaying) return;

    if (step < 9) {
      playSequenceFrom(step + 1);
    } else {
      stopAutoPlay();
      showToast(`👏 우와! ${state.currentDan}단을 끝까지 다 들었어요!`);
    }
  });
}

function stopAutoPlay() {
  state.isAutoPlaying = false;
  clearTimeout(state.autoPlayTimer);
  state.autoPlayTimer = null;
  autoPlayBtn.textContent = '▶️ 처음부터 다 듣기';
  autoPlayBtn.classList.remove('playing');
}

// ---------------------------------------------------------
// 12. 버튼 클릭 이벤트 연결하기
// ---------------------------------------------------------
soundToggleBtn.addEventListener('click', () => {
  state.soundEnabled = !state.soundEnabled;
  soundToggleBtn.setAttribute('aria-pressed', String(state.soundEnabled));
  soundToggleBtn.classList.toggle('muted', !state.soundEnabled);

  if (state.soundEnabled) {
    soundIcon.textContent = '🔊';
    soundLabel.textContent = '소리 켜짐';
    playPopSound(660);
    showToast('🔊 구구단 소리를 켰어요!');
  } else {
    soundIcon.textContent = '🔇';
    soundLabel.textContent = '소리 꺼짐';
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    showToast('🔇 조용히 공부할 수 있게 소리를 껐어요.');
  }
});

backToHomeBtn.addEventListener('click', backToHome);

autoPlayBtn.addEventListener('click', () => {
  playPopSound(587.33);
  toggleAutoPlay();
});

speakAgainBtn.addEventListener('click', () => {
  stopAutoPlay();
  const reading = getKoreanReading(state.currentDan, state.currentStep);
  speakKorean(reading);
});

prevStepBtn.addEventListener('click', () => {
  if (state.currentStep > 1) {
    stopAutoPlay();
    playPopSound(440);
    selectStep(state.currentStep - 1, true);
  }
});

nextStepBtn.addEventListener('click', () => {
  if (state.currentStep < 9) {
    stopAutoPlay();
    playPopSound(587.33);
    selectStep(state.currentStep + 1, true);
  }
});

quizPreviewBtn.addEventListener('click', () => {
  playPopSound(659.25);
  showToast('🎮 1단계 배워보기를 확인해 주시면 바로 2단계 퀴즈 놀이를 만들어 드릴게요!');
});

// 키보드 화살표(←, →)로도 쉽게 넘길 수 있게 지원합니다
document.addEventListener('keydown', (event) => {
  if (!learnScreen.classList.contains('active')) return;

  if (event.key === 'ArrowLeft' && state.currentStep > 1) {
    stopAutoPlay();
    selectStep(state.currentStep - 1, true);
  } else if (event.key === 'ArrowRight' && state.currentStep < 9) {
    stopAutoPlay();
    selectStep(state.currentStep + 1, true);
  }
});

// ---------------------------------------------------------
// 13. 페이지가 열릴 때 처음 한 번 실행되는 초기화 코드
// ---------------------------------------------------------
renderDanGrid();
renderStepSelector();
