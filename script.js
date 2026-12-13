/* =========================================================
   신나는 1학년 구구단 놀이터 (2단~20단) - 동작 스크립트 (script.js)
   - 2단~9단 (기본 구구단) & 10단~20단 (도전! 큰 수 구구단)
   - 10단 이상은 초등 1학년 눈높이에 맞춰 '10개 묶음 + 낱개'로
     시각화하고, 100 이상 숫자도 자연스러운 한국어로 읽어줍니다.
   ========================================================= */

// ---------------------------------------------------------
// 1. 단별 테마 데이터 (2단 ~ 20단)
// 각 단마다 아이들이 좋아하는 이모지와 파스텔 색상을 지정합니다.
// ---------------------------------------------------------
const DAN_THEMES = {
  // 기본 구구단 (2단 ~ 9단)
  2: { emoji: '🍎', itemName: '사과', color: '#ffe3e3', shadow: '#f8b4b4' },
  3: { emoji: '🍓', itemName: '딸기', color: '#ffdce8', shadow: '#f4abc4' },
  4: { emoji: '🐥', itemName: '병아리', color: '#fff3c4', shadow: '#f3d36b' },
  5: { emoji: '🐸', itemName: '개구리', color: '#dcfce7', shadow: '#9ce2b6' },
  6: { emoji: '🐳', itemName: '고래', color: '#dbeafe', shadow: '#9ec5fe' },
  7: { emoji: '🍇', itemName: '포도', color: '#efe1ff', shadow: '#cba8f5' },
  8: { emoji: '🍊', itemName: '귤', color: '#ffead2', shadow: '#f8be81' },
  9: { emoji: '⭐', itemName: '별', color: '#e0e7ff', shadow: '#a5b4fc' },

  // 도전! 큰 수 구구단 (10단 ~ 20단)
  10: { emoji: '🍩', itemName: '도넛', color: '#ffe5d9', shadow: '#f5b89c' },
  11: { emoji: '🐶', itemName: '강아지', color: '#fff4d6', shadow: '#f0d284' },
  12: { emoji: '🐱', itemName: '고양이', color: '#ffe4ef', shadow: '#f3b2cd' },
  13: { emoji: '🐰', itemName: '토끼', color: '#f3e8ff', shadow: '#d2b4f8' },
  14: { emoji: '🐼', itemName: '판다', color: '#e0f7f4', shadow: '#9cdcd4' },
  15: { emoji: '🦕', itemName: '공룡', color: '#e6f9d8', shadow: '#b1e08e' },
  16: { emoji: '🦄', itemName: '유니콘', color: '#fae8ff', shadow: '#e4b3f5' },
  17: { emoji: '🍉', itemName: '수박', color: '#ffe0e0', shadow: '#f5a8a8' },
  18: { emoji: '🎈', itemName: '풍선', color: '#e0f2fe', shadow: '#9ad0f5' },
  19: { emoji: '🧁', itemName: '컵케이크', color: '#fef3c7', shadow: '#f3ce6b' },
  20: { emoji: '🚀', itemName: '로켓', color: '#e2e8ff', shadow: '#a5b8f9' }
};

