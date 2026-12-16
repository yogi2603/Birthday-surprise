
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
  // THREE.JS FLOWER GARDEN
  // ==========================================

  let renderer;
  let scene;
  let camera;
  let gardenStarted = false;
  let animationFrame;

  const flowers = [];
  const fireflies = [];
  const stars = [];

  let sun;
  let sky;
  let gardenTime = 0;

  const THREE_AVAILABLE = typeof THREE !== "undefined";

  function createMaterial(color, roughness = 0.8) {
    return new THREE.MeshStandardMaterial({
      color: color,
      roughness: roughness
    });
  }

  function createSphere(scene, material, x, y, z, sx, sy, sz) {
    const geometry = new THREE.SphereGeometry(1, 16, 12);

    const mesh = new THREE.Mesh(geometry, material);

    mesh.position.set(x, y, z);
    mesh.scale.set(sx, sy, sz);

    scene.add(mesh);

    return mesh;
  }

  // Create a stem between two points
  function createStem(group, start, end, material, thickness) {

    const direction = new THREE.Vector3().subVectors(end, start);
    const length = direction.length();

    const geometry = new THREE.CylinderGeometry(
      thickness * 0.65,
      thickness,
      length,
      7
    );

    const stem = new THREE.Mesh(geometry, material);

    stem.position.copy(start).add(end).multiplyScalar(0.5);

    stem.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      direction.normalize()
    );

    group.add(stem);

    return stem;
  }

  // ==========================================
  // CREATE ONE FLOWER
  // ==========================================

  function createFlower(x, z, scale, petalColor) {

    const group = new THREE.Group();

    group.position.set(x, 0, z);
    group.scale.setScalar(scale);

    const stemMaterial = createMaterial("#397b51");
    const leafMaterial = createMaterial("#62a66c");
    const petalMaterial = createMaterial(petalColor);
    const centerMaterial = createMaterial("#ffe08a");

    const stemHeight = 0.65 + Math.random() * 0.65;

    // Stem
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(
        0.025,
        0.035,
        stemHeight,
        8
      ),
      stemMaterial
    );

    stem.position.y = stemHeight / 2;

    group.add(stem);

    // Leaves
    for (let i = 0; i < 2; i++) {

      const leaf = new THREE.Mesh(
        new THREE.SphereGeometry(1, 12, 8),
        leafMaterial
      );

      leaf.position.set(
        i === 0 ? -0.12 : 0.12,
        stemHeight * (0.35 + i * 0.2),
        0
      );

      leaf.scale.set(0.2, 0.055, 0.09);

      leaf.rotation.z = i === 0 ? -0.4 : 0.4;

      group.add(leaf);
    }

    // Flower petals
    const flowerHead = new THREE.Group();

    flowerHead.position.y = stemHeight;

    const petalGeometry = new THREE.SphereGeometry(
      0.19,
      14,
      10
    );

    for (let i = 0; i < 6; i++) {

      const angle = (Math.PI * 2 * i) / 6;

      const petal = new THREE.Mesh(
        petalGeometry,
        petalMaterial
      );

      petal.position.set(
        Math.cos(angle) * 0.19,
        0,
        Math.sin(angle) * 0.19
      );

      petal.scale.set(1, 0.75, 0.65);

      flowerHead.add(petal);
    }

    // Flower centre
    const center = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 16, 12),
      centerMaterial
    );

    flowerHead.add(center);

    group.add(flowerHead);

    scene.add(group);

    flowers.push({
      group: group,
      head: flowerHead,
      originalY: flowerHead.position.y,
      phase: Math.random() * Math.PI * 2,
      speed: 0.8 + Math.random() * 0.8
    });
  }

  // ==========================================
  // CREATE GRASS
  // ==========================================

  function createGrass() {

    const grassMaterial = createMaterial("#477e50");

    const grassGeometry = new THREE.ConeGeometry(
      0.045,
      0.35,
      5
    );

    for (let i = 0; i < 260; i++) {

      const grass = new THREE.Mesh(
        grassGeometry,
        grassMaterial
      );

      grass.position.set(
        (Math.random() - 0.5) * 18,
        0.15,
        (Math.random() - 0.5) * 14
      );

      grass.rotation.z = (Math.random() - 0.5) * 0.35;

      grass.scale.y = 0.5 + Math.random();

      scene.add(grass);
    }
  }

  // ==========================================
  // CREATE HILLS
  // ==========================================

  function createHills() {

    const hillMaterial1 = createMaterial("#527f67");
    const hillMaterial2 = createMaterial("#719b78");

    createSphere(
      scene,
      hillMaterial1,
      -5,
      -1.5,
      -5,
      7,
      2,
      4
    );

    createSphere(
      scene,
      hillMaterial2,
      5,
      -1.7,
      -6,
      8,
      2.2,
      4
    );

    createSphere(
      scene,
      hillMaterial1,
      0,
      -1.8,
      -10,
      10,
      2.5,
      4
    );
  }

  // ==========================================
  // CREATE SUN
  // ==========================================

  function createSun() {

    const sunMaterial = new THREE.MeshBasicMaterial({
      color: "#ffcf8c"
    });

    sun = new THREE.Mesh(
      new THREE.SphereGeometry(0.85, 32, 24),
      sunMaterial
    );

    sun.position.set(4, 5.5, -9);

    scene.add(sun);

    const glow = new THREE.Mesh(
      new THREE.SphereGeometry(1.2, 24, 16),
      new THREE.MeshBasicMaterial({
        color: "#ffbd85",
        transparent: true,
        opacity: 0.15
      })
    );

    glow.position.copy(sun.position);

    scene.add(glow);
  }

  // ==========================================
  // CREATE STARS
  // ==========================================

  function createStars() {

    const starMaterial = new THREE.MeshBasicMaterial({
      color: "#fff3d6"
    });

    for (let i = 0; i < 100; i++) {

      const star = new THREE.Mesh(
        new THREE.SphereGeometry(
          0.025 + Math.random() * 0.025,
          8,
          8
        ),
        starMaterial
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

    const fireflyMaterial = new THREE.MeshBasicMaterial({
      color: "#fff2a8"
    });

    for (let i = 0; i < 24; i++) {

      const firefly = new THREE.Mesh(
        new THREE.SphereGeometry(0.045, 8, 8),
        fireflyMaterial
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
        gardenLoading.textContent = "The garden couldn't wake up. Please refresh the page.";
      }
      return false;
    }

    try {

      scene = new THREE.Scene();

      sky = new THREE.Color("#f4a77c");

      scene.background = sky;

      scene.fog = new THREE.Fog("#f4a77c", 12, 30);

      camera = new THREE.PerspectiveCamera(
        45,
        1,
        0.1,
        100
      );

      camera.position.set(0, 5.5, 13);

      camera.lookAt(0, 1.5, -1);

      renderer = new THREE.WebGLRenderer({
        canvas: canvas,
        antialias: true,
        alpha: false
      });

      renderer.setPixelRatio(
        Math.min(window.devicePixelRatio || 1, 2)
      );

      renderer.outputEncoding = THREE.sRGBEncoding;

      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;

      // Lighting
      const ambientLight = new THREE.AmbientLight(
        "#ffffff",
        1.15
      );

      scene.add(ambientLight);

      const sunlight = new THREE.DirectionalLight(
        "#ffe0b5",
        1.8
      );

      sunlight.position.set(-5, 9, 5);

      sunlight.castShadow = true;

      scene.add(sunlight);

      // Ground
      const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(30, 30),
        createMaterial("#426d4b")
      );

      ground.rotation.x = -Math.PI / 2;
      ground.position.y = -0.05;

      ground.receiveShadow = true;

      scene.add(ground);

      // Garden scenery
      createHills();
      createGrass();
      createSun();
      createStars();
      createFireflies();

      // Flower colours
      const flowerColors = [
        "#ff75a9",
        "#ffb5d1",
        "#ffd36e",
        "#c69aff",
        "#fff0a8",
        "#ff8c80",
        "#f7a5e8",
        "#ffffff"
      ];

      // Arrange flowers in the foreground and middle ground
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
        gardenLoading.textContent = "Something went wrong while waking up the garden.";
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

    animationFrame = requestAnimationFrame(animateGarden);

    gardenTime += 0.012;

    // Gentle flower movement
    flowers.forEach(function (flower) {

      const sway = Math.sin(
        gardenTime * flower.speed + flower.phase
      );

      flower.group.rotation.z = sway * 0.045;

      flower.head.rotation.z = sway * 0.08;

      flower.head.position.y =
        flower.originalY + Math.sin(
          gardenTime * 1.5 + flower.phase
        ) * 0.025;
    });

    // Floating fireflies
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
        0.45 + Math.sin(
          gardenTime * 2 + star.phase
        ) * 0.4;

      star.mesh.material.transparent = true;
    });

    // Sunset slowly transitions into a night sky
    const nightProgress = Math.max(
      0,
      Math.min(1, (gardenTime - 20) / 35)
    );

    const sunsetColor = new THREE.Color("#f4a77c");
    const nightColor = new THREE.Color("#11182f");

    sky.copy(sunsetColor).lerp(
      nightColor,
      nightProgress
    );

    scene.fog.color.copy(sky);

    // Sun slowly lowers
    if (sun) {
      sun.position.y = 5.5 - nightProgress * 3.5;

      sun.material.color.set(
        nightProgress > 0.75 ? "#e5d9ff" : "#ffcf8c"
      );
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

    const success = buildGarden();

    if (!success) return;

    gardenStarted = true;

    animateGarden();

    // Hide loading message after the garden appears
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

          console.error("Music playback failed:", error);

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

  // Hide cake until Chopper finishes speaking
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
