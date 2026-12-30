/**
 * Reusable <BittuCharacter /> component for "बिट्टूची जंगल सफारी"
 * Supports poses: 'wave' | 'speak' | 'inspect' | 'win' | 'listen' | 'sad'
 * Features:
 * - Preloads all 6 transparent PNGs for zero-flicker instant pose switching
 * - Smooth cross-fade + subtle pop transition (180ms)
 * - Soft dark-green ground contact shadow + overlapping foreground SVG grass blades
 * - Alive CSS micro-animations per pose + golden win sparkle burst
 * - Optional warm cream Marathi comic speech bubble + pulsing mic ring on 'listen'
 */
(function () {
  const BASE_PATH = '/assets/bittu/';
  const POSES = ['wave', 'speak', 'inspect', 'win', 'listen', 'sad'];

  const POSE_URLS = {};
  POSES.forEach((p) => {
    POSE_URLS[p] = `${BASE_PATH}bittu-${p}.png`;
  });

  // Eagerly preload all 6 poses so runtime swaps never flicker
  const preloaded = [];
  function preloadAll() {
    if (preloaded.length > 0) return;
    POSES.forEach((pose) => {
      const img = new Image();
      img.decoding = 'async';
      img.src = POSE_URLS[pose];
      preloaded.push(img);
    });
  }

  function grassTuftSVG() {
    return `
    <svg viewBox="0 0 180 42" class="bittu-fg-grass" aria-hidden="true">
      <!-- Left blade cluster -->
      <path d="M18 40 Q12 18 4 8 Q18 18 24 38 Z" fill="#4f9d26" stroke="#265410" stroke-width="1.2"/>
      <path d="M28 40 Q30 16 40 6 Q38 22 34 40 Z" fill="#70c439" stroke="#265410" stroke-width="1.2"/>
      <!-- Center soft sprigs -->
      <path d="M84 40 Q82 24 76 16 Q88 24 90 40 Z" fill="#5fb02d" stroke="#265410" stroke-width="1"/>
      <path d="M96 40 Q100 22 108 14 Q104 28 102 40 Z" fill="#82d445" stroke="#265410" stroke-width="1"/>
      <!-- Right fern blades -->
      <path d="M148 40 Q146 18 136 8 Q152 20 156 40 Z" fill="#52a328" stroke="#265410" stroke-width="1.2"/>
      <path d="M160 40 Q168 18 176 10 Q172 26 166 40 Z" fill="#7bd141" stroke="#265410" stroke-width="1.2"/>
    </svg>`;
  }

  function sparklesSVG() {
    return `
    <div class="bittu-sparkles" aria-hidden="true">
      <span class="bittu-sp sp1">✦</span>
      <span class="bittu-sp sp2">★</span>
      <span class="bittu-sp sp3">✦</span>
      <span class="bittu-sp sp4">✨</span>
    </div>`;
  }

  class BittuCharacter {
    constructor(container, options = {}) {
      this.container = typeof container === 'string' ? document.querySelector(container) : container;
      this.pose = POSES.includes(options.pose) ? options.pose : 'wave';
      this.speechText = options.speechText || '';
      this.bubbleSide = options.bubbleSide || 'right'; // 'right' | 'left' | 'top'
      this.showMicRing = Boolean(options.showMicRing);
      this.compact = Boolean(options.compact);
      this._revertTimer = null;

      this._render();
    }

    _render() {
      if (!this.container) return;
      this.root = document.createElement('div');
      this.root.className = `bittu-wrap pose-${this.pose} bubble-${this.bubbleSide}${this.compact ? ' bittu-compact' : ''}`;

      // Optional warm cream comic speech bubble
      this.bubbleEl = document.createElement('div');
      this.bubbleEl.className = `bittu-bubble${this.speechText ? '' : ' hidden'}`;
      this.bubbleEl.textContent = this.speechText;
      this.root.appendChild(this.bubbleEl);

      // Pulsing mic halo shown behind Bittu when listening
      this.micRingEl = document.createElement('div');
      this.micRingEl.className = `bittu-mic-ring${this.showMicRing && this.pose === 'listen' ? '' : ' hidden'}`;
      this.root.appendChild(this.micRingEl);

      // Soft dark-green ground contact shadow directly under boots/stump
      const shadow = document.createElement('div');
      shadow.className = 'bittu-ground-shadow';
      this.root.appendChild(shadow);

      // Image stage with dual img slots for smooth cross-fade
      this.stageEl = document.createElement('div');
      this.stageEl.className = 'bittu-img-stage';

      this.imgA = document.createElement('img');
      this.imgA.className = 'bittu-img active';
      this.imgA.src = POSE_URLS[this.pose];
      this.imgA.alt = 'बिट्टू';
      this.imgA.draggable = false;

      this.imgB = document.createElement('img');
      this.imgB.className = 'bittu-img';
      this.imgB.alt = 'बिट्टू';
      this.imgB.draggable = false;

      this.activeImg = this.imgA;
      this.stageEl.appendChild(this.imgA);
      this.stageEl.appendChild(this.imgB);
      this.root.appendChild(this.stageEl);

      // Golden win sparkles
      const spWrap = document.createElement('div');
      spWrap.innerHTML = sparklesSVG();
      this.root.appendChild(spWrap.firstElementChild);

      // Foreground overlapping SVG grass blades (no sticker look!)
      const fgWrap = document.createElement('div');
      fgWrap.innerHTML = grassTuftSVG();
      this.root.appendChild(fgWrap.firstElementChild);

      this.container.innerHTML = '';
      this.container.appendChild(this.root);
    }

    setPose(nextPose, speechText = undefined, tempMs = 0, revertPose = 'listen', revertSpeech = '') {
      if (!this.root || !POSES.includes(nextPose)) return;
      clearTimeout(this._revertTimer);

      if (nextPose !== this.pose) {
        const incoming = this.activeImg === this.imgA ? this.imgB : this.imgA;
        const outgoing = this.activeImg;

        incoming.src = POSE_URLS[nextPose];
        incoming.classList.add('active');
        outgoing.classList.remove('active');
        this.activeImg = incoming;

        this.root.classList.remove(`pose-${this.pose}`, 'bittu-pop');
        this.pose = nextPose;
        void this.root.offsetWidth;
        this.root.classList.add(`pose-${this.pose}`, 'bittu-pop');
        clearTimeout(this._popTimer);
        this._popTimer = setTimeout(() => {
          if (this.root) this.root.classList.remove('bittu-pop');
        }, 210);
      }

      if (speechText !== undefined) {
        this.setSpeech(speechText);
      }

      this.micRingEl.classList.toggle('hidden', !(this.showMicRing && this.pose === 'listen'));

      if (tempMs > 0) {
        this._revertTimer = setTimeout(() => {
          this.setPose(revertPose, revertSpeech);
        }, tempMs);
      }
    }

    setSpeech(text) {
      if (!this.bubbleEl) return;
      this.speechText = text || '';
      if (this.speechText) {
        this.bubbleEl.textContent = this.speechText;
        this.bubbleEl.classList.remove('hidden');
      } else {
        this.bubbleEl.classList.add('hidden');
      }
    }

    setMicRingVisible(visible) {
      this.showMicRing = Boolean(visible);
      if (this.micRingEl) {
        this.micRingEl.classList.toggle('hidden', !(this.showMicRing && this.pose === 'listen'));
      }
    }
  }

  window.BittuCharacter = BittuCharacter;
  window.BittuPreload = preloadAll;
  window.BITTU_POSE_URLS = POSE_URLS;
})();
