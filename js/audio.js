/* =====================================================================
   SISTEM AUDIO LENGKAP — KOMPATIBEL CHROME ANDROID, iOS & LAPTOP
   1. Rekaman Asli Sambutan Guru (./assets/audio/welcome.m4a)
      -> Putar, Stop/Berhenti, Putar Ulang (TANPA diganti suara robot!)
   2. Musik Instrumental Nusantara (./assets/audio/nusantara-bgm.mp3)
      -> ON/OFF, Volume, Loop, lanjut mulus lintas halaman tanpa restart
   3. Efek Suara Kuis & Interaksi (Web Audio API)
      -> ON/OFF terpisah, anti-tumpuk, jelas terdengar di atas musik
   ===================================================================== */

window.GameAudio = (function () {
  const PREFS_KEY = "pwbi_audio_prefs_v2";
  const BGM_SRC = "./assets/audio/nusantara-bgm.mp3";
  const WELCOME_SRC = "./assets/audio/welcome.m4a";

  const defaultPrefs = {
    musicOn: true,
    sfxOn: true,
    musicVolume: 0.45
  };

  let prefs = loadPrefs();
  let ctx = null;
  let bgm = null;
  let narration = null;
  let duckTimer = null;
  let duckFactor = 1.0; // 1.0 = normal, 0.14 = saat rekaman guru / SFX diputar
  let narrationStateCb = null;
  let bgmErrorCb = null;
  let bgmUnlocked = false;
  let narrationUnlocked = false;
  let lastSfxTime = 0;
  let resumeBgmAfterNarration = false;

  function loadPrefs() {
    try {
      const raw = localStorage.getItem(PREFS_KEY);
      if (!raw) return Object.assign({}, defaultPrefs);
      const p = JSON.parse(raw);
      return {
        musicOn: p.musicOn !== undefined ? !!p.musicOn : true,
        sfxOn: p.sfxOn !== undefined ? !!p.sfxOn : true,
        musicVolume: typeof p.musicVolume === "number" ? Math.max(0, Math.min(1, p.musicVolume)) : 0.45
      };
    } catch (e) {
      return Object.assign({}, defaultPrefs);
    }
  }

  function savePrefs() {
    try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch (e) {}
  }

  function ensureContext() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        try { ctx = new AC(); } catch (e) {}
      }
    }
    if (ctx && ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function ensureBgm() {
    if (!bgm) {
      bgm = new Audio();
      bgm.src = BGM_SRC;
      bgm.loop = true;
      bgm.preload = "auto";
      bgm.setAttribute("playsinline", "");
      bgm.setAttribute("webkit-playsinline", "");
      bgm.addEventListener("error", () => {
        if (typeof bgmErrorCb === "function") {
          bgmErrorCb("Musik Nusantara gagal dimuat. Periksa koneksi internet lalu coba lagi.");
        }
      });
      applyBgmVolume();
    }
    return bgm;
  }

  function applyBgmVolume() {
    if (!bgm) return;
    try {
      bgm.volume = Math.max(0, Math.min(1, prefs.musicVolume * duckFactor));
    } catch (e) {}
  }

  function setDuck(factor, autoRestoreMs = 0) {
    duckFactor = factor;
    applyBgmVolume();
    if (duckTimer) {
      clearTimeout(duckTimer);
      duckTimer = null;
    }
    if (autoRestoreMs > 0) {
      duckTimer = setTimeout(() => {
        if (!narration || narration.paused || narration.ended) {
          duckFactor = 1.0;
          applyBgmVolume();
        }
      }, autoRestoreMs);
    }
  }

  function ensureNarration() {
    if (!narration) {
      narration = new Audio();
      narration.src = WELCOME_SRC;
      narration.preload = "auto";
      narration.volume = 1.0;
      narration.setAttribute("playsinline", "");
      narration.setAttribute("webkit-playsinline", "");

      narration.addEventListener("play", () => {
        setDuck(0.14, 0);
        notifyNarrationState("playing");
      });

      narration.addEventListener("pause", () => {
        if (!narration.ended) {
          duckFactor = 1.0;
          applyBgmVolume();
          if (resumeBgmAfterNarration && prefs.musicOn && bgm && bgm.paused) {
            resumeBgmAfterNarration = false;
            bgm.play().catch(() => {});
          }
          notifyNarrationState("stopped");
        }
      });

      narration.addEventListener("ended", () => {
        duckFactor = 1.0;
        applyBgmVolume();
        if (resumeBgmAfterNarration && prefs.musicOn && bgm && bgm.paused) {
          resumeBgmAfterNarration = false;
          bgm.play().catch(() => {});
        }
        notifyNarrationState("ended");
      });

      narration.addEventListener("error", () => {
        duckFactor = 1.0;
        applyBgmVolume();
        notifyNarrationState("error");
      });
    }
    return narration;
  }

  function notifyNarrationState(status) {
    if (typeof narrationStateCb === "function") narrationStateCb(status);
  }

  function playTone(freq, duration, type = "sine", vol = 0.14, delay = 0, slideTo = null) {
    if (!prefs.sfxOn) return;
    const c = ensureContext();
    if (!c) return;
    try {
      const t = c.currentTime + delay;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), t + duration);
      }
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(vol, t + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(t);
      osc.stop(t + duration + 0.03);
    } catch (e) {}
  }

  // Mainkan rekaman welcome.m4a langsung dari gestur klik (tanpa setTimeout / suara robot)
  function startNarrationDirect(restart = false) {
    ensureContext();
    const n = ensureNarration();
    // Jika BGM sedang jalan, turunkan volumenya agar sambutan terdengar jernih
    if (bgm && !bgm.paused) {
      setDuck(0.14, 0);
    }
    try {
      if (restart || n.ended) n.currentTime = 0;
    } catch (e) {}

    const p = n.play();
    if (p && typeof p.then === "function") {
      p.then(() => {
        narrationUnlocked = true;
      }).catch(() => {
        duckFactor = 1.0;
        applyBgmVolume();
        notifyNarrationState("error");
      });
    }
  }

  return {
    onNarrationState(cb) {
      narrationStateCb = cb;
    },

    onBgmError(cb) {
      bgmErrorCb = cb;
    },

    getPrefs() {
      return Object.assign({}, prefs);
    },

    isMusicOn() {
      return prefs.musicOn;
    },

    isSfxOn() {
      return prefs.sfxOn;
    },

    getMusicVolume() {
      return prefs.musicVolume;
    },

    isNarrationPlaying() {
      return !!(narration && !narration.paused && !narration.ended);
    },

    // Dipanggil langsung dari klik/sentuhan pertama pengguna (Android Chrome & iOS Safari)
    unlockAndStart() {
      ensureContext();
      // Prime kedua audio element saat interaksi pertama agar selalu siap
      ensureNarration();
      if (prefs.musicOn) {
        const m = ensureBgm();
        applyBgmVolume();
        if (m.paused) {
          const p = m.play();
          if (p && typeof p.then === "function") {
            p.then(() => {
              bgmUnlocked = true;
            }).catch(() => {
              // Jangan ganggu jika hanya autoplay yang belum siap
            });
          }
        }
      }
    },

    playMusic() {
      ensureContext();
      const m = ensureBgm();
      prefs.musicOn = true;
      savePrefs();
      applyBgmVolume();
      if (!m.paused) return; // Jangan restart jika musik sudah berjalan!
      const p = m.play();
      if (p && typeof p.then === "function") {
        p.then(() => {
          bgmUnlocked = true;
        }).catch(() => {
          if (typeof bgmErrorCb === "function") {
            bgmErrorCb("Klik tombol Musik sekali lagi untuk menyalakan musik Nusantara.");
          }
        });
      }
    },

    pauseMusic() {
      if (bgm && !bgm.paused) bgm.pause();
      prefs.musicOn = false;
      savePrefs();
    },

    toggleMusic() {
      if (prefs.musicOn) {
        this.pauseMusic();
      } else {
        this.playMusic();
        this.click();
      }
      return prefs.musicOn;
    },

    setMusicVolume(val) {
      const v = Math.max(0, Math.min(1, Number(val)));
      prefs.musicVolume = v;
      savePrefs();
      applyBgmVolume();
      return v;
    },

    toggleSfx() {
      prefs.sfxOn = !prefs.sfxOn;
      savePrefs();
      if (prefs.sfxOn) {
        ensureContext();
        this.pop();
      }
      return prefs.sfxOn;
    },

    // ---- Kontrol Rekaman Asli Sambutan Guru (assets/audio/welcome.m4a) ----
    playNarration() {
      startNarrationDirect(false);
    },

    stopNarration() {
      if (narration) {
        narration.pause();
        try { narration.currentTime = 0; } catch (e) {}
      }
      duckFactor = 1.0;
      applyBgmVolume();
      notifyNarrationState("stopped");
    },

    replayNarration() {
      startNarrationDirect(true);
    },

    playWelcome(force = false) {
      startNarrationDirect(!!force);
    },

    // ---- Efek Suara Interaktif (Web Audio API — jernih di Android Chrome) ----
    click() {
      playTone(640, 0.065, "sine", 0.11, 0, 860);
    },

    pop() {
      playTone(480, 0.075, "sine", 0.11, 0, 760);
    },

    splash() {
      playTone(260, 0.09, "sine", 0.055, 0, 420);
      playTone(520, 0.06, "triangle", 0.032, 0.04, 320);
    },

    arrive() {
      setDuck(0.38, 750);
      playTone(523.25, 0.14, "triangle", 0.15, 0);
      playTone(659.25, 0.14, "triangle", 0.15, 0.09);
      playTone(783.99, 0.22, "triangle", 0.16, 0.18);
      playTone(1046.5, 0.34, "sine", 0.14, 0.27);
    },

    unlock() {
      setDuck(0.38, 850);
      playTone(587.33, 0.12, "sine", 0.14, 0);
      playTone(783.99, 0.12, "sine", 0.14, 0.09);
      playTone(987.77, 0.14, "triangle", 0.15, 0.18);
      playTone(1174.66, 0.36, "sine", 0.15, 0.27);
    },

    // Efek jawaban BENAR ("Ding/Ting!" ceria + arpeggio naik yang jelas di HP)
    correct() {
      const now = Date.now();
      if (now - lastSfxTime < 220) return;
      lastSfxTime = now;
      setDuck(0.22, 1100);
      playTone(1046.5, 0.16, "sine", 0.22, 0);
      playTone(1318.5, 0.24, "triangle", 0.2, 0.08);
      playTone(1567.98, 0.36, "sine", 0.2, 0.16);
      playTone(2093.0, 0.48, "sine", 0.11, 0.23);
    },

    // Efek jawaban SALAH ("Oh-oh!" lembut dan ramah anak)
    wrong() {
      const now = Date.now();
      if (now - lastSfxTime < 220) return;
      lastSfxTime = now;
      setDuck(0.25, 850);
      playTone(460, 0.17, "triangle", 0.2, 0, 355);
      playTone(345, 0.28, "triangle", 0.2, 0.19, 255);
    },

    stopFeedbackVoice() {
      if (!narration || narration.paused || narration.ended) {
        duckFactor = 1.0;
        applyBgmVolume();
      }
    },

    // Efek kemenangan seluruh kuis
    victory() {
      setDuck(0.22, 2200);
      const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5];
      const times = [0.00, 0.11, 0.22, 0.34, 0.48, 0.60, 0.74];
      const durs  = [0.14, 0.14, 0.14, 0.16, 0.14, 0.16, 0.72];
      notes.forEach((n, i) => {
        playTone(n, durs[i], "triangle", 0.18, times[i]);
      });
      playTone(523.25, 0.85, "sine", 0.09, 0.74);
      playTone(659.25, 0.85, "sine", 0.09, 0.74);
    }
  };
})();
