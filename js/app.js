/* =====================================================================
   LOGIKA UTAMA APLIKASI
   Mengatur navigasi, identitas siswa, penyimpanan progres (localStorage),
   materi pos 1-4, kuis 5 halaman terpisah, skor otomatis, refleksi & piagam.
   ===================================================================== */

(function () {
  const STORAGE_KEY = "pwbi_state_v1";
  const D = window.GAME_DATA;

  const defaultState = () => ({
    studentName: "",
    studentClass: "",
    currentScreen: "cover",
    lastActiveScreen: "",
    // Peta Materi
    materiCharPos: 0,
    materiCompleted: [], // [1,2,3,4,5]
    pos3Tab: "benda",
    pos3SeenTakbenda: false,
    pos4Pledges: [],
    // Peta Kuis
    kuisCharPos: 0,
    kuisCompleted: [], // [1,2,3,4,5]
    // Skor Kuis (objektif percobaan pertama + izin coba lagi)
    quizFirstAttempt: {}, // { 1: true/false, ... }
    quizAnswers: {}, // { 1: "B", ... } jawaban akhir terpilih
    quizWrongCount: 0,
    // Refleksi
    refleksi: {
      mood: "",
      favorit: "",
      janji: ""
    }
  });

  let state = loadState();
  let toastTimer = null;
  let justUnlockedMateriId = null;
  let justUnlockedKuisId = null;

  const CORRECT_PRAISES = [
    "Hebat sekali!",
    "Jawaban kamu benar!",
    "Pintar!",
    "Keren!"
  ];
  const WRONG_ENCOURAGES = [
    "Yuk, coba lagi!",
    "Jangan menyerah!",
    "Tetap semangat!",
    "Ayo, kamu pasti bisa!"
  ];

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      return Object.assign(defaultState(), parsed, {
        refleksi: Object.assign(defaultState().refleksi, parsed.refleksi || {})
      });
    } catch (e) {
      return defaultState();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {}
  }

  function $(id) { return document.getElementById(id); }

  function showToast(msg, duration = 2600) {
    const el = $("toast");
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add("hidden"), duration);
  }

  // Pemeriksaan penguncian ketat — tidak bisa melompati pos/soal yang terkunci
  function isScreenUnlocked(screenId) {
    if (["cover", "petunjuk", "tujuan", "map-materi", "pos1"].includes(screenId)) return { ok: true };
    if (screenId === "pos2") return state.materiCompleted.includes(1) ? { ok: true } : { ok: false, fallback: "map-materi", msg: "Selesaikan Pos 1 dulu ya sebelum membuka Pos 2! 🔒" };
    if (screenId === "pos3") return state.materiCompleted.includes(2) ? { ok: true } : { ok: false, fallback: "map-materi", msg: "Selesaikan Pos 2 dulu ya sebelum membuka Pos 3! 🔒" };
    if (screenId === "pos4") return state.materiCompleted.includes(3) ? { ok: true } : { ok: false, fallback: "map-materi", msg: "Selesaikan Pos 3 dulu ya sebelum membuka Pos 4! 🔒" };
    if (screenId === "transisi-kuis" || screenId === "map-kuis") {
      return state.materiCompleted.includes(4) ? { ok: true } : { ok: false, fallback: "map-materi", msg: "Selesaikan Pos 1 sampai Pos 4 dulu sebelum masuk ke Peta Kuis! 🔒" };
    }
    if (screenId.startsWith("quiz-")) {
      if (!state.materiCompleted.includes(4)) {
        return { ok: false, fallback: "map-materi", msg: "Selesaikan seluruh materi di Peta Petualangan dulu ya! 🔒" };
      }
      const qNum = Number(screenId.split("-")[1]);
      if (qNum > 1 && !state.kuisCompleted.includes(qNum - 1)) {
        return { ok: false, fallback: "map-kuis", msg: `Selesaikan Tantangan Soal ${qNum - 1} dulu sebelum membuka Soal ${qNum}! 🔒` };
      }
      return { ok: true };
    }
    if (["kesimpulan", "refleksi", "hasil", "penutup"].includes(screenId)) {
      return state.kuisCompleted.length >= 5
        ? { ok: true }
        : { ok: false, fallback: "map-kuis", msg: "Selesaikan kelima Tantangan Soal dulu untuk melihat hasil! 🔒" };
    }
    return { ok: true };
  }

  // ==================== NAVIGASI ANTAR HALAMAN ====================
  function goTo(screenId, options = {}) {
    if (window.MapEngine.isMoving("materi") || window.MapEngine.isMoving("kuis")) return;

    const gate = isScreenUnlocked(screenId);
    if (!gate.ok) {
      window.GameAudio.wrong();
      showToast(gate.msg, 2800);
      screenId = gate.fallback;
    }

    document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));
    const target = $(`screen-${screenId}`);
    if (!target) return;
    target.classList.add("active");
    state.currentScreen = screenId;
    if (screenId !== "cover") state.lastActiveScreen = screenId;
    saveState();

    // Sinkronkan hash URL secara aman
    if (window.location.hash !== `#${screenId}`) {
      history.replaceState(null, "", `#${screenId}`);
    }

    // Tampilkan/sembunyikan HUD
    const hud = $("hud");
    if (screenId === "cover") {
      hud.classList.add("hidden");
      $("audio-popover").classList.add("hidden");
    } else {
      hud.classList.remove("hidden");
    }

    updateHUD();
    window.scrollTo(0, 0);

    // Hooks saat masuk halaman tertentu
    if (screenId === "map-materi") renderMateriMap();
    if (screenId === "map-kuis") renderKuisMap();
    if (screenId === "pos3") renderPos3(options.tab || state.pos3Tab || "benda");
    if (screenId.startsWith("quiz-")) {
      const qNum = Number(screenId.split("-")[1]);
      renderQuizScreen(qNum);
    }
    if (screenId === "refleksi") syncRefleksiForm();
    if (screenId === "hasil") renderHasil();
    if (screenId === "penutup") {
      $("penutup-nama").textContent = state.studentName || "Petualang";
    }
  }

  function updateHUD() {
    $("hud-name").textContent = state.studentName || "Petualang";
    $("hud-class").textContent = state.studentClass || "Kelas V SD";

    // Progres bar dinamis (materi atau kuis)
    const inQuiz = state.currentScreen === "map-kuis" ||
      state.currentScreen.startsWith("quiz-") ||
      state.currentScreen === "kesimpulan" ||
      state.currentScreen === "refleksi" ||
      state.currentScreen === "hasil" ||
      state.currentScreen === "penutup";

    if (inQuiz) {
      const done = state.kuisCompleted.length;
      $("hud-progress-label").textContent = `Kuis: ${done}/5 Soal`;
      $("hud-progress-fill").style.width = `${(done / 5) * 100}%`;
    } else {
      const done = state.materiCompleted.length;
      $("hud-progress-label").textContent = `Materi: ${done}/5 Pos`;
      $("hud-progress-fill").style.width = `${(done / 5) * 100}%`;
    }

    // Sinkronkan seluruh kontrol audio (Cover + HUD + Popover)
    const on = window.GameAudio.isMusicOn();
    const playing = window.GameAudio.isMusicPlaying();
    const blocked = window.GameAudio.isAutoplayBlocked();
    const sfxOn = window.GameAudio.isSfxOn();
    const volPct = Math.round(window.GameAudio.getMusicVolume() * 100);

    $("music-icon").textContent = on ? (playing ? "♪" : "▶") : "✕";
    $("music-text").textContent = on ? (blocked ? "Putar Musik" : "Musik ON") : "Musik OFF";
    $("btn-hud-music").classList.toggle("off", !on);

    $("cover-music-icon").textContent = on ? (playing ? "♪" : "▶") : "✕";
    $("cover-music-label").textContent = on ? (blocked ? "Putar Musik" : "Musik ON") : "Musik OFF";
    $("btn-cover-music").classList.toggle("off", !on);

    $("btn-cover-sfx").textContent = sfxOn ? "✨ SFX ON" : "✨ SFX OFF";
    $("btn-cover-sfx").classList.toggle("on", sfxOn);

    $("cover-vol-slider").value = volPct;
    $("pop-vol-slider").value = volPct;
    $("pop-vol-value").textContent = `${volPct}%`;

    $("pop-toggle-music").textContent = on ? "ON" : "OFF";
    $("pop-toggle-music").classList.toggle("on", on);

    $("pop-toggle-sfx").textContent = sfxOn ? "ON" : "OFF";
    $("pop-toggle-sfx").classList.toggle("on", sfxOn);
  }

  // ==================== HITUNG SKOR ====================
  function calculateScore() {
    const totalQ = D.quiz.length;
    let firstRight = 0;
    for (let i = 1; i <= totalQ; i++) {
      if (state.quizFirstAttempt[i] === true) firstRight++;
    }
    const score = firstRight * 20;
    return {
      totalQ,
      firstRight,
      wrongCount: state.quizWrongCount,
      score
    };
  }

  // ==================== RENDER KONTEN STATIS DARI DATA.JS ====================
  function initStaticContent() {
    // Petunjuk Penggunaan (Slide 2)
    $("petunjuk-list").innerHTML = D.petunjuk.map((item, idx) => `
      <li>
        <span class="item-num">${idx + 1}</span>
        <span class="item-emoji">${item.icon}</span>
        <span>${item.text}</span>
      </li>
    `).join("");

    // Tujuan Pembelajaran (Slide 3)
    $("tujuan-list").innerHTML = D.tujuan.map(item => `
      <li>
        <span class="item-emoji">${item.icon}</span>
        <span>${item.text}</span>
      </li>
    `).join("");

    // Pos 1
    $("pos1-paragraphs").innerHTML = D.pos1.paragraphs.map(p => `<p>${p}</p>`).join("");
    $("pos1-examples").innerHTML = D.pos1.simpleExamples.map(ex => `
      <div class="mini-example">
        <div class="em">${ex.emoji}</div>
        <strong>${ex.label}</strong>
        <span>${ex.desc}</span>
      </div>
    `).join("");
    $("pos1-tip").textContent = D.pos1.guideTip;

    // Pos 2
    $("pos2-grid").innerHTML = D.pos2.types.map(t => `
      <div class="type-card ${t.color === "teal" ? "teal" : ""}">
        <span class="type-badge">${t.badge}</span>
        <h2>${t.title}</h2>
        <p>${t.desc}</p>
        <div class="type-examples">
          ${t.examples.map(ex => `
            <div class="type-ex">
              <img src="${ex.img}" alt="${ex.name}" />
              <span>${ex.name}</span>
            </div>
          `).join("")}
        </div>
      </div>
    `).join("");
    $("pos2-tip").textContent = D.pos2.guideTip;

    // Pos 4
    renderPos4();
  }

  // ==================== POS 3: BENDA & TAK BENDA ====================
  function renderPos3(tab) {
    state.pos3Tab = tab;
    if (tab === "takbenda") state.pos3SeenTakbenda = true;
    saveState();

    const isBenda = tab === "benda";
    $("pos3-bg").style.backgroundImage = `url('assets/images/bg/${isBenda ? "pos3-benda.jpg" : "pos3-takbenda.jpg"}')`;
    $("pos3-title").textContent = isBenda
      ? "Contoh Warisan Budaya Benda di Indonesia"
      : "Contoh Warisan Budaya Tak Benda di Indonesia";

    $("tab-benda").classList.toggle("active", isBenda);
    $("tab-benda").setAttribute("aria-selected", String(isBenda));
    $("tab-takbenda").classList.toggle("active", !isBenda);
    $("tab-takbenda").setAttribute("aria-selected", String(!isBenda));

    const items = isBenda ? D.pos3.benda : D.pos3.takbenda;
    const typeLabel = isBenda ? "Warisan Budaya Benda" : "Warisan Budaya Tak Benda";
    $("pos3-gallery").innerHTML = items.map(item => `
      <button type="button" class="heritage-card" data-item-id="${item.id}" data-item-type="${tab}">
        <img src="${item.img}" alt="${item.name}" />
        <h3>${item.name}</h3>
        <span class="origin-tag">📍 ${item.origin}</span>
        <span class="tap-hint">Klik untuk detail</span>
      </button>
    `).join("");

    $("pos3-gallery").querySelectorAll(".heritage-card").forEach(btn => {
      btn.addEventListener("click", () => {
        window.GameAudio.pop();
        const item = items.find(x => x.id === btn.dataset.itemId);
        if (!item) return;
        $("modal-detail-img").src = item.img;
        $("modal-detail-img").alt = item.name;
        $("modal-detail-type").textContent = typeLabel;
        $("modal-detail-title").textContent = item.name;
        $("modal-detail-origin").textContent = item.origin;
        $("modal-detail-desc").textContent = item.desc;
        $("modal-detail").classList.remove("hidden");
      });
    });

    $("pos3-tip").textContent = isBenda
      ? "Klik gambar untuk melihat cerita singkatnya! Setelah selesai, klik 'Lihat Budaya Tak Benda'."
      : "Bagus! Klik gambar budaya tak benda juga ya, lalu klik 'Selesai & Lanjut' untuk kembali ke peta.";

    $("btn-pos3-back").textContent = isBenda ? "🗺️ Kembali ke Peta" : "⬅ Budaya Benda";
    $("btn-pos3-next").textContent = isBenda ? "Lihat Budaya Tak Benda ➡" : "Selesai & Lanjut ➡";
  }

  // ==================== POS 4: CARA MELESTARIKAN ====================
  function renderPos4() {
    $("pos4-grid").innerHTML = D.pos4.items.map(item => {
      const checked = state.pos4Pledges.includes(item.id);
      return `
        <div class="lestari-card ${checked ? "checked" : ""}" data-pledge-id="${item.id}" role="button" tabindex="0">
          <img src="${item.img}" alt="${item.title}" />
          <div>
            <h3>${item.title}</h3>
            <p>${item.desc}</p>
            <span class="pledge-badge">${checked ? "✅ Aku Berjanji!" : "✋ Klik untuk Berjanji"}</span>
          </div>
        </div>
      `;
    }).join("");

    $("pos4-grid").querySelectorAll(".lestari-card").forEach(card => {
      const toggle = () => {
        const id = card.dataset.pledgeId;
        if (!state.pos4Pledges.includes(id)) {
          state.pos4Pledges.push(id);
          window.GameAudio.correct();
          showToast("Hebat! Terima kasih sudah berjanji melestarikan budaya! 🌟", 1800);
        } else {
          state.pos4Pledges = state.pos4Pledges.filter(x => x !== id);
          window.GameAudio.click();
        }
        saveState();
        renderPos4();
      };
      card.addEventListener("click", toggle);
      card.addEventListener("keydown", e => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); }
      });
    });

    $("pos4-tip").textContent = D.pos4.guideTip;
  }

  // ==================== PETA PETUALANGAN MATERI ====================
  function getMateriUnlockedMax() {
    for (let i = 1; i <= 5; i++) {
      if (!state.materiCompleted.includes(i)) return i;
    }
    return 5;
  }

  function renderMateriMap() {
    const unlockedMax = getMateriUnlockedMax();
    const allDone = state.materiCompleted.includes(4);
    $("btn-goto-kuis-quick").classList.toggle("hidden", !allDone);

    const nextNode = D.materiMap.nodes.find(n => n.id === unlockedMax);
    $("materi-map-hint").textContent = unlockedMax <= 4
      ? `Klik Pos ${unlockedMax} untuk melanjutkan perjalanan! ⛵`
      : "Semua materi selesai! Klik Pos 5: Tantangan Kuis! 🏆";
    $("map-materi-status").textContent = unlockedMax <= 4
      ? `⛵ Tujuan berikutnya: ${nextNode.short} — ${nextNode.label.replace(/\n/g, " ")}`
      : "🏆 Siap menghadapi Tantangan Kuis di Pos 5!";

    const unlockHighlight = justUnlockedMateriId;
    justUnlockedMateriId = null;

    window.MapEngine.renderMap({
      mapKey: "materi",
      config: D.materiMap,
      svgEl: $("map-materi-svg"),
      nodesEl: $("map-materi-nodes"),
      charEl: $("map-materi-char"),
      trailEl: $("map-materi-trails"),
      viewportEl: $("map-materi-viewport"),
      currentPosId: state.materiCharPos,
      completedIds: state.materiCompleted,
      unlockedMaxId: unlockedMax,
      justUnlockedId: unlockHighlight,
      isKuis: false,
      onNodeClick(node, info) {
        if (window.MapEngine.isMoving("materi")) return;
        if (!info.unlocked) {
          window.GameAudio.wrong();
          showToast(`Selesaikan Pos ${unlockedMax} dulu ya sebelum menuju ${node.short}! ⛵`);
          return;
        }
        window.GameAudio.click();
        $("map-materi-status").textContent = `⛵ Berlayar menuju ${node.short}...`;
        window.MapEngine.moveCharacter({
          mapKey: "materi",
          config: D.materiMap,
          charEl: $("map-materi-char"),
          trailEl: $("map-materi-trails"),
          viewportEl: $("map-materi-viewport"),
          fromId: state.materiCharPos,
          toId: node.id,
          onArrive() {
            state.materiCharPos = node.id;
            if (node.id === 5 && !state.materiCompleted.includes(5)) {
              state.materiCompleted.push(5);
            }
            saveState();
            goTo(node.target, node.target === "pos3" ? { tab: "benda" } : {});
          }
        });
      }
    });
  }

  function completeMateriPos(posNum) {
    const wasNew = !state.materiCompleted.includes(posNum);
    if (wasNew) {
      state.materiCompleted.push(posNum);
      if (posNum < 5) justUnlockedMateriId = posNum + 1;
    }
    state.materiCharPos = posNum;
    saveState();
    window.GameAudio.correct();
    goTo("map-materi");
    const next = getMateriUnlockedMax();
    if (next <= 5) {
      setTimeout(() => {
        showToast(next === 5
          ? "Semua materi selesai! Pos 5: Tantangan Kuis terbuka! 🏆"
          : `Pos ${posNum} selesai! Pos ${next} sekarang terbuka di peta! ✨`, 3000);
      }, 260);
    }
  }

  // ==================== PETA KUIS ====================
  function getKuisUnlockedMax() {
    for (let i = 1; i <= 5; i++) {
      if (!state.kuisCompleted.includes(i)) return i;
    }
    return 5;
  }

  function renderKuisMap() {
    const unlockedMax = getKuisUnlockedMax();
    const { score } = calculateScore();
    const allDone = state.kuisCompleted.length === 5;
    $("btn-goto-hasil-quick").classList.toggle("hidden", !allDone);
    $("kuis-map-hint").textContent = allDone
      ? "Semua soal selesai! Klik 'Lihat Hasil Akhir'! 🎉"
      : `Klik Soal ${unlockedMax} untuk melanjutkan kuis! 🌟`;
    $("map-kuis-status").textContent = allDone
      ? `🎉 Semua 5 soal selesai! Skor: ${score} poin`
      : `🏆 Skor Sementara: ${score} poin • Tujuan: Soal ${unlockedMax}`;

    const unlockHighlight = justUnlockedKuisId;
    justUnlockedKuisId = null;

    window.MapEngine.renderMap({
      mapKey: "kuis",
      config: D.kuisMap,
      svgEl: $("map-kuis-svg"),
      nodesEl: $("map-kuis-nodes"),
      charEl: $("map-kuis-char"),
      trailEl: $("map-kuis-trails"),
      viewportEl: $("map-kuis-viewport"),
      currentPosId: state.kuisCharPos,
      completedIds: state.kuisCompleted,
      unlockedMaxId: unlockedMax,
      justUnlockedId: unlockHighlight,
      isKuis: true,
      onNodeClick(node, info) {
        if (window.MapEngine.isMoving("kuis")) return;
        if (!info.unlocked) {
          window.GameAudio.wrong();
          showToast(`Kerjakan Soal ${unlockedMax} dulu ya sebelum ke ${node.short}! 🌟`);
          return;
        }
        window.GameAudio.click();
        $("map-kuis-status").textContent = `⛵ Berlayar menuju ${node.short}...`;
        window.MapEngine.moveCharacter({
          mapKey: "kuis",
          config: D.kuisMap,
          charEl: $("map-kuis-char"),
          trailEl: $("map-kuis-trails"),
          viewportEl: $("map-kuis-viewport"),
          fromId: state.kuisCharPos,
          toId: node.id,
          onArrive() {
            state.kuisCharPos = node.id;
            saveState();
            goTo(node.target);
          }
        });
      }
    });
  }

  // ==================== 5 HALAMAN SOAL TERPISAH ====================
  function renderQuizScreen(qNum) {
    const q = D.quiz.find(item => item.num === qNum);
    const container = $(`screen-quiz-${qNum}`);
    if (!q || !container) return;
    const alreadyDone = state.kuisCompleted.includes(qNum);

    container.innerHTML = `
      <div class="scene-bg" style="background-image:url('assets/images/bg/kuis.jpg')"></div>
      <div class="quiz-content">
        <div class="pos-header-ribbon">
          <span class="pos-badge">SOAL ${q.num} dari 5</span>
          <h1>${q.title}</h1>
        </div>
        <div class="quiz-card">
          <div class="quiz-top-row">
            <div class="quiz-illu-box">
              <img src="${q.image}" alt="Ilustrasi ${q.title}" />
            </div>
            <div>
              <h2 class="quiz-question-text">${q.question}</h2>
              <p class="quiz-meta-note">
                ${alreadyDone ? "✅ Soal ini sudah berhasil kamu jawab! Kamu bisa mengulangnya untuk berlatih." : "Pilih satu jawaban yang paling tepat ya!"}
              </p>
            </div>
          </div>
          <div class="quiz-options-grid">
            ${q.options.map(opt => `
              <button type="button" class="quiz-opt-btn ${alreadyDone && opt.key === q.correctKey ? "opt-correct" : ""}" data-opt-key="${opt.key}">
                <span class="opt-letter">${opt.key}</span>
                <span>${opt.text}</span>
              </button>
            `).join("")}
          </div>
        </div>
        <div class="quiz-footer-bar">
          <button type="button" class="game-btn btn-secondary" data-nav="map-kuis">🗺️ Kembali ke Peta Kuis</button>
          <span class="map-status-pill">🏆 Skor: ${calculateScore().score} poin</span>
        </div>
      </div>
    `;

    container.querySelectorAll("[data-nav]").forEach(btn => {
      btn.addEventListener("click", () => {
        window.GameAudio.click();
        goTo(btn.dataset.nav);
      });
    });

    container.querySelectorAll(".quiz-opt-btn").forEach(btn => {
      btn.addEventListener("click", () => handleQuizAnswer(q, btn, container));
    });
  }

  function handleQuizAnswer(q, btn, container) {
    const picked = btn.dataset.optKey;
    const isCorrect = picked === q.correctKey;

    if (isCorrect) {
      btn.classList.add("opt-correct");
      container.querySelectorAll(".quiz-opt-btn").forEach(b => { b.disabled = true; });
      if (state.quizFirstAttempt[q.num] === undefined) {
        state.quizFirstAttempt[q.num] = true;
      }
      state.quizAnswers[q.num] = picked;
      const wasNew = !state.kuisCompleted.includes(q.num);
      if (wasNew) {
        state.kuisCompleted.push(q.num);
        if (q.num < 5) justUnlockedKuisId = q.num + 1;
      }
      saveState();
      updateHUD();
      const praise = CORRECT_PRAISES[(q.num - 1) % CORRECT_PRAISES.length];
      window.GameAudio.correct(praise);
      spawnConfetti(26);

      const allDone = state.kuisCompleted.length === 5;
      showFeedbackModal({
        correct: true,
        title: `${praise} 🎉`,
        msg: `${q.fact} Kamu pintar mengenal warisan budaya Indonesia!`,
        btnText: allDone ? "Lihat Kesimpulan & Hasil 🏆" : "Kembali ke Peta Kuis ➡",
        onAction() {
          window.GameAudio.stopFeedbackVoice();
          if (allDone) goTo("kesimpulan");
          else {
            goTo("map-kuis");
            setTimeout(() => showToast(`Tantangan Soal ${getKuisUnlockedMax()} sekarang terbuka! 🌟`, 2600), 250);
          }
        }
      });
    } else {
      btn.classList.add("opt-wrong");
      btn.disabled = true;
      if (state.quizFirstAttempt[q.num] === undefined) {
        state.quizFirstAttempt[q.num] = false;
      }
      state.quizWrongCount++;
      saveState();

      const encourage = WRONG_ENCOURAGES[state.quizWrongCount % WRONG_ENCOURAGES.length];
      window.GameAudio.wrong(encourage);
      showFeedbackModal({
        correct: false,
        title: `${encourage} 💪`,
        msg: "Tidak apa-apa, tetap semangat ya! Salah itu bagian dari belajar. Coba lagi, kamu pasti bisa!",
        btnText: "Coba Lagi 🔁",
        onAction() {
          window.GameAudio.stopFeedbackVoice();
        }
      });
    }
  }

  function showFeedbackModal({ correct, title, msg, btnText, onAction }) {
    const card = $("feedback-card");
    card.classList.toggle("is-wrong", !correct);
    $("feedback-img").src = correct
      ? "assets/images/char/girl-cheer.png"
      : "assets/images/char/girl-encourage.png";
    $("feedback-title").textContent = title;
    $("feedback-msg").textContent = msg;
    const btn = $("feedback-btn");
    btn.textContent = btnText;
    btn.className = `game-btn btn-lg ${correct ? "btn-green" : "btn-primary"}`;
    btn.onclick = () => {
      window.GameAudio.click();
      $("modal-feedback").classList.add("hidden");
      if (onAction) onAction();
    };
    $("modal-feedback").classList.remove("hidden");
  }

  // ==================== REFLEKSI ====================
  function syncRefleksiForm() {
    document.querySelectorAll(".mood-btn").forEach(btn => {
      btn.classList.toggle("selected", btn.dataset.mood === state.refleksi.mood);
    });
    $("refleksi-favorit").value = state.refleksi.favorit || "";
    $("refleksi-janji").value = state.refleksi.janji || "";
  }

  // ==================== HASIL & PENGHARGAAN ====================
  function renderHasil() {
    const { firstRight, wrongCount, score } = calculateScore();
    $("hasil-nama").textContent = state.studentName || "Petualang";
    $("hasil-kelas").textContent = state.studentClass || "Kelas V SD";
    $("hasil-skor").textContent = score;
    $("hasil-benar").textContent = firstRight;
    $("hasil-salah").textContent = wrongCount;

    const starCount = Math.max(1, firstRight);
    $("award-stars").textContent = "⭐".repeat(starCount) + "☆".repeat(5 - starCount);

    let msg = "";
    if (score === 100) {
      msg = "Luar biasa! Nilai sempurna! Kamu benar-benar Penjaga Warisan Budaya Indonesia yang hebat! 🏆";
    } else if (score >= 80) {
      msg = "Hebat sekali! Pengetahuanmu tentang warisan budaya Indonesia sangat bagus! Terus jaga ya! 🌟";
    } else if (score >= 60) {
      msg = "Bagus! Kamu sudah mengenal banyak warisan budaya Indonesia. Terus belajar agar makin jago! 😊";
    } else {
      msg = "Tetap semangat! Kamu sudah menyelesaikan seluruh petualangan! Coba ulangi kuis untuk skor lebih tinggi ya! 💪";
    }
    $("hasil-pesan").textContent = msg;

    const refBox = $("hasil-refleksi-summary");
    if (state.refleksi.mood || state.refleksi.favorit || state.refleksi.janji) {
      refBox.classList.remove("hidden");
      refBox.innerHTML = `
        <strong>📝 Catatan Refleksimu:</strong><br>
        ${state.refleksi.mood ? `• Perasaan: ${state.refleksi.mood}<br>` : ""}
        ${state.refleksi.favorit ? `• Budaya Favorit: ${state.refleksi.favorit}<br>` : ""}
        ${state.refleksi.janji ? `• Janjiku: "${escapeHtml(state.refleksi.janji)}"` : ""}
      `;
    } else {
      refBox.classList.add("hidden");
    }

    spawnConfetti();
    window.GameAudio.victory("Selamat! Kamu telah menyelesaikan seluruh petualangan warisan budaya Indonesia!");
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function spawnConfetti(count = 42) {
    const layer = $("confetti-layer");
    if (!layer) return;
    layer.innerHTML = "";
    const colors = ["#ffcf2d", "#ff6b6b", "#4ecdc4", "#a855f7", "#34d399", "#fb923c", "#60a5fa"];
    for (let i = 0; i < count; i++) {
      const c = document.createElement("div");
      c.className = "confetti-piece";
      c.style.left = `${Math.random() * 100}%`;
      c.style.background = colors[i % colors.length];
      c.style.animationDuration = `${2.2 + Math.random() * 2.4}s`;
      c.style.animationDelay = `${Math.random() * 0.8}s`;
      c.style.width = `${8 + Math.random() * 8}px`;
      c.style.height = `${10 + Math.random() * 12}px`;
      layer.appendChild(c);
    }
  }

  // ==================== EVENT LISTENERS ====================
  function bindEvents() {
    // Cover inputs & start
    const nameInput = $("input-nama");
    const classInput = $("input-kelas");
    nameInput.value = state.studentName || "";
    classInput.value = state.studentClass || "";

    const syncCoverSaveButtons = () => {
      const hasProgress = !!(state.studentName && (state.lastActiveScreen || state.materiCompleted.length > 0 || state.kuisCompleted.length > 0));
      $("btn-reset-save").classList.toggle("hidden", !hasProgress);
      $("btn-continue-save").classList.toggle("hidden", !hasProgress);
    };
    syncCoverSaveButtons();

    $("btn-continue-save").addEventListener("click", () => {
      window.GameAudio.unlockAndStart();
      window.GameAudio.click();
      const resume = state.lastActiveScreen && state.lastActiveScreen !== "cover"
        ? state.lastActiveScreen
        : (state.materiCompleted.includes(4) ? "map-kuis" : "map-materi");
      goTo(resume);
    });

    const startAdventure = () => {
      window.GameAudio.unlockAndStart();
      const nama = nameInput.value.trim();
      const kelas = classInput.value.trim();
      if (!nama || !kelas) {
        window.GameAudio.wrong();
        const err = $("cover-error");
        err.classList.remove("hidden");
        err.style.animation = "none";
        void err.offsetWidth;
        err.style.animation = "";
        if (!nama) nameInput.focus();
        else classInput.focus();
        return;
      }
      $("cover-error").classList.add("hidden");
      state.studentName = nama;
      state.studentClass = kelas;
      saveState();
      window.GameAudio.click();
      window.GameAudio.playWelcome(false);
      goTo("petunjuk");
    };

    $("btn-mulai").addEventListener("click", startAdventure);
    nameInput.addEventListener("keydown", e => { if (e.key === "Enter") classInput.focus(); });
    classInput.addEventListener("keydown", e => { if (e.key === "Enter") startAdventure(); });

    // Kontrol Suara Sapaan Guru (Putar, Berhenti, Putar Ulang) di Cover & Popover
    const updateVoiceStatus = status => {
      const badge = $("cover-voice-status");
      const popTxt = $("pop-voice-status");
      if (status === "playing") {
        badge.textContent = "🔊 Sapaan guru sedang diputar... (musik diturunkan otomatis)";
        badge.classList.remove("hidden");
        popTxt.textContent = "🔊 Sedang diputar...";
      } else if (status === "ended") {
        badge.textContent = "✅ Sapaan guru selesai diputar.";
        badge.classList.remove("hidden");
        popTxt.textContent = "✅ Selesai diputar";
      } else if (status === "stopped") {
        badge.textContent = "■ Sapaan guru dihentikan.";
        badge.classList.remove("hidden");
        popTxt.textContent = "■ Dihentikan";
      } else if (status === "error") {
        badge.textContent = "⚠️ Klik tombol Putar untuk mendengarkan suara guru.";
        badge.classList.remove("hidden");
        popTxt.textContent = "⚠️ Coba klik Putar lagi";
      }
    };
    window.GameAudio.onNarrationState(updateVoiceStatus);
    window.GameAudio.onBgmError(msg => showToast(msg, 3400));

    const doPlayVoice = () => { window.GameAudio.playNarration(); };
    const doStopVoice = () => { window.GameAudio.stopNarration(); };
    const doReplayVoice = () => { window.GameAudio.replayNarration(); };

    $("btn-voice-play").addEventListener("click", doPlayVoice);
    $("btn-voice-stop").addEventListener("click", doStopVoice);
    $("btn-voice-replay").addEventListener("click", doReplayVoice);
    $("pop-voice-play").addEventListener("click", doPlayVoice);
    $("pop-voice-stop").addEventListener("click", doStopVoice);
    $("pop-voice-replay").addEventListener("click", doReplayVoice);

    // Buka dialog konfirmasi sebelum mereset progres
    $("btn-reset-save").addEventListener("click", () => {
      window.GameAudio.click();
      $("modal-reset-confirm").classList.remove("hidden");
    });

    // Reset progres hanya jika siswa benar-benar mengonfirmasi
    $("btn-confirm-reset").addEventListener("click", () => {
      window.GameAudio.click();
      $("modal-reset-confirm").classList.add("hidden");
      state = defaultState();
      saveState();
      nameInput.value = "";
      classInput.value = "";
      $("btn-reset-save").classList.add("hidden");
      $("btn-continue-save").classList.add("hidden");
      showToast("Progres telah direset. Siap memulai petualangan baru! ✨");
    });

    // Kontrol Musik Nusantara ON/OFF, Volume Slider & SFX ON/OFF
    const toggleMusic = () => {
      const wasPlaying = window.GameAudio.isMusicPlaying();
      const on = window.GameAudio.toggleMusic();
      updateHUD();
      if (!on) {
        showToast("♪ Musik Nusantara OFF", 1600);
      } else if (!wasPlaying) {
        showToast("♪ Musik Nusantara diputar", 1600);
      } else {
        showToast("♪ Musik Nusantara ON", 1600);
      }
    };
    const toggleSfx = () => {
      const on = window.GameAudio.toggleSfx();
      updateHUD();
      showToast(on ? "✨ Efek suara kuis ON" : "✨ Efek suara kuis OFF", 1600);
    };
    const onVolumeInput = e => {
      const pct = Number(e.target.value);
      window.GameAudio.setMusicVolume(pct / 100);
      updateHUD();
    };

    $("btn-hud-music").addEventListener("click", toggleMusic);
    $("btn-cover-music").addEventListener("click", toggleMusic);
    $("pop-toggle-music").addEventListener("click", toggleMusic);
    $("btn-cover-sfx").addEventListener("click", toggleSfx);
    $("pop-toggle-sfx").addEventListener("click", toggleSfx);
    $("cover-vol-slider").addEventListener("input", onVolumeInput);
    $("pop-vol-slider").addEventListener("input", onVolumeInput);

    // Popover Pengaturan Audio
    $("btn-hud-audio").addEventListener("click", (e) => {
      e.stopPropagation();
      window.GameAudio.click();
      $("audio-popover").classList.toggle("hidden");
    });
    $("btn-close-audio").addEventListener("click", () => {
      window.GameAudio.click();
      $("audio-popover").classList.add("hidden");
    });
    // Tutup popover audio saat klik/tap di luar popover atau menekan Escape
    document.addEventListener("click", (e) => {
      const pop = $("audio-popover");
      const trigger = $("btn-hud-audio");
      if (!pop.classList.contains("hidden") && !pop.contains(e.target) && !trigger.contains(e.target)) {
        pop.classList.add("hidden");
      }
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        $("audio-popover").classList.add("hidden");
        $("modal-detail").classList.add("hidden");
        $("modal-reset-confirm").classList.add("hidden");
      }
    });

    // Mulai musik pada gesture terpercaya (click/touchend/keydown) hingga musik benar-benar berputar
    const removeUnlockListeners = () => {
      document.removeEventListener("click", unlockGesture, true);
      document.removeEventListener("touchend", unlockGesture, true);
      document.removeEventListener("keydown", unlockGesture, true);
    };
    const unlockGesture = (e) => {
      if (e && e.target && e.target.closest && e.target.closest("#btn-cover-music, #btn-hud-music, #pop-toggle-music")) {
        return;
      }
      if (!window.GameAudio.isMusicOn()) {
        removeUnlockListeners();
        return;
      }
      if (!window.GameAudio.isMusicPlaying()) {
        window.GameAudio.unlockAndStart();
      }
    };
    document.addEventListener("click", unlockGesture, true);
    document.addEventListener("touchend", unlockGesture, true);
    document.addEventListener("keydown", unlockGesture, true);

    window.GameAudio.onMusicState((playing) => {
      if (playing) removeUnlockListeners();
      updateHUD();
    });

    // Cegah akses halaman terkunci via URL hash manual
    window.addEventListener("hashchange", () => {
      const hashScreen = (window.location.hash || "").replace(/^#/, "");
      if (hashScreen && $(`screen-${hashScreen}`)) {
        goTo(hashScreen);
      }
    });

    // HUD buttons
    $("btn-hud-home").addEventListener("click", () => {
      window.GameAudio.click();
      goTo("cover");
    });
    $("btn-hud-map").addEventListener("click", () => {
      window.GameAudio.click();
      const inQuiz = state.currentScreen.startsWith("quiz-") ||
        state.currentScreen === "map-kuis" ||
        state.currentScreen === "kesimpulan" ||
        state.currentScreen === "refleksi" ||
        state.currentScreen === "hasil" ||
        state.currentScreen === "penutup";
      goTo(inQuiz ? "map-kuis" : "map-materi");
    });
    $("btn-hud-full").addEventListener("click", () => {
      window.GameAudio.click();
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen?.().catch(() => {});
      } else {
        document.exitFullscreen?.().catch(() => {});
      }
    });

    // Generic data-nav buttons
    document.querySelectorAll("[data-nav]").forEach(btn => {
      btn.addEventListener("click", () => {
        window.GameAudio.click();
        goTo(btn.dataset.nav);
      });
    });

    // Close modal buttons
    document.querySelectorAll("[data-close-modal]").forEach(el => {
      el.addEventListener("click", () => {
        window.GameAudio.click();
        $(el.dataset.closeModal).classList.add("hidden");
      });
    });

    // Pos complete buttons
    $("btn-done-pos1").addEventListener("click", () => completeMateriPos(1));
    $("btn-done-pos2").addEventListener("click", () => completeMateriPos(2));
    $("btn-done-pos4").addEventListener("click", () => completeMateriPos(4));

    // Pos 3 tabs & buttons
    $("tab-benda").addEventListener("click", () => {
      window.GameAudio.click();
      renderPos3("benda");
    });
    $("tab-takbenda").addEventListener("click", () => {
      window.GameAudio.click();
      renderPos3("takbenda");
    });
    $("btn-pos3-back").addEventListener("click", () => {
      window.GameAudio.click();
      if (state.pos3Tab === "takbenda") renderPos3("benda");
      else goTo("map-materi");
    });
    $("btn-pos3-next").addEventListener("click", () => {
      if (state.pos3Tab === "benda") {
        window.GameAudio.click();
        renderPos3("takbenda");
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        completeMateriPos(3);
      }
    });

    // Transisi kuis
    $("btn-enter-kuis-map").addEventListener("click", () => {
      window.GameAudio.click();
      goTo("map-kuis");
    });

    // Refleksi mood picker & save
    document.querySelectorAll(".mood-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        window.GameAudio.pop();
        state.refleksi.mood = btn.dataset.mood;
        syncRefleksiForm();
        saveState();
      });
    });
    $("btn-save-refleksi").addEventListener("click", () => {
      state.refleksi.favorit = $("refleksi-favorit").value;
      state.refleksi.janji = $("refleksi-janji").value.trim();
      saveState();
      window.GameAudio.click();
      goTo("hasil");
    });

    // Hasil buttons
    $("btn-print-award").addEventListener("click", () => {
      window.GameAudio.click();
      window.print();
    });
    $("btn-ulang-kuis").addEventListener("click", () => {
      window.GameAudio.click();
      state.kuisCharPos = 0;
      state.kuisCompleted = [];
      state.quizFirstAttempt = {};
      state.quizAnswers = {};
      state.quizWrongCount = 0;
      saveState();
      showToast("Kuis direset! Ayo raih skor terbaik! 💪");
      goTo("map-kuis");
    });

    // Penutup -> Home
    $("btn-back-home-end").addEventListener("click", () => {
      window.GameAudio.click();
      $("btn-reset-save").classList.remove("hidden");
      $("btn-continue-save").classList.remove("hidden");
      goTo("cover");
    });
  }

  // ==================== INISIALISASI ====================
  document.addEventListener("DOMContentLoaded", () => {
    initStaticContent();
    bindEvents();
    updateHUD();
    // Selalu buka di Cover agar siswa menyapa layar utama lebih dulu
    goTo("cover");
    // Coba putar musik otomatis saat halaman dibuka (bila diblokir browser mobile, langsung menyala pada sentuhan pertama)
    window.GameAudio.tryAutoplay();
  });
})();
