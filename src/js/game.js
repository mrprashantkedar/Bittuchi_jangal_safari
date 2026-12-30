/**
 * बिट्टूची जंगल सफारी (Bittu chi Jangal Safari) — Main 60fps Game Engine
 * Manages Home Screen, Stage 1 (River & Boat), Stage 2 (Balloon Challenge),
 * Game Over (Shutter Close), Level Complete (Victory), Audio, Speech & Storage.
 */
(function () {
  const {
    BALLOON_PALETTES,
    jungleBackdropSVG,
    canopyFrameSVG,
    parrotSVG,
    elephantSVG,
    deerSVG,
    lionSVG,
    monkeySVG,
    boatSVG,
    balloonHTML,
    treehouseSVG,
    peacockSVG,
    micSVG,
    starSVG,
    sectionIconSVG,
    escapeHtml
  } = window.JVSArt;

  const Storage = window.JVSStorage;
  const Audio = window.JVSAudio;
  const Speech = window.JVSSpeech;
  const DB = window.BittuDB;
  const Bittu = window.BittuCharacter;
  const bittuRefs = {};

  const MARATHI_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
  const CHEER_WORDS = ['शाब्बास!', 'वाह! मस्त!', 'खूप छान!', 'सुपर!', 'झकास!'];
  const MAX_MISSES = 5;

  function toMr(num) {
    return String(num).replace(/\d/g, (d) => MARATHI_DIGITS[Number(d)]);
  }

  function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  /* ----------------------------------------------------------------
     GAME STATE
  ---------------------------------------------------------------- */
  let curriculum = null;
  let speechEngine = new Speech.SpeechEngine();

  const state = {
    screen: 'micGate', // 'micGate' | 'login' | 'home' | 'river' | 'balloon' | 'gameover' | 'victory'
    micGranted: false,
    micCheckInFlight: false,
    appBooted: false,
    selectedSectionId: 'mulakshare',
    selectedLevel: Storage.getState().lastLevel || 1,
    mode: Storage.getState().mode || 'mixed',
    tapMode: Storage.getState().tapMode || false,
    muted: Storage.getState().muted || false,
    paused: false,
    transitioning: false,
    awaitingRegistration: false,
    sessionLogged: false,
    cachedLogs: [],

    // Active run variables
    section: null,
    levelCfg: null,
    stage: 'river', // 'river' | 'balloon'
    score: 0,
    hitsTotal: 0,
    boatsSunkInCycle: 0,
    balloonsPoppedInRound: 0,
    misses: 0,
    elapsedSec: 0,

    itemDeck: [],
    nextEntityId: 1,
    boats: [],
    balloons: [],
    lastSpawnTs: 0,
    lastFrameTs: 0,
    rafId: null,
    paletteCounter: 0
  };

  /* ----------------------------------------------------------------
     DOM REFERENCES
  ---------------------------------------------------------------- */
  const els = {
    screens: {
      micGate: document.getElementById('screen-mic-gate'),
      login: document.getElementById('screen-login'),
      home: document.getElementById('screen-home'),
      river: document.getElementById('screen-river'),
      balloon: document.getElementById('screen-balloon'),
      gameover: document.getElementById('screen-gameover'),
      victory: document.getElementById('screen-victory')
    },
    // Mandatory Mic Gate
    micGateLoading: document.getElementById('mic-gate-loading'),
    micGateCard: document.getElementById('mic-gate-card'),
    micGateTitle: document.getElementById('mic-gate-title'),
    micGateMessage: document.getElementById('mic-gate-message'),
    micGateSteps: document.getElementById('mic-gate-steps'),
    btnMicRetry: document.getElementById('btn-mic-retry'),
    // Login
    loginForm: document.getElementById('login-form'),
    inputAadhaar: document.getElementById('input-aadhaar'),
    newUserFields: document.getElementById('new-user-fields'),
    inputUserName: document.getElementById('input-user-name'),
    inputUserDob: document.getElementById('input-user-dob'),
    btnChangeAadhaar: document.getElementById('btn-change-aadhaar'),
    loginError: document.getElementById('login-error'),
    btnLoginSubmit: document.getElementById('btn-login-submit'),
    // Profile bar & Progress modal
    profileName: document.getElementById('profile-name'),
    profileAadhaar: document.getElementById('profile-aadhaar'),
    btnOpenProgress: document.getElementById('btn-open-progress'),
    btnLogout: document.getElementById('btn-logout'),
    progressModal: document.getElementById('progress-modal'),
    progressUserMeta: document.getElementById('progress-user-meta'),
    progressSummaryGrid: document.getElementById('progress-summary-grid'),
    progressTableBody: document.getElementById('progress-table-body'),
    progressEmpty: document.getElementById('progress-empty'),
    btnCloseProgress: document.getElementById('btn-close-progress'),
    btnProgressDone: document.getElementById('btn-progress-done'),
    btnExportCsv: document.getElementById('btn-export-csv'),
    sectionList: document.getElementById('section-list'),
    speedPills: document.getElementById('speed-pills'),
    modePills: document.getElementById('mode-pills'),
    btnPlay: document.getElementById('btn-play'),
    btnParentUnlock: document.getElementById('btn-parent-unlock'),
    btnHomeTapMode: document.getElementById('btn-home-tapmode'),
    btnHomeMute: document.getElementById('btn-home-mute'),
    btnHomeMusic: document.getElementById('btn-home-music'),
    jungleMusic: document.getElementById('jungle-music'),

    // River
    riverStars: document.getElementById('river-stars'),
    riverSectionLabel: document.getElementById('river-section-label'),
    riverScore: document.getElementById('river-score'),
    riverTimer: document.getElementById('river-timer'),
    riverMisses: document.getElementById('river-misses'),
    riverMissBox: document.getElementById('river-miss-box'),
    riverParrot: document.getElementById('river-parrot'),
    riverMicBadge: document.getElementById('river-mic-badge'),
    riverMicBubble: document.getElementById('river-mic-bubble'),
    riverTranscript: document.getElementById('river-transcript'),
    riverElephant: document.getElementById('river-elephant'),
    riverTreehouse: document.getElementById('river-treehouse'),
    riverMonkey: document.getElementById('river-monkey'),
    boatsLayer: document.getElementById('boats-layer'),
    riverTapBanner: document.getElementById('river-tap-banner'),

    // Balloon
    balloonStars: document.getElementById('balloon-stars'),
    balloonSectionLabel: document.getElementById('balloon-section-label'),
    balloonScore: document.getElementById('balloon-score'),
    balloonTimer: document.getElementById('balloon-timer'),
    balloonMisses: document.getElementById('balloon-misses'),
    balloonMissBox: document.getElementById('balloon-miss-box'),
    balloonParrot: document.getElementById('balloon-parrot'),
    balloonMicBadge: document.getElementById('balloon-mic-badge'),
    balloonMicBubble: document.getElementById('balloon-mic-bubble'),
    balloonTranscript: document.getElementById('balloon-transcript'),
    balloonMonkey: document.getElementById('balloon-monkey'),
    balloonsLayer: document.getElementById('balloons-layer'),
    balloonTapBanner: document.getElementById('balloon-tap-banner'),

    // Game Over
    gameoverScene: document.getElementById('gameover-scene'),
    shutterDoor: document.getElementById('shutter-door'),
    gameoverStats: document.getElementById('gameover-stats'),
    btnRetry: document.getElementById('btn-retry'),
    btnGameoverHome: document.getElementById('btn-gameover-home'),

    // Victory
    victoryStars: document.getElementById('victory-stars'),
    victoryStats: document.getElementById('victory-stats'),
    btnNextLevel: document.getElementById('btn-next-level'),
    btnVictoryReplay: document.getElementById('btn-victory-replay'),
    btnVictoryHome: document.getElementById('btn-victory-home'),

    // Overlays & FX
    pauseOverlay: document.getElementById('pause-overlay'),
    btnResume: document.getElementById('btn-resume'),
    btnPauseRestart: document.getElementById('btn-pause-restart'),
    btnPauseHome: document.getElementById('btn-pause-home'),
    cheerToast: document.getElementById('cheer-toast'),
    roundBanner: document.getElementById('round-banner'),
    fxLayer: document.getElementById('fx-layer')
  };

  let backgroundMusicEnabled = true;
  try {
    backgroundMusicEnabled = localStorage.getItem('jvs-background-music') !== 'off';
  } catch {}

  function syncBackgroundMusicButton() {
    if (!els.btnHomeMusic || !els.jungleMusic) return;
    const playing = !els.jungleMusic.paused;
    const label = playing ? 'जंगल संगीत बंद करा' : 'जंगल संगीत सुरू करा';
    els.btnHomeMusic.textContent = playing ? '🔇' : '🎵';
    els.btnHomeMusic.title = label;
    els.btnHomeMusic.setAttribute('aria-label', label);
    els.btnHomeMusic.setAttribute('aria-pressed', String(playing));
  }

  function startBackgroundMusic() {
    if (!backgroundMusicEnabled || !els.jungleMusic) return;
    els.jungleMusic.volume = 0.2;
    const result = els.jungleMusic.play();
    if (result && typeof result.catch === 'function') {
      result.catch(() => syncBackgroundMusicButton());
    }
    syncBackgroundMusicButton();
  }

  function pauseBackgroundMusicForVoice() {
    if (els.jungleMusic && !els.jungleMusic.paused) {
      els.jungleMusic.pause();
      syncBackgroundMusicButton();
    }
  }

  function toggleBackgroundMusic() {
    if (els.jungleMusic.paused) {
      backgroundMusicEnabled = true;
      try { localStorage.setItem('jvs-background-music', 'on'); } catch {}
      Audio.unlock();
      startBackgroundMusic();
    } else {
      backgroundMusicEnabled = false;
      try { localStorage.setItem('jvs-background-music', 'off'); } catch {}
      els.jungleMusic.pause();
      syncBackgroundMusicButton();
    }
  }

  /* ----------------------------------------------------------------
     INITIALIZATION
  ---------------------------------------------------------------- */
  async function loadCurriculum() {
    if (window.JVS_CURRICULUM_FALLBACK) {
      return window.JVS_CURRICULUM_FALLBACK;
    }
    if (location.protocol.startsWith('http')) {
      try {
        const res = await fetch('/src/data/curriculum.json', { cache: 'no-store' });
        if (res.ok) {
          return await res.json();
        }
      } catch {}
    }
    return window.JVS_CURRICULUM_FALLBACK;
  }

  function injectStaticArtwork() {
    document.getElementById('mic-gate-backdrop').innerHTML = jungleBackdropSVG('micgate', true);
    document.getElementById('login-backdrop').innerHTML = jungleBackdropSVG('login', true);
    document.getElementById('home-backdrop').innerHTML = jungleBackdropSVG('home', true);
    document.getElementById('river-backdrop').innerHTML = jungleBackdropSVG('river', false);
    document.getElementById('balloon-backdrop').innerHTML = jungleBackdropSVG('balloon', true);
    document.getElementById('gameover-backdrop').innerHTML = jungleBackdropSVG('gameover', false);
    document.getElementById('victory-backdrop').innerHTML = jungleBackdropSVG('victory', true);

    ['mic-gate-trees', 'login-trees', 'home-trees', 'river-trees', 'balloon-trees', 'gameover-trees', 'victory-trees'].forEach((id, idx) => {
      const node = document.getElementById(id);
      if (node) node.innerHTML = canopyFrameSVG(`t${idx}`);
    });

    document.getElementById('login-parrot').innerHTML = parrotSVG('lp');
    document.getElementById('login-elephant').innerHTML = elephantSVG('le');
    document.getElementById('login-lion').innerHTML = lionSVG('ll');

    document.getElementById('home-parrot').innerHTML = parrotSVG('hp');
    document.getElementById('home-elephant').innerHTML = elephantSVG('he');
    document.getElementById('home-deer').innerHTML = deerSVG();
    document.getElementById('home-monkey').innerHTML = monkeySVG('wave', 'hm');
    document.getElementById('home-lion').innerHTML = lionSVG('hl');

    els.riverParrot.innerHTML = parrotSVG('rp');
    els.riverElephant.innerHTML = elephantSVG('re');
    els.riverMonkey.innerHTML = monkeySVG('wave', 'rm');
    els.riverMicBadge.innerHTML = micSVG('rmic');
    els.riverTreehouse.innerHTML = treehouseSVG(0);

    els.balloonParrot.innerHTML = parrotSVG('bp');
    els.balloonMonkey.innerHTML = monkeySVG('pump', 'bm');
    els.balloonMicBadge.innerHTML = micSVG('bmic');

    document.getElementById('gameover-parrot').innerHTML = parrotSVG('gp');
    document.getElementById('gameover-monkey').innerHTML = monkeySVG('laugh', 'gm');

    document.getElementById('victory-lion').innerHTML = lionSVG('vl');
    document.getElementById('victory-peacock').innerHTML = peacockSVG();

    // Instantiate reusable <BittuCharacter /> across every screen
    if (window.BittuPreload) window.BittuPreload();
    if (Bittu) {
      bittuRefs.login = new Bittu('#login-bittu', {
        pose: 'wave',
        speechText: 'आधार / १२ अंकी क्रमांक टाक!',
        bubbleSide: 'top'
      });
      bittuRefs.home = new Bittu('#home-bittu', {
        pose: 'wave',
        speechText: 'नमस्कार! चला जंगल सफारीला!',
        bubbleSide: 'top'
      });
      bittuRefs.river = new Bittu('#river-bittu', {
        pose: 'listen',
        speechText: 'ऐकत आहे... वाच!',
        bubbleSide: 'top',
        showMicRing: !state.tapMode
      });
      bittuRefs.balloon = new Bittu('#balloon-bittu', {
        pose: 'listen',
        speechText: 'बोलून फुगा फोडा!',
        bubbleSide: 'top',
        showMicRing: !state.tapMode
      });
      bittuRefs.victory = new Bittu('#victory-bittu', {
        pose: 'win',
        speechText: 'हुर्रे! आपण जिंकलो!',
        bubbleSide: 'top'
      });
      bittuRefs.gameover = new Bittu('#gameover-bittu', {
        pose: 'sad',
        speechText: 'काळजी नको! पुन्हा खेळूया!',
        bubbleSide: 'top'
      });
      bittuRefs.progress = new Bittu('#progress-bittu', {
        pose: 'inspect',
        compact: true
      });
    }
  }

  function getActiveBittu() {
    return state.stage === 'balloon' ? bittuRefs.balloon : bittuRefs.river;
  }

  let speakTimer = null;
  function pulseParrotSpeaking() {
    [els.riverParrot, els.balloonParrot].forEach((p) => p.classList.add('speaking'));
    clearTimeout(speakTimer);
    speakTimer = setTimeout(() => {
      [els.riverParrot, els.balloonParrot].forEach((p) => p.classList.remove('speaking'));
    }, 650);
  }

  function wireSpeechCallbacks() {
    speechEngine.onStatus = (status, detail) => {
      const isListening = status === 'listening';
      [els.riverMicBadge, els.balloonMicBadge].forEach((b) => {
        b.classList.toggle('listening', isListening && !state.tapMode);
        b.classList.toggle('off', state.tapMode || !isListening);
      });

      if (status === 'denied' || status === 'unsupported') {
        state.micGranted = false;
        stopLoop();
        speechEngine.stop();
        showMicGateBlocked(status === 'unsupported' ? 'unsupported' : 'denied');
        return;
      } else if (!state.tapMode && isListening) {
        updateTranscriptText(detail || 'ऐकत आहे...');
      } else if (!state.tapMode && (status === 'error' || status === 'fallback' || status === 'preparing')) {
        updateTranscriptText(detail || 'माईक पुन्हा तपासा.');
      }
    };

    speechEngine.onTranscript = (txt) => {
      updateTranscriptText(`ऐकले: ${txt}`);
      pulseParrotSpeaking();
      const activeB = getActiveBittu();
      if (activeB && !state.tapMode && !state.paused && !state.transitioning) {
        activeB.setPose('speak', `ऐकले: ${txt}`, 1100, 'listen', 'ऐकत आहे... वाच!');
      }
    };

    speechEngine.onAlternatives = (alts, buffered) => {
      if (state.paused || state.transitioning) return;
      if (state.screen !== 'river' && state.screen !== 'balloon') return;
      if (state.tapMode) return;
      checkSpokenMatch(alts, buffered);
    };
  }

  function updateTranscriptText(text) {
    els.riverTranscript.textContent = text;
    els.balloonTranscript.textContent = text;
  }

  function syncToggleButtons() {
    const unlockedAll = Storage.getState().unlockedAll;
    els.btnParentUnlock.textContent = unlockedAll ? '🔓 सर्व स्तर खुले' : '🔒 सर्व स्तर अनलॉक';
    els.btnParentUnlock.classList.toggle('active-toggle', unlockedAll);

    const muteEmoji = state.muted ? '🔇' : '🔊';
    els.btnHomeMute.textContent = muteEmoji;
    document.querySelectorAll('.btn-game-mute').forEach((btn) => {
      btn.textContent = muteEmoji;
    });

    els.btnHomeTapMode.textContent = state.tapMode ? '👆 टॅप मोड' : '🎤 माईक मोड';
    els.btnHomeTapMode.classList.toggle('active-toggle', state.tapMode);
    syncBackgroundMusicButton();
    document.querySelectorAll('.btn-game-tapmode').forEach((btn) => {
      btn.textContent = state.tapMode ? '👆' : '🎤';
      btn.classList.toggle('active-toggle', state.tapMode);
      btn.title = state.tapMode ? 'टॅप मोड चालू (माईक सुरू करण्यासाठी क्लिक करा)' : 'माईक मोड चालू (टॅप मोडसाठी क्लिक करा)';
    });

    els.riverTapBanner.classList.toggle('hidden', !state.tapMode);
    els.balloonTapBanner.classList.toggle('hidden', !state.tapMode);

    if (state.tapMode) {
      els.riverMicBubble.textContent = 'बोटीवर टॅप करा!';
      els.balloonMicBubble.textContent = 'फुग्यावर टॅप करा!';
      updateTranscriptText('टॅप मोड चालू 👆');
      els.riverMicBadge.classList.remove('listening');
      els.riverMicBadge.classList.add('off');
      els.balloonMicBadge.classList.remove('listening');
      els.balloonMicBadge.classList.add('off');
      if (bittuRefs.river) {
        bittuRefs.river.setMicRingVisible(false);
        bittuRefs.river.setPose('speak', 'बोटीवर टॅप करा!');
      }
      if (bittuRefs.balloon) {
        bittuRefs.balloon.setMicRingVisible(false);
        bittuRefs.balloon.setPose('speak', 'फुग्यावर टॅप करा!');
      }
    } else {
      els.riverMicBubble.textContent = 'मोठ्याने वाचा!';
      els.balloonMicBubble.textContent = 'बोलून फुगा फोडा!';
      if (bittuRefs.river) {
        bittuRefs.river.setMicRingVisible(true);
        bittuRefs.river.setPose('listen', 'ऐकत आहे... वाच!');
      }
      if (bittuRefs.balloon) {
        bittuRefs.balloon.setMicRingVisible(true);
        bittuRefs.balloon.setPose('listen', 'बोलून फुगा फोडा!');
      }
    }
  }

  /* ----------------------------------------------------------------
     SCREEN NAVIGATION
  ---------------------------------------------------------------- */
  function showScreen(name) {
    if (!state.micGranted && name !== 'micGate') {
      name = 'micGate';
    }
    state.screen = name;
    Object.entries(els.screens).forEach(([key, el]) => {
      el.classList.toggle('active', key === name);
    });
    if (name !== 'river' && name !== 'balloon') {
      stopLoop();
      speechEngine.stop();
    }
    els.pauseOverlay.classList.add('hidden');
    state.paused = false;
  }

  /* ----------------------------------------------------------------
     HOME SCREEN RENDERING
  ---------------------------------------------------------------- */
  function renderHomeMenu() {
    if (!curriculum) return;

    // Validate selected section
    if (!curriculum.sections.some((s) => s.id === state.selectedSectionId)) {
      state.selectedSectionId = curriculum.sections[0].id;
    }

    // Sections list
    els.sectionList.innerHTML = curriculum.sections
      .map((sec) => {
        const isSel = sec.id === state.selectedSectionId;
        const totalStars = Storage.getSectionTotalStars(sec.id);
        return `
        <button class="section-btn sec-${sec.colorTheme} ${isSel ? 'selected' : ''}" data-section-id="${sec.id}">
          <span class="sec-left">
            ${sectionIconSVG(sec.id)}
            <span class="sec-title">${escapeHtml(sec.title)}</span>
          </span>
          <span class="sec-right">
            <span class="sec-preview">${escapeHtml(sec.preview)}</span>
            <span class="sec-stars">⭐ ${toMr(totalStars)} / १५</span>
          </span>
        </button>`;
      })
      .join('');

    els.sectionList.querySelectorAll('.section-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        Audio.unlock();
        Audio.playClick();
        state.selectedSectionId = btn.dataset.sectionId;
        // Clamp selected level to unlocked level
        const maxUnlocked = Storage.getUnlockedLevel(state.selectedSectionId);
        if (state.selectedLevel > maxUnlocked) {
          state.selectedLevel = maxUnlocked;
        }
        Storage.setLastSelection(state.selectedSectionId, state.selectedLevel);
        renderHomeMenu();
      });
    });

    // Speed Levels (स्तर १ ते ५)
    const unlockedMax = Storage.getUnlockedLevel(state.selectedSectionId);
    if (state.selectedLevel > unlockedMax) state.selectedLevel = unlockedMax;

    els.speedPills.innerHTML = curriculum.speedLevels
      .map((lvl) => {
        const locked = !Storage.isLevelUnlocked(state.selectedSectionId, lvl.level);
        const stars = Storage.getStars(state.selectedSectionId, lvl.level);
        const isSel = lvl.level === state.selectedLevel;
        const starText = locked ? '🔒' : '★'.repeat(stars) + '☆'.repeat(3 - stars);
        return `
        <button class="speed-pill ${isSel ? 'selected' : ''} ${locked ? 'locked' : ''}" data-level="${lvl.level}" ${locked ? 'aria-disabled="true"' : ''}>
          <span class="sp-num">स्तर ${lvl.marathiNum}</span>
          <span class="sp-label">${escapeHtml(lvl.label)}</span>
          <span class="sp-stars">${starText}</span>
        </button>`;
      })
      .join('');

    els.speedPills.querySelectorAll('.speed-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        Audio.unlock();
        const lvl = Number(btn.dataset.level);
        if (!Storage.isLevelUnlocked(state.selectedSectionId, lvl)) {
          Audio.playLadderClunk();
          showCheer('आधी मागील स्तर पूर्ण करा! 🔒');
          return;
        }
        Audio.playClick();
        state.selectedLevel = lvl;
        Storage.setLastSelection(state.selectedSectionId, state.selectedLevel);
        renderHomeMenu();
      });
    });

    // Mode pills
    els.modePills.querySelectorAll('.mode-pill').forEach((btn) => {
      btn.classList.toggle('selected', btn.dataset.mode === state.mode);
    });
  }

  /* ----------------------------------------------------------------
     GAME START & DECK BUILDING
  ---------------------------------------------------------------- */
  function buildItemDeck(section, level) {
    const items = section.items.slice();
    // For early levels of sentences/words, gently prioritize shorter items first
    if (section.id === 'sope_shabda' || section.id === 'vakya_vachan') {
      const sorted = items.slice().sort((a, b) => a.text.length - b.text.length);
      if (level === 1) {
        return shuffle(sorted.slice(0, Math.max(12, Math.floor(sorted.length * 0.55))));
      }
      if (level === 2) {
        return shuffle(sorted.slice(0, Math.max(18, Math.floor(sorted.length * 0.78))));
      }
    }
    if (section.id === 'barakhadi' && level === 1) {
      // Friendly starter consonants for Level 1 barakhadi
      return shuffle(items.slice(0, 44));
    }
    return shuffle(items);
  }

  function drawNextItem() {
    if (state.itemDeck.length === 0) {
      state.itemDeck = buildItemDeck(state.section, state.levelCfg.level);
    }
    return state.itemDeck.pop();
  }

  function startGame(sectionId, level) {
    Audio.unlock();
    // Keep speaker music out of the microphone path while the child is speaking.
    pauseBackgroundMusicForVoice();
    Audio.playClick();

    state.section = curriculum.sections.find((s) => s.id === sectionId) || curriculum.sections[0];
    state.levelCfg = curriculum.speedLevels.find((l) => l.level === level) || curriculum.speedLevels[0];
    state.selectedSectionId = state.section.id;
    state.selectedLevel = state.levelCfg.level;
    Storage.setLastSelection(state.section.id, state.levelCfg.level);

    state.score = 0;
    state.hitsTotal = 0;
    state.boatsSunkInCycle = 0;
    state.balloonsPoppedInRound = 0;
    state.misses = 0;
    state.elapsedSec = 0;
    state.paused = false;
    state.transitioning = false;
    state.sessionLogged = false;
    state.boats = [];
    state.balloons = [];
    state.itemDeck = buildItemDeck(state.section, state.levelCfg.level);
    state.lastSpawnTs = 0;

    els.boatsLayer.innerHTML = '';
    els.balloonsLayer.innerHTML = '';
    els.riverTreehouse.innerHTML = treehouseSVG(0);
    speechEngine.clearBuffer();

    const startStage = state.mode === 'balloons' ? 'balloon' : 'river';
    enterStage(startStage);

    if (!state.tapMode) {
      speechEngine.start();
    }
    startLoop();
  }

  function enterStage(stage) {
    state.stage = stage;
    state.boats = [];
    state.balloons = [];
    els.boatsLayer.innerHTML = '';
    els.balloonsLayer.innerHTML = '';
    state.lastSpawnTs = 0;
    state.balloonsPoppedInRound = 0;
    state.boatsSunkInCycle = 0;

    showScreen(stage);
    syncToggleButtons();
    updateHUD();

    // Immediately spawn first item for crisp feel
    if (stage === 'river') {
      spawnBoat();
    } else {
      spawnBalloon();
    }
  }

  function transitionToStage(targetStage, title, subtitle) {
    state.transitioning = true;
    state.boats = [];
    state.balloons = [];
    els.boatsLayer.innerHTML = '';
    els.balloonsLayer.innerHTML = '';

    els.roundBanner.innerHTML = `${title}<small>${subtitle}</small>`;
    els.roundBanner.classList.add('show');
    Audio.playBalloonTransition();

    setTimeout(() => {
      els.roundBanner.classList.remove('show');
      state.transitioning = false;
      if (state.screen === 'river' || state.screen === 'balloon') {
        enterStage(targetStage);
        state.lastFrameTs = performance.now();
        startLoop();
      }
    }, 1550);
  }

  /* ----------------------------------------------------------------
     HUD UPDATES
  ---------------------------------------------------------------- */
  function currentStarsEstimate() {
    if (state.misses === 0) return 3;
    if (state.misses <= 2) return 2;
    return 1;
  }

  function updateHUD() {
    const targetScore = state.levelCfg.targetHits * 10;
    const starCount = currentStarsEstimate();
    const starsHtml = [1, 2, 3].map((i) => starSVG(i <= starCount)).join('');
    const lvlStr = `स्तर ${state.levelCfg.marathiNum} • ${state.section.shortTitle}`;
    const scoreStr = `${toMr(state.score)} / ${toMr(targetScore)}`;
    const missStr = `${toMr(state.misses)} / ${toMr(MAX_MISSES)}`;
    const timeStr = formatTime(state.elapsedSec);

    els.riverStars.innerHTML = starsHtml;
    els.riverSectionLabel.textContent = lvlStr;
    els.riverScore.textContent = scoreStr;
    els.riverMisses.textContent = missStr;
    els.riverTimer.textContent = timeStr;

    els.balloonStars.innerHTML = starsHtml;
    els.balloonSectionLabel.textContent = `लेव्हल ${state.levelCfg.marathiNum} • ${state.section.shortTitle}`;
    els.balloonScore.textContent = scoreStr;
    els.balloonMisses.textContent = missStr;
    els.balloonTimer.textContent = timeStr;
  }

  /* ----------------------------------------------------------------
     60FPS MAIN LOOP
  ---------------------------------------------------------------- */
  function startLoop() {
    stopLoop();
    state.lastFrameTs = performance.now();
    const tick = (now) => {
      if (state.screen !== 'river' && state.screen !== 'balloon') return;
      const dt = Math.min(0.05, (now - state.lastFrameTs) / 1000);
      state.lastFrameTs = now;

      if (!state.paused && !state.transitioning) {
        state.elapsedSec += dt;
        const timerStr = formatTime(state.elapsedSec);
        els.riverTimer.textContent = timerStr;
        els.balloonTimer.textContent = timerStr;

        if (state.stage === 'river') {
          updateRiverStage(dt, now);
        } else {
          updateBalloonStage(dt, now);
        }
      }

      state.rafId = requestAnimationFrame(tick);
    };
    state.rafId = requestAnimationFrame(tick);
  }

  function stopLoop() {
    if (state.rafId) {
      cancelAnimationFrame(state.rafId);
      state.rafId = null;
    }
  }

  /* ----------------------------------------------------------------
     STAGE 1: RIVER & BOAT LOGIC
  ---------------------------------------------------------------- */
  function spawnBoat() {
    const item = drawNextItem();
    const id = state.nextEntityId++;
    const isSentence = state.section.matchMode === 'sentence';

    const el = document.createElement('div');
    el.className = 'boat-entity';
    el.dataset.id = String(id);
    el.innerHTML = boatSVG(item.text, isSentence);
    el.setAttribute('aria-label', item.text);

    // Clicking a boat works in Tap Mode (and as a friendly test/accessibility fallback)
    el.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      Audio.unlock();
      hitBoat(id);
    });

    const w = els.screens.river.clientWidth || window.innerWidth;
    const boatWidth = Math.min(278, Math.max(150, w * 0.22));
    const startX = Math.max(10, Math.min(w * 0.16, 175));
    const endX = Math.max(startX + 220, w - boatWidth - Math.min(255, w * 0.21));

    el.style.left = `${startX}px`;
    el.style.bottom = `${8 + (state.boats.length % 2) * 10}%`;
    els.boatsLayer.appendChild(el);

    state.boats.push({
      id,
      text: item.text,
      el,
      x: startX,
      startX,
      endX,
      resolved: false
    });
    state.lastSpawnTs = performance.now();
  }

  function updateRiverStage(dt, now) {
    const cfg = state.levelCfg;
    const activeBoats = state.boats.filter((b) => !b.resolved);

    // Spawn logic
    const canSpawn =
      activeBoats.length < cfg.maxOnScreen &&
      now - state.lastSpawnTs >= cfg.spawnGapMs &&
      state.hitsTotal + activeBoats.length < cfg.targetHits + 3;

    if (canSpawn && activeBoats.length === 0) {
      spawnBoat();
    } else if (
      canSpawn &&
      activeBoats.length > 0 &&
      activeBoats[activeBoats.length - 1].x > activeBoats[activeBoats.length - 1].startX + (els.screens.river.clientWidth * 0.32)
    ) {
      spawnBoat();
    }

    // Move boats smoothly across river
    for (const boat of state.boats) {
      if (boat.resolved) continue;
      const dist = Math.max(300, boat.endX - boat.startX);
      const speed = dist / cfg.boatDurationSec;
      boat.x += speed * dt;
      boat.el.style.left = `${boat.x}px`;

      if (boat.x >= boat.endX) {
        missBoat(boat);
      }
    }

    // Prune resolved boats
    state.boats = state.boats.filter((b) => !b.removed);
  }

  function hitBoat(id) {
    const boat = state.boats.find((b) => b.id === id && !b.resolved);
    if (!boat || state.paused || state.transitioning) return;

    boat.resolved = true;
    const rect = boat.el.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.55;

    Audio.playSplash();
    Audio.playCheer();
    spawnSplashFX(cx, cy);
    spawnScorePopup(cx, cy - 28, '+१०', false);

    boat.el.classList.add('sinking');
    setTimeout(() => {
      boat.el.remove();
      boat.removed = true;
    }, 640);

    // Cheer animations
    triggerCheerFeedback();

    state.score += 10;
    state.hitsTotal += 1;
    state.boatsSunkInCycle += 1;
    speechEngine.clearBuffer();
    updateHUD();

    // Check victory
    if (state.hitsTotal >= state.levelCfg.targetHits) {
      setTimeout(() => triggerVictory(), 650);
      return;
    }

    // Mixed mode: Trigger Balloon Challenge after every 5 sunken boats!
    if (state.mode === 'mixed' && state.boatsSunkInCycle >= state.levelCfg.balloonTriggerAfterBoats) {
      setTimeout(() => {
        if (state.screen === 'river' && !state.transitioning) {
          transitionToStage('balloon', '🎈 फुगे फोडा राऊंड! 🎈', 'माकडाचे फुगे मोठ्याने वाचून फोडा!');
        }
      }, 620);
    }
  }

  function missBoat(boat) {
    boat.resolved = true;
    const rect = boat.el.getBoundingClientRect();
    spawnScorePopup(rect.left + rect.width * 0.5, rect.top + 30, '-५', true);

    boat.el.classList.add('missed');
    setTimeout(() => {
      boat.el.remove();
      boat.removed = true;
    }, 360);

    state.score = Math.max(0, state.score - 5);
    registerMiss(true);
  }

  /* ----------------------------------------------------------------
     STAGE 2: BALLOON CHALLENGE LOGIC
  ---------------------------------------------------------------- */
  function spawnBalloon() {
    const item = drawNextItem();
    const id = state.nextEntityId++;
    const isSentence = state.section.matchMode === 'sentence';
    const paletteIdx = state.paletteCounter++;

    const el = document.createElement('div');
    el.className = 'balloon-entity';
    el.dataset.id = String(id);
    el.innerHTML = balloonHTML(item.text, paletteIdx, isSentence);
    el.setAttribute('aria-label', item.text);

    el.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      Audio.unlock();
      hitBalloon(id);
    });

    const w = els.screens.balloon.clientWidth || window.innerWidth;
    const h = els.screens.balloon.clientHeight || window.innerHeight;
    const bWidth = Math.min(152, Math.max(96, w * 0.12));

    // Keep balloons comfortably in the central sky corridor between parrot & monkey
    const minX = Math.min(260, w * 0.24);
    const maxX = Math.max(minX + 60, w - bWidth - Math.min(240, w * 0.22));
    const baseX = minX + Math.random() * (maxX - minX);
    const startY = h - 140;

    el.style.left = `${baseX}px`;
    el.style.top = `${startY}px`;
    els.balloonsLayer.appendChild(el);

    state.balloons.push({
      id,
      text: item.text,
      paletteIdx,
      el,
      baseX,
      y: startY,
      startY,
      endY: -220,
      swayPhase: Math.random() * Math.PI * 2,
      swayAmp: 14 + Math.random() * 14,
      resolved: false
    });
    state.lastSpawnTs = performance.now();
  }

  function updateBalloonStage(dt, now) {
    const cfg = state.levelCfg;
    const activeBalloons = state.balloons.filter((b) => !b.resolved);

    const canSpawn =
      activeBalloons.length < cfg.maxOnScreen &&
      now - state.lastSpawnTs >= cfg.spawnGapMs;

    if (canSpawn && activeBalloons.length === 0) {
      spawnBalloon();
    } else if (
      canSpawn &&
      activeBalloons.length > 0 &&
      activeBalloons[activeBalloons.length - 1].y < (els.screens.balloon.clientHeight * 0.56)
    ) {
      spawnBalloon();
    }

    for (const b of state.balloons) {
      if (b.resolved) continue;
      const dist = b.startY - b.endY;
      const speed = dist / cfg.balloonDurationSec;
      b.y -= speed * dt;
      b.swayPhase += dt * 2.1;
      const x = b.baseX + Math.sin(b.swayPhase) * b.swayAmp;

      b.el.style.top = `${b.y}px`;
      b.el.style.left = `${x}px`;

      if (b.y <= b.endY + 95) {
        missBalloon(b);
      }
    }

    state.balloons = state.balloons.filter((b) => !b.removed);
  }

  function hitBalloon(id) {
    const b = state.balloons.find((x) => x.id === id && !x.resolved);
    if (!b || state.paused || state.transitioning) return;

    b.resolved = true;
    const rect = b.el.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.38;
    const pColor = BALLOON_PALETTES[b.paletteIdx % BALLOON_PALETTES.length].main;

    Audio.playPop();
    Audio.playCheer();
    spawnConfettiFX(cx, cy, 18, pColor);
    spawnScorePopup(cx, cy - 16, '+१०', false);
    spawnScorePopup(cx + 34, cy + 28, 'POP!', false, 'pop-word');

    b.el.classList.add('popping');
    setTimeout(() => {
      b.el.remove();
      b.removed = true;
    }, 300);

    els.balloonParrot.classList.remove('cheering');
    void els.balloonParrot.offsetWidth;
    els.balloonParrot.classList.add('cheering');
    pulseParrotSpeaking();
    if (bittuRefs.balloon) {
      bittuRefs.balloon.setPose(
        'win',
        'हुर्रे! शाब्बास!',
        1200,
        state.tapMode ? 'speak' : 'listen',
        state.tapMode ? 'फुग्यावर टॅप करा!' : 'बोलून फुगा फोडा!'
      );
    }
    showCheer(CHEER_WORDS[Math.floor(Math.random() * CHEER_WORDS.length)]);

    state.score += 10;
    state.hitsTotal += 1;
    state.balloonsPoppedInRound += 1;
    speechEngine.clearBuffer();
    updateHUD();

    // Check victory
    if (state.hitsTotal >= state.levelCfg.targetHits) {
      setTimeout(() => triggerVictory(), 650);
      return;
    }

    // Mixed mode: return to River after balloonsPerRound pops
    if (state.mode === 'mixed' && state.balloonsPoppedInRound >= state.levelCfg.balloonsPerRound) {
      setTimeout(() => {
        if (state.screen === 'balloon' && !state.transitioning) {
          transitionToStage('river', '🚤 नदी आणि बोट राऊंड! 🚤', 'आता बोटीवरील शब्द वाचा!');
        }
      }, 620);
    }
  }

  function missBalloon(b) {
    b.resolved = true;
    const rect = b.el.getBoundingClientRect();
    spawnScorePopup(rect.left + rect.width * 0.5, 86, 'चुकला!', true);
    b.el.remove();
    b.removed = true;

    registerMiss(false);
  }

  /* ----------------------------------------------------------------
     MISS, GAME OVER (SHUTTER SLAM), AND VICTORY
  ---------------------------------------------------------------- */
  function registerMiss(isBoat) {
    state.misses += 1;
    Audio.playLadderClunk();

    if (isBoat) {
      els.riverTreehouse.innerHTML = treehouseSVG(Math.min(MAX_MISSES, state.misses));
      els.riverMonkey.classList.remove('mischief');
      void els.riverMonkey.offsetWidth;
      els.riverMonkey.classList.add('mischief');
    }

    const activeB = getActiveBittu();
    if (activeB) {
      activeB.setPose(
        'sad',
        'अरेरे! लवकर वाच!',
        1050,
        state.tapMode ? 'speak' : 'listen',
        state.tapMode ? 'टॅप करा!' : 'ऐकत आहे... वाच!'
      );
    }

    updateHUD();
    const box = state.stage === 'river' ? els.riverMissBox : els.balloonMissBox;
    box.classList.remove('danger');
    void box.offsetWidth;
    box.classList.add('danger');

    if (state.misses >= MAX_MISSES) {
      triggerGameOver();
    }
  }

  async function logSessionEnd(result, starsEarned) {
    if (state.sessionLogged) return;
    const user = Storage.getActiveUser();
    if (!user || !DB) return;
    state.sessionLogged = true;

    const modeLabel =
      state.mode === 'boats' ? 'River-Boat' : state.mode === 'balloons' ? 'Balloon' : 'Mix';

    await DB.addSessionLog({
      id_hash: user.id_hash || user.aadhaarNumber,
      aadhaarNumber: user.id_hash || user.aadhaarNumber,
      playedAt: new Date().toISOString(),
      sectionName: state.section ? state.section.shortTitle : '',
      speedLevel: state.levelCfg ? state.levelCfg.level : 1,
      mode: modeLabel,
      totalTries: state.hitsTotal + state.misses,
      correctCount: state.hitsTotal,
      failCount: state.misses,
      score: state.score,
      starsEarned: starsEarned,
      result,
      durationSeconds: Math.round(state.elapsedSec)
    });
  }

  function triggerGameOver() {
    stopLoop();
    speechEngine.stop();

    logSessionEnd('GAME_OVER', 0).catch(() => {});

    els.gameoverStats.textContent = `गुण: ${toMr(state.score)} | स्तर ${state.levelCfg.marathiNum} • ${state.section.shortTitle}`;

    // Reset & trigger shutter slam animation
    els.shutterDoor.classList.remove('slammed');
    els.gameoverScene.classList.remove('screen-shake');
    showScreen('gameover');

    void els.shutterDoor.offsetWidth;
    els.shutterDoor.classList.add('slammed');
    Audio.playShutterSlam();
    Audio.playMonkeyLaugh();

    setTimeout(() => {
      els.gameoverScene.classList.add('screen-shake');
    }, 460);
  }

  async function triggerVictory() {
    stopLoop();
    speechEngine.stop();

    const stars = currentStarsEstimate();
    await Storage.recordLevelResult(state.section.id, state.levelCfg.level, state.score, stars);
    await logSessionEnd('WIN', stars);
    const best = Storage.getHighScore(state.section.id, state.levelCfg.level);

    els.victoryStars.innerHTML = [1, 2, 3].map((i) => starSVG(i <= stars)).join('');
    els.victoryStats.innerHTML = `गुण: <span>${toMr(state.score)}</span> | सर्वोत्तम: <span>${toMr(best)}</span>`;
    els.btnNextLevel.classList.toggle('hidden', state.levelCfg.level >= 5);

    showScreen('victory');
    Audio.playVictoryFanfare();

    // Big victory confetti burst
    const cx = window.innerWidth * 0.5;
    const cy = window.innerHeight * 0.35;
    spawnConfettiFX(cx - 120, cy, 24);
    spawnConfettiFX(cx + 120, cy, 24);
  }

  /* ----------------------------------------------------------------
     SPEECH MATCH CHECK
  ---------------------------------------------------------------- */
  function checkSpokenMatch(alternatives, bufferedTranscript) {
    const mode = state.section.matchMode;
    if (state.stage === 'river') {
      for (const boat of state.boats) {
        if (boat.resolved) continue;
        if (speechEngine.matchItem(boat.text, alternatives, bufferedTranscript, mode)) {
          hitBoat(boat.id);
          return;
        }
      }
    } else {
      for (const b of state.balloons) {
        if (b.resolved) continue;
        if (speechEngine.matchItem(b.text, alternatives, bufferedTranscript, mode)) {
          hitBalloon(b.id);
          return;
        }
      }
    }
  }

  /* ----------------------------------------------------------------
     VISUAL FX & CHEER TOAST
  ---------------------------------------------------------------- */
  let cheerTimer = null;
  function showCheer(msg) {
    els.cheerToast.textContent = msg;
    els.cheerToast.classList.add('show');
    clearTimeout(cheerTimer);
    cheerTimer = setTimeout(() => {
      els.cheerToast.classList.remove('show');
    }, 900);
  }

  function triggerCheerFeedback() {
    showCheer(CHEER_WORDS[Math.floor(Math.random() * CHEER_WORDS.length)]);
    els.riverElephant.classList.remove('cheering');
    els.riverParrot.classList.remove('cheering');
    void els.riverElephant.offsetWidth;
    els.riverElephant.classList.add('cheering');
    els.riverParrot.classList.add('cheering');
    pulseParrotSpeaking();
    if (bittuRefs.river) {
      bittuRefs.river.setPose(
        'win',
        'हुर्रे! शाब्बास!',
        1200,
        state.tapMode ? 'speak' : 'listen',
        state.tapMode ? 'बोटीवर टॅप करा!' : 'ऐकत आहे... वाच!'
      );
    }
  }

  function spawnScorePopup(x, y, text, isMinus, extraClass) {
    const el = document.createElement('div');
    el.className = `score-popup ${isMinus ? 'minus' : ''} ${extraClass || ''}`;
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    el.textContent = text;
    els.fxLayer.appendChild(el);
    setTimeout(() => el.remove(), 920);
  }

  function spawnSplashFX(x, y) {
    const colors = ['#e1f5fe', '#81d4fa', '#29b6f6', '#ffffff', '#b3e5fc'];
    for (let i = 0; i < 20; i++) {
      const p = document.createElement('div');
      p.className = 'particle';
      const angle = (Math.PI * 2 * i) / 20 + (Math.random() - 0.5) * 0.35;
      const dist = 48 + Math.random() * 88;
      const size = 8 + Math.random() * 14;
      p.style.width = `${size}px`;
      p.style.height = `${size}px`;
      p.style.left = `${x}px`;
      p.style.top = `${y}px`;
      p.style.background = colors[i % colors.length];
      p.style.setProperty('--dx', `${Math.cos(angle) * dist}px`);
      p.style.setProperty('--dy', `${Math.sin(angle) * dist - 42}px`);
      p.style.setProperty('--dur', `${0.55 + Math.random() * 0.3}s`);
      els.fxLayer.appendChild(p);
      setTimeout(() => p.remove(), 900);
    }
  }

  function spawnConfettiFX(x, y, count = 20, primaryColor = null) {
    const colors = ['#ff5252', '#ffd740', '#40c4ff', '#69f0ae', '#e040fb', '#ff6e40'];
    if (primaryColor) colors.unshift(primaryColor, primaryColor);
    for (let i = 0; i < count; i++) {
      const p = document.createElement('div');
      p.className = 'particle confetti';
      const angle = Math.random() * Math.PI * 2;
      const dist = 55 + Math.random() * 120;
      const size = 7 + Math.random() * 10;
      p.style.width = `${size}px`;
      p.style.height = `${size * (Math.random() > 0.4 ? 1.4 : 1)}px`;
      p.style.left = `${x}px`;
      p.style.top = `${y}px`;
      p.style.background = colors[i % colors.length];
      p.style.setProperty('--dx', `${Math.cos(angle) * dist}px`);
      p.style.setProperty('--dy', `${Math.sin(angle) * dist - 30}px`);
      p.style.setProperty('--rot', `${(Math.random() - 0.5) * 420}deg`);
      p.style.setProperty('--dur', `${0.65 + Math.random() * 0.38}s`);
      els.fxLayer.appendChild(p);
      setTimeout(() => p.remove(), 1100);
    }
  }

  /* ----------------------------------------------------------------
     CONTROLS & EVENT BINDINGS
  ---------------------------------------------------------------- */
  function toggleMute() {
    Audio.unlock();
    state.muted = !state.muted;
    Audio.setMuted(state.muted);
    Storage.setMuted(state.muted);
    syncToggleButtons();
    if (!state.muted) Audio.playClick();
  }

  function toggleTapMode() {
    Audio.unlock();
    Audio.playClick();
    if (!Speech.isSupported && state.tapMode) {
      showCheer('या ब्राउझरमध्ये माईक सपोर्ट नाही!');
      return;
    }
    state.tapMode = !state.tapMode;
    Storage.setTapMode(state.tapMode);
    syncToggleButtons();

    if (state.screen === 'river' || state.screen === 'balloon') {
      if (state.tapMode) {
        speechEngine.stop();
      } else {
        speechEngine.start();
      }
    }
  }

  function togglePause() {
    if (state.screen !== 'river' && state.screen !== 'balloon') return;
    Audio.playClick();
    state.paused = !state.paused;
    els.pauseOverlay.classList.toggle('hidden', !state.paused);
    if (!state.paused) {
      state.lastFrameTs = performance.now();
    }
  }

  function goHome() {
    Audio.playClick();
    renderHomeMenu();
    showScreen('home');
    startBackgroundMusic();
  }

  /* ----------------------------------------------------------------
     AADHAAR PASSWORDLESS LOGIN & PROGRESS MODAL
  ---------------------------------------------------------------- */
  function showLoginError(msg) {
    if (!msg) {
      els.loginError.textContent = '';
      els.loginError.classList.add('hidden');
      return;
    }
    els.loginError.textContent = msg;
    els.loginError.classList.remove('hidden');
  }

  function resetLoginForm(clearId = true) {
    state.awaitingRegistration = false;
    if (clearId) els.inputAadhaar.value = '';
    els.inputAadhaar.readOnly = false;
    els.inputUserName.value = '';
    els.inputUserDob.value = '';
    els.newUserFields.classList.add('collapsed');
    els.newUserFields.setAttribute('aria-hidden', 'true');
    els.btnLoginSubmit.innerHTML = '<span>पुढे जा / लॉगिन करा</span>';
    showLoginError('');
  }

  function updateProfileBar() {
    const user = Storage.getActiveUser();
    if (!user) {
      els.profileName.textContent = '—';
      els.profileAadhaar.textContent = 'XXXX-XXXX-XXXX';
      return;
    }
    els.profileName.textContent = user.name || 'खेळाडू';
    els.profileAadhaar.textContent = DB.maskAadhaar(user.id_last4 || user.aadhaarNumber);
  }

  function completeLogin(user, isNew) {
    Storage.loadUser(user);
    DB.setActiveSession(user.id_hash || user.aadhaarNumber, user.id_last4 || '');
    state.selectedLevel = Storage.getUnlockedLevel(state.selectedSectionId);
    updateProfileBar();
    renderHomeMenu();
    showScreen('home');
    Audio.playCheer();
    showCheer(isNew ? `स्वागत आहे, ${user.name}! 🎉` : `स्वागत आहे, ${user.name}!`);
  }

  let loginSubmitting = false;

  async function handleLoginSubmit(e) {
    e.preventDefault();
    if (loginSubmitting) return;
    Audio.unlock();
    Audio.playClick();
    showLoginError('');

    const cleanId = DB.sanitizeAadhaar(els.inputAadhaar.value);
    if (cleanId.length !== 12) {
      showLoginError('कृपया बरोबर १२ अंकी आधार / कोणताही १२ अंकी क्रमांक टाका (XXXX XXXX XXXX).');
      els.inputAadhaar.focus();
      return;
    }

    // Start after a real user gesture; browsers may block autoplay before this tap.
    startBackgroundMusic();
    loginSubmitting = true;
    els.btnLoginSubmit.disabled = true;
    const prevBtnHtml = els.btnLoginSubmit.innerHTML;

    try {
      if (!state.awaitingRegistration) {
        els.btnLoginSubmit.innerHTML = '<span>तपासत आहे...</span>';
        const existing = await DB.getUser(cleanId);
        if (existing) {
          const refreshed = await DB.touchLogin(cleanId);
          completeLogin(refreshed || existing, false);
          return;
        }

        // New user -> smoothly reveal Name + DOB fields on the same card (first time only!)
        state.awaitingRegistration = true;
        els.inputAadhaar.readOnly = true;
        els.newUserFields.classList.remove('collapsed');
        els.newUserFields.setAttribute('aria-hidden', 'false');
        els.btnLoginSubmit.innerHTML = '<span>नोंदणी करा आणि खेळा</span>';
        setTimeout(() => els.inputUserName.focus(), 180);
        return;
      }

      const name = (els.inputUserName.value || '').trim();
      const dob = (els.inputUserDob.value || '').trim();
      if (!name) {
        showLoginError('कृपया तुमचे नाव लिहा.');
        els.inputUserName.focus();
        els.btnLoginSubmit.innerHTML = prevBtnHtml;
        return;
      }
      if (!dob) {
        showLoginError('कृपया जन्मतारीख निवडा.');
        els.inputUserDob.focus();
        els.btnLoginSubmit.innerHTML = prevBtnHtml;
        return;
      }

      els.btnLoginSubmit.innerHTML = '<span>जतन करत आहे...</span>';
      const created = await DB.createUser({ aadhaarNumber: cleanId, name, dob });
      if (!created) {
        showLoginError('नोंदणी करताना अडचण आली. कृपया पुन्हा प्रयत्न करा.');
        els.btnLoginSubmit.innerHTML = prevBtnHtml;
        return;
      }
      completeLogin(created, true);
    } catch {
      showLoginError('लॉगिन करताना अडचण आली. कृपया पुन्हा प्रयत्न करा.');
      els.btnLoginSubmit.innerHTML = prevBtnHtml;
    } finally {
      loginSubmitting = false;
      els.btnLoginSubmit.disabled = false;
    }
  }

  function handleLogout() {
    Audio.playClick();
    DB.clearActiveAadhaar();
    Storage.clearUser();
    state.cachedLogs = [];
    resetLoginForm(true);
    els.progressModal.classList.add('hidden');
    showScreen('login');
  }

  async function openProgressModal() {
    Audio.unlock();
    Audio.playClick();
    const user = Storage.getActiveUser();
    if (!user) return;

    const logs = await DB.getSessionLogs(user.id_hash || user.aadhaarNumber);
    state.cachedLogs = logs;
    const summary = DB.computeSummary(user, logs);

    els.progressUserMeta.textContent = `${user.name} • ${DB.maskAadhaar(user.id_last4 || user.aadhaarNumber)}${user.dob ? ` • जन्मतारीख: ${user.dob}` : ''}`;

    const cards = [
      ['एकूण खेळ', toMr(summary.totalGames)],
      ['एकूण प्रयत्न', toMr(summary.totalTries)],
      ['बरोबर', toMr(summary.totalCorrect)],
      ['चुकलेले', toMr(summary.totalFails)],
      ['अचूकता', `${toMr(summary.accuracyPct)}%`],
      ['एकूण तारे', `⭐ ${toMr(summary.totalStars)}`]
    ];
    els.progressSummaryGrid.innerHTML = cards
      .map(
        ([lbl, val]) => `
        <div class="summary-stat-card">
          <span class="stat-val">${val}</span>
          <span class="stat-lbl">${lbl}</span>
        </div>`
      )
      .join('');

    if (logs.length === 0) {
      els.progressTableBody.innerHTML = '';
      els.progressEmpty.classList.remove('hidden');
    } else {
      els.progressEmpty.classList.add('hidden');
      els.progressTableBody.innerHTML = logs
        .map((row) => {
          const dt = row.playedAt
            ? new Date(row.playedAt).toLocaleString('mr-IN', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              })
            : '—';
          const isWin = row.result === 'WIN';
          return `
          <tr>
            <td>${escapeHtml(dt)}</td>
            <td>${escapeHtml(row.sectionName)}</td>
            <td>स्तर ${toMr(row.speedLevel)}</td>
            <td>${escapeHtml(row.mode)}</td>
            <td>${toMr(row.totalTries)}</td>
            <td>${toMr(row.failCount)}</td>
            <td><strong>${toMr(row.score)}</strong></td>
            <td><span class="res-badge ${isWin ? 'win' : 'gameover'}">${isWin ? 'जिंकला' : 'हरला'}</span></td>
          </tr>`;
        })
        .join('');
    }

    els.progressModal.classList.remove('hidden');
  }

  function closeProgressModal() {
    Audio.playClick();
    els.progressModal.classList.add('hidden');
  }

  function bindEvents() {
    // Login form & auto-formatting
    els.loginForm.addEventListener('submit', handleLoginSubmit);
    els.inputAadhaar.addEventListener('input', () => {
      const formatted = DB.formatAadhaarInput(els.inputAadhaar.value);
      els.inputAadhaar.value = formatted;
      showLoginError('');
    });
    els.btnChangeAadhaar.addEventListener('click', () => {
      Audio.playClick();
      resetLoginForm(false);
      els.inputAadhaar.focus();
    });

    // Profile bar & Progress modal
    els.btnOpenProgress.addEventListener('click', openProgressModal);
    els.btnLogout.addEventListener('click', handleLogout);
    els.btnCloseProgress.addEventListener('click', closeProgressModal);
    els.btnProgressDone.addEventListener('click', closeProgressModal);
    els.btnExportCsv.addEventListener('click', () => {
      Audio.playClick();
      const user = Storage.getActiveUser();
      if (!user) return;
      DB.exportUserLogsCSV(user, state.cachedLogs);
      showCheer('रिपोर्ट डाउनलोड झाला! 📥');
    });
    // Mode selector pills on Home
    els.modePills.querySelectorAll('.mode-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        Audio.unlock();
        Audio.playClick();
        state.mode = btn.dataset.mode;
        Storage.setMode(state.mode);
        els.modePills.querySelectorAll('.mode-pill').forEach((p) => {
          p.classList.toggle('selected', p.dataset.mode === state.mode);
        });
      });
    });

    // Parent/Teacher unlock-all toggle
    els.btnParentUnlock.addEventListener('click', () => {
      Audio.unlock();
      Audio.playClick();
      const next = !Storage.getState().unlockedAll;
      Storage.setUnlockedAll(next);
      syncToggleButtons();
      renderHomeMenu();
      showCheer(next ? 'सर्व स्तर अनलॉक झाले! 🔓' : 'सामान्य मोड सुरू 🔒');
    });

    els.btnHomeMute.addEventListener('click', toggleMute);
    els.btnHomeMusic.addEventListener('click', toggleBackgroundMusic);
    els.btnHomeTapMode.addEventListener('click', toggleTapMode);

    document.querySelectorAll('.btn-game-mute').forEach((b) => b.addEventListener('click', toggleMute));
    document.querySelectorAll('.btn-game-tapmode').forEach((b) => b.addEventListener('click', toggleTapMode));
    document.querySelectorAll('.btn-game-pause').forEach((b) => b.addEventListener('click', togglePause));
    document.querySelectorAll('.btn-game-home').forEach((b) => b.addEventListener('click', goHome));

    // Clicking mic badge also toggles Mic/Tap mode conveniently
    [els.riverMicBadge, els.balloonMicBadge].forEach((badge) => {
      badge.addEventListener('click', toggleTapMode);
    });

    els.btnPlay.addEventListener('click', () => {
      startBackgroundMusic();
      startGame(state.selectedSectionId, state.selectedLevel);
    });

    els.btnRetry.addEventListener('click', () => startGame(state.selectedSectionId, state.selectedLevel));
    els.btnGameoverHome.addEventListener('click', goHome);

    els.btnNextLevel.addEventListener('click', () => {
      const nextLvl = Math.min(5, state.levelCfg.level + 1);
      startGame(state.section.id, nextLvl);
    });
    els.btnVictoryReplay.addEventListener('click', () => startGame(state.section.id, state.levelCfg.level));
    els.btnVictoryHome.addEventListener('click', goHome);

    els.btnResume.addEventListener('click', togglePause);
    els.btnPauseRestart.addEventListener('click', () => startGame(state.section.id, state.levelCfg.level));
    els.btnPauseHome.addEventListener('click', goHome);

    // Keyboard shortcuts (Escape / Space to pause, M to mute)
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && (state.screen === 'river' || state.screen === 'balloon')) {
        togglePause();
      } else if (e.key.toLowerCase() === 'm') {
        toggleMute();
      }
    });
  }

  /* ----------------------------------------------------------------
     MANDATORY MICROPHONE PERMISSION GATE
  ---------------------------------------------------------------- */
  const MIC_GATE_COPY = {
    insecure: {
      title: 'सुरक्षित कनेक्शन आवश्यक आहे (HTTPS / localhost)',
      message: 'ब्राउझर फक्त HTTPS किंवा localhost वरच मायक्रोफोनची परवानगी देतो. असुरक्षित HTTP पेजवर माईक चालू होत नाही.',
      steps: `
        <ol>
          <li>कृपया हा गेम <strong>https://bittuchi-jangal-safari.pages.dev/</strong> किंवा <strong>localhost</strong> वर उघडा.</li>
          <li>पेज उघडल्यावर मायक्रोफोनला <strong>Allow</strong> करा.</li>
        </ol>
        <div class="mic-hi-note">हिंदी: ब्राउज़र केवल HTTPS या localhost पर ही माइक्रोफोन की अनुमति देता है। कृपया सही HTTPS लिंक पर खोलें।</div>`
    },
    unsupported: {
      title: 'हा ब्राउझर मायक्रोफोन सपोर्ट करत नाही',
      message: 'तुमच्या सध्याच्या ब्राउझरमध्ये मायक्रोफोन परवानगी API (getUserMedia) उपलब्ध नाही.',
      steps: `
        <ol>
          <li>कृपया <strong>Google Chrome</strong> किंवा <strong>Microsoft Edge</strong> चे नवीन व्हर्जन वापरा.</li>
          <li>त्यानंतर हा गेम पुन्हा उघडून मायक्रोफोनला <strong>Allow</strong> करा.</li>
        </ol>
        <div class="mic-hi-note">हिंदी: कृपया Google Chrome या Microsoft Edge के नवीनतम वर्जन में यह गेम खोलें और माइक्रोफोन को Allow करें।</div>`
    },
    denied: {
      title: 'मायक्रोफोन परवानगी आवश्यक आहे',
      message: 'मायक्रोफोनशिवाय हा गेम सुरू करता येत नाही. कृपया Chrome किंवा Edge सेटिंग्जमधून मायक्रोफोनला परवानगी द्या.',
      steps: `
        <ol>
          <li>वरच्या Address Bar मधील <strong>🔒 लॉक / Tune आयकॉन</strong> वर क्लिक करा.</li>
          <li><strong>Microphone (मायक्रोफोन)</strong> समोर <strong>Allow (परवानगी द्या)</strong> निवडा.</li>
          <li>खालील <strong>पुन्हा प्रयत्न करा (Try Again)</strong> बटण दाबा (किंवा पेज Refresh करा).</li>
        </ol>
        <div class="mic-hi-note">हिंदी: Address Bar के लॉक/सेटिंग आइकॉन पर क्लिक करें → Microphone को Allow करें → "Try Again" दबाएं।</div>`
    },
    missing: {
      title: 'मायक्रोफोन जोडलेला नाही',
      message: 'तुमच्या डिव्हाइसवर कोणताही कार्यरत मायक्रोफोन सापडला नाही.',
      steps: `
        <ol>
          <li>कृपया माईक किंवा हेडफोन व्यवस्थित जोडा.</li>
          <li>Windows/System Settings मध्ये मायक्रोफोन चालू असल्याची खात्री करा.</li>
          <li>नंतर <strong>पुन्हा प्रयत्न करा (Try Again)</strong> दाबा.</li>
        </ol>
        <div class="mic-hi-note">हिंदी: कृपया माइक्रोफोन/हेडफोन कनेक्ट करें और सिस्टम सेटिंग्स में उसे चालू करके "Try Again" दबाएं।</div>`
    },
    busy: {
      title: 'मायक्रोफोन उपलब्ध नाही',
      message: 'मायक्रोफोन दुसरे अ‍ॅप वापरत आहे किंवा सध्या सुरू होत नाही.',
      steps: `
        <ol>
          <li>कॉल, रेकॉर्डर किंवा माईक वापरणारे इतर टॅब/अ‍ॅप्स बंद करा.</li>
          <li>त्यानंतर <strong>पुन्हा प्रयत्न करा (Try Again)</strong> दाबा.</li>
        </ol>
        <div class="mic-hi-note">हिंदी: माइक्रोफोन उपयोग कर रहे अन्य ऐप/टैब बंद करें और फिर "Try Again" दबाएं।</div>`
    }
  };

  function showMicGateChecking() {
    els.micGateLoading.classList.remove('hidden');
    els.micGateCard.classList.add('hidden');
    showScreen('micGate');
  }

  function showMicGateBlocked(reason) {
    const info = MIC_GATE_COPY[reason] || MIC_GATE_COPY.denied;
    els.micGateTitle.textContent = info.title;
    els.micGateMessage.textContent = info.message;
    els.micGateSteps.innerHTML = info.steps;
    els.micGateLoading.classList.add('hidden');
    els.micGateCard.classList.remove('hidden');
    els.btnMicRetry.disabled = false;
    els.btnMicRetry.innerHTML = '<span>पुन्हा प्रयत्न करा (Try Again)</span>';
    showScreen('micGate');
  }

  function classifyMicError(err) {
    const name = String(err?.name || '');
    if (name === 'NotFoundError' || name === 'DevicesNotFoundError') return 'missing';
    if (name === 'NotReadableError' || name === 'TrackStartError' || name === 'AbortError') return 'busy';
    if (name === 'SecurityError') return window.isSecureContext ? 'denied' : 'insecure';
    if (name === 'NotAllowedError' || name === 'PermissionDeniedError') return 'denied';
    return 'denied';
  }

  async function requestMicrophoneGate(fromRetry = false) {
    if (state.micCheckInFlight) return false;
    state.micCheckInFlight = true;

    if (fromRetry) {
      els.btnMicRetry.disabled = true;
      els.btnMicRetry.innerHTML = '<span>तपासत आहे...</span>';
    } else {
      showMicGateChecking();
    }

    try {
      if (!window.isSecureContext) {
        state.micGranted = false;
        showMicGateBlocked('insecure');
        return false;
      }

      if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
        state.micGranted = false;
        showMicGateBlocked('unsupported');
        return false;
      }

      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: { autoGainControl: true, noiseSuppression: true, echoCancellation: true, channelCount: 1 }
        });
      } catch {
        // Older devices may reject one of the optional audio processing constraints.
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      }
      try {
        // Stop temporary permission-check tracks immediately — no audio is recorded or stored
        stream.getTracks().forEach((track) => track.stop());
      } catch {}

      state.micGranted = true;
      // Ensure voice mode is active when entering after mic permission grant (no auto bypass)
      state.tapMode = false;
      Storage.setTapMode(false);
      await bootAuthorizedApp();
      return true;
    } catch (err) {
      state.micGranted = false;
      showMicGateBlocked(classifyMicError(err));
      return false;
    } finally {
      state.micCheckInFlight = false;
    }
  }

  /* ----------------------------------------------------------------
     BOOTSTRAP
  ---------------------------------------------------------------- */
  async function bootAuthorizedApp() {
    if (state.appBooted) {
      syncToggleButtons();
      // If we returned from a mid-game permission loss, return safely to login or home
      if (Storage.getActiveUser()) {
        renderHomeMenu();
        showScreen('home');
      } else {
        resetLoginForm(true);
        showScreen('login');
      }
      return;
    }

    state.appBooted = true;
    syncToggleButtons();

    await DB.init();
    curriculum = await loadCurriculum();

    // Auto-restore logged-in user strictly from hashed session (never raw ID!)
    const session = DB.getActiveSession();
    if (session && session.id_hash) {
      const user = await DB.getUserByHash(session.id_hash);
      if (user) {
        Storage.loadUser(user);
        updateProfileBar();
        renderHomeMenu();
        showScreen('home');
        return;
      }
      DB.clearActiveSession();
    }

    resetLoginForm(true);
    showScreen('login');
  }

  function init() {
    Audio.setMuted(state.muted);
    els.jungleMusic.addEventListener('play', syncBackgroundMusicButton);
    els.jungleMusic.addEventListener('pause', syncBackgroundMusicButton);
    syncBackgroundMusicButton();
    injectStaticArtwork();
    wireSpeechCallbacks();
    bindEvents();
    els.btnMicRetry.addEventListener('click', () => {
      Audio.unlock();
      Audio.playClick();
      requestMicrophoneGate(true);
    });

    // Check/request microphone access exactly once on every page load or refresh
    requestMicrophoneGate(false);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
