/**
 * Web Audio API synthesized sound effects for बिट्टूची जंगल सफारी
 * Zero external audio files — works offline and never breaks.
 */
(function () {
  let ctx = null;
  let muted = false;

  function ensureCtx() {
    if (muted) return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function noiseBuffer(audioCtx, durationSec) {
    const sampleRate = audioCtx.sampleRate;
    const len = Math.floor(sampleRate * durationSec);
    const buffer = audioCtx.createBuffer(1, len, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  const JVSAudio = {
    setMuted(flag) {
      muted = Boolean(flag);
    },

    isMuted() {
      return muted;
    },

    unlock() {
      ensureCtx();
    },

    playClick() {
      const ac = ensureCtx();
      if (!ac) return;
      const now = ac.currentTime;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(760, now + 0.06);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + 0.09);
    },

    playSplash() {
      const ac = ensureCtx();
      if (!ac) return;
      const now = ac.currentTime;

      // Filtered white noise burst for splash
      const src = ac.createBufferSource();
      src.buffer = noiseBuffer(ac, 0.45);
      const filter = ac.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1400, now);
      filter.frequency.exponentialRampToValueAtTime(420, now + 0.42);
      filter.Q.value = 1.6;
      const gain = ac.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.32, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ac.destination);
      src.start(now);
      src.stop(now + 0.45);

      // Bubbly plop tones
      [340, 480, 620].forEach((freq, idx) => {
        const osc = ac.createOscillator();
        const g = ac.createGain();
        const t = now + idx * 0.06;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.9, t + 0.08);
        g.gain.setValueAtTime(0.12, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
        osc.connect(g);
        g.connect(ac.destination);
        osc.start(t);
        osc.stop(t + 0.12);
      });
    },

    playPop() {
      const ac = ensureCtx();
      if (!ac) return;
      const now = ac.currentTime;

      // Sharp pop impulse
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(680, now);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.09);
      g.gain.setValueAtTime(0.42, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.connect(g);
      g.connect(ac.destination);
      osc.start(now);
      osc.stop(now + 0.11);

      // Snap noise
      const src = ac.createBufferSource();
      src.buffer = noiseBuffer(ac, 0.08);
      const hp = ac.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 1800;
      const ng = ac.createGain();
      ng.gain.setValueAtTime(0.28, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
      src.connect(hp);
      hp.connect(ng);
      ng.connect(ac.destination);
      src.start(now);
      src.stop(now + 0.08);
    },

    playCheer() {
      const ac = ensureCtx();
      if (!ac) return;
      const now = ac.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6
      notes.forEach((freq, idx) => {
        const osc = ac.createOscillator();
        const g = ac.createGain();
        const t = now + idx * 0.065;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(0.16, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
        osc.connect(g);
        g.connect(ac.destination);
        osc.start(t);
        osc.stop(t + 0.3);
      });
    },

    playLadderClunk() {
      const ac = ensureCtx();
      if (!ac) return;
      const now = ac.currentTime;

      // Woody knock
      [190, 145].forEach((freq, idx) => {
        const osc = ac.createOscillator();
        const g = ac.createGain();
        const t = now + idx * 0.12;
        osc.type = 'square';
        osc.frequency.setValueAtTime(freq, t);
        osc.frequency.exponentialRampToValueAtTime(75, t + 0.09);
        const lp = ac.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 500;
        g.gain.setValueAtTime(0.24, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
        osc.connect(lp);
        lp.connect(g);
        g.connect(ac.destination);
        osc.start(t);
        osc.stop(t + 0.12);
      });
    },

    playShutterSlam() {
      const ac = ensureCtx();
      if (!ac) return;
      const now = ac.currentTime;

      // Rolling rattle sound as shutter drops
      for (let i = 0; i < 8; i++) {
        const t = now + i * 0.055;
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(140 + (i % 2) * 35, t);
        osc.frequency.exponentialRampToValueAtTime(60, t + 0.04);
        const bp = ac.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 900;
        bp.Q.value = 2.0;
        g.gain.setValueAtTime(0.14, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
        osc.connect(bp);
        bp.connect(g);
        g.connect(ac.destination);
        osc.start(t);
        osc.stop(t + 0.055);
      }

      // Heavy metallic slam impact
      const slamTime = now + 0.48;
      const src = ac.createBufferSource();
      src.buffer = noiseBuffer(ac, 0.35);
      const lp = ac.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1200, slamTime);
      lp.frequency.exponentialRampToValueAtTime(140, slamTime + 0.32);
      const sg = ac.createGain();
      sg.gain.setValueAtTime(0.5, slamTime);
      sg.gain.exponentialRampToValueAtTime(0.001, slamTime + 0.34);
      src.connect(lp);
      lp.connect(sg);
      sg.connect(ac.destination);
      src.start(slamTime);
      src.stop(slamTime + 0.35);

      const bass = ac.createOscillator();
      const bg = ac.createGain();
      bass.type = 'sine';
      bass.frequency.setValueAtTime(115, slamTime);
      bass.frequency.exponentialRampToValueAtTime(36, slamTime + 0.3);
      bg.gain.setValueAtTime(0.42, slamTime);
      bg.gain.exponentialRampToValueAtTime(0.001, slamTime + 0.32);
      bass.connect(bg);
      bg.connect(ac.destination);
      bass.start(slamTime);
      bass.stop(slamTime + 0.34);
    },

    playMonkeyLaugh() {
      const ac = ensureCtx();
      if (!ac) return;
      const now = ac.currentTime + 0.72;
      // Playful "ooh-ooh-ah-ah-ha!" descending bouncy chirps
      const pattern = [
        [520, 680, 0.09],
        [500, 660, 0.09],
        [720, 480, 0.11],
        [700, 450, 0.11],
        [620, 400, 0.14]
      ];
      let t = now;
      pattern.forEach(([f1, f2, dur]) => {
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f1, t);
        osc.frequency.exponentialRampToValueAtTime(f2, t + dur);
        g.gain.setValueAtTime(0.18, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + dur + 0.02);
        osc.connect(g);
        g.connect(ac.destination);
        osc.start(t);
        osc.stop(t + dur + 0.03);
        t += dur + 0.04;
      });
    },

    playBalloonTransition() {
      const ac = ensureCtx();
      if (!ac) return;
      const now = ac.currentTime;
      const notes = [392, 493.88, 587.33, 783.99, 987.77];
      notes.forEach((f, i) => {
        const osc = ac.createOscillator();
        const g = ac.createGain();
        const t = now + i * 0.075;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.16, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
        osc.connect(g);
        g.connect(ac.destination);
        osc.start(t);
        osc.stop(t + 0.36);
      });
    },

    playVictoryFanfare() {
      const ac = ensureCtx();
      if (!ac) return;
      const now = ac.currentTime;
      const melody = [
        [523.25, 0, 0.14],
        [659.25, 0.14, 0.14],
        [783.99, 0.28, 0.14],
        [1046.5, 0.42, 0.36],
        [783.99, 0.72, 0.14],
        [1046.5, 0.88, 0.55]
      ];
      melody.forEach(([freq, delay, dur]) => {
        const osc = ac.createOscillator();
        const g = ac.createGain();
        const t = now + delay;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(0.19, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + dur);
        osc.connect(g);
        g.connect(ac.destination);
        osc.start(t);
        osc.stop(t + dur + 0.02);
      });
    }
  };

  window.JVSAudio = JVSAudio;
})();
