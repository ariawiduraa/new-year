/**
 * Application controller: loads message.txt (with loading/empty/error states and
 * file:// fallback), live 2027 countdown, envelope open/close, reading progress,
 * always-on fireworks, and full-sky "HAPPY NEW YEAR 2027" fireworks show mode.
 */
(function () {
  "use strict";

  const FALLBACK_MESSAGE = [
    "Sebelum tahun ini benar-benar berakhir, ada satu hal yang ingin aku sampaikan.",
    "",
    "Terima kasih.",
    "",
    "Terima kasih karena pernah hadir di tahun ini. Di antara hari-hari yang terasa biasa saja, ternyata ada hal-hal sederhana yang jadi lebih berarti hanya karena ada kamu di dalamnya.",
    "",
    "Aku nggak tahu, tahun depan kita masih akan saling menyapa, saling bertukar cerita, atau justru menjadi dua orang asing yang bahkan sudah nggak tahu bagaimana kabar satu sama lain.",
    "",
    "Tapi, nggak apa-apa. Aku mulai mengerti bahwa nggak semua orang yang hadir dalam hidup kita memang ditakdirkan untuk menetap. Ada yang datang untuk menemani perjalanan, memberi kenangan, lalu perlahan pergi dengan jalannya masing-masing.",
    "",
    "Dan kalau selama ini kehadiranku pernah membuatmu nggak nyaman, kalau kata-kataku pernah menyakitimu, atau kalau tanpa sadar aku pernah menjadi beban dalam hidupmu, aku minta maaf.",
    "",
    "Untuk tahun yang baru, aku akan belajar memberi jarak. Bukan karena aku membencimu, bukan juga karena semua rasa dan kenangan itu tiba-tiba hilang. Aku hanya nggak ingin memaksakan diri untuk tetap tinggal di tempat yang mungkin sudah nggak menyediakan ruang untukku.",
    "",
    "Aku nggak akan meminta kamu melupakan apa pun. Simpan saja kenangan yang menurutmu layak untuk diingat, dan lepaskan apa pun yang memang sudah waktunya dilepaskan.",
    "",
    "Karena ternyata, menyayangi seseorang juga berarti belajar menerima bahwa kita nggak selalu bisa berjalan bersamanya sampai akhir.",
    "",
    "Selamat menyambut tahun yang baru.",
    "",
    "Semoga tahun depan hidupmu dipenuhi hal-hal baik. Semoga kamu menemukan banyak alasan untuk tersenyum, bertemu orang-orang yang bisa membuatmu merasa cukup, dan mendapatkan kebahagiaan yang selama ini kamu cari.",
    "",
    "Biarkan tahun ini membawa pergi apa yang memang sudah waktunya selesai, dan biarkan tahun depan memberi kita kesempatan untuk memulai kembali.",
    "",
    "**Terima kasih untuk semua yang pernah ada. Sampai jumpa di cerita yang berbeda.**",
    "",
    "Semoga kali ini, kita sama-sama menemukan bahagia, meskipun bukan lagi bersama."
  ].join("\n");

  const canvas = document.getElementById("fireworks-canvas");
  const btnSound = document.getElementById("btn-sound");
  const soundLabel = document.getElementById("sound-label");
  const btnMotion = document.getElementById("btn-motion");
  const motionLabel = document.getElementById("motion-label");
  const btnSalvo = document.getElementById("btn-salvo");

  const countdownLabel = document.getElementById("countdown-label");
  const countdownGrid = document.getElementById("countdown-grid");
  const countdownArrived = document.getElementById("countdown-arrived");
  const cdHours = document.getElementById("cd-hours");
  const cdMinutes = document.getElementById("cd-minutes");
  const cdSeconds = document.getElementById("cd-seconds");

  const openingStage = document.getElementById("opening-stage");
  const letterSection = document.getElementById("letter-section");
  const letterPaper = letterSection.querySelector(".letter-paper");
  const letterHeading = document.getElementById("letter-heading");
  const letterStatus = document.getElementById("letter-status");
  const letterBody = document.getElementById("letter-body");
  const progressFill = document.getElementById("reading-progress-fill");

  const btnOpenLetter = document.getElementById("btn-open-letter");
  const btnCloseLetter = document.getElementById("btn-close-letter");
  const btnFinale = document.getElementById("btn-finale");

  const skyWatchBar = document.getElementById("sky-watch-bar");
  const btnReturnLetter = document.getElementById("btn-return-letter");
  const btnEncore = document.getElementById("btn-encore");
  const liveAnnouncer = document.getElementById("live-announcer");

  const audio = new window.FireworksAudio();
  const sky = new window.FireworksSky(canvas, audio);

  let letterLoaded = false;
  let previousView = "opening"; // "opening" | "letter"

  function announce(message) {
    liveAnnouncer.textContent = "";
    requestAnimationFrame(function () {
      liveAnnouncer.textContent = message;
    });
  }

  function updateSoundUI() {
    const on = audio.isEnabled();
    btnSound.setAttribute("aria-pressed", String(on));
    soundLabel.textContent = on ? "Suara: Nyala" : "Suara: Mati";
  }

  function updateMotionUI() {
    const paused = !sky.isRunning();
    btnMotion.setAttribute("aria-pressed", String(paused));
    motionLabel.textContent = paused ? "Putar Langit" : "Jeda Langit";
  }

  // Live countdown to 1 January 2027 00:00:00 local time
  function updateCountdown() {
    const now = new Date();
    const target = new Date(2027, 0, 1, 0, 0, 0);
    const diff = target.getTime() - now.getTime();

    if (diff <= 0) {
      countdownLabel.textContent = "Malam Pergantian Tahun";
      countdownGrid.hidden = true;
      countdownArrived.hidden = false;
      return;
    }

    const totalSec = Math.floor(diff / 1000);
    const hours = Math.floor(totalSec / 3600);
    const minutes = Math.floor((totalSec % 3600) / 60);
    const seconds = totalSec % 60;

    const pad = function (n) {
      return String(n).padStart(2, "0");
    };

    countdownLabel.textContent = "Menuju Tengah Malam 2027";
    countdownGrid.hidden = false;
    countdownArrived.hidden = true;
    cdHours.textContent = pad(hours);
    cdMinutes.textContent = pad(minutes);
    cdSeconds.textContent = pad(seconds);
  }

  function updateReadingProgress() {
    if (letterSection.hidden) return;
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    if (docHeight <= 0) {
      progressFill.style.width = "100%";
      return;
    }
    const pct = Math.max(0, Math.min(100, (scrollTop / docHeight) * 100));
    progressFill.style.width = pct.toFixed(1) + "%";
  }

  function renderStatus(state, text, showRetry) {
    letterStatus.hidden = false;
    letterStatus.dataset.state = state;
    letterStatus.textContent = "";

    const msg = document.createElement("p");
    msg.style.margin = "0";
    msg.textContent = text;
    letterStatus.appendChild(msg);

    if (showRetry) {
      const wrap = document.createElement("div");
      wrap.className = "letter-status-actions";

      const retryBtn = document.createElement("button");
      retryBtn.type = "button";
      retryBtn.className = "paper-btn paper-btn-secondary";
      retryBtn.textContent = "Coba Muat Ulang";
      retryBtn.addEventListener("click", function () {
        loadLetterMessage();
      });

      wrap.appendChild(retryBtn);
      letterStatus.appendChild(wrap);
    }
  }

  function renderMessageText(rawText) {
    const trimmed = rawText.trim();
    letterBody.textContent = "";

    if (!trimmed) {
      renderStatus(
        "empty",
        "Berkas message.txt masih kosong. Tambahkan isi surat di message.txt lalu muat ulang.",
        true
      );
      return;
    }

    letterStatus.hidden = true;
    const blocks = trimmed.split(/\r?\n\s*\r?\n/);

    blocks.forEach(function (block) {
      const line = block.trim();
      if (!line) return;

      const p = document.createElement("p");

      if (/^\*\*[\s\S]+\*\*$/.test(line)) {
        p.className = "letter-emphasis";
        p.textContent = line.slice(2, -2).trim();
      } else {
        if (line.length <= 28) {
          p.className = "letter-short-beat";
        }
        p.textContent = line;
      }

      letterBody.appendChild(p);
    });

    letterLoaded = true;
    updateReadingProgress();
  }

  async function loadLetterMessage() {
    renderStatus("loading", "Memuat isi surat dari message.txt...", false);

    if (window.location.protocol === "file:") {
      renderMessageText(FALLBACK_MESSAGE);
      return;
    }

    try {
      const response = await fetch("./message.txt", { cache: "no-store" });
      if (!response.ok) {
        throw new Error("HTTP " + response.status);
      }
      const text = await response.text();
      renderMessageText(text);
    } catch (err) {
      renderStatus(
        "error",
        "Gagal memuat message.txt (" + err.message + "). Pastikan file message.txt tersedia di folder yang sama.",
        true
      );
    }
  }

  function openLetter() {
    if (!audio.isEnabled()) {
      audio.setEnabled(true);
      updateSoundUI();
    }

    skyWatchBar.hidden = true;
    openingStage.hidden = true;
    letterSection.hidden = false;
    btnOpenLetter.setAttribute("aria-expanded", "true");
    previousView = "letter";

    letterPaper.classList.remove("is-entering");
    void letterPaper.offsetWidth;
    letterPaper.classList.add("is-entering");

    if (!letterLoaded) {
      loadLetterMessage();
    }

    if (sky.isRunning()) {
      sky.launchVolley(3);
    }

    letterHeading.focus({ preventScroll: false });
    window.scrollTo({ top: 0, behavior: "smooth" });
    updateReadingProgress();
    announce("Surat tahun baru dibuka.");
  }

  function closeLetter() {
    skyWatchBar.hidden = true;
    letterSection.hidden = true;
    openingStage.hidden = false;
    btnOpenLetter.setAttribute("aria-expanded", "false");
    previousView = "opening";
    btnOpenLetter.focus();
    announce("Surat dilipat kembali ke amplop.");
  }

  // Enter clear full-sky view and launch the giant "HAPPY NEW YEAR 2027" fireworks show
  function triggerHappyNewYearShow() {
    if (!audio.isEnabled()) {
      audio.setEnabled(true);
      updateSoundUI();
    }

    if (!letterSection.hidden) {
      previousView = "letter";
      btnReturnLetter.textContent = "Kembali ke Surat";
    } else if (!openingStage.hidden) {
      previousView = "opening";
      btnReturnLetter.textContent = "Kembali ke Amplop";
    }

    openingStage.hidden = true;
    letterSection.hidden = true;
    skyWatchBar.hidden = false;

    sky.launchHappyNewYearShow();
    updateMotionUI();
    window.scrollTo({ top: 0, behavior: "smooth" });
    announce("Pertunjukan kembang api Happy New Year 2027 diluncurkan.");
  }

  function exitSkyWatchMode() {
    skyWatchBar.hidden = true;
    if (previousView === "letter") {
      letterSection.hidden = false;
      letterHeading.focus({ preventScroll: false });
      updateReadingProgress();
    } else {
      openingStage.hidden = false;
      btnOpenLetter.focus();
    }
  }

  // Controls
  btnSound.addEventListener("click", function () {
    const next = !audio.isEnabled();
    audio.setEnabled(next);
    updateSoundUI();
    announce(next ? "Suara kembang api dinyalakan." : "Suara kembang api dimatikan.");
    if (next && sky.isRunning()) {
      sky.launchVolley(2);
    }
  });

  btnMotion.addEventListener("click", function () {
    if (sky.isRunning()) {
      sky.pause();
      announce("Animasi kembang api dijeda.");
    } else {
      sky.start();
      sky.launchVolley(2);
      announce("Animasi kembang api diputar.");
    }
    updateMotionUI();
  });

  btnSalvo.addEventListener("click", triggerHappyNewYearShow);
  btnFinale.addEventListener("click", triggerHappyNewYearShow);

  btnReturnLetter.addEventListener("click", exitSkyWatchMode);
  btnEncore.addEventListener("click", function () {
    if (!audio.isEnabled()) {
      audio.setEnabled(true);
      updateSoundUI();
    }
    sky.launchHappyNewYearShow();
    updateMotionUI();
    announce("Kembang api Happy New Year diluncurkan lagi.");
  });

  btnOpenLetter.addEventListener("click", openLetter);
  btnCloseLetter.addEventListener("click", closeLetter);

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
      if (!skyWatchBar.hidden) {
        exitSkyWatchMode();
      } else if (!letterSection.hidden) {
        closeLetter();
      }
    }
  });

  window.addEventListener("scroll", updateReadingProgress, { passive: true });

  // Click anywhere on the open midnight sky to launch a firework there
  canvas.addEventListener("click", function (event) {
    if (!sky.isRunning()) {
      sky.start();
      updateMotionUI();
    }
    sky.launchTo(event.clientX, event.clientY);
  });

  // Always-on fireworks by default (user-requested), with Jeda Langit pause control available
  sky.start();
  setTimeout(function () {
    if (sky.isRunning()) {
      sky.launchVolley(3);
    }
  }, 220);

  updateCountdown();
  setInterval(updateCountdown, 1000);
  updateSoundUI();
  updateMotionUI();
  loadLetterMessage();
})();
