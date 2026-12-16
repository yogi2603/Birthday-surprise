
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

  // ==========================================
  // BACKGROUND BIRTHDAY MUSIC
  // ==========================================

  const music = new Audio("birthday-instrumental.mp3.mp3");

  music.loop = true;
  music.volume = 0.5;

  let musicStarted = false;

  // ==========================================
  // THREE.JS GARDEN VARIABLES
  // ==========================================

  const THREE_AVAILABLE = typeof THREE !== "undefined";

  let renderer;
  let scene;
  let camera;

  let gardenStarted = false;
  let gardenTime = 0;

  let sun;
  let sky;
  let sunGlow;

  const flowers = [];
  const fireflies = [];
  const stars = [];

  // ==========================================
  // MATERIAL HELPERS
  // ==========================================

  function createMaterial(color, roughness = 0.7) {

    return new THREE.MeshStandardMaterial({
      color: color,
      roughness: roughness
    });

  }

  function createSphere(material, x, y, z, sx, sy, sz) {

    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(1, 32, 24),
      material
    );

    mesh.position.set(x, y, z);
    mesh.scale.set(sx, sy, sz);

    scene.add(mesh);

    return mesh;
  }

  // ==========================================
  // CREATE CURVED PETAL GEOMETRY
  // ==========================================

  function createPetalGeometry() {

    const vertices = [];
    const indices = [];

    const lengthSegments = 20;
    const widthSegments = 14;

    for (let i = 0; i <= lengthSegments; i++) {

      const t = i / lengthSegments;

      // Narrow base and rounded tip
      const width = Math.pow(
        Math.sin(Math.PI * t),
        0.72
      );

      for (let j = 0; j <= widthSegments; j++) {

        const u = (j / widthSegments) * 2 - 1;

        const x = u * width * 0.19;

        // Curved petal surface
        const y =
          Math.sin(t * Math.PI * 0.85) * 0.065 +
          u * u * 0.025;

        const z = t * 0.48;

        vertices.push(x, y, z);

      }
    }

    for (let i = 0; i < lengthSegments; i++) {

      for (let j = 0; j < widthSegments; j++) {

        const a = i * (widthSegments + 1) + j;
        const b = a + widthSegments + 1;

        indices.push(a, b, a + 1);
        indices.push(b, b + 1, a + 1);

      }
    }

    const geometry = new THREE.BufferGeometry();

    geometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(vertices, 3)
    );

    geometry.setIndex(indices);
    geometry.computeVertexNormals();

    return geometry;

  }

  // ==========================================
  // CREATE DETAILED LEAVES
  // ==========================================

  function createLeaf(group, x, y, side, material) {

    const leaf = new THREE.Mesh(
      new THREE.SphereGeometry(1, 24, 16),
      material
    );

    leaf.position.set(
      x,
      y,
      0
    );

    leaf.scale.set(
      0.25,
      0.045,
      0.095
    );

    leaf.rotation.z = side * -0.48;

    group.add(leaf);

    return leaf;

  }

  // ==========================================
  // CREATE DETAILED FLOWER
  // ==========================================

  function createFlower(x, z, scale, petalColor) {

    const group = new THREE.Group();

    group.position.set(x, 0, z);
    group.scale.setScalar(scale);

    const stemMaterial = createMaterial("#356b42", 0.9);

    const leafMaterial = new THREE.MeshStandardMaterial({
      color: "#57965a",
      roughness: 0.8
    });

    const petalMaterial = new THREE.MeshPhysicalMaterial({
      color: petalColor,
      roughness: 0.48,
      side: THREE.DoubleSide,
      clearcoat: 0.25,
      clearcoatRoughness: 0.6
    });

    const centerMaterial = createMaterial("#d99b36", 0.65);

    const stemHeight = 0.8 + Math.random() * 0.55;

    // STEM
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(
        0.025,
        0.045,
        stemHeight,
        12
      ),
      stemMaterial
    );

    stem.position.y = stemHeight / 2;
    stem.castShadow = true;

    group.add(stem);

    // LEAVES
    for (let i = 0; i < 3; i++) {

      const side = i % 2 === 0 ? 1 : -1;

      createLeaf(
        group,
        side * 0.12,
        stemHeight * (0.25 + i * 0.17),
        side,
        leafMaterial
      );

    }

    // FLOWER HEAD
    const flowerHead = new THREE.Group();

    flowerHead.position.y = stemHeight;

    const petalGeometry = createPetalGeometry();

    // Vary petal arrangements
    const flowerType = Math.floor(Math.random() * 3);

    const petalCount = flowerType === 0 ? 9 :
                       flowerType === 1 ? 11 : 13;

    const innerPetalCount = flowerType === 0 ? 7 :
                            flowerType === 1 ? 8 : 9;

    // OUTER PETALS
    for (let i = 0; i < petalCount; i++) {

      const angle = (Math.PI * 2 * i) / petalCount;

      const petal = new THREE.Mesh(
        petalGeometry,
        petalMaterial
      );

      petal.rotation.y = -angle;

      petal.rotation.z =
        (Math.random() - 0.5) * 0.08;

      petal.rotation.x =
        (Math.random() - 0.5) * 0.08;

      petal.scale.set(
        0.9 + Math.random() * 0.18,
        0.9 + Math.random() * 0.15,
        0.9 + Math.random() * 0.12
      );

      petal.castShadow = true;

      flowerHead.add(petal);

    }

    // INNER PETALS
    for (let i = 0; i < innerPetalCount; i++) {

      const angle =
        (Math.PI * 2 * i) / innerPetalCount + 0.2;

      const petal = new THREE.Mesh(
        petalGeometry,
        petalMaterial
      );

      petal.rotation.y = -angle;

      petal.scale.setScalar(0.7);

      petal.position.y = 0.035;

      flowerHead.add(petal);

    }

    // FLOWER CENTRE
    const center = new THREE.Mesh(
      new THREE.SphereGeometry(0.115, 32, 24),
      centerMaterial
    );

    center.scale.set(1, 0.58, 1);

    center.position.y = 0.075;

    flowerHead.add(center);

    // TINY POLLEN DETAILS
    const pollenMaterial = new THREE.MeshStandardMaterial({
      color: "#ffe6a1",
      roughness: 0.55
    });

    for (let i = 0; i < 24; i++) {

      const angle = Math.random() * Math.PI * 2;

      const radius = Math.random() * 0.085;

      const pollen = new THREE.Mesh(
        new THREE.SphereGeometry(0.011, 8, 8),
        pollenMaterial
      );

      pollen.position.set(
        Math.cos(angle) * radius,
        0.14,
        Math.sin(angle) * radius
      );

      flowerHead.add(pollen);

    }

    group.add(flowerHead);

    scene.add(group);

    flowers.push({
      group: group,
      head: flowerHead,
      originalY: flowerHead.position.y,
      phase: Math.random() * Math.PI * 2,
      speed: 0.7 + Math.random() * 0.7
    });

  }

  // ==========================================
  // CREATE GRASS
  // ==========================================

  function createGrass() {

    const grassColors = [
      "#477e50",
      "#548b57",
      "#67965c",
      "#3e7148"
    ];

    const grassGeometries = [
      new THREE.ConeGeometry(0.035, 0.28, 6),
      new THREE.ConeGeometry(0.045, 0.35, 7),
      new THREE.ConeGeometry(0.03, 0.22, 6)
    ];

    for (let i = 0; i < 400; i++) {

      const material = createMaterial(
        grassColors[
          Math.floor(Math.random() * grassColors.length)
        ],
        0.95
      );

      const grass = new THREE.Mesh(
        grassGeometries[
          Math.floor(Math.random() * grassGeometries.length)
        ],
        material
      );

      grass.position.set(
        (Math.random() - 0.5) * 19,
        0.12,
        (Math.random() - 0.5) * 15
      );

      grass.rotation.z =
        (Math.random() - 0.5) * 0.35;

      grass.rotation.y = Math.random() * Math.PI;

      grass.scale.y = 0.5 + Math.random();

      scene.add(grass);

    }

  }

  // ==========================================
  // CREATE ROLLING HILLS
  // ==========================================

  function createHills() {

    const hillMaterial1 = createMaterial("#527f67");
    const hillMaterial2 = createMaterial("#719b78");
    const hillMaterial3 = createMaterial("#426d55");

    createSphere(
      hillMaterial1,
      -5,
      -1.5,
      -5,
      7,
      2,
      4
    );

    createSphere(
      hillMaterial2,
      5,
      -1.7,
      -6,
      8,
      2.2,
      4
    );

    createSphere(
      hillMaterial3,
      0,
      -1.8,
      -10,
      10,
      2.5,
      4
    );

  }

  // ==========================================
  // CREATE SUN AND GLOW
  // ==========================================

  function createSun() {

    const sunMaterial = new THREE.MeshBasicMaterial({
      color: "#ffd49a"
    });

    sun = new THREE.Mesh(
      new THREE.SphereGeometry(0.85, 48, 32),
      sunMaterial
    );

    sun.position.set(4, 5.5, -9);

    scene.add(sun);

    sunGlow = new THREE.Mesh(
      new THREE.SphereGeometry(1.35, 32, 24),
      new THREE.MeshBasicMaterial({
        color: "#ffc38f",
        transparent: true,
        opacity: 0.16,
        depthWrite: false
      })
    );

    sunGlow.position.copy(sun.position);

    scene.add(sunGlow);

  }

  // ==========================================
  // CREATE STARS
  // ==========================================

  function createStars() {

    for (let i = 0; i < 120; i++) {

      const star = new THREE.Mesh(
        new THREE.SphereGeometry(
          0.018 + Math.random() * 0.025,
          10,
          10
        ),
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
  // CREATE FIREFLIES
  // ==========================================

  function createFireflies() {

    for (let i = 0; i < 28; i++) {

      const firefly = new THREE.Mesh(
        new THREE.SphereGeometry(0.035, 12, 10),
        new THREE.MeshBasicMaterial({
          color: "#fff2a8"
        })
      );

      const x = (Math.random() - 0.5) * 12;
      const y = 0.5 + Math.random() * 3;
      const z = (Math.random() - 0.5) * 9;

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

    if (!canvas || !THREE_AVAILABLE) {

      console.error("Three.js could not be loaded.");

      if (gardenLoading) {
        gardenLoading.textContent =
          "The garden couldn't wake up. Please refresh the page.";
      }

      return false;
    }

    try {

      scene = new THREE.Scene();

      sky = new THREE.Color("#eaa58e");

      scene.background = sky;

      scene.fog = new THREE.Fog("#eaa58e", 13, 32);

      // CAMERA
      camera = new THREE.PerspectiveCamera(
        45,
        1,
        0.1,
        100
      );

      camera.position.set(0, 5.5, 13);

      camera.lookAt(0, 1.5, -1);

      // RENDERER
      renderer = new THREE.WebGLRenderer({
        canvas: canvas,
        antialias: true,
        alpha: false
      });

      renderer.setPixelRatio(
        Math.min(window.devicePixelRatio || 1, 2)
      );

      renderer.outputEncoding = THREE.sRGBEncoding;

      renderer.toneMapping = THREE.ACESFilmicToneMapping;

      renderer.toneMappingExposure = 0.85;

      renderer.shadowMap.enabled = true;

      renderer.shadowMap.type = THREE.PCFSoftShadowMap;

      // LIGHTING
      const ambientLight = new THREE.AmbientLight(
        "#ffffff",
        0.65
      );

      scene.add(ambientLight);

      const sunlight = new THREE.DirectionalLight(
        "#ffe0c0",
        1.5
      );

      sunlight.position.set(-5, 9, 5);

      sunlight.castShadow = true;

      sunlight.shadow.mapSize.width = 2048;
      sunlight.shadow.mapSize.height = 2048;

      sunlight.shadow.camera.left = -12;
      sunlight.shadow.camera.right = 12;
      sunlight.shadow.camera.top = 12;
      sunlight.shadow.camera.bottom = -12;

      scene.add(sunlight);

      // GROUND
      const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(30, 30),
        createMaterial("#426d4b", 0.95)
      );

      ground.rotation.x = -Math.PI / 2;

      ground.position.y = -0.05;

      ground.receiveShadow = true;

      scene.add(ground);

      // ENVIRONMENT
      createHills();

      createGrass();

      createSun();

      createStars();

      createFireflies();

      // FLOWER COLOURS
      const flowerColors = [
        "#f47ca9",
        "#f7a8c5",
        "#f3c76e",
        "#b99ae9",
        "#f5e7a1",
        "#ed8c80",
        "#d99bd2",
        "#fff0dc",
        "#e8a6a0"
      ];

      // CREATE FLOWERS
      for (let i = 0; i < 85; i++) {

        const x = (Math.random() - 0.5) * 13;

        const z = Math.random() * 8 - 1;

        const scale = 0.55 + Math.random() * 0.75;

        const color = flowerColors[
          Math.floor(Math.random() * flowerColors.length)
        ];

        createFlower(x, z, scale, color);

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
  // RESIZE GARDEN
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
  // ANIMATE THE GARDEN
  // ==========================================

  function animateGarden() {

    if (!gardenStarted || !renderer) return;

    requestAnimationFrame(animateGarden);

    gardenTime += 0.012;

    // FLOWER SWAY
    flowers.forEach(function (flower) {

      const sway = Math.sin(
        gardenTime * flower.speed + flower.phase
      );

      flower.group.rotation.z = sway * 0.045;

      flower.head.rotation.z = sway * 0.08;

      flower.head.position.y =
        flower.originalY +
        Math.sin(
          gardenTime * 1.5 + flower.phase
        ) * 0.025;

    });

    // FIREFLIES
    fireflies.forEach(function (firefly) {

      const phase = gardenTime + firefly.phase;

      firefly.mesh.position.x =
        firefly.origin.x + Math.sin(phase) * 0.35;

      firefly.mesh.position.y =
        firefly.origin.y + Math.sin(phase * 1.4) * 0.25;

      firefly.mesh.position.z =
        firefly.origin.z + Math.cos(phase) * 0.25;

    });

    // STARS
    stars.forEach(function (star) {

      star.mesh.material.opacity =
        0.35 +
        Math.sin(
          gardenTime * 2 + star.phase
        ) * 0.3;

    });

    // SUNSET TO NIGHT
    const nightProgress = Math.max(
      0,
      Math.min(1, (gardenTime - 20) / 35)
    );

    const sunsetColor = new THREE.Color("#eaa58e");

    const nightColor = new THREE.Color("#11182f");

    sky.copy(sunsetColor).lerp(
      nightColor,
      nightProgress
    );

    scene.fog.color.copy(sky);

    // SUN MOVEMENT
    if (sun) {

      sun.position.y =
        5.5 - nightProgress * 3.5;

      sun.material.color.set(
        nightProgress > 0.75
          ? "#e5d9ff"
          : "#ffd49a"
      );

    }

    if (sunGlow && sun) {
      sunGlow.position.copy(sun.position);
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

      gardenLoading.textContent =
        "Your little garden is waking up…";

    }

    const success = buildGarden();

    if (!success) return;

    gardenStarted = true;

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
  // BIRTHDAY BUTTON
  // ==========================================

  if (beginBtn) {

    beginBtn.addEventListener("click", function () {

      startGarden();

      if (!musicStarted) {

        musicStarted = true;

        music.play().catch(function (error) {

          musicStarted = false;

          console.error(
            "Music playback failed:",
            error
          );

        });

      }

    });

  }

  // ==========================================
  // CHOPPER BIRTHDAY SEQUENCE
  // ==========================================

  const chopperDialogue =
    document.getElementById("chopperDialogue");

  const chopperText =
    document.getElementById("chopperText");

  const chopperNextBtn =
    document.getElementById("chopperNextBtn");

  const chopperCharacter =
    document.querySelector(".chopper-character");

  const birthdayCakeArea =
    document.getElementById("birthdayCakeArea");

  const blowCandlesBtn =
    document.getElementById("blowCandlesBtn");

  const chopperCelebration =
    document.getElementById("chopperCelebration");

  const cakePlaceholder =
    document.querySelector(".cake-placeholder");

  const chopperMessages = [
    "Happy birthday, Shivani! I brought you something! 🎂",
    "It's a special birthday cake, made with lots of love and strawberries! 🍓",
    "Now close your eyes, make a wish, and get ready! ✨"
  ];

  let dialogueIndex = 0;

  let candlesBlownOut = false;

  // HIDE CAKE UNTIL CHOPPER FINISHES
  if (birthdayCakeArea) {
    birthdayCakeArea.hidden = true;
  }

  if (chopperNextBtn && chopperText && chopperDialogue) {

    chopperNextBtn.addEventListener("click", function () {

      dialogueIndex++;

      if (dialogueIndex < chopperMessages.length) {

        chopperText.textContent =
          chopperMessages[dialogueIndex];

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
  // BLOW OUT THE CANDLES
  // ==========================================

  if (blowCandlesBtn) {

    blowCandlesBtn.addEventListener("click", function () {

      if (candlesBlownOut) return;

      candlesBlownOut = true;

      blowCandlesBtn.disabled = true;

      blowCandlesBtn.textContent =
        "Candles blown out! ♡";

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

        // CHOPPER CELEBRATION ANIMATION
        if (chopperCharacter) {

          chopperCharacter.animate(
            [
              {
                transform: "translateY(0) rotate(0deg)"
              },
              {
                transform: "translateY(-14px) rotate(-3deg)"
              },
              {
                transform: "translateY(0) rotate(3deg)"
              },
              {
                transform: "translateY(-7px) rotate(0deg)"
              },
              {
                transform: "translateY(0) rotate(0deg)"
              }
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
  // SCROLL REVEAL ANIMATION
  // ==========================================

  const hiddenSections =
    document.querySelectorAll(".section-hidden");

  if ("IntersectionObserver" in window) {

    const observer = new IntersectionObserver(
      function (entries) {

        entries.forEach(function (entry) {

          if (entry.isIntersecting) {

            entry.target.classList.add("section-visible");

            observer.unobserve(entry.target);

          }

        });

      },
      {
        threshold: 0.12
      }
    );

    hiddenSections.forEach(function (section) {
      observer.observe(section);
    });

  } else {

    hiddenSections.forEach(function (section) {
      section.classList.add("section-visible");
    });

  }

  // ==========================================
  // UPDATE FOOTER YEAR
  // ==========================================

  const year = document.getElementById("year");

  if (year) {
    year.textContent = new Date().getFullYear();
  }

});
