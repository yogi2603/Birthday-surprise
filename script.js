 
document.addEventListener("DOMContentLoaded", function () {

  const canvas = document.getElementById("treeCanvas");
  const ctx = canvas.getContext("2d");

  const colors = [
    "#ff5fa2", "#ff8fc2", "#ffbd54",
    "#ffdf76", "#d68bff", "#ff466e",
    "#f5a4dc", "#fff0a6"
  ];

  let flowers = [];
  let width, height;

  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    width = rect.width;
    height = rect.height;

    canvas.width = width * dpr;
    canvas.height = height * dpr;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    flowers = [];

    const cx = width / 2;
    const cy = height * 0.38;
    const rx = Math.min(width * 0.35, 210);
    const ry = Math.min(height * 0.30, 190);

    for (let i = 0; i < 450; i++) {
      let x, y;

      do {
        x = Math.random() * 2 - 1;
        y = Math.random() * 2 - 1;
      } while (
        Math.pow(x*x + y*y - 1, 3) -
        x*x*y*y*y > 0
      );

      flowers.push({
        x: cx + x * rx,
        y: cy + y * ry,
        size: 1 + Math.random() * 1.5,
        color: colors[Math.floor(Math.random() * colors.length)],
        delay: Math.random() * 2,
        angle: Math.random() * 6.28
      });
    }
  }

  function drawBranch(x, y, length, angle, depth) {
    if (depth === 0) return;

    const endX = x + Math.cos(angle) * length;
    const endY = y + Math.sin(angle) * length;

    ctx.beginPath();
    ctx.moveTo(x, y);

    ctx.quadraticCurveTo(
      x + Math.cos(angle) * length * 0.5,
      y + Math.sin(angle) * length * 0.5,
      endX, endY
    );

    ctx.strokeStyle = "#c77c9c";
    ctx.lineWidth = depth * 1.1;
    ctx.lineCap = "round";
    ctx.stroke();

    drawBranch(endX, endY, length * 0.72, angle - 0.55, depth - 1);
    drawBranch(endX, endY, length * 0.72, angle + 0.55, depth - 1);
  }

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
        2 * f.size, 3 * f.size,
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

  let animationStart = null;

  function animate(timestamp) {
    if (!animationStart) animationStart = timestamp;

    const elapsed = (timestamp - animationStart) / 1000;

    ctx.clearRect(0, 0, width, height);

    const cx = width / 2;
    const base = height * 0.84;

    // Draw the tree
    drawBranch(
      cx,
      base,
      Math.min(height * 0.23, 150),
      -Math.PI / 2,
      8
    );

    // Draw the flowers
    flowers.forEach(function (flower) {
      const opacity = Math.min(
        1,
        Math.max(0, (elapsed - flower.delay) * 1.5)
      );

      if (opacity > 0) {
        drawFlower(flower, opacity);
      }
    });

    if (elapsed < 4) {
      requestAnimationFrame(animate);
    }
  }

  function startTree() {
    animationStart = null;
    resizeCanvas();
    requestAnimationFrame(animate);
  }

  startTree();

  window.addEventListener("resize", startTree);

  // Birthday button
  const button = document.getElementById("beginBtn");
  const memories = document.getElementById("memories");

  if (button && memories) {
    button.addEventListener("click", function () {
      memories.scrollIntoView({ behavior: "smooth" });
    });
  }

  // Show sections when scrolling
  const observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add("section-visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });

  document.querySelectorAll(".section-hidden").forEach(function (section) {
    observer.observe(section);
  });

  // Update footer year
  const year = document.getElementById("year");

  if (year) {
    year.textContent = new Date().getFullYear();
  }

});
