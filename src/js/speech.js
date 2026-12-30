/**
 * Marathi Voice Recognition Engine (mr-IN) using Web Speech API
 * Features:
 * - continuous + interimResults for fast, low-latency response
 * - Smart phonetic & akshar normalization for single letters, barakhadi,
 *   simple/conjunct words, and sentences
 * - Multi-alternative matching + rolling transcript buffer for sentences
 * - Graceful Tap Mode fallback when mic is unavailable or denied
 */
(function () {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition || null;

  // Common ASR mis-transcriptions for Marathi single letters (including Roman fallback)
  const LETTER_ALIASES = {
    'अ': ['अ', 'अं', 'अः', 'अननस', 'a', 'uh'],
    'आ': ['आ', 'आंबा', 'aa', 'aaa'],
    'इ': ['इ', 'ई', 'इमारत', 'i', 'e'],
    'ई': ['ई', 'इ', 'ईडलिंबू', 'ee', 'ii'],
    'उ': ['उ', 'ऊ', 'उंदीर', 'u', 'oo'],
    'ऊ': ['ऊ', 'उ', 'ऊस', 'oo', 'uu'],
    'ऋ': ['ऋ', 'रु', 'रू', 'री', 'रि', 'ऋषी', 'ru', 'ri'],
    'ए': ['ए', 'ऐ', 'एडका', 'ae', 'ye', 'e'],
    'ऐ': ['ऐ', 'ए', 'आय', 'ऐरण', 'ai'],
    'ओ': ['ओ', 'औ', 'ओझे', 'o', 'oh'],
    'औ': ['औ', 'अव', 'ओ', 'औषध', 'au', 'ow'],
    'अं': ['अं', 'अम', 'अन', 'अंग', 'अंगठी', 'am', 'an', 'ang'],
    'अः': ['अः', 'अह', 'अहा', 'आहा', 'aha', 'ah'],
    'क': ['क', 'का', 'कर', 'कमळ', 'कप', 'ka', 'k'],
    'ख': ['ख', 'खा', 'खडू', 'kha', 'kh'],
    'ग': ['ग', 'गा', 'गवत', 'ga', 'g'],
    'घ': ['घ', 'घा', 'घर', 'gha', 'gh'],
    'ङ': ['ङ', 'ड', 'अंग', 'न', 'ण', 'ng'],
    'च': ['च', 'चा', 'चमचा', 'cha', 'ch'],
    'छ': ['छ', 'छा', 'छत्री', 'chha', 'chh'],
    'ज': ['ज', 'जा', 'जहाज', 'ja', 'j'],
    'झ': ['झ', 'झा', 'झबले', 'jha', 'jh', 'za'],
    'ञ': ['ञ', 'न', 'य', 'न्य', 'nya'],
    'ट': ['ट', 'टा', 'टमाटा', 'ta', 't'],
    'ठ': ['ठ', 'ठा', 'ठसा', 'tha', 'th'],
    'ड': ['ड', 'डा', 'डमरू', 'da', 'd'],
    'ढ': ['ढ', 'ढा', 'ढग', 'dha', 'dh'],
    'ण': ['ण', 'णा', 'न', 'ना', 'बाण', 'na'],
    'त': ['त', 'ता', 'तलवार', 'ta', 't'],
    'थ': ['थ', 'था', 'थवा', 'tha', 'th'],
    'द': ['द', 'दा', 'दरवाजा', 'da', 'd'],
    'ध': ['ध', 'धा', 'धनुष्य', 'dha', 'dh'],
    'न': ['न', 'ना', 'नळ', 'नल', 'na', 'n'],
    'प': ['प', 'पा', 'पतंग', 'pa', 'p'],
    'फ': ['फ', 'फा', 'फळ', 'फल', 'pha', 'fa', 'f'],
    'ब': ['ब', 'बा', 'बदक', 'ba', 'b'],
    'भ': ['भ', 'भा', 'भटजी', 'bha', 'bh'],
    'म': ['म', 'मा', 'मगर', 'मम्मी', 'ma', 'm'],
    'य': ['य', 'या', 'यज्ञ', 'ये', 'ya', 'y'],
    'र': ['र', 'रा', 'रथ', 'रम', 'ra', 'r'],
    'ल': ['ल', 'ला', 'लसूण', 'ळ', 'la', 'l'],
    'व': ['व', 'वा', 'वजन', 'va', 'wa', 'v'],
    'श': ['श', 'शा', 'ष', 'स', 'शहामृग', 'sha', 'sh'],
    'ष': ['ष', 'षा', 'श', 'स', 'षटकोन', 'sha', 'sh'],
    'स': ['स', 'सा', 'ससा', 'sa', 's'],
    'ह': ['ह', 'हा', 'हत्ती', 'ha', 'h'],
    'ळ': ['ळ', 'ळा', 'ल', 'ला', 'कमळ', 'la'],
    'क्ष': ['क्ष', 'क्षा', 'कश', 'क्षत्रिय', 'ksha', 'xa'],
    'ज्ञ': ['ज्ञ', 'ज्ञा', 'ग्न्य', 'दन्य', 'ग्य', 'न्या', 'ज्ञानेश्वर', 'dnya', 'gya', 'jna']
  };

  // Vowel sign normalization (forgiving for short/long pairs ASR swaps)
  function normalizeBase(text) {
    if (!text) return '';
    return String(text)
      .normalize('NFC')
      .toLowerCase()
      .replace(/[।.,!?;:'"()\-–—_…/\\]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function normalizeLoose(text) {
    return normalizeBase(text)
      .replace(/\u0901/g, '\u0902') // chandrabindu -> anusvara
      .replace(/\u093F/g, '\u0940') // short i matra -> long ii
      .replace(/\u0941/g, '\u0942') // short u matra -> long uu
      .replace(/\u0907/g, '\u0908') // इ -> ई
      .replace(/\u0909/g, '\u090A') // उ -> ऊ
      .replace(/ळ/g, 'ल')
      .replace(/ण/g, 'न')
      .replace(/ष/g, 'श')
      .replace(/ॅ/g, 'े')
      .replace(/ॉ/g, 'ो')
      .replace(/ृ/g, 'रु')
      .replace(/्\u200d/g, '्')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function stripTrailingMatra(syllable) {
    // Remove vowel signs / anusvara / visarga to get base consonant cluster
    return syllable.replace(/[\u093E-\u094C\u0902\u0903\u0901\u0945\u0949]/g, '');
  }

  function levenshtein(a, b) {
    const m = a.length;
    const n = b.length;
    if (m === 0) return n;
    if (n === 0) return m;
    const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
    for (let i = 0; i <= m; i++) dp[i][0] = i;
    for (let j = 0; j <= n; j++) dp[0][j] = j;
    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
      }
    }
    return dp[m][n];
  }

  function getFirstGrapheme(word) {
    // Extract first Marathi akshar (consonant + halant conjuncts + vowel matra)
    if (!word) return '';
    const m = word.match(/^(?:[\u0915-\u0939\u0958-\u095F]\u094D)*[\u0904-\u0939\u0958-\u0961][\u093E-\u094F\u0901-\u0903]*/);
    return m ? m[0] : word[0];
  }

  function isMatch(targetText, spokenText, matchMode) {
    const cleanTarget = normalizeBase(targetText);
    const cleanSpoken = normalizeBase(spokenText);
    if (!cleanTarget || !cleanSpoken) return false;

    const spokenWords = cleanSpoken.split(' ').filter(Boolean);
    const looseTarget = normalizeLoose(cleanTarget);
    const looseSpoken = normalizeLoose(cleanSpoken);
    const looseWords = looseSpoken.split(' ').filter(Boolean);

    if (matchMode === 'letter') {
      const targetBase = stripTrailingMatra(cleanTarget);
      const aliases = LETTER_ALIASES[cleanTarget] || [cleanTarget];

      for (const word of spokenWords) {
        const lWord = normalizeLoose(word);
        if (word === cleanTarget || lWord === looseTarget) return true;
        if (aliases.includes(word) || aliases.includes(lWord)) return true;

        const firstAkshar = getFirstGrapheme(word);
        const firstBase = stripTrailingMatra(firstAkshar);
        if (firstAkshar === cleanTarget || (targetBase && firstBase === targetBase)) return true;
        if (normalizeLoose(firstBase) === normalizeLoose(targetBase) && targetBase.length > 0) return true;
      }

      // Check visarga/anusvara phonetic equivalents
      if (cleanTarget === 'अः' && /(अह|आह|अहा|aha)/.test(cleanSpoken)) return true;
      if (cleanTarget === 'अं' && /(अम|अन|अंग|am|an)/.test(cleanSpoken)) return true;
      return false;
    }

    if (matchMode === 'syllable') {
      // Barakhadi: match vowel-normalized syllable closely!
      const looseNoSpace = looseTarget.replace(/\s+/g, '');
      const isVisarga = cleanTarget.endsWith('ः');
      const isAnusvara = cleanTarget.endsWith('ं');
      const baseC = stripTrailingMatra(cleanTarget);

      for (let i = 0; i < spokenWords.length; i++) {
        const w = spokenWords[i];
        const lw = looseWords[i];

        if (w === cleanTarget || lw === looseNoSpace) return true;
        // Start of a longer word containing this exact barakhadi syllable (e.g. "का" -> "काम"/"काय")
        if (lw.startsWith(looseNoSpace) && looseNoSpace.length >= 2) return true;
        if (w.startsWith(cleanTarget) && cleanTarget.length >= 2) return true;

        // Special handling for कं / कः
        if (isAnusvara && (w === baseC + 'म' || w === baseC + 'न' || w === baseC + 'ंग' || lw.startsWith(baseC + 'ं'))) return true;
        if (isVisarga && (w === baseC + 'ह' || w === baseC + 'हा' || w === baseC + 'अह' || lw.startsWith(baseC + 'ह'))) return true;

        // Handle short/long base syllable matches with single vowel
        if (cleanTarget.length === 1 && w === cleanTarget) return true;
      }
      return false;
    }

    if (matchMode === 'word') {
      const targetCompact = looseTarget.replace(/\s+/g, '');
      const spokenCompact = looseSpoken.replace(/\s+/g, '');

      if (spokenCompact.includes(targetCompact)) return true;

      for (const lw of looseWords) {
        if (lw === targetCompact) return true;
        if (targetCompact.length >= 4 && Math.abs(lw.length - targetCompact.length) <= 1) {
          if (levenshtein(lw, targetCompact) <= 1) return true;
        }
        // Slight prefix/suffix tolerance for long Marathi words
        if (targetCompact.length >= 5 && lw.length >= targetCompact.length - 1) {
          if (levenshtein(lw, targetCompact) <= 2) return true;
        }
      }
      // Check joined adjacent pairs (e.g. "कार खाना" -> "कारखाना")
      for (let i = 0; i < looseWords.length - 1; i++) {
        const pair = looseWords[i] + looseWords[i + 1];
        if (pair === targetCompact || (targetCompact.length >= 4 && levenshtein(pair, targetCompact) <= 1)) {
          return true;
        }
      }
      return false;
    }

    if (matchMode === 'sentence') {
      const tWords = looseTarget.split(' ').filter(Boolean);
      if (tWords.length === 0) return false;
      if (looseSpoken.includes(looseTarget)) return true;

      let matched = 0;
      for (const tw of tWords) {
        const found = looseWords.some(
          (sw) => sw === tw || (tw.length >= 3 && Math.abs(sw.length - tw.length) <= 1 && levenshtein(sw, tw) <= 1)
        );
        if (found) matched++;
      }
      const ratio = matched / tWords.length;
      if (tWords.length <= 2) return matched === tWords.length;
      return ratio >= 0.7;
    }

    return looseSpoken.includes(looseTarget);
  }

  class SpeechEngine {
    constructor() {
      this.supported = Boolean(SpeechRecognition);
      this.recognition = null;
      this.active = false;
      this.listening = false;
      this.permissionDenied = false;
      this.lastTranscript = '';
      this.buffer = []; // [{ text, ts }]
      this.onTranscript = null;
      this.onStatus = null;
      this.onAlternatives = null;
      this._restartTimer = null;
      // Hindi is available in more Chromium speech stacks and accepts Devanagari Marathi
      // pronunciation; rotate back to Marathi when Hindi yields no speech.
      this.currentLocale = 'hi-IN';
      this.quietResultCount = 0;
      this.restartDelay = 180;
      this.processLocally = false;
      this.preparing = false;
    }

    _emitStatus(status, detail) {
      if (typeof this.onStatus === 'function') {
        this.onStatus(status, detail || '');
      }
    }

    _pushBuffer(text) {
      const now = Date.now();
      this.buffer.push({ text, ts: now });
      this.buffer = this.buffer.filter((entry) => now - entry.ts < 4500);
    }

    getBufferedTranscript() {
      const now = Date.now();
      this.buffer = this.buffer.filter((entry) => now - entry.ts < 4500);
      return this.buffer.map((e) => e.text).join(' ').trim();
    }

    clearBuffer() {
      this.buffer = [];
    }

    start() {
      if (!this.supported) {
        this._emitStatus('unsupported', 'ब्राउझरमध्ये माईक सपोर्ट नाही');
        return false;
      }
      if (this.active) return true;

      this.active = true;
      this.permissionDenied = false;
      this._prepareAndStart();
      return true;
    }

    async _prepareAndStart() {
      if (!this.active || this.preparing) return;
      this.preparing = true;
      this.processLocally = false;

      // Prefer a browser-installed Hindi model when available. This avoids the remote
      // recognition service that was returning a network error on the live page.
      if (typeof SpeechRecognition.available === 'function' && typeof SpeechRecognition.install === 'function') {
        try {
          const options = { langs: ['hi-IN'], processLocally: true, quality: 'command' };
          const availability = await SpeechRecognition.available(options);
          if (availability === 'available') {
            this.processLocally = true;
          } else if (availability === 'downloadable' || availability === 'downloading') {
            this._emitStatus('preparing', 'ऑफलाइन आवाज ओळख तयार करत आहे...');
            this.processLocally = await SpeechRecognition.install(options);
          }
        } catch {
          // Older Chrome/Edge versions lack on-device packs; keep the remote fallback.
        }
      }

      this.preparing = false;
      if (!this.active) return;
      this._initAndStart();
    }

    _initAndStart() {
      if (!this.active) return;
      try {
        if (this.recognition) {
          try {
            this.recognition.onresult = null;
            this.recognition.onerror = null;
            this.recognition.onend = null;
            this.recognition.stop();
          } catch {}
        }

        const rec = new SpeechRecognition();
        // Chrome's speech service sometimes returns no Marathi hypotheses in a noisy room.
        // Hindi understands Devanagari and Marathi pronunciation reasonably well, so retry
        // quietly in that locale after repeated empty captures, then rotate back as needed.
        rec.lang = this.currentLocale;
        if ('processLocally' in rec) rec.processLocally = this.processLocally;
        rec.continuous = true;
        rec.interimResults = true;
        rec.maxAlternatives = 8;

        rec.onstart = () => {
          this.listening = true;
          this.restartDelay = 180;
          this._emitStatus('listening', this.processLocally
            ? 'ऑफलाइन आवाज ऐकत आहे...'
            : this.currentLocale === 'mr-IN' ? 'मराठी आवाज ऐकत आहे...' : 'हिंदी आवाज ऐकत आहे...');
        };

        rec.onresult = (event) => {
          this.quietResultCount = 0;
          const allAlts = [];
          let latestDisplay = '';

          for (let i = event.resultIndex; i < event.results.length; i++) {
            const res = event.results[i];
            for (let j = 0; j < res.length; j++) {
              const txt = (res[j].transcript || '').trim();
              if (txt) {
                allAlts.push(txt);
                if (j === 0) latestDisplay = txt;
              }
            }
          }

          if (latestDisplay) {
            this.lastTranscript = latestDisplay;
            this._pushBuffer(latestDisplay);
            if (typeof this.onTranscript === 'function') {
              this.onTranscript(latestDisplay);
            }
          }

          if (allAlts.length > 0 && typeof this.onAlternatives === 'function') {
            this.onAlternatives(allAlts, this.getBufferedTranscript());
          }
        };

        rec.onerror = (event) => {
          if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
            this.permissionDenied = true;
            this.active = false;
            this.listening = false;
            this._emitStatus('denied', 'माईक परवानगी नाकारली');
            return;
          }
          if (event.error === 'no-speech' || event.error === 'aborted') {
            if (event.error === 'no-speech') {
              this.quietResultCount++;
              const threshold = this.processLocally ? Number.POSITIVE_INFINITY : 3;
              if (this.quietResultCount >= threshold) {
                this.currentLocale = this.currentLocale === 'mr-IN' ? 'hi-IN' : 'mr-IN';
                this.quietResultCount = 0;
              }
            }
            return;
          }
          if (event.error === 'language-not-supported') {
            this.currentLocale = this.currentLocale === 'mr-IN' ? 'hi-IN' : 'mr-IN';
            this.quietResultCount = 0;
            this._emitStatus('fallback', this.currentLocale === 'hi-IN'
              ? 'मराठी सेवा उपलब्ध नाही; हिंदी आवाज ओळख वापरतोय...'
              : 'हिंदी सेवा उपलब्ध नाही; मराठी आवाज ओळख पुन्हा वापरतोय...');
            return;
          }
          if (event.error === 'audio-capture') {
            this.active = false;
            this._emitStatus('error', 'माईक सुरू नाही. Chrome मध्ये योग्य माईक निवडा आणि पुन्हा प्रयत्न करा.');
            return;
          }
          if (event.error === 'network') {
            this.restartDelay = 2000;
            this._emitStatus('error', 'आवाज ओळख सेवेसाठी इंटरनेट तपासा.');
            return;
          }
          if (event.error === 'service-not-allowed') {
            this.active = false;
            this._emitStatus('error', 'Chrome ची voice recognition सेवा उपलब्ध नाही. Chrome update करून पुन्हा उघडा.');
            return;
          }
          this._emitStatus('error', `माईक त्रुटी: ${event.error || 'अज्ञात त्रुटी'}`);
        };

        rec.onend = () => {
          this.listening = false;
          if (this.active && !this.permissionDenied) {
            clearTimeout(this._restartTimer);
            this._restartTimer = setTimeout(() => {
              this._initAndStart();
            }, this.restartDelay);
          } else {
            this._emitStatus('stopped', 'बंद');
          }
        };

        this.recognition = rec;
        rec.start();
      } catch (err) {
        this._emitStatus('error', 'माईक सुरू होत नाही');
      }
    }

    stop() {
      this.active = false;
      this.listening = false;
      clearTimeout(this._restartTimer);
      if (this.recognition) {
        try {
          this.recognition.onresult = null;
          this.recognition.onerror = null;
          this.recognition.onend = null;
          this.recognition.stop();
        } catch {}
        this.recognition = null;
      }
      this._emitStatus('stopped', 'बंद');
    }

    matchItem(targetText, alternatives, bufferedTranscript, matchMode) {
      for (const alt of alternatives) {
        if (isMatch(targetText, alt, matchMode)) return true;
      }
      if (bufferedTranscript && matchMode === 'sentence') {
        if (isMatch(targetText, bufferedTranscript, matchMode)) return true;
      }
      return false;
    }
  }

  window.JVSSpeech = {
    SpeechEngine,
    isSupported: Boolean(SpeechRecognition),
    isMatch,
    normalizeBase,
    normalizeLoose
  };
})();
