/* =====================================================================
   SISTEM AUDIO LENGKAP & BEBAS TABRAKAN
   1. Suara Sapaan Guru (assets/audio/welcome.m4a) — Putar, Berhenti, Putar Ulang
   2. Musik Instrumental Nusantara (assets/audio/nusantara-bgm.mp3) — ON/OFF, Volume, Loop
   3. Efek Suara Kuis & Interaksi (Web Audio API) — ON/OFF terpisah
   - Otomatis menurunkan volume musik (ducking) saat narasi guru atau SFX diputar!
   ===================================================================== */

window.GameAudio = (function () {
  const PREFS_KEY = "pwbi_audio_prefs_v2";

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
  let speechRestoreTimer = null;
  let duckFactor = 1.0; // 1.0 = normal, 0.16 = saat narasi guru diputar
  let narrationStateCb = null;
  let musicStateCb = null;
  let bgmStartedOnce = false;
  let bgmActuallyPlaying = false;
  let bgmPlayInFlight = false;
  let autoplayBlocked = false;
  let pausedByVisibility = false;
  let cachedVoices = [];
  let lastSfxTime = 0;
  let greetingWatchdog = null;

  // Muat daftar suara Bahasa Indonesia (untuk pujian & penyemangat kuis)
  function refreshVoices() {
    if (!("speechSynthesis" in window)) return;
    try {
      cachedVoices = window.speechSynthesis.getVoices() || [];
    } catch (e) {}
  }
  refreshVoices();
  if ("speechSynthesis" in window && typeof window.speechSynthesis.onvoiceschanged !== "undefined") {
    window.speechSynthesis.onvoiceschanged = refreshVoices;
  }

  function pickIndonesianFemaleVoice() {
    if (!cachedVoices.length) refreshVoices();
    const idVoices = cachedVoices.filter(v =>
      /^id([_-]|$)/i.test(v.lang || "") || /indonesia/i.test(v.name || "")
    );
    if (!idVoices.length) return null;
    // Prioritaskan suara perempuan Indonesia yang paling natural
    const femalePref = idVoices.find(v =>
      /google bahasa indonesia|gadis|damayanti|indah|siti|putri|female|perempuan|wanita/i.test(v.name || "")
    );
    return femalePref || idVoices[0];
  }

  function cancelSpeech() {
    if (speechRestoreTimer) {
      clearTimeout(speechRestoreTimer);
      speechRestoreTimer = null;
    }
    if ("speechSynthesis" in window) {
      try { window.speechSynthesis.cancel(); } catch (e) {}
    }
  }

  function speakFeedback(text, kind = "correct") {
    if (!prefs.sfxOn || !text || !("speechSynthesis" in window)) return;
    // Hentikan sapaan guru & suara kuis sebelumnya agar tidak bertumpuk
    if (narration && !narration.paused) {
      narration.pause();
      narration.currentTime = 0;
      notifyNarrationState("stopped");
    }
    cancelSpeech();

    try {
      const clean = String(text).replace(/[^\p{L}\p{N}\s.,!?'-]/gu, "").trim();
      if (!clean) return;
      const utt = new SpeechSynthesisUtterance(clean);
      utt.lang = "id-ID";
      const voice = pickIndonesianFemaleVoice();
      if (voice) utt.voice = voice;
      utt.rate = kind === "correct" ? 0.98 : 0.94;
      utt.pitch = kind === "correct" ? 1.16 : 1.05;
      utt.volume = 1.0;

      setDuck(0.16, 0);
      const restore = () => {
        if (speechRestoreTimer) {
          clearTimeout(speechRestoreTimer);
          speechRestoreTimer = null;
        }
        if (!narration || narration.paused) {
          duckFactor = 1.0;
          applyBgmVolume();
        }
      };
      utt.onend = restore;
      utt.onerror = restore;
      speechRestoreTimer = setTimeout(restore, 3800);

      // Panggil langsung di dalam user gesture agar tidak diblokir iOS Safari / browser mobile
      if (prefs.sfxOn) {
        window.speechSynthesis.speak(utt);
      }
    } catch (e) {
      duckFactor = 1.0;
      applyBgmVolume();
    }
  }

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
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function ensureBgm() {
    if (!bgm) {
      const domAudio = document.getElementById("bgm-audio");
      bgm = domAudio || new Audio("assets/audio/nusantara-bgm.mp3");
      bgm.loop = true;
      bgm.preload = "auto";
      bgm.playsInline = true;
      bgm.setAttribute("playsinline", "");
      bgm.setAttribute("webkit-playsinline", "");
      bgm.addEventListener("playing", () => {
        bgmStartedOnce = true;
        bgmActuallyPlaying = true;
        bgmPlayInFlight = false;
        autoplayBlocked = false;
        pausedByVisibility = false;
        notifyMusicState(true);
      });
      bgm.addEventListener("pause", () => {
        bgmActuallyPlaying = false;
        bgmPlayInFlight = false;
        notifyMusicState(false);
      });
      bgm.addEventListener("ended", () => {
        bgmActuallyPlaying = false;
        bgmPlayInFlight = false;
        notifyMusicState(false);
      });
      bgm.addEventListener("error", () => {
        bgmStartedOnce = false;
        bgmActuallyPlaying = false;
        bgmPlayInFlight = false;
        notifyMusicState(false);
      });
      applyBgmVolume();
    }
    return bgm;
  }

  function notifyMusicState(playing) {
    if (typeof musicStateCb === "function") musicStateCb(playing);
  }

  function isMusicActuallyPlaying() {
    return bgmActuallyPlaying && !!(bgm && !bgm.paused && !bgm.ended);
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
        // Hanya pulihkan jika narasi guru sedang tidak berjalan
        if (!isGreetingSpeaking && (!narration || narration.paused)) {
          duckFactor = 1.0;
          applyBgmVolume();
        }
      }, autoRestoreMs);
    }
  }

  function ensureNarration() {
    if (!narration) {
      narration = new Audio("assets/audio/welcome.m4a");
      narration.preload = "auto";
      narration.playsInline = true;
      narration.setAttribute("playsinline", "");
      narration.setAttribute("webkit-playsinline", "");
      narration.volume = 1.0;
      narration.addEventListener("play", () => {
        setDuck(0.14, 0); // Turunkan volume musik saat guru menyapa
        notifyNarrationState("playing");
      });
      narration.addEventListener("pause", () => {
        if (!narration.ended) {
          duckFactor = 1.0;
          applyBgmVolume();
          notifyNarrationState("stopped");
        }
      });
      narration.addEventListener("ended", () => {
        duckFactor = 1.0;
        applyBgmVolume();
        notifyNarrationState("ended");
      });
    }
    return narration;
  }

  function playRecordedNarration() {
    isGreetingSpeaking = false;
    cancelSpeech();
    if (greetingWatchdog) {
      clearTimeout(greetingWatchdog);
      greetingWatchdog = null;
    }
    const n = ensureNarration();
    try {
      n.currentTime = 0;
    } catch (e) {}
    const p = n.play();
    if (p && p.catch) {
      p.catch(() => {
        duckFactor = 1.0;
        applyBgmVolume();
        notifyNarrationState("error");
      });
    }
  }

  // Jeda musik saat pindah aplikasi / layar dikunci di HP, lalu lanjutkan saat kembali
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      if (bgm && !bgm.paused) {
        pausedByVisibility = true;
        bgm.pause();
      }
    } else if (pausedByVisibility && prefs.musicOn) {
      pausedByVisibility = false;
      const p = bgm.play();
      if (p && p.catch) {
        p.catch(() => {
          bgmStartedOnce = false;
        });
      }
    }
  });

  function notifyNarrationState(status) {
    if (typeof narrationStateCb === "function") narrationStateCb(status);
  }

  const TEACHER_GREETING_TEXT =
    "Halo, anak-anak hebat! Selamat datang di Petualangan Warisan Budaya Indonesia bersama Ibu Guru Devi Dwi Lestari. Yuk, kita mulai petualangannya!";
  let isGreetingSpeaking = false;

  // Kontrol suara sapaan guru berbahasa Indonesia dengan nama lengkap guru
  function speakGreeting() {
    cancelSpeech();
    if (greetingWatchdog) {
      clearTimeout(greetingWatchdog);
      greetingWatchdog = null;
    }
    if (narration && !narration.paused) {
      narration.pause();
      narration.currentTime = 0;
    }
    if (!("speechSynthesis" in window)) {
      playRecordedNarration();
      return;
    }

    try {
      const utt = new SpeechSynthesisUtterance(TEACHER_GREETING_TEXT);
      utt.lang = "id-ID";
      const voice = pickIndonesianFemaleVoice();
      if (voice) utt.voice = voice;
      utt.rate = 0.96;
      utt.pitch = 1.12;
      utt.volume = 1.0;

      let started = false;
      isGreetingSpeaking = true;
      setDuck(0.14, 0);
      notifyNarrationState("playing");

      const finish = (status) => {
        if (!isGreetingSpeaking) return;
        isGreetingSpeaking = false;
        if (greetingWatchdog) {
          clearTimeout(greetingWatchdog);
          greetingWatchdog = null;
        }
        if (speechRestoreTimer) {
          clearTimeout(speechRestoreTimer);
          speechRestoreTimer = null;
        }
        duckFactor = 1.0;
        applyBgmVolume();
        notifyNarrationState(status);
      };

      utt.onstart = () => {
        started = true;
        if (greetingWatchdog) {
          clearTimeout(greetingWatchdog);
          greetingWatchdog = null;
        }
      };
      utt.onend = () => finish("ended");
      utt.onerror = () => {
        if (!started) {
          // Fallback otomatis ke rekaman welcome.m4a bila TTS gagal di mobile
          playRecordedNarration();
        } else {
          finish("error");
        }
      };

      // Watchdog: di beberapa browser mobile, speechSynthesis diam tanpa memicu error
      greetingWatchdog = setTimeout(() => {
        if (isGreetingSpeaking && !started && !window.speechSynthesis.speaking) {
          playRecordedNarration();
        }
      }, 900);

      speechRestoreTimer = setTimeout(() => finish("ended"), 14000);
      window.speechSynthesis.speak(utt);
    } catch (e) {
      playRecordedNarration();
    }
  }

  function playTone(freq, duration, type = "sine", vol = 0.12, delay = 0, slideTo = null) {
    if (!prefs.sfxOn) return;
    const c = ensureContext();
    if (!c) return;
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
  }

  return {
    onNarrationState(cb) {
      narrationStateCb = cb;
    },

    onMusicState(cb) {
      musicStateCb = cb;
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
      return isGreetingSpeaking || !!(narration && !narration.paused && !narration.ended);
    },

    isMusicPlaying() {
      return isMusicActuallyPlaying();
    },

    isAutoplayBlocked() {
      return autoplayBlocked && prefs.musicOn && !isMusicActuallyPlaying();
    },

    // Coba putar otomatis saat halaman baru dibuka (berhasil bila browser mengizinkan autoplay)
    tryAutoplay() {
      if (!prefs.musicOn || isMusicActuallyPlaying() || bgmPlayInFlight) return;
      const m = ensureBgm();
      applyBgmVolume();
      bgmPlayInFlight = true;
      const p = m.play();
      if (p && typeof p.then === "function") {
        p.then(() => {
          bgmPlayInFlight = false;
          autoplayBlocked = false;
        }).catch(() => {
          bgmPlayInFlight = false;
          bgmActuallyPlaying = false;
          bgmStartedOnce = false;
          autoplayBlocked = true;
          notifyMusicState(false);
        });
      } else {
        bgmPlayInFlight = false;
      }
    },

    // Dipanggil pada interaksi pengguna (click/touchend/keydown) hingga musik benar-benar mulai berputar
    unlockAndStart() {
      ensureContext();
      if (prefs.musicOn && !isMusicActuallyPlaying()) {
        this.playMusic();
      }
    },

    playMusic() {
      if (bgmPlayInFlight) return;
      const m = ensureBgm();
      prefs.musicOn = true;
      pausedByVisibility = false;
      savePrefs();
      applyBgmVolume();
      if (m.error) {
        try { m.load(); } catch (e) {}
      }
      bgmPlayInFlight = true;
      const p = m.play();
      if (p && typeof p.then === "function") {
        p.then(() => {
          bgmPlayInFlight = false;
          bgmStartedOnce = true;
          autoplayBlocked = false;
        }).catch(() => {
          bgmPlayInFlight = false;
          // Jangan tandai sudah mulai jika diblokir autoplay mobile, agar dicoba lagi pada tap berikutnya
          bgmStartedOnce = false;
          bgmActuallyPlaying = false;
          autoplayBlocked = true;
          notifyMusicState(false);
        });
      } else {
        bgmPlayInFlight = false;
        bgmStartedOnce = !m.paused;
      }
    },

    pauseMusic() {
      pausedByVisibility = false;
      bgmPlayInFlight = false;
      autoplayBlocked = false;
      bgmActuallyPlaying = false;
      if (bgm && !bgm.paused) bgm.pause();
      prefs.musicOn = false;
      savePrefs();
    },

    toggleMusic() {
      // Jika status ON tapi musik belum berputar (karena blokir autoplay mobile), mulai putar musiknya
      if (prefs.musicOn && isMusicActuallyPlaying()) {
        this.pauseMusic();
      } else {
        ensureContext();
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
      if (prefs.musicOn && v > 0 && !isMusicActuallyPlaying()) {
        ensureContext();
        this.playMusic();
      }
      return v;
    },

    toggleSfx() {
      prefs.sfxOn = !prefs.sfxOn;
      savePrefs();
      if (prefs.sfxOn) {
        ensureContext();
        this.pop();
      } else {
        cancelSpeech();
      }
      return prefs.sfxOn;
    },

    // ---- Kontrol Suara Sapaan Guru (Menyebut Ibu Guru Devi Dwi Lestari) ----
    playNarration() {
      ensureContext();
      speakGreeting();
    },

    stopNarration() {
      isGreetingSpeaking = false;
      if (greetingWatchdog) {
        clearTimeout(greetingWatchdog);
        greetingWatchdog = null;
      }
      cancelSpeech();
      if (narration) {
        narration.pause();
        narration.currentTime = 0;
      }
      duckFactor = 1.0;
      applyBgmVolume();
      notifyNarrationState("stopped");
    },

    replayNarration() {
      ensureContext();
      speakGreeting();
    },

    // Kompatibilitas lama
    playWelcome(force = false) {
      if (force) this.replayNarration();
      else this.playNarration();
    },

    // ---- Efek Suara Interaktif ----
    click() {
      playTone(620, 0.065, "sine", 0.09, 0, 820);
    },

    pop() {
      playTone(460, 0.075, "sine", 0.09, 0, 740);
    },

    splash() {
      playTone(260, 0.09, "sine", 0.045, 0, 400);
      playTone(520, 0.06, "triangle", 0.025, 0.04, 320);
    },

    arrive() {
      setDuck(0.45, 700);
      playTone(523.25, 0.14, "triangle", 0.12, 0);
      playTone(659.25, 0.14, "triangle", 0.12, 0.09);
      playTone(783.99, 0.22, "triangle", 0.13, 0.18);
      playTone(1046.5, 0.34, "sine", 0.11, 0.27);
    },

    unlock() {
      setDuck(0.45, 850);
      playTone(587.33, 0.12, "sine", 0.11, 0);
      playTone(783.99, 0.12, "sine", 0.11, 0.09);
      playTone(987.77, 0.14, "triangle", 0.12, 0.18);
      playTone(1174.66, 0.36, "sine", 0.12, 0.27);
    },

    // Efek jawaban BENAR ("Ding/Ting!" ceria + kilauan + pujian narator opsional)
    correct(praiseText = "") {
      const now = Date.now();
      if (now - lastSfxTime < 220) return;
      lastSfxTime = now;
      setDuck(0.24, praiseText ? 2800 : 950);
      playTone(1046.5, 0.16, "sine", 0.18, 0);
      playTone(1318.5, 0.24, "triangle", 0.16, 0.08);
      playTone(1567.98, 0.36, "sine", 0.15, 0.16);
      playTone(2093.0, 0.48, "sine", 0.08, 0.22);
      if (praiseText) speakFeedback(praiseText, "correct");
    },

    // Efek jawaban SALAH ("Oh-oh!" lembut dan ramah + penyemangat narator opsional)
    wrong(encourageText = "") {
      const now = Date.now();
      if (now - lastSfxTime < 220) return;
      lastSfxTime = now;
      setDuck(0.26, encourageText ? 2600 : 750);
      // Nada "Oh-oh!" dua ketuk turun lembut & lucu
      playTone(460, 0.16, "triangle", 0.16, 0, 355);
      playTone(345, 0.28, "triangle", 0.16, 0.18, 255);
      if (encourageText) speakFeedback(encourageText, "wrong");
    },

    stopFeedbackVoice() {
      cancelSpeech();
      if (!narration || narration.paused) {
        duckFactor = 1.0;
        applyBgmVolume();
      }
    },

    // Efek kemenangan seluruh kuis
    victory(cheerText = "") {
      setDuck(0.24, cheerText ? 3400 : 1900);
      const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5];
      const times = [0.00, 0.11, 0.22, 0.34, 0.48, 0.60, 0.74];
      const durs  = [0.14, 0.14, 0.14, 0.16, 0.14, 0.16, 0.72];
      notes.forEach((n, i) => {
        playTone(n, durs[i], "triangle", 0.14, times[i]);
      });
      playTone(523.25, 0.85, "sine", 0.06, 0.74);
      playTone(659.25, 0.85, "sine", 0.06, 0.74);
      if (cheerText) speakFeedback(cheerText, "correct");
    }
  };
})();
