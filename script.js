document.addEventListener("DOMContentLoaded", function () {

  // ==========================================
  // ELEMENTS
  // ==========================================

  const canvas = document.getElementById("treeCanvas");
  const gardenLoading = document.getElementById("gardenLoading");
  const beginBtn = document.getElementById("beginBtn");

  const scrollExploreBtn = document.getElementById("scrollExploreBtn");
  const scrollToNoteBtn = document.getElementById("scrollToNoteBtn");

  const memoriesSection = document.getElementById("memories");
  const noteSection = document.getElementById("note");

  // ==========================================
  // SCROLL BUTTONS
  // ==========================================

  if (scrollExploreBtn && memoriesSection) {
    scrollExploreBtn.addEventListener("click", () => {
      memoriesSection.scrollIntoView({ behavior: "smooth" });
    });
  }

  if (scrollToNoteBtn && noteSection) {
    scrollToNoteBtn.addEventListener("click", () => {
      noteSection.scrollIntoView({ behavior: "smooth" });
    });
  }

  // ==========================================
  // BACKGROUND MUSIC
  // ==========================================

  const music = new Audio("birthday-instrumental.mp3.mp3");
  music.loop = true;
  music.volume = 0.5;

  let musicStarted = false;

  // ==========================================
  // THREE.JS GARDEN
  // ==========================================

  let renderer;
  let scene;
  let camera;

  let gardenStarted = false;
  let gardenTime = 0;
  let lastTime = 0;

  const flowers = [];
  const fireflies = [];
  const stars = [];

  let sun;
  let sky;

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();

  let hoveredFlower = null;

  const flowerColors = [
    "#ff3f91",
    "#ff75b5",
    "#ffb0d0",
    "#ffcf45",
    "#ff8b42",
    "#b77aff",
    "#8e9cff",
    "#64c9e8",
    "#f5f06c",
    "#ff6f78",
    "#ffffff",
    "#d58cff"
  ];

  function material(color, roughness = 0.65) {
    return new THREE.MeshStandardMaterial({
      color: color,
      roughness: roughness
    });
  }

  // ==========================================
  // FLOWER CREATION
  // ==========================================

  function createFlower(x, z, scale, color, index) {

    const group = new THREE.Group();

    group.position.set(x, -0.9, z);
    group.scale.setScalar(0.001);

    scene.add(group);

    const stemHeight = 0.75 + Math.random() * 0.55;

    const stemMaterial = material("#368d50");
    const leafMaterial = material("#65b96c");

    const petalMaterial = material(color, 0.45);
    petalMaterial.emissive = new THREE.Color(color);
    petalMaterial.emissiveIntensity = 0.08;

    const centerMaterial = material("#ffdf72");

    // Stem
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.04, stemHeight, 10),
      stemMaterial
    );

    stem.position.y = stemHeight / 2;
    group.add(stem);

    // Leaves
    for (let i = 0; i < 2; i++) {

      const leaf = new THREE.Mesh(
        new THREE.SphereGeometry(1, 16, 12),
        leafMaterial
      );

      leaf.position.set(
        i === 0 ? -0.14 : 0.14,
        stemHeight * (0.35 + i * 0.2),
        0
      );

      leaf.scale.set(0.23, 0.055, 0.12);
      leaf.rotation.z = i === 0 ? -0.45 : 0.45;

      group.add(leaf);
    }

    // Flower head
    const head = new THREE.Group();
    head.position.y = stemHeight;

    const petalGeometry = new THREE.SphereGeometry(0.2, 20, 16);

    for (let i = 0; i < 8; i++) {

      const angle = (Math.PI * 2 * i) / 8;

      const petal = new THREE.Mesh(
        petalGeometry,
        petalMaterial.clone()
      );

      petal.position.set(
        Math.cos(angle) * 0.19,
        0,
        Math.sin(angle) * 0.19
      );

      petal.scale.set(1.05, 0.55, 0.8);

      head.add(petal);
    }

    // Flower centre
    const center = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 20, 16),
      centerMaterial
    );

    head.add(center);
    group.add(head);

    // Give each flower its own animation settings
    const flower = {
      group: group,
      head: head,
      color: color,
      targetScale: scale,
      startTime: index * 0.035,
      originalY: 0,
      phase: Math.random() * Math.PI * 2,
      speed: 0.7 + Math.random() * 0.8,
      hover: false,
      clicked: false,
      clickTime: 0
    };

    group.userData.flower = flower;

    flowers.push(flower);
  }

  // ==========================================
  // GRASS
  // ==========================================

  function createGrass() {

    const grassMaterial = material("#3d994e");

    const geometry = new THREE.ConeGeometry(0.035, 0.3, 5);

    for (let i = 0; i < 450; i++) {

      const grass = new THREE.Mesh(geometry, grassMaterial);

      grass.position.set(
        (Math.random() - 0.5) * 19,
        0.12,
        (Math.random() - 0.5) * 15
      );

      grass.rotation.z = (Math.random() - 0.5) * 0.5;
      grass.scale.y = 0.5 + Math.random();

      scene.add(grass);
    }
  }

  // ==========================================
  // HILLS
  // ==========================================

  function createHills() {

    const colors = ["#6caa73", "#83bd7b", "#568d68"];

    const positions = [
      [-6, -1.5, -6, 7, 2, 4],
      [5, -1.7, -7, 8, 2.2, 4],
      [0, -1.8, -11, 10, 2.5, 4]
    ];

    positions.forEach((p, i) => {

      const hill = new THREE.Mesh(
        new THREE.SphereGeometry(1, 32, 24),
        material(colors[i])
      );

      hill.position.set(p[0], p[1], p[2]);
      hill.scale.set(p[3], p[4], p[5]);

      scene.add(hill);
    });
  }

  // ==========================================
  // SUN
  // ==========================================

  function createSun() {

    sun = new THREE.Mesh(
      new THREE.SphereGeometry(0.85, 40, 32),
      new THREE.MeshBasicMaterial({ color: "#ffcc78" })
    );

    sun.position.set(4, 5.5, -9);
    scene.add(sun);

    const glow = new THREE.Mesh(
      new THREE.SphereGeometry(1.35, 32, 24),
      new THREE.MeshBasicMaterial({
        color: "#ffb77e",
        transparent: true,
        opacity: 0.18
      })
    );

    glow.position.copy(sun.position);
    scene.add(glow);
  }

  // ==========================================
  // STARS
  // ==========================================

  function createStars() {

    for (let i = 0; i < 100; i++) {

      const star = new THREE.Mesh(
        new THREE.SphereGeometry(0.025, 8, 8),
        new THREE.MeshBasicMaterial({
          color: "#fff3d6",
          transparent: true
        })
      );

      star.position.set(
        (Math.random() - 0.5) * 24,
        3 + Math.random() * 9,
        -8 - Math.random() * 8
      );

      scene.add(star);

      stars.push({
        mesh: star,
        phase: Math.random() * Math.PI * 2
      });
    }
  }

  // ==========================================
  // FIREFLIES
  // ==========================================

  function createFireflies() {

    const glowMaterial = new THREE.MeshBasicMaterial({
      color: "#fff2a8"
    });

    for (let i = 0; i < 25; i++) {

      const firefly = new THREE.Mesh(
        new THREE.SphereGeometry(0.045, 10, 10),
        glowMaterial
      );

      const x = (Math.random() - 0.5) * 13;
      const y = 0.5 + Math.random() * 3;
      const z = (Math.random() - 0.5) * 10;

      firefly.position.set(x, y, z);
      scene.add(firefly);

      fireflies.push({
        mesh: firefly,
        origin: new THREE.Vector3(x, y, z),
        phase: Math.random() * Math.PI * 2
      });
    }
  }

  // ==========================================
  // BUILD THE GARDEN
  // ==========================================

  function buildGarden() {

    if (!canvas || typeof THREE === "undefined") {
      if (gardenLoading) {
        gardenLoading.textContent =
          "The garden couldn't wake up. Please refresh the page.";
      }
      return false;
    }

    try {

      scene = new THREE.Scene();

      sky = new THREE.Color("#f5a17e");
      scene.background = sky;

      scene.fog = new THREE.Fog("#f5a17e", 13, 32);

      camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
      camera.position.set(0, 5.5, 13);
      camera.lookAt(0, 1.5, -1);

      renderer = new THREE.WebGLRenderer({
        canvas: canvas,
        antialias: true,
        alpha: false
      });

      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.outputEncoding = THREE.sRGBEncoding;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;

      // Lighting
      scene.add(new THREE.AmbientLight("#ffffff", 1.1));

      const sunlight = new THREE.DirectionalLight("#ffe5c4", 1.5);
      sunlight.position.set(-5, 9, 5);
      sunlight.castShadow = true;
      scene.add(sunlight);

      // Ground
      const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(30, 30),
        material("#559c59")
      );

      ground.rotation.x = -Math.PI / 2;
      ground.position.y = -0.05;
      ground.receiveShadow = true;
      scene.add(ground);

      createHills();
      createGrass();
      createSun();
      createStars();
      createFireflies();

      // Flowers
      for (let i = 0; i < 105; i++) {

        const x = (Math.random() - 0.5) * 15;
        const z = Math.random() * 9 - 1;

        const scale = 0.55 + Math.random() * 0.85;

        const color = flowerColors[
          Math.floor(Math.random() * flowerColors.length)
        ];

        createFlower(x, z, scale, color, i);
      }

      resizeGarden();

      return true;

    } catch (error) {

      console.error("Garden initialization failed:", error);

      if (gardenLoading) {
        gardenLoading.textContent =
          "Something went wrong while waking up the garden.";
      }

      return false;
    }
  }

  // ==========================================
  // RESIZE
  // ==========================================

  function resizeGarden() {

    if (!renderer || !camera || !canvas) return;

    const rect = canvas.getBoundingClientRect();

    const width = Math.max(1, rect.width);
    const height = Math.max(1, rect.height);

    renderer.setSize(width, height, false);

    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }

  window.addEventListener("resize", resizeGarden);

  // ==========================================
  // FLOWER INTERACTION
  // ==========================================

  function findFlower(object) {

    let current = object;

    while (current) {
      if (current.userData.flower) {
        return current.userData.flower;
      }

      current = current.parent;
    }

    return null;
  }

  function updatePointer(event) {

    if (!renderer || !camera || !canvas) return;

    const rect = canvas.getBoundingClientRect();

    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    raycaster.setFromCamera(pointer, camera);

    const objects = flowers.flatMap(flower =>
      flower.group.children
    );

    const hits = raycaster.intersectObjects(objects, true);

    const nextFlower = hits.length
      ? findFlower(hits[0].object)
      : null;

    if (hoveredFlower !== nextFlower) {

      if (hoveredFlower) {
        hoveredFlower.hover = false;
      }

      hoveredFlower = nextFlower;

      if (hoveredFlower) {
        hoveredFlower.hover = true;
      }

      canvas.style.cursor = hoveredFlower ? "pointer" : "default";
    }
  }

  if (canvas) {

    canvas.addEventListener("pointermove", updatePointer);

    canvas.addEventListener("pointerleave", function () {

      if (hoveredFlower) {
        hoveredFlower.hover = false;
        hoveredFlower = null;
      }

      canvas.style.cursor = "default";
    });

    canvas.addEventListener("click", function (event) {

      updatePointer(event);

      if (hoveredFlower) {
        hoveredFlower.clicked = true;
        hoveredFlower.clickTime = gardenTime;
      }
    });
  }

  // ==========================================
  // ANIMATION HELPERS
  // ==========================================

  function smoothStep(t) {
    return t * t * (3 - 2 * t);
  }

  function animateGarden(timestamp) {

    if (!gardenStarted || !renderer) return;

    animationFrame = requestAnimationFrame(animateGarden);

    const delta = lastTime
      ? Math.min((timestamp - lastTime) / 1000, 0.05)
      : 0;

    lastTime = timestamp;
    gardenTime += delta;

    // Gradual flower entrance and blooming
    flowers.forEach(function (flower) {

      const progress = Math.max(
        0,
        Math.min(1, (gardenTime - flower.startTime) / 2.2)
      );

      const bloom = smoothStep(progress);

      const hoverScale = flower.hover ? 1.16 : 1;

      let clickScale = 1;

      if (flower.clicked) {

        const clickProgress = Math.min(
          1,
          (gardenTime - flower.clickTime) / 0.65
        );

        clickScale = 1 + Math.sin(clickProgress * Math.PI) * 0.35;

        if (clickProgress >= 1) {
          flower.clicked = false;
        }
      }

      flower.group.position.y = -0.9 + bloom * 0.9;

      flower.group.scale.setScalar(
        flower.targetScale * bloom * hoverScale * clickScale
      );

      const sway = Math.sin(
        gardenTime * flower.speed + flower.phase
      );

      flower.group.rotation.z = sway * 0.035;
      flower.head.rotation.z = sway * 0.07;

      flower.head.position.y =
        flower.originalY + Math.sin(
          gardenTime * 1.3 + flower.phase
        ) * 0.025;
    });

    // Fireflies
    fireflies.forEach(function (firefly) {

      const phase = gardenTime + firefly.phase;

      firefly.mesh.position.x =
        firefly.origin.x + Math.sin(phase) * 0.35;

      firefly.mesh.position.y =
        firefly.origin.y + Math.sin(phase * 1.4) * 0.25;

      firefly.mesh.position.z =
        firefly.origin.z + Math.cos(phase) * 0.25;
    });

    // Twinkling stars
    stars.forEach(function (star) {

      star.mesh.material.opacity =
        0.4 + Math.sin(gardenTime * 2 + star.phase) * 0.4;
    });

    // Sunset to night
    const nightProgress = Math.max(
      0,
      Math.min(1, (gardenTime - 30) / 45)
    );

    const sunsetColor = new THREE.Color("#f5a17e");
    const nightColor = new THREE.Color("#151c3b");

    sky.copy(sunsetColor).lerp(nightColor, nightProgress);
    scene.fog.color.copy(sky);

    if (sun) {
      sun.position.y = 5.5 - nightProgress * 3.5;
    }

    renderer.render(scene, camera);
  }

  // ==========================================
  // START GARDEN
  // ==========================================

  function startGarden() {

    if (gardenStarted) return;

    if (gardenLoading) {
      gardenLoading.style.display = "block";
      gardenLoading.style.opacity = "1";
      gardenLoading.textContent = "Your little garden is waking up…";
    }

    if (!buildGarden()) return;

    gardenStarted = true;
    lastTime = 0;

    animateGarden();

    setTimeout(function () {

      if (gardenLoading) {
        gardenLoading.style.opacity = "0";

        setTimeout(function () {
          gardenLoading.style.display = "none";
        }, 500);
      }

    }, 1400);
  }

  // ==========================================
  // BIRTHDAY BUTTON AND MUSIC
  // ==========================================

  if (beginBtn) {

    beginBtn.addEventListener("click", function () {

      startGarden();

      if (!musicStarted) {

        musicStarted = true;

        music.play().catch(function () {
          musicStarted = false;
        });
      }
    });
  }

  // ==========================================
  // CHOPPER BIRTHDAY SEQUENCE
  // ==========================================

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

  // ==========================================
  // BLOW OUT CANDLES
  // ==========================================

  if (blowCandlesBtn) {

    blowCandlesBtn.addEventListener("click", function () {

      if (candlesBlownOut) return;

      candlesBlownOut = true;
      blowCandlesBtn.disabled = true;
      blowCandlesBtn.textContent = "Candles blown out! ♡";

      if (cakePlaceholder) {
        cakePlaceholder.classList.add("candles-blown-out");
      }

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

  // ==========================================
  // SCROLL REVEAL
  // ==========================================

  const hiddenSections = document.querySelectorAll(".section-hidden");

  if ("IntersectionObserver" in window) {

    const observer = new IntersectionObserver(function (entries) {

      entries.forEach(function (entry) {

        if (entry.isIntersecting) {
          entry.target.classList.add("section-visible");
          observer.unobserve(entry.target);
        }
      });

    }, { threshold: 0.12 });

    hiddenSections.forEach(section => observer.observe(section));

  } else {

    hiddenSections.forEach(section => {
      section.classList.add("section-visible");
    });
  }

  // ==========================================
  // FOOTER YEAR
  // ==========================================

  const year = document.getElementById("year");

  if (year) {
    year.textContent = new Date().getFullYear();
  }

});
