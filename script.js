document.addEventListener("DOMContentLoaded", function () {

  const canvas = document.getElementById("treeCanvas");
  const ctx = canvas ? canvas.getContext("2d") : null;

  const button = document.getElementById("beginBtn");

  // Scroll buttons
  const scrollExploreBtn = document.getElementById("scrollExploreBtn");
  const scrollToNoteBtn = document.getElementById("scrollToNoteBtn");
  const memoriesSection = document.getElementById("memories");
  const noteSection = document.getElementById("note");

  if (scrollExploreBtn && memoriesSection) {
    scrollExploreBtn.addEventListener("click", function () {
      memoriesSection.scrollIntoView({
        behavior: "smooth"
      });
    });
  }

  if (scrollToNoteBtn && noteSection) {
    scrollToNoteBtn.addEventListener("click", function () {
      noteSection.scrollIntoView({
        behavior: "smooth"
      });
    });
  }

  // Background birthday music
  const music = new Audio("birthday-instrumental.mp3.mp3");
  music.loop = true;
  music.volume = 0.5;

  let musicStarted = false;

  const colors = [
    "#ff5fa2", "#ff8fc2", "#ffbd54",
    "#ffdf76", "#d68bff", "#ff466e",
    "#f5a4dc", "#fff0a6"
  ];

  let flowers = [];
  let sparkles = [];
  let width, height;
  let animationStart = null;
  let hasStarted = false;

  function resizeCanvas() {
    if (!canvas || !ctx) return;

    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    width = rect.width;
    height = rect.height;

    canvas.width = width * dpr;
    canvas.height = height * dpr;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    flowers = [];
    sparkles = [];

    // =========================
    // GENERATE FULLER FLOWER CANOPY
    // =========================

    const cx = width / 2;
    const cy = height * 0.36;

    // Expand the flower canopy to cover more branches
    const rx = Math.min(width * 0.46, 290);
    const ry = Math.min(height * 0.38, 245);

    // Generate flowers across the expanded canopy
    for (let i = 0; i < 700; i++) {

      let x, y;

      do {
        x = Math.random() * 2 - 1;
        y = Math.random() * 2 - 1;
      } while (
        Math.pow(x * x + y * y - 1, 3) -
        x * x * y * y * y > 0
      );

      flowers.push({
        x: cx + x * rx,
        y: cy + y * ry,
        size: 1.3 + Math.random() * 1.8,
        color: colors[Math.floor(Math.random() * colors.length)],
        delay: Math.random() * 1.6,
        angle: Math.random() * 6.28
      });
    }

    // Generate finishing sparkles
    for (let i = 0; i < 22; i++) {
      sparkles.push({
        x: Math.random() * width,
        y: Math.random() * height * 0.75,
        size: 1 + Math.random() * 2,
        phase: Math.random() * Math.PI * 2
      });
    }
  }

  // Smooth animation curve
  function ease(t) {
    return t * t * (3 - 2 * t);
  }

  // Gradually grow each branch
  function drawBranch(x, y, length, angle, depth, progress, level) {

    if (depth === 0) return;

    const start = level * 0.085;

    const growth = Math.max(
      0,
      Math.min(1, (progress - start) / 0.48)
    );

    if (growth <= 0) return;

    const t = ease(growth);

    const endX = x + Math.cos(angle) * length;
    const endY = y + Math.sin(angle) * length;

    const controlX = x + Math.cos(angle) * length * 0.5;
    const controlY = y + Math.sin(angle) * length * 0.5;

    const curveX =
      (1 - t) * (1 - t) * x +
      2 * (1 - t) * t * controlX +
      t * t * endX;

    const curveY =
      (1 - t) * (1 - t) * y +
      2 * (1 - t) * t * controlY +
      t * t * endY;

    const subControlX = x + (controlX - x) * t;
    const subControlY = y + (controlY - y) * t;

    ctx.beginPath();
    ctx.moveTo(x, y);

    ctx.quadraticCurveTo(
      subControlX,
      subControlY,
      curveX,
      curveY
    );

    ctx.strokeStyle = "#c77c9c";
    ctx.lineWidth = depth * 1.1;
    ctx.lineCap = "round";
    ctx.stroke();

    if (growth > 0.88) {

      drawBranch(
        endX, endY,
        length * 0.72,
        angle - 0.55,
        depth - 1,
        progress,
        level + 1
      );

      drawBranch(
        endX, endY,
        length * 0.72,
        angle + 0.55,
        depth - 1,
        progress,
        level + 1
      );
    }
  }

  // Draw individual flowers
  function drawFlower(f, opacity) {

    ctx.save();

    ctx.translate(f.x, f.y);
    ctx.rotate(f.angle);
    ctx.globalAlpha = opacity;

    for (let i = 0; i < 5; i++) {

      ctx.rotate(Math.PI * 2 / 5);

      ctx.beginPath();

      ctx.ellipse(
        0, -3 * f.size,
        2 * f.size,
        3 * f.size,
        0, 0, Math.PI * 2
      );

      ctx.fillStyle = f.color;
      ctx.fill();
    }

    ctx.beginPath();
    ctx.arc(0, 0, f.size, 0, Math.PI * 2);

    ctx.fillStyle = "#fff0b5";
    ctx.fill();

    ctx.restore();
  }

  // Gentle golden finishing sparkles
  function drawSparkles(elapsed) {

    const progress = Math.min(
      1,
      Math.max(0, (elapsed - 4.1) / 1.1)
    );

    sparkles.forEach(function (s) {

      const opacity =
        progress *
        (0.35 + 0.45 * Math.sin(elapsed * 2 + s.phase));

      ctx.save();

      ctx.globalAlpha = Math.max(0, opacity);
      ctx.fillStyle = "#ffe6a1";

      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    });
  }

  // Main tree animation
  function animate(timestamp) {

    if (!animationStart) animationStart = timestamp;

    const elapsed = (timestamp - animationStart) / 1000;

    ctx.clearRect(0, 0, width, height);

    const cx = width / 2;
    const base = height * 0.84;

    const treeProgress = ease(
      Math.min(1, elapsed / 3)
    );

    drawBranch(
      cx,
      base,
      Math.min(height * 0.23, 150),
      -Math.PI / 2,
      8,
      treeProgress,
      0
    );

    flowers.forEach(function (flower) {

      const opacity = Math.min(
        1,
        Math.max(0, (elapsed - 1.8 - flower.delay) * 1.5)
      );

      if (opacity > 0) {
        drawFlower(flower, opacity);
      }
    });

    if (elapsed > 4.1) {
      drawSparkles(elapsed);
    }

    if (elapsed < 5.6) {
      requestAnimationFrame(animate);
    }
  }

  // Start the tree only once
  function startTree() {

    if (!canvas || !ctx || hasStarted) return;

    hasStarted = true;

    resizeCanvas();

    animationStart = null;

    requestAnimationFrame(animate);
  }

  // Birthday button
  if (button) {
    button.addEventListener("click", function () {

      startTree();

      if (!musicStarted) {

        musicStarted = true;

        music.play().then(function () {

          console.log("Birthday music started!");

        }).catch(function (error) {

          musicStarted = false;
          console.error("Music playback failed:", error);

        });

      }

    });
  }

  // =========================
  // CHOPPER BIRTHDAY SEQUENCE
  // =========================

  const chopperDialogue = document.getElementById("chopperDialogue");
  const chopperText = document.getElementById("chopperText");
  const chopperNextBtn = document.getElementById("chopperNextBtn");
  const chopperCharacter = document.querySelector(".chopper-character");

  const birthdayCakeArea = document.getElementById("birthdayCakeArea");
  const blowCandlesBtn = document.getElementById("blowCandlesBtn");
  const chopperCelebration = document.getElementById("chopperCelebration");
  const cakePlaceholder = document.querySelector(".cake-placeholder");

  const chopperMessages = [
    "Happy birthday, Shivani! I brought you something! 🎂",
    "It's a special birthday cake, made with lots of love and strawberries! 🍓",
    "Now close your eyes, make a wish, and get ready! ✨"
  ];

  let dialogueIndex = 0;
  let candlesBlownOut = false;

  // Prepare the birthday sequence
  if (birthdayCakeArea) {
    birthdayCakeArea.hidden = true;
  }

  if (chopperNextBtn && chopperText && chopperDialogue) {

    chopperNextBtn.addEventListener("click", function () {

      dialogueIndex++;

      if (dialogueIndex < chopperMessages.length) {

        chopperText.textContent = chopperMessages[dialogueIndex];

      } else {

        chopperDialogue.hidden = true;

        if (birthdayCakeArea) {

          birthdayCakeArea.hidden = false;

          birthdayCakeArea.scrollIntoView({
            behavior: "smooth",
            block: "center"
          });

        }

        if (blowCandlesBtn) {
          blowCandlesBtn.hidden = false;
        }

      }

    });

  }

  // =========================
  // BLOW OUT THE CANDLES
  // =========================

  if (blowCandlesBtn) {

    blowCandlesBtn.addEventListener("click", function () {

      if (candlesBlownOut) return;

      candlesBlownOut = true;

      blowCandlesBtn.disabled = true;
      blowCandlesBtn.textContent = "Candles blown out! ♡";

      // Trigger smoke and cake sparkle
      if (cakePlaceholder) {
        cakePlaceholder.classList.add("candles-blown-out");
      }

      // Give the smoke animation time to finish
      setTimeout(function () {

        if (birthdayCakeArea) {
          birthdayCakeArea.hidden = true;
        }

        if (chopperCelebration) {

          chopperCelebration.hidden = false;

          chopperCelebration.scrollIntoView({
            behavior: "smooth",
            block: "center"
          });

        }

        // Give Chopper a little celebration animation
        if (chopperCharacter) {

          chopperCharacter.animate(
            [
              { transform: "translateY(0) rotate(0deg)" },
              { transform: "translateY(-14px) rotate(-3deg)" },
              { transform: "translateY(0) rotate(3deg)" },
              { transform: "translateY(-7px) rotate(0deg)" },
              { transform: "translateY(0) rotate(0deg)" }
            ],
            {
              duration: 900,
              easing: "ease-in-out"
            }
          );

        }

      }, 1500);

    });

  }

  // =========================
  // SCROLL REVEAL ANIMATION
  // =========================

  const observer = new IntersectionObserver(
    function (entries) {

      entries.forEach(function (entry) {

        if (entry.isIntersecting) {

          entry.target.classList.add("section-visible");

          observer.unobserve(entry.target);
        }
      });

    },
    { threshold: 0.12 }
  );

  document.querySelectorAll(".section-hidden").forEach(
    function (section) {
      observer.observe(section);
    }
  );

  // =========================
  // UPDATE FOOTER YEAR
  // =========================

  const year = document.getElementById("year");

  if (year) {
    year.textContent = new Date().getFullYear();
  }

});
