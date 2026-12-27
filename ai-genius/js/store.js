/* AI GENIUS · English Doctor — Local Progress Store (100% Free, Zero Login) */
(function () {
  const KEY = 'ai_genius_pwa_v1';

  const DEFAULT_STATE = {
    learnerName: '',
    ageTrack: '12-15',
    theme: 'light',
    fontSize: 'md',
    completedWeeks: [],
    completedTracks: {},      // { "1": ["12-15"] }
    completedCheckpoints: [], // [1, 2, ...]
    masteredWords: [],        // ["w1:0", "w1:1", ...]
    bookmarkedWords: [],      // ["w1:0", ...]
    quizScores: {},           // { "1": { best: 2, total: 2, last: [0, 1] } }
    notes: {},                // { "w1_h0": "...", "w1_q3": "..." }
    portfolio: {},            // { "m1": { title: "", date: "", note: "" } }
    safetyChecked: [],        // [0, 1, ...]
    lastWeek: 1,
    xp: 0,
    streakDays: 0,
    lastActiveDay: '',
    vocabBestStreak: 0,
    mixedQuizRuns: 0,
  };

  function todayStr() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return structuredClone(DEFAULT_STATE);
      const parsed = JSON.parse(raw);
      return { ...structuredClone(DEFAULT_STATE), ...parsed };
    } catch (_) {
      return structuredClone(DEFAULT_STATE);
    }
  }

  let state = load();

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch (_) {
      // Ignore storage quota issues gracefully
    }
  }

  function touchStreak() {
    const t = todayStr();
    if (state.lastActiveDay === t) return;
    if (state.lastActiveDay) {
      const prev = new Date(state.lastActiveDay + 'T00:00:00');
      const now = new Date(t + 'T00:00:00');
      const diff = Math.round((now - prev) / 86400000);
      state.streakDays = diff === 1 ? (state.streakDays || 0) + 1 : 1;
    } else {
      state.streakDays = 1;
    }
    state.lastActiveDay = t;
    save();
  }

  function toggleInArray(arr, val) {
    const idx = arr.indexOf(val);
    if (idx === -1) {
      arr.push(val);
      return true;
    }
    arr.splice(idx, 1);
    return false;
  }

  window.AGStore = {
    get() { return state; },
    setPref(k, v) {
      state[k] = v;
      save();
    },
    setLastWeek(w) {
      state.lastWeek = w;
      touchStreak();
      save();
    },
    toggleWeekDone(w) {
      const added = toggleInArray(state.completedWeeks, Number(w));
      if (added) {
        state.xp = (state.xp || 0) + 25;
        touchStreak();
      } else {
        state.xp = Math.max(0, (state.xp || 0) - 25);
      }
      save();
      return added;
    },
    isWeekDone(w) {
      return state.completedWeeks.includes(Number(w));
    },
    toggleTrackDone(w, track) {
      const k = String(w);
      if (!state.completedTracks[k]) state.completedTracks[k] = [];
      const added = toggleInArray(state.completedTracks[k], track);
      if (added) {
        state.xp = (state.xp || 0) + 10;
        touchStreak();
      }
      save();
      return added;
    },
    isTrackDone(w, track) {
      return (state.completedTracks[String(w)] || []).includes(track);
    },
    toggleCheckpoint(mNum) {
      const added = toggleInArray(state.completedCheckpoints, Number(mNum));
      if (added) {
        state.xp = (state.xp || 0) + 40;
        touchStreak();
      }
      save();
      return added;
    },
    toggleMastered(id) {
      const added = toggleInArray(state.masteredWords, id);
      if (added) {
        state.xp = (state.xp || 0) + 5;
        touchStreak();
      }
      save();
      return added;
    },
    toggleBookmark(id) {
      const added = toggleInArray(state.bookmarkedWords, id);
      save();
      return added;
    },
    recordQuiz(w, score, total, picks) {
      const k = String(w);
      const prev = state.quizScores[k];
      const firstPass = !prev && score > 0;
      const improved = prev && score > prev.best;
      state.quizScores[k] = {
        best: prev ? Math.max(prev.best, score) : score,
        total,
        last: picks,
      };
      if (firstPass) state.xp = (state.xp || 0) + score * 10;
      else if (improved) state.xp = (state.xp || 0) + (score - prev.best) * 10;
      touchStreak();
      save();
    },
    recordVocabStreak(s) {
      if (s > (state.vocabBestStreak || 0)) {
        state.vocabBestStreak = s;
        save();
      }
    },
    incMixedQuiz() {
      state.mixedQuizRuns = (state.mixedQuizRuns || 0) + 1;
      state.xp = (state.xp || 0) + 15;
      touchStreak();
      save();
    },
    setNote(k, val) {
      state.notes[k] = val;
      save();
    },
    getNote(k) {
      return state.notes[k] || '';
    },
    setPortfolio(mNum, field, val) {
      const k = `m${mNum}`;
      if (!state.portfolio[k]) state.portfolio[k] = { title: '', date: '', note: '' };
      state.portfolio[k][field] = val;
      save();
    },
    getPortfolio(mNum) {
      return state.portfolio[`m${mNum}`] || { title: '', date: '', note: '' };
    },
    toggleSafety(idx) {
      const added = toggleInArray(state.safetyChecked, Number(idx));
      if (added) touchStreak();
      save();
      return added;
    },
    exportJSON() {
      return JSON.stringify(state, null, 2);
    },
    importJSON(str) {
      const parsed = JSON.parse(str);
      if (typeof parsed !== 'object' || !parsed) throw new Error('Invalid backup');
      state = { ...structuredClone(DEFAULT_STATE), ...parsed };
      save();
      return state;
    },
    resetAll() {
      state = structuredClone(DEFAULT_STATE);
      save();
    },
  };
})();
