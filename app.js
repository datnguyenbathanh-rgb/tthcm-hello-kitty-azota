/* ==========================================================================
   Tư Tưởng Hồ Chí Minh (Câu 100 – 190) • Hello Kitty × Azota
   100% Offline Quiz Engine + Kawaii Hello Kitty Effects & Web Audio Chimes
   Data Contract:
     1) window.TTHCM_QUESTIONS (if inlined by bundler)
     2) fallback: fetch('questions.json')
   Question Schema:
     { id (99..215), chapter (1..4), question, options: {a,b,c,d}, correct ('a'|'b'|'c'|'d'), explain, tip }
   ========================================================================== */

(function () {
  'use strict';

  const STORAGE_KEY = 'tthcm_hk_azota_v1';
  const MOCK_EXAM_COUNT = 40;
  const MOCK_EXAM_SECONDS = 30 * 60;

  const CHAPTERS = [
    { id: 1, code: 'Phần 1', range: 'Câu 100 – 111', title: 'CNXH & Hệ thống chính trị', icon: '🌸' },
    { id: 2, code: 'Phần 2', range: 'Câu 112 – 140', title: 'Đảng CSVN & Nhà nước pháp quyền', icon: '⭐' },
    { id: 3, code: 'Phần 3', range: 'Câu 141 – 172', title: 'Đại đoàn kết, Văn hóa & Đạo đức', icon: '🎀' },
    { id: 4, code: 'Phần 4', range: 'Câu 173 – 190', title: 'Mặt trận & Đoàn kết quốc tế', icon: '✨' }
  ];

  const HAPPY_MESSAGES = [
    'Chuẩn quá trời ơi! Quá đỉnh luôn bạn ơi! 🎀✨',
    'Xuất sắc luôn! Nắm chắc Tư tưởng Bác quá nè! 💖',
    'Hello Kitty tặng bạn 1 chiếc nơ hồng xinh xắn! 🎀',
    'Đúng phóc 100%! Điểm A+ Tư tưởng Hồ Chí Minh trong tầm tay! 🌟',
    'Tuyệt vời ông mặt trời! Tiếp tục giữ vững phong độ nha! ✨'
  ];

  const CHEER_TOASTS = [
    'Chuẩn quá trời ơi! 🎀',
    'Xuất sắc luôn! 💖',
    'Hello Kitty tặng bạn 1 chiếc nơ! 🎀✨',
    'Đỉnh quá bạn ơi! 🌟',
    'Chính xác tuyệt đối! 🍓✨'
  ];

  const ENCOURAGE_MESSAGES = [
    'Không sao đâu nha, đọc Mẹo nhớ là ăn chắc! 🎀💪',
    'Sai một lần là nhớ cả đời! Xem ngay Mẹo nhớ bên dưới nhé! 🍓',
    'Hello Kitty cổ vũ bạn! Câu này đã lưu vào Kho câu sai để ôn lại nè! 💖',
    'Gần đúng rồi đó! Đọc kỹ phần Giải thích để lần sau chọn phát ăn ngay! ✨'
  ];

  const IDLE_MESSAGES = [
    'Đọc thật kỹ câu hỏi rồi chọn đáp án bạn tin nhất nhé! 🎀',
    'Cố lên nào! Dùng phím A-D hoặc 1-4 để chọn nhanh hơn nha! 🍓',
    'Chú ý từ khóa trích dẫn và tên tác phẩm của Bác nhé! ✨'
  ];

  const STREAK_MILESTONES = new Set([3, 5, 10, 15, 20, 30, 50]);

  // Global Application State
  let ALL_QUESTIONS = [];
  let QUESTION_MAP = new Map();
  let store = loadStore();
  let currentView = 'loader';
  let wrongFilterChapter = 'all';
  let toastTimer = null;
  let confirmCallback = null;
  let audioCtx = null;

  // Active Quiz Session
  let session = null;
  let timerInterval = null;

  const $ = (id) => document.getElementById(id);

  const DOM = {
    // FX Layers
    kittyAtmosphere: $('kitty-atmosphere'),
    kawaiiFxLayer: $('kawaii-fx-layer'),

    // Views
    viewLoader: $('view-loader'),
    viewDashboard: $('view-dashboard'),
    viewWrongBank: $('view-wrong-bank'),
    viewQuiz: $('view-quiz'),

    // Loader
    loaderKitty: $('loader-kitty'),
    loaderTitle: $('loader-title'),
    loaderSubtitle: $('loader-subtitle'),
    loaderActions: $('loader-actions'),
    manualJsonInput: $('manual-json-input'),
    btnRetryLoad: $('btn-retry-load'),

    // Dashboard
    brandBowIcon: $('brand-bow-icon'),
    btnToggleFx: $('btn-toggle-fx'),
    btnToggleSound: $('btn-toggle-sound'),
    soundIconDash: $('sound-icon-dash'),
    heroKitty: $('hero-kitty'),
    heroSpeech: $('hero-speech'),
    heroMasteryPct: $('hero-mastery-pct'),
    heroProgressBarWrap: $('hero-progress-bar-wrap'),
    heroProgressFill: $('hero-progress-fill'),
    statMastered: $('stat-mastered'),
    statAccuracy: $('stat-accuracy'),
    statWrong: $('stat-wrong'),
    statWrongTile: $('stat-wrong-tile'),
    topWrongBadge: $('top-wrong-badge'),
    btnOpenWrongTop: $('btn-open-wrong-top'),
    btnResetProgress: $('btn-reset-progress'),
    toggleShuffleQ: $('toggle-shuffle-q'),
    toggleShuffleOpt: $('toggle-shuffle-opt'),
    btnModeExam: $('btn-mode-exam'),
    btnModeWrongView: $('btn-mode-wrong-view'),
    btnModeWrongPractice: $('btn-mode-wrong-practice'),
    modeWrongBadge: $('mode-wrong-badge'),
    modeAllBadge: $('mode-all-badge'),
    modeAllTitle: $('mode-all-title'),
    btnModeAll: $('btn-mode-all'),
    chaptersGrid: $('chapters-grid'),

    // Wrong Bank View
    btnWrongHome: $('btn-wrong-home'),
    wrongBankSubtitle: $('wrong-bank-subtitle'),
    btnWrongPracticeAll: $('btn-wrong-practice-all'),
    btnWrongClear: $('btn-wrong-clear'),
    wrongChapterPills: $('wrong-chapter-pills'),
    wrongBankList: $('wrong-bank-list'),

    // Quiz Workspace
    btnQuizHome: $('btn-quiz-home'),
    quizModeTitle: $('quiz-mode-title'),
    quizProgressText: $('quiz-progress-text'),
    btnQuizSound: $('btn-quiz-sound'),
    soundIconQuiz: $('sound-icon-quiz'),
    btnQuizFx: $('btn-quiz-fx'),
    quizTimerPill: $('quiz-timer-pill'),
    quizTimerIcon: $('quiz-timer-icon'),
    quizTimerDisplay: $('quiz-timer-display'),
    btnTimerToggle: $('btn-timer-toggle'),
    quizLiveScore: $('quiz-live-score'),
    quizCountCorrect: $('quiz-count-correct'),
    quizCountWrong: $('quiz-count-wrong'),
    btnSubmitQuiz: $('btn-submit-quiz'),

    quizMoodBar: document.querySelector('.kitty-mood-bar'),
    quizKittyAvatar: $('quiz-kitty-avatar'),
    quizKittyMessage: $('quiz-kitty-message'),
    quizStreakBadge: $('quiz-streak-badge'),
    quizSessionProgress: $('quiz-session-progress'),
    quizAnsweredRatio: $('quiz-answered-ratio'),

    questionCard: $('question-card'),
    qNumberBadge: $('q-number-badge'),
    qChapterBadge: $('q-chapter-badge'),
    qStatusBadge: $('q-status-badge'),
    qText: $('q-text'),
    qOptions: $('q-options'),
    qFeedbackPanel: $('q-feedback-panel'),
    qExplainText: $('q-explain-text'),
    qTipText: $('q-tip-text'),
    tipBowIcon: $('tip-bow-icon'),
    btnPrevQ: $('btn-prev-q'),
    btnRetryQ: $('btn-retry-q'),
    btnNextQ: $('btn-next-q'),

    // Palette & Mobile Bottom Bar
    paletteDrawer: $('palette-drawer'),
    paletteBackdrop: $('palette-backdrop'),
    btnClosePalette: $('btn-close-palette'),
    btnMobilePrev: $('btn-mobile-prev'),
    btnMobilePalette: $('btn-mobile-palette'),
    btnMobileNext: $('btn-mobile-next'),
    fabProgressPill: $('fab-progress-pill'),
    paletteSummary: $('palette-summary'),
    paletteFilters: $('palette-filters'),
    pfAll: $('pf-all'),
    pfUnanswered: $('pf-unanswered'),
    pfCorrect: $('pf-correct'),
    pfWrong: $('pf-wrong'),
    paletteGrid: $('palette-grid'),
    quizToggleShuffleQ: $('quiz-toggle-shuffle-q'),
    quizToggleShuffleOpt: $('quiz-toggle-shuffle-opt'),
    btnPaletteSubmit: $('btn-palette-submit'),

    // Pause Modal
    pauseOverlay: $('pause-overlay'),
    pauseKitty: $('pause-kitty'),
    btnResumeQuiz: $('btn-resume-quiz'),

    // Result Modal
    resultModal: $('result-modal'),
    resultConfetti: $('result-confetti'),
    btnCloseResult: $('btn-close-result'),
    resultKitty: $('result-kitty'),
    resultModeBadge: $('result-mode-badge'),
    resultTitle: $('result-title'),
    resultMessage: $('result-message'),
    resultScore10: $('result-score-10'),
    resCorrect: $('res-correct'),
    resWrong: $('res-wrong'),
    resUnanswered: $('res-unanswered'),
    resAccuracy: $('res-accuracy'),
    resTime: $('res-time'),
    btnResultRetryWrong: $('btn-result-retry-wrong'),
    btnResultRetryAll: $('btn-result-retry-all'),
    btnResultHome: $('btn-result-home'),
    resultWrongHeading: $('result-wrong-heading'),
    btnToggleAllWrong: $('btn-toggle-all-wrong'),
    resultWrongList: $('result-wrong-list'),

    // Confirm Modal
    confirmModal: $('confirm-modal'),
    confirmKitty: $('confirm-kitty'),
    confirmTitle: $('confirm-title'),
    confirmMessage: $('confirm-message'),
    btnConfirmCancel: $('btn-confirm-cancel'),
    btnConfirmOk: $('btn-confirm-ok'),

    // Toast
    toast: $('toast')
  };

  /* ========================================================================
     Custom Inline SVG Assets (Hello Kitty Mascot, Bows, Hearts, Stars)
     ======================================================================== */
  function renderBowSVG(size, primaryColor, knotColor) {
    const px = size || 26;
    const fillMain = primaryColor || '#E11D48';
    const fillKnot = knotColor || '#FF6B9D';
    return `
      <svg width="${px}" height="${Math.round(px * 0.72)}" viewBox="0 0 64 46" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <path d="M29 22 C20 6, 4 7, 5 22 C6 37, 21 38, 29 25 Z" fill="${fillMain}" stroke="#3B2832" stroke-width="3" stroke-linejoin="round"/>
        <path d="M35 22 C44 6, 60 7, 59 22 C58 37, 43 38, 35 25 Z" fill="${fillMain}" stroke="#3B2832" stroke-width="3" stroke-linejoin="round"/>
        <circle cx="15" cy="18" r="2.6" fill="#FFFFFF" opacity="0.92"/>
        <circle cx="21" cy="27" r="2" fill="#FFFFFF" opacity="0.92"/>
        <circle cx="49" cy="18" r="2.6" fill="#FFFFFF" opacity="0.92"/>
        <circle cx="43" cy="27" r="2" fill="#FFFFFF" opacity="0.92"/>
        <ellipse cx="32" cy="23" rx="7.2" ry="6.5" fill="${fillKnot}" stroke="#3B2832" stroke-width="3"/>
      </svg>
    `;
  }

  function renderHeartSVG(size, fill) {
    const px = size || 20;
    return `
      <svg width="${px}" height="${px}" viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <path d="M14 24.5 C14 24.5 3.5 17.8 3.5 10.6 C3.5 6.8 6.4 4 10 4 C12.1 4 13.4 5.1 14 6.4 C14.6 5.1 15.9 4 18 4 C21.6 4 24.5 6.8 24.5 10.6 C24.5 17.8 14 24.5 14 24.5 Z" fill="${fill || '#FF6B9D'}"/>
      </svg>
    `;
  }

  function renderStarSVG(size, fill) {
    const px = size || 18;
    return `
      <svg width="${px}" height="${px}" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <path d="M12 1.5 L14.8 9.2 L22.5 12 L14.8 14.8 L12 22.5 L9.2 14.8 L1.5 12 L9.2 9.2 Z" fill="${fill || '#FBBF24'}"/>
      </svg>
    `;
  }

  function renderKittySVG(mood) {
    const safeMood = mood || 'idle';
    let eyesMarkup = `
      <ellipse cx="50" cy="67" rx="4.4" ry="5.6" fill="#3B2832"/>
      <circle cx="48.5" cy="65" r="1.4" fill="#FFFFFF"/>
      <ellipse cx="90" cy="67" rx="4.4" ry="5.6" fill="#3B2832"/>
      <circle cx="88.5" cy="65" r="1.4" fill="#FFFFFF"/>
    `;

    let extrasMarkup = '';

    if (safeMood === 'happy' || safeMood === 'celebrate') {
      eyesMarkup = `
        <path d="M43 68 Q50 59 57 68" stroke="#3B2832" stroke-width="3.6" stroke-linecap="round" fill="none"/>
        <path d="M83 68 Q90 59 97 68" stroke="#3B2832" stroke-width="3.6" stroke-linecap="round" fill="none"/>
      `;
      extrasMarkup = `
        <g class="kitty-sparkle">
          <path d="M16 26 L18.5 32 L24.5 34.5 L18.5 37 L16 43 L13.5 37 L7.5 34.5 L13.5 32 Z" fill="#FBBF24"/>
          <path d="M124 78 L125.8 82.2 L130 84 L125.8 85.8 L124 90 L122.2 85.8 L118 84 L122.2 82.2 Z" fill="#FF6B9D"/>
          <circle cx="22" cy="88" r="3" fill="#34D399"/>
        </g>
      `;
      if (safeMood === 'celebrate') {
        extrasMarkup += `
          <path d="M58 25 L64 13 L70 21 L76 13 L82 25 Z" fill="#FBBF24" stroke="#3B2832" stroke-width="2.5" stroke-linejoin="round"/>
        `;
      }
    } else if (safeMood === 'wink') {
      eyesMarkup = `
        <ellipse cx="50" cy="67" rx="4.4" ry="5.6" fill="#3B2832"/>
        <circle cx="48.5" cy="65" r="1.5" fill="#FFFFFF"/>
        <path d="M83 67 Q90 59 97 67" stroke="#3B2832" stroke-width="3.6" stroke-linecap="round" fill="none"/>
      `;
      extrasMarkup = `
        <g class="kitty-sparkle">
          <path d="M122 26 L124.2 31.2 L129.4 33.4 L124.2 35.6 L122 40.8 L119.8 35.6 L114.6 33.4 L119.8 31.2 Z" fill="#FBBF24"/>
          <path d="M14 34 C14 30, 19.5 30, 19.5 34 C19.5 30, 25 30, 25 34 C25 38.2, 19.5 41.5, 19.5 41.5 C19.5 41.5, 14 38.2, 14 34 Z" fill="#FF6B9D"/>
        </g>
      `;
    } else if (safeMood === 'encourage') {
      eyesMarkup = `
        <ellipse cx="50" cy="67.5" rx="4.2" ry="5.2" fill="#3B2832"/>
        <circle cx="48.8" cy="65.5" r="1.6" fill="#FFFFFF"/>
        <ellipse cx="90" cy="67.5" rx="4.2" ry="5.2" fill="#3B2832"/>
        <circle cx="88.8" cy="65.5" r="1.6" fill="#FFFFFF"/>
        <path d="M44 58 L54 60" stroke="#3B2832" stroke-width="2.2" stroke-linecap="round" opacity="0.65"/>
        <path d="M96 58 L86 60" stroke="#3B2832" stroke-width="2.2" stroke-linecap="round" opacity="0.65"/>
      `;
      extrasMarkup = `
        <path class="kitty-sparkle" d="M18 38 C18 33.5, 24 33.5, 24 38 C24 33.5, 30 33.5, 30 38 C30 43, 24 46.5, 24 46.5 C24 46.5, 18 43, 18 38 Z" fill="#FF6B9D"/>
      `;
    } else {
      extrasMarkup = `
        <path class="kitty-sparkle" d="M18 34 C18 30.8, 22.5 30.8, 22.5 34 C22.5 30.8, 27 30.8, 27 34 C27 37.5, 22.5 40.5, 22.5 40.5 C22.5 40.5, 18 37.5, 18 34 Z" fill="#FDA4AF" opacity="0.9"/>
      `;
    }

    return `
      <svg class="kitty-svg kitty-mood-${safeMood}" viewBox="0 0 140 120" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Hello Kitty Mascot">
        <ellipse cx="70" cy="68" rx="56" ry="44" fill="#FFE4EE" opacity="0.55"/>
        ${extrasMarkup}
        <g class="kitty-head-group">
          <!-- Cute Cat Head + Ears Silhouette -->
          <path d="M31 44
                   C25 25, 32 16, 46 27
                   C53 23, 62 21, 70 21
                   C78 21, 87 23, 94 27
                   C108 16, 115 25, 109 44
                   C119 52, 122 63, 120 74
                   C117 95, 96 106, 70 106
                   C44 106, 23 95, 20 74
                   C18 63, 21 52, 31 44 Z"
                fill="#FFFFFF" stroke="#3B2832" stroke-width="3.5" stroke-linejoin="round"/>

          <!-- Inner Left Ear Hint -->
          <path d="M36 39 C34 30, 38 27, 45 33" fill="#FFE4EE" opacity="0.7"/>

          <!-- Rosy Cheeks -->
          <ellipse class="kitty-cheek" cx="39" cy="77" rx="8" ry="5" fill="#FDA4AF" opacity="0.78"/>
          <ellipse class="kitty-cheek" cx="101" cy="77" rx="8" ry="5" fill="#FDA4AF" opacity="0.78"/>

          <!-- Eyes -->
          ${eyesMarkup}

          <!-- Classic Yellow Button Nose -->
          <ellipse cx="70" cy="75" rx="5.5" ry="4" fill="#FBBF24" stroke="#3B2832" stroke-width="2.4"/>

          <!-- Left Whiskers -->
          <path d="M27 63 L9 59" stroke="#3B2832" stroke-width="2.9" stroke-linecap="round"/>
          <path d="M26 73 L7 74" stroke="#3B2832" stroke-width="2.9" stroke-linecap="round"/>
          <path d="M29 83 L12 88" stroke="#3B2832" stroke-width="2.9" stroke-linecap="round"/>

          <!-- Right Whiskers -->
          <path d="M113 63 L131 59" stroke="#3B2832" stroke-width="2.9" stroke-linecap="round"/>
          <path d="M114 73 L133 74" stroke="#3B2832" stroke-width="2.9" stroke-linecap="round"/>
          <path d="M111 83 L128 88" stroke="#3B2832" stroke-width="2.9" stroke-linecap="round"/>

          <!-- Signature Hello Kitty Cherry-Red Bow (Polka Dots) -->
          <g transform="translate(82, 14) rotate(22)">
            <path d="M18 14 C11 2, -2 4, 0 16 C2 28, 12 28, 18 17 Z" fill="#E11D48" stroke="#3B2832" stroke-width="2.8" stroke-linejoin="round"/>
            <path d="M24 14 C31 2, 44 4, 42 16 C40 28, 30 28, 24 17 Z" fill="#E11D48" stroke="#3B2832" stroke-width="2.8" stroke-linejoin="round"/>
            <circle cx="8" cy="13" r="2" fill="#FFFFFF" opacity="0.92"/>
            <circle cx="12" cy="20" r="1.6" fill="#FFFFFF" opacity="0.92"/>
            <circle cx="34" cy="13" r="2" fill="#FFFFFF" opacity="0.92"/>
            <circle cx="30" cy="20" r="1.6" fill="#FFFFFF" opacity="0.92"/>
            <ellipse cx="21" cy="15.5" rx="5.5" ry="5" fill="#FF6B9D" stroke="#3B2832" stroke-width="2.8"/>
          </g>
        </g>
      </svg>
    `;
  }

  /* ========================================================================
     Super-Cute Hello Kitty FX Engine (Atmosphere, Click-Burst, Ribbon Shower)
     ======================================================================== */
  function prefersReducedMotion() {
    try {
      return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch (_) {
      return false;
    }
  }

  function initAtmosphere() {
    if (!DOM.kittyAtmosphere) return;
    const specs = [
      { type: 'bow', left: 5, size: 28, dur: 19, delay: -3, drift: 26, op: 0.22, c1: '#FF6B9D', c2: '#E11D48' },
      { type: 'heart', left: 13, size: 18, dur: 15, delay: -9, drift: -18, op: 0.2, c1: '#FDA4AF' },
      { type: 'star', left: 22, size: 16, dur: 17, delay: -5, drift: 20, op: 0.24, c1: '#FBBF24' },
      { type: 'bow', left: 31, size: 24, dur: 22, delay: -14, drift: -22, op: 0.18, c1: '#E11D48', c2: '#FF8FB8' },
      { type: 'heart', left: 41, size: 20, dur: 16, delay: -2, drift: 24, op: 0.18, c1: '#FF6B9D' },
      { type: 'star', left: 52, size: 15, dur: 18, delay: -11, drift: -16, op: 0.22, c1: '#F9A8D4' },
      { type: 'bow', left: 61, size: 30, dur: 23, delay: -7, drift: 28, op: 0.2, c1: '#FF8FB8', c2: '#E11D48' },
      { type: 'heart', left: 70, size: 17, dur: 15, delay: -12, drift: -20, op: 0.21, c1: '#FB7185' },
      { type: 'star', left: 79, size: 18, dur: 20, delay: -4, drift: 18, op: 0.24, c1: '#FBBF24' },
      { type: 'bow', left: 88, size: 26, dur: 21, delay: -16, drift: -24, op: 0.21, c1: '#E11D48', c2: '#FF6B9D' },
      { type: 'heart', left: 94, size: 19, dur: 17, delay: -8, drift: -16, op: 0.19, c1: '#FDA4AF' },
      { type: 'star', left: 26, size: 14, dur: 14, delay: -10, drift: 16, op: 0.22, c1: '#FDE047' },
      { type: 'heart', left: 66, size: 15, dur: 19, delay: -1, drift: 22, op: 0.17, c1: '#F472B6' },
      { type: 'bow', left: 47, size: 22, dur: 24, delay: -18, drift: -20, op: 0.16, c1: '#FF6B9D', c2: '#F43F5E' }
    ];

    const frag = document.createDocumentFragment();
    for (const s of specs) {
      const el = document.createElement('div');
      el.className = s.type === 'star' ? 'atmo-item atmo-star' : 'atmo-item';
      el.style.left = `${s.left}%`;
      el.style.width = `${s.size}px`;
      el.style.height = `${s.size}px`;
      el.style.setProperty('--dur', `${s.dur}s`);
      el.style.setProperty('--delay', `${s.delay}s`);
      el.style.setProperty('--drift', `${s.drift}px`);
      el.style.setProperty('--op', String(s.op));

      if (s.type === 'bow') {
        el.innerHTML = renderBowSVG(s.size, s.c1, s.c2);
      } else if (s.type === 'heart') {
        el.innerHTML = renderHeartSVG(s.size, s.c1);
      } else {
        el.innerHTML = renderStarSVG(s.size, s.c1);
      }
      frag.appendChild(el);
    }
    DOM.kittyAtmosphere.innerHTML = '';
    DOM.kittyAtmosphere.appendChild(frag);
  }

  function syncEffectsUI() {
    const fxOn = Boolean(store.settings.effectsEnabled);
    document.body.classList.toggle('fx-off', !fxOn);

    [DOM.btnToggleFx, DOM.btnQuizFx].forEach((btn) => {
      if (!btn) return;
      btn.classList.toggle('is-on', fxOn);
      btn.setAttribute('aria-pressed', String(fxOn));
    });

    const soundOn = Boolean(store.settings.soundEnabled);
    const icon = soundOn ? '🔊' : '🔇';
    if (DOM.soundIconDash) DOM.soundIconDash.textContent = icon;
    if (DOM.soundIconQuiz) DOM.soundIconQuiz.textContent = icon;
    [DOM.btnToggleSound, DOM.btnQuizSound].forEach((btn) => {
      if (!btn) return;
      btn.classList.toggle('is-on', soundOn);
      btn.setAttribute('aria-pressed', String(soundOn));
    });
  }

  function spawnClickBurst(originEl) {
    if (!store.settings.effectsEnabled || prefersReducedMotion() || !DOM.kawaiiFxLayer) return;

    let cx = window.innerWidth * 0.5;
    let cy = window.innerHeight * 0.45;
    if (originEl && typeof originEl.getBoundingClientRect === 'function') {
      const rect = originEl.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        cx = rect.left + rect.width * 0.5;
        cy = rect.top + rect.height * 0.5;
      }
    }

    const count = 16;
    const frag = document.createDocumentFragment();
    const created = [];

    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const dist = 58 + Math.random() * 78;
      const tx = Math.cos(angle) * dist;
      const ty = Math.sin(angle) * dist - 22;
      const size = 16 + Math.round(Math.random() * 11);
      const rot = Math.round((Math.random() - 0.5) * 320);
      const dur = 680 + Math.round(Math.random() * 260);

      const node = document.createElement('div');
      node.className = 'burst-particle';
      node.style.width = `${size}px`;
      node.style.height = `${size}px`;
      node.style.setProperty('--sx', `${Math.round(cx - size / 2)}px`);
      node.style.setProperty('--sy', `${Math.round(cy - size / 2)}px`);
      node.style.setProperty('--tx', `${Math.round(tx)}px`);
      node.style.setProperty('--ty', `${Math.round(ty)}px`);
      node.style.setProperty('--rot', `${rot}deg`);
      node.style.setProperty('--bdur', `${dur}ms`);

      const kind = i % 4;
      if (kind === 0) {
        node.innerHTML = renderBowSVG(size, '#E11D48', '#FF6B9D');
      } else if (kind === 1) {
        node.innerHTML = renderHeartSVG(size, '#FF6B9D');
      } else if (kind === 2) {
        node.innerHTML = renderStarSVG(size, '#FBBF24');
      } else {
        node.innerHTML = renderBowSVG(size, '#FF6B9D', '#FFE4EE');
      }

      frag.appendChild(node);
      created.push(node);
    }

    DOM.kawaiiFxLayer.appendChild(frag);
    setTimeout(() => {
      created.forEach((n) => n.remove());
    }, 1050);
  }

  function spawnRibbonShower(count) {
    if (!store.settings.effectsEnabled || prefersReducedMotion() || !DOM.kawaiiFxLayer) return;
    const total = count || 20;
    const frag = document.createDocumentFragment();
    const created = [];

    for (let i = 0; i < total; i++) {
      const size = 18 + Math.round(Math.random() * 12);
      const left = (i / total) * 94 + Math.random() * 4;
      const delay = (Math.random() * 0.65).toFixed(2);
      const dur = (1.9 + Math.random() * 1.1).toFixed(2);
      const drift = Math.round((Math.random() - 0.5) * 90);
      const rot = Math.round((Math.random() > 0.5 ? 1 : -1) * (180 + Math.random() * 220));

      const drop = document.createElement('div');
      drop.className = 'ribbon-drop';
      drop.style.left = `${left.toFixed(1)}%`;
      drop.style.width = `${size}px`;
      drop.style.height = `${size}px`;
      drop.style.setProperty('--rdelay', `${delay}s`);
      drop.style.setProperty('--rdur', `${dur}s`);
      drop.style.setProperty('--rdrift', `${drift}px`);
      drop.style.setProperty('--rrot', `${rot}deg`);

      const kind = i % 3;
      if (kind === 0) {
        drop.innerHTML = renderBowSVG(size, '#E11D48', '#FF6B9D');
      } else if (kind === 1) {
        drop.innerHTML = renderHeartSVG(size, '#FF6B9D');
      } else {
        drop.innerHTML = renderStarSVG(size, '#FBBF24');
      }
      frag.appendChild(drop);
      created.push(drop);
    }

    DOM.kawaiiFxLayer.appendChild(frag);
    setTimeout(() => {
      created.forEach((n) => n.remove());
    }, 3900);
  }

  /* ========================================================================
     Optional Pure-JS Web Audio API Kawaii Chimes (Zero External Audio Files)
     ======================================================================== */
  function getAudioContext() {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      return audioCtx;
    } catch (_) {
      return null;
    }
  }

  function playTone(ctx, freq, startOffset, duration, type, peakGain) {
    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peakGain || 0.09, now + 0.016);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playKawaiiSound(kind, streak) {
    if (!store.settings.soundEnabled) return;
    const ctx = getAudioContext();
    if (!ctx) return;

    try {
      if (kind === 'correct') {
        const boost = Math.min(streak || 0, 8) * 14;
        playTone(ctx, 523.25 + boost, 0, 0.16, 'triangle', 0.085);
        playTone(ctx, 659.25 + boost, 0.07, 0.18, 'triangle', 0.09);
        playTone(ctx, 783.99 + boost, 0.14, 0.28, 'sine', 0.085);
      } else if (kind === 'streak') {
        playTone(ctx, 523.25, 0, 0.15, 'triangle', 0.09);
        playTone(ctx, 659.25, 0.07, 0.15, 'triangle', 0.09);
        playTone(ctx, 783.99, 0.14, 0.18, 'triangle', 0.095);
        playTone(ctx, 1046.5, 0.22, 0.36, 'sine', 0.1);
      } else if (kind === 'wrong') {
        playTone(ctx, 329.63, 0, 0.14, 'sine', 0.065);
        playTone(ctx, 261.63, 0.1, 0.22, 'sine', 0.06);
      } else if (kind === 'celebrate') {
        const notes = [523.25, 659.25, 783.99, 987.77, 1046.5];
        notes.forEach((n, idx) => {
          playTone(ctx, n, idx * 0.085, idx === notes.length - 1 ? 0.45 : 0.18, 'triangle', 0.09);
        });
      }
    } catch (_) {
      // Ignore Web Audio errors gracefully
    }
  }

  /* ========================================================================
     Storage & Utilities
     ======================================================================== */
  function defaultStore() {
    return {
      mastered: {},
      wrongBank: {},
      chapterBest: {},
      bestStreak: 0,
      stats: {
        totalCorrect: 0,
        totalWrong: 0
      },
      settings: {
        shuffleQuestions: false,
        shuffleOptions: false,
        effectsEnabled: true,
        soundEnabled: true
      }
    };
  }

  function loadStore() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultStore();
      const parsed = JSON.parse(raw);
      const s = parsed.settings && typeof parsed.settings === 'object' ? parsed.settings : {};
      return {
        mastered: parsed.mastered && typeof parsed.mastered === 'object' ? parsed.mastered : {},
        wrongBank: parsed.wrongBank && typeof parsed.wrongBank === 'object' ? parsed.wrongBank : {},
        chapterBest: parsed.chapterBest && typeof parsed.chapterBest === 'object' ? parsed.chapterBest : {},
        bestStreak: Number(parsed.bestStreak) || 0,
        stats: {
          totalCorrect: Number(parsed.stats && parsed.stats.totalCorrect) || 0,
          totalWrong: Number(parsed.stats && parsed.stats.totalWrong) || 0
        },
        settings: {
          shuffleQuestions: Boolean(s.shuffleQuestions),
          shuffleOptions: Boolean(s.shuffleOptions),
          effectsEnabled: s.effectsEnabled !== undefined ? Boolean(s.effectsEnabled) : true,
          soundEnabled: s.soundEnabled !== undefined ? Boolean(s.soundEnabled) : true
        }
      };
    } catch (_) {
      return defaultStore();
    }
  }

  function saveStore() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch (_) {
      // Ignore private browsing quota errors gracefully
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function shuffleArray(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function formatTime(totalSeconds) {
    const safe = Math.max(0, Math.floor(totalSeconds));
    const mins = Math.floor(safe / 60);
    const secs = safe % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  function pickRandom(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function getChapterInfo(chapterNum) {
    const num = Number(chapterNum);
    return CHAPTERS.find((c) => c.id === num) || {
      id: num,
      code: `Phần ${num}`,
      range: '',
      title: `Phần ${num}`,
      icon: '🎀'
    };
  }

  function showToast(message) {
    DOM.toast.textContent = message;
    DOM.toast.classList.remove('hidden');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      DOM.toast.classList.add('hidden');
    }, 2600);
  }

  function syncBodyScrollLock() {
    const anyOverlayOpen =
      DOM.paletteDrawer.classList.contains('is-open') ||
      !DOM.resultModal.classList.contains('hidden') ||
      !DOM.pauseOverlay.classList.contains('hidden') ||
      !DOM.confirmModal.classList.contains('hidden');
    document.body.style.overflow = anyOverlayOpen ? 'hidden' : '';
  }

  function showConfirm(title, message, onConfirm) {
    DOM.confirmKitty.innerHTML = renderKittySVG('encourage');
    DOM.confirmTitle.textContent = title;
    DOM.confirmMessage.textContent = message;
    confirmCallback = onConfirm;
    DOM.confirmModal.classList.remove('hidden');
    syncBodyScrollLock();
  }

  function closeConfirm() {
    DOM.confirmModal.classList.add('hidden');
    confirmCallback = null;
    syncBodyScrollLock();
  }

  function switchView(name) {
    currentView = name;
    DOM.viewLoader.classList.toggle('hidden', name !== 'loader');
    DOM.viewDashboard.classList.toggle('hidden', name !== 'dashboard');
    DOM.viewWrongBank.classList.toggle('hidden', name !== 'wrong-bank');
    DOM.viewQuiz.classList.toggle('hidden', name !== 'quiz');
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  /* ========================================================================
     Data Loading & Normalization (window.TTHCM_QUESTIONS + fetch fallback)
     ======================================================================== */
  function deriveChapterFromId(idNum, fallbackChapter) {
    if (Number.isFinite(idNum)) {
      if (idNum <= 129) return 1;
      if (idNum <= 163) return 2;
      if (idNum <= 190) return 3;
      return 4;
    }
    return Number(fallbackChapter) || 1;
  }

  function normalizeQuestions(rawList) {
    if (!Array.isArray(rawList)) return [];
    const seen = new Set();
    const out = [];
    for (let i = 0; i < rawList.length; i++) {
      const q = rawList[i];
      if (!q || typeof q !== 'object') continue;
      const numId = Number(q.id);
      let id = q.id !== undefined && q.id !== null ? String(q.id).trim() : String(99 + i);
      if (seen.has(id)) id = `${id}_${i + 1}`;
      seen.add(id);

      const opts = q.options && typeof q.options === 'object' ? q.options : {};
      let correct = String(q.correct || 'a').trim().toLowerCase();
      if (!['a', 'b', 'c', 'd'].includes(correct)) correct = 'a';

      const chapter = Number(q.chapter) >= 1 && Number(q.chapter) <= 4
        ? Number(q.chapter)
        : deriveChapterFromId(numId, q.chapter);

      out.push({
        id,
        numId: Number.isFinite(numId) ? numId : 99 + i,
        chapter,
        question: String(q.question || '').trim(),
        options: {
          a: String(opts.a !== undefined ? opts.a : '').trim(),
          b: String(opts.b !== undefined ? opts.b : '').trim(),
          c: String(opts.c !== undefined ? opts.c : '').trim(),
          d: String(opts.d !== undefined ? opts.d : '').trim()
        },
        correct,
        explain: String(q.explain || 'Xem lại giáo trình Tư tưởng Hồ Chí Minh Cộng sản Việt Nam phần giai đoạn tương ứng.').trim(),
        tip: String(q.tip || 'Ghi nhớ mốc năm và từ khóa cốt lõi của đáp án đúng để chọn nhanh khi thi.').trim()
      });
    }
    out.sort((a, b) => a.numId - b.numId);
    return out;
  }

  function hydrateQuestions(rawData) {
    const normalized = normalizeQuestions(rawData);
    if (!normalized.length) {
      throw new Error('Không tìm thấy câu hỏi hợp lệ trong dữ liệu.');
    }
    ALL_QUESTIONS = normalized;
    QUESTION_MAP = new Map();
    for (const q of ALL_QUESTIONS) {
      QUESTION_MAP.set(q.id, q);
    }

    // Prune stale IDs if any
    let pruned = false;
    for (const id of Object.keys(store.mastered)) {
      if (!QUESTION_MAP.has(id)) {
        delete store.mastered[id];
        pruned = true;
      }
    }
    for (const id of Object.keys(store.wrongBank)) {
      if (!QUESTION_MAP.has(id)) {
        delete store.wrongBank[id];
        pruned = true;
      }
    }
    if (pruned) saveStore();

    renderDashboard();
    switchView('dashboard');
  }

  async function loadQuestionData() {
    DOM.loaderKitty.innerHTML = renderKittySVG('idle');
    DOM.loaderTitle.textContent = 'Đang chuẩn bị 91 câu Tư Tưởng Hồ Chí Minh...';
    DOM.loaderSubtitle.textContent = 'Hello Kitty đang xếp ngay ngắn Câu 99 – Câu 215 cho bạn nè 🎀';
    DOM.loaderActions.classList.add('hidden');
    switchView('loader');

    try {
      if (Array.isArray(window.TTHCM_QUESTIONS) && window.TTHCM_QUESTIONS.length > 0) {
        hydrateQuestions(window.TTHCM_QUESTIONS);
        return;
      }

      const resp = await fetch('questions.json', { cache: 'no-cache' });
      if (!resp.ok) {
        throw new Error(`HTTP ${resp.status}`);
      }
      const data = await resp.json();
      hydrateQuestions(data);
    } catch (_) {
      DOM.loaderKitty.innerHTML = renderKittySVG('encourage');
      DOM.loaderTitle.textContent = 'Chưa tải được file questions.json';
      DOM.loaderSubtitle.textContent =
        'Nếu bạn mở trực tiếp qua file:// trên trình duyệt, hãy dùng bản gộp 1 file HTML hoặc chọn file questions.json bên dưới nhé!';
      DOM.loaderActions.classList.remove('hidden');
    }
  }

  /* ========================================================================
     Dashboard Rendering (4 Study Parts + 3 Special Modes)
     ======================================================================== */
  function getWrongQuestionIds() {
    return Object.keys(store.wrongBank).filter((id) => QUESTION_MAP.has(id));
  }

  function renderDashboard() {
    const total = ALL_QUESTIONS.length;
    const minId = total > 0 ? ALL_QUESTIONS[0].id : '99';
    const maxId = total > 0 ? ALL_QUESTIONS[total - 1].id : '215';
    const masteredCount = Object.keys(store.mastered).filter((id) => QUESTION_MAP.has(id)).length;
    const wrongIds = getWrongQuestionIds();
    const wrongCount = wrongIds.length;

    const totalAttempts = store.stats.totalCorrect + store.stats.totalWrong;
    const accuracy = totalAttempts > 0 ? Math.round((store.stats.totalCorrect / totalAttempts) * 100) : 0;
    const masteryPct = total > 0 ? Math.round((masteredCount / total) * 100) : 0;

    let dashMood = 'idle';
    let dashSpeech = `Chào bạn yêu! Cùng Hello Kitty chinh phục Câu ${minId} – ${maxId} Tư Tưởng Hồ Chí Minh nha! 🎀`;
    if (masteryPct >= 80 && total > 0) {
      dashMood = 'celebrate';
      dashSpeech = `Siêu đỉnh! Bạn đã thuộc ${masteryPct}% bộ đề rồi đó! ✨🏆`;
    } else if (masteryPct >= 30) {
      dashMood = 'wink';
      dashSpeech = `Tiến độ rất tốt (${masteredCount}/${total} câu)! Cố lên nhé! 💖`;
    } else if (wrongCount > 0) {
      dashMood = 'encourage';
      dashSpeech = `Bạn đang có ${wrongCount} câu sai cần ôn lại nè! Xử lý gọn nhé! 💪🎀`;
    }

    DOM.heroKitty.innerHTML = renderKittySVG(dashMood);
    DOM.heroSpeech.textContent = dashSpeech;
    DOM.heroMasteryPct.textContent = `${masteryPct}%`;
    DOM.heroProgressFill.style.width = `${masteryPct}%`;
    DOM.heroProgressBarWrap.setAttribute('aria-valuenow', String(masteryPct));

    DOM.statMastered.textContent = `${masteredCount} / ${total}`;
    DOM.statAccuracy.textContent = `${accuracy}%`;
    DOM.statWrong.textContent = `${wrongCount} câu`;
    DOM.topWrongBadge.textContent = String(wrongCount);

    // Sync toggles
    DOM.toggleShuffleQ.checked = store.settings.shuffleQuestions;
    DOM.toggleShuffleOpt.checked = store.settings.shuffleOptions;
    DOM.quizToggleShuffleQ.checked = store.settings.shuffleQuestions;
    DOM.quizToggleShuffleOpt.checked = store.settings.shuffleOptions;
    syncEffectsUI();

    // Special mode labels
    DOM.modeWrongBadge.textContent = `${wrongCount} câu đang sai`;
    DOM.btnModeWrongPractice.disabled = wrongCount === 0;
    DOM.modeAllBadge.textContent = `Trọn bộ ${total} câu`;
    DOM.modeAllTitle.textContent = `Luyện trọn bộ ${total} câu (${minId}–${maxId})`;

    // Render 4 Study Part Cards
    const frag = document.createDocumentFragment();
    for (const ch of CHAPTERS) {
      const chQuestions = ALL_QUESTIONS.filter((q) => q.chapter === ch.id);
      const chTotal = chQuestions.length;
      const chMastered = chQuestions.filter((q) => store.mastered[q.id]).length;
      const chWrong = chQuestions.filter((q) => store.wrongBank[q.id]).length;
      const chPct = chTotal > 0 ? Math.round((chMastered / chTotal) * 100) : 0;
      const best = store.chapterBest[String(ch.id)];
      const hasBest = typeof best === 'number' && !Number.isNaN(best);

      const card = document.createElement('article');
      card.className = 'chapter-card card';
      card.innerHTML = `
        <div class="chapter-top-row">
          <span class="chapter-num-pill">${ch.icon} ${escapeHtml(ch.code)}</span>
          <div class="chapter-badges-right">
            <span class="chap-range-tag">${escapeHtml(ch.range)}</span>
            <span class="chap-count-tag">${chTotal} câu</span>
            ${chWrong > 0 ? `<span class="chap-wrong-badge">${chWrong} câu sai</span>` : ''}
          </div>
        </div>
        <h3 class="chapter-name">${escapeHtml(ch.title)}</h3>
        <div class="progress-track progress-track-sm">
          <div class="progress-fill ${chPct === 100 ? 'progress-fill-mint' : ''}" style="width: ${chPct}%"></div>
        </div>
        <div class="chapter-meta-row">
          <span>Đã thuộc: <strong>${chMastered}/${chTotal}</strong> (${chPct}%)</span>
          <span class="chapter-best-score ${hasBest ? '' : 'is-none'}">
            ${hasBest ? `Cao nhất: ${best.toFixed(2)}/10` : 'Chưa có điểm'}
          </span>
        </div>
        <button type="button" class="btn btn-primary btn-full btn-start-chapter" data-chapter="${ch.id}" ${chTotal === 0 ? 'disabled' : ''}>
          Làm phần này →
        </button>
      `;
      frag.appendChild(card);
    }

    DOM.chaptersGrid.innerHTML = '';
    DOM.chaptersGrid.appendChild(frag);
  }

  /* ========================================================================
     Wrong Bank View (Kho câu trả lời sai)
     ======================================================================== */
  function openWrongBankView() {
    wrongFilterChapter = 'all';
    renderWrongBankView();
    switchView('wrong-bank');
  }

  function renderWrongBankView() {
    const wrongIds = getWrongQuestionIds();
    const wrongQuestions = wrongIds
      .map((id) => QUESTION_MAP.get(id))
      .filter(Boolean)
      .sort((a, b) => a.numId - b.numId);

    DOM.wrongBankSubtitle.textContent = `${wrongQuestions.length} câu cần ôn lại`;
    DOM.btnWrongPracticeAll.disabled = wrongQuestions.length === 0;
    DOM.btnWrongClear.disabled = wrongQuestions.length === 0;

    let pillsHtml = `<button type="button" class="filter-pill ${wrongFilterChapter === 'all' ? 'active' : ''}" data-ch="all">Tất cả <span>${wrongQuestions.length}</span></button>`;
    for (const ch of CHAPTERS) {
      const count = wrongQuestions.filter((q) => q.chapter === ch.id).length;
      if (count > 0) {
        pillsHtml += `<button type="button" class="filter-pill ${wrongFilterChapter === String(ch.id) ? 'active' : ''}" data-ch="${ch.id}">${escapeHtml(ch.code)} <span>${count}</span></button>`;
      }
    }
    DOM.wrongChapterPills.innerHTML = pillsHtml;

    const filtered =
      wrongFilterChapter === 'all'
        ? wrongQuestions
        : wrongQuestions.filter((q) => String(q.chapter) === wrongFilterChapter);

    if (filtered.length === 0) {
      DOM.wrongBankList.innerHTML = `
        <div class="wrong-empty-card card">
          <div style="width:116px;height:100px">${renderKittySVG('happy')}</div>
          <h3 class="modal-title">${wrongQuestions.length === 0 ? 'Kho câu sai đang trống tinh! ✨' : 'Không có câu sai ở phần này!'}</h3>
          <p class="modal-subtitle" style="margin-bottom:6px">
            ${wrongQuestions.length === 0 ? 'Quá đỉnh luôn! Khi làm sai bất kỳ câu nào, hệ thống sẽ tự động lưu vào đây kèm giải thích & mẹo nhớ.' : 'Chọn "Tất cả" để xem các phần khác nhé!'}
          </p>
          <button type="button" class="btn btn-primary" id="btn-wrong-empty-home">← Về trang chủ</button>
        </div>
      `;
      const backBtn = $('btn-wrong-empty-home');
      if (backBtn) backBtn.addEventListener('click', goHome);
      return;
    }

    const frag = document.createDocumentFragment();
    filtered.forEach((q) => {
      const ch = getChapterInfo(q.chapter);
      const record = store.wrongBank[q.id] || {};
      const correctText = q.options[q.correct] || '';
      const card = document.createElement('article');
      card.className = 'wrong-item-card card';
      card.innerHTML = `
        <div class="wrong-item-head">
          <div class="q-badges">
            <span class="q-num-badge">Câu ${escapeHtml(q.id)}</span>
            <span class="q-chap-badge">${ch.icon} ${escapeHtml(ch.code)}</span>
          </div>
          <button type="button" class="btn btn-secondary btn-xs btn-remove-wrong" data-qid="${escapeHtml(q.id)}">
            ✓ Đã nhớ, gỡ khỏi kho
          </button>
        </div>
        <div class="wrong-item-q">${escapeHtml(q.question)}</div>
        <div class="answer-compare-grid">
          ${record.wrongText ? `
            <div class="ans-pill-box ans-pill-wrong">
              <strong>✕ Lần trước bạn chọn:</strong> ${escapeHtml(record.wrongText)}
            </div>
          ` : ''}
          <div class="ans-pill-box ans-pill-correct">
            <strong>✓ Đáp án đúng (${q.correct.toUpperCase()}):</strong> ${escapeHtml(correctText)}
          </div>
        </div>
        <div class="feedback-card feedback-explain">
          <div class="feedback-card-head">
            <span class="feedback-icon">💡</span>
            <h3>Giải thích chi tiết</h3>
          </div>
          <p class="feedback-body">${escapeHtml(q.explain)}</p>
        </div>
        <div class="feedback-card feedback-tip">
          <div class="feedback-card-head">
            <span class="feedback-icon">${renderBowSVG(20)}</span>
            <h3>Mẹo nhớ nhanh đi thi</h3>
          </div>
          <p class="feedback-body">${escapeHtml(q.tip)}</p>
        </div>
      `;
      frag.appendChild(card);
    });

    DOM.wrongBankList.innerHTML = '';
    DOM.wrongBankList.appendChild(frag);
  }

  /* ========================================================================
     Quiz Session Builder & Starters
     ======================================================================== */
  function buildSessionItem(q, shouldShuffleOptions) {
    const origKeys = ['a', 'b', 'c', 'd'];
    const order = shouldShuffleOptions ? shuffleArray(origKeys) : origKeys.slice();
    const displayLetters = ['a', 'b', 'c', 'd'];

    const displayOptions = order.map((origKey, idx) => ({
      key: displayLetters[idx],
      origKey,
      text: q.options[origKey] || ''
    }));

    const correctOpt = displayOptions.find((opt) => opt.origKey === q.correct) || displayOptions[0];
    return {
      q,
      displayOptions,
      correctDisplayKey: correctOpt.key
    };
  }

  function sampleMockExamQuestions(targetCount) {
    const count = Math.min(targetCount, ALL_QUESTIONS.length);
    const chosen = [];
    const byChapter = new Map();

    for (const ch of CHAPTERS) {
      const list = shuffleArray(ALL_QUESTIONS.filter((q) => q.chapter === ch.id));
      if (list.length > 0) byChapter.set(ch.id, list);
    }

    const chapterIds = Array.from(byChapter.keys());
    const perChapterBase = Math.max(1, Math.floor(count / Math.max(1, chapterIds.length)));
    const poolRemainder = [];

    for (const cid of chapterIds) {
      const list = byChapter.get(cid);
      const take = Math.min(perChapterBase, list.length);
      chosen.push(...list.slice(0, take));
      poolRemainder.push(...list.slice(take));
    }

    const remainingNeeded = count - chosen.length;
    if (remainingNeeded > 0) {
      chosen.push(...shuffleArray(poolRemainder).slice(0, remainingNeeded));
    }

    return shuffleArray(chosen.slice(0, count));
  }

  function startSession(config) {
    stopTimer();
    closeMobilePalette();
    DOM.resultModal.classList.add('hidden');
    DOM.pauseOverlay.classList.add('hidden');
    syncBodyScrollLock();

    if (!config.questions || config.questions.length === 0) {
      showToast('Không có câu hỏi nào để luyện tập!');
      return;
    }

    const shouldShuffleQ = config.mode === 'exam' ? true : store.settings.shuffleQuestions;
    const shouldShuffleOpt = store.settings.shuffleOptions;

    const orderedQuestions = shouldShuffleQ ? shuffleArray(config.questions) : config.questions.slice();
    const items = orderedQuestions.map((q) => buildSessionItem(q, shouldShuffleOpt));

    session = {
      mode: config.mode,
      chapterId: config.chapterId || null,
      title: config.title,
      sourceQuestions: config.questions.slice(),
      items,
      answers: new Array(items.length).fill(null),
      currentIndex: 0,
      streak: 0,
      maxSessionStreak: 0,
      paletteFilter: 'all',
      timerMode: config.timerMode || 'up',
      durationSeconds: config.durationSeconds || 0,
      elapsedSeconds: 0,
      isPaused: false,
      isSubmitted: false
    };

    DOM.quizModeTitle.textContent = session.title;
    DOM.quizTimerIcon.textContent = session.timerMode === 'down' ? '⏳' : '⏱';
    DOM.btnTimerToggle.textContent = '⏸';
    DOM.quizTimerPill.classList.remove('is-urgent');
    DOM.quizToggleShuffleQ.checked = store.settings.shuffleQuestions;
    DOM.quizToggleShuffleOpt.checked = store.settings.shuffleOptions;
    syncEffectsUI();

    updateTimerDisplay();
    updateStreakBadge();
    setKittyMood('idle', pickRandom(IDLE_MESSAGES));
    renderCurrentQuestion();
    renderPalette();
    updateTopStats();
    switchView('quiz');
    startTimer();
  }

  function startChapterQuiz(chapterId) {
    const ch = getChapterInfo(chapterId);
    const qs = ALL_QUESTIONS.filter((q) => q.chapter === ch.id);
    startSession({
      mode: 'chapter',
      chapterId: ch.id,
      title: `${ch.code}: ${ch.title}`,
      questions: qs,
      timerMode: 'up'
    });
  }

  function startMockExam() {
    const qs = sampleMockExamQuestions(MOCK_EXAM_COUNT);
    startSession({
      mode: 'exam',
      title: `Thi thử ngẫu nhiên (${qs.length} câu)`,
      questions: qs,
      timerMode: 'down',
      durationSeconds: MOCK_EXAM_SECONDS
    });
  }

  function startWrongBankPractice() {
    const ids = getWrongQuestionIds();
    const qs = ids
      .map((id) => QUESTION_MAP.get(id))
      .filter(Boolean)
      .sort((a, b) => a.numId - b.numId);
    if (qs.length === 0) {
      showToast('Kho câu sai đang trống — bạn chưa sai câu nào! 🎀');
      return;
    }
    startSession({
      mode: 'wrong',
      title: `Luyện kho câu sai (${qs.length} câu)`,
      questions: qs,
      timerMode: 'up'
    });
  }

  function startAllQuestionsPractice() {
    const total = ALL_QUESTIONS.length;
    const minId = total > 0 ? ALL_QUESTIONS[0].id : '99';
    const maxId = total > 0 ? ALL_QUESTIONS[total - 1].id : '215';
    startSession({
      mode: 'all',
      title: `Trọn bộ ${total} câu (${minId}–${maxId})`,
      questions: ALL_QUESTIONS,
      timerMode: 'up'
    });
  }

  /* ========================================================================
     Timer Engine
     ======================================================================== */
  function startTimer() {
    stopTimer();
    timerInterval = setInterval(() => {
      if (!session || session.isPaused || session.isSubmitted) return;
      session.elapsedSeconds += 1;
      updateTimerDisplay();

      if (session.timerMode === 'down') {
        const remaining = session.durationSeconds - session.elapsedSeconds;
        if (remaining <= 0) {
          stopTimer();
          showToast('⏰ Hết giờ làm bài thi thử!');
          openResultModal(true);
        }
      }
    }, 1000);
  }

  function stopTimer() {
    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
    }
  }

  function updateTimerDisplay() {
    if (!session) return;
    if (session.timerMode === 'down') {
      const remaining = Math.max(0, session.durationSeconds - session.elapsedSeconds);
      DOM.quizTimerDisplay.textContent = formatTime(remaining);
      DOM.quizTimerPill.classList.toggle('is-urgent', remaining <= 300);
    } else {
      DOM.quizTimerDisplay.textContent = formatTime(session.elapsedSeconds);
      DOM.quizTimerPill.classList.remove('is-urgent');
    }
  }

  function togglePause() {
    if (!session || session.isSubmitted) return;
    session.isPaused = !session.isPaused;
    DOM.btnTimerToggle.textContent = session.isPaused ? '▶' : '⏸';
    if (session.isPaused) {
      DOM.pauseKitty.innerHTML = renderKittySVG('idle');
      DOM.pauseOverlay.classList.remove('hidden');
    } else {
      DOM.pauseOverlay.classList.add('hidden');
    }
    syncBodyScrollLock();
  }

  /* ========================================================================
     Quiz Rendering, Combo Streak & Instant Right/Wrong Feedback
     ======================================================================== */
  function computeSessionStats() {
    if (!session) return { total: 0, answered: 0, correct: 0, wrong: 0, score10: 0 };
    const total = session.items.length;
    let answered = 0;
    let correct = 0;
    let wrong = 0;

    for (const ans of session.answers) {
      if (!ans) continue;
      answered += 1;
      if (ans.isCorrect) correct += 1;
      else wrong += 1;
    }
    const score10 = total > 0 ? (correct / total) * 10 : 0;
    return { total, answered, correct, wrong, score10 };
  }

  function setKittyMood(mood, message) {
    DOM.quizKittyAvatar.innerHTML = renderKittySVG(mood);
    DOM.quizKittyMessage.textContent = message;
    DOM.quizMoodBar.classList.remove('mood-happy', 'mood-encourage');
    if (mood === 'happy' || mood === 'wink' || mood === 'celebrate') {
      DOM.quizMoodBar.classList.add('mood-happy');
    } else if (mood === 'encourage') {
      DOM.quizMoodBar.classList.add('mood-encourage');
    }
  }

  function updateStreakBadge() {
    if (!session || session.streak < 2) {
      DOM.quizStreakBadge.classList.add('hidden');
      DOM.quizStreakBadge.classList.remove('streak-hot', 'streak-fire');
      return;
    }

    const s = session.streak;
    DOM.quizStreakBadge.classList.remove('hidden', 'streak-hot', 'streak-fire');
    if (s >= 10) {
      DOM.quizStreakBadge.classList.add('streak-fire');
      DOM.quizStreakBadge.textContent = `🔥🎀 Chuỗi ${s} câu đúng!`;
    } else if (s >= 5) {
      DOM.quizStreakBadge.classList.add('streak-hot');
      DOM.quizStreakBadge.textContent = `✨🎀 Chuỗi ${s} câu đúng!`;
    } else {
      DOM.quizStreakBadge.textContent = `🎀 Chuỗi ${s} câu đúng!`;
    }
  }

  function updateTopStats() {
    if (!session) return;
    const stats = computeSessionStats();
    const curItem = session.items[session.currentIndex];
    const bookId = curItem ? curItem.q.id : String(session.currentIndex + 1);

    DOM.quizProgressText.textContent = `Câu ${bookId} • ${session.currentIndex + 1} / ${stats.total}`;
    DOM.fabProgressPill.textContent = `${session.currentIndex + 1}/${stats.total}`;
    DOM.quizLiveScore.textContent = stats.score10.toFixed(2);
    DOM.quizCountCorrect.textContent = String(stats.correct);
    DOM.quizCountWrong.textContent = String(stats.wrong);

    const pct = stats.total > 0 ? Math.round((stats.answered / stats.total) * 100) : 0;
    DOM.quizSessionProgress.style.width = `${pct}%`;
    DOM.quizAnsweredRatio.textContent = `Đã làm ${stats.answered}/${stats.total}`;
    DOM.paletteSummary.textContent = `Đã làm ${stats.answered} / ${stats.total} câu`;

    DOM.pfAll.textContent = String(stats.total);
    DOM.pfUnanswered.textContent = String(stats.total - stats.answered);
    DOM.pfCorrect.textContent = String(stats.correct);
    DOM.pfWrong.textContent = String(stats.wrong);
  }

  function renderCurrentQuestion() {
    if (!session) return;
    const idx = session.currentIndex;
    const item = session.items[idx];
    const ans = session.answers[idx];
    const ch = getChapterInfo(item.q.chapter);

    // Show exact textbook question number (Câu 99..215)
    DOM.qNumberBadge.textContent = `Câu ${item.q.id}`;
    DOM.qChapterBadge.textContent = `${ch.icon} ${ch.code}`;
    DOM.qText.textContent = item.q.question;

    DOM.qStatusBadge.classList.remove('status-pending', 'status-correct', 'status-wrong');
    if (!ans) {
      DOM.qStatusBadge.classList.add('status-pending');
      DOM.qStatusBadge.textContent = 'Chưa làm';
    } else if (ans.isCorrect) {
      DOM.qStatusBadge.classList.add('status-correct');
      DOM.qStatusBadge.textContent = 'Chính xác ✓';
    } else {
      DOM.qStatusBadge.classList.add('status-wrong');
      DOM.qStatusBadge.textContent = 'Chưa đúng ✕';
    }

    const frag = document.createDocumentFragment();
    for (const opt of item.displayOptions) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'option-btn';
      btn.dataset.key = opt.key;
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', ans && ans.chosenKey === opt.key ? 'true' : 'false');

      let statusIcon = '';
      if (ans) {
        btn.disabled = true;
        if (opt.key === item.correctDisplayKey) {
          btn.classList.add('is-correct');
          statusIcon = '✓';
        } else if (opt.key === ans.chosenKey && !ans.isCorrect) {
          btn.classList.add('is-wrong');
          statusIcon = '✕';
        } else {
          btn.classList.add('is-dimmed');
        }
      }

      btn.innerHTML = `
        <span class="opt-letter">${opt.key.toUpperCase()}</span>
        <span class="opt-text">${escapeHtml(opt.text)}</span>
        <span class="opt-status-icon" aria-hidden="true">${statusIcon}</span>
      `;
      frag.appendChild(btn);
    }

    DOM.qOptions.innerHTML = '';
    DOM.qOptions.appendChild(frag);

    if (ans) {
      DOM.qExplainText.textContent = item.q.explain;
      DOM.qTipText.textContent = item.q.tip;
      DOM.qFeedbackPanel.classList.remove('hidden');
      DOM.btnRetryQ.classList.remove('hidden');
    } else {
      DOM.qFeedbackPanel.classList.add('hidden');
      DOM.btnRetryQ.classList.add('hidden');
    }

    // Navigation Buttons (Desktop + Mobile Sticky Bottom Bar)
    const isFirst = idx === 0;
    const isLast = idx === session.items.length - 1;
    DOM.btnPrevQ.disabled = isFirst;
    DOM.btnMobilePrev.disabled = isFirst;
    DOM.btnNextQ.textContent = isLast ? 'Xem tổng kết 🎀' : 'Câu tiếp →';
    DOM.btnMobileNext.textContent = isLast ? 'Tổng kết 🎀' : 'Tiếp →';

    updateTopStats();
    updatePaletteActiveCell();
  }

  function handleOptionSelect(chosenKey, clickedBtn) {
    if (!session || session.isPaused) return;
    const idx = session.currentIndex;
    if (session.answers[idx]) return;

    const item = session.items[idx];
    const chosenOpt = item.displayOptions.find((o) => o.key === chosenKey);
    const correctOpt = item.displayOptions.find((o) => o.key === item.correctDisplayKey);
    if (!chosenOpt || !correctOpt) return;

    const originBtn = clickedBtn || DOM.qOptions.querySelector(`.option-btn[data-key="${chosenKey}"]`);
    const isCorrect = chosenKey === item.correctDisplayKey;

    session.answers[idx] = {
      chosenKey,
      chosenText: chosenOpt.text,
      correctKey: correctOpt.key,
      correctText: correctOpt.text,
      isCorrect
    };

    const qid = item.q.id;
    const wasInWrongBank = Boolean(store.wrongBank[qid]);

    if (isCorrect) {
      store.mastered[qid] = true;
      if (wasInWrongBank) {
        delete store.wrongBank[qid];
      }
      store.stats.totalCorrect += 1;

      // Update combo streak
      session.streak += 1;
      if (session.streak > session.maxSessionStreak) {
        session.maxSessionStreak = session.streak;
      }
      if (session.streak > store.bestStreak) {
        store.bestStreak = session.streak;
      }

      // Trigger cute Hello Kitty effects!
      spawnClickBurst(originBtn);
      const isMilestone = STREAK_MILESTONES.has(session.streak);
      if (isMilestone) {
        spawnRibbonShower(20);
        playKawaiiSound('streak', session.streak);
        setKittyMood('celebrate', `🔥 Chuỗi ${session.streak} câu đúng liên tiếp! Hello Kitty tung mưa nơ tặng bạn! 🎀✨`);
        showToast(`🎀 Chuỗi ${session.streak} câu đúng liên tiếp! Tuyệt đỉnh!`);
      } else {
        playKawaiiSound('correct', session.streak);
        const happyMood = session.streak % 2 === 0 ? 'wink' : 'happy';
        setKittyMood(happyMood, pickRandom(HAPPY_MESSAGES));
        if (wasInWrongBank && session.mode === 'wrong') {
          showToast('🎀 Chuẩn rồi! Đã gỡ câu này khỏi Kho câu sai!');
        } else {
          showToast(pickRandom(CHEER_TOASTS));
        }
      }
    } else {
      delete store.mastered[qid];
      store.wrongBank[qid] = {
        wrongText: chosenOpt.text,
        updatedAt: Date.now()
      };
      store.stats.totalWrong += 1;
      session.streak = 0;

      playKawaiiSound('wrong', 0);
      setKittyMood('encourage', pickRandom(ENCOURAGE_MESSAGES));
    }

    if (session.mode === 'chapter' && session.chapterId) {
      const stats = computeSessionStats();
      const chKey = String(session.chapterId);
      const prevBest = typeof store.chapterBest[chKey] === 'number' ? store.chapterBest[chKey] : -1;
      if (stats.score10 > prevBest) {
        store.chapterBest[chKey] = Number(stats.score10.toFixed(2));
      }
    }

    saveStore();
    updateStreakBadge();
    renderCurrentQuestion();
    renderPalette();
  }

  function retryCurrentQuestion() {
    if (!session) return;
    const idx = session.currentIndex;
    if (!session.answers[idx]) return;
    session.answers[idx] = null;
    setKittyMood('idle', 'Thử chọn lại câu này nhé! Bạn nhớ kiến thức vừa đọc chưa nè? 🎀');
    renderCurrentQuestion();
    renderPalette();
  }

  function goToQuestion(index) {
    if (!session) return;
    if (index < 0 || index >= session.items.length) return;
    session.currentIndex = index;

    const ans = session.answers[index];
    if (!ans) {
      setKittyMood('idle', pickRandom(IDLE_MESSAGES));
    } else if (ans.isCorrect) {
      setKittyMood('happy', 'Câu này bạn đã làm chính xác rồi nè! ✨');
    } else {
      setKittyMood('encourage', 'Bạn có thể đọc lại Mẹo nhớ hoặc bấm "Làm lại câu này" nhé! 🍓');
    }

    renderCurrentQuestion();
    closeMobilePalette();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ========================================================================
     Azota Question Palette Grid (Shows exact textbook question IDs 99..215)
     ======================================================================== */
  function renderPalette() {
    if (!session) return;
    const filter = session.paletteFilter;
    const frag = document.createDocumentFragment();
    let visibleCount = 0;

    session.items.forEach((item, idx) => {
      const ans = session.answers[idx];
      if (filter === 'unanswered' && ans) return;
      if (filter === 'correct' && (!ans || !ans.isCorrect)) return;
      if (filter === 'wrong' && (!ans || ans.isCorrect)) return;

      visibleCount += 1;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'palette-cell';
      btn.dataset.index = String(idx);
      btn.textContent = String(item.q.id);
      btn.setAttribute('aria-label', `Chuyển đến Câu ${item.q.id}`);

      if (ans) {
        btn.classList.add(ans.isCorrect ? 'is-correct' : 'is-wrong');
      }
      if (idx === session.currentIndex) {
        btn.classList.add('is-current');
      }
      frag.appendChild(btn);
    });

    DOM.paletteGrid.innerHTML = '';
    if (visibleCount === 0) {
      const empty = document.createElement('div');
      empty.className = 'palette-empty';
      empty.textContent = 'Không có câu hỏi nào trong mục lọc này 🎀';
      DOM.paletteGrid.appendChild(empty);
    } else {
      DOM.paletteGrid.appendChild(frag);
    }

    const filterBtns = DOM.paletteFilters.querySelectorAll('.filter-pill');
    filterBtns.forEach((b) => {
      b.classList.toggle('active', b.dataset.filter === filter);
    });
  }

  function updatePaletteActiveCell() {
    if (!session) return;
    const cells = DOM.paletteGrid.querySelectorAll('.palette-cell');
    cells.forEach((cell) => {
      cell.classList.toggle('is-current', Number(cell.dataset.index) === session.currentIndex);
    });
  }

  function openMobilePalette() {
    DOM.paletteDrawer.classList.add('is-open');
    DOM.paletteBackdrop.classList.remove('hidden');
    syncBodyScrollLock();
  }

  function closeMobilePalette() {
    DOM.paletteDrawer.classList.remove('is-open');
    DOM.paletteBackdrop.classList.add('hidden');
    syncBodyScrollLock();
  }

  function triggerSwipeAnim(direction) {
    const cls = direction === 'next' ? 'swipe-next' : 'swipe-prev';
    DOM.questionCard.classList.remove('swipe-next', 'swipe-prev');
    void DOM.questionCard.offsetWidth;
    DOM.questionCard.classList.add(cls);
  }

  /* ========================================================================
     Result Summary Modal & Hello Kitty Ribbon Shower
     ======================================================================== */
  function renderResultRibbonStrip(isCelebration) {
    if (!store.settings.effectsEnabled || prefersReducedMotion()) {
      DOM.resultConfetti.innerHTML = '';
      return;
    }
    const count = isCelebration ? 16 : 8;
    let html = '';
    for (let i = 0; i < count; i++) {
      const left = ((i / count) * 92 + (i % 3) * 2).toFixed(1);
      const delay = ((i % 6) * 0.34).toFixed(2);
      const dur = (2.4 + (i % 4) * 0.35).toFixed(2);
      const size = isCelebration ? 18 + (i % 3) * 4 : 15;
      let svg = '';
      if (i % 3 === 0) svg = renderBowSVG(size, '#E11D48', '#FF6B9D');
      else if (i % 3 === 1) svg = renderHeartSVG(size, '#FF6B9D');
      else svg = renderStarSVG(size, '#FBBF24');

      html += `<span class="confetti-item" style="left:${left}%;width:${size}px;height:${size}px;--cdelay:${delay}s;--cdur:${dur}s">${svg}</span>`;
    }
    DOM.resultConfetti.innerHTML = html;
  }

  function openResultModal(isTimeUp) {
    if (!session) return;
    session.isSubmitted = true;
    session.isPaused = false;
    stopTimer();
    DOM.pauseOverlay.classList.add('hidden');
    closeMobilePalette();

    const stats = computeSessionStats();
    const unanswered = stats.total - stats.answered;
    const accuracy = stats.answered > 0 ? Math.round((stats.correct / stats.answered) * 100) : 0;

    if (session.mode === 'chapter' && session.chapterId) {
      const chKey = String(session.chapterId);
      const prevBest = typeof store.chapterBest[chKey] === 'number' ? store.chapterBest[chKey] : -1;
      if (stats.score10 > prevBest) {
        store.chapterBest[chKey] = Number(stats.score10.toFixed(2));
        saveStore();
      }
    }

    let mood = 'celebrate';
    let title = 'Xuất sắc siêu cấp! 🏆';
    let msg = 'Điểm số quá ấn tượng! Hello Kitty tung mưa nơ chúc bạn thi đạt A+ nhé! 🎀✨';

    if (stats.score10 < 5) {
      mood = 'encourage';
      title = isTimeUp ? 'Hết giờ làm bài!' : 'Cố gắng thêm chút nữa nhé! 💪';
      msg = 'Đừng nản nha! Xem kỹ danh sách câu sai bên dưới rồi bấm "Làm lại chỉ các câu sai" nhé!';
    } else if (stats.score10 < 7) {
      mood = 'happy';
      title = isTimeUp ? 'Hoàn thành bài thi!' : 'Khá tốt rồi bạn ơi! 🌸';
      msg = 'Ôn lại vài câu còn nhầm bên dưới là chắc chắn bứt phá trên 8+ đó!';
    } else if (stats.score10 < 9) {
      mood = 'wink';
      title = 'Giỏi lắm luôn nè! 💖';
      msg = 'Nền tảng Tư tưởng Hồ Chí Minh của bạn rất vững rồi, chỉ còn vài chi tiết nhỏ nữa thôi!';
    }

    const isCelebration = stats.score10 >= 7;
    renderResultRibbonStrip(isCelebration);
    if (isCelebration) {
      spawnRibbonShower(26);
      playKawaiiSound('celebrate', 0);
    }

    DOM.resultKitty.innerHTML = renderKittySVG(mood);
    DOM.resultModeBadge.textContent = session.title;
    DOM.resultTitle.textContent = title;
    DOM.resultMessage.textContent = msg;
    DOM.resultScore10.textContent = stats.score10.toFixed(2);

    DOM.resCorrect.textContent = String(stats.correct);
    DOM.resWrong.textContent = String(stats.wrong);
    DOM.resUnanswered.textContent = String(unanswered);
    DOM.resAccuracy.textContent = `${accuracy}%`;
    DOM.resTime.textContent = formatTime(session.elapsedSeconds);

    const wrongEntries = [];
    session.items.forEach((item, idx) => {
      const ans = session.answers[idx];
      if (ans && !ans.isCorrect) {
        wrongEntries.push({ idx, item, ans });
      }
    });

    DOM.btnResultRetryWrong.classList.toggle('hidden', wrongEntries.length === 0);
    DOM.resultWrongHeading.textContent = `📋 Xem lại các câu trả lời sai (${wrongEntries.length} câu)`;
    DOM.btnToggleAllWrong.classList.toggle('hidden', wrongEntries.length === 0);
    DOM.btnToggleAllWrong.textContent = 'Mở rộng tất cả';
    DOM.btnToggleAllWrong.dataset.expanded = 'false';

    if (wrongEntries.length === 0) {
      DOM.resultWrongList.innerHTML = `
        <div class="perfect-banner">
          🎀 Tuyệt vời! Bạn không trả lời sai câu nào trong lượt này! ${unanswered > 0 ? `(Còn ${unanswered} câu chưa làm)` : 'Chinh phục hoàn hảo! ✨'}
        </div>
      `;
    } else {
      const frag = document.createDocumentFragment();
      wrongEntries.forEach(({ item, ans }, listIdx) => {
        const ch = getChapterInfo(item.q.chapter);
        const details = document.createElement('details');
        details.className = 'review-details';
        if (listIdx === 0) details.open = true;
        details.innerHTML = `
          <summary class="review-summary">
            <span><strong>Câu ${escapeHtml(item.q.id)} (${escapeHtml(ch.code)}):</strong> ${escapeHtml(item.q.question)}</span>
          </summary>
          <div class="review-body">
            <div class="answer-compare-grid">
              <div class="ans-pill-box ans-pill-wrong">
                <strong>✕ Bạn chọn (${ans.chosenKey.toUpperCase()}):</strong> ${escapeHtml(ans.chosenText)}
              </div>
              <div class="ans-pill-box ans-pill-correct">
                <strong>✓ Đáp án đúng (${ans.correctKey.toUpperCase()}):</strong> ${escapeHtml(ans.correctText)}
              </div>
            </div>
            <div class="feedback-card feedback-explain">
              <div class="feedback-card-head">
                <span class="feedback-icon">💡</span>
                <h3>Giải thích chi tiết</h3>
              </div>
              <p class="feedback-body">${escapeHtml(item.q.explain)}</p>
            </div>
            <div class="feedback-card feedback-tip">
              <div class="feedback-card-head">
                <span class="feedback-icon">${renderBowSVG(18)}</span>
                <h3>Mẹo nhớ nhanh đi thi</h3>
              </div>
              <p class="feedback-body">${escapeHtml(item.q.tip)}</p>
            </div>
          </div>
        `;
        frag.appendChild(details);
      });
      DOM.resultWrongList.innerHTML = '';
      DOM.resultWrongList.appendChild(frag);
    }

    DOM.resultModal.classList.remove('hidden');
    syncBodyScrollLock();
  }

  function closeResultModal() {
    DOM.resultModal.classList.add('hidden');
    syncBodyScrollLock();
    if (session) {
      const timeExpired = session.timerMode === 'down' && session.elapsedSeconds >= session.durationSeconds;
      if (!timeExpired) {
        session.isSubmitted = false;
        if (!session.isPaused) startTimer();
      }
    }
  }

  function goHome() {
    stopTimer();
    closeMobilePalette();
    DOM.resultModal.classList.add('hidden');
    DOM.pauseOverlay.classList.add('hidden');
    syncBodyScrollLock();
    session = null;
    renderDashboard();
    switchView('dashboard');
  }

  /* ========================================================================
     Event Wiring
     ======================================================================== */
  function bindEvents() {
    DOM.brandBowIcon.innerHTML = renderBowSVG(28);
    DOM.tipBowIcon.innerHTML = renderBowSVG(20);
    initAtmosphere();
    syncEffectsUI();

    // Kawaii FX & Sound toggles (Dashboard + Quiz synced)
    function toggleEffects() {
      store.settings.effectsEnabled = !store.settings.effectsEnabled;
      saveStore();
      syncEffectsUI();
      showToast(store.settings.effectsEnabled ? '🎀 Đã bật hiệu ứng Hello Kitty dễ thương!' : 'Đã tắt hiệu ứng nền & hạt bay');
    }

    function toggleSound() {
      store.settings.soundEnabled = !store.settings.soundEnabled;
      saveStore();
      syncEffectsUI();
      if (store.settings.soundEnabled) {
        playKawaiiSound('correct', 0);
        showToast('🔊 Đã bật âm thanh kawaii!');
      } else {
        showToast('🔇 Đã tắt âm thanh');
      }
    }

    DOM.btnToggleFx.addEventListener('click', toggleEffects);
    DOM.btnQuizFx.addEventListener('click', toggleEffects);
    DOM.btnToggleSound.addEventListener('click', toggleSound);
    DOM.btnQuizSound.addEventListener('click', toggleSound);

    // Loader retry & manual JSON file picker fallback
    DOM.btnRetryLoad.addEventListener('click', loadQuestionData);
    DOM.manualJsonInput.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result));
          hydrateQuestions(parsed);
          showToast('🎀 Đã tải bộ câu hỏi thành công!');
        } catch (_) {
          showToast('File JSON không đúng định dạng!');
        }
      };
      reader.readAsText(file, 'utf-8');
    });

    // Dashboard & Quiz synced shuffle controls
    function onShuffleQuestionsChange(checked) {
      store.settings.shuffleQuestions = checked;
      DOM.toggleShuffleQ.checked = checked;
      DOM.quizToggleShuffleQ.checked = checked;
      saveStore();
      showToast(checked ? '🔀 Đã bật xáo trộn câu hỏi' : 'Đã tắt xáo trộn câu hỏi');
    }

    function onShuffleOptionsChange(checked) {
      store.settings.shuffleOptions = checked;
      DOM.toggleShuffleOpt.checked = checked;
      DOM.quizToggleShuffleOpt.checked = checked;
      saveStore();
      if (session) {
        session.items.forEach((item, idx) => {
          if (!session.answers[idx]) {
            session.items[idx] = buildSessionItem(item.q, checked);
          }
        });
        if (!session.answers[session.currentIndex]) {
          renderCurrentQuestion();
        }
      }
      showToast(checked ? '🎲 Đã bật xáo trộn đáp án A/B/C/D' : 'Đã tắt xáo trộn đáp án');
    }

    DOM.toggleShuffleQ.addEventListener('change', (e) => onShuffleQuestionsChange(e.target.checked));
    DOM.quizToggleShuffleQ.addEventListener('change', (e) => onShuffleQuestionsChange(e.target.checked));
    DOM.toggleShuffleOpt.addEventListener('change', (e) => onShuffleOptionsChange(e.target.checked));
    DOM.quizToggleShuffleOpt.addEventListener('change', (e) => onShuffleOptionsChange(e.target.checked));

    DOM.btnModeExam.addEventListener('click', startMockExam);
    DOM.btnModeWrongView.addEventListener('click', openWrongBankView);
    DOM.btnOpenWrongTop.addEventListener('click', openWrongBankView);
    DOM.statWrongTile.addEventListener('click', openWrongBankView);
    DOM.btnModeWrongPractice.addEventListener('click', startWrongBankPractice);
    DOM.btnModeAll.addEventListener('click', startAllQuestionsPractice);

    DOM.btnResetProgress.addEventListener('click', () => {
      showConfirm(
        'Đặt lại toàn bộ tiến độ?',
        'Tất cả điểm cao nhất, câu đã thuộc và kho câu sai Tư Tưởng Hồ Chí Minh sẽ được xóa về 0. Bạn có chắc muốn bắt đầu lại từ đầu không?',
        () => {
          const keepSettings = { ...store.settings };
          store = defaultStore();
          store.settings = keepSettings;
          saveStore();
          renderDashboard();
          showToast('🎀 Đã đặt lại toàn bộ tiến độ học tập!');
        }
      );
    });

    // 4 Parts grid delegation
    DOM.chaptersGrid.addEventListener('click', (e) => {
      const btn = e.target.closest('.btn-start-chapter');
      if (!btn || btn.disabled) return;
      const chapterId = Number(btn.dataset.chapter);
      if (chapterId) startChapterQuiz(chapterId);
    });

    // Wrong Bank view actions
    DOM.btnWrongHome.addEventListener('click', goHome);
    DOM.btnWrongPracticeAll.addEventListener('click', startWrongBankPractice);
    DOM.btnWrongClear.addEventListener('click', () => {
      showConfirm(
        'Xóa toàn bộ Kho câu sai?',
        'Danh sách các câu đã làm sai sẽ được làm sạch. Bạn vẫn giữ nguyên số câu đã thuộc và điểm cao nhất.',
        () => {
          store.wrongBank = {};
          saveStore();
          renderWrongBankView();
          showToast('✨ Đã dọn sạch kho câu sai!');
        }
      );
    });

    DOM.wrongChapterPills.addEventListener('click', (e) => {
      const pill = e.target.closest('.filter-pill');
      if (!pill) return;
      wrongFilterChapter = pill.dataset.ch || 'all';
      renderWrongBankView();
    });

    DOM.wrongBankList.addEventListener('click', (e) => {
      const btn = e.target.closest('.btn-remove-wrong');
      if (!btn) return;
      const qid = btn.dataset.qid;
      if (qid && store.wrongBank[qid]) {
        delete store.wrongBank[qid];
        store.mastered[qid] = true;
        saveStore();
        renderWrongBankView();
        showToast('🎀 Đã đánh dấu thuộc & gỡ khỏi kho sai!');
      }
    });

    // Quiz Workspace controls
    DOM.btnQuizHome.addEventListener('click', goHome);
    DOM.btnTimerToggle.addEventListener('click', togglePause);
    DOM.btnResumeQuiz.addEventListener('click', togglePause);
    DOM.btnSubmitQuiz.addEventListener('click', () => openResultModal(false));
    DOM.btnPaletteSubmit.addEventListener('click', () => openResultModal(false));

    DOM.qOptions.addEventListener('click', (e) => {
      const btn = e.target.closest('.option-btn');
      if (!btn || btn.disabled) return;
      handleOptionSelect(btn.dataset.key, btn);
    });

    function navigatePrev(withAnim) {
      if (session && session.currentIndex > 0) {
        goToQuestion(session.currentIndex - 1);
        if (withAnim) triggerSwipeAnim('prev');
      }
    }

    function navigateNext(withAnim, allowSubmit) {
      if (!session) return;
      if (session.currentIndex < session.items.length - 1) {
        goToQuestion(session.currentIndex + 1);
        if (withAnim) triggerSwipeAnim('next');
      } else if (allowSubmit) {
        openResultModal(false);
      }
    }

    DOM.btnPrevQ.addEventListener('click', () => navigatePrev(false));
    DOM.btnNextQ.addEventListener('click', () => navigateNext(false, true));
    DOM.btnMobilePrev.addEventListener('click', () => navigatePrev(true));
    DOM.btnMobileNext.addEventListener('click', () => navigateNext(true, true));

    DOM.btnRetryQ.addEventListener('click', retryCurrentQuestion);

    // Subtle Horizontal Touch Swipe on Quiz Card (Mobile-friendly, never hijacks vertical scroll)
    let touchStartX = 0;
    let touchStartY = 0;
    let touchStartTime = 0;

    DOM.questionCard.addEventListener(
      'touchstart',
      (e) => {
        if (!e.touches || e.touches.length !== 1) return;
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
        touchStartTime = Date.now();
      },
      { passive: true }
    );

    DOM.questionCard.addEventListener(
      'touchend',
      (e) => {
        if (currentView !== 'quiz' || !session || session.isPaused) return;
        if (
          DOM.paletteDrawer.classList.contains('is-open') ||
          !DOM.resultModal.classList.contains('hidden') ||
          !DOM.confirmModal.classList.contains('hidden')
        ) {
          return;
        }
        if (!e.changedTouches || e.changedTouches.length !== 1) return;
        const dx = e.changedTouches[0].clientX - touchStartX;
        const dy = e.changedTouches[0].clientY - touchStartY;
        const dt = Date.now() - touchStartTime;

        if (Math.abs(dx) >= 60 && Math.abs(dx) > Math.abs(dy) * 1.6 && dt < 700) {
          if (dx < 0) {
            navigateNext(true, false);
          } else {
            navigatePrev(true);
          }
        }
      },
      { passive: true }
    );

    // Palette interactions
    DOM.paletteFilters.addEventListener('click', (e) => {
      const pill = e.target.closest('.filter-pill');
      if (!pill || !session) return;
      session.paletteFilter = pill.dataset.filter || 'all';
      renderPalette();
    });

    DOM.paletteGrid.addEventListener('click', (e) => {
      const cell = e.target.closest('.palette-cell');
      if (!cell) return;
      goToQuestion(Number(cell.dataset.index));
    });

    DOM.btnMobilePalette.addEventListener('click', openMobilePalette);
    DOM.btnClosePalette.addEventListener('click', closeMobilePalette);
    DOM.paletteBackdrop.addEventListener('click', closeMobilePalette);

    // Result Modal buttons
    DOM.btnCloseResult.addEventListener('click', closeResultModal);
    DOM.btnResultHome.addEventListener('click', goHome);

    DOM.btnResultRetryAll.addEventListener('click', () => {
      if (!session) return;
      if (session.mode === 'exam') {
        startMockExam();
      } else {
        startSession({
          mode: session.mode,
          chapterId: session.chapterId,
          title: session.title,
          questions: session.sourceQuestions,
          timerMode: session.timerMode,
          durationSeconds: session.durationSeconds
        });
      }
    });

    DOM.btnResultRetryWrong.addEventListener('click', () => {
      if (!session) return;
      const wrongQs = [];
      session.items.forEach((item, idx) => {
        const ans = session.answers[idx];
        if (ans && !ans.isCorrect) wrongQs.push(item.q);
      });
      if (wrongQs.length === 0) return;
      startSession({
        mode: 'retry-wrong',
        title: `Làm lại ${wrongQs.length} câu sai`,
        questions: wrongQs,
        timerMode: 'up'
      });
    });

    DOM.btnToggleAllWrong.addEventListener('click', () => {
      const expanded = DOM.btnToggleAllWrong.dataset.expanded === 'true';
      const next = !expanded;
      DOM.btnToggleAllWrong.dataset.expanded = String(next);
      DOM.btnToggleAllWrong.textContent = next ? 'Thu gọn tất cả' : 'Mở rộng tất cả';
      DOM.resultWrongList.querySelectorAll('.review-details').forEach((d) => {
        d.open = next;
      });
    });

    // Confirm modal buttons
    DOM.btnConfirmCancel.addEventListener('click', closeConfirm);
    DOM.btnConfirmOk.addEventListener('click', () => {
      const cb = confirmCallback;
      closeConfirm();
      if (typeof cb === 'function') cb();
    });
    DOM.confirmModal.addEventListener('click', (e) => {
      if (e.target === DOM.confirmModal) closeConfirm();
    });

    // Keyboard shortcuts (A/B/C/D, 1/2/3/4, ArrowLeft, ArrowRight, Escape)
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (!DOM.confirmModal.classList.contains('hidden')) {
          closeConfirm();
          return;
        }
        if (!DOM.resultModal.classList.contains('hidden')) {
          closeResultModal();
          return;
        }
        if (DOM.paletteDrawer.classList.contains('is-open')) {
          closeMobilePalette();
          return;
        }
        return;
      }

      if (currentView !== 'quiz' || !session || session.isPaused) return;
      if (!DOM.resultModal.classList.contains('hidden') || !DOM.confirmModal.classList.contains('hidden')) return;

      const tag = document.activeElement && document.activeElement.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      const key = e.key.toLowerCase();
      if (key === 'arrowleft') {
        e.preventDefault();
        if (session.currentIndex > 0) goToQuestion(session.currentIndex - 1);
        return;
      }
      if (key === 'arrowright') {
        e.preventDefault();
        if (session.currentIndex < session.items.length - 1) {
          goToQuestion(session.currentIndex + 1);
        }
        return;
      }

      const keyMap = { a: 'a', b: 'b', c: 'c', d: 'd', '1': 'a', '2': 'b', '3': 'c', '4': 'd' };
      if (keyMap[key]) {
        e.preventDefault();
        handleOptionSelect(keyMap[key]);
      }
    });
  }

  /* ========================================================================
     Bootstrap
     ======================================================================== */
  document.addEventListener('DOMContentLoaded', () => {
    bindEvents();
    loadQuestionData();
  });
})();
