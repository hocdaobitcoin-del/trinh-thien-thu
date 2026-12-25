(function (global) {
  'use strict';

  global.createTreeScene = function createTreeScene(hooks) {
    hooks = hooks || {};
    let isActive = true;
    let rafId = null;
  const canvas = document.getElementById("crystal-canvas");
  const ctx = canvas.getContext("2d");
  const btnFestive = document.getElementById("btn-theme-festive");
  const btnCrystal = document.getElementById("btn-theme-crystal");
  const btnSnow = document.getElementById("btn-snow");
  const btnMorph = document.getElementById("btn-morph");
  const btnMusic = document.getElementById("btn-music");
  const btnOpenGift = document.getElementById("btn-open-gift");
  const btnReplayIntro = document.getElementById("btn-replay-intro");
  const btnGotoStory = document.getElementById("btn-goto-story");
  const introOverlay = document.getElementById("intro-overlay");
  const introSparkles = document.getElementById("intro-sparkles");
  const topBar = document.getElementById("tree-top-bar");
  const wishToast = document.getElementById("wish-toast");
  const hintEl = document.getElementById("hint");
  const bgMusic = document.getElementById("bg-music");

  let W = window.innerWidth;
  let H = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 1.5);

  let seed = 20261218;
  function rand() {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  }

  function makeCrystalSprite(coreRgb, midRgb, outerRgb, size) {
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    const g = c.getContext("2d");
    const h = size / 2;
    const grad = g.createRadialGradient(h, h, 0, h, h, h);
    grad.addColorStop(0.0, `rgba(${coreRgb}, 1)`);
    grad.addColorStop(0.18, `rgba(${midRgb}, 0.92)`);
    grad.addColorStop(0.46, `rgba(${outerRgb}, 0.34)`);
    grad.addColorStop(1.0, `rgba(${outerRgb}, 0)`);
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
    return c;
  }

  const themes = {
    festive: {
      sprites: [
        makeCrystalSprite("255,255,255", "255,252,235", "255,225,130", 48),
        makeCrystalSprite("235,255,245", "65,245,150",  "14,175,92",   48),
        makeCrystalSprite("255,255,240", "255,224,95",  "245,165,25",  48),
        makeCrystalSprite("255,235,240", "255,72,102",  "215,20,58",   48),
        makeCrystalSprite("255,240,255", "205,120,255", "145,50,235",  48),
        makeCrystalSprite("255,236,210", "225,148,68",  "148,74,20",   48)
      ],
      shardFills: [
        "rgba(255, 255, 255, 0.88)",
        "rgba(42, 232, 138, 0.80)",
        "rgba(255, 214, 72, 0.84)",
        "rgba(255, 58, 92, 0.84)",
        "rgba(195, 102, 255, 0.82)",
        "rgba(205, 122, 48, 0.86)"
      ],
      shardEdges: [
        "rgba(255, 255, 255, 0.95)",
        "rgba(175, 255, 215, 0.94)",
        "rgba(255, 246, 185, 0.96)",
        "rgba(255, 185, 200, 0.94)",
        "rgba(235, 195, 255, 0.94)",
        "rgba(255, 212, 150, 0.96)"
      ],
      auraInner: "rgba(255, 202, 105, 0.16)",
      auraMid: "rgba(255, 132, 58, 0.08)",
      flareTint: "255, 246, 214",
      floorGlowA: "rgba(255, 200, 95, 0.34)",
      floorGlowB: "rgba(235, 118, 52, 0.20)",
      floorGlowC: "rgba(185, 72, 42, 0.12)"
    },
    crystal: {
      sprites: [
        makeCrystalSprite("255,255,255", "235,246,255", "130,185,255", 48),
        makeCrystalSprite("255,255,255", "135,205,255", "65,130,255",  48),
        makeCrystalSprite("255,252,255", "215,155,255", "158,72,245",  48),
        makeCrystalSprite("255,255,255", "245,185,255", "195,95,235",  48),
        makeCrystalSprite("255,255,255", "165,235,255", "80,185,245",  48),
        makeCrystalSprite("245,248,255", "175,195,255", "105,125,220", 48)
      ],
      shardFills: [
        "rgba(255, 255, 255, 0.88)",
        "rgba(115, 195, 255, 0.80)",
        "rgba(195, 125, 255, 0.82)",
        "rgba(240, 165, 255, 0.82)",
        "rgba(145, 230, 255, 0.80)",
        "rgba(165, 188, 255, 0.84)"
      ],
      shardEdges: [
        "rgba(255, 255, 255, 0.95)",
        "rgba(210, 240, 255, 0.94)",
        "rgba(235, 205, 255, 0.94)",
        "rgba(255, 225, 255, 0.94)",
        "rgba(215, 248, 255, 0.94)",
        "rgba(235, 245, 255, 0.96)"
      ],
      auraInner: "rgba(185, 145, 255, 0.16)",
      auraMid: "rgba(255, 165, 95, 0.08)",
      flareTint: "225, 240, 255",
      floorGlowA: "rgba(175, 185, 255, 0.30)",
      floorGlowB: "rgba(255, 165, 85, 0.18)",
      floorGlowC: "rgba(185, 95, 225, 0.12)"
    }
  };

  const warmBokehSprite = makeCrystalSprite("255,250,224", "255,204,108", "235,120,38", 64);

  let currentTheme = "festive";
  let snowEnabled = true;
  let isDispersed = false;
  let morphProgress = 0; // 0 = assembled tree, 1 = dispersed stardust
  let sceneVisualMode = "intro"; // 'intro' (winter aurora lake) | 'tree' (courtyard + 3D crystal tree)
  let hangingLetter = "T";
  let garlandRevealElapsed = 99;
  let garlandRevealActive = false;
  let lastTreeFrameT = 0;

  const CHARM_PALETTES = [
    { hi: "#fffdf0", main: "#fde047", mid: "#f59e0b", dark: "#92400e", rim: "#fffbeb", glow: "rgba(253, 224, 71, 0.78)" },
    { hi: "#fff0f7", main: "#ff66b2", mid: "#e11d48", dark: "#881337", rim: "#ffe4f0", glow: "rgba(255, 102, 178, 0.78)" },
    { hi: "#ebfbff", main: "#38bdf8", mid: "#0284c7", dark: "#0c4a6e", rim: "#e0f2fe", glow: "rgba(56, 189, 248, 0.78)" },
    { hi: "#f8edff", main: "#c084fc", mid: "#9333ea", dark: "#4c1d95", rim: "#f3e8ff", glow: "rgba(192, 132, 252, 0.78)" },
    { hi: "#ecfff8", main: "#34d399", mid: "#059669", dark: "#064e3b", rim: "#d1fae5", glow: "rgba(52, 211, 153, 0.76)" }
  ];

  function makeScatter(x, y, z) {
    const baseAng = Math.atan2(z, x);
    const swirl = baseAng + (rand() - 0.5) * 1.9 + (y > 0.3 ? 0.5 : -0.4);
    const dist = 0.85 + rand() * 1.75;
    return {
      dx: Math.cos(swirl) * dist,
      dy: y * (0.45 + rand() * 0.65) + (rand() - 0.52) * 1.45,
      dz: Math.sin(swirl) * dist,
      delay: Math.min(0.32, Math.max(0, ((y + 1.0) / 2.0) * 0.22 + rand() * 0.12)),
      wobblePhase: rand() * Math.PI * 2,
      wobbleSpeed: 0.7 + rand() * 1.1
    };
  }

  function easeInOutCubic(x) {
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  }

  function getMorphedPos(item, globalMorph, t) {
    const d = item.delay || 0;
    const span = Math.max(0.01, 1 - d);
    const localRaw = Math.max(0, Math.min(1, (globalMorph - d) / span));
    const e = easeInOutCubic(localRaw);
    const wobbleAmp = e * 0.055;
    const swirlAng = e * 1.35 * (item.y < 0.4 ? 1 : 0.5);
    const sc = Math.cos(swirlAng);
    const ss = Math.sin(swirlAng);
    const mx = item.x + (item.dx - item.x) * e;
    const my = item.y + (item.dy - item.y) * e;
    const mz = item.z + (item.dz - item.z) * e;
    return {
      x: mx * sc - mz * ss + Math.sin(t * item.wobbleSpeed + item.wobblePhase) * wobbleAmp,
      y: my + Math.cos(t * (item.wobbleSpeed * 0.8) + item.wobblePhase) * wobbleAmp,
      z: mx * ss + mz * sc,
      e
    };
  }

  const particles = [];
  const shards = [];
  const flareNodes = [];
  const garlandOrnaments = [];
  const giftBoxes = [];
  const dustMotes = [];
  const hoveredGiftInitial = null;
  let hoveredGiftId = hoveredGiftInitial;
  let modalLocked = false;
  let miniInsideAlpha = 1;
  const openedGiftIds = new Set();

  // Preload real miniature photos & luminous flower bouquets placed inside ALL 8 translucent crystal gift boxes
  const MINI_PHOTO_SRCS = [
    "images/photo-1.jpg",
    "images/photo-2.jpg",
    "images/photo-3.jpg",
    "images/photo-4.jpg",
    "images/photo-5.jpg"
  ];
  const miniPhotoImgs = MINI_PHOTO_SRCS.map((src) => {
    const img = new Image();
    img.src = src;
    return img;
  });

  const MINI_FLOWER_KEYS = ["pink", "blue", "gold", "purple", "ruby"];
  const miniFlowerImgs = MINI_FLOWER_KEYS.map((key) => {
    const img = new Image();
    if (global.FLOWER_ASSETS && global.FLOWER_ASSETS[key]) {
      img.src = global.FLOWER_ASSETS[key];
    }
    return img;
  });
  const touchBursts = [];
  const warmBokeh = [];
  const snowflakes = [];
  const windowSnow = [];
  const shootingStars = [];
  const introStars = [];

  function resetShootingStar(m, initialDelay) {
    const fromRight = Math.random() < 0.78;
    m.x = fromRight ? (0.28 + Math.random() * 0.74) : (0.02 + Math.random() * 0.55);
    m.y = 0.04 + Math.random() * 0.30;
    const speed = 0.46 + Math.random() * 0.32;
    const ang = fromRight ? (Math.PI * (0.74 + Math.random() * 0.12)) : (Math.PI * (0.14 + Math.random() * 0.12));
    m.vx = Math.cos(ang) * speed;
    m.vy = Math.sin(ang) * speed * 0.72;
    m.len = 0.14 + Math.random() * 0.11;
    m.life = 0;
    m.duration = 0.78 + Math.random() * 0.52;
    m.wait = initialDelay !== undefined ? initialDelay : (0.35 + Math.random() * 1.65);
  }

  function initBackdrop() {
    warmBokeh.length = 0;
    for (let i = 0; i < 28; i++) {
      warmBokeh.push({
        nx: rand(),
        ny: 0.08 + rand() * 0.58,
        size: 16 + rand() * 44,
        phase: rand() * Math.PI * 2,
        speed: 0.6 + rand() * 1.4,
        alpha: 0.07 + rand() * 0.14
      });
    }

    windowSnow.length = 0;
    for (let i = 0; i < 36; i++) {
      windowSnow.push({
        x: rand(),
        y: rand(),
        r: 1.0 + rand() * 1.8,
        vy: 0.08 + rand() * 0.14,
        drift: rand() * Math.PI * 2
      });
    }

    shootingStars.length = 0;
    for (let i = 0; i < 7; i++) {
      const m = {};
      resetShootingStar(m, 0.15 + i * 0.45);
      shootingStars.push(m);
    }

    introStars.length = 0;
    for (let i = 0; i < 110; i++) {
      introStars.push({
        x: rand(),
        y: rand() * 0.64,
        r: 0.6 + rand() * 1.7,
        phase: rand() * Math.PI * 2,
        speed: 0.9 + rand() * 2.4,
        tint: i % 5 === 0 ? "196, 232, 255" : (i % 7 === 0 ? "255, 226, 178" : "255, 252, 245")
      });
    }
  }

  function initSnow() {
    snowflakes.length = 0;
    const count = Math.min(85, Math.floor(W / 10));
    for (let i = 0; i < count; i++) {
      snowflakes.push({
        x: Math.random() * W,
        y: Math.random() * H,
        r: 0.9 + Math.random() * 2.2,
        vy: 0.32 + Math.random() * 0.78,
        vx: (Math.random() - 0.5) * 0.3,
        drift: Math.random() * Math.PI * 2,
        alpha: 0.25 + Math.random() * 0.58
      });
    }
  }

  function addParticle(x, y, z, size, colorIdx, alpha, twinkleSpeed, isCore) {
    const sc = makeScatter(x, y, z);
    particles.push({
      x, y, z,
      dx: sc.dx, dy: sc.dy, dz: sc.dz,
      delay: sc.delay, wobblePhase: sc.wobblePhase, wobbleSpeed: sc.wobbleSpeed,
      size,
      colorIdx,
      baseAlpha: alpha,
      phase: rand() * Math.PI * 2,
      speed: twinkleSpeed,
      isCore: !!isCore
    });
  }

  function addShard(x, y, z, size, colorIdx, spinOffset, aspect) {
    const sc = makeScatter(x, y, z);
    shards.push({
      x, y, z,
      dx: sc.dx, dy: sc.dy, dz: sc.dz,
      delay: sc.delay, wobblePhase: sc.wobblePhase, wobbleSpeed: sc.wobbleSpeed,
      size,
      colorIdx,
      angle: spinOffset,
      aspect: aspect || (0.45 + rand() * 0.35),
      phase: rand() * Math.PI * 2,
      speed: 1.4 + rand() * 2.4
    });
  }

  function addLineParticles(x1, y1, z1, x2, y2, z2, count, colorIdx, size, jitter) {
    for (let i = 0; i <= count; i++) {
      const f = i / count;
      const x = x1 + (x2 - x1) * f + (rand() - 0.5) * jitter;
      const y = y1 + (y2 - y1) * f + (rand() - 0.5) * jitter;
      const z = z1 + (z2 - z1) * f + (rand() - 0.5) * jitter;
      addParticle(x, y, z, size * (0.75 + rand() * 0.55), colorIdx, 0.74 + rand() * 0.26, 1.8 + rand() * 2.5, false);
    }
  }

  function buildCrystalTrunk() {
    const yTop = 0.44;
    const yBottom = 0.88;
    const ribs = 12;

    for (let r = 0; r < ribs; r++) {
      const ang = (r / ribs) * Math.PI * 2;
      const steps = 22;
      for (let s = 0; s <= steps; s++) {
        const f = s / steps;
        const y = yTop + (yBottom - yTop) * f;
        const rootFlare = f > 0.72 ? Math.pow((f - 0.72) / 0.28, 1.5) * 0.055 : 0;
        const radius = 0.072 + f * 0.018 + rootFlare;
        const px = Math.cos(ang) * radius + (rand() - 0.5) * 0.008;
        const pz = Math.sin(ang) * radius + (rand() - 0.5) * 0.008;

        addParticle(px, y, pz, 0.017 + rand() * 0.014, 5, 0.78 + rand() * 0.22, 1.6 + rand() * 1.8, false);

        if (s >= 2 && s % 2 === 0) {
          addShard(px, y, pz, 0.022 + rand() * 0.014, 5, (rand() - 0.5) * 0.28, 0.36);
        }
      }
    }

    for (let i = 0; i < 65; i++) {
      const f = rand();
      const y = yTop + (yBottom - yTop) * f;
      const r = rand() * 0.062;
      const ang = rand() * Math.PI * 2;
      addParticle(Math.cos(ang) * r, y, Math.sin(ang) * r, 0.024 + rand() * 0.018, 5, 0.52, 1.4, true);
    }
  }

  function buildCrystalGiftBox(cx, baseY, cz, w, h, d, yaw, boxColor, ribbonColor) {
    const cos = Math.cos(yaw);
    const sin = Math.sin(yaw);
    function rot(lx, ly, lz) {
      return [
        cx + lx * cos - lz * sin,
        baseY + ly,
        cz + lx * sin + lz * cos
      ];
    }

    const hw = w * 0.5;
    const hd = d * 0.5;
    const corners = [
      rot(-hw, 0, -hd), rot(hw, 0, -hd), rot(hw, 0, hd), rot(-hw, 0, hd),
      rot(-hw, -h, -hd), rot(hw, -h, -hd), rot(hw, -h, hd), rot(-hw, -h, hd)
    ];

    const edges = [
      [0,1],[1,2],[2,3],[3,0],
      [4,5],[5,6],[6,7],[7,4],
      [0,4],[1,5],[2,6],[3,7]
    ];

    edges.forEach(([a, b]) => {
      const p1 = corners[a];
      const p2 = corners[b];
      addLineParticles(p1[0], p1[1], p1[2], p2[0], p2[1], p2[2], 7, boxColor, 0.015, 0.004);
    });

    const r1a = rot(0, 0, -hd), r1b = rot(0, -h, -hd);
    const r2a = rot(0, 0, hd),  r2b = rot(0, -h, hd);
    const r3a = rot(-hw, 0, 0), r3b = rot(-hw, -h, 0);
    const r4a = rot(hw, 0, 0),  r4b = rot(hw, -h, 0);
    addLineParticles(r1a[0], r1a[1], r1a[2], r1b[0], r1b[1], r1b[2], 6, ribbonColor, 0.017, 0.003);
    addLineParticles(r2a[0], r2a[1], r2a[2], r2b[0], r2b[1], r2b[2], 6, ribbonColor, 0.017, 0.003);
    addLineParticles(r3a[0], r3a[1], r3a[2], r3b[0], r3b[1], r3b[2], 6, ribbonColor, 0.017, 0.003);
    addLineParticles(r4a[0], r4a[1], r4a[2], r4b[0], r4b[1], r4b[2], 6, ribbonColor, 0.017, 0.003);
    addLineParticles(r1b[0], r1b[1], r1b[2], r2b[0], r2b[1], r2b[2], 6, ribbonColor, 0.018, 0.003);
    addLineParticles(r3b[0], r3b[1], r3b[2], r4b[0], r4b[1], r4b[2], 6, ribbonColor, 0.018, 0.003);

    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const loopR = w * 0.24 * Math.abs(Math.cos(a * 2));
      const pt = rot(Math.cos(a) * loopR, -h - Math.abs(Math.sin(a * 2)) * h * 0.24, Math.sin(a) * loopR);
      addParticle(pt[0], pt[1], pt[2], 0.019, ribbonColor, 0.94, 2.8, false);
    }

    for (let i = 0; i < 10; i++) {
      const pt = rot((rand() - 0.5) * w * 0.8, -rand() * h * 0.85, (rand() - 0.5) * d * 0.8);
      addShard(pt[0], pt[1], pt[2], 0.016 + rand() * 0.012, boxColor, rand() * Math.PI, 0.55);
    }
  }

  function buildScene() {
    particles.length = 0;
    shards.length = 0;
    flareNodes.length = 0;
    garlandOrnaments.length = 0;
    giftBoxes.length = 0;
    dustMotes.length = 0;

    const canopyTop = -0.84;
    const canopyHeight = 1.36;

    for (let i = 0; i < 165; i++) {
      const p = Math.pow(rand(), 0.78);
      const y = canopyTop + p * canopyHeight;
      const maxR = 0.025 + p * 0.28;
      const r = Math.sqrt(rand()) * maxR;
      const ang = rand() * Math.PI * 2;
      const cIdx = rand() < 0.65 ? 1 : 2;
      addParticle(Math.cos(ang) * r, y, Math.sin(ang) * r, 0.038 + rand() * 0.032, cIdx, 0.34 + rand() * 0.24, 1.3 + rand() * 1.5, true);
    }

    const tiers = 16;
    for (let t = 0; t < tiers; t++) {
      const p = t / (tiers - 1);
      const yBase = canopyTop + p * canopyHeight;
      const tierRadius = 0.030 + Math.pow(p, 0.92) * 0.60;
      const boughs = Math.floor(8 + p * 14);
      for (let b = 0; b < boughs; b++) {
        const ang = (b / boughs) * Math.PI * 2 + t * 0.44;
        const steps = Math.floor(4 + p * 4);
        for (let s = 1; s <= steps; s++) {
          const f = s / steps;
          const r = tierRadius * (0.24 + f * 0.76);
          const droop = f * f * (0.022 + p * 0.040);
          const px = Math.cos(ang) * r + (rand() - 0.5) * 0.024;
          const py = yBase + droop + (rand() - 0.5) * 0.018;
          const pz = Math.sin(ang) * r + (rand() - 0.5) * 0.024;

          const cIdx = f > 0.85 && rand() < 0.28 ? 2 : 1;
          addParticle(px, py, pz, 0.022 + rand() * 0.020, cIdx, 0.62 + f * 0.36, 1.6 + rand() * 2.6, false);

          if (s >= 2 && rand() < 0.50) {
            const shardColor = rand() < 0.72 ? 1 : (rand() < 0.55 ? 2 : 0);
            addShard(px, py, pz, 0.026 + rand() * 0.024, shardColor, ang + (rand() - 0.5) * 0.85, 0.50 + rand() * 0.36);
          }
        }
      }
    }

    const ribbonConfigs = [
      { offset: 0.0,            color: 2, trailColor: 0 },
      { offset: Math.PI * 0.5,  color: 4, trailColor: 0 },
      { offset: Math.PI * 1.0,  color: 2, trailColor: 3 },
      { offset: Math.PI * 1.5,  color: 3, trailColor: 4 }
    ];

    ribbonConfigs.forEach((rc) => {
      const pts = 140;
      for (let i = 0; i < pts; i++) {
        const p = i / (pts - 1);
        const y = canopyTop + p * (canopyHeight + 0.02);
        const radius = 0.015 + Math.pow(p, 0.92) * 0.56;
        const angle = rc.offset + p * Math.PI * 5.8;
        const spread = 0.012 + p * 0.022;

        const rx = Math.cos(angle) * radius + (rand() - 0.5) * spread;
        const ry = y + (rand() - 0.5) * spread * 0.6;
        const rz = Math.sin(angle) * radius + (rand() - 0.5) * spread;

        addParticle(rx, ry, rz, 0.015 + rand() * 0.019, rc.color, 0.76 + rand() * 0.24, 2.2 + rand() * 2.8, false);

        if (i % 6 === 0) {
          addShard(rx, ry, rz, 0.017 + rand() * 0.017, rc.color, rand() * Math.PI, 0.48);
        }

        if (rand() < 0.40) {
          const driftR = radius + (rand() - 0.3) * 0.055;
          const driftA = angle - rand() * 0.22;
          addParticle(
            Math.cos(driftA) * driftR,
            y + (rand() - 0.5) * 0.035,
            Math.sin(driftA) * driftR,
            0.010 + rand() * 0.014,
            rc.trailColor,
            0.5 + rand() * 0.35,
            2.5 + rand() * 2.8,
            false
          );
        }
      }
    });

    // Miniature 3D Crystal Letter "T" Ornaments hanging directly along the 4 spiral light garlands
    const garlandSamples = [
      { rcIdx: 0, p: 0.20 }, { rcIdx: 2, p: 0.24 },
      { rcIdx: 1, p: 0.30 }, { rcIdx: 3, p: 0.35 },
      { rcIdx: 0, p: 0.41 }, { rcIdx: 2, p: 0.46 },
      { rcIdx: 1, p: 0.52 }, { rcIdx: 3, p: 0.57 },
      { rcIdx: 0, p: 0.63 }, { rcIdx: 2, p: 0.68 },
      { rcIdx: 1, p: 0.74 }, { rcIdx: 3, p: 0.78 },
      { rcIdx: 0, p: 0.83 }, { rcIdx: 2, p: 0.87 },
      { rcIdx: 1, p: 0.90 }, { rcIdx: 3, p: 0.92 }
    ];

    garlandSamples.forEach((gs, idx) => {
      const rc = ribbonConfigs[gs.rcIdx];
      const p = gs.p;
      const attachY = canopyTop + p * (canopyHeight + 0.02);
      const ribbonR = 0.015 + Math.pow(p, 0.92) * 0.56;
      const angle = rc.offset + p * Math.PI * 5.8;

      const ax = Math.cos(angle) * ribbonR;
      const az = Math.sin(angle) * ribbonR;

      // Hang slightly outside the spiral light strand & gently downward from its gold loop
      const hangR = ribbonR + 0.032 + p * 0.016;
      const hx = Math.cos(angle) * hangR;
      const hy = attachY + 0.052 + p * 0.010;
      const hz = Math.sin(angle) * hangR;

      const sc = makeScatter(hx, hy, hz);
      const distFromHeroP = Math.abs(p - 0.41);
      garlandOrnaments.push({
        ax, ay: attachY, az,
        x: hx, y: hy, z: hz,
        dx: sc.dx, dy: sc.dy, dz: sc.dz,
        delay: sc.delay,
        wobblePhase: sc.wobblePhase,
        wobbleSpeed: sc.wobbleSpeed,
        size: 0.058 + p * 0.022,
        paletteIdx: idx % CHARM_PALETTES.length,
        phase: idx * 1.15 + rand() * 0.8,
        swaySpeed: 1.7 + rand() * 0.9,
        revealDelay: 0.72 + distFromHeroP * 1.65 + (idx % 3) * 0.09,
        isHero: idx === 4
      });
    });

    // Guarantee one prominent hero front "T" charm directly facing camera at p = 0.40 on the front ribbon
    {
      const hp = 0.40;
      const hyAttach = canopyTop + hp * (canopyHeight + 0.02);
      const hr = 0.015 + Math.pow(hp, 0.92) * 0.56;
      const hAng = -Math.PI * 0.5; // (0, -hr) faces straight toward front camera when rotY ≈ 0
      const hx = Math.cos(hAng) * (hr + 0.042);
      const hy = hyAttach + 0.056;
      const hz = Math.sin(hAng) * (hr + 0.042);
      const hsc = makeScatter(hx, hy, hz);
      garlandOrnaments.push({
        ax: Math.cos(hAng) * hr,
        ay: hyAttach,
        az: Math.sin(hAng) * hr,
        x: hx, y: hy, z: hz,
        dx: hsc.dx, dy: hsc.dy, dz: hsc.dz,
        delay: hsc.delay,
        wobblePhase: hsc.wobblePhase,
        wobbleSpeed: hsc.wobbleSpeed,
        size: 0.088,
        paletteIdx: 0,
        phase: 0.2,
        swaySpeed: 1.6,
        revealDelay: 0.58,
        isHero: true
      });
    }

    for (let i = 0; i < 52; i++) {
      const p = 0.08 + Math.sqrt(rand()) * 0.88;
      const y = canopyTop + p * canopyHeight;
      const r = (0.020 + Math.pow(p, 0.92) * 0.56) * (0.90 + rand() * 0.13);
      const ang = rand() * Math.PI * 2;
      const ox = Math.cos(ang) * r;
      const oz = Math.sin(ang) * r;

      const roll = rand();
      const cIdx = roll < 0.38 ? 3 : (roll < 0.70 ? 2 : 4);

      addShard(ox, y, oz, 0.026 + rand() * 0.018, cIdx, rand() * Math.PI, 0.65);
      const fsc = makeScatter(ox, y, oz);
      flareNodes.push({
        x: ox, y, z: oz,
        dx: fsc.dx, dy: fsc.dy, dz: fsc.dz,
        delay: fsc.delay, wobblePhase: fsc.wobblePhase, wobbleSpeed: fsc.wobbleSpeed,
        size: 0.030 + rand() * 0.025,
        colorIdx: cIdx,
        phase: rand() * Math.PI * 2,
        speed: 1.8 + rand() * 2.5
      });
    }

    buildCrystalTrunk();

    const starY = -0.94;
    const starArms = [
      [0, -0.145, 0], [0, 0.145, 0],
      [-0.125, 0, 0], [0.125, 0, 0],
      [0, 0, -0.125], [0, 0, 0.125],
      [-0.085, -0.085, 0], [0.085, -0.085, 0],
      [-0.085, 0.085, 0], [0.085, 0.085, 0]
    ];
    starArms.forEach(([dx, dy, dz]) => {
      addLineParticles(0, starY, 0, dx, starY + dy, dz, 10, 2, 0.023, 0.004);
    });
    for (let i = 0; i < 42; i++) {
      const a = rand() * Math.PI * 2;
      const r = rand() * 0.045;
      addParticle(Math.cos(a) * r, starY + (rand() - 0.5) * 0.045, Math.sin(a) * r, 0.03 + rand() * 0.024, 0, 0.96, 3.4, true);
    }
    for (let i = 0; i < 6; i++) {
      addShard((rand() - 0.5) * 0.04, starY + (rand() - 0.5) * 0.04, (rand() - 0.5) * 0.04, 0.036, 2, (i / 6) * Math.PI, 0.45);
    }

    for (let i = 0; i < 160; i++) {
      const ang = (i / 160) * Math.PI * 2;
      const r = 0.56 + (rand() - 0.5) * 0.08;
      const cIdx = i % 3 === 0 ? 2 : (i % 3 === 1 ? 4 : 1);
      addParticle(Math.cos(ang) * r, 0.88 + (rand() - 0.5) * 0.02, Math.sin(ang) * r, 0.015 + rand() * 0.017, cIdx, 0.48 + rand() * 0.38, 2.0 + rand() * 2.2, false);
    }

    const giftRing = [
      { ang: -1.57, dist: 0.39, w: 0.19, h: 0.16, d: 0.19, yaw:  0.12, bc: 3, rc: 2, giftId: "gift-1", photoIdx: 0, flowerIdx: 0, label: "Nhấn mở hộp quà" },
      { ang: -0.82, dist: 0.40, w: 0.18, h: 0.15, d: 0.18, yaw:  0.35, bc: 2, rc: 3, giftId: "gift-2", photoIdx: 1, flowerIdx: 1, label: "Nhấn mở hộp quà" },
      { ang: -0.08, dist: 0.41, w: 0.18, h: 0.15, d: 0.18, yaw: -0.22, bc: 4, rc: 2, giftId: "gift-3", photoIdx: 2, flowerIdx: 2, label: "Nhấn mở hộp quà" },
      { ang:  0.68, dist: 0.39, w: 0.18, h: 0.15, d: 0.18, yaw:  0.48, bc: 1, rc: 2, giftId: "gift-4", photoIdx: 3, flowerIdx: 3, label: "Nhấn mở hộp quà" },
      { ang:  1.45, dist: 0.40, w: 0.19, h: 0.16, d: 0.18, yaw:  0.20, bc: 3, rc: 0, giftId: "gift-5", photoIdx: 4, flowerIdx: 4, label: "Nhấn mở hộp quà" },
      { ang:  2.22, dist: 0.41, w: 0.18, h: 0.15, d: 0.18, yaw: -0.55, bc: 4, rc: 0, giftId: "gift-6", photoIdx: 0, flowerIdx: 2, label: "Nhấn mở hộp quà" },
      { ang: -2.98, dist: 0.40, w: 0.19, h: 0.16, d: 0.18, yaw:  0.25, bc: 1, rc: 3, giftId: "gift-7", photoIdx: 2, flowerIdx: 0, label: "Nhấn mở hộp quà" },
      { ang: -2.28, dist: 0.38, w: 0.18, h: 0.15, d: 0.18, yaw: -0.30, bc: 2, rc: 4, giftId: "gift-8", photoIdx: 3, flowerIdx: 1, label: "Nhấn mở hộp quà" }
    ];

    giftRing.forEach((g, idx) => {
      const gx = Math.cos(g.ang) * g.dist;
      const gz = Math.sin(g.ang) * g.dist;
      buildCrystalGiftBox(gx, 0.88, gz, g.w, g.h, g.d, g.yaw, g.bc, g.rc);
      giftBoxes.push({
        giftId: g.giftId,
        photoIdx: g.photoIdx,
        flowerIdx: g.flowerIdx,
        tiltSign: idx % 2 === 0 ? 1 : -1,
        label: g.label,
        x: gx,
        y: 0.88 - g.h * 0.50,
        topY: 0.88 - g.h - 0.04,
        z: gz,
        w: g.w,
        h: g.h,
        phase: idx * 0.9,
        sx: -999,
        sy: -999,
        topSx: -999,
        topSy: -999,
        hitR: 0,
        rz: 99,
        visible: false
      });
    });

    for (let i = 0; i < 80; i++) {
      const ang = rand() * Math.PI * 2;
      const r = 0.35 + rand() * 1.15;
      dustMotes.push({
        ang,
        r,
        y: -1.05 + rand() * 2.15,
        vy: -0.0007 - rand() * 0.0014,
        vAng: (rand() - 0.5) * 0.003,
        size: 0.011 + rand() * 0.016,
        colorIdx: Math.floor(rand() * 5),
        phase: rand() * Math.PI * 2
      });
    }
  }

  // Draw Cozy Warm Outdoor Christmas Courtyard Backdrop
  function drawOutdoorLamp(x, y, h, flicker) {
    const poleTop = y - h;
    // Pole
    ctx.strokeStyle = "#1c1518";
    ctx.lineWidth = Math.max(2.5, h * 0.04);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, poleTop);
    ctx.stroke();

    // Base
    ctx.fillStyle = "#221a1e";
    ctx.beginPath();
    ctx.roundRect(x - 5, y - 8, 10, 8, 2);
    ctx.fill();

    // Warm radial light halo around lantern
    const haloR = h * 0.95;
    const halo = ctx.createRadialGradient(x, poleTop, 2, x, poleTop, haloR);
    halo.addColorStop(0.0, `rgba(255, 224, 146, ${(0.52 * flicker).toFixed(2)})`);
    halo.addColorStop(0.32, `rgba(255, 168, 72, ${(0.22 * flicker).toFixed(2)})`);
    halo.addColorStop(1.0, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(x, poleTop, haloR, 0, Math.PI * 2);
    ctx.fill();

    // Lantern cap & glowing glass
    ctx.fillStyle = "#1c1416";
    ctx.beginPath();
    ctx.moveTo(x - 7, poleTop - 5);
    ctx.lineTo(x, poleTop - 12);
    ctx.lineTo(x + 7, poleTop - 5);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#fff1ba";
    ctx.beginPath();
    ctx.roundRect(x - 4.5, poleTop - 5, 9, 10, 2);
    ctx.fill();

    // Warm amber light pool on snow around lamp base
    const pool = ctx.createRadialGradient(x, y + 4, 2, x, y + 4, h * 0.72);
    pool.addColorStop(0.0, `rgba(255, 198, 104, ${(0.28 * flicker).toFixed(2)})`);
    pool.addColorStop(1.0, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = pool;
    ctx.beginPath();
    ctx.ellipse(x, y + 4, h * 0.72, h * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawCozyCottage(cx, baseY, w, h, t, phase) {
    const x = cx - w * 0.5;
    const y = baseY - h;
    const roofH = h * 0.62;

    // Warm ambient glow spilled onto nearby snow
    const bloom = ctx.createRadialGradient(cx, baseY - h * 0.35, 4, cx, baseY - h * 0.35, w * 1.18);
    bloom.addColorStop(0, "rgba(255, 182, 86, 0.24)");
    bloom.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = bloom;
    ctx.beginPath();
    ctx.arc(cx, baseY - h * 0.35, w * 1.18, 0, Math.PI * 2);
    ctx.fill();

    // Chimney + drifting soft smoke
    const chX = cx + w * 0.22;
    const chY = y - roofH * 0.72;
    ctx.fillStyle = "#2d1d1c";
    ctx.fillRect(chX, chY, w * 0.13, roofH * 0.45);
    for (let i = 0; i < 3; i++) {
      const p = ((t * 0.22 + i / 3 + phase) % 1);
      const sx = chX + w * 0.065 + Math.sin(t + i * 2 + phase) * 6 + p * 12;
      const sy = chY - 4 - p * 34;
      const sr = 3.5 + p * 7;
      ctx.fillStyle = `rgba(255, 232, 206, ${((1 - p) * 0.16).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Timber walls
    ctx.fillStyle = "#3c221b";
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, [2, 2, 0, 0]);
    ctx.fill();

    // Snowy pitched roof
    ctx.fillStyle = "#241822";
    ctx.beginPath();
    ctx.moveTo(x - w * 0.14, y + 4);
    ctx.lineTo(cx, y - roofH);
    ctx.lineTo(x + w * 0.14 + w, y + 4);
    ctx.closePath();
    ctx.fill();

    // Soft warm-lit snow cap on roof
    ctx.fillStyle = "#e8d6d0";
    ctx.beginPath();
    ctx.moveTo(x - w * 0.15, y + 2);
    ctx.quadraticCurveTo(cx - w * 0.3, y - roofH * 0.56, cx, y - roofH - 2);
    ctx.quadraticCurveTo(cx + w * 0.3, y - roofH * 0.56, x + w * 1.15, y + 2);
    ctx.lineTo(x + w * 1.08, y + 8);
    ctx.quadraticCurveTo(cx + w * 0.25, y - roofH * 0.38, cx, y - roofH + 9);
    ctx.quadraticCurveTo(cx - w * 0.25, y - roofH * 0.38, x - w * 0.08, y + 8);
    ctx.closePath();
    ctx.fill();

    // Cozy glowing windows (left & right)
    const winW = w * 0.21;
    const winH = h * 0.36;
    const winY = y + h * 0.32;
    [cx - w * 0.27, cx + w * 0.06].forEach((wx) => {
      const glow = 0.88 + 0.12 * Math.sin(t * 2.4 + wx);
      ctx.fillStyle = `rgba(255, 206, 108, ${glow.toFixed(2)})`;
      ctx.beginPath();
      ctx.roundRect(wx, winY, winW, winH, 2);
      ctx.fill();
      ctx.strokeStyle = "#3c221b";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(wx + winW * 0.5, winY);
      ctx.lineTo(wx + winW * 0.5, winY + winH);
      ctx.moveTo(wx, winY + winH * 0.5);
      ctx.lineTo(wx + winW, winY + winH * 0.5);
      ctx.stroke();
    });

    // Wooden arched door
    ctx.fillStyle = "#54291c";
    ctx.beginPath();
    ctx.roundRect(cx - w * 0.075, baseY - h * 0.36, w * 0.15, h * 0.36, [6, 6, 0, 0]);
    ctx.fill();
  }

  function drawPineSilhouette(x, baseY, h, color, hasLights, t, seedOffset) {
    const tiers = 4;
    ctx.fillStyle = color;
    for (let i = 0; i < tiers; i++) {
      const ty = baseY - h * (0.28 + i * 0.2);
      const tw = h * (0.34 - i * 0.062);
      const th = h * (0.36 - i * 0.03);
      ctx.beginPath();
      ctx.moveTo(x - tw, ty + th * 0.55);
      ctx.lineTo(x, ty - th * 0.65);
      ctx.lineTo(x + tw, ty + th * 0.55);
      ctx.closePath();
      ctx.fill();

      if (hasLights) {
        const dots = 3 - (i > 2 ? 1 : 0);
        for (let d = 0; d < dots; d++) {
          const f = dots === 1 ? 0.5 : d / (dots - 1);
          const lx = x + (f - 0.5) * tw * 1.25;
          const ly = ty + th * 0.28;
          const twk = 0.55 + 0.45 * Math.sin(t * 2.1 + seedOffset + i * 1.7 + d * 2.3);
          const sz = 11 * twk;
          ctx.globalAlpha = 0.65 * twk;
          ctx.drawImage(warmBokehSprite, lx - sz * 0.5, ly - sz * 0.5, sz, sz);
        }
        ctx.globalAlpha = 1;
      }
    }
  }

  function drawAurora(t, horizonY) {
    const ribbons = [
      {
        baseY: horizonY * 0.27, amp: 28, height: horizonY * 0.36, speed: 0.45, phase: 0.0,
        topC: "rgba(148, 86, 255, 0.28)",
        midC: "rgba(56, 242, 178, 0.46)",
        edgeC: "rgba(135, 255, 212, 0.62)"
      },
      {
        baseY: horizonY * 0.39, amp: 22, height: horizonY * 0.30, speed: 0.34, phase: 2.2,
        topC: "rgba(236, 118, 214, 0.24)",
        midC: "rgba(82, 225, 255, 0.38)",
        edgeC: "rgba(168, 245, 255, 0.52)"
      },
      {
        baseY: horizonY * 0.20, amp: 18, height: horizonY * 0.24, speed: 0.52, phase: 4.1,
        topC: "rgba(122, 92, 255, 0.22)",
        midC: "rgba(92, 248, 188, 0.34)",
        edgeC: "rgba(195, 255, 228, 0.44)"
      }
    ];
    const segs = 22;
    for (let r = 0; r < ribbons.length; r++) {
      const rb = ribbons[r];
      const grad = ctx.createLinearGradient(0, rb.baseY - rb.height * 0.72, 0, rb.baseY + rb.height * 0.52);
      grad.addColorStop(0.0, "rgba(0, 0, 0, 0)");
      grad.addColorStop(0.28, rb.topC);
      grad.addColorStop(0.72, rb.midC);
      grad.addColorStop(0.90, rb.edgeC);
      grad.addColorStop(1.0, "rgba(0, 0, 0, 0)");

      const botPts = [];
      ctx.fillStyle = grad;
      ctx.beginPath();
      for (let i = 0; i <= segs; i++) {
        const f = i / segs;
        const x = f * W;
        const wave = Math.sin(f * Math.PI * 2.2 + t * rb.speed + rb.phase) * rb.amp
                   + Math.cos(f * Math.PI * 4.2 - t * rb.speed * 0.7 + rb.phase) * (rb.amp * 0.36);
        const topY = rb.baseY + wave - rb.height * (0.58 + 0.16 * Math.sin(f * Math.PI * 3.5 + t * 0.8 + r));
        if (i === 0) ctx.moveTo(x, topY);
        else ctx.lineTo(x, topY);
      }
      for (let i = segs; i >= 0; i--) {
        const f = i / segs;
        const x = f * W;
        const wave = Math.sin(f * Math.PI * 2.2 + t * rb.speed + rb.phase) * rb.amp
                   + Math.cos(f * Math.PI * 4.2 - t * rb.speed * 0.7 + rb.phase) * (rb.amp * 0.36);
        const botY = rb.baseY + wave + rb.height * (0.38 + 0.12 * Math.sin(f * Math.PI * 3 + t * 0.6));
        botPts.push([x, botY]);
        ctx.lineTo(x, botY);
      }
      ctx.closePath();
      ctx.fill();

      // Crisp luminous lower aurora curtain rim
      ctx.strokeStyle = rb.edgeC;
      ctx.lineWidth = r === 0 ? 2.4 : 1.7;
      ctx.beginPath();
      for (let i = 0; i < botPts.length; i++) {
        if (i === 0) ctx.moveTo(botPts[i][0], botPts[i][1] - 3);
        else ctx.lineTo(botPts[i][0], botPts[i][1] - 3);
      }
      ctx.stroke();

      // Subtle vertical aurora light pillars on main ribbon
      if (r === 0) {
        ctx.lineWidth = 2.2;
        for (let i = 1; i < botPts.length - 1; i += 2) {
          const bx = botPts[i][0];
          const by = botPts[i][1] - 4;
          const pulse = 0.45 + 0.55 * Math.sin(t * 1.4 + i * 0.9);
          const rayH = rb.height * (0.42 + 0.32 * pulse);
          ctx.strokeStyle = `rgba(140, 255, 215, ${(0.22 * pulse).toFixed(2)})`;
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.lineTo(bx + Math.sin(t * 0.5 + i) * 4, by - rayH);
          ctx.stroke();
        }
      }
    }
  }

  let lastMeteorT = 0;
  function drawShootingStars(t, horizonY) {
    const dt = Math.min(0.05, Math.max(0.008, t - lastMeteorT));
    lastMeteorT = t;

    for (let i = 0; i < shootingStars.length; i++) {
      const m = shootingStars[i];
      if (m.wait > 0) {
        m.wait -= dt;
        continue;
      }
      m.life += dt;
      if (m.life >= m.duration) {
        resetShootingStar(m);
        continue;
      }
      const p = m.life / m.duration;
      const alpha = p < 0.18 ? (p / 0.18) : (1 - (p - 0.18) / 0.82);
      const headX = (m.x + m.vx * m.life) * W;
      const headY = (m.y + m.vy * m.life) * horizonY * 1.15;
      const tailLen = m.len * Math.max(W, H) * 0.72;
      const mag = Math.hypot(m.vx, m.vy) || 1;
      const tailX = headX - (m.vx / mag) * tailLen;
      const tailY = headY - (m.vy / mag) * tailLen * 0.72;

      // Soft wide glow trail
      const glowGrad = ctx.createLinearGradient(headX, headY, tailX, tailY);
      glowGrad.addColorStop(0.0, `rgba(255, 232, 168, ${(alpha * 0.55).toFixed(2)})`);
      glowGrad.addColorStop(0.45, `rgba(255, 198, 118, ${(alpha * 0.22).toFixed(2)})`);
      glowGrad.addColorStop(1.0, "rgba(255, 180, 95, 0)");

      ctx.strokeStyle = glowGrad;
      ctx.lineWidth = 5.2;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(headX, headY);
      ctx.lineTo(tailX, tailY);
      ctx.stroke();

      // Crisp bright white-gold core streak
      const coreGrad = ctx.createLinearGradient(headX, headY, tailX, tailY);
      coreGrad.addColorStop(0.0, `rgba(255, 255, 250, ${Math.min(1, alpha * 1.05).toFixed(2)})`);
      coreGrad.addColorStop(0.35, `rgba(255, 236, 182, ${(alpha * 0.75).toFixed(2)})`);
      coreGrad.addColorStop(1.0, "rgba(255, 200, 120, 0)");

      ctx.strokeStyle = coreGrad;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(headX, headY);
      ctx.lineTo(tailX, tailY);
      ctx.stroke();

      // Glowing head + crisp 4-point glint
      ctx.globalAlpha = Math.min(1, alpha);
      ctx.drawImage(warmBokehSprite, headX - 9, headY - 9, 18, 18);
      ctx.globalAlpha = 1;
      drawCrossFlare(headX, headY, 8 * alpha, alpha * 0.9, "255, 250, 230");
    }
  }

  // Dedicated Enchanted Arctic Aurora & Frozen Starlight Lake Backdrop for Opening Intro Card
  function drawIntroWinterBackdrop(t) {
    const horizonY = H * 0.64;
    const isNarrow = W < 640;

    // 1. Midnight Sapphire -> Royal Indigo -> Twilight Plum Arctic Sky
    const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
    skyGrad.addColorStop(0.0, "#040818");
    skyGrad.addColorStop(0.36, "#0c1736");
    skyGrad.addColorStop(0.72, "#19264d");
    skyGrad.addColorStop(1.0, "#2f2445");
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, W, horizonY + 10);

    // Subtle festive warm-gold & rose nebula breath behind the center card
    const centerMist = ctx.createRadialGradient(W * 0.5, H * 0.46, 20, W * 0.5, H * 0.46, Math.max(W, H) * 0.58);
    centerMist.addColorStop(0.0, "rgba(255, 198, 122, 0.14)");
    centerMist.addColorStop(0.42, "rgba(186, 98, 175, 0.10)");
    centerMist.addColorStop(0.76, "rgba(42, 165, 195, 0.06)");
    centerMist.addColorStop(1.0, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = centerMist;
    ctx.fillRect(0, 0, W, H);

    // 2. Dense sparkling winter starfield + delicate constellation filaments
    for (let i = 0; i < introStars.length; i++) {
      const st = introStars[i];
      const sx = st.x * W;
      const sy = st.y * horizonY * 1.15;
      const tw = 0.28 + 0.72 * (0.5 + 0.5 * Math.sin(t * st.speed + st.phase));
      ctx.fillStyle = `rgba(${st.tint}, ${(tw * 0.85).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, st.r, 0, Math.PI * 2);
      ctx.fill();
      if (st.r > 1.85 && tw > 0.78) {
        drawCrossFlare(sx, sy, st.r * 3.8 * tw, tw * 0.55, st.tint);
      }
    }

    // 3. Sweeping Emerald, Cyan & Violet-Rose Aurora Borealis Curtains
    drawAurora(t * 0.88, horizonY * 0.96);

    // 4. Occasional Golden-Silver Shooting Stars across upper arctic sky
    drawShootingStars(t, horizonY * 0.92);

    // 5. Luminous Silver-Gold Crescent Winter Moon (upper right) with ethereal halo
    const moonX = isNarrow ? W * 0.82 : W * 0.80;
    const moonY = isNarrow ? H * 0.17 : H * 0.21;
    const moonR = isNarrow ? 22 : 30;

    const moonHalo = ctx.createRadialGradient(moonX, moonY, moonR * 0.35, moonX, moonY, moonR * 5.6);
    moonHalo.addColorStop(0.0, "rgba(255, 245, 214, 0.44)");
    moonHalo.addColorStop(0.28, "rgba(182, 224, 255, 0.18)");
    moonHalo.addColorStop(0.62, "rgba(130, 152, 245, 0.06)");
    moonHalo.addColorStop(1.0, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = moonHalo;
    ctx.beginPath();
    ctx.arc(moonX, moonY, moonR * 5.6, 0, Math.PI * 2);
    ctx.fill();

    // Soft glowing crescent moon disc
    ctx.save();
    ctx.beginPath();
    ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
    const moonGrad = ctx.createRadialGradient(moonX - moonR * 0.3, moonY - moonR * 0.25, 2, moonX, moonY, moonR);
    moonGrad.addColorStop(0.0, "#ffffff");
    moonGrad.addColorStop(0.68, "#fef3c7");
    moonGrad.addColorStop(1.0, "#f6c978");
    ctx.fillStyle = moonGrad;
    ctx.fill();

    // Crescent shadow bite blended cleanly into midnight sky
    ctx.fillStyle = "#0e1a3a";
    ctx.beginPath();
    ctx.arc(moonX - moonR * 0.38, moonY - moonR * 0.22, moonR * 0.86, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 6. Layered Snow-Capped Alpine Mountain Ranges (far icy ridge + mid pine mountain ridge)
    ctx.fillStyle = "#17213e";
    ctx.beginPath();
    ctx.moveTo(0, horizonY + 8);
    ctx.lineTo(W * 0.11, horizonY - H * 0.17);
    ctx.lineTo(W * 0.23, horizonY - H * 0.07);
    ctx.lineTo(W * 0.36, horizonY - H * 0.14);
    ctx.lineTo(W * 0.50, horizonY - H * 0.04);
    ctx.lineTo(W * 0.66, horizonY - H * 0.16);
    ctx.lineTo(W * 0.79, horizonY - H * 0.08);
    ctx.lineTo(W * 0.91, horizonY - H * 0.19);
    ctx.lineTo(W, horizonY - H * 0.06);
    ctx.lineTo(W, horizonY + 14);
    ctx.closePath();
    ctx.fill();

    // Moonlit silver snow-rim highlights along alpine peaks
    ctx.strokeStyle = "rgba(216, 236, 255, 0.26)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, horizonY + 8);
    ctx.lineTo(W * 0.11, horizonY - H * 0.17);
    ctx.lineTo(W * 0.23, horizonY - H * 0.07);
    ctx.lineTo(W * 0.36, horizonY - H * 0.14);
    ctx.lineTo(W * 0.50, horizonY - H * 0.04);
    ctx.lineTo(W * 0.66, horizonY - H * 0.16);
    ctx.lineTo(W * 0.79, horizonY - H * 0.08);
    ctx.lineTo(W * 0.91, horizonY - H * 0.19);
    ctx.lineTo(W, horizonY - H * 0.06);
    ctx.stroke();

    // Closer dark pine-velvet foothills framing left & right shores
    ctx.fillStyle = "#11162b";
    ctx.beginPath();
    ctx.moveTo(0, horizonY + 14);
    ctx.quadraticCurveTo(W * 0.16, horizonY - H * 0.09, W * 0.35, horizonY + 4);
    ctx.quadraticCurveTo(W * 0.50, horizonY + 10, W * 0.66, horizonY + 3);
    ctx.quadraticCurveTo(W * 0.85, horizonY - H * 0.10, W, horizonY + 8);
    ctx.lineTo(W, horizonY + 24);
    ctx.lineTo(0, horizonY + 24);
    ctx.closePath();
    ctx.fill();

    // 7. Calm Frozen Starlight Lake reflecting Aurora & Moonbeams
    const lakeGrad = ctx.createLinearGradient(0, horizonY, 0, H);
    lakeGrad.addColorStop(0.0, "#192544");
    lakeGrad.addColorStop(0.35, "#111933");
    lakeGrad.addColorStop(0.75, "#0b1024");
    lakeGrad.addColorStop(1.0, "#060814");
    ctx.fillStyle = lakeGrad;
    ctx.fillRect(0, horizonY, W, H - horizonY);

    // Shimmering aurora & moonbeam horizontal ripples across the frozen lake
    const reflGrad = ctx.createRadialGradient(moonX, horizonY + H * 0.06, 8, moonX, horizonY + H * 0.14, W * 0.32);
    reflGrad.addColorStop(0.0, "rgba(255, 236, 186, 0.22)");
    reflGrad.addColorStop(0.45, "rgba(96, 224, 215, 0.12)");
    reflGrad.addColorStop(1.0, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = reflGrad;
    ctx.fillRect(0, horizonY, W, H - horizonY);

    for (let i = 0; i < 16; i++) {
      const f = i / 15;
      const ry = horizonY + 8 + Math.pow(f, 1.35) * (H - horizonY - 22);
      const rw = (22 + f * 120) * (0.75 + 0.25 * Math.sin(t * 1.4 + i * 1.1));
      const rx = moonX + Math.sin(t * 0.9 + i * 1.7) * (8 + f * 24);
      const alpha = (0.28 - f * 0.20) * (0.6 + 0.4 * Math.sin(t * 2.1 + i));
      ctx.strokeStyle = i % 3 === 0
        ? `rgba(110, 245, 205, ${Math.max(0.02, alpha).toFixed(3)})`
        : `rgba(255, 238, 192, ${Math.max(0.02, alpha).toFixed(3)})`;
      ctx.lineWidth = 1.2 + f * 1.4;
      ctx.beginPath();
      ctx.moveTo(rx - rw * 0.5, ry);
      ctx.lineTo(rx + rw * 0.5, ry);
      ctx.stroke();
    }

    // 8. Snowy Forebanks & Framing Pine Forest (strictly along left & right edges, leaving center wide open!)
    ctx.fillStyle = "#182038";
    ctx.beginPath();
    ctx.moveTo(0, horizonY + H * 0.10);
    ctx.quadraticCurveTo(W * 0.18, horizonY + H * 0.06, W * 0.30, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(W, horizonY + H * 0.09);
    ctx.quadraticCurveTo(W * 0.82, horizonY + H * 0.05, W * 0.70, H);
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fill();

    // Soft snow highlights on left & right shoreline edges
    ctx.strokeStyle = "rgba(218, 236, 255, 0.18)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, horizonY + H * 0.10);
    ctx.quadraticCurveTo(W * 0.18, horizonY + H * 0.06, W * 0.30, H);
    ctx.moveTo(W, horizonY + H * 0.09);
    ctx.quadraticCurveTo(W * 0.82, horizonY + H * 0.05, W * 0.70, H);
    ctx.stroke();

    // Framing winter pine forest on left & right banks
    const leftBase = horizonY + H * 0.12;
    const rightBase = horizonY + H * 0.11;
    drawPineSilhouette(W * 0.04, leftBase + 26, isNarrow ? 112 : 178, "#0a0f1f", true, t, 0.3);
    drawPineSilhouette(W * 0.11, leftBase + 10, isNarrow ? 88 : 138,  "#0f162b", false, t, 1.4);
    drawPineSilhouette(W * 0.18, leftBase - 4,  isNarrow ? 62 : 98,   "#141c33", true, t, 2.5);

    drawPineSilhouette(W * 0.96, rightBase + 28, isNarrow ? 116 : 184, "#0a0f1f", true, t, 3.2);
    drawPineSilhouette(W * 0.89, rightBase + 10, isNarrow ? 86 : 136,  "#0f162b", false, t, 4.1);
    drawPineSilhouette(W * 0.82, rightBase - 4,  isNarrow ? 64 : 102,  "#141c33", true, t, 5.0);

    // One tiny distant cozy glowing winter chalet tucked along the far right pine shore
    if (!isNarrow) {
      drawCozyCottage(W * 0.855, horizonY + 8, Math.min(72, W * 0.06), Math.min(44, W * 0.036), t, 0.35);
    }

    // 9. Warm Golden Floating Bokeh Orbs & Gentle Snowfall
    for (let i = 0; i < warmBokeh.length; i++) {
      const b = warmBokeh[i];
      const tw = 0.4 + 0.6 * Math.sin(t * b.speed + b.phase);
      const sz = b.size * (0.85 + tw * 0.22);
      ctx.globalAlpha = b.alpha * 0.75 * tw;
      ctx.drawImage(warmBokehSprite, b.nx * W - sz * 0.5, b.ny * H - sz * 0.5, sz, sz);
    }
    ctx.globalAlpha = 1;

    if (snowEnabled) {
      for (let i = 0; i < snowflakes.length; i++) {
        const f = snowflakes[i];
        f.y += f.vy * 0.82;
        f.x += f.vx + Math.sin(t * 0.9 + f.drift) * 0.36;
        if (f.y > H + 6) {
          f.y = -6;
          f.x = Math.random() * W;
        }
        if (f.x < -6) f.x = W + 6;
        if (f.x > W + 6) f.x = -6;

        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(236, 245, 255, ${(f.alpha * 0.82).toFixed(2)})`;
        ctx.fill();
      }
    }
  }

  function drawCozyBackdrop(t, cx, cy, scale, theme) {
    const horizonY = cy + scale * 0.62;
    const floorY = cy + scale * 0.88;
    const isNarrow = W < 640;

    // 1. Velvet twilight sky blending into warm amber-rose horizon glow
    const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY + scale * 0.1);
    skyGrad.addColorStop(0.0, "#121024");
    skyGrad.addColorStop(0.42, "#241936");
    skyGrad.addColorStop(0.76, "#4d2838");
    skyGrad.addColorStop(1.0, "#7c4230");
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, W, horizonY + scale * 0.12);

    // Warm horizon sunset-afterglow behind the crystal tree
    const glowR = Math.max(W, H) * 0.62;
    const hGlow = ctx.createRadialGradient(cx, horizonY - scale * 0.05, scale * 0.08, cx, horizonY - scale * 0.05, glowR);
    hGlow.addColorStop(0.0, "rgba(255, 178, 96, 0.34)");
    hGlow.addColorStop(0.42, "rgba(186, 86, 62, 0.16)");
    hGlow.addColorStop(1.0, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = hGlow;
    ctx.fillRect(0, 0, W, horizonY + scale * 0.25);

    // Soft twinkling stars in upper night sky
    for (let i = 0; i < windowSnow.length; i++) {
      const st = windowSnow[i];
      const sx = st.x * W;
      const sy = st.y * (horizonY * 0.78);
      const tw = 0.35 + 0.65 * Math.sin(t * (1.2 + st.vy * 4) + st.drift);
      ctx.fillStyle = `rgba(255, 244, 218, ${(tw * 0.62).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, st.r * 0.78, 0, Math.PI * 2);
      ctx.fill();
    }

    // 1b. Gentle Shimmering Aurora & Shooting Stars in Upper Sky
    drawAurora(t, horizonY);
    drawShootingStars(t, horizonY);

    // 2. Warm Golden Moon on the upper left
    const moonX = isNarrow ? W * 0.18 : W * 0.2;
    const moonY = isNarrow ? H * 0.17 : H * 0.19;
    const moonR = isNarrow ? 18 : 26;
    const moonHalo = ctx.createRadialGradient(moonX, moonY, moonR * 0.4, moonX, moonY, moonR * 4.8);
    moonHalo.addColorStop(0.0, "rgba(255, 232, 172, 0.38)");
    moonHalo.addColorStop(0.4, "rgba(255, 192, 118, 0.14)");
    moonHalo.addColorStop(1.0, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = moonHalo;
    ctx.beginPath();
    ctx.arc(moonX, moonY, moonR * 4.8, 0, Math.PI * 2);
    ctx.fill();

    const moonDisc = ctx.createRadialGradient(moonX - 3, moonY - 3, 2, moonX, moonY, moonR);
    moonDisc.addColorStop(0.0, "#fff8e2");
    moonDisc.addColorStop(0.85, "#ffe0a2");
    moonDisc.addColorStop(1.0, "#f2b86c");
    ctx.fillStyle = moonDisc;
    ctx.beginPath();
    ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
    ctx.fill();

    // 3. Soft rolling snow hills (warm dusk-violet & rose-slate shadows)
    ctx.fillStyle = "#2d2138";
    ctx.beginPath();
    ctx.moveTo(0, horizonY + 20);
    ctx.quadraticCurveTo(W * 0.22, horizonY - scale * 0.22, W * 0.5, horizonY - scale * 0.04);
    ctx.quadraticCurveTo(W * 0.78, horizonY - scale * 0.28, W, horizonY - scale * 0.05);
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#3f2b38";
    ctx.beginPath();
    ctx.moveTo(0, horizonY + scale * 0.06);
    ctx.quadraticCurveTo(W * 0.28, horizonY - scale * 0.10, W * 0.56, horizonY + scale * 0.05);
    ctx.quadraticCurveTo(W * 0.82, horizonY - scale * 0.12, W, horizonY + scale * 0.04);
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();

    // Subtle golden rim along midground ridge
    ctx.strokeStyle = "rgba(255, 206, 146, 0.22)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, horizonY + scale * 0.06);
    ctx.quadraticCurveTo(W * 0.28, horizonY - scale * 0.10, W * 0.56, horizonY + scale * 0.05);
    ctx.quadraticCurveTo(W * 0.82, horizonY - scale * 0.12, W, horizonY + scale * 0.04);
    ctx.stroke();

    // 4. Distant pine trees framing the cozy outdoor clearing
    const pineBaseY = horizonY + scale * 0.08;
    drawPineSilhouette(W * 0.06, pineBaseY + 6, isNarrow ? 72 : 124, "#1e1a28", true, t, 0.4);
    drawPineSilhouette(W * 0.14, pineBaseY + 2, isNarrow ? 54 : 96,  "#261e2e", false, t, 1.2);
    drawPineSilhouette(W * 0.86, pineBaseY + 2, isNarrow ? 58 : 102, "#261e2e", false, t, 2.1);
    drawPineSilhouette(W * 0.94, pineBaseY + 6, isNarrow ? 76 : 132, "#1e1a28", true, t, 3.0);

    // 5. Two cozy glowing wooden cottages in left & right midground
    const cW = isNarrow ? Math.min(62, W * 0.17) : Math.min(118, W * 0.12);
    const cH = cW * 0.62;
    const cBaseY = horizonY + scale * 0.12;
    drawCozyCottage(isNarrow ? W * 0.19 : W * 0.22, cBaseY, cW, cH, t, 0.1);
    drawCozyCottage(isNarrow ? W * 0.82 : W * 0.78, cBaseY + 2, cW * 0.94, cH * 0.94, t, 0.55);

    // 6. Warm snowy courtyard ground under the crystal tree
    const snowGround = ctx.createLinearGradient(0, horizonY + scale * 0.08, 0, H);
    snowGround.addColorStop(0.0, "#4c353d");
    snowGround.addColorStop(0.32, "#38242e");
    snowGround.addColorStop(1.0, "#1c131d");
    ctx.fillStyle = snowGround;
    ctx.fillRect(0, horizonY + scale * 0.08, W, H - (horizonY + scale * 0.08));

    // Gentle snow bank edge highlighting courtyard clearing
    ctx.fillStyle = "rgba(255, 224, 198, 0.12)";
    ctx.beginPath();
    ctx.ellipse(cx, floorY + scale * 0.02, Math.max(W * 0.44, scale * 1.15), scale * 0.24, 0, 0, Math.PI * 2);
    ctx.fill();

    // 7. Flanking vintage glowing streetlamps casting warm pools onto snow
    const lampFlicker = 0.92 + 0.08 * Math.sin(t * 5.2) + 0.03 * Math.cos(t * 11.4);
    const lampOffsetX = isNarrow ? Math.min(W * 0.41, scale * 0.92) : Math.max(scale * 1.18, W * 0.28);
    const lampBaseY = floorY - scale * 0.04;
    const lampH = isNarrow ? scale * 0.58 : scale * 0.68;
    drawOutdoorLamp(cx - lampOffsetX, lampBaseY, lampH, lampFlicker);
    drawOutdoorLamp(cx + lampOffsetX, lampBaseY, lampH, 0.94 + 0.06 * Math.sin(t * 4.6 + 1.2));

    // 8. Warm golden overhead festoon string lights draped across the outdoor courtyard
    const drapeY = lampBaseY - lampH;
    const spanPts = isNarrow ? 12 : 20;
    ctx.strokeStyle = "rgba(255, 214, 146, 0.24)";
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    for (let i = 0; i <= spanPts; i++) {
      const f = i / spanPts;
      const bx = (cx - lampOffsetX) + (lampOffsetX * 2) * f;
      const by = drapeY - scale * 0.34 + Math.sin(f * Math.PI) * (isNarrow ? 24 : 38);
      if (i === 0) ctx.moveTo(bx, by);
      else ctx.lineTo(bx, by);
    }
    ctx.stroke();

    for (let i = 0; i <= spanPts; i++) {
      const f = i / spanPts;
      const bx = (cx - lampOffsetX) + (lampOffsetX * 2) * f;
      const by = drapeY - scale * 0.34 + Math.sin(f * Math.PI) * (isNarrow ? 24 : 38);
      const tw = 0.65 + 0.35 * Math.sin(t * 2.4 + i * 0.85);
      const sz = (isNarrow ? 15 : 21) * tw;
      ctx.globalAlpha = 0.72 * tw;
      ctx.drawImage(warmBokehSprite, bx - sz * 0.5, by - sz * 0.5, sz, sz);
    }
    ctx.globalAlpha = 1;

    // 9. Soft drifting golden ambient bokeh in the crisp evening air
    for (let i = 0; i < warmBokeh.length; i++) {
      const b = warmBokeh[i];
      const tw = 0.45 + 0.55 * Math.sin(t * b.speed + b.phase);
      const sz = b.size * (0.85 + tw * 0.18);
      ctx.globalAlpha = b.alpha * 0.85 * tw;
      ctx.drawImage(warmBokehSprite, b.nx * W - sz * 0.5, b.ny * H - sz * 0.5, sz, sz);
    }
    ctx.globalAlpha = 1;

    // 10. Warm glowing snow reflection pool directly under the crystal tree & gifts
    const reflOuter = ctx.createRadialGradient(cx, floorY, 6, cx, floorY, scale * 0.92);
    reflOuter.addColorStop(0.0, theme.floorGlowA);
    reflOuter.addColorStop(0.42, theme.floorGlowB);
    reflOuter.addColorStop(0.75, theme.floorGlowC);
    reflOuter.addColorStop(1.0, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = reflOuter;
    ctx.beginPath();
    ctx.ellipse(cx, floorY, scale * 0.94, scale * 0.24, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Camera rotation & touch/mouse drag
  let rotY = 0;
  let rotX = 0.14;
  let velY = 0.0042;
  let isDragging = false;
  let lastX = 0;
  let lastY = 0;
  let dragMoved = false;

  function spawnCrystalBurst(screenX, screenY) {
    for (let i = 0; i < 28; i++) {
      const ang = (Math.PI * 2 * i) / 28 + (rand() - 0.5) * 0.3;
      const spd = 1.4 + Math.random() * 4.5;
      touchBursts.push({
        x: screenX,
        y: screenY,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 0.5,
        size: 10 + Math.random() * 14,
        life: 1,
        decay: 0.018 + Math.random() * 0.018,
        colorIdx: Math.floor(Math.random() * 5),
        rot: Math.random() * Math.PI
      });
    }
  }

  function canInteractWithTree() {
    return isActive && sceneVisualMode === "tree" && !modalLocked && introOverlay.classList.contains("is-hidden");
  }

  function hitTestGiftBox(clientX, clientY) {
    if (!canInteractWithTree() || morphProgress > 0.35) return null;
    let best = null;
    let bestRz = 999;
    for (let i = 0; i < giftBoxes.length; i++) {
      const g = giftBoxes[i];
      if (!g.visible || g.rz > 0.55) continue;
      const distBox = Math.hypot(clientX - g.sx, clientY - g.sy);
      const rBox = Math.max(30, g.hitR * 1.2);
      if (distBox <= rBox && g.rz < bestRz) {
        bestRz = g.rz;
        best = g;
      }
    }
    return best;
  }

  function onPointerDown(clientX, clientY) {
    if (!canInteractWithTree()) return;
    isDragging = true;
    dragMoved = false;
    lastX = clientX;
    lastY = clientY;
  }

  function onPointerMove(clientX, clientY) {
    if (!isDragging) {
      if (canInteractWithTree()) {
        const hit = hitTestGiftBox(clientX, clientY);
        hoveredGiftId = hit ? hit.giftId : null;
        canvas.style.cursor = hit ? "pointer" : "grab";
      } else {
        hoveredGiftId = null;
      }
      return;
    }
    const dx = clientX - lastX;
    const dy = clientY - lastY;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) dragMoved = true;
    rotY += dx * 0.007;
    velY = dx * 0.007;
    rotX = Math.max(-0.22, Math.min(0.42, rotX + dy * 0.004));
    lastX = clientX;
    lastY = clientY;
  }

  function onPointerUp(clientX, clientY) {
    if (!isDragging) return;
    isDragging = false;
    if (!dragMoved) {
      const hit = hitTestGiftBox(clientX, clientY);
      if (hit) {
        spawnCrystalBurst(hit.sx, hit.sy);
        if (audioCtx && audioCtx.state === "running") {
          playCrystalChime(523.25, 280);
          setTimeout(() => playCrystalChime(783.99, 320), 70);
          setTimeout(() => playCrystalChime(1046.5, 420), 140);
        }
        if (hooks.onOpenGiftBox) {
          hooks.onOpenGiftBox(hit.giftId, hangingLetter, hit.sx, hit.sy);
        }
        return;
      }
      spawnCrystalBurst(clientX, clientY);
    }
  }

  canvas.addEventListener("mousedown", (e) => onPointerDown(e.clientX, e.clientY));
  window.addEventListener("mousemove", (e) => onPointerMove(e.clientX, e.clientY));
  window.addEventListener("mouseup", (e) => onPointerUp(e.clientX, e.clientY));

  canvas.addEventListener("touchstart", (e) => {
    if (e.touches.length === 1) onPointerDown(e.touches[0].clientX, e.touches[0].clientY);
  }, { passive: true });

  canvas.addEventListener("touchmove", (e) => {
    if (e.touches.length === 1) onPointerMove(e.touches[0].clientX, e.touches[0].clientY);
  }, { passive: true });

  canvas.addEventListener("touchend", (e) => {
    const t = e.changedTouches[0];
    onPointerUp(t.clientX, t.clientY);
  }, { passive: true });

  if (btnFestive) {
    btnFestive.addEventListener("click", () => {
      currentTheme = "festive";
      btnFestive.classList.add("active");
      if (btnCrystal) btnCrystal.classList.remove("ice-active");
    });
  }

  if (btnCrystal) {
    btnCrystal.addEventListener("click", () => {
      currentTheme = "crystal";
      btnCrystal.classList.add("ice-active");
      if (btnFestive) btnFestive.classList.remove("active");
    });
  }

  if (btnSnow) {
    btnSnow.addEventListener("click", () => {
      snowEnabled = !snowEnabled;
      btnSnow.classList.toggle("active", snowEnabled);
    });
  }

  function updateMorphButton() {
    if (!btnMorph) return;
    btnMorph.classList.toggle("active", isDispersed);
    btnMorph.textContent = isDispersed ? "✦ Hội tụ" : "✦ Tan rã";
  }

  if (btnMorph) {
    btnMorph.addEventListener("click", () => {
      isDispersed = !isDispersed;
      updateMorphButton();
      velY = isDispersed ? 0.016 : -0.012;
      if (audioCtx && audioCtx.state === "running") {
        playCrystalChime(isDispersed ? 783.99 : 523.25, 340);
        setTimeout(() => playCrystalChime(isDispersed ? 1046.5 : 659.25, 420), 90);
      }
    });
  }

  let audioCtx = null;
  let musicPlaying = false;
  let musicTimer = null;
  let musicFadeTimer = null;
  let noteIndex = 0;

  const melody = [
    [659.25, 260], [659.25, 260], [659.25, 520],
    [659.25, 260], [659.25, 260], [659.25, 520],
    [659.25, 260], [783.99, 260], [523.25, 360], [587.33, 180], [659.25, 760],
    [698.46, 260], [698.46, 260], [698.46, 360], [698.46, 180],
    [698.46, 260], [659.25, 260], [659.25, 260], [659.25, 260],
    [659.25, 260], [587.33, 260], [587.33, 260], [659.25, 260], [587.33, 520], [783.99, 520]
  ];

  function playCrystalChime(freq, durationMs) {
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const overtone = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(freq * 2, now);
    overtone.type = "triangle";
    overtone.frequency.setValueAtTime(freq * 4, now);

    const overGain = audioCtx.createGain();
    overGain.gain.setValueAtTime(0.16, now);

    gain.gain.setValueAtTime(0.0008, now);
    gain.gain.exponentialRampToValueAtTime(0.048, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + durationMs / 1000 + 0.35);

    osc.connect(gain);
    overtone.connect(overGain);
    overGain.connect(gain);
    gain.connect(audioCtx.destination);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + durationMs / 1000 + 0.38);
    overtone.stop(now + durationMs / 1000 + 0.38);
  }

  function scheduleNote() {
    if (!musicPlaying) return;
    const [freq, dur] = melody[noteIndex];
    playCrystalChime(freq, dur);
    noteIndex = (noteIndex + 1) % melody.length;
    musicTimer = setTimeout(scheduleNote, dur + 35);
  }

  function fadeInBgMusic(targetVol) {
    if (!bgMusic) return;
    if (musicFadeTimer) clearInterval(musicFadeTimer);
    let vol = Math.min(targetVol, 0.06);
    bgMusic.volume = vol;
    musicFadeTimer = setInterval(() => {
      if (!musicPlaying || bgMusic.paused) {
        clearInterval(musicFadeTimer);
        musicFadeTimer = null;
        return;
      }
      vol = Math.min(targetVol, vol + 0.032);
      bgMusic.volume = vol;
      if (vol >= targetVol) {
        clearInterval(musicFadeTimer);
        musicFadeTimer = null;
      }
    }, 55);
  }

  function startMusic() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) {
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === "suspended") audioCtx.resume();
    }
    if (musicPlaying) return;
    musicPlaying = true;
    noteIndex = 0;
    if (btnMusic) {
      btnMusic.classList.add("active");
      btnMusic.textContent = "🔊 Tắt";
    }

    if (bgMusic) {
      bgMusic.loop = true;
      bgMusic.volume = 0.06;
      const playPromise = bgMusic.play();
      fadeInBgMusic(0.85);
      if (playPromise && typeof playPromise.catch === "function") {
        playPromise.catch(() => {
          // Graceful fallback to crystal music box if audio track cannot play
          if (musicFadeTimer) {
            clearInterval(musicFadeTimer);
            musicFadeTimer = null;
          }
          if (musicPlaying && audioCtx) scheduleNote();
        });
      }
    } else if (audioCtx) {
      scheduleNote();
    }
  }

  function stopMusic() {
    musicPlaying = false;
    if (musicTimer) clearTimeout(musicTimer);
    if (musicFadeTimer) {
      clearInterval(musicFadeTimer);
      musicFadeTimer = null;
    }
    if (bgMusic && !bgMusic.paused) {
      bgMusic.pause();
    }
    if (btnMusic) {
      btnMusic.classList.remove("active");
      btnMusic.textContent = "🎵 Nhạc";
    }
  }

  if (btnMusic) {
    btnMusic.addEventListener("click", () => {
      if (hooks.onToggleAudio) {
        hooks.onToggleAudio();
        return;
      }
      if (!musicPlaying) startMusic();
      else stopMusic();
    });
  }

  function buildIntroSparkles() {
    introSparkles.innerHTML = "";
    // Warm rising candlelight bokeh embers
    for (let i = 0; i < 24; i++) {
      const sp = document.createElement("span");
      sp.className = "intro-spark";
      const sz = 3 + rand() * 10;
      sp.style.width = `${sz.toFixed(1)}px`;
      sp.style.height = `${sz.toFixed(1)}px`;
      sp.style.left = `${(rand() * 100).toFixed(1)}%`;
      sp.style.top = `${(8 + rand() * 88).toFixed(1)}%`;
      sp.style.setProperty("--dur", `${(5 + rand() * 6).toFixed(1)}s`);
      sp.style.setProperty("--delay", `${(rand() * 5.5).toFixed(1)}s`);
      introSparkles.appendChild(sp);
    }
    // Delicate drifting crystalline snowflakes
    const glyphs = ["❄", "✦", "✧", "✻"];
    for (let i = 0; i < 18; i++) {
      const fl = document.createElement("span");
      fl.className = "intro-flake";
      fl.textContent = glyphs[i % glyphs.length];
      fl.style.left = `${(3 + rand() * 94).toFixed(1)}%`;
      fl.style.fontSize = `${(10 + rand() * 11).toFixed(1)}px`;
      fl.style.setProperty("--dur", `${(9 + rand() * 8).toFixed(1)}s`);
      fl.style.setProperty("--delay", `${(-rand() * 12).toFixed(1)}s`);
      fl.style.setProperty("--drift", `${((rand() - 0.5) * 90).toFixed(0)}px`);
      fl.style.setProperty("--alpha", `${(0.32 + rand() * 0.45).toFixed(2)}`);
      introSparkles.appendChild(fl);
    }
  }

  let wishTimer = null;
  let hintTimer = null;

  function clearOverlays() {
    if (wishTimer) clearTimeout(wishTimer);
    if (hintTimer) clearTimeout(hintTimer);
    wishToast.classList.remove("visible");
    hintEl.classList.add("hidden");
  }

  function showIntroBackdrop() {
    clearOverlays();
    sceneVisualMode = "intro";
    isDispersed = false;
    morphProgress = 0;
    updateMorphButton();
    introOverlay.classList.remove("is-hidden");
    if (topBar) topBar.classList.add("is-dimmed");
    setActive(true);
  }

  function hideIntroCard() {
    introOverlay.classList.add("is-hidden");
  }

  function hideFinaleChrome() {
    clearOverlays();
    if (topBar) topBar.classList.add("is-dimmed");
  }

  function showFinaleToast() {
    clearOverlays();
    wishToast.classList.add("visible");
    hintTimer = setTimeout(() => {
      if (!modalLocked && sceneVisualMode === "tree") {
        hintEl.classList.remove("hidden");
      }
    }, 1500);
    wishTimer = setTimeout(() => {
      wishToast.classList.remove("visible");
    }, 4800);
  }

  function enterFinaleReveal(options) {
    options = options || {};
    sceneVisualMode = "tree";
    hangingLetter = (options.letter || "T").trim().toUpperCase() || "T";
    introOverlay.classList.add("is-hidden");
    if (topBar) topBar.classList.remove("is-dimmed");
    isDispersed = false;
    morphProgress = 1.0;
    rotY = -0.14; // Align hero front "T" charm cleanly toward front camera as tree finishes assembling
    velY = 0.0095;
    garlandRevealElapsed = options.fromUniverseMorph ? 0 : 99;
    garlandRevealActive = !!options.fromUniverseMorph;
    updateMorphButton();
    setActive(true);
    spawnCrystalBurst(W * 0.5, H * 0.24);

    if (!options.deferToast) {
      showFinaleToast();
    } else {
      clearOverlays();
    }
  }

  btnOpenGift.addEventListener("click", () => {
    if (hooks.onOpenGift) {
      hooks.onOpenGift();
    } else {
      startMusic();
      enterFinaleReveal();
    }
  });

  if (btnReplayIntro) {
    btnReplayIntro.addEventListener("click", () => {
      if (hooks.onReplayIntro) {
        hooks.onReplayIntro();
      } else {
        showIntroBackdrop();
      }
    });
  }

  if (btnGotoStory) {
    btnGotoStory.addEventListener("click", () => {
      if (hooks.onGotoStory) hooks.onGotoStory();
    });
  }

  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    initSnow();
  }

  function project(x, y, z, cosY, sinY, cosX, sinX, cx, cy, scale) {
    const rx = x * cosY - z * sinY;
    const rz1 = x * sinY + z * cosY;
    const ry = y * cosX - rz1 * sinX;
    const rz = y * sinX + rz1 * cosX;
    const fov = 2.65;
    const depth = fov + rz;
    if (depth <= 0.2) return null;
    const pScale = (fov / depth) * scale;
    return {
      sx: cx + rx * pScale,
      sy: cy + ry * pScale,
      pScale,
      rz
    };
  }

  function drawCrystalShard(sx, sy, r, angle, aspect, fill, edge, alpha) {
    const ca = Math.cos(angle);
    const sa = Math.sin(angle);
    const w = r * aspect;
    const h = r;

    const topX = sx + sa * h;
    const topY = sy - ca * h;
    const rightX = sx + ca * w;
    const rightY = sy + sa * w;
    const botX = sx - sa * h;
    const botY = sy + ca * h;
    const leftX = sx - ca * w;
    const leftY = sy - sa * w;

    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.moveTo(topX, topY);
    ctx.lineTo(rightX, rightY);
    ctx.lineTo(botX, botY);
    ctx.lineTo(leftX, leftY);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = edge;
    ctx.lineWidth = 0.85;
    ctx.stroke();

    // Facet highlight
    ctx.beginPath();
    ctx.moveTo(topX, topY);
    ctx.lineTo(sx + ca * (w * 0.25), sy + sa * (w * 0.25));
    ctx.lineTo(leftX, leftY);
    ctx.closePath();
    ctx.fillStyle = "rgba(255, 255, 255, 0.34)";
    ctx.fill();
  }

  function drawCrossFlare(sx, sy, len, alpha, tint) {
    ctx.strokeStyle = `rgba(${tint}, ${alpha.toFixed(2)})`;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(sx - len, sy);
    ctx.lineTo(sx + len, sy);
    ctx.moveTo(sx, sy - len);
    ctx.lineTo(sx, sy + len);
    ctx.stroke();

    const diag = len * 0.55;
    ctx.strokeStyle = `rgba(${tint}, ${(alpha * 0.55).toFixed(2)})`;
    ctx.beginPath();
    ctx.moveTo(sx - diag, sy - diag);
    ctx.lineTo(sx + diag, sy + diag);
    ctx.moveTo(sx - diag, sy + diag);
    ctx.lineTo(sx + diag, sy - diag);
    ctx.stroke();
  }

  // Render a miniature 3D faceted Crystal "T" (or custom letter) ornament hanging from the tree's light garland
  function drawHangingCrystalLetter(attachProj, charmProj, o, t, alpha, popScale) {
    if (alpha <= 0.02 || popScale <= 0.02) return;
    const h = o.size * charmProj.pScale * popScale;
    if (h < 4.5) return;

    const pal = CHARM_PALETTES[o.paletteIdx % CHARM_PALETTES.length];
    const shimmer = 0.5 + 0.5 * Math.sin(t * 2.8 + o.phase);
    const sway = Math.sin(t * o.swaySpeed + o.phase) * 0.12;
    const topAnchorY = charmProj.sy - h * 0.62;

    ctx.save();
    ctx.globalAlpha = alpha;

    // 1. Delicate glowing gold thread clipped directly onto the spiral light garland
    if (attachProj) {
      ctx.strokeStyle = "rgba(255, 232, 168, 0.72)";
      ctx.lineWidth = Math.max(0.8, h * 0.055);
      ctx.beginPath();
      ctx.moveTo(attachProj.sx, attachProj.sy);
      ctx.lineTo(charmProj.sx, topAnchorY);
      ctx.stroke();

      // Tiny bright gold clasp bead directly on the light garland
      ctx.fillStyle = "#fff8dc";
      ctx.beginPath();
      ctx.arc(attachProj.sx, attachProj.sy, Math.max(1.3, h * 0.095), 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Hanging pendulum crystal charm pivot
    ctx.translate(charmProj.sx, topAnchorY);
    ctx.rotate(sway);
    ctx.translate(0, h * 0.62);

    // 3. Soft radial gemstone halo behind the miniature "T"
    const haloR = h * (1.28 + shimmer * 0.28 + (o.isHero ? 0.25 : 0));
    const halo = ctx.createRadialGradient(0, 0, h * 0.08, 0, 0, haloR);
    halo.addColorStop(0.0, pal.glow);
    halo.addColorStop(0.5, pal.glow.replace("0.78", "0.22").replace("0.76", "0.22"));
    halo.addColorStop(1.0, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, haloR, 0, Math.PI * 2);
    ctx.fill();

    // 4. Tiny gold bail ring at top center of the charm
    ctx.strokeStyle = "#fde68a";
    ctx.lineWidth = Math.max(0.9, h * 0.075);
    ctx.beginPath();
    ctx.arc(0, -h * 0.56, Math.max(1.4, h * 0.11), 0, Math.PI * 2);
    ctx.stroke();

    const txt = (hangingLetter || "T").toUpperCase();
    if (txt === "T") {
      // Exact faceted crystal jewel geometry for miniature "T"
      const w = h * 0.84;
      const barH = h * 0.23;
      const stemW = h * 0.26;
      const topY = -h * 0.48;
      const barBotY = topY + barH;
      const botY = h * 0.52;
      const leftX = -w * 0.5;
      const rightX = w * 0.5;
      const stemL = -stemW * 0.5;
      const stemR = stemW * 0.5;

      const traceT = () => {
        ctx.beginPath();
        ctx.moveTo(leftX, topY);
        ctx.lineTo(rightX, topY);
        ctx.lineTo(rightX, barBotY);
        ctx.lineTo(stemR, barBotY);
        ctx.lineTo(stemR, botY);
        ctx.lineTo(stemL, botY);
        ctx.lineTo(stemL, barBotY);
        ctx.lineTo(leftX, barBotY);
        ctx.closePath();
      };

      // Base crystalline jewel gradient fill
      const fillGrad = ctx.createLinearGradient(leftX, topY, rightX, botY);
      fillGrad.addColorStop(0.0, pal.hi);
      fillGrad.addColorStop(0.32, pal.main);
      fillGrad.addColorStop(0.72, pal.mid);
      fillGrad.addColorStop(1.0, pal.dark);
      traceT();
      ctx.fillStyle = fillGrad;
      ctx.fill();

      // Internal diamond crystal facet reflections (glinting as tree rotates!)
      ctx.save();
      traceT();
      ctx.clip();

      // Bright top-left prism facet across crossbar
      ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
      ctx.beginPath();
      ctx.moveTo(leftX, topY);
      ctx.lineTo(rightX * 0.45, topY);
      ctx.lineTo(stemL * 0.2, barBotY);
      ctx.lineTo(leftX, barBotY);
      ctx.closePath();
      ctx.fill();

      // Diagonal gem cut shimmer along the stem
      const cutShift = Math.sin(t * 2.2 + o.phase) * stemW * 0.4;
      ctx.fillStyle = "rgba(255, 255, 255, 0.42)";
      ctx.beginPath();
      ctx.moveTo(stemL, barBotY);
      ctx.lineTo(cutShift, barBotY);
      ctx.lineTo(stemR, botY * 0.42);
      ctx.lineTo(stemL, botY * 0.85);
      ctx.closePath();
      ctx.fill();

      // Subtle rose-cyan iridescent lower facet
      ctx.fillStyle = "rgba(255, 232, 185, 0.26)";
      ctx.beginPath();
      ctx.moveTo(stemR, barBotY);
      ctx.lineTo(stemR, botY);
      ctx.lineTo(0, botY);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Glowing crystal rim + crisp white inner highlight
      traceT();
      ctx.strokeStyle = pal.rim;
      ctx.lineWidth = Math.max(1.0, h * 0.085);
      ctx.stroke();

      traceT();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.92)";
      ctx.lineWidth = Math.max(0.55, h * 0.04);
      ctx.stroke();

      // Sparkling star glint on the top corner of miniature "T"
      if (shimmer > 0.45 || o.isHero) {
        const gLen = h * (0.28 + shimmer * 0.24);
        drawCrossFlare(leftX + w * 0.16, topY + barH * 0.35, gLen, alpha * (0.55 + shimmer * 0.45), "255, 252, 235");
      }
    } else {
      const fSize = Math.max(9, h * (txt.length === 1 ? 1.0 : 0.72));
      ctx.font = `900 ${fSize.toFixed(1)}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = pal.main;
      ctx.fillText(txt, 0, 0);
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = Math.max(0.8, h * 0.07);
      ctx.strokeText(txt, 0, 0);
    }

    ctx.restore();
  }

  // Render miniature Flower Bouquet + Real Photo + Wax-Sealed Envelope visibly INSIDE each transparent crystal gift box
  function drawMiniatureGiftContents(g, boxProj, t, alpha, isHovered) {
    if (alpha <= 0.03) return;
    const boxW = g.w * boxProj.pScale;
    const boxH = g.h * boxProj.pScale;
    if (boxW < 12) return;

    const lift = isHovered ? 1.16 : 1.0;
    const pulse = 0.94 + 0.06 * Math.sin(t * 2.6 + g.phase);
    const bob = Math.sin(t * 2.1 + g.phase) * Math.max(0.8, boxH * 0.035);
    const cx = boxProj.sx;
    const cy = boxProj.sy + bob;

    ctx.save();
    ctx.globalAlpha = alpha;

    // 1. Soft inner gemstone glow illuminating the inside of the translucent crystal box
    const glowR = boxW * (isHovered ? 0.92 : 0.68) * pulse;
    const innerGlow = ctx.createRadialGradient(cx, cy, boxW * 0.05, cx, cy, glowR);
    innerGlow.addColorStop(0.0, isHovered ? "rgba(255, 224, 152, 0.52)" : "rgba(255, 206, 148, 0.28)");
    innerGlow.addColorStop(0.55, isHovered ? "rgba(255, 148, 210, 0.24)" : "rgba(255, 150, 205, 0.11)");
    innerGlow.addColorStop(1.0, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = innerGlow;
    ctx.beginPath();
    ctx.arc(cx, cy, glowR, 0, Math.PI * 2);
    ctx.fill();

    // 2. Miniature Luminous Flower Bouquet tucked inside back-left of the gift box
    const flImg = miniFlowerImgs[g.flowerIdx % miniFlowerImgs.length];
    if (flImg && flImg.complete && flImg.naturalWidth > 0) {
      const flSize = boxH * 0.84 * lift * pulse;
      ctx.save();
      ctx.translate(cx - boxW * 0.19, cy - boxH * 0.04);
      ctx.rotate(-0.18 * g.tiltSign + Math.sin(t * 1.8 + g.phase) * 0.05);
      ctx.drawImage(flImg, -flSize * 0.5, -flSize * 0.5, flSize, flSize);
      ctx.restore();
    }

    // 3. Miniature Real Framed Photo tucked inside mid-right of the gift box
    const phImg = miniPhotoImgs[g.photoIdx % miniPhotoImgs.length];
    const frameW = boxW * 0.44 * lift;
    const frameH = frameW * 1.14;
    ctx.save();
    ctx.translate(cx + boxW * 0.16, cy - boxH * 0.07);
    ctx.rotate(0.16 * g.tiltSign + Math.cos(t * 1.6 + g.phase) * 0.04);

    // Cream-gold miniature polaroid border
    ctx.fillStyle = "#fff8ec";
    ctx.strokeStyle = isHovered ? "#fef08a" : "rgba(255, 218, 148, 0.9)";
    ctx.lineWidth = Math.max(0.7, boxW * 0.022);
    ctx.beginPath();
    ctx.roundRect(-frameW * 0.5, -frameH * 0.5, frameW, frameH, Math.max(1.5, frameW * 0.1));
    ctx.fill();
    ctx.stroke();

    const pad = Math.max(1.1, frameW * 0.09);
    const imgW = frameW - pad * 2;
    const imgH = imgW;
    if (phImg && phImg.complete && phImg.naturalWidth > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(-imgW * 0.5, -frameH * 0.5 + pad, imgW, imgH, Math.max(1, imgW * 0.08));
      ctx.clip();
      ctx.drawImage(phImg, -imgW * 0.5, -frameH * 0.5 + pad, imgW, imgH);
      ctx.restore();
    } else {
      ctx.fillStyle = "#f472b6";
      ctx.fillRect(-imgW * 0.5, -frameH * 0.5 + pad, imgW, imgH);
    }
    ctx.restore();

    // 4. Miniature Crimson-Gold Wax-Sealed "Lá Thư" tucked neatly at lower-front inside the box
    const envW = boxW * 0.46 * lift;
    const envH = envW * 0.64;
    ctx.save();
    ctx.translate(cx - boxW * 0.03, cy + boxH * 0.18);
    ctx.rotate(-0.09 * g.tiltSign);

    const envGrad = ctx.createLinearGradient(-envW * 0.5, -envH * 0.5, envW * 0.5, envH * 0.5);
    envGrad.addColorStop(0, "#7c2332");
    envGrad.addColorStop(1, "#3b0e18");
    ctx.fillStyle = envGrad;
    ctx.strokeStyle = isHovered ? "#fef08a" : "rgba(255, 224, 168, 0.88)";
    ctx.lineWidth = Math.max(0.7, boxW * 0.022);
    ctx.beginPath();
    ctx.roundRect(-envW * 0.5, -envH * 0.5, envW, envH, Math.max(1.4, envW * 0.1));
    ctx.fill();
    ctx.stroke();

    // Triangular envelope flap
    ctx.beginPath();
    ctx.moveTo(-envW * 0.48, -envH * 0.46);
    ctx.lineTo(0, envH * 0.10);
    ctx.lineTo(envW * 0.48, -envH * 0.46);
    ctx.strokeStyle = "rgba(255, 224, 168, 0.72)";
    ctx.lineWidth = Math.max(0.6, boxW * 0.018);
    ctx.stroke();

    // Tiny glowing wax seal bead
    const sealR = Math.max(1.5, envH * 0.2);
    ctx.fillStyle = "#fb7185";
    ctx.beginPath();
    ctx.arc(0, envH * 0.06, sealR, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#fef3c7";
    ctx.lineWidth = Math.max(0.45, sealR * 0.25);
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  }

  initBackdrop();
  buildIntroSparkles();
  buildScene();
  resize();
  window.addEventListener("resize", resize);

  const startTime = performance.now();
  function animate(now) {
    if (!isActive) {
      rafId = null;
      return;
    }
    const t = (now - startTime) / 1000;
    const frameDt = Math.min(0.05, Math.max(0.001, t - lastTreeFrameT));
    lastTreeFrameT = t;

    // Dedicated Winter Aurora Lake Scenery during Opening Intro (no Christmas Tree behind card!)
    if (sceneVisualMode === "intro") {
      drawIntroWinterBackdrop(t);
      ctx.globalAlpha = 1;
      rafId = requestAnimationFrame(animate);
      return;
    }

    if (garlandRevealActive) {
      garlandRevealElapsed += frameDt;
    }

    const targetMorph = isDispersed ? 1 : 0;
    morphProgress += (targetMorph - morphProgress) * (isDispersed ? 0.032 : 0.034);
    if (Math.abs(targetMorph - morphProgress) < 0.0008) morphProgress = targetMorph;

    if (!isDragging) {
      const baseSpin = isDispersed ? 0.0018 : 0.0042;
      velY = velY * 0.94 + baseSpin * 0.06;
      rotY += velY;
    }

    const isMobile = W <= 640;
    const cx = W * 0.5;
    const cy = H * (isMobile ? 0.52 : 0.53);
    const scale = Math.min(W * 0.58, H * (isMobile ? 0.35 : 0.39));

    const cosY = Math.cos(rotY);
    const sinY = Math.sin(rotY);
    const cosX = Math.cos(rotX);
    const sinX = Math.sin(rotX);

    const theme = themes[currentTheme];
    const activeSprites = theme.sprites;

    drawCozyBackdrop(t, cx, cy, scale, theme);

    const auraR = scale * 1.15;
    const aura = ctx.createRadialGradient(cx, cy - scale * 0.05, 0, cx, cy - scale * 0.05, auraR);
    aura.addColorStop(0.0, theme.auraInner);
    aura.addColorStop(0.45, theme.auraMid);
    aura.addColorStop(1.0, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(cx, cy - scale * 0.05, auraR, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < dustMotes.length; i++) {
      const m = dustMotes[i];
      m.y += m.vy;
      m.ang += m.vAng;
      if (m.y < -1.15) m.y = 1.05;
      const mx = Math.cos(m.ang) * m.r;
      const mz = Math.sin(m.ang) * m.r;
      const pr = project(mx, m.y, mz, cosY, sinY, cosX, sinX, cx, cy, scale);
      if (!pr) continue;
      const tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 2.2 + m.phase));
      const sz = m.size * pr.pScale * 2.3;
      ctx.globalAlpha = tw * 0.52;
      ctx.drawImage(activeSprites[m.colorIdx], pr.sx - sz * 0.5, pr.sy - sz * 0.5, sz, sz);
    }

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const mp = morphProgress > 0.001 ? getMorphedPos(p, morphProgress, t) : { x: p.x, y: p.y, z: p.z, e: 0 };
      const pr = project(mp.x, mp.y, mp.z, cosY, sinY, cosX, sinX, cx, cy, scale);
      if (!pr) continue;

      const depthFactor = Math.max(0.32, Math.min(1.15, (1.4 - pr.rz) * 0.65));
      const tw = 0.55 + 0.45 * Math.sin(t * p.speed + p.phase);
      const alpha = Math.min(1, p.baseAlpha * depthFactor * tw * (1 - mp.e * 0.18));
      const sz = p.size * pr.pScale * (p.isCore ? 3.1 : 2.3) * (0.85 + tw * 0.26) * (1 + mp.e * 0.22);

      ctx.globalAlpha = alpha;
      ctx.drawImage(activeSprites[p.colorIdx], pr.sx - sz * 0.5, pr.sy - sz * 0.5, sz, sz);
    }

    // Smoothly fade miniature treasures out of the crystal boxes as they fly out into the sky parade
    const targetMiniAlpha = modalLocked ? 0 : 1;
    miniInsideAlpha += (targetMiniAlpha - miniInsideAlpha) * (modalLocked ? 0.16 : 0.08);
    if (Math.abs(targetMiniAlpha - miniInsideAlpha) < 0.005) miniInsideAlpha = targetMiniAlpha;

    // Project all 8 crystal gift boxes & draw REAL miniature flowers, photos & sealed letter INSIDE every box!
    const showGiftContents = !isDispersed && morphProgress < 0.25;
    const projectedGifts = [];
    for (let i = 0; i < giftBoxes.length; i++) {
      const g = giftBoxes[i];
      if (!showGiftContents) {
        g.visible = false;
        continue;
      }
      const boxProj = project(g.x, g.y, g.z, cosY, sinY, cosX, sinX, cx, cy, scale);
      const topProj = project(g.x, g.topY, g.z, cosY, sinY, cosX, sinX, cx, cy, scale);
      if (!boxProj || !topProj) {
        g.visible = false;
        continue;
      }
      g.sx = boxProj.sx;
      g.sy = boxProj.sy;
      g.topSx = topProj.sx;
      g.topSy = topProj.sy;
      g.hitR = Math.max(24, g.w * boxProj.pScale * 0.78);
      g.rz = boxProj.rz;
      g.visible = !modalLocked;
      projectedGifts.push({ g, boxProj, topProj, rz: boxProj.rz });
    }
    projectedGifts.sort((a, b) => b.rz - a.rz);

    if (miniInsideAlpha > 0.02) {
      const baseFade = (1 - morphProgress * 4) * miniInsideAlpha;
      for (let i = 0; i < projectedGifts.length; i++) {
        const { g, boxProj } = projectedGifts[i];
        const isHovered = !modalLocked && hoveredGiftId === g.giftId;
        const depthAlpha = Math.max(0.32, Math.min(1.0, (0.95 - boxProj.rz) * 0.92));
        drawMiniatureGiftContents(g, boxProj, t, depthAlpha * baseFade, isHovered);
      }
    }

    for (let i = 0; i < shards.length; i++) {
      const s = shards[i];
      const ms = morphProgress > 0.001 ? getMorphedPos(s, morphProgress, t) : { x: s.x, y: s.y, z: s.z, e: 0 };
      const pr = project(ms.x, ms.y, ms.z, cosY, sinY, cosX, sinX, cx, cy, scale);
      if (!pr) continue;

      const depthFactor = Math.max(0.28, Math.min(1.05, (1.35 - pr.rz) * 0.65));
      const shimmer = 0.55 + 0.45 * Math.sin(t * s.speed + s.phase);
      const r = s.size * pr.pScale * 0.52 * (1 + ms.e * 0.26);
      if (r < 1.2) continue;

      drawCrystalShard(
        pr.sx,
        pr.sy,
        r,
        s.angle + rotY * (s.colorIdx === 5 ? 0.1 : 0.6) + ms.e * 2.2,
        s.aspect,
        theme.shardFills[s.colorIdx],
        theme.shardEdges[s.colorIdx],
        depthFactor * shimmer * 0.88
      );
    }

    for (let i = 0; i < flareNodes.length; i++) {
      const f = flareNodes[i];
      const mf = morphProgress > 0.001 ? getMorphedPos(f, morphProgress, t) : { x: f.x, y: f.y, z: f.z, e: 0 };
      const pr = project(mf.x, mf.y, mf.z, cosY, sinY, cosX, sinX, cx, cy, scale);
      if (!pr || pr.rz > 0.45) continue;
      const tw = Math.pow(0.5 + 0.5 * Math.sin(t * f.speed + f.phase), 2);
      if (tw < 0.25) continue;
      const sz = f.size * pr.pScale * 2.1 * tw;
      ctx.globalAlpha = tw * 0.9 * (1 - mf.e * 0.25);
      ctx.drawImage(activeSprites[f.colorIdx], pr.sx - sz * 0.5, pr.sy - sz * 0.5, sz, sz);
      ctx.globalAlpha = 1;
      drawCrossFlare(pr.sx, pr.sy, sz * 0.46, tw * 0.78 * (1 - mf.e * 0.3), theme.flareTint);
    }

    const starEase = easeInOutCubic(morphProgress);
    const starProj = project(0, -0.94 - starEase * 0.35, 0, cosY, sinY, cosX, sinX, cx, cy, scale);
    if (starProj) {
      const sp = 0.88 + 0.12 * Math.sin(t * 3.0);
      const starFade = Math.max(0.18, 1 - starEase * 0.65);
      const haloSz = scale * 0.62 * sp * (1 - starEase * 0.3);
      ctx.globalAlpha = 0.8 * starFade;
      ctx.drawImage(activeSprites[2], starProj.sx - haloSz * 0.5, starProj.sy - haloSz * 0.5, haloSz, haloSz);
      ctx.globalAlpha = 1;
      drawCrossFlare(starProj.sx, starProj.sy, scale * 0.24 * sp * (1 - starEase * 0.28), 0.88 * starFade, theme.flareTint);
    }

    // Miniature 3D Crystal "T" charms hanging & sparkling all around the 4 spiral light garlands
    const projectedCharms = [];
    for (let i = 0; i < garlandOrnaments.length; i++) {
      const o = garlandOrnaments[i];
      const revealRaw = garlandRevealActive
        ? Math.max(0, Math.min(1, (garlandRevealElapsed - o.revealDelay) / 0.58))
        : 1.0;
      if (revealRaw <= 0.01) continue;

      const mo = morphProgress > 0.001 ? getMorphedPos(o, morphProgress, t) : { x: o.x, y: o.y, z: o.z, e: 0 };
      const charmProj = project(mo.x, mo.y, mo.z, cosY, sinY, cosX, sinX, cx, cy, scale);
      if (!charmProj) continue;

      let attachProj = null;
      if (mo.e < 0.12) {
        attachProj = project(o.ax, o.ay, o.az, cosY, sinY, cosX, sinX, cx, cy, scale);
      }
      // Elastic settle pop when charm attaches onto the spiral light garland
      const popScale = revealRaw < 1
        ? (1 - Math.pow(1 - revealRaw, 3)) * (1 + Math.sin(revealRaw * Math.PI) * 0.28)
        : 1.0;
      const depthAlpha = Math.max(0.32, Math.min(1.0, (1.35 - charmProj.rz) * 0.68));
      projectedCharms.push({
        o,
        charmProj,
        attachProj,
        rz: charmProj.rz,
        alpha: depthAlpha * revealRaw * (1 - mo.e * 0.35),
        popScale
      });
    }
    projectedCharms.sort((a, b) => b.rz - a.rz);
    for (let i = 0; i < projectedCharms.length; i++) {
      const item = projectedCharms[i];
      drawHangingCrystalLetter(item.attachProj, item.charmProj, item.o, t, item.alpha, item.popScale);
    }

    // Subtle hover prompt ONLY when pointing directly at a crystal gift box (no permanent floating emoji stickers!)
    if (!modalLocked && showGiftContents && hoveredGiftId) {
      for (let i = 0; i < projectedGifts.length; i++) {
        const { g, topProj } = projectedGifts[i];
        if (g.giftId !== hoveredGiftId) continue;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - morphProgress * 4);
        const lbl = "✨ Nhấn mở hộp quà";
        ctx.font = `600 11.5px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const tw = ctx.measureText(lbl).width;
        const px = topProj.sx;
        const py = topProj.sy - 14;
        const pillW = tw + 18;
        const pillH = 22;
        ctx.fillStyle = "rgba(32, 13, 18, 0.86)";
        ctx.strokeStyle = "rgba(255, 226, 162, 0.82)";
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.roundRect(px - pillW * 0.5, py - pillH * 0.5, pillW, pillH, 999);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#fff8e6";
        ctx.fillText(lbl, px, py + 0.5);
        ctx.restore();
        break;
      }
    }

    if (snowEnabled) {
      ctx.globalAlpha = 1;
      for (let i = 0; i < snowflakes.length; i++) {
        const f = snowflakes[i];
        f.y += f.vy;
        f.x += f.vx + Math.sin(t + f.drift) * 0.3;
        if (f.y > H + 6) {
          f.y = -6;
          f.x = Math.random() * W;
        }
        if (f.x < -6) f.x = W + 6;
        if (f.x > W + 6) f.x = -6;

        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 245, 224, ${f.alpha})`;
        ctx.fill();
      }
    }

    for (let i = touchBursts.length - 1; i >= 0; i--) {
      const b = touchBursts[i];
      b.x += b.vx;
      b.y += b.vy;
      b.vy += 0.04;
      b.rot += 0.08;
      b.life -= b.decay;
      if (b.life <= 0) {
        touchBursts.splice(i, 1);
        continue;
      }
      const sz = b.size * b.life;
      ctx.globalAlpha = Math.max(0, b.life);
      ctx.drawImage(activeSprites[b.colorIdx], b.x - sz * 0.5, b.y - sz * 0.5, sz, sz);
      drawCrystalShard(b.x, b.y, sz * 0.35, b.rot, 0.5, theme.shardFills[b.colorIdx], theme.shardEdges[b.colorIdx], b.life * 0.85);
    }

    ctx.globalAlpha = 1;
    rafId = requestAnimationFrame(animate);
  }

  function setActive(flag) {
    if (flag) {
      if (!isActive) {
        isActive = true;
        lastMeteorT = (performance.now() - startTime) / 1000;
        if (!rafId) rafId = requestAnimationFrame(animate);
      } else if (!rafId) {
        rafId = requestAnimationFrame(animate);
      }
    } else {
      isActive = false;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    }
  }

  rafId = requestAnimationFrame(animate);

  function setModalOpen(open, openedSet) {
    modalLocked = !!open;
    if (openedSet) {
      openedSet.forEach((id) => openedGiftIds.add(id));
    }
    if (modalLocked) {
      isDragging = false;
      hoveredGiftId = null;
      canvas.style.cursor = "default";
      if (hintEl) hintEl.classList.add("hidden");
    }
  }

  function playGiftChime(mult) {
    if (audioCtx && audioCtx.state === "running") {
      playCrystalChime(587.33 * (mult || 1), 300);
      setTimeout(() => playCrystalChime(880.0 * (mult || 1), 380), 85);
    }
  }

  return {
    setActive,
    showIntroBackdrop,
    hideIntroCard,
    hideFinaleChrome,
    enterFinaleReveal,
    showFinaleToast,
    setModalOpen,
    playGiftChime,
    startMusic,
    stopMusic,
    isMusicPlaying: () => musicPlaying,
    resize
  };
};
})(window);
