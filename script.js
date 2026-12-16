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
      memoriesSection.scrollIntoView({ behavior: "smooth" });
    });
  }

  if (scrollToNoteBtn && noteSection) {
    scrollToNoteBtn.addEventListener("click", function () {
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

  const THREE_AVAILABLE = typeof THREE !== "undefined";

  let renderer;
  let scene;
  let camera;
  let sky;
  let sun;

  let gardenStarted = false;
  let gardenTime = 0;
  let lastTime = 0;
  let animationFrame = null;

  const flowers = [];
  const fireflies = [];
  const stars = [];

  const raycaster = new THREE_AVAILABLE ? new THREE.Raycaster() : null;
  const pointer = THREE_AVAILABLE ? new THREE.Vector2() : null;

  let hoveredFlower = null;
  let flowerMessage;
  let captionTop;
  let captionBottom;

  // Richer, more varied flower colours
  const flowerColors = [
    "#ff3b83",
    "#ff70a6",
    "#ff9bc8",
    "#e65cff",
    "#b77aff",
    "#8b83ff",
    "#65b9ff",
    "#4ed5d0",
    "#ffbd38",
    "#ff8a45",
    "#ff647c",
    "#fff0a6",
    "#f8f4ff",
    "#d6a0ff"
  ];

  // ==========================================
  // MATERIAL HELPERS
  // ==========================================

  function createMaterial(color, roughness = 0.65) {
    return new THREE.MeshStandardMaterial({
      color: color,
      roughness: roughness
    });
  }

  function smoothStep(t) {
    return t * t * (3 - 2 * t);
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  // ==========================================
  // GARDEN CAPTIONS
  // ==========================================

  function createGardenCaptions() {

    if (!canvas) return;

    const wrapper = canvas.closest(".tree-wrap") || canvas.parentElement;

    if (!wrapper) return;

    wrapper.style.position = "relative";
    wrapper.style.overflow = "hidden";

    // Hide any old HTML captions until the garden is ready.
    document.querySelectorAll("body *").forEach(function (element) {

      if (element.children.length > 0) return;

      const text = element.textContent.trim().toLowerCase();

      if (
        text === "a little garden of happiness" ||
        text === "a little world filled with flowers"
      ) {
        element.style.opacity = "0";
        element.style.visibility = "hidden";
        element.dataset.gardenOldCaption = "true";
      }
    });

    captionTop = document.createElement("div");
    captionTop.className = "garden-caption garden-caption-top";
    captionTop.textContent = "A LITTLE GARDEN OF HAPPINESS";

    captionBottom = document.createElement("div");
    captionBottom.className = "garden-caption garden-caption-bottom";
    captionBottom.textContent = "a little world filled with flowers";

    [captionTop, captionBottom].forEach(function (caption) {

      Object.assign(caption.style, {
        position: "absolute",
        zIndex: "5",
        opacity: "0",
        visibility: "hidden",
        pointerEvents: "none",
        transition: "opacity 1.8s ease",
        color: "#fff8f0",
        fontFamily: "monospace",
        letterSpacing: "2px",
        textShadow: "0 2px 12px rgba(0,0,0,0.35)"
      });

      wrapper.appendChild(caption);
    });

    Object.assign(captionTop.style, {
      top: "24px",
      right: "28px",
      fontSize: "10px"
    });

    Object.assign(captionBottom.style, {
      bottom: "22px",
      left: "50%",
      transform: "translateX(-50%)",
      fontSize: "10px",
      letterSpacing: "1px",
      textAlign: "center",
      whiteSpace: "nowrap"
    });

    // Small interaction message
    flowerMessage = document.createElement("div");
    flowerMessage.className = "garden-flower-message";

    Object.assign(flowerMessage.style, {
      position: "absolute",
      left: "50%",
      bottom: "52px",
      transform: "translateX(-50%) translateY(8px)",
      zIndex: "6",
      opacity: "0",
      pointerEvents: "none",
      transition: "opacity 0.3s ease, transform 0.3s ease",
      color: "#fff",
      background: "rgba(30, 25, 40, 0.55)",
      padding: "9px 16px",
      borderRadius: "30px",
      fontSize: "11px",
      fontFamily: "sans-serif",
      whiteSpace: "nowrap",
      backdropFilter: "blur(8px)"
    });

    wrapper.appendChild(flowerMessage);
  }

  function revealGardenCaptions() {

    [captionTop, captionBottom].forEach(function (caption) {

      if (!caption) return;

      caption.style.visibility = "visible";

      requestAnimationFrame(function () {
        caption.style.opacity = "1";
      });
    });
  }

  function showFlowerMessage(message) {

    if (!flowerMessage) return;

    flowerMessage.textContent = message;
    flowerMessage.style.opacity = "1";
    flowerMessage.style.transform = "translateX(-50%) translateY(0)";

    clearTimeout(flowerMessage.hideTimer);

    flowerMessage.hideTimer = setTimeout(function () {

      flowerMessage.style.opacity = "0";
      flowerMessage.style.transform =
        "translateX(-50%) translateY(8px)";

    }, 1800);
  }

  // ==========================================
  // FLOWER CREATION
  // ==========================================

  function createFlower(x, z, scale, color, index) {

    const group = new THREE.Group();

    group.position.set(x, -0.75, z);
    group.scale.setScalar(0.001);

    scene.add(group);

    const stemHeight = 0.65 + Math.random() * 0.65;

    const stemMaterial = createMaterial("#348b50");
    const leafMaterial = createMaterial("#62b879");

    const petalMaterial = createMaterial(color, 0.38);

    petalMaterial.emissive = new THREE.Color(color);
    petalMaterial.emissiveIntensity = 0.10;

    const centerMaterial = createMaterial("#ffdc69", 0.45);

    // Stem
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(
        0.025,
        0.038,
        stemHeight,
        10
      ),
      stemMaterial
    );

    stem.position.y = stemHeight / 2;
    stem.castShadow = true;

    group.add(stem);

    // Leaves
    for (let i = 0; i < 2; i++) {

      const leaf = new THREE.Mesh(
        new THREE.SphereGeometry(1, 18, 12),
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

    // Two layers of petals give the flower more depth.
    const petalGeometry = new THREE.SphereGeometry(
      0.19,
      24,
      18
    );

    // Outer petals
    for (let i = 0; i < 9; i++) {

      const angle = (Math.PI * 2 * i) / 9;

      const petal = new THREE.Mesh(
        petalGeometry,
        petalMaterial.clone()
      );

      petal.position.set(
        Math.cos(angle) * 0.19,
        0,
        Math.sin(angle) * 0.19
      );

      petal.scale.set(1.15, 0.48, 0.78);
      petal.rotation.y = -angle;

      petal.castShadow = true;

      head.add(petal);
    }

    // Inner petals
    for (let i = 0; i < 7; i++) {

      const angle = (Math.PI * 2 * i) / 7;

      const petal = new THREE.Mesh(
        petalGeometry,
        petalMaterial.clone()
      );

      petal.position.set(
        Math.cos(angle) * 0.105,
        0.045,
        Math.sin(angle) * 0.105
      );

      petal.scale.set(0.8, 0.42, 0.72);
      petal.rotation.y = -angle;

      head.add(petal);
    }

    // Flower centre
    const center = new THREE.Mesh(
      new THREE.SphereGeometry(0.105, 24, 18),
      centerMaterial
    );

    center.position.y = 0.065;
    head.add(center);

    group.add(head);

    // Store animation and interaction information
    const flower = {
      group: group,
      head: head,
      color: color,

      targetScale: scale,

      startTime: index * 0.025,

      originalY: stemHeight,

      phase: Math.random() * Math.PI * 2,
      speed: 0.65 + Math.random() * 0.65,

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

    const grassColors = [
      "#32864b",
      "#459b58",
      "#65ad68",
      "#76b96e"
    ];

    for (let i = 0; i < 520; i++) {

      const grassMaterial = createMaterial(
        grassColors[Math.floor(Math.random() * grassColors.length)]
      );

      const grass = new THREE.Mesh(
        new THREE.ConeGeometry(0.025, 0.28, 5),
        grassMaterial
      );

      grass.position.set(
        (Math.random() - 0.5) * 19,
        0.12,
        (Math.random() - 0.5) * 15
      );

      grass.rotation.z = (Math.random() - 0.5) * 0.5;
      grass.rotation.x = (Math.random() - 0.5) * 0.25;
      grass.scale.y = 0.5 + Math.random();

      scene.add(grass);
    }
  }

  // ==========================================
  // HILLS
  // ==========================================

  function createHills() {

    const hills = [
      {
        position: [-6, -1.5, -6],
        scale: [7, 2, 4],
        color: "#6caa73"
      },
      {
        position: [5, -1.7, -7],
        scale: [8, 2.2, 4],
        color: "#83bd7b"
      },
      {
        position: [0, -1.8, -11],
        scale: [10, 2.5, 4],
        color: "#568d68"
      }
    ];

    hills.forEach(function (data) {

      const hill = new THREE.Mesh(
        new THREE.SphereGeometry(1, 40, 30),
        createMaterial(data.color)
      );

      hill.position.set(...data.position);
      hill.scale.set(...data.scale);

      scene.add(hill);
    });
  }

  // ==========================================
  // SUN
  // ==========================================

  function createSun() {

    sun = new THREE.Mesh(
      new THREE.SphereGeometry(0.85, 48, 36),
      new THREE.MeshBasicMaterial({
        color: "#ffd18b"
      })
    );

    sun.position.set(4, 5.5, -9);
    scene.add(sun);

    const glow = new THREE.Mesh(
      new THREE.SphereGeometry(1.5, 40, 30),
      new THREE.MeshBasicMaterial({
        color: "#ffb77e",
        transparent: true,
        opacity: 0.17,
        depthWrite: false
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
        new THREE.SphereGeometry(
          0.018 + Math.random() * 0.025,
          10,
          10
        ),
        new THREE.MeshBasicMaterial({
          color: "#fff5d8",
          transparent: true,
          opacity: 0.7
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

    for (let i = 0; i < 25; i++) {

      const firefly = new THREE.Mesh(
        new THREE.SphereGeometry(0.045, 12, 10),
        new THREE.MeshBasicMaterial({
          color: "#fff2a8",
          transparent: true
        })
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
  // BUILD GARDEN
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

      sky = new THREE.Color("#f3a17e");
      scene.background = sky;

      scene.fog = new THREE.Fog("#f3a17e", 13, 34);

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

      // Support both older and newer Three.js versions.
      if ("outputColorSpace" in renderer && THREE.SRGBColorSpace) {
        renderer.outputColorSpace = THREE.SRGBColorSpace;
      } else if ("outputEncoding" in renderer && THREE.sRGBEncoding) {
        renderer.outputEncoding = THREE.sRGBEncoding;
      }

      if (THREE.ACESFilmicToneMapping !== undefined) {
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.15;
      }

      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;

      // Smooth canvas entrance
      canvas.style.opacity = "0";
      canvas.style.transition = "opacity 2.2s ease";

      // Lighting
      scene.add(
        new THREE.AmbientLight("#ffffff", 1.05)
      );

      const sunlight = new THREE.DirectionalLight(
        "#ffe5c4",
        1.7
      );

      sunlight.position.set(-5, 9, 5);
      sunlight.castShadow = true;

      sunlight.shadow.mapSize.width = 1024;
      sunlight.shadow.mapSize.height = 1024;

      scene.add(sunlight);

      // Ground
      const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(30, 30),
        createMaterial("#559c59")
      );

      ground.rotation.x = -Math.PI / 2;
      ground.position.y = -0.05;
      ground.receiveShadow = true;

      scene.add(ground);

      // Build the scenery
      createHills();
      createGrass();
      createSun();
      createStars();
      createFireflies();

      // Flowers
      for (let i = 0; i < 105; i++) {

        const x = (Math.random() - 0.5) * 15;
        const z = Math.random() * 9 - 1;

        const scale = 0.55 + Math.random() * 0.75;

        const color = flowerColors[
          Math.floor(Math.random() * flowerColors.length)
        ];

        createFlower(x, z, scale, color, i);
      }

      resizeGarden();

      // Fade in the canvas after the first frame is ready.
      renderer.render(scene, camera);

      requestAnimationFrame(function () {
        canvas.style.opacity = "1";
      });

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

    pointer.x =
      ((event.clientX - rect.left) / rect.width) * 2 - 1;

    pointer.y =
      -((event.clientY - rect.top) / rect.height) * 2 + 1;

    raycaster.setFromCamera(pointer, camera);

    const objects = flowers.map(function (flower) {
      return flower.group;
    });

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

      canvas.style.cursor = hoveredFlower
        ? "pointer"
        : "default";
    }
  }

  if (canvas) {

    canvas.addEventListener("pointermove", function (event) {
      if (gardenStarted) updatePointer(event);
    });

    canvas.addEventListener("pointerleave", function () {

      if (hoveredFlower) {
        hoveredFlower.hover = false;
        hoveredFlower = null;
      }

      canvas.style.cursor = "default";
    });

    canvas.addEventListener("click", function (event) {

      if (!gardenStarted) return;

      updatePointer(event);

      if (!hoveredFlower) return;

      hoveredFlower.clicked = true;
      hoveredFlower.clickTime = gardenTime;

      showFlowerMessage("A little flower, just for you. ♡");
    });
  }

  // ==========================================
  // ANIMATE GARDEN
  // ==========================================

  function animateGarden(timestamp) {

    if (!gardenStarted || !renderer) return;

    animationFrame = requestAnimationFrame(animateGarden);

    const delta = lastTime
      ? Math.min((timestamp - lastTime) / 1000, 0.05)
      : 0;

    lastTime = timestamp;
    gardenTime += delta;

    // Gradual flower entrance
    flowers.forEach(function (flower) {

      const progress = clamp(
        (gardenTime - flower.startTime) / 2.5,
        0,
        1
      );

      const bloom = smoothStep(progress);

      // Hover effect
      const hoverScale = flower.hover ? 1.13 : 1;

      // Click bounce
      let clickScale = 1;

      if (flower.clicked) {

        const clickProgress = clamp(
          (gardenTime - flower.clickTime) / 0.65,
          0,
          1
        );

        clickScale =
          1 + Math.sin(clickProgress * Math.PI) * 0.32;

        if (clickProgress >= 1) {
          flower.clicked = false;
        }
      }

      flower.group.position.y =
        -0.75 + bloom * 0.75;

      flower.group.scale.setScalar(
        flower.targetScale *
        bloom *
        hoverScale *
        clickScale
      );

      // Gentle movement in the breeze
      const sway = Math.sin(
        gardenTime * flower.speed + flower.phase
      );

      flower.group.rotation.z = sway * 0.035;
      flower.head.rotation.z = sway * 0.065;

      flower.head.position.y =
        flower.originalY +
        Math.sin(gardenTime * 1.25 + flower.phase) * 0.025;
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

      firefly.mesh.material.opacity =
        0.45 + Math.sin(phase * 2) * 0.35;
    });

    // Twinkling stars
    stars.forEach(function (star) {

      star.mesh.material.opacity =
        0.4 + Math.sin(
          gardenTime * 2 + star.phase
        ) * 0.4;
    });

    // Sunset slowly becomes night
    const nightProgress = clamp(
      (gardenTime - 35) / 50,
      0,
      1
    );

    const sunsetColor = new THREE.Color("#f3a17e");
    const nightColor = new THREE.Color("#151c3b");

    sky.copy(sunsetColor).lerp(
      nightColor,
      nightProgress
    );

    scene.fog.color.copy(sky);

    // Sun slowly descends
    if (sun) {

      sun.position.y =
        5.5 - nightProgress * 3.5;

      sun.material.color.set(
        nightProgress > 0.75
          ? "#e5d9ff"
          : "#ffd18b"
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

      gardenLoading.textContent =
        "Your little garden is waking up…";
    }

    if (!buildGarden()) return;

    gardenStarted = true;
    lastTime = 0;

    animateGarden();

    // Reveal captions after the garden has begun appearing.
    setTimeout(function () {

      revealGardenCaptions();

    }, 900);

    // Hide loading message
    setTimeout(function () {

      if (!gardenLoading) return;

      gardenLoading.style.opacity = "0";

      setTimeout(function () {
        gardenLoading.style.display = "none";
      }, 600);

    }, 1500);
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
  // FOOTER YEAR
  // ==========================================

  const year = document.getElementById("year");

  if (year) {
    year.textContent = new Date().getFullYear();
  }

  // ==========================================
  // INITIALIZE CAPTIONS
  // ==========================================

  createGardenCaptions();

});