// ---------------------------------------------------------
// 2. 앱의 현재 상태를 저장하는 변수 모음
// ---------------------------------------------------------
const state = {
  currentDan: 2,        // 현재 보고 있는 단 (2 ~ 20)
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
const basicDanGrid = document.getElementById('basicDanGrid');
const challengeDanGrid = document.getElementById('challengeDanGrid');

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
const tenGroupTip = document.getElementById('tenGroupTip');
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
// 4. 숫자 -> 한국어 구구단 발음 변환 함수 (1 ~ 999 지원)
// - 2단~9단: 초등학교 구구단 암송 리듬 (예: "이 삼은 육", "칠 팔에 오십육")
// - 10단~20단: 또박또박 쉬운 읽기 (예: "십이 곱하기 삼은 삼십육", "이십 곱하기 구는 백팔십")
// ---------------------------------------------------------
const SINO_DIGITS = ['', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구'];
// 한자어 숫자 중 받침이 있는 수(일, 삼, 육, 칠, 팔) -> '은', 없는 수 -> '는'
const HAS_BATCHIM_DIGITS = new Set([1, 3, 6, 7, 8]);

function numberToSinoKorean(num) {
  if (num === 0) return '영';

  const hundreds = Math.floor(num / 100);
  const tens = Math.floor((num % 100) / 10);
  const ones = num % 10;

  let text = '';

  if (hundreds > 0) {
    // 100은 '일백'이 아니라 '백'으로 자연스럽게 읽습니다
    text += hundreds === 1 ? '백' : `${SINO_DIGITS[hundreds]}백`;
  }
  if (tens > 0) {
    // 10은 '일십'이 아니라 '십'으로 자연스럽게 읽습니다
    text += tens === 1 ? '십' : `${SINO_DIGITS[tens]}십`;
  }
  if (ones > 0) {
    text += SINO_DIGITS[ones];
  }

  return text;
}

function getKoreanReading(dan, step) {
  const result = dan * step;
  const danWord = numberToSinoKorean(dan);
  const stepWord = numberToSinoKorean(step);
  const resultWord = numberToSinoKorean(result);

  // 10단~20단은 초등 1학년이 헷갈리지 않게 "십이 곱하기 삼은 삼십육" 형식으로 읽어줍니다
  if (dan >= 10) {
    const particle = HAS_BATCHIM_DIGITS.has(step) ? '은' : '는';
    return `${danWord} 곱하기 ${stepWord}${particle} ${resultWord}`;
  }

  // 2단~9단은 친숙한 한국어 구구단 암송 리듬을 적용합니다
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
    console.warn('효과음 재생을 건너뛰었습니다:', err);
  }
}

function speakKorean(text, onEndCallback = null) {
  if (!state.soundEnabled || !('speechSynthesis' in window)) {
    if (onEndCallback) {
      state.autoPlayTimer = setTimeout(onEndCallback, 1800);
    }
    return;
  }

  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'ko-KR';
  utterance.rate = 0.9;   // 1학년 아이가 큰 수도 또박또박 듣기 편한 속도입니다
  utterance.pitch = 1.12; // 밝고 친근한 목소리 톤으로 설정합니다

  if (onEndCallback) {
    utterance.onend = () => {
      state.autoPlayTimer = setTimeout(onEndCallback, 650);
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
// 7. 첫 화면: 2단~9단(기본) / 10단~20단(도전) 카드 생성하기
// ---------------------------------------------------------
function createDanCard(dan) {
  const theme = DAN_THEMES[dan];
  const cardBtn = document.createElement('button');
  cardBtn.type = 'button';
  cardBtn.className = 'dan-card';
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

  // 카드를 클릭하면 해당 단의 배워보기 화면으로 이동합니다
  cardBtn.addEventListener('click', () => {
    // 2단~20단까지 올라갈수록 음높이가 예쁘게 올라가도록 조정합니다
    playPopSound(480 + (dan % 10) * 30);
    openLearnScreen(dan);
  });

  return cardBtn;
}

function renderDanGrids() {
  basicDanGrid.textContent = '';
  challengeDanGrid.textContent = '';

  // 구역 1: 2단 ~ 9단
  for (let dan = 2; dan <= 9; dan++) {
    basicDanGrid.appendChild(createDanCard(dan));
  }

  // 구역 2: 10단 ~ 20단
  for (let dan = 10; dan <= 20; dan++) {
    challengeDanGrid.appendChild(createDanCard(dan));
  }
}

// ---------------------------------------------------------
// 8. 배워보기 화면: ×1 ~ ×9 바로가기 버튼 생성하기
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
  // 10~20단에서 아래쪽 카드를 눌렀을 때 배워보기 화면 맨 위가 보이도록 스크롤을 올립니다
  window.scrollTo({ top: 0, behavior: 'smooth' });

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
  void numResult.offsetWidth;
  numResult.style.animation = 'popBounce 0.35s ease';

  // 2) 구구단 읽기 문구 업데이트
  readingText.textContent = `“${reading}!”`;

  // 3) 묶어 세기 친절한 한글 설명 업데이트 (안전한 DOM 생성 방식)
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

  // 4) 10단~20단일 때는 '10개씩 묶기' 교육 팁을 표시합니다
  if (dan >= 10) {
    const tenCount = Math.floor(dan / 10);
    const remainCount = dan % 10;
    if (remainCount === 0) {
      tenGroupTip.textContent = `💡 한 접시에 10개 상자가 ${tenCount}개 들어있어요! 10씩 뛰어 세어보세요.`;
    } else {
      tenGroupTip.textContent = `💡 한 접시에 [10개 상자 ${tenCount}개 + 낱개 ${remainCount}개]로 나누어 두었어요!`;
    }
    tenGroupTip.hidden = false;
  } else {
    tenGroupTip.hidden = true;
  }

  // 5) 묶음 접시 그림 렌더링
  renderVisualGroups(dan, step, theme);

  // 6) 이전/다음 버튼 상태 및 1~9 바로가기 버튼 활성화 표시
  stepProgress.textContent = `${step} / 9`;
  prevStepBtn.disabled = step <= 1;
  nextStepBtn.disabled = step >= 9;

  const chips = stepSelector.querySelectorAll('.step-chip');
  chips.forEach((chip) => {
    const chipStep = Number(chip.dataset.step);
    chip.classList.toggle('active', chipStep === step);
  });

  // 7) 음성으로 또박또박 읽어주기
  if (shouldSpeak) {
    speakKorean(reading);
  }
}

// 묶음 접시(바구니)와 이모지를 화면에 그려주는 함수
// - 2단~9단: 접시 안에 이모지를 그대로 배치
// - 10단~20단: 초등 1학년 십진법 원리에 맞춰 [10개 상자] + [낱개 상자]로 분해 배치
function renderVisualGroups(dan, step, theme) {
  groupsContainer.textContent = '';

  for (let groupIndex = 1; groupIndex <= step; groupIndex++) {
    const plate = document.createElement('div');
    plate.className = dan >= 10 ? 'group-plate large-dan' : 'group-plate';
    plate.style.animationDelay = `${(groupIndex - 1) * 55}ms`;

    const label = document.createElement('span');
    label.className = 'group-label';
    label.textContent = `${groupIndex}묶음`;
    plate.appendChild(label);

    if (dan < 10) {
      // 2단 ~ 9단: 한 접시에 이모지를 2열 또는 3열로 예쁘게 담습니다
      const itemsGrid = document.createElement('div');
      itemsGrid.className = dan === 2 ? 'group-items count-2' : 'group-items';

      for (let i = 0; i < dan; i++) {
        const itemSpan = document.createElement('span');
        itemSpan.className = 'group-emoji';
        itemSpan.textContent = theme.emoji;
        itemsGrid.appendChild(itemSpan);
      }

      plate.appendChild(itemsGrid);
    } else {
      // 10단 ~ 20단: 10개씩 네모 상자로 묶고, 남은 낱개는 점선 상자에 담아줍니다
      const bundlesWrap = document.createElement('div');
      bundlesWrap.className = 'ten-bundles-wrap';

      const tenBoxCount = Math.floor(dan / 10);
      const remainder = dan % 10;

      // 10개 상자 생성 (5개씩 2줄)
      for (let t = 0; t < tenBoxCount; t++) {
        const tenBox = document.createElement('div');
        tenBox.className = 'ten-box';

        const tag = document.createElement('span');
        tag.className = 'ten-box-tag';
        tag.textContent = '10개 묶음';
        tenBox.appendChild(tag);

        const tenGrid = document.createElement('div');
        tenGrid.className = 'ten-box-grid';
        for (let i = 0; i < 10; i++) {
          const itemSpan = document.createElement('span');
          itemSpan.className = 'group-emoji';
          itemSpan.textContent = theme.emoji;
          tenGrid.appendChild(itemSpan);
        }

        tenBox.appendChild(tenGrid);
        bundlesWrap.appendChild(tenBox);
      }

      // 남은 낱개가 있을 경우 점선 상자 생성
      if (remainder > 0) {
        const remBox = document.createElement('div');
        remBox.className = 'remainder-box';

        const remGrid = document.createElement('div');
        remGrid.className = 'remainder-grid';
        for (let i = 0; i < remainder; i++) {
          const itemSpan = document.createElement('span');
          itemSpan.className = 'group-emoji';
          itemSpan.textContent = theme.emoji;
          remGrid.appendChild(itemSpan);
        }

        remBox.appendChild(remGrid);
        bundlesWrap.appendChild(remBox);
      }

      plate.appendChild(bundlesWrap);
    }

    groupsContainer.appendChild(plate);
  }
}

// ---------------------------------------------------------
// 11. '처음부터 다 듣기' 자동 재생 기능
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
  showToast('🎮 2단~20단 배워보기를 확인해 주시면 바로 2단계 퀴즈 놀이를 만들어 드릴게요!');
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
renderDanGrids();
renderStepSelector();
