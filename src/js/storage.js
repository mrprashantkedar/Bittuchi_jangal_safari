/**
 * Strict Per-User Progress Bridge for "बिट्टूची जंगल सफारी" (Bittu chi Jangal Safari)
 *
 * - Device/UI preferences (muted, tapMode, mode, unlockedAll) stay in localStorage.
 * - ALL child progress (unlockedLevels, starsBySectionAndLevel, highScores)
 *   is isolated per logged-in Aadhaar user in BittuSafariDB (IndexedDB).
 * - Logging out immediately clears in-memory progress so User B never sees User A's data.
 */
(function () {
  const PREFS_KEY = 'bittu_safari_prefs_v1';

  const DEFAULT_PREFS = {
    unlockedAll: false,
    muted: false,
    tapMode: false,
    mode: 'mixed', // 'mixed' | 'boats' | 'balloons'
    lastSectionId: 'mulakshare',
    lastLevel: 1
  };

  function loadPrefs() {
    try {
      const raw = localStorage.getItem(PREFS_KEY);
      if (!raw) return { ...DEFAULT_PREFS };
      return { ...DEFAULT_PREFS, ...JSON.parse(raw) };
    } catch {
      return { ...DEFAULT_PREFS };
    }
  }

  function savePrefs() {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch {}
  }

  function emptyProgress() {
    return {
      unlockedLevels: {},
      starsBySectionAndLevel: {},
      highScores: {}
    };
  }

  let prefs = loadPrefs();
  let activeUser = null; // Loaded strictly from BittuSafariDB on login

  function ensureSectionMaps(sectionId) {
    if (!activeUser) return null;
    if (!activeUser.progress) activeUser.progress = emptyProgress();
    const p = activeUser.progress;
    if (!p.starsBySectionAndLevel[sectionId]) p.starsBySectionAndLevel[sectionId] = {};
    if (!p.highScores[sectionId]) p.highScores[sectionId] = {};
    if (!p.unlockedLevels[sectionId]) p.unlockedLevels[sectionId] = 1;
    return p;
  }

  const JVSStorage = {
    getState() {
      return prefs;
    },

    getActiveUser() {
      return activeUser;
    },

    loadUser(userRecord) {
      if (!userRecord) {
        activeUser = null;
        return;
      }
      activeUser = {
        ...userRecord,
        progress: userRecord.progress
          ? JSON.parse(JSON.stringify(userRecord.progress))
          : emptyProgress()
      };
    },

    clearUser() {
      activeUser = null;
    },

    getUnlockedLevel(sectionId) {
      if (prefs.unlockedAll) return 5;
      const p = ensureSectionMaps(sectionId);
      if (!p) return 1;
      return Math.max(1, Math.min(5, Number(p.unlockedLevels[sectionId] || 1)));
    },

    isLevelUnlocked(sectionId, level) {
      if (prefs.unlockedAll) return true;
      return level <= this.getUnlockedLevel(sectionId);
    },

    getStars(sectionId, level) {
      const p = ensureSectionMaps(sectionId);
      if (!p) return 0;
      return Number(p.starsBySectionAndLevel[sectionId][String(level)] || 0);
    },

    getHighScore(sectionId, level) {
      const p = ensureSectionMaps(sectionId);
      if (!p) return 0;
      return Number(p.highScores[sectionId][String(level)] || 0);
    },

    getSectionTotalStars(sectionId) {
      const p = ensureSectionMaps(sectionId);
      if (!p) return 0;
      let total = 0;
      for (let i = 1; i <= 5; i++) {
        total += Number(p.starsBySectionAndLevel[sectionId][String(i)] || 0);
      }
      return total;
    },

    async recordLevelResult(sectionId, level, score, stars) {
      if (!activeUser) return null;
      const p = ensureSectionMaps(sectionId);
      const key = String(level);
      if (score > Number(p.highScores[sectionId][key] || 0)) {
        p.highScores[sectionId][key] = score;
      }
      if (stars > Number(p.starsBySectionAndLevel[sectionId][key] || 0)) {
        p.starsBySectionAndLevel[sectionId][key] = stars;
      }
      if (stars >= 1 && level < 5 && Number(p.unlockedLevels[sectionId] || 1) < level + 1) {
        p.unlockedLevels[sectionId] = level + 1;
      }

      if (window.BittuDB) {
        const updated = await window.BittuDB.updateUserProgress(
          activeUser.id_hash || activeUser.aadhaarNumber,
          sectionId,
          level,
          score,
          stars
        );
        if (updated) {
          this.loadUser(updated);
        }
      }
      return activeUser;
    },

    setUnlockedAll(flag) {
      prefs.unlockedAll = Boolean(flag);
      savePrefs();
    },

    setMuted(flag) {
      prefs.muted = Boolean(flag);
      savePrefs();
    },

    setTapMode(flag) {
      prefs.tapMode = Boolean(flag);
      savePrefs();
    },

    setMode(mode) {
      if (mode === 'mixed' || mode === 'boats' || mode === 'balloons') {
        prefs.mode = mode;
        savePrefs();
      }
    },

    setLastSelection(sectionId, level) {
      prefs.lastSectionId = sectionId;
      prefs.lastLevel = level;
      savePrefs();
    }
  };

  window.JVSStorage = JVSStorage;
})();
