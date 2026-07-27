/* =========================================================
   SURPRISE WEBSITE — SCRIPT
   Handles: loading screen, page navigation, login validation,
   video autoplay/continue, photo gallery, typing letter,
   final confetti + floating hearts/sparkles.
   ========================================================= */

document.addEventListener("DOMContentLoaded", () => {

  /* ---------------------------------------------------------
     0. CONFIG — edit these to personalize the gift
  --------------------------------------------------------- */

  // Allowed names for login (trimmed, case/space tolerant)
  const ALLOWED_NAMES = ["أم جيسيكا", "ملك", "ندى", "أم عز"];
  const REQUIRED_PASSWORD = "5/2012";

  // Photo gallery images — replace/add files in the images/ folder
  const galleryImages = [
    "images/photo1.jpg",
    "images/photo2.jpg",
    "images/photo3.jpg",
    "images/photo4.jpg",
    "images/photo5.jpg",
  ];

  const letterMessage =
    "بحبك اوي و ان شاء الله كل حاجه هتعدي و هتكون احسن من الاول كمان\n" +
    "و انا عارفه انك اشطر واحده في الدنيا طبعا ❤️\n" +
    "و هتحكيلي على حوار احمد امتى انا زهقتتت ";

  /* ---------------------------------------------------------
     1. SHARED HELPERS
  --------------------------------------------------------- */

  const screens = document.querySelectorAll(".screen");

  /** Smoothly switch from the current active screen to `id`. */
  function showScreen(id) {
    const current = document.querySelector(".screen.active");
    const next = document.getElementById(id);
    if (!next || current === next) return;

    if (current) {
      current.classList.add("leaving");
      current.classList.remove("active");
      setTimeout(() => current.classList.remove("leaving"), 500);
    }

    // slight delay so the fade-out is visible before fade-in starts
    setTimeout(() => next.classList.add("active"), 120);
  }

  /* ---------------------------------------------------------
     2. FLOATING HEARTS + SPARKLES (ambient decoration)
  --------------------------------------------------------- */

  const heartsContainer = document.getElementById("hearts-container");
  const sparklesContainer = document.getElementById("sparkles-container");
  const heartEmojis = ["💗", "💕", "😉", "😚", "❤️"];

  function spawnHeart() {
    const heart = document.createElement("span");
    heart.className = "floating-heart";
    heart.textContent = heartEmojis[Math.floor(Math.random() * heartEmojis.length)];

    const left = Math.random() * 100;
    const duration = 6 + Math.random() * 6; // 6-12s
    const size = 16 + Math.random() * 18;
    const drift = (Math.random() - 0.5) * 160;
    const spin = (Math.random() - 0.5) * 60;

    heart.style.left = left + "vw";
    heart.style.fontSize = size + "px";
    heart.style.animationDuration = duration + "s";
    heart.style.setProperty("--drift", drift + "px");
    heart.style.setProperty("--spin", spin + "deg");

    heartsContainer.appendChild(heart);
    setTimeout(() => heart.remove(), duration * 1000 + 200);
  }

  function spawnSparkle() {
    const sparkle = document.createElement("span");
    sparkle.className = "sparkle";
    sparkle.style.left = Math.random() * 100 + "vw";
    sparkle.style.top = Math.random() * 100 + "vh";
    sparkle.style.animationDuration = 1.5 + Math.random() * 2 + "s";
    sparklesContainer.appendChild(sparkle);
    setTimeout(() => sparkle.remove(), 4000);
  }

  setInterval(spawnHeart, 900);
  setInterval(spawnSparkle, 500);
  // seed a few immediately so the page doesn't feel empty on load
  for (let i = 0; i < 6; i++) setTimeout(spawnSparkle, i * 150);

  /* ---------------------------------------------------------
     3. LOADING SCREEN → WELCOME PAGE (2 seconds)
  --------------------------------------------------------- */

  setTimeout(() => showScreen("welcome-page"), 2000);

  /* ---------------------------------------------------------
     4. WELCOME PAGE → LOGIN PAGE
  --------------------------------------------------------- */

  document.getElementById("start-btn").addEventListener("click", () => {
    showScreen("login-page");
  });

  /* ---------------------------------------------------------
     5. LOGIN PAGE — validation + success animation
  --------------------------------------------------------- */

  const loginForm = document.getElementById("login-form");
  const loginError = document.getElementById("login-error");
  const loginSuccess = document.getElementById("login-success");

  /** Normalize Arabic text so extra spaces/diacritics don't break matching. */
  function normalize(str) {
    return str.trim().replace(/\s+/g, " ");
  }

  loginForm.addEventListener("submit", (e) => {
    e.preventDefault();

    const name = normalize(document.getElementById("name-input").value);
    const password = document.getElementById("password-input").value.trim();

    const isNameAllowed = ALLOWED_NAMES.some((n) => normalize(n) === name);
    const isPasswordCorrect = password === REQUIRED_PASSWORD;

    if (isNameAllowed && isPasswordCorrect) {
      loginError.classList.add("hidden");
      loginSuccess.classList.remove("hidden");

      setTimeout(() => {
        loginSuccess.classList.add("hidden");
        showScreen("video-page");
        startVideo();
      }, 1600);
    } else {
      // restart the shake/fade animation even if shown before
      loginError.classList.remove("hidden");
      loginError.style.animation = "none";
      void loginError.offsetWidth; // force reflow to replay animation
      loginError.style.animation = "";
    }
  });

  /* ---------------------------------------------------------
     6. VIDEO PAGE — full-screen playback, auto-continue
  --------------------------------------------------------- */

  const video = document.getElementById("surprise-video");
  const videoPlaceholder = document.getElementById("video-placeholder");
  const skipVideoBtn = document.getElementById("skip-video-btn");

  function startVideo() {
    try {
      video.currentTime = 0;
    } catch (err) {
      // Some browsers throw if the video has no valid source yet — ignore and continue
    }

    try {
      const playPromise = video.play();
      if (playPromise !== undefined) {
        playPromise.catch(() => {
          // Autoplay was blocked or the file is missing/unreadable — show placeholder
          showVideoPlaceholder();
        });
      }
    } catch (err) {
      showVideoPlaceholder();
    }

    // Safety net: if nothing has actually started playing shortly after we
    // tried (missing file, wrong codec, or a browser that fails silently
    // without firing "error"), fall back to the placeholder automatically.
    setTimeout(() => {
      const notPlaying = video.paused || video.currentTime === 0 || video.readyState < 2;
      if (notPlaying) showVideoPlaceholder();
    }, 2500);
  }

  function showVideoPlaceholder() {
    video.classList.add("hidden");
    video.pause();
    videoPlaceholder.classList.remove("hidden");
  }

  // If the video file doesn't exist yet, fall back gracefully
  video.addEventListener("error", showVideoPlaceholder);

  // When the video finishes, move on to the gallery automatically
  video.addEventListener("ended", () => {
    showScreen("gallery-page");
    startGalleryAutoSlide();
  });

  skipVideoBtn.addEventListener("click", () => {
    showScreen("gallery-page");
    startGalleryAutoSlide();
  });

  /* ---------------------------------------------------------
     7. PHOTO GALLERY — auto slide, prev/next, fade + zoom
  --------------------------------------------------------- */

  const galleryTrack = document.getElementById("gallery-track");
  const galleryDots = document.getElementById("gallery-dots");
  let currentSlide = 0;
  let galleryTimer = null;

  // Build slides + dots from the galleryImages config
  galleryImages.forEach((src, i) => {
    const img = document.createElement("img");
    img.src = src;
    img.alt = "ذكرى حلوة";
    img.className = "gallery-slide" + (i === 0 ? " active" : "");
    img.loading = "lazy";
    img.addEventListener("error", () => {
      // Replace broken image with a soft text placeholder
      const div = document.createElement("div");
      div.className = "gallery-slide placeholder" + (i === 0 ? " active" : "");
      div.textContent = "ضيفي صورتك هنا 💕 (" + src + ")";
      img.replaceWith(div);
    });
    galleryTrack.appendChild(img);

    const dot = document.createElement("span");
    if (i === 0) dot.classList.add("active");
    dot.addEventListener("click", () => goToSlide(i));
    galleryDots.appendChild(dot);
  });

  function goToSlide(index) {
    const slides = galleryTrack.querySelectorAll(".gallery-slide");
    const dots = galleryDots.querySelectorAll("span");
    if (!slides.length) return;

    slides[currentSlide]?.classList.remove("active");
    dots[currentSlide]?.classList.remove("active");

    currentSlide = (index + slides.length) % slides.length;

    slides[currentSlide].classList.add("active");
    dots[currentSlide].classList.add("active");
  }

  function startGalleryAutoSlide() {
    stopGalleryAutoSlide();
    galleryTimer = setInterval(() => goToSlide(currentSlide + 1), 3000);
  }
  function stopGalleryAutoSlide() {
    if (galleryTimer) clearInterval(galleryTimer);
  }

  document.getElementById("gallery-next").addEventListener("click", () => {
    goToSlide(currentSlide + 1);
    startGalleryAutoSlide(); // reset timer after manual interaction
  });
  document.getElementById("gallery-prev").addEventListener("click", () => {
    goToSlide(currentSlide - 1);
    startGalleryAutoSlide();
  });

  document.getElementById("gallery-continue-btn").addEventListener("click", () => {
    stopGalleryAutoSlide();
    showScreen("letter-page");
    startTypingLetter();
  });

  /* ---------------------------------------------------------
     8. LETTER PAGE — typewriter effect
  --------------------------------------------------------- */

  const letterTextEl = document.getElementById("letter-text");
  const letterCursor = document.getElementById("letter-cursor");
  const letterContinueBtn = document.getElementById("letter-continue-btn");
  let typingStarted = false;

  function startTypingLetter() {
    if (typingStarted) return; // only type once
    typingStarted = true;

    let i = 0;
    letterTextEl.textContent = "";
    letterContinueBtn.classList.add("hidden");

    const typing = setInterval(() => {
      letterTextEl.textContent += letterMessage.charAt(i);
      i++;
      if (i >= letterMessage.length) {
        clearInterval(typing);
        letterCursor.style.display = "none";
        letterContinueBtn.classList.remove("hidden");
      }
    }, 45); // typing speed
  }

  letterContinueBtn.addEventListener("click", () => {
    showScreen("final-page");
    startConfetti();
  });

  /* ---------------------------------------------------------
     9. FINAL PAGE — confetti animation
  --------------------------------------------------------- */

  const confettiCanvas = document.getElementById("confetti-canvas");
  const ctx = confettiCanvas.getContext("2d");
  let confettiParticles = [];
  let confettiAnimationId = null;
  const confettiColors = ["#ff8fab", "#e0568c", "#ffe3ec", "#d9a441", "#ffffff"];

  function resizeCanvas() {
    confettiCanvas.width = window.innerWidth;
    confettiCanvas.height = window.innerHeight;
  }
  window.addEventListener("resize", resizeCanvas);
  resizeCanvas();

  function createConfettiParticles() {
    confettiParticles = [];
    const count = Math.min(140, Math.floor(window.innerWidth / 4));
    for (let i = 0; i < count; i++) {
      confettiParticles.push({
        x: Math.random() * confettiCanvas.width,
        y: -20 - Math.random() * confettiCanvas.height,
        size: 4 + Math.random() * 6,
        speed: 1.5 + Math.random() * 3,
        drift: (Math.random() - 0.5) * 2,
        angle: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.2,
        color: confettiColors[Math.floor(Math.random() * confettiColors.length)],
      });
    }
  }

  function drawConfetti() {
    ctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);

    confettiParticles.forEach((p) => {
      p.y += p.speed;
      p.x += p.drift;
      p.angle += p.spin;

      if (p.y > confettiCanvas.height + 20) {
        p.y = -20;
        p.x = Math.random() * confettiCanvas.width;
      }

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
      ctx.restore();
    });

    confettiAnimationId = requestAnimationFrame(drawConfetti);
  }

  function startConfetti() {
    createConfettiParticles();
    if (confettiAnimationId) cancelAnimationFrame(confettiAnimationId);
    drawConfetti();
  }

  function stopConfetti() {
    if (confettiAnimationId) cancelAnimationFrame(confettiAnimationId);
    ctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
  }

  /* ---------------------------------------------------------
     10. RESTART — back to the very beginning
  --------------------------------------------------------- */

  document.getElementById("restart-btn").addEventListener("click", () => {
    stopConfetti();
    stopGalleryAutoSlide();
    goToSlide(0);
    typingStarted = false;
    letterCursor.style.display = "inline-block";
    video.pause();
    showScreen("welcome-page");
  });

});
