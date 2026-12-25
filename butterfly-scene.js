(function (global) {
  'use strict';

  global.createButterflyScene = function createButterflyScene(hooks) {
    hooks = hooks || {};
    let isActive = false;
    let rafId = null;
    let storyAutoAdvance = true;
    let treeConvergeStarted = false;
    let storyCompleteFired = false;

  // =========================================================================
  // 1. ASSETS & CONSTANTS (Uses exact original WebP assets from assets.js)
  // =========================================================================
  const ASSETS = window.BUTTERFLY_ASSETS || {};
  const BASE_SRC = ASSETS.base || '';
  const DIFF0_SRC = ASSETS.diff0 || '';
  const DIFF1_SRC = ASSETS.diff1 || '';
  const CRYSTAL_SRC = ASSETS.crystal || '';

  const REF_W = 1024;
  const REF_H = 576;
  const STAGE_PAD = 240;
  const THORAX_X = 338;
  const THORAX_Y = 359;

  // Video Light Butterfly spine geometry
  const LIGHT_REF_CX = 368;
  const LIGHT_REF_CY = 298;
  const SPINE_ANGLE = 24.0 * Math.PI / 180;
  const SPINE_W = 860;
  const SPINE_H = 680;
  const SPINE_CX = 430;
  const SPINE_CY = 320;
  const MAX_WING_SPAN = 400;

  // 7-color Crystal Aurora Palette
  const CRYSTAL_PALETTE = [
    { name: 'Băng Lam',     hue: 0,   sat: 112, primary: '#93c5fd', secondary: '#e0f2fe', accent: '#38bdf8', rgb: [130, 198, 255], auraRgb: [56, 145, 255] },
    { name: 'Tinh Vân Tím', hue: 54,  sat: 145, primary: '#d8b4fe', secondary: '#f3e8ff', accent: '#c084fc', rgb: [216, 156, 255], auraRgb: [147, 51, 234] },
    { name: 'Hồng Anh Đào', hue: 112, sat: 145, primary: '#f9a8d4', secondary: '#fce7f3', accent: '#f472b6', rgb: [250, 148, 205], auraRgb: [219, 39, 119] },
    { name: 'Cực Quang',    hue: -32, sat: 150, primary: '#67e8f9', secondary: '#cffafe', accent: '#22d3ee', rgb: [96, 236, 250],  auraRgb: [6, 182, 212] },
    { name: 'Sao Vàng',     hue: 175, sat: 155, primary: '#fde68a', secondary: '#fef3c7', accent: '#fbbf24', rgb: [253, 214, 110], auraRgb: [217, 119, 6] },
    { name: 'Ngọc Lục Bảo', hue: -82, sat: 145, primary: '#6ee7b7', secondary: '#d1fae5', accent: '#34d399', rgb: [92, 238, 178],  auraRgb: [16, 185, 129] },
    { name: 'San Hô',       hue: 145, sat: 160, primary: '#fda4af', secondary: '#ffe4e6', accent: '#fb7185', rgb: [255, 146, 130], auraRgb: [239, 68, 68] }
  ];
  const PAL_COUNT = CRYSTAL_PALETTE.length;

  // 11 Global Color Themes
  const THEMES = {
    rainbow: {
      label: 'Đa sắc cầu vồng',
      r: 255, g: 255, b: 255,
      crystalHueShift: null,
      colors: [
        { r: 56,  g: 229, b: 255, c2: [168, 85,  247] },
        { r: 255, g: 92,  b: 168, c2: [255, 200, 87]  },
        { r: 168, g: 85,  b: 247, c2: [56,  189, 248] },
        { r: 52,  g: 211, b: 153, c2: [34,  211, 238] },
        { r: 255, g: 196, b: 61,  c2: [255, 107, 107] },
        { r: 244, g: 114, b: 182, c2: [129, 140, 248] },
        { r: 96,  g: 165, b: 250, c2: [45,  212, 191] },
        { r: 163, g: 230, b: 53,  c2: [34,  211, 238] }
      ]
    },
    aurora: {
      label: 'Cực quang phương Bắc',
      r: 120, g: 245, b: 215,
      crystalHueShift: -26,
      crystalSat: 145,
      colors: [
        { r: 52,  g: 211, b: 153, c2: [34,  211, 238] },
        { r: 34,  g: 211, b: 238, c2: [129, 140, 248] },
        { r: 45,  g: 212, b: 191, c2: [16,  185, 129] },
        { r: 129, g: 140, b: 248, c2: [192, 132, 252] },
        { r: 167, g: 139, b: 250, c2: [56,  189, 248] },
        { r: 110, g: 231, b: 183, c2: [167, 243, 208] }
      ]
    },
    sunset: {
      label: 'Hoàng hôn rực rỡ',
      r: 255, g: 180, b: 120,
      crystalHueShift: 140,
      crystalSat: 155,
      colors: [
        { r: 253, g: 224, b: 71,  c2: [249, 115, 22]  },
        { r: 251, g: 113, b: 133, c2: [251, 146, 60]  },
        { r: 244, g: 63,  b: 94,  c2: [168, 85,  247] },
        { r: 251, g: 191, b: 36,  c2: [244, 114, 182] },
        { r: 232, g: 121, b: 249, c2: [251, 113, 133] },
        { r: 255, g: 154, b: 139, c2: [255, 106, 136] }
      ]
    },
    neon: {
      label: 'Neon Cyberpunk',
      r: 0, g: 245, b: 212,
      crystalHueShift: null,
      crystalSat: 170,
      colors: [
        { r: 0,   g: 245, b: 212, c2: [0,   187, 249] },
        { r: 241, g: 91,  b: 181, c2: [155, 93,  229] },
        { r: 254, g: 228, b: 64,  c2: [241, 91,  181] },
        { r: 0,   g: 187, b: 249, c2: [155, 93,  229] },
        { r: 155, g: 93,  b: 229, c2: [0,   245, 212] },
        { r: 255, g: 77,  b: 141, c2: [254, 228, 64]  }
      ]
    },
    prism: {
      label: 'Lăng kính pha lê',
      r: 245, g: 250, b: 255,
      prism: true,
      crystalHueShift: null,
      crystalSat: 145,
      colors: [
        { r: 255, g: 165, b: 215, c2: [125, 211, 252] },
        { r: 125, g: 211, b: 252, c2: [192, 132, 252] },
        { r: 253, g: 224, b: 71,  c2: [244, 114, 182] }
      ]
    },
    ocean: {
      label: 'Đại dương xanh',
      r: 125, g: 211, b: 252,
      crystalHueShift: -10,
      crystalSat: 135,
      colors: [
        { r: 56,  g: 189, b: 248, c2: [37,  99,  235] },
        { r: 45,  g: 212, b: 191, c2: [56,  189, 248] },
        { r: 165, g: 243, b: 252, c2: [14,  165, 233] },
        { r: 96,  g: 165, b: 250, c2: [34,  211, 238] }
      ]
    },
    cyan:   { label: 'Băng giá',         r: 165, g: 243, b: 252, crystalHueShift: -18, crystalSat: 125, colors: [{ r: 165, g: 243, b: 252, c2: [56, 189, 248] }] },
    violet: { label: 'Tím tinh vân',     r: 233, g: 213, b: 255, crystalHueShift: 54,  crystalSat: 150, colors: [{ r: 233, g: 213, b: 255, c2: [168, 85, 247] }] },
    gold:   { label: 'Vàng ánh kim',     r: 254, g: 240, b: 138, crystalHueShift: 175, crystalSat: 155, colors: [{ r: 254, g: 240, b: 138, c2: [245, 158, 11] }] },
    rose:   { label: 'Hồng pha lê',      r: 254, g: 205, b: 211, crystalHueShift: 112, crystalSat: 150, colors: [{ r: 254, g: 205, b: 211, c2: [244, 63, 94] }] },
    white:  { label: 'Trắng nguyên bản', r: 255, g: 255, b: 255, crystalHueShift: 0,   crystalSat: 18,  colors: [{ r: 255, g: 255, b: 255, c2: [230, 238, 255] }] }
  };
  const THEME_ORDER = ['rainbow', 'aurora', 'sunset', 'neon', 'prism', 'ocean', 'cyan', 'violet', 'gold', 'rose', 'white'];

  // Video Light Flock Formation Slots (relative to stage center 512, 288)
  const LIGHT_FLOCK_BLUEPRINTS = [
    { ax: -75,  ay:  22,  combinedAx: 215, combinedAy: -108, scale: 0.78, combinedScale: 0.56, alpha: 1.00, rotOffset:  0.00, flapMult: 0.92, roamR: 28 },
    { ax:  195, ay: -95,  combinedAx: 372, combinedAy: -162, scale: 0.52, combinedScale: 0.36, alpha: 0.90, rotOffset:  0.12, flapMult: 1.08, roamR: 38 },
    { ax: -295, ay:  138, combinedAx: -335, combinedAy: 155, scale: 0.46, combinedScale: 0.40, alpha: 0.86, rotOffset: -0.10, flapMult: 1.12, roamR: 34 },
    { ax: -215, ay: -145, combinedAx: -255, combinedAy: -158, scale: 0.38, combinedScale: 0.34, alpha: 0.82, rotOffset: -0.06, flapMult: 1.20, roamR: 42 },
    { ax:  135, ay:  142, combinedAx: 165,  combinedAy: 178,  scale: 0.42, combinedScale: 0.34, alpha: 0.84, rotOffset:  0.16, flapMult: 1.15, roamR: 36 },
    { ax:  365, ay: -168, combinedAx: 410,  combinedAy: -32,  scale: 0.31, combinedScale: 0.30, alpha: 0.76, rotOffset:  0.20, flapMult: 1.30, roamR: 45 },
    { ax:   28, ay: -158, combinedAx: 36,   combinedAy: -182, scale: 0.34, combinedScale: 0.31, alpha: 0.78, rotOffset:  0.04, flapMult: 1.25, roamR: 40 },
    { ax:  340, ay:   28, combinedAx: 365,  combinedAy: 145,  scale: 0.29, combinedScale: 0.28, alpha: 0.72, rotOffset:  0.18, flapMult: 1.34, roamR: 44 },
    { ax:  -65, ay:  205, combinedAx: -55,  combinedAy: 215,  scale: 0.25, combinedScale: 0.25, alpha: 0.65, rotOffset: -0.08, flapMult: 1.38, roamR: 35 },
    { ax: -385, ay:  -25, combinedAx: -395, combinedAy: -25,  scale: 0.33, combinedScale: 0.30, alpha: 0.74, rotOffset: -0.14, flapMult: 1.26, roamR: 42 },
    { ax:  255, ay:  195, combinedAx: 265,  combinedAy: 205,  scale: 0.27, combinedScale: 0.26, alpha: 0.68, rotOffset:  0.14, flapMult: 1.35, roamR: 38 },
    { ax: -145, ay: -225, combinedAx: -145, combinedAy: -225, scale: 0.23, combinedScale: 0.22, alpha: 0.62, rotOffset: -0.04, flapMult: 1.42, roamR: 46 },
    { ax:  435, ay:  -75, combinedAx: 435,  combinedAy: -75,  scale: 0.22, combinedScale: 0.22, alpha: 0.60, rotOffset:  0.22, flapMult: 1.45, roamR: 48 },
    { ax: -375, ay: -195, combinedAx: -375, combinedAy: -195, scale: 0.21, combinedScale: 0.21, alpha: 0.58, rotOffset: -0.15, flapMult: 1.48, roamR: 44 },
    { ax:   75, ay:   35, combinedAx: 105,  combinedAy: -30,  scale: 0.36, combinedScale: 0.28, alpha: 0.78, rotOffset:  0.08, flapMult: 1.22, roamR: 32 },
    { ax: -225, ay:   12, combinedAx: -245, combinedAy: 18,   scale: 0.30, combinedScale: 0.27, alpha: 0.72, rotOffset: -0.09, flapMult: 1.32, roamR: 36 },
    { ax:  185, ay: -225, combinedAx: 185,  combinedAy: -225, scale: 0.20, combinedScale: 0.20, alpha: 0.56, rotOffset:  0.10, flapMult: 1.50, roamR: 45 },
    { ax: -425, ay:  215, combinedAx: -425, combinedAy: 215,  scale: 0.24, combinedScale: 0.24, alpha: 0.64, rotOffset: -0.12, flapMult: 1.40, roamR: 40 }
  ];

  // Crystal Aurora Companion Flock Specs
  const CRYSTAL_FLOCK_SPECS = [
    { homeX: 145, homeY: 435, scale: 0.44, rot: -0.18, alpha: 0.92, layer: 1, speedMul: 1.08, colorIdx: 0 },
    { homeX: 545, homeY: 110, scale: 0.46, rot:  0.08, alpha: 0.93, layer: 1, speedMul: 0.96, colorIdx: 1 },
    { homeX: 815, homeY: 98,  scale: 0.40, rot:  0.16, alpha: 0.90, layer: 1, speedMul: 1.12, colorIdx: 2 },
    { homeX: 895, homeY: 225, scale: 0.36, rot:  0.22, alpha: 0.88, layer: 1, speedMul: 1.18, colorIdx: 4 },
    { homeX: 665, homeY: 455, scale: 0.38, rot: -0.08, alpha: 0.88, layer: 1, speedMul: 1.04, colorIdx: 3 },
    { homeX: 165, homeY: 115, scale: 0.35, rot: -0.24, alpha: 0.86, layer: 1, speedMul: 1.15, colorIdx: 5 },
    { homeX: 365, homeY: 88,  scale: 0.29, rot: -0.10, alpha: 0.84, layer: 0, speedMul: 1.25, colorIdx: 6 },
    { homeX: 685, homeY: 175, scale: 0.28, rot:  0.14, alpha: 0.82, layer: 0, speedMul: 1.22, colorIdx: 0 },
    { homeX: 845, homeY: 445, scale: 0.31, rot:  0.05, alpha: 0.86, layer: 1, speedMul: 1.14, colorIdx: 2 },
    { homeX: 85,  homeY: 265, scale: 0.27, rot: -0.28, alpha: 0.80, layer: 0, speedMul: 1.28, colorIdx: 4 },
    { homeX: 465, homeY: 485, scale: 0.30, rot: -0.05, alpha: 0.84, layer: 1, speedMul: 1.16, colorIdx: 1 },
    { homeX: 285, homeY: 470, scale: 0.26, rot: -0.12, alpha: 0.80, layer: 0, speedMul: 1.20, colorIdx: 5 },
    { homeX: 255, homeY: 62,  scale: 0.20, rot: -0.15, alpha: 0.72, layer: 0, speedMul: 1.38, colorIdx: 3 },
    { homeX: 935, homeY: 115, scale: 0.21, rot:  0.25, alpha: 0.74, layer: 0, speedMul: 1.35, colorIdx: 6 },
    { homeX: 945, homeY: 355, scale: 0.22, rot:  0.18, alpha: 0.74, layer: 0, speedMul: 1.32, colorIdx: 1 },
    { homeX: 72,  homeY: 505, scale: 0.22, rot: -0.20, alpha: 0.76, layer: 0, speedMul: 1.30, colorIdx: 2 },
    { homeX: 615, homeY: 48,  scale: 0.18, rot:  0.10, alpha: 0.68, layer: 0, speedMul: 1.42, colorIdx: 4 },
    { homeX: 755, homeY: 495, scale: 0.19, rot:  0.08, alpha: 0.70, layer: 0, speedMul: 1.40, colorIdx: 5 }
  ];

  const STAR_GLINTS = [
    { x: 229, y: 201, r: 16, phase: 0.0, speed: 2.3, spikes: 8, zone: 1, colorIdx: 0 },
    { x: 253, y: 227, r: 10, phase: 1.2, speed: 2.8, spikes: 4, zone: 1, colorIdx: 2 },
    { x: 282, y: 275, r: 12, phase: 2.4, speed: 2.1, spikes: 8, zone: 1, colorIdx: 3 },
    { x: 302, y: 326, r: 9,  phase: 0.8, speed: 3.2, spikes: 4, zone: 1, colorIdx: 4 },
    { x: 297, y: 388, r: 10, phase: 1.5, speed: 2.7, spikes: 4, zone: 1, colorIdx: 5 },
    { x: 349, y: 312, r: 13, phase: 1.9, speed: 2.6, spikes: 8, zone: 2, colorIdx: 1 },
    { x: 376, y: 325, r: 10, phase: 3.1, speed: 3.0, spikes: 4, zone: 2, colorIdx: 6 },
    { x: 416, y: 371, r: 14, phase: 0.5, speed: 2.4, spikes: 8, zone: 2, colorIdx: 2 },
    { x: 461, y: 388, r: 18, phase: 2.0, speed: 1.9, spikes: 8, zone: 2, colorIdx: 4 },
    { x: 510, y: 420, r: 12, phase: 1.1, speed: 2.5, spikes: 8, zone: 2, colorIdx: 5 },
    { x: 550, y: 283, r: 15, phase: 1.5, speed: 2.2, spikes: 8, zone: 2, colorIdx: 3 },
    { x: 511, y: 241, r: 10, phase: 2.9, speed: 3.1, spikes: 4, zone: 2, colorIdx: 1 },
    { x: 603, y: 203, r: 13, phase: 0.4, speed: 2.7, spikes: 8, zone: 2, colorIdx: 6 },
    { x: 682, y: 144, r: 15, phase: 1.8, speed: 2.0, spikes: 8, zone: 2, colorIdx: 0 },
    { x: 777, y: 256, r: 13, phase: 2.7, speed: 2.5, spikes: 8, zone: 2, colorIdx: 4 },
    { x: 841, y: 214, r: 11, phase: 0.9, speed: 3.3, spikes: 4, zone: 2, colorIdx: 2 },
    { x: 177, y: 155, r: 10, phase: 2.2, speed: 2.9, spikes: 4, zone: 1, colorIdx: 5 },
    { x: 338, y: 359, r: 24, phase: 0.0, speed: 1.6, spikes: 8, zone: 0, colorIdx: 1 }
  ];

  const SHARD_ZONES = [
    { xMin: 520, xMax: 830, yMin: 55,  yMax: 255, vx: 0.46, vy: -0.30, size: 7.5, zone: 2 },
    { xMin: 670, xMax: 910, yMin: 185, yMax: 300, vx: 0.52, vy: -0.22, size: 6.8, zone: 2 },
    { xMin: 400, xMax: 595, yMin: 365, yMax: 465, vx: 0.34, vy: 0.24,  size: 6.2, zone: 2 },
    { xMin: 245, xMax: 320, yMin: 360, yMax: 420, vx: -0.26, vy: 0.22, size: 5.4, zone: 1 },
    { xMin: 115, xMax: 255, yMin: 115, yMax: 260, vx: -0.28, vy: -0.34, size: 5.8, zone: 1 }
  ];

  // =========================================================================
  // 2. UNIFIED APPLICATION STATE
  // =========================================================================
  const state = {
    sceneMode: 'combined', // 'combined' | 'crystal' | 'light'
    lightRenderMode: 'hybrid', // 'hybrid' | 'procedural'
    themeKey: 'rainbow',
    colorCycle: false,
    colorCycleTimer: 0,
    lightFlockCount: 9,
    crystalFlockCount: 14,
    speed: 1.0,
    shardCount: 340,
    bloom: 1.05,
    wingFlap: true,
    freeFlight: true,
    followCursor: false,
    showRibbons: true,
    hdrRays: false,
    cleanFullscreen: true,
    audioEnabled: false,

    flapFreq: 5.2,
    flapAmp: 1.12,
    flapPhase: 0,
    flightOffsetX: 0,
    flightOffsetY: 0,
    flightVx: 0,
    flightVy: 0,
    flightBankRot: 0,
    heroWpX: 75,
    heroWpY: -22,
    heroMode: 'cruise',
    heroModeTimer: 3.2,
    heroGlideBlend: 0,
    shattered: false,
    shatterTimer: 0,

    normMouseX: THORAX_X + 120,
    normMouseY: THORAX_Y - 60,
    pointerActive: false,
    pointerDown: false,
    smoothTiltX: 0,
    smoothTiltY: 0,
    time: 0,
    lastTimestamp: 0,
    crystalAssetsReady: false
  };

  // =========================================================================
  // 3. DOM ELEMENTS & STAGE TRANSFORM
  // =========================================================================
  const canvas = document.getElementById('stage-canvas');
  const ctx = canvas.getContext('2d', { alpha: true });
  const sourceImg = document.getElementById('butterfly-source');
  const storyHintEl = document.getElementById('story-hint');
  let lastStoryHintKey = '';

  function setStoryHint(key, html) {
    if (!storyHintEl || key === lastStoryHintKey) return;
    lastStoryHintKey = key;
    if (!html) {
      storyHintEl.classList.remove('is-visible');
    } else {
      storyHintEl.innerHTML = html;
      storyHintEl.classList.add('is-visible');
    }
  }

  const universe = window.createCrystalUniverseEngine ? window.createCrystalUniverseEngine() : null;
  let universeFade = 0;
  let butterflyRemnantFade = 1;

  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let stageScale = 1;
  let stageOffsetX = 0;
  let stageOffsetY = 0;

  function updateStageTransform() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    const viewW = canvas.width;
    const viewH = canvas.height;
    stageScale = Math.min(viewW / REF_W, viewH / REF_H) * (window.innerWidth < 640 ? 1.02 : 0.98);
    stageOffsetX = (viewW - REF_W * stageScale) * 0.5;
    stageOffsetY = (viewH - REF_H * stageScale) * 0.49;
    if (universe) universe.resize(window.innerWidth, window.innerHeight);
  }

  function isUniverseInteractive() {
    return !!universe && (
      state.sceneMode === 'universe' ||
      (state.sceneMode === 'combined' && meteorEvent.phase === 'universe')
    );
  }

  function clientToScene(clientX, clientY) {
    return {
      x: (clientX * dpr - stageOffsetX) / stageScale,
      y: (clientY * dpr - stageOffsetY) / stageScale
    };
  }

  window.addEventListener('resize', updateStageTransform);
  updateStageTransform();

  // =========================================================================
  // 4. WEB AUDIO CRYSTAL CHIME SYNTHESIZER
  // =========================================================================
  let audioCtx = null;

  function initAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
  }

  function playCrystalChime(freqMultiplier = 1) {
    if (!state.audioEnabled) return;
    initAudio();
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    const baseFreqs = [528, 660, 792, 990, 1056, 1320];
    const freq = baseFreqs[Math.floor(Math.random() * baseFreqs.length)] * freqMultiplier;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.01, now + 1.4);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.032, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.5);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 1.55);
  }

  let lastShatterSoundAt = 0;
  function playMeteorWhoosh() {
    if (!state.audioEnabled) return;
    initAudio();
    if (!audioCtx) return;
    const now = audioCtx.currentTime;

    // Celestial descending crystalline sweep
    const osc = audioCtx.createOscillator();
    const osc2 = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc2.type = 'triangle';
    osc.frequency.setValueAtTime(1680, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 1.35);
    osc2.frequency.setValueAtTime(2520, now);
    osc2.frequency.exponentialRampToValueAtTime(390, now + 1.25);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.055, now + 0.16);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.55);

    osc.connect(gain);
    osc2.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc2.start(now);
    osc.stop(now + 1.6);
    osc2.stop(now + 1.6);
  }

  function playGlassShatterChime() {
    if (!state.audioEnabled) return;
    const perfNow = performance.now();
    if (perfNow - lastShatterSoundAt < 55) return;
    lastShatterSoundAt = perfNow;
    initAudio();
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    const freqs = [1180, 1480, 1760, 2093, 2349, 2637, 3136];
    const f = freqs[Math.floor(Math.random() * freqs.length)];
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(f, now);
    osc.frequency.exponentialRampToValueAtTime(f * 1.03, now + 0.55);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.024, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.68);
  }

  // =========================================================================
  // 4B. BIOMIMETIC HEAD-FIRST FLIGHT HELPERS (Non-Holonomic Forward Steering)
  // =========================================================================
  const TWO_PI = Math.PI * 2;

  function normalizeAngle(a) {
    while (a > Math.PI) a -= TWO_PI;
    while (a < -Math.PI) a += TWO_PI;
    return a;
  }

  function sampleWind(x, y, time) {
    const gust = Math.pow(0.5 + 0.5 * Math.sin(time * 0.23 + 0.7), 3.0);
    const wx = (Math.sin(time * 0.31 + y * 0.004) * 14 + Math.cos(time * 0.53 + x * 0.003) * 9) * (0.7 + gust * 1.15);
    const wy = (Math.cos(time * 0.27 + x * 0.004) * 10 + Math.sin(time * 0.47 - y * 0.003) * 6) * (0.7 + gust * 0.85);
    return { wx, wy };
  }

  function pickOrganicWaypoint(b, isLeadLight) {
    // Pick waypoint across the stage so butterflies sweep gracefully from side to side
    const goRight = b.x < REF_W * 0.40
      ? true
      : (b.x > REF_W * 0.60 ? false : Math.random() < 0.5);

    if (isLeadLight) {
      b.wpX = goRight
        ? (REF_W * 0.56 + Math.random() * 285)
        : (REF_W * 0.14 + Math.random() * 265);
      b.wpY = 92 + Math.random() * 320;
      b.wpZ = -0.15 + Math.random() * 0.45;
    } else {
      b.wpX = goRight
        ? (REF_W * 0.54 + Math.random() * 395)
        : (68 + Math.random() * 380);
      b.wpY = 72 + Math.random() * 425;
      b.wpZ = -0.42 + Math.random() * 0.84;
    }
    b.arcBias = (Math.random() - 0.5) * 0.88;
  }

  function pickNextFlightBehavior(b, isLeadLight) {
    const roll = Math.random();

    if (b.mode !== 'glide' && (b.speed || 0) > 78 && b.y < REF_H * 0.70 && roll < 0.28) {
      b.mode = 'glide';
      b.modeTimer = 0.55 + Math.random() * 0.72;
      b.arcBias = (Math.random() - 0.5) * 0.30;
    } else if (b.mode !== 'hover' && roll < 0.42) {
      b.mode = 'hover';
      b.modeTimer = 0.65 + Math.random() * 0.95;
      b.hoverTurnDir = Math.random() < 0.5 ? 1 : -1;
    } else {
      b.mode = 'cruise';
      b.modeTimer = 2.0 + Math.random() * 2.5;
      pickOrganicWaypoint(b, isLeadLight);
    }
  }

  // =========================================================================
  // 5. VIDEO LIGHT BUTTERFLY ENGINE
  // =========================================================================
  const lightFlock = [];

  function syncLightFlockPool() {
    while (lightFlock.length < state.lightFlockCount) {
      const idx = lightFlock.length;
      const bp = LIGHT_FLOCK_BLUEPRINTS[idx % LIGHT_FLOCK_BLUEPRINTS.length];
      const isComb = state.sceneMode === 'combined';
      const startX = REF_W * 0.5 + (isComb ? bp.combinedAx : bp.ax);
      const startY = REF_H * 0.5 + (isComb ? bp.combinedAy : bp.ay);
      const startZ = idx === 0 ? 0.18 : (-0.36 + ((idx * 0.29) % 0.76));
      const initHeading = (idx % 2 === 0 ? 0 : Math.PI) + (Math.random() - 0.5) * 0.55;
      const initSpeed = idx === 0 ? 118 : (102 + (idx % 5) * 16);
      const b = {
        index: idx,
        bp,
        x: startX,
        y: startY,
        z: startZ,
        heading: initHeading,
        speed: initSpeed,
        vx: Math.cos(initHeading) * initSpeed,
        vy: Math.sin(initHeading) * initSpeed,
        vz: 0,
        scale: isComb ? bp.combinedScale : bp.scale,
        depthScale: 1.0 + startZ * 0.36,
        depthAlpha: 0.76 + ((startZ + 0.42) / 0.84) * 0.28,
        alpha: bp.alpha,
        rotOffset: bp.rotOffset,
        bankAngle: 0,
        bankLean: 0,
        headingRot: initHeading + Math.PI * 0.5,
        flapPhase: idx * 1.15,
        flapSpeed: 4.5 * bp.flapMult,
        glideBlend: 0,
        wavePhaseOffset: (idx * 0.27) % 1.0,
        roamR: bp.roamR,
        roamFreqX: 0.42 + (idx % 5) * 0.09,
        roamFreqY: 0.58 + (idx % 4) * 0.11,
        roamPhase: idx * 1.7,
        mode: 'cruise',
        modeTimer: 1.2 + (idx % 5) * 0.55,
        wpX: startX,
        wpY: startY,
        wpZ: startZ,
        hoverTurnDir: idx % 2 === 0 ? 1 : -1,
        arcBias: ((idx % 2 === 0 ? 1 : -1) * 0.42),
        cruiseSpeed: idx === 0 ? 128 : (112 + (idx % 5) * 17),
        wanderSeed: idx * 2.31 + 0.7,
        dancePartner: null,
        danceTimer: 0
      };
      pickOrganicWaypoint(b, idx === 0);
      lightFlock.push(b);
    }
    if (lightFlock.length > state.lightFlockCount) {
      lightFlock.length = state.lightFlockCount;
    }
  }
  syncLightFlockPool();

  let alphaBaseCanvas = null;
  let alphaDiff0Canvas = null;
  let alphaDiff1Canvas = null;
  let themeLayerSets = [];
  const rawBaseImg = new Image();
  const rawDiff0Img = new Image();
  const rawDiff1Img = new Image();
  let lightImagesLoaded = 0;

  function buildWhiteAlphaSpineMask(img) {
    const w = img.width || REF_W;
    const h = img.height || REF_H;
    const temp = document.createElement('canvas');
    temp.width = w;
    temp.height = h;
    const tctx = temp.getContext('2d');
    tctx.drawImage(img, 0, 0);
    const imgData = tctx.getImageData(0, 0, w, h);
    const data = imgData.data;

    for (let i = 0; i < data.length; i += 4) {
      const lum = data[i];
      if (lum <= 1) {
        data[i + 3] = 0;
      } else {
        data[i] = 255;
        data[i + 1] = 255;
        data[i + 2] = 255;
        data[i + 3] = lum;
      }
    }
    tctx.putImageData(imgData, 0, 0);

    const spineOff = document.createElement('canvas');
    spineOff.width = SPINE_W;
    spineOff.height = SPINE_H;
    const sctx = spineOff.getContext('2d');
    sctx.save();
    sctx.translate(SPINE_CX, SPINE_CY);
    sctx.rotate(-SPINE_ANGLE);
    sctx.drawImage(temp, -LIGHT_REF_CX, -LIGHT_REF_CY);
    sctx.restore();
    return spineOff;
  }

  function tintMaskWithGradient(maskCanvas, col, isPrism) {
    const off = document.createElement('canvas');
    off.width = SPINE_W;
    off.height = SPINE_H;
    const octx = off.getContext('2d');
    octx.drawImage(maskCanvas, 0, 0);
    octx.globalCompositeOperation = 'source-in';

    if (isPrism) {
      const g = octx.createLinearGradient(80, 60, SPINE_W - 80, SPINE_H - 60);
      g.addColorStop(0.0,  '#ff6ec7');
      g.addColorStop(0.22, '#fde047');
      g.addColorStop(0.45, '#34d399');
      g.addColorStop(0.70, '#38bdf8');
      g.addColorStop(1.0,  '#c084fc');
      octx.fillStyle = g;
    } else {
      const c2 = col.c2 || [col.r, col.g, col.b];
      const g = octx.createLinearGradient(120, 80, SPINE_W - 120, SPINE_H - 80);
      g.addColorStop(0.0, `rgb(${col.r}, ${col.g}, ${col.b})`);
      g.addColorStop(
        0.5,
        `rgb(${Math.round((col.r + 255) * 0.5)}, ${Math.round((col.g + 255) * 0.5)}, ${Math.round((col.b + 255) * 0.5)})`
      );
      g.addColorStop(1.0, `rgb(${c2[0]}, ${c2[1]}, ${c2[2]})`);
      octx.fillStyle = g;
    }
    octx.fillRect(0, 0, SPINE_W, SPINE_H);

    octx.globalCompositeOperation = 'lighter';
    octx.globalAlpha = 0.20;
    octx.drawImage(maskCanvas, 0, 0);
    return off;
  }

  function refreshTintedLayers() {
    const theme = THEMES[state.themeKey] || THEMES.rainbow;
    if (!alphaBaseCanvas || !alphaDiff0Canvas || !alphaDiff1Canvas) return;
    const palette = theme.colors || [{ r: theme.r, g: theme.g, b: theme.b }];
    themeLayerSets = palette.map((col) => ({
      base:  tintMaskWithGradient(alphaBaseCanvas, col, !!theme.prism),
      diff0: tintMaskWithGradient(alphaDiff0Canvas, col, !!theme.prism),
      diff1: tintMaskWithGradient(alphaDiff1Canvas, col, !!theme.prism),
      color: col
    }));
  }

  function onLightAssetLoad() {
    lightImagesLoaded++;
    if (lightImagesLoaded === 3) {
      alphaBaseCanvas  = buildWhiteAlphaSpineMask(rawBaseImg);
      alphaDiff0Canvas = buildWhiteAlphaSpineMask(rawDiff0Img);
      alphaDiff1Canvas = buildWhiteAlphaSpineMask(rawDiff1Img);
      refreshTintedLayers();
    }
  }
  rawBaseImg.onload  = onLightAssetLoad;
  rawDiff0Img.onload = onLightAssetLoad;
  rawDiff1Img.onload = onLightAssetLoad;
  rawBaseImg.src  = BASE_SRC;
  rawDiff0Img.src = DIFF0_SRC;
  rawDiff1Img.src = DIFF1_SRC;

  function getLightWingKinematics(flapPhase, s, flapEnabled, glideBlend = 0) {
    if (!flapEnabled) {
      return { spanScale: 1.0, liftY: 0, brightness: 1.0 };
    }
    const delayedPhase = flapPhase - s * 0.38;
    const activeWave = Math.sin(delayedPhase);
    const glideWave = 0.76 + 0.06 * Math.sin(delayedPhase * 0.6);
    const wave = activeWave * (1 - glideBlend) + glideWave * glideBlend;
    const spanScale = 0.74 + 0.31 * wave;
    const flexCurve = Math.pow(s, 1.3);
    const liftY = -wave * 38 * flexCurve;
    const brightness = 0.93 + 0.07 * wave;
    return { spanScale, liftY, brightness };
  }

  function drawArticulatedSpineLayer(targetCtx, spineCanvas, flapPhase, flapEnabled, baseAlpha, numStrips, glideBlend = 0) {
    if (!spineCanvas || baseAlpha <= 0.005) return;
    targetCtx.save();

    if (!flapEnabled) {
      targetCtx.globalAlpha = Math.min(1, baseAlpha);
      targetCtx.drawImage(spineCanvas, -SPINE_CX, -SPINE_CY);
      targetCtx.restore();
      return;
    }

    const bodyHalfW = 12;
    targetCtx.globalAlpha = Math.min(1, baseAlpha);
    targetCtx.drawImage(
      spineCanvas,
      SPINE_CX - bodyHalfW, 0, bodyHalfW * 2, SPINE_H,
      -bodyHalfW, -SPINE_CY, bodyHalfW * 2, SPINE_H
    );

    const stripSpan = (MAX_WING_SPAN - bodyHalfW) / numStrips;
    for (let dir = -1; dir <= 1; dir += 2) {
      let prevProjX = dir * bodyHalfW;
      let prevLiftY = 0;

      for (let i = 0; i < numStrips; i++) {
        const s0 = i / numStrips;
        const s1 = (i + 1) / numStrips;
        const srcDist0 = bodyHalfW + i * stripSpan;
        const srcDist1 = bodyHalfW + (i + 1) * stripSpan;

        const kin = getLightWingKinematics(flapPhase, (s0 + s1) * 0.5, true, glideBlend);
        const kinOuter = getLightWingKinematics(flapPhase, s1, true, glideBlend);

        const nextProjX = dir * (bodyHalfW + (srcDist1 - bodyHalfW) * kinOuter.spanScale);
        const nextLiftY = kinOuter.liftY;

        const dstX = Math.min(prevProjX, nextProjX);
        const dstW = Math.max(0.8, Math.abs(nextProjX - prevProjX));
        const avgLiftY = (prevLiftY + nextLiftY) * 0.5;
        const dx = (nextProjX - prevProjX) || (dir * 0.5);
        const localShearY = (nextLiftY - prevLiftY) / dx;

        const srcX = dir === 1
          ? SPINE_CX + srcDist0
          : SPINE_CX - srcDist1;

        targetCtx.save();
        targetCtx.globalAlpha = Math.min(1, baseAlpha * kin.brightness);
        const anchorX = (prevProjX + nextProjX) * 0.5;
        targetCtx.translate(anchorX, avgLiftY);
        targetCtx.transform(1, localShearY, 0, 1, 0, 0);
        targetCtx.drawImage(
          spineCanvas,
          srcX, 0, stripSpan + 0.6, SPINE_H,
          dstX - anchorX - 0.25, -SPINE_CY, dstW + 0.5, SPINE_H
        );
        targetCtx.restore();

        prevProjX = nextProjX;
        prevLiftY = nextLiftY;
      }
    }
    targetCtx.restore();
  }

  const procFibers = [];
  for (let i = 0; i < 420; i++) {
    const lobes = [-1.75, -0.25, 1.15, 2.35];
    const baseA = lobes[i % 4] + (Math.random() - 0.5) * 0.65;
    const maxR = (i % 4 < 2) ? (140 + Math.random() * 120) : (85 + Math.random() * 75);
    procFibers.push({
      angle: baseA - SPINE_ANGLE,
      r0: 8 + Math.random() * 25,
      r1: maxR * (0.35 + Math.random() * 0.65),
      bend: (Math.random() - 0.5) * 0.25,
      w: 0.4 + Math.random() * 1.2,
      a: 0.15 + Math.random() * 0.55
    });
  }

  function drawPureProceduralFallback(targetCtx, flapPhase, col, bloomMult) {
    targetCtx.save();
    for (let i = 0; i < procFibers.length; i++) {
      const f = procFibers[i];
      const x0 = Math.cos(f.angle) * f.r0;
      const y0 = Math.sin(f.angle) * f.r0;
      const x1 = Math.cos(f.angle) * f.r1;
      const y1 = Math.sin(f.angle) * f.r1;
      const s = Math.min(1, Math.abs(x1) / 220);
      const kin = getLightWingKinematics(flapPhase, s, state.wingFlap);
      targetCtx.beginPath();
      targetCtx.moveTo(x0 * kin.spanScale, y0);
      targetCtx.quadraticCurveTo(
        Math.cos(f.angle + f.bend) * ((f.r0 + f.r1) * 0.5) * kin.spanScale,
        Math.sin(f.angle + f.bend) * ((f.r0 + f.r1) * 0.5) + kin.liftY * 0.5,
        x1 * kin.spanScale,
        y1 + kin.liftY
      );
      targetCtx.strokeStyle = `rgba(${col.r}, ${col.g}, ${col.b}, ${Math.min(1, f.a * bloomMult)})`;
      targetCtx.lineWidth = f.w;
      targetCtx.stroke();
    }
    targetCtx.restore();
  }

  function drawLightFlockMember(targetCtx, b, time, theme, bloomMult) {
    if (b.shattered) return;
    const reformVis = b.reformAlpha !== undefined ? b.reformAlpha : 1.0;
    if (reformVis <= 0.01) return;

    const drawScale = b.scale * (b.depthScale || 1.0) * (0.75 + 0.25 * reformVis);
    const glide = b.glideBlend || 0;
    const pitchLift = state.wingFlap
      ? Math.sin(b.flapPhase - 0.5) * 6.5 * drawScale * (1 - glide * 0.72)
      : 0;
    const bankSquash = 1 - Math.min(0.24, Math.abs(b.bankLean || 0) * 0.34);

    targetCtx.save();
    targetCtx.translate(b.x, b.y + pitchLift);
    targetCtx.rotate(b.headingRot !== undefined ? b.headingRot : (SPINE_ANGLE + b.rotOffset + b.bankAngle));
    targetCtx.scale(drawScale * bankSquash, drawScale);

    const memberAlpha = b.alpha * (b.depthAlpha || 1.0) * reformVis * bloomMult * (state.sceneMode === 'combined' ? 0.90 : 1.0);
    const strips = b.scale >= 0.45 ? 14 : 8;

    const palette = theme.colors || [theme];
    const bCol = palette[b.index % palette.length];
    const layerSet = themeLayerSets.length > 0
      ? themeLayerSets[b.index % themeLayerSets.length]
      : null;

    if (state.lightRenderMode === 'hybrid' && layerSet) {
      drawArticulatedSpineLayer(targetCtx, layerSet.base, b.flapPhase, state.wingFlap, memberAlpha, strips, glide);

      const p0 = (time * 0.34 + b.wavePhaseOffset) % 1.0;
      const p1 = (p0 + 0.5) % 1.0;
      const s0 = 0.98 + p0 * 0.13;
      const s1 = 0.98 + p1 * 0.13;
      const a0 = Math.pow(Math.sin(p0 * Math.PI), 2) * memberAlpha;
      const a1 = Math.pow(Math.sin(p1 * Math.PI), 2) * memberAlpha;

      targetCtx.save();
      targetCtx.scale(s0, s0);
      drawArticulatedSpineLayer(targetCtx, layerSet.diff0, b.flapPhase - p0 * 0.35, state.wingFlap, a0, strips, glide);
      targetCtx.restore();

      targetCtx.save();
      targetCtx.scale(s1, s1);
      drawArticulatedSpineLayer(targetCtx, layerSet.diff1, b.flapPhase - p1 * 0.35, state.wingFlap, a1, strips, glide);
      targetCtx.restore();

      if (state.hdrRays && b.scale >= 0.36) {
        const p2 = (p0 + 0.25) % 1.0;
        const s2 = 1.02 + p2 * 0.16;
        const a2 = Math.sin(p2 * Math.PI) * 0.34 * memberAlpha;
        targetCtx.save();
        targetCtx.scale(s2, s2);
        drawArticulatedSpineLayer(targetCtx, layerSet.diff0, b.flapPhase - 0.2, state.wingFlap, a2, strips, glide);
        targetCtx.restore();
      }
    } else {
      drawPureProceduralFallback(targetCtx, b.flapPhase, bCol, memberAlpha);
    }

    targetCtx.restore();
  }

  // Triangle Shards (▲)
  const triShards = [];

  function pickRandomLightButterfly() {
    if (lightFlock.length === 0) return { x: REF_W * 0.5, y: REF_H * 0.5, scale: 0.7, alpha: 1, index: 0 };
    const idx = Math.floor(Math.pow(Math.random(), 1.35) * lightFlock.length);
    return lightFlock[Math.min(idx, lightFlock.length - 1)];
  }

  function createTriShard(spawnAtButterfly = false, customX = null, customY = null) {
    const host = pickRandomLightButterfly();
    let rayAngle;
    const rPick = Math.random();
    if (rPick < 0.46) rayAngle = -0.52 + Math.random() * 0.98;
    else if (rPick < 0.78) rayAngle = -2.22 + Math.random() * 0.68;
    else rayAngle = 2.15 + Math.random() * 1.15;

    const bScale = host.scale || 0.6;
    const minR = (spawnAtButterfly ? (55 + Math.random() * 85) : (65 + Math.random() * 240)) * bScale;
    const x = customX !== null ? customX : host.x + Math.cos(rayAngle) * minR;
    const y = customY !== null ? customY : host.y + Math.sin(rayAngle) * minR;
    const speed = (10 + Math.random() * 24) * (0.65 + bScale * 0.45);

    const rType = Math.random();
    let kind = 0;
    if (rType > 0.75) kind = 2;
    else if (rType > 0.42) kind = 1;

    const size = (kind === 2
      ? 0.9 + Math.random() * 1.2
      : 2.2 + Math.pow(Math.random(), 1.6) * 3.4) * (0.55 + bScale * 0.55);

    return {
      x, y,
      vx: Math.cos(rayAngle) * speed + (Math.random() - 0.5) * 4,
      vy: Math.sin(rayAngle) * speed + (Math.random() - 0.5) * 4,
      size,
      kind,
      stretch: 1.1 + Math.random() * 0.45,
      rotation: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 1.2,
      alpha: (0.40 + Math.random() * 0.60) * Math.min(1, host.alpha + 0.1),
      life: spawnAtButterfly ? 0.01 : Math.random() * 2.8,
      maxLife: 2.6 + Math.random() * 2.4,
      twinklePhase: Math.random() * Math.PI * 2,
      twinkleSpeed: 2.0 + Math.random() * 3.0,
      colorIndex: host.index !== undefined ? host.index : Math.floor(Math.random() * 8)
    };
  }

  function syncTriShardPool() {
    while (triShards.length < state.shardCount) {
      triShards.push(createTriShard(false));
    }
    if (triShards.length > state.shardCount) {
      triShards.length = state.shardCount;
    }
  }
  syncTriShardPool();

  function drawTriShard(targetCtx, s, theme, time) {
    const lifeRatio = s.life / s.maxLife;
    const fade = lifeRatio < 0.15
      ? lifeRatio / 0.15
      : Math.pow(1.0 - (lifeRatio - 0.15) / 0.85, 1.3);
    const twinkle = 0.75 + 0.25 * Math.sin(time * s.twinkleSpeed + s.twinklePhase);
    const alpha = Math.max(0, Math.min(1, s.alpha * fade * twinkle));
    if (alpha <= 0.02) return;

    const palette = theme.colors || [theme];
    const col = palette[(s.colorIndex || 0) % palette.length];

    if (s.kind === 2) {
      targetCtx.fillStyle = `rgba(${col.r}, ${col.g}, ${col.b}, ${alpha})`;
      targetCtx.beginPath();
      targetCtx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
      targetCtx.fill();
      return;
    }

    targetCtx.save();
    targetCtx.translate(s.x, s.y);
    targetCtx.rotate(s.rotation);

    const sz = s.size;
    targetCtx.beginPath();
    targetCtx.moveTo(0, -sz * s.stretch);
    targetCtx.lineTo(sz * 0.8, sz * 0.65);
    targetCtx.lineTo(-sz * 0.8, sz * 0.65);
    targetCtx.closePath();

    if (s.kind === 0) {
      targetCtx.fillStyle = `rgba(${col.r}, ${col.g}, ${col.b}, ${alpha})`;
      targetCtx.fill();
    } else {
      targetCtx.strokeStyle = `rgba(${col.r}, ${col.g}, ${col.b}, ${alpha * 0.95})`;
      targetCtx.lineWidth = 0.85;
      targetCtx.stroke();
    }
    targetCtx.restore();
  }

  // =========================================================================
  // 6. CRYSTAL AURORA BUTTERFLY ENGINE
  // =========================================================================
  const wingLayers = {
    coreBody: null,
    leftWingAll: null,
    rightWingAll: null
  };

  const NUM_SPRITE_FRAMES = 18;
  const SPRITE_W = 360;
  const SPRITE_H = 232;
  const flockSpritesByColor = [];

  const wingStageCanvas = document.createElement('canvas');
  wingStageCanvas.width = REF_W + STAGE_PAD * 2;
  wingStageCanvas.height = REF_H + STAGE_PAD * 2;
  const wingStageCtx = wingStageCanvas.getContext('2d');

  const butterflyParticles = [];
  const crystalShards = [];
  const bokehOrbs = [];
  const trailSparks = [];
  const crystalFlock = [];

  function getCrystalWingWave(phase) {
    return Math.sin(phase) + 0.20 * Math.sin(2 * phase - 0.55);
  }

  function distToSegment(px, py, x1, y1, x2, y2) {
    const l2 = (x2 - x1) * (x2 - x1) + (y2 - y1) * (y2 - y1);
    if (l2 === 0) return Math.hypot(px - x1, py - y1);
    let t = ((px - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / l2;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (x1 + t * (x2 - x1)), py - (y1 + t * (y2 - y1)));
  }

  function getCrystalKinematicsForPhase(zone, spanU, phaseValue, amp, tiltX, tiltY, flightOffX, flightOffY, bankRot) {
    const activeAmp = state.wingFlap ? amp : 0;
    const mainWave = state.wingFlap ? getCrystalWingWave(phaseValue) : 0.45;
    const liftBobY = -mainWave * 14.0 * activeAmp;
    const forwardSurgeX = mainWave * 5.0 * activeAmp;
    const bodyPitchRot = mainWave * 0.04 * activeAmp + bankRot;

    const baseX = flightOffX + forwardSurgeX;
    const baseY = flightOffY + liftBobY;

    if (zone === 0) {
      return { offsetX: baseX, offsetY: baseY, scaleX: 1.0, scaleY: 1.0, rot: bodyPitchRot, spanWaveY: 0, flapVal: mainWave };
    }

    const u = Math.max(0, Math.min(1, spanU || 0));
    const zoneLag = zone === 2 ? 0.06 : 0.0;
    const localPhase = phaseValue - zoneLag - u * 0.55;
    const w = state.wingFlap ? getCrystalWingWave(localPhase) : 0.55;
    const openFactor = state.wingFlap ? Math.max(0, Math.min(1, (w + 1.05) / 2.1)) : 0.85;
    const waveArc = state.wingFlap ? (-w * 0.72 - Math.cos(localPhase) * 0.38) * amp : 0;

    if (zone === 1) {
      const scaleX = (0.48 + 0.60 * openFactor) * (1 - tiltX * 0.04);
      const scaleY = (0.74 + 0.30 * openFactor) * (1 + tiltY * 0.03);
      const rot = bodyPitchRot + (1 - openFactor * 1.65) * 0.29 * activeAmp - tiltY * 0.02;
      const spanWaveY = Math.pow(u, 1.45) * waveArc * 40;
      return { offsetX: baseX, offsetY: baseY, scaleX, scaleY, rot, spanWaveY, flapVal: w };
    }

    const scaleX = (0.52 + 0.56 * openFactor) * (1 + tiltX * 0.045);
    const scaleY = (0.70 + 0.34 * openFactor) * (1 + tiltY * 0.03);
    const rot = bodyPitchRot - (1 - openFactor * 1.65) * 0.29 * activeAmp + tiltY * 0.02;
    const spanWaveY = Math.pow(u, 1.45) * waveArc * 50;
    return { offsetX: baseX, offsetY: baseY, scaleX, scaleY, rot, spanWaveY, flapVal: w };
  }

  function getCrystalKinematics(zone, spanU) {
    return getCrystalKinematicsForPhase(
      zone, spanU, state.flapPhase, state.flapAmp,
      state.smoothTiltX, state.smoothTiltY,
      state.flightOffsetX, state.flightOffsetY, state.flightBankRot
    );
  }

  function transformWingPoint(x, y, zone) {
    const z = zone > 2 ? (x < THORAX_X ? 1 : 2) : zone;
    let dx = x - THORAX_X;
    let dy = y - THORAX_Y;
    const maxSpan = z === 1 ? 270 : 650;
    const spanU = z === 0 ? 0 : Math.min(1, Math.abs(dx) / maxSpan);

    const k = getCrystalKinematics(z, spanU);
    dx *= k.scaleX;
    dy = dy * k.scaleY + k.spanWaveY;

    const cosR = Math.cos(k.rot);
    const sinR = Math.sin(k.rot);
    return {
      x: THORAX_X + k.offsetX + (dx * cosR - dy * sinR),
      y: THORAX_Y + k.offsetY + (dx * sinR + dy * cosR)
    };
  }

  function drawDeformedWingLayerCustom(targetCtx, layerCanvas, zone, xStart, xEnd, numStrips, phaseValue, amp, tiltX, tiltY, flightOffX, flightOffY, bankRot) {
    const kRoot = getCrystalKinematicsForPhase(zone, 0, phaseValue, amp, tiltX, tiltY, flightOffX, flightOffY, bankRot);
    targetCtx.save();
    targetCtx.translate(THORAX_X + kRoot.offsetX, THORAX_Y + kRoot.offsetY);
    targetCtx.rotate(kRoot.rot);
    targetCtx.scale(kRoot.scaleX, kRoot.scaleY);
    targetCtx.translate(-THORAX_X, -THORAX_Y);

    const totalW = xEnd - xStart;
    const stripW = totalW / numStrips;
    const maxSpan = zone === 1 ? 270 : 650;

    for (let i = 0; i < numStrips; i++) {
      const sx0 = xStart + i * stripW;
      const sx1 = sx0 + stripW;
      const u0 = Math.min(1, Math.abs(sx0 - THORAX_X) / maxSpan);
      const u1 = Math.min(1, Math.abs(sx1 - THORAX_X) / maxSpan);

      const yOff0 = getCrystalKinematicsForPhase(zone, u0, phaseValue, amp, tiltX, tiltY, flightOffX, flightOffY, bankRot).spanWaveY;
      const yOff1 = getCrystalKinematicsForPhase(zone, u1, phaseValue, amp, tiltX, tiltY, flightOffX, flightOffY, bankRot).spanWaveY;
      const slope = (yOff1 - yOff0) / stripW;

      targetCtx.save();
      targetCtx.transform(1, slope, 0, 1, 0, yOff0 - slope * sx0);
      targetCtx.drawImage(layerCanvas, sx0, 0, stripW + 1.4, REF_H, sx0, 0, stripW + 1.4, REF_H);
      targetCtx.restore();
    }
    targetCtx.restore();
  }

  function drawDeformedWingLayer(targetCtx, layerCanvas, zone, xStart, xEnd, numStrips) {
    drawDeformedWingLayerCustom(
      targetCtx, layerCanvas, zone, xStart, xEnd, numStrips,
      state.flapPhase, state.flapAmp, state.smoothTiltX, state.smoothTiltY,
      state.flightOffsetX, state.flightOffsetY, state.flightBankRot
    );
  }

  function buildMultiColorFlockSpriteCaches() {
    flockSpritesByColor.length = 0;
    for (let c = 0; c < PAL_COUNT; c++) {
      flockSpritesByColor.push([]);
    }
    const scale = SPRITE_W / (REF_W + 160);
    const rawFrame = document.createElement('canvas');
    rawFrame.width = SPRITE_W;
    rawFrame.height = SPRITE_H;
    const rctx = rawFrame.getContext('2d');

    const savedFlap = state.wingFlap;
    state.wingFlap = true;

    for (let f = 0; f < NUM_SPRITE_FRAMES; f++) {
      const phase = (f / NUM_SPRITE_FRAMES) * Math.PI * 2;
      rctx.clearRect(0, 0, SPRITE_W, SPRITE_H);

      rctx.save();
      rctx.translate(SPRITE_W * 0.36, SPRITE_H * 0.62);
      rctx.scale(scale, scale);
      rctx.translate(-THORAX_X, -THORAX_Y);

      drawDeformedWingLayerCustom(rctx, wingLayers.leftWingAll, 1, 0, 380, 14, phase, 1.15, 0, 0, 0, 0, 0);
      drawDeformedWingLayerCustom(rctx, wingLayers.rightWingAll, 2, 310, 1024, 18, phase, 1.15, 0, 0, 0, 0, 0);

      const kCore = getCrystalKinematicsForPhase(0, 0, phase, 1.15, 0, 0, 0, 0, 0);
      rctx.save();
      rctx.translate(THORAX_X + kCore.offsetX, THORAX_Y + kCore.offsetY);
      rctx.rotate(kCore.rot);
      rctx.translate(-THORAX_X, -THORAX_Y);
      rctx.drawImage(wingLayers.coreBody, 0, 0);
      rctx.restore();
      rctx.restore();

      for (let c = 0; c < PAL_COUNT; c++) {
        const pal = CRYSTAL_PALETTE[c];
        const sprite = document.createElement('canvas');
        sprite.width = SPRITE_W;
        sprite.height = SPRITE_H;
        const sctx = sprite.getContext('2d');
        sctx.globalCompositeOperation = 'lighter';
        const huePart = pal.hue !== 0 ? `hue-rotate(${pal.hue}deg) ` : '';
        sctx.filter = `${huePart}saturate(${Math.min(200, pal.sat + 20)}%) blur(6px)`;
        sctx.globalAlpha = 0.58;
        sctx.drawImage(rawFrame, 0, 0);
        sctx.filter = `${huePart}saturate(${pal.sat}%)`;
        sctx.globalAlpha = 1.0;
        sctx.drawImage(rawFrame, 0, 0);
        flockSpritesByColor[c].push(sprite);
      }
    }
    state.wingFlap = savedFlap;
  }

  function buildCrystalLayersAndParticles() {
    const off = document.createElement('canvas');
    off.width = REF_W;
    off.height = REF_H;
    const octx = off.getContext('2d');
    octx.drawImage(sourceImg, 0, 0, REF_W, REF_H);
    const imgData = octx.getImageData(0, 0, REF_W, REF_H);
    const data = imgData.data;

    const coreData = octx.createImageData(REF_W, REF_H);
    const leftData = octx.createImageData(REF_W, REF_H);
    const rightData = octx.createImageData(REF_W, REF_H);
    const candidates = [];

    for (let y = 0; y < REF_H; y++) {
      for (let x = 0; x < REF_W; x++) {
        const idx = (y * REF_W + x) * 4;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        const lum = Math.max(r, g, b);
        if (lum < 8) continue;

        const alpha = Math.min(255, Math.pow(lum / 255, 0.72) * 255);
        const distThorax = Math.hypot(x - THORAX_X, y - THORAX_Y);
        const distAbdomen = distToSegment(x, y, THORAX_X, THORAX_Y, 375, 422);
        const wThorax = Math.max(0, Math.min(1, (18 - distThorax) / 9));
        const wAbdomen = (y >= 354 && y <= 430 && x >= 328 && x <= 384)
          ? Math.max(0, Math.min(1, (9.5 - distAbdomen) / 4.5))
          : 0;
        const wCore = Math.max(wThorax, wAbdomen);
        const rem = 1 - wCore;

        const splitX = y < THORAX_Y
          ? (THORAX_X + (y - THORAX_Y) * 0.12)
          : (THORAX_X + (y - THORAX_Y) * 0.60);

        const wLeft = rem * Math.max(0, Math.min(1, (splitX + 12 - x) / 24));
        const wRight = Math.max(0, rem - wLeft);

        if (wCore > 0.01) {
          coreData.data[idx] = r; coreData.data[idx + 1] = g; coreData.data[idx + 2] = b;
          coreData.data[idx + 3] = Math.round(alpha * wCore);
        }
        if (wLeft > 0.01) {
          leftData.data[idx] = r; leftData.data[idx + 1] = g; leftData.data[idx + 2] = b;
          leftData.data[idx + 3] = Math.round(alpha * wLeft);
        }
        if (wRight > 0.01) {
          rightData.data[idx] = r; rightData.data[idx + 1] = g; rightData.data[idx + 2] = b;
          rightData.data[idx + 3] = Math.round(alpha * wRight);
        }

        if ((x % 2 === 0) && (y % 2 === 0) && lum > 20) {
          let zone = 0;
          if (wLeft >= wRight && wLeft > wCore) zone = 1;
          else if (wRight > wCore) zone = 2;
          candidates.push({ x, y, r, g, b, lum, zone });
        }
      }
    }

    function makeLayerCanvas(imData) {
      const c = document.createElement('canvas');
      c.width = REF_W;
      c.height = REF_H;
      c.getContext('2d').putImageData(imData, 0, 0);
      return c;
    }

    wingLayers.coreBody = makeLayerCanvas(coreData);
    wingLayers.leftWingAll = makeLayerCanvas(leftData);
    wingLayers.rightWingAll = makeLayerCanvas(rightData);

    buildMultiColorFlockSpriteCaches();

    candidates.sort((a, b) => (b.lum * (0.4 + Math.random())) - (a.lum * (0.4 + Math.random())));
    const count = Math.min(5200, candidates.length);
    butterflyParticles.length = 0;

    for (let i = 0; i < count; i++) {
      const c = candidates[i];
      butterflyParticles.push({
        homeX: c.x,
        homeY: c.y,
        x: c.x + (Math.random() - 0.5) * 140,
        y: c.y + (Math.random() - 0.5) * 140,
        vx: 0,
        vy: 0,
        r: c.r,
        g: c.g,
        b: c.b,
        lum: c.lum,
        zone: c.zone,
        colorIdx: i % PAL_COUNT,
        size: c.lum > 220 ? (1.7 + Math.random() * 2.1) : (0.95 + Math.random() * 1.45),
        phase: Math.random() * Math.PI * 2,
        speed: 1.5 + Math.random() * 2.6,
        isFacet: Math.random() < 0.42
      });
    }

    state.crystalAssetsReady = true;
  }

  function createCrystalShard(randomLife, forceColorIdx) {
    // 32% ambient full-stage crystal prisms + 68% dense shimmering wing-stream prisms
    if (Math.random() < 0.32) {
      const size = 2.6 + Math.pow(Math.random(), 1.25) * 5.8;
      return {
        x: Math.random() * REF_W,
        y: Math.random() * REF_H,
        vx: (Math.random() - 0.45) * 0.55,
        vy: (Math.random() - 0.55) * 0.42,
        size,
        rotX: Math.random() * Math.PI * 2,
        rotY: Math.random() * Math.PI * 2,
        rotZ: Math.random() * Math.PI * 2,
        vRotX: (Math.random() - 0.5) * 0.06,
        vRotY: (Math.random() - 0.5) * 0.07,
        vRotZ: (Math.random() - 0.5) * 0.05,
        life: randomLife ? Math.random() : 0,
        maxLife: 0.9 + Math.random() * 0.9,
        tint: Math.random(),
        colorIdx: forceColorIdx !== undefined ? forceColorIdx : Math.floor(Math.random() * PAL_COUNT),
        hasTail: Math.random() < 0.30
      };
    }

    const zoneObj = SHARD_ZONES[Math.floor(Math.random() * SHARD_ZONES.length)];
    const t = Math.random();
    const baseX = zoneObj.xMin + t * (zoneObj.xMax - zoneObj.xMin) + (Math.random() - 0.5) * 44;
    const baseY = zoneObj.yMax - t * (zoneObj.yMax - zoneObj.yMin) + (Math.random() - 0.5) * 44;
    const transformed = state.crystalAssetsReady
      ? transformWingPoint(baseX, baseY, zoneObj.zone)
      : { x: baseX, y: baseY };
    const size = (0.44 + Math.random() * 1.1) * zoneObj.size;
    return {
      x: transformed.x,
      y: transformed.y,
      vx: zoneObj.vx * (0.65 + Math.random() * 1.15),
      vy: zoneObj.vy * (0.65 + Math.random() * 1.15),
      size,
      rotX: Math.random() * Math.PI * 2,
      rotY: Math.random() * Math.PI * 2,
      rotZ: Math.random() * Math.PI * 2,
      vRotX: (Math.random() - 0.5) * 0.06,
      vRotY: (Math.random() - 0.5) * 0.07,
      vRotZ: (Math.random() - 0.5) * 0.05,
      life: randomLife ? Math.random() : 0,
      maxLife: 0.75 + Math.random() * 0.7,
      tint: Math.random(),
      colorIdx: forceColorIdx !== undefined ? forceColorIdx : Math.floor(Math.random() * PAL_COUNT),
      hasTail: Math.random() < 0.40
    };
  }

  function syncCrystalShardPool() {
    const target = Math.max(70, Math.round(state.shardCount * 0.78));
    while (crystalShards.length < target) {
      crystalShards.push(createCrystalShard(true, crystalShards.length % PAL_COUNT));
    }
    if (crystalShards.length > target) {
      crystalShards.length = target;
    }
  }

  function initAmbientAndCrystalFlock() {
    bokehOrbs.length = 0;
    for (let i = 0; i < 210; i++) {
      const depth = Math.random();
      bokehOrbs.push({
        x: Math.random() * REF_W,
        y: Math.random() * REF_H,
        r: depth > 0.85 ? (4.0 + Math.random() * 6.5) : (0.7 + Math.random() * 2.1),
        vx: (Math.random() - 0.42) * 0.22,
        vy: (Math.random() - 0.58) * 0.18,
        alpha: 0.18 + Math.random() * 0.66,
        phase: Math.random() * Math.PI * 2,
        speed: 0.8 + Math.random() * 2.2,
        isBokeh: depth > 0.78,
        colorIdx: i % PAL_COUNT
      });
    }

    crystalShards.length = 0;
    syncCrystalShardPool();

    crystalFlock.length = 0;
    for (let i = 0; i < CRYSTAL_FLOCK_SPECS.length; i++) {
      const s = CRYSTAL_FLOCK_SPECS[i];
      const startZ = s.layer === 1 ? (0.06 + (i % 4) * 0.09) : (-0.34 + (i % 4) * 0.08);
      const initHeading = (i % 2 === 0 ? 0 : Math.PI) + (Math.random() - 0.5) * 0.45;
      const initSpeed = 100 + (i % 5) * 16;
      const initFacing = -Math.cos(initHeading);
      const b = {
        id: i,
        homeX: s.homeX,
        homeY: s.homeY,
        x: s.homeX,
        y: s.homeY,
        z: startZ,
        heading: initHeading,
        speed: initSpeed,
        vx: Math.cos(initHeading) * initSpeed,
        vy: Math.sin(initHeading) * initSpeed,
        vz: 0,
        scale: s.scale,
        depthScale: 1.0 + startZ * 0.40,
        depthAlpha: 0.72 + ((startZ + 0.42) / 0.84) * 0.30,
        baseRot: s.rot,
        rot: s.rot,
        facing: initFacing,
        alpha: s.alpha,
        layer: s.layer,
        colorIdx: s.colorIdx,
        flapPhase: (i * 1.37) % TWO_PI,
        glideBlend: 0,
        speedMul: s.speedMul,
        orbitPhase: i * 0.85,
        mode: 'cruise',
        modeTimer: 1.0 + (i % 5) * 0.52,
        wpX: s.homeX,
        wpY: s.homeY,
        wpZ: startZ,
        hoverTurnDir: i % 2 === 0 ? 1 : -1,
        arcBias: ((i % 2 === 0 ? 1 : -1) * 0.48),
        cruiseSpeed: 108 + (i % 5) * 18,
        wanderSeed: i * 1.97 + 0.4,
        dancePartner: null,
        danceTimer: 0
      };
      pickOrganicWaypoint(b, false);
      crystalFlock.push(b);
    }
  }

  function getThemeAccentColor(idx, theme) {
    if (state.themeKey === 'rainbow' || state.themeKey === 'prism') {
      return CRYSTAL_PALETTE[idx % PAL_COUNT];
    }
    const palette = theme.colors || [theme];
    const col = palette[idx % palette.length];
    const c2 = col.c2 || [col.r, col.g, col.b];
    return {
      rgb: [col.r, col.g, col.b],
      auraRgb: c2,
      primary: `rgb(${col.r}, ${col.g}, ${col.b})`
    };
  }

  function drawStarGlint(targetCtx, x, y, radius, spikes, alpha, rotation, pal) {
    if (alpha <= 0.02) return;
    targetCtx.save();
    targetCtx.translate(x, y);
    targetCtx.rotate(rotation);
    targetCtx.globalCompositeOperation = 'lighter';

    const grad = targetCtx.createRadialGradient(0, 0, 0, 0, 0, radius * 1.45);
    grad.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
    grad.addColorStop(0.22, `rgba(${pal.rgb[0]}, ${pal.rgb[1]}, ${pal.rgb[2]}, ${alpha * 0.78})`);
    grad.addColorStop(0.55, `rgba(${pal.auraRgb[0]}, ${pal.auraRgb[1]}, ${pal.auraRgb[2]}, ${alpha * 0.28})`);
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    targetCtx.fillStyle = grad;
    targetCtx.beginPath();
    targetCtx.arc(0, 0, radius * 1.45, 0, Math.PI * 2);
    targetCtx.fill();

    targetCtx.fillStyle = `rgba(255, 255, 255, ${Math.min(1, alpha * 1.2)})`;
    for (let i = 0; i < (spikes === 8 ? 4 : 2); i++) {
      const isDiagonal = i >= 2;
      const len = isDiagonal ? radius * 0.78 : radius * 1.65;
      const thick = isDiagonal ? Math.max(0.8, radius * 0.065) : Math.max(1.15, radius * 0.105);
      targetCtx.save();
      targetCtx.rotate((i * Math.PI) / 4);
      targetCtx.beginPath();
      targetCtx.moveTo(0, -len);
      targetCtx.quadraticCurveTo(thick, 0, 0, len);
      targetCtx.quadraticCurveTo(-thick, 0, 0, -len);
      targetCtx.closePath();
      targetCtx.fill();
      targetCtx.restore();
    }
    targetCtx.restore();
  }

  function drawThoraxCoreAndGodRays(targetCtx, time, theme, bloomMult) {
    targetCtx.save();
    targetCtx.globalCompositeOperation = 'lighter';

    const kCore = getCrystalKinematics(0, 0);
    const pulse = (0.85 + 0.18 * kCore.flapVal) * Math.min(1.3, bloomMult);
    const corePos = transformWingPoint(THORAX_X, THORAX_Y, 0);

    const rayAngles = [-0.52, -0.35, -0.18, 0.12, -2.35, -2.55];
    for (let i = 0; i < rayAngles.length; i++) {
      const pal = getThemeAccentColor(i, theme);
      const ang = rayAngles[i] + Math.sin(time * 1.1 + i) * 0.04 + kCore.rot;
      const len = (i < 4 ? 380 : 240) * (0.85 + 0.15 * Math.sin(time * 1.7 + i * 1.3)) * (state.hdrRays ? 1.18 : 1.0);
      const spread = state.hdrRays ? 0.072 : 0.055;

      targetCtx.save();
      targetCtx.translate(corePos.x, corePos.y);
      targetCtx.rotate(ang);
      const g = targetCtx.createLinearGradient(0, 0, len, 0);
      g.addColorStop(0, `rgba(255, 255, 255, ${Math.min(0.4, 0.15 * pulse * (state.hdrRays ? 1.35 : 1.0))})`);
      g.addColorStop(0.35, `rgba(${pal.rgb[0]}, ${pal.rgb[1]}, ${pal.rgb[2]}, ${0.08 * pulse})`);
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      targetCtx.fillStyle = g;
      targetCtx.beginPath();
      targetCtx.moveTo(0, 0);
      targetCtx.lineTo(len, -len * spread);
      targetCtx.lineTo(len, len * spread);
      targetCtx.closePath();
      targetCtx.fill();
      targetCtx.restore();
    }

    const cA = getThemeAccentColor(3, theme).rgb;
    const cB = getThemeAccentColor(1, theme).rgb;
    const cC = getThemeAccentColor(2, theme).rgb;
    const cD = getThemeAccentColor(4, theme).rgb;

    const streakW = 245 * pulse;
    const streakH = state.hdrRays ? 4.4 : 3.4;
    const anamorphicGrad = targetCtx.createLinearGradient(corePos.x - streakW, corePos.y, corePos.x + streakW, corePos.y);
    anamorphicGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    anamorphicGrad.addColorStop(0.18, `rgba(${cA[0]}, ${cA[1]}, ${cA[2]}, 0.44)`);
    anamorphicGrad.addColorStop(0.34, `rgba(${cB[0]}, ${cB[1]}, ${cB[2]}, 0.52)`);
    anamorphicGrad.addColorStop(0.5,  `rgba(255, 255, 255, ${Math.min(1, 0.96 * pulse)})`);
    anamorphicGrad.addColorStop(0.66, `rgba(${cC[0]}, ${cC[1]}, ${cC[2]}, 0.52)`);
    anamorphicGrad.addColorStop(0.82, `rgba(${cD[0]}, ${cD[1]}, ${cD[2]}, 0.44)`);
    anamorphicGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');

    targetCtx.fillStyle = anamorphicGrad;
    targetCtx.beginPath();
    targetCtx.ellipse(corePos.x, corePos.y, streakW, streakH, -0.08 + kCore.rot, 0, Math.PI * 2);
    targetCtx.fill();
    targetCtx.restore();
  }

  function drawSilkRibbons(targetCtx, time, theme) {
    targetCtx.save();
    targetCtx.globalCompositeOperation = 'lighter';

    const ribbons = [
      { sx: 338, sy: 359, cp1x: 419, cp1y: 325, cp2x: 510, cp2y: 369, ex: 661, ey: 317, w: 2.0, a: 0.62, spd: 1.8, off: 0.0, zEnd: 2, colorIdx: 0 },
      { sx: 341, sy: 357, cp1x: 435, cp1y: 338, cp2x: 530, cp2y: 379, ex: 701, ey: 303, w: 1.6, a: 0.52, spd: 2.2, off: 1.4, zEnd: 2, colorIdx: 1 },
      { sx: 340, sy: 361, cp1x: 407, cp1y: 385, cp2x: 478, cp2y: 415, ex: 558, ey: 438, w: 1.6, a: 0.52, spd: 2.1, off: 2.0, zEnd: 2, colorIdx: 2 },
      { sx: 335, sy: 361, cp1x: 306, cp1y: 377, cp2x: 282, cp2y: 393, ex: 260, ey: 404, w: 1.4, a: 0.48, spd: 2.3, off: 1.7, zEnd: 1, colorIdx: 3 },
      { sx: 344, sy: 353, cp1x: 447, cp1y: 293, cp2x: 542, cp2y: 277, ex: 732, ey: 174, w: 1.7, a: 0.48, spd: 1.5, off: 2.6, zEnd: 2, colorIdx: 4 },
      { sx: 346, sy: 351, cp1x: 463, cp1y: 260, cp2x: 578, cp2y: 216, ex: 764, ey: 127, w: 1.4, a: 0.44, spd: 1.7, off: 4.1, zEnd: 2, colorIdx: 5 },
      { sx: 335, sy: 355, cp1x: 280, cp1y: 296, cp2x: 225, cp2y: 248, ex: 164, ey: 169, w: 1.5, a: 0.48, spd: 2.0, off: 0.9, zEnd: 1, colorIdx: 6 },
      { sx: 336, sy: 349, cp1x: 325, cp1y: 307, cp2x: 321, cp2y: 282, ex: 309, ey: 261, w: 1.45, a: 0.80, spd: 2.4, off: 0.3, zEnd: 0, colorIdx: 3 },
      { sx: 341, sy: 347, cp1x: 344, cp1y: 304, cp2x: 352, cp2y: 277, ex: 367, ey: 258, w: 1.45, a: 0.80, spd: 2.4, off: 1.1, zEnd: 0, colorIdx: 2 }
    ];

    for (let idx = 0; idx < ribbons.length; idx++) {
      const r = ribbons[idx];
      const pal = getThemeAccentColor(r.colorIdx, theme);
      const wave1 = Math.sin(time * r.spd + r.off) * 7.5;
      const wave2 = Math.cos(time * (r.spd * 0.85) + r.off) * 9.5;

      const p0 = transformWingPoint(r.sx, r.sy, 0);
      const p1 = transformWingPoint(r.cp1x, r.cp1y + wave1, r.zEnd);
      const p2 = transformWingPoint(r.cp2x, r.cp2y + wave2, r.zEnd);
      const p3 = transformWingPoint(r.ex, r.ey + wave1 * 0.6, r.zEnd);

      const grad = targetCtx.createLinearGradient(p0.x, p0.y, p3.x, p3.y);
      grad.addColorStop(0, `rgba(255, 255, 255, ${Math.min(1, r.a * 1.25)})`);
      grad.addColorStop(0.45, `rgba(${pal.rgb[0]}, ${pal.rgb[1]}, ${pal.rgb[2]}, ${r.a})`);
      grad.addColorStop(0.8, `rgba(${pal.auraRgb[0]}, ${pal.auraRgb[1]}, ${pal.auraRgb[2]}, ${r.a * 0.45})`);
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

      targetCtx.strokeStyle = grad;
      targetCtx.lineWidth = r.w;
      targetCtx.beginPath();
      targetCtx.moveTo(p0.x, p0.y);
      targetCtx.bezierCurveTo(p1.x, p1.y, p2.x, p2.y, p3.x, p3.y);
      targetCtx.stroke();

      const tPulse = ((time * 0.48 + idx * 0.21) % 1.0);
      const mt = 1 - tPulse;
      const bx = mt*mt*mt*p0.x + 3*mt*mt*tPulse*p1.x + 3*mt*tPulse*tPulse*p2.x + tPulse*tPulse*tPulse*p3.x;
      const by = mt*mt*mt*p0.y + 3*mt*mt*tPulse*p1.y + 3*mt*tPulse*tPulse*p2.y + tPulse*tPulse*tPulse*p3.y;
      const pulseAlpha = Math.sin(tPulse * Math.PI) * r.a * 1.35;

      const pg = targetCtx.createRadialGradient(bx, by, 0, bx, by, 9);
      pg.addColorStop(0, `rgba(255, 255, 255, ${Math.min(1, pulseAlpha)})`);
      pg.addColorStop(0.4, `rgba(${pal.rgb[0]}, ${pal.rgb[1]}, ${pal.rgb[2]}, ${pulseAlpha * 0.6})`);
      pg.addColorStop(1, 'rgba(0, 0, 0, 0)');
      targetCtx.fillStyle = pg;
      targetCtx.beginPath();
      targetCtx.arc(bx, by, 9, 0, Math.PI * 2);
      targetCtx.fill();
    }
    targetCtx.restore();
  }

  function drawCrystalButterflyFlock(targetCtx, time, targetLayer, theme, bloomMult) {
    if (!state.crystalAssetsReady || !flockSpritesByColor.length) return;
    const maxCount = Math.min(state.crystalFlockCount, crystalFlock.length);
    if (maxCount <= 0) return;

    const layerMembers = [];
    for (let i = 0; i < maxCount; i++) {
      const m = crystalFlock[i];
      if (m.layer === targetLayer && !m.shattered) layerMembers.push(m);
    }
    if (!layerMembers.length) return;
    layerMembers.sort((a, b) => (a.z || 0) - (b.z || 0));

    targetCtx.save();
    targetCtx.globalCompositeOperation = 'lighter';

    for (let i = 0; i < layerMembers.length; i++) {
      const b = layerMembers[i];
      const reformVis = b.reformAlpha !== undefined ? b.reformAlpha : 1.0;
      if (reformVis <= 0.01) continue;

      const normPhase = ((b.flapPhase % TWO_PI) + TWO_PI) % TWO_PI;
      const frameIdx = state.wingFlap
        ? (Math.floor((normPhase / TWO_PI) * NUM_SPRITE_FRAMES) % NUM_SPRITE_FRAMES)
        : 4;
      const sprite = flockSpritesByColor[b.colorIdx % PAL_COUNT][frameIdx];

      const glide = b.glideBlend || 0;
      const wave = state.wingFlap ? Math.sin(b.flapPhase) * (1 - glide * 0.72) : 0;
      const effScale = b.scale * (b.depthScale || 1.0) * (0.75 + 0.25 * reformVis);
      const bobY = -wave * 10 * effScale;
      const drawScale = effScale * ((REF_W + 160) / SPRITE_W);
      const anchorX = SPRITE_W * 0.36;
      const anchorY = SPRITE_H * 0.62;
      const rawFacing = b.facing !== undefined ? b.facing : 1;
      const absFacing = Math.abs(rawFacing);
      const flipX = (rawFacing >= 0 ? 1 : -1) * Math.max(0.14, Math.pow(absFacing, 0.55));

      targetCtx.save();
      targetCtx.globalAlpha = Math.min(1, b.alpha * (b.depthAlpha || 1.0) * reformVis * bloomMult * (state.sceneMode === 'combined' ? 0.85 : 1.0));
      targetCtx.translate(b.x, b.y + bobY);
      targetCtx.rotate(b.rot);
      targetCtx.scale(flipX * drawScale, drawScale);
      targetCtx.drawImage(sprite, -anchorX, -anchorY);
      targetCtx.restore();

      if (targetLayer === 1 && effScale >= 0.32) {
        const pulse = 0.5 + 0.5 * Math.sin(time * 3.2 + b.id);
        const pal = getThemeAccentColor(b.colorIdx, theme);
        drawStarGlint(targetCtx, b.x, b.y + bobY, 12 * effScale * (0.8 + 0.4 * pulse), 8, 0.50 * b.alpha * (b.depthAlpha || 1) * reformVis, time * 0.4 + b.id, pal);
      }
    }
    targetCtx.restore();
  }

  function drawCrystalWingsWithCaustics(targetCtx, time, theme, bloomMult) {
    if (!state.crystalAssetsReady || state.shattered) return;

    const kMain = getCrystalKinematics(2, 0.4);
    const downstrokeFlash = Math.max(0, kMain.flapVal) * 0.18;

    wingStageCtx.clearRect(0, 0, wingStageCanvas.width, wingStageCanvas.height);
    wingStageCtx.save();
    wingStageCtx.translate(STAGE_PAD, STAGE_PAD);

    drawDeformedWingLayer(wingStageCtx, wingLayers.leftWingAll, 1, 0, 380, 24);
    drawDeformedWingLayer(wingStageCtx, wingLayers.rightWingAll, 2, 310, 1024, 34);

    const kCore = getCrystalKinematics(0, 0);
    wingStageCtx.save();
    wingStageCtx.translate(THORAX_X + kCore.offsetX, THORAX_Y + kCore.offsetY);
    wingStageCtx.rotate(kCore.rot);
    wingStageCtx.scale(kCore.scaleX, kCore.scaleY);
    wingStageCtx.translate(-THORAX_X, -THORAX_Y);
    wingStageCtx.drawImage(wingLayers.coreBody, 0, 0);
    wingStageCtx.restore();

    wingStageCtx.globalCompositeOperation = 'source-atop';
    const causticPos = ((time * 0.42 + (kMain.flapVal + 1) * 0.25) % 1.4) - 0.2;
    const cx0 = 80 + causticPos * 880 + kMain.offsetX;
    const cy0 = 420 - causticPos * 320 + kMain.offsetY;
    const causticGrad = wingStageCtx.createLinearGradient(cx0 - 155, cy0 + 95, cx0 + 155, cy0 - 95);
    causticGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
    causticGrad.addColorStop(0.5, `rgba(255, 255, 255, ${0.34 + downstrokeFlash})`);
    causticGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    wingStageCtx.fillStyle = causticGrad;
    wingStageCtx.fillRect(-STAGE_PAD, -STAGE_PAD, wingStageCanvas.width, wingStageCanvas.height);
    wingStageCtx.restore();

    const dynamicCycle = theme.crystalHueShift === null || theme.crystalHueShift === undefined;
    const heroHue = dynamicCycle ? ((time * 28) % 360) : theme.crystalHueShift;
    const bloomHue = dynamicCycle ? ((heroHue + 72) % 360) : ((heroHue + 18) % 360);
    const sat = theme.crystalSat !== undefined ? theme.crystalSat : 142;

    targetCtx.save();
    targetCtx.globalCompositeOperation = 'lighter';
    targetCtx.filter = `hue-rotate(${Math.round(bloomHue)}deg) saturate(${Math.min(200, sat + 15)}%) blur(${state.hdrRays ? 20 : 15}px)`;
    targetCtx.globalAlpha = Math.min(1, (0.54 + downstrokeFlash) * bloomMult * (state.hdrRays ? 1.2 : 1.0));
    targetCtx.drawImage(wingStageCanvas, -STAGE_PAD, -STAGE_PAD);
    targetCtx.restore();

    targetCtx.save();
    targetCtx.globalCompositeOperation = 'lighter';
    targetCtx.filter = `hue-rotate(${Math.round(heroHue)}deg) saturate(${sat}%)`;
    targetCtx.globalAlpha = Math.min(1, 0.96 * bloomMult);
    targetCtx.drawImage(wingStageCanvas, -STAGE_PAD, -STAGE_PAD);
    targetCtx.restore();
  }

  function drawCrystalParticles(targetCtx, time, dt, theme) {
    if (!butterflyParticles.length) return;

    targetCtx.save();
    targetCtx.globalCompositeOperation = 'lighter';

    if (state.shattered && meteorEvent.phase === 'countdown') {
      state.shatterTimer -= dt;
      if (state.shatterTimer <= 0) {
        state.shattered = false;
      }
    }

    const coreNow = transformWingPoint(THORAX_X, THORAX_Y, 0);

    for (let i = 0; i < butterflyParticles.length; i++) {
      const p = butterflyParticles[i];
      const target = transformWingPoint(p.homeX, p.homeY, p.zone);

      if (state.shattered) {
        const dx = p.x - coreNow.x;
        const dy = p.y - coreNow.y;
        const dist = Math.max(15, Math.hypot(dx, dy));
        p.vx += (dx / dist) * 0.24 - (dy / dist) * 0.38 + (Math.random() - 0.5) * 0.32;
        p.vy += (dy / dist) * 0.24 + (dx / dist) * 0.38 - 0.08 + (Math.random() - 0.5) * 0.32;
        p.vx *= 0.95;
        p.vy *= 0.95;
        p.x += p.vx;
        p.y += p.vy;
      } else {
        const springX = (target.x - p.x) * 0.26;
        const springY = (target.y - p.y) * 0.26;
        p.vx = (p.vx + springX) * 0.62;
        p.vy = (p.vy + springY) * 0.62;

        if (state.pointerActive) {
          const mdx = p.x - state.normMouseX;
          const mdy = p.y - state.normMouseY;
          const mDist = Math.hypot(mdx, mdy);
          if (mDist < 80 && mDist > 0.1) {
            const force = (1 - mDist / 80) * 2.4;
            p.vx += (mdx / mDist) * force;
            p.vy += (mdy / mDist) * force;
          }
        }

        p.x += p.vx + Math.sin(time * p.speed + p.phase) * 0.22;
        p.y += p.vy + Math.cos(time * p.speed + p.phase) * 0.22;
      }

      const twinkle = 0.52 + 0.48 * Math.sin(time * p.speed + p.phase);
      const alpha = state.shattered
        ? Math.min(1, (p.lum / 255) * twinkle * 1.2)
        : Math.min(0.85, (p.lum / 255) * twinkle * 0.62);

      const pal = getThemeAccentColor(p.colorIdx, theme);
      const lumNorm = p.lum / 255;
      const whiteBoost = lumNorm > 0.82 ? 95 : 0;
      const r = Math.min(255, Math.round(pal.rgb[0] * lumNorm + whiteBoost));
      const g = Math.min(255, Math.round(pal.rgb[1] * lumNorm + whiteBoost));
      const b = Math.min(255, Math.round(pal.rgb[2] * lumNorm + whiteBoost));

      targetCtx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha})`;
      const sz = p.size * (state.shattered ? 1.4 : 1.05);

      if (p.isFacet) {
        targetCtx.beginPath();
        targetCtx.moveTo(p.x, p.y - sz * 1.45);
        targetCtx.lineTo(p.x + sz * 1.25, p.y + sz);
        targetCtx.lineTo(p.x - sz * 1.25, p.y + sz * 0.8);
        targetCtx.closePath();
        targetCtx.fill();
      } else {
        targetCtx.fillRect(p.x - sz * 0.5, p.y - sz * 0.5, sz, sz);
      }
    }
    targetCtx.restore();
  }

  function drawCrystalShards3D(targetCtx, theme, speedMult) {
    targetCtx.save();
    targetCtx.globalCompositeOperation = 'lighter';

    for (let i = 0; i < crystalShards.length; i++) {
      const s = crystalShards[i];
      s.life += 0.0046 * speedMult;
      if (s.life >= s.maxLife) {
        crystalShards[i] = createCrystalShard(false, i % PAL_COUNT);
        continue;
      }

      s.x += s.vx * speedMult;
      s.y += s.vy * speedMult;
      s.rotX += s.vRotX * speedMult;
      s.rotY += s.vRotY * speedMult;
      s.rotZ += s.vRotZ * speedMult;

      const progress = s.life / s.maxLife;
      const fade = Math.sin(progress * Math.PI);
      const specular = Math.pow(Math.abs(Math.cos(s.rotX) * Math.sin(s.rotY)), 2.0);
      const alpha = Math.min(1, fade * (0.38 + specular * 0.88));
      if (alpha <= 0.03) continue;

      const pal = getThemeAccentColor(s.colorIdx, theme);

      if (s.hasTail) {
        const tailLen = 16 * fade;
        const tg = targetCtx.createLinearGradient(s.x, s.y, s.x - s.vx * tailLen, s.y - s.vy * tailLen);
        tg.addColorStop(0, `rgba(${pal.rgb[0]}, ${pal.rgb[1]}, ${pal.rgb[2]}, ${alpha * 0.45})`);
        tg.addColorStop(1, 'rgba(0, 0, 0, 0)');
        targetCtx.strokeStyle = tg;
        targetCtx.lineWidth = Math.max(0.8, s.size * 0.22);
        targetCtx.beginPath();
        targetCtx.moveTo(s.x, s.y);
        targetCtx.lineTo(s.x - s.vx * tailLen, s.y - s.vy * tailLen);
        targetCtx.stroke();
      }

      targetCtx.save();
      targetCtx.translate(s.x, s.y);
      targetCtx.rotate(s.rotZ);
      const projX = Math.max(0.2, Math.abs(Math.cos(s.rotY)));
      const projY = Math.max(0.2, Math.abs(Math.sin(s.rotX)));
      targetCtx.scale(projX, projY);

      const r = s.size;
      targetCtx.beginPath();
      targetCtx.moveTo(0, -r * 1.35);
      targetCtx.lineTo(r * 1.0, r * 0.85);
      targetCtx.lineTo(0, r * 0.35);
      targetCtx.closePath();
      targetCtx.fillStyle = (specular > 0.48 || s.tint < 0.45)
        ? `rgba(255, 255, 255, ${alpha})`
        : `rgba(${pal.rgb[0]}, ${pal.rgb[1]}, ${pal.rgb[2]}, ${alpha})`;
      targetCtx.fill();

      targetCtx.beginPath();
      targetCtx.moveTo(0, -r * 1.35);
      targetCtx.lineTo(0, r * 0.35);
      targetCtx.lineTo(-r * 0.92, r * 0.72);
      targetCtx.closePath();
      targetCtx.fillStyle = `rgba(${pal.auraRgb[0]}, ${pal.auraRgb[1]}, ${pal.auraRgb[2]}, ${alpha * 0.72})`;
      targetCtx.fill();

      targetCtx.strokeStyle = `rgba(255, 255, 255, ${Math.min(1, alpha * 1.25)})`;
      targetCtx.lineWidth = 0.75;
      targetCtx.beginPath();
      targetCtx.moveTo(0, -r * 1.35);
      targetCtx.lineTo(r * 1.0, r * 0.85);
      targetCtx.lineTo(-r * 0.92, r * 0.72);
      targetCtx.closePath();
      targetCtx.stroke();
      targetCtx.restore();
    }
    targetCtx.restore();
  }

  // =========================================================================
  // 7. SHARED INTERACTION HELPERS
  // =========================================================================
  function spawnTrailAt(sceneX, sceneY, count) {
    for (let i = 0; i < count; i++) {
      trailSparks.push({
        x: sceneX + (Math.random() - 0.5) * 18,
        y: sceneY + (Math.random() - 0.5) * 18,
        vx: (Math.random() - 0.5) * 2.4,
        vy: (Math.random() - 0.72) * 2.4,
        size: 2.2 + Math.random() * 4.5,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.14,
        life: 0.78 + Math.random() * 0.25,
        colorIdx: Math.floor(Math.random() * PAL_COUNT),
        isWhite: Math.random() < 0.5
      });
    }
    if (trailSparks.length > 200) {
      trailSparks.splice(0, trailSparks.length - 200);
    }
  }

  function triggerCrystalBurst(sceneX, sceneY, count = 28) {
    playCrystalChime(1.08);
    spawnTrailAt(sceneX, sceneY, Math.min(20, count));
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 25 + Math.random() * 85;
      const s = createTriShard(true, sceneX, sceneY);
      s.vx = Math.cos(ang) * spd;
      s.vy = Math.sin(ang) * spd;
      s.life = 0.02;
      if (triShards.length < 720) triShards.push(s);
      else triShards[i % triShards.length] = s;
    }
  }

  // =========================================================================
  // 7B. SHOOTING STAR & FULL-FLOCK CRYSTAL SHATTER ENGINE (5s Cinematic Event)
  // =========================================================================
  const meteorEvent = {
    phase: 'countdown', // 'countdown' | 'streaking' | 'aftermath' | 'reforming'
    timer: 5.0,
    elapsed: 0,
    transitDuration: 1.05,
    sweepExtra: 0.85,
    aftermathDuration: 4.8,
    reformDuration: 1.85,
    nextCycleDelay: 18.0,
    flipDirection: false,
    startX: 1090, startY: 34,
    ctrlX: 500,   ctrlY: 228,
    endX: -165,   endY: 486,
    headX: 1090,  headY: 34,
    dirX: -0.94,  dirY: 0.34,
    heroShatteredByMeteor: false,
    rippleCooldown: 0,
    trailPts: [],
    shockRipples: [],
    meteorSparks: [],
    shatterFlashes: []
  };

  const shatteredShards = [];

  function sampleMeteorPoint(u) {
    const t = Math.max(0, Math.min(1, u));
    const mt = 1 - t;
    return {
      x: mt * mt * meteorEvent.startX + 2 * mt * t * meteorEvent.ctrlX + t * t * meteorEvent.endX,
      y: mt * mt * meteorEvent.startY + 2 * mt * t * meteorEvent.ctrlY + t * t * meteorEvent.endY
    };
  }

  function projectOntoMeteorPath(px, py) {
    const ax = meteorEvent.startX;
    const ay = meteorEvent.startY;
    const bx = meteorEvent.endX;
    const by = meteorEvent.endY;
    const vx = bx - ax;
    const vy = by - ay;
    const lenSq = vx * vx + vy * vy || 1;
    const u = Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / lenSq));
    const pt = sampleMeteorPoint(u);
    const dx = px - pt.x;
    const dy = py - pt.y;
    const perpDist = Math.hypot(dx, dy);
    const nx = perpDist > 0.01 ? dx / perpDist : -meteorEvent.dirY;
    const ny = perpDist > 0.01 ? dy / perpDist : meteorEvent.dirX;
    return { u, perpDist, nx, ny };
  }

  function spawnCrystalPrismShards(cx, cy, spreadX, spreadY, count, pal, host, isHeroShard, pushNx, pushNy, sizeBoost) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * TWO_PI;
      const rad = Math.pow(Math.random(), 0.72);
      const sx = cx + Math.cos(ang) * spreadX * rad;
      const sy = cy + Math.sin(ang) * spreadY * rad;

      const burstSpd = 32 + Math.random() * 145;
      const wakePush = 58 + Math.random() * 125;
      const shockPush = 45 + Math.random() * 115;

      shatteredShards.push({
        x: sx,
        y: sy,
        homeX: sx,
        homeY: sy,
        host,
        isHeroShard,
        vx: Math.cos(ang) * burstSpd + meteorEvent.dirX * wakePush + pushNx * shockPush,
        vy: Math.sin(ang) * burstSpd + meteorEvent.dirY * wakePush + pushNy * shockPush - 14,
        size: (1.5 + Math.pow(Math.random(), 1.45) * 6.8) * sizeBoost,
        rotX: Math.random() * TWO_PI,
        rotY: Math.random() * TWO_PI,
        rotZ: Math.random() * TWO_PI,
        vRotX: (Math.random() - 0.5) * 5.4,
        vRotY: (Math.random() - 0.5) * 5.8,
        vRotZ: (Math.random() - 0.5) * 4.8,
        shape: i % 3,
        rgb: pal.rgb,
        auraRgb: pal.auraRgb,
        twinklePhase: Math.random() * TWO_PI,
        alpha: 0.76 + Math.random() * 0.24,
        reformDelay: Math.random() * 0.32
      });
    }
  }

  function shatterFlockButterflyByMeteor(b, isCrystal, theme, proj) {
    if (b.shattered) return;
    b.shattered = true;
    b.reformAlpha = 0;

    let pal;
    if (isCrystal) {
      pal = getThemeAccentColor(b.colorIdx, theme);
    } else {
      const palette = theme.colors || [theme];
      const col = palette[b.index % palette.length];
      const c2 = col.c2 || [col.r, col.g, col.b];
      pal = { rgb: [col.r, col.g, col.b], auraRgb: c2 };
    }

    const densityMult = Math.max(0.55, Math.min(1.65, state.shardCount / 340));
    const effScale = b.scale * (b.depthScale || 1.0);
    const count = Math.round((54 + effScale * 135) * densityMult);
    const spread = 28 + effScale * 105;
    spawnCrystalPrismShards(b.x, b.y, spread, spread * 0.78, count, pal, b, false, proj.nx, proj.ny, 0.65 + effScale * 0.95);

    meteorEvent.shatterFlashes.push({
      x: b.x,
      y: b.y,
      r: 22 + effScale * 52,
      life: 1.0,
      rgb: pal.rgb,
      auraRgb: pal.auraRgb
    });
    playGlassShatterChime();
  }

  function shatterHeroCrystalByMeteor(theme, proj) {
    if (meteorEvent.heroShatteredByMeteor) return;
    meteorEvent.heroShatteredByMeteor = true;
    state.shattered = true;
    state.shatterTimer = 99;

    const coreNow = transformWingPoint(THORAX_X, THORAX_Y, 0);

    // Blast all 5,200 Hero wing particles dynamically with the shooting star's shockwave!
    for (let i = 0; i < butterflyParticles.length; i++) {
      const p = butterflyParticles[i];
      const dx = p.x - coreNow.x;
      const dy = p.y - coreNow.y;
      const dist = Math.max(12, Math.hypot(dx, dy));
      const spd = 2.8 + Math.random() * 6.5;
      p.vx = (dx / dist) * spd + meteorEvent.dirX * (3.2 + Math.random() * 3.8) + proj.nx * (1.8 + Math.random() * 2.5);
      p.vy = (dy / dist) * spd + meteorEvent.dirY * (3.2 + Math.random() * 3.8) + proj.ny * (1.8 + Math.random() * 2.5);
    }

    // Spawn ~260 dense dazzling 3D crystal prism shards across the giant Hero butterfly's entire wingspan
    const densityMult = Math.max(0.6, Math.min(1.5, state.shardCount / 340));
    const perAnchor = Math.round(26 * densityMult);
    const heroAnchors = [
      { x: 185, y: 175, z: 1, c: 0 },
      { x: 255, y: 245, z: 1, c: 2 },
      { x: 285, y: 365, z: 1, c: 5 },
      { x: 338, y: 359, z: 0, c: 1 },
      { x: 445, y: 335, z: 2, c: 3 },
      { x: 545, y: 270, z: 2, c: 4 },
      { x: 635, y: 195, z: 2, c: 0 },
      { x: 755, y: 165, z: 2, c: 6 },
      { x: 780, y: 245, z: 2, c: 2 },
      { x: 515, y: 410, z: 2, c: 5 }
    ];
    for (let k = 0; k < heroAnchors.length; k++) {
      const ha = heroAnchors[k];
      const pt = transformWingPoint(ha.x, ha.y, ha.z);
      const pal = getThemeAccentColor(ha.c, theme);
      spawnCrystalPrismShards(pt.x, pt.y, 72, 54, perAnchor, pal, null, true, proj.nx, proj.ny, 1.18);
      meteorEvent.shatterFlashes.push({
        x: pt.x,
        y: pt.y,
        r: k === 3 ? 68 : 34,
        life: 1.0,
        rgb: pal.rgb,
        auraRgb: pal.auraRgb
      });
    }
    playGlassShatterChime();
  }

  function enterCrystalUniverseFromShatter() {
    meteorEvent.phase = 'universe';
    meteorEvent.elapsed = 0;
    if (universe) {
      const pts = [];
      for (let i = 0; i < shatteredShards.length; i++) {
        const s = shatteredShards[i];
        pts.push({
          x: (stageOffsetX + s.x * stageScale) / dpr,
          y: (stageOffsetY + s.y * stageScale) / dpr,
          size: (s.size * stageScale) / dpr
        });
      }
      universe.seedFromScreenPoints(pts);
    }
    canvas.classList.add('universe-grab');
  }

  function replayFullSequence() {
    treeConvergeStarted = false;
    storyCompleteFired = false;
    meteorEvent.phase = 'countdown';
    meteorEvent.timer = 5.0;
    meteorEvent.elapsed = 0;
    meteorEvent.heroShatteredByMeteor = false;
    meteorEvent.trailPts.length = 0;
    meteorEvent.shockRipples.length = 0;
    meteorEvent.meteorSparks.length = 0;
    meteorEvent.shatterFlashes.length = 0;
    shatteredShards.length = 0;
    state.shattered = false;
    universeFade = 0;
    butterflyRemnantFade = 1;
    canvas.classList.remove('universe-grab');
    for (const b of crystalFlock) { b.shattered = false; b.reformAlpha = 1.0; }
    for (const b of lightFlock) { b.shattered = false; b.reformAlpha = 1.0; }
    if (state.sceneMode === 'universe') {
      if (universe) universe.restartSequence();
      universeFade = 1;
      butterflyRemnantFade = 0;
      canvas.classList.add('universe-grab');
    } else if (state.sceneMode !== 'crystal') {
      syncTriShardPool();
    }
  }

  function launchShootingStar() {
    if (state.sceneMode === 'universe') {
      state.sceneMode = 'combined';
    }
    meteorEvent.phase = 'streaking';
    meteorEvent.elapsed = 0;
    meteorEvent.heroShatteredByMeteor = false;
    meteorEvent.rippleCooldown = 0;
    meteorEvent.trailPts.length = 0;
    meteorEvent.shockRipples.length = 0;
    meteorEvent.meteorSparks.length = 0;
    meteorEvent.shatterFlashes.length = 0;
    shatteredShards.length = 0;
    universeFade = 0;
    butterflyRemnantFade = 1;
    canvas.classList.remove('universe-grab');

    // Ensure every butterfly starts intact right as the meteor appears
    state.shattered = false;
    for (const b of crystalFlock) { b.shattered = false; b.reformAlpha = 1.0; }
    for (const b of lightFlock) { b.shattered = false; b.reformAlpha = 1.0; }

    if (!meteorEvent.flipDirection) {
      meteorEvent.startX = 1090; meteorEvent.startY = 34;
      meteorEvent.ctrlX = 505;   meteorEvent.ctrlY = 230;
      meteorEvent.endX = -165;   meteorEvent.endY = 486;
    } else {
      meteorEvent.startX = -70;  meteorEvent.startY = 46;
      meteorEvent.ctrlX = 520;   meteorEvent.ctrlY = 235;
      meteorEvent.endX = 1190;   meteorEvent.endY = 482;
    }

    const dx = meteorEvent.endX - meteorEvent.startX;
    const dy = meteorEvent.endY - meteorEvent.startY;
    const len = Math.hypot(dx, dy) || 1;
    meteorEvent.dirX = dx / len;
    meteorEvent.dirY = dy / len;
    meteorEvent.headX = meteorEvent.startX;
    meteorEvent.headY = meteorEvent.startY;

    playMeteorWhoosh();
  }

  function updateMeteorAndShatter(rawDt, dt, time, theme) {
    const hasCrystal = state.sceneMode === 'combined' || state.sceneMode === 'crystal';
    const hasLight = state.sceneMode === 'combined' || state.sceneMode === 'light';

    // 1. Update visual sub-effects (lingering comet wake, ripples, sparks, shatter flashes)
    for (let i = meteorEvent.trailPts.length - 1; i >= 0; i--) {
      const tp = meteorEvent.trailPts[i];
      tp.life -= rawDt;
      if (tp.life <= 0) meteorEvent.trailPts.splice(i, 1);
    }

    for (let i = meteorEvent.shockRipples.length - 1; i >= 0; i--) {
      const rp = meteorEvent.shockRipples[i];
      rp.life -= rawDt;
      rp.r += rp.speed * rawDt;
      if (rp.life <= 0) meteorEvent.shockRipples.splice(i, 1);
    }

    for (let i = meteorEvent.meteorSparks.length - 1; i >= 0; i--) {
      const sp = meteorEvent.meteorSparks[i];
      sp.x += sp.vx * rawDt;
      sp.y += sp.vy * rawDt;
      sp.vx *= Math.pow(0.28, rawDt);
      sp.vy *= Math.pow(0.28, rawDt);
      sp.life -= rawDt;
      if (sp.life <= 0) meteorEvent.meteorSparks.splice(i, 1);
    }

    for (let i = meteorEvent.shatterFlashes.length - 1; i >= 0; i--) {
      const fl = meteorEvent.shatterFlashes[i];
      fl.life -= rawDt * 2.2;
      fl.r += rawDt * 45;
      if (fl.life <= 0) meteorEvent.shatterFlashes.splice(i, 1);
    }

    // 2. Phase state machine
    if (meteorEvent.phase === 'countdown') {
      meteorEvent.timer -= rawDt;
      if (meteorEvent.timer <= 0) {
        launchShootingStar();
      }
    } else if (meteorEvent.phase === 'streaking') {
      meteorEvent.elapsed += rawDt;
      const uRaw = meteorEvent.elapsed / meteorEvent.transitDuration;

      if (uRaw <= 1.0) {
        const prevX = meteorEvent.headX;
        const prevY = meteorEvent.headY;
        const pt = sampleMeteorPoint(uRaw);
        meteorEvent.headX = pt.x;
        meteorEvent.headY = pt.y;

        const segDx = pt.x - prevX;
        const segDy = pt.y - prevY;
        const segLen = Math.hypot(segDx, segDy);
        if (segLen > 0.5) {
          meteorEvent.dirX = segDx / segLen;
          meteorEvent.dirY = segDy / segLen;
        }

        // Dense luminous comet trail ("dư âm sao băng")
        const subSteps = Math.max(1, Math.min(8, Math.ceil(segLen / 12)));
        for (let s = 1; s <= subSteps; s++) {
          const f = s / subSteps;
          const ix = prevX + segDx * f;
          const iy = prevY + segDy * f;
          meteorEvent.trailPts.push({
            x: ix,
            y: iy,
            life: 2.6,
            maxLife: 2.6,
            width: 9 + (1 - uRaw) * 5
          });
        }

        // Dense sparkling star embers & micro-crystals shedding off the shooting star
        for (let s = 0; s < 18; s++) {
          const spread = (Math.random() - 0.5) * 1.55;
          const ang = Math.atan2(-meteorEvent.dirY, -meteorEvent.dirX) + spread;
          const spd = 40 + Math.random() * 215;
          meteorEvent.meteorSparks.push({
            x: pt.x + (Math.random() - 0.5) * 18,
            y: pt.y + (Math.random() - 0.5) * 18,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            r: 0.9 + Math.random() * 2.8,
            life: 0.85 + Math.random() * 1.35,
            maxLife: 2.2,
            colorIdx: Math.floor(Math.random() * PAL_COUNT)
          });
        }

        // Periodic expanding shockwave rings ("dư âm") radiating off the meteor wake
        meteorEvent.rippleCooldown -= rawDt;
        if (meteorEvent.rippleCooldown <= 0 && pt.x > -40 && pt.x < REF_W + 40) {
          meteorEvent.rippleCooldown = 0.085;
          meteorEvent.shockRipples.push({
            x: pt.x,
            y: pt.y,
            r: 12,
            speed: 440 + Math.random() * 110,
            life: 1.15,
            maxLife: 1.15,
            colorIdx: Math.floor(Math.random() * PAL_COUNT)
          });
        }
      }

      // Progressive shockwave shatter check across ALL butterflies
      const waveSpeed = 640;
      const forceAll = meteorEvent.elapsed >= meteorEvent.transitDuration + meteorEvent.sweepExtra - 0.06;

      if (hasCrystal && !meteorEvent.heroShatteredByMeteor) {
        const coreNow = transformWingPoint(THORAX_X, THORAX_Y, 0);
        const heroProj = projectOntoMeteorPath(coreNow.x + 85, coreNow.y - 45);
        const sincePass = meteorEvent.elapsed - heroProj.u * meteorEvent.transitDuration;
        if (forceAll || (sincePass >= 0.03 && sincePass * waveSpeed >= heroProj.perpDist)) {
          shatterHeroCrystalByMeteor(theme, heroProj);
        }
      }

      if (hasCrystal) {
        const maxC = Math.min(state.crystalFlockCount, crystalFlock.length);
        for (let i = 0; i < maxC; i++) {
          const b = crystalFlock[i];
          if (b.shattered) continue;
          const proj = projectOntoMeteorPath(b.x, b.y);
          const sincePass = meteorEvent.elapsed - proj.u * meteorEvent.transitDuration;
          if (forceAll || (sincePass >= 0.02 && sincePass * waveSpeed >= proj.perpDist)) {
            shatterFlockButterflyByMeteor(b, true, theme, proj);
          }
        }
      }

      if (hasLight) {
        for (let i = 0; i < lightFlock.length; i++) {
          const b = lightFlock[i];
          if (b.shattered) continue;
          const proj = projectOntoMeteorPath(b.x, b.y);
          const sincePass = meteorEvent.elapsed - proj.u * meteorEvent.transitDuration;
          if (forceAll || (sincePass >= 0.02 && sincePass * waveSpeed >= proj.perpDist)) {
            shatterFlockButterflyByMeteor(b, false, theme, proj);
          }
        }
      }

      if (meteorEvent.elapsed >= meteorEvent.transitDuration + meteorEvent.sweepExtra) {
        meteorEvent.phase = 'aftermath';
        meteorEvent.elapsed = 0;
      }
    } else if (meteorEvent.phase === 'aftermath') {
      meteorEvent.elapsed += rawDt;
      if (state.sceneMode === 'combined' && universe) {
        // Gently bring in the deep cosmic background while shattered butterfly shards float, then bloom into Crystal Universe "T"
        const bridgeDur = 1.35;
        universeFade = Math.min(0.75, (meteorEvent.elapsed / bridgeDur) * 0.75);
        if (meteorEvent.elapsed >= bridgeDur) {
          enterCrystalUniverseFromShatter();
        }
      } else if (meteorEvent.elapsed >= meteorEvent.aftermathDuration) {
        meteorEvent.phase = 'reforming';
        meteorEvent.elapsed = 0;
        state.shattered = false; // Begin reforming the Hero Crystal Butterfly
        playCrystalChime(0.88);
      }
    } else if (meteorEvent.phase === 'universe') {
      meteorEvent.elapsed += rawDt;
      universeFade = Math.min(1.0, universeFade + rawDt * 1.4);
      butterflyRemnantFade = Math.max(0.0, butterflyRemnantFade - rawDt * 0.85);
      if (butterflyRemnantFade <= 0.01 && shatteredShards.length > 0) {
        shatteredShards.length = 0;
      }
      if (storyAutoAdvance && state.sceneMode === 'combined' && universe) {
        if (!treeConvergeStarted && universe.state.seqElapsed >= universe.SEQ_TREE_CONVERGE_START) {
          treeConvergeStarted = true;
          canvas.classList.remove('universe-grab');
          if (hooks.onTreeConvergeStart) {
            hooks.onTreeConvergeStart(universe.state.projectedLetter || 'T');
          }
        }
        if (!storyCompleteFired && universe.getTreeConvergeProgress() >= 1.0) {
          storyCompleteFired = true;
          if (hooks.onStoryComplete) {
            hooks.onStoryComplete(universe.state.projectedLetter || 'T');
          }
        }
      }
    } else if (meteorEvent.phase === 'reforming') {
      meteorEvent.elapsed += rawDt;
      const p = Math.min(1, meteorEvent.elapsed / meteorEvent.reformDuration);

      // Smoothly rematerialize flock butterflies in the second half of reformation
      if (p >= 0.58) {
        const vis = Math.min(1, (p - 0.58) / 0.42);
        for (const b of crystalFlock) {
          if (b.shattered) {
            b.shattered = false;
            b.reformAlpha = 0.05;
          } else if (b.reformAlpha < 1) {
            b.reformAlpha = vis;
          }
        }
        for (const b of lightFlock) {
          if (b.shattered) {
            b.shattered = false;
            b.reformAlpha = 0.05;
          } else if (b.reformAlpha < 1) {
            b.reformAlpha = vis;
          }
        }
      }

      if (meteorEvent.elapsed >= meteorEvent.reformDuration) {
        shatteredShards.length = 0;
        for (const b of crystalFlock) { b.shattered = false; b.reformAlpha = 1.0; }
        for (const b of lightFlock) { b.shattered = false; b.reformAlpha = 1.0; }
        if (state.sceneMode !== 'crystal') syncTriShardPool();
        meteorEvent.flipDirection = !meteorEvent.flipDirection;
        meteorEvent.phase = 'countdown';
        meteorEvent.timer = meteorEvent.nextCycleDelay;
      }
    }

    // 3. Simulate all 3D tumbling crystal shards from shattered butterflies
    if (shatteredShards.length > 0) {
      const wind = sampleWind(REF_W * 0.5, REF_H * 0.5, time);
      const isReforming = meteorEvent.phase === 'reforming';
      const reformProgress = isReforming ? Math.min(1, meteorEvent.elapsed / meteorEvent.reformDuration) : 0;

      for (let i = shatteredShards.length - 1; i >= 0; i--) {
        const s = shatteredShards[i];
        if (isReforming) {
          if (reformProgress >= s.reformDelay) {
            const tx = s.host ? s.host.x : s.homeX;
            const ty = s.host ? s.host.y : s.homeY;
            const dx = tx - s.x;
            const dy = ty - s.y;
            const dist = Math.hypot(dx, dy);
            // Magnetic swirling convergence back into butterfly wings
            const pull = 7.5 + reformProgress * 12;
            const swirl = Math.min(1, dist / 140) * 2.2;
            s.vx += (dx * pull - dy * swirl - s.vx * 5.2) * rawDt;
            s.vy += (dy * pull + dx * swirl - s.vy * 5.2) * rawDt;
            s.x += s.vx * rawDt;
            s.y += s.vy * rawDt;
            if (reformProgress > 0.65) {
              s.alpha = Math.max(0, (1 - (reformProgress - 0.65) / 0.35));
            }
          }
        } else {
          // Silky zero-gravity crystal drift + gentle meteor swirl eddy + breeze
          const drag = Math.pow(0.24, rawDt);
          s.vx = s.vx * drag + (wind.wx * 0.35 + Math.sin(time * 1.4 + s.twinklePhase) * 10) * rawDt;
          s.vy = s.vy * drag + (wind.wy * 0.35 + 6 + Math.cos(time * 1.2 + s.twinklePhase) * 8) * rawDt;
          s.x += s.vx * rawDt;
          s.y += s.vy * rawDt;
        }
        s.rotX += s.vRotX * rawDt;
        s.rotY += s.vRotY * rawDt;
        s.rotZ += s.vRotZ * rawDt;
      }
    }
  }

  function drawMeteorAndShatteredShards(targetCtx, time, theme, bloomMult) {
    targetCtx.save();
    targetCtx.globalCompositeOperation = 'lighter';

    // 0. Brief awakening twinkle 0.35s before the shooting star enters
    if (meteorEvent.phase === 'countdown' && meteorEvent.timer <= 0.35 && meteorEvent.timer > 0) {
      const k = 1 - meteorEvent.timer / 0.35;
      const sx = Math.max(24, Math.min(REF_W - 24, meteorEvent.startX));
      const sy = Math.max(24, Math.min(REF_H - 24, meteorEvent.startY));
      drawStarGlint(targetCtx, sx, sy, 18 * k, 8, k * 0.85, time * 2, getThemeAccentColor(3, theme));
    }

    // 1. Expanding luminous shockwave ripples ("dư âm sao băng")
    for (let i = 0; i < meteorEvent.shockRipples.length; i++) {
      const rp = meteorEvent.shockRipples[i];
      const norm = Math.max(0, rp.life / rp.maxLife);
      const alpha = Math.pow(norm, 1.55) * 0.42 * bloomMult;
      if (alpha <= 0.01) continue;
      const pal = getThemeAccentColor(rp.colorIdx, theme);

      targetCtx.strokeStyle = `rgba(${pal.rgb[0]}, ${pal.rgb[1]}, ${pal.rgb[2]}, ${alpha})`;
      targetCtx.lineWidth = 1.2 + norm * 3.8;
      targetCtx.beginPath();
      targetCtx.arc(rp.x, rp.y, rp.r, 0, TWO_PI);
      targetCtx.stroke();

      targetCtx.strokeStyle = `rgba(255, 255, 255, ${alpha * 0.65})`;
      targetCtx.lineWidth = 0.8 + norm * 1.4;
      targetCtx.beginPath();
      targetCtx.arc(rp.x, rp.y, rp.r * 0.96, 0, TWO_PI);
      targetCtx.stroke();
    }

    // 2. Blazing Shooting Star Comet Tail & Lingering Aurora Wake ("dư âm")
    const pts = meteorEvent.trailPts;
    if (pts.length >= 2) {
      targetCtx.lineCap = 'round';
      for (let i = 1; i < pts.length; i++) {
        const p0 = pts[i - 1];
        const p1 = pts[i];
        const norm = Math.max(0, p1.life / p1.maxLife);
        if (norm <= 0.01) continue;

        const cA = getThemeAccentColor(3, theme).rgb;
        const cB = getThemeAccentColor(1, theme).rgb;

        // Wide expanding aurora afterglow ribbon
        const expandW = p1.width * (1.5 + (1 - norm) * 4.2);
        targetCtx.strokeStyle = `rgba(${cB[0]}, ${cB[1]}, ${cB[2]}, ${(Math.pow(norm, 1.5) * 0.22 * bloomMult).toFixed(3)})`;
        targetCtx.lineWidth = expandW;
        targetCtx.beginPath();
        targetCtx.moveTo(p0.x, p0.y);
        targetCtx.lineTo(p1.x, p1.y);
        targetCtx.stroke();

        // Mid electric cyan-prismatic plasma core
        targetCtx.strokeStyle = `rgba(${cA[0]}, ${cA[1]}, ${cA[2]}, ${(Math.pow(norm, 1.25) * 0.52 * bloomMult).toFixed(3)})`;
        targetCtx.lineWidth = p1.width * (0.65 + (1 - norm) * 0.9);
        targetCtx.beginPath();
        targetCtx.moveTo(p0.x, p0.y);
        targetCtx.lineTo(p1.x, p1.y);
        targetCtx.stroke();

        // Blinding incandescent white core near the meteor head
        if (norm > 0.55) {
          const hot = (norm - 0.55) / 0.45;
          targetCtx.strokeStyle = `rgba(255, 255, 255, ${(hot * 0.95).toFixed(3)})`;
          targetCtx.lineWidth = p1.width * hot * 0.52;
          targetCtx.beginPath();
          targetCtx.moveTo(p0.x, p0.y);
          targetCtx.lineTo(p1.x, p1.y);
          targetCtx.stroke();
        }
      }
    }

    // 3. Shooting Star Blinding Incandescent Head
    if (meteorEvent.phase === 'streaking' && meteorEvent.elapsed <= meteorEvent.transitDuration + 0.04) {
      const hx = meteorEvent.headX;
      const hy = meteorEvent.headY;
      const ang = Math.atan2(meteorEvent.dirY, meteorEvent.dirX);
      const palC = getThemeAccentColor(3, theme);

      // Outer prism halo
      const halo = targetCtx.createRadialGradient(hx, hy, 0, hx, hy, 96);
      halo.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
      halo.addColorStop(0.18, `rgba(${palC.rgb[0]}, ${palC.rgb[1]}, ${palC.rgb[2]}, 0.85)`);
      halo.addColorStop(0.5, `rgba(${palC.auraRgb[0]}, ${palC.auraRgb[1]}, ${palC.auraRgb[2]}, 0.30)`);
      halo.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
      targetCtx.fillStyle = halo;
      targetCtx.beginPath();
      targetCtx.arc(hx, hy, 96, 0, TWO_PI);
      targetCtx.fill();

      // Anamorphic streak aligned with trajectory
      targetCtx.save();
      targetCtx.translate(hx, hy);
      targetCtx.rotate(ang);
      const streak = targetCtx.createLinearGradient(-150, 0, 75, 0);
      streak.addColorStop(0, 'rgba(0, 0, 0, 0)');
      streak.addColorStop(0.55, `rgba(${palC.rgb[0]}, ${palC.rgb[1]}, ${palC.rgb[2]}, 0.72)`);
      streak.addColorStop(0.78, 'rgba(255, 255, 255, 1.0)');
      streak.addColorStop(1, 'rgba(0, 0, 0, 0)');
      targetCtx.fillStyle = streak;
      targetCtx.beginPath();
      targetCtx.ellipse(-28, 0, 115, 6.5, 0, 0, TWO_PI);
      targetCtx.fill();
      targetCtx.restore();

      // Razor-sharp 8-point diffraction star glint on head
      drawStarGlint(targetCtx, hx, hy, 34, 8, 1.0, time * 2.5, palC);
    }

    // 4. Shooting Star Trailing Embers
    for (let i = 0; i < meteorEvent.meteorSparks.length; i++) {
      const sp = meteorEvent.meteorSparks[i];
      const norm = Math.max(0, sp.life / sp.maxLife);
      const pal = getThemeAccentColor(sp.colorIdx, theme);
      targetCtx.fillStyle = norm > 0.55
        ? `rgba(255, 255, 255, ${norm})`
        : `rgba(${pal.rgb[0]}, ${pal.rgb[1]}, ${pal.rgb[2]}, ${norm * 0.9})`;
      targetCtx.beginPath();
      targetCtx.arc(sp.x, sp.y, sp.r * (0.4 + 0.6 * norm), 0, TWO_PI);
      targetCtx.fill();
    }

    // 5. Shatter Impact Diamond Flashes
    for (let i = 0; i < meteorEvent.shatterFlashes.length; i++) {
      const fl = meteorEvent.shatterFlashes[i];
      if (fl.life <= 0.02) continue;
      drawStarGlint(targetCtx, fl.x, fl.y, fl.r * 0.65, 8, fl.life * 0.95, time * 1.8 + i, fl);
    }

    // 6. All Tumbling 3D Faceted Crystal Shards from Shattered Butterflies
    for (let i = 0; i < shatteredShards.length; i++) {
      const s = shatteredShards[i];
      if (s.alpha <= 0.02) continue;
      const specular = Math.pow(Math.abs(Math.cos(s.rotX) * Math.sin(s.rotY)), 1.9);
      const twinkle = 0.72 + 0.28 * Math.sin(time * 5.2 + s.twinklePhase);
      const alpha = Math.min(1, s.alpha * (0.48 + specular * 0.75) * twinkle * bloomMult);
      if (alpha <= 0.03) continue;

      const r = s.size;
      // Fast crisp diamond path for tiny micro-crystal splinters so 2,400+ shards stay 60 FPS!
      if (r < 2.6) {
        targetCtx.fillStyle = specular > 0.45
          ? `rgba(255, 255, 255, ${alpha})`
          : `rgba(${s.rgb[0]}, ${s.rgb[1]}, ${s.rgb[2]}, ${alpha})`;
        targetCtx.beginPath();
        targetCtx.moveTo(s.x, s.y - r * 1.25);
        targetCtx.lineTo(s.x + r * 0.85, s.y);
        targetCtx.lineTo(s.x, s.y + r * 1.15);
        targetCtx.lineTo(s.x - r * 0.85, s.y);
        targetCtx.closePath();
        targetCtx.fill();
        continue;
      }

      targetCtx.save();
      targetCtx.translate(s.x, s.y);
      targetCtx.rotate(s.rotZ);
      const projX = Math.max(0.18, Math.abs(Math.cos(s.rotY)));
      const projY = Math.max(0.18, Math.abs(Math.sin(s.rotX)));
      targetCtx.scale(projX, projY);

      if (s.shape === 0) {
        // Faceted diamond crystal prism
        targetCtx.beginPath();
        targetCtx.moveTo(0, -r * 1.45);
        targetCtx.lineTo(r * 0.95, 0);
        targetCtx.lineTo(0, r * 1.1);
        targetCtx.closePath();
        targetCtx.fillStyle = specular > 0.45
          ? `rgba(255, 255, 255, ${alpha})`
          : `rgba(${s.rgb[0]}, ${s.rgb[1]}, ${s.rgb[2]}, ${alpha})`;
        targetCtx.fill();

        targetCtx.beginPath();
        targetCtx.moveTo(0, -r * 1.45);
        targetCtx.lineTo(0, r * 1.1);
        targetCtx.lineTo(-r * 0.85, 0.15 * r);
        targetCtx.closePath();
        targetCtx.fillStyle = `rgba(${s.auraRgb[0]}, ${s.auraRgb[1]}, ${s.auraRgb[2]}, ${alpha * 0.78})`;
        targetCtx.fill();

        targetCtx.strokeStyle = `rgba(255, 255, 255, ${Math.min(1, alpha * 1.2)})`;
        targetCtx.lineWidth = 0.75;
        targetCtx.beginPath();
        targetCtx.moveTo(0, -r * 1.45);
        targetCtx.lineTo(r * 0.95, 0);
        targetCtx.lineTo(0, r * 1.1);
        targetCtx.lineTo(-r * 0.85, 0.15 * r);
        targetCtx.closePath();
        targetCtx.stroke();
      } else if (s.shape === 1) {
        // Sharp crystal glass splinter
        targetCtx.beginPath();
        targetCtx.moveTo(0, -r * 1.6);
        targetCtx.lineTo(r * 0.85, r * 0.85);
        targetCtx.lineTo(0, r * 0.3);
        targetCtx.closePath();
        targetCtx.fillStyle = specular > 0.42
          ? `rgba(255, 255, 255, ${alpha})`
          : `rgba(${s.rgb[0]}, ${s.rgb[1]}, ${s.rgb[2]}, ${alpha})`;
        targetCtx.fill();

        targetCtx.beginPath();
        targetCtx.moveTo(0, -r * 1.6);
        targetCtx.lineTo(0, r * 0.3);
        targetCtx.lineTo(-r * 0.78, r * 0.75);
        targetCtx.closePath();
        targetCtx.fillStyle = `rgba(${s.auraRgb[0]}, ${s.auraRgb[1]}, ${s.auraRgb[2]}, ${alpha * 0.74})`;
        targetCtx.fill();

        targetCtx.strokeStyle = `rgba(255, 255, 255, ${Math.min(1, alpha * 1.15)})`;
        targetCtx.lineWidth = 0.7;
        targetCtx.beginPath();
        targetCtx.moveTo(0, -r * 1.6);
        targetCtx.lineTo(r * 0.85, r * 0.85);
        targetCtx.lineTo(-r * 0.78, r * 0.75);
        targetCtx.closePath();
        targetCtx.stroke();
      } else {
        // Asymmetric beveled crystal shard
        targetCtx.beginPath();
        targetCtx.moveTo(-r * 0.4, -r * 1.3);
        targetCtx.lineTo(r * 1.1, -r * 0.25);
        targetCtx.lineTo(r * 0.35, r * 1.15);
        targetCtx.lineTo(-r * 0.95, r * 0.55);
        targetCtx.closePath();
        targetCtx.fillStyle = specular > 0.5
          ? `rgba(255, 255, 255, ${alpha})`
          : `rgba(${s.rgb[0]}, ${s.rgb[1]}, ${s.rgb[2]}, ${alpha * 0.9})`;
        targetCtx.fill();
        targetCtx.strokeStyle = `rgba(255, 255, 255, ${Math.min(1, alpha * 1.1)})`;
        targetCtx.lineWidth = 0.7;
        targetCtx.stroke();
      }
      targetCtx.restore();

      // Tiny dazzling pinpoint glint when a large facet catches specular light directly
      if (specular > 0.86 && r >= 4.2 && alpha > 0.55) {
        targetCtx.fillStyle = `rgba(255, 255, 255, ${Math.min(1, alpha * 1.1)})`;
        targetCtx.fillRect(s.x - 1.2, s.y - 1.2, 2.4, 2.4);
      }
    }

    targetCtx.restore();
  }

  // =========================================================================
  // 8. BIOMIMETIC HEAD-FIRST PHYSICS UPDATE & UNIFIED RENDER LOOP
  // =========================================================================
  function stepOrganicFlockMember(b, flock, maxCount, idx, dt, safeDt, time, isCrystal, isLeadLight) {
    const isComb = state.sceneMode === 'combined';
    const anchorX = isCrystal
      ? b.homeX
      : (REF_W * 0.5 + (isComb ? b.bp.combinedAx : b.bp.ax));
    const anchorY = isCrystal
      ? b.homeY
      : (REF_H * 0.5 + (isComb ? b.bp.combinedAy : b.bp.ay));

    // Steering direction vector (desX, desY) — butterfly ALWAYS turns head first and flies forward!
    let desX = Math.cos(b.heading);
    let desY = Math.sin(b.heading);
    let desiredSpeed = b.cruiseSpeed;
    let maxTurnRate = 3.2; // rad/s
    let az = 0;

    const isFollowing = state.followCursor && state.pointerActive;
    const isFlying = isFollowing || state.freeFlight;

    if (isFlying) {
      if (isFollowing) {
        // Swirl head-first in graceful orbits around the pointer
        const angle = time * (1.15 + (idx % 4) * 0.18) + b.wanderSeed;
        const ringR = (isLeadLight ? 58 : 74) + (idx % 5) * 30;
        const tx = state.normMouseX + Math.cos(angle) * ringR;
        const ty = state.normMouseY + Math.sin(angle * 1.15) * (ringR * 0.68);
        const dx = tx - b.x;
        const dy = ty - b.y;
        const dist = Math.max(1, Math.hypot(dx, dy));
        desX = dx / dist;
        desY = dy / dist;
        desiredSpeed = Math.max(72, Math.min(205, 65 + dist * 0.65));
        maxTurnRate = 4.6;
        az += (0.05 - b.z) * 1.8;
        b.mode = 'cruise';
        b.glideBlend += (0 - b.glideBlend) * Math.min(1, safeDt * 5.0);
      } else {
        // 1. Autonomous behavior state machine (cruise / glide / hover / pair dance)
        b.modeTimer -= dt;
        if (b.danceTimer > 0) {
          b.danceTimer -= dt;
          const pIdx = b.dancePartner ? flock.indexOf(b.dancePartner) : -1;
          if (b.danceTimer <= 0 || pIdx < 0 || pIdx >= maxCount) {
            b.dancePartner = null;
            b.danceTimer = 0;
          }
        }

        if (b.modeTimer <= 0) {
          pickNextFlightBehavior(b, isLeadLight);
        }

        // Occasional playful pair courtship spiral when passing near a neighbor
        if (!b.dancePartner && b.mode === 'cruise' && !isLeadLight && Math.random() < 0.003 * dt * 60) {
          for (let j = 0; j < maxCount; j++) {
            if (j === idx) continue;
            const other = flock[j];
            if (other.dancePartner) continue;
            const d = Math.hypot(other.x - b.x, other.y - b.y);
            if (d > 72 && d < 145) {
              const dur = 1.6 + Math.random() * 1.2;
              b.dancePartner = other;
              other.dancePartner = b;
              b.danceTimer = dur;
              other.danceTimer = dur;
              b.mode = 'cruise';
              other.mode = 'cruise';
              break;
            }
          }
        }

        // 2. Compute desired forward flight direction based on active behavior
        if (b.dancePartner && b.danceTimer > 0) {
          const partner = b.dancePartner;
          const midX = (b.x + partner.x) * 0.5;
          const midY = (b.y + partner.y) * 0.5;
          const dx = b.x - midX;
          const dy = b.y - midY;
          const dist = Math.max(24, Math.hypot(dx, dy));
          const orbitR = 52;
          const radial = (orbitR - dist) * 0.03;
          desX = (-dy / dist) + (dx / dist) * radial;
          desY = (dx / dist) + (dy / dist) * radial - 0.08;
          desiredSpeed = 128;
          maxTurnRate = 4.4;
          az += (partner.z - b.z) * 1.4;
        } else if (b.mode === 'hover') {
          // Gentle tight circling flutter forward (never reversing!)
          const turnDir = b.hoverTurnDir || 1;
          const hoverAngle = b.heading + turnDir * 0.85;
          desX = Math.cos(hoverAngle);
          desY = Math.sin(hoverAngle) * 0.55 - 0.10;
          desiredSpeed = 48;
          maxTurnRate = 2.6;
          az += (b.wpZ - b.z) * 1.1;
        } else if (b.mode === 'glide') {
          // Serene gliding forward & subtly downward along gentle curve
          const dx = b.wpX - b.x;
          const dy = b.wpY - b.y;
          const dist = Math.max(1, Math.hypot(dx, dy));
          desX = Math.cos(b.heading) * 0.72 + (dx / dist) * 0.28;
          desY = Math.sin(b.heading) * 0.55 + 0.26;
          desiredSpeed = b.cruiseSpeed * 0.94;
          maxTurnRate = 1.6;
          az += (b.wpZ - b.z) * 0.9;
          if (b.y > REF_H - 95) {
            b.mode = 'cruise';
            b.modeTimer = 1.9;
            pickOrganicWaypoint(b, isLeadLight);
          }
        } else {
          // Sweeping organic cruise toward 3D aerial waypoint with curved S-arc
          const dx = b.wpX - b.x;
          const dy = b.wpY - b.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 76) {
            pickNextFlightBehavior(b, isLeadLight);
          }
          const nx = dx / Math.max(1, dist);
          const ny = dy / Math.max(1, dist);
          const arcScale = Math.min(1, dist / 240) * b.arcBias;
          desX = nx - ny * arcScale;
          desY = ny + nx * arcScale;
          desiredSpeed = b.cruiseSpeed * (0.86 + 0.28 * Math.sin(time * 0.95 + b.wanderSeed));
          maxTurnRate = 2.9;
          az += (b.wpZ - b.z) * 1.35;
        }

        // 3. Organic micro-wander & gentle breeze influence on heading (subtle, never reverses!)
        const wind = sampleWind(b.x, b.y, time);
        const wanderWave = Math.sin(time * 2.1 + b.wanderSeed * 1.7) * 0.24
          + Math.cos(time * 3.7 + b.wanderSeed) * 0.12;
        const perpX = -Math.sin(b.heading);
        const perpY = Math.cos(b.heading);
        desX += perpX * wanderWave + wind.wx * 0.008;
        desY += perpY * wanderWave + wind.wy * 0.008;

        // 4. Soft flock separation (steers heading cleanly around nearby butterflies)
        for (let j = 0; j < maxCount; j++) {
          if (j === idx) continue;
          const other = flock[j];
          if (b.dancePartner === other) continue;
          const sdx = b.x - other.x;
          const sdy = b.y - other.y;
          const sDist = Math.hypot(sdx, sdy);
          if (sDist < 78 && sDist > 1) {
            const w = (1 - sDist / 78) * 1.25;
            desX += (sdx / sDist) * w;
            desY += (sdy / sDist) * w;
          }
        }

        // 5. Playful cursor avoidance (turns away head-first when mouse gets close)
        if (state.pointerActive) {
          const mdx = b.x - state.normMouseX;
          const mdy = b.y - state.normMouseY;
          const mDist = Math.hypot(mdx, mdy);
          if (mDist < 145 && mDist > 1) {
            const flee = (1 - mDist / 145) * 2.4;
            desX += (mdx / mDist) * flee;
            desY += (mdy / mDist) * flee - 0.35 * (1 - mDist / 145);
            desiredSpeed = Math.max(desiredSpeed, 165);
            maxTurnRate = Math.max(maxTurnRate, 5.2);
            if (b.mode === 'glide' || b.mode === 'hover') {
              b.mode = 'cruise';
              b.modeTimer = 1.4;
              pickOrganicWaypoint(b, isLeadLight);
            }
          }
        }

        // 6. Smooth curved U-turn before reaching screen edges
        const marginX = 76;
        const marginY = 66;
        if (b.x < marginX) {
          desX += ((marginX - b.x) / marginX) * 3.4;
          maxTurnRate = Math.max(maxTurnRate, 4.4);
        } else if (b.x > REF_W - marginX) {
          desX -= ((b.x - (REF_W - marginX)) / marginX) * 3.4;
          maxTurnRate = Math.max(maxTurnRate, 4.4);
        }
        if (b.y < marginY) {
          desY += ((marginY - b.y) / marginY) * 3.4;
          maxTurnRate = Math.max(maxTurnRate, 4.4);
        } else if (b.y > REF_H - marginY) {
          desY -= ((b.y - (REF_H - marginY)) / marginY) * 3.6;
          maxTurnRate = Math.max(maxTurnRate, 4.4);
        }

        // 7. Smooth glide blend transition
        const targetGlide = b.mode === 'glide' ? 1.0 : 0.0;
        b.glideBlend += (targetGlide - b.glideBlend) * Math.min(1, safeDt * 4.2);
      }

      // 8. Smoothly turn forward heading toward desired direction (finite turning radius!)
      const targetHeading = Math.atan2(desY, desX);
      const angleDiff = normalizeAngle(targetHeading - b.heading);
      const maxStep = maxTurnRate * dt;
      const appliedTurn = Math.max(-maxStep, Math.min(maxStep, angleDiff * Math.min(1, safeDt * 5.2)));
      b.heading = normalizeAngle(b.heading + appliedTurn);

      // Bank slightly when carving a tight curve; slow down slightly in sharp turns like a real butterfly
      const turnTightness = Math.min(1, Math.abs(angleDiff) / 1.4);
      const targetBankLean = Math.max(-1, Math.min(1, (appliedTurn / Math.max(0.001, safeDt)) * 0.35));
      b.bankLean = (b.bankLean || 0) + (targetBankLean - (b.bankLean || 0)) * Math.min(1, safeDt * 6.0);

      // Wingbeat & forward propulsion coupled strictly along heading!
      const prevSin = Math.sin(b.flapPhase);
      if (state.wingFlap) {
        if (b.mode === 'glide') {
          const baseCycle = Math.floor(b.flapPhase / TWO_PI) * TWO_PI;
          let openTarget = baseCycle + 1.38;
          if (openTarget < b.flapPhase - 0.5) openTarget += TWO_PI;
          b.flapPhase += (openTarget - b.flapPhase) * Math.min(1, safeDt * 5.5);
        } else {
          const climbEffort = Math.max(-0.22, Math.min(0.55, -Math.sin(b.heading) * 0.45));
          const speedEffort = Math.min(0.35, b.speed * 0.0022);
          const hoverEffort = b.mode === 'hover' ? 0.32 : 0.0;
          const baseRate = isCrystal ? (state.flapFreq * b.speedMul) : b.flapSpeed;
          b.flapPhase += dt * baseRate * (0.95 + climbEffort + speedEffort + hoverEffort);
        }
      }
      const currSin = Math.sin(b.flapPhase);

      const activeFlap = 1 - b.glideBlend * 0.85;
      const downstrokePower = Math.max(0, Math.cos(b.flapPhase)) * activeFlap;

      // Forward airspeed is STRICTLY POSITIVE — butterfly NEVER moves backwards!
      const turnSlowdown = 1 - turnTightness * 0.28;
      const targetForwardSpeed = Math.max(38, desiredSpeed * turnSlowdown + downstrokePower * 36);
      b.speed = (b.speed || targetForwardSpeed) + (targetForwardSpeed - (b.speed || targetForwardSpeed)) * Math.min(1, safeDt * 4.5);

      b.vx = Math.cos(b.heading) * b.speed;
      // Subtle aerodynamic vertical bob coupled to wing downstroke (lift up on downstroke, gentle dip between strokes)
      const verticalBobVel = (14 - downstrokePower * 44) * activeFlap + 14 * b.glideBlend;
      b.vy = Math.sin(b.heading) * b.speed + verticalBobVel;

      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.vz += (az - b.vz * 2.2) * dt;
      b.z = Math.max(-0.44, Math.min(0.44, b.z + b.vz * dt));

      // Hard safety clamp inside generous bounds
      if (b.x < -30) b.x = -30;
      else if (b.x > REF_W + 30) b.x = REF_W + 30;
      if (b.y < -20) b.y = -20;
      else if (b.y > REF_H + 20) b.y = REF_H + 20;

      // Wing-downstroke stardust downwash wake (only when butterfly is intact)
      const justDownstroked = prevSin < 0.25 && currSin >= 0.25;
      if (!b.shattered && justDownstroked && b.glideBlend < 0.45 && trailSparks.length < 200) {
        if (b.scale >= 0.24 && Math.random() < 0.65) {
          trailSparks.push({
            x: b.x - Math.cos(b.heading) * 14 * b.scale * 2 + (Math.random() - 0.5) * 14,
            y: b.y - Math.sin(b.heading) * 14 * b.scale * 2 + 4 + (Math.random() - 0.5) * 10,
            vx: -b.vx * 0.010 + (Math.random() - 0.5) * 0.6,
            vy: 0.72 + Math.random() * 0.6 - b.vy * 0.004,
            size: 1.5 + Math.random() * 2.4,
            rot: Math.random() * TWO_PI,
            vRot: (Math.random() - 0.5) * 0.14,
            life: 0.72 + Math.random() * 0.22,
            colorIdx: isCrystal ? b.colorIdx : (b.index % PAL_COUNT),
            isWhite: Math.random() < 0.55
          });
        }
      }
    } else {
      // Serene hovering in anchored formation (when Bay tự nhiên & Bay theo chuột are both OFF)
      b.glideBlend += (0 - b.glideBlend) * Math.min(1, safeDt * 4.5);
      b.x += (anchorX - b.x) * Math.min(1, safeDt * 3.5);
      b.y += (anchorY - b.y) * Math.min(1, safeDt * 3.5);
      b.z += (0 - b.z) * Math.min(1, safeDt * 3.0);
      b.vx = 0;
      b.vy = 0;
      b.bankLean = (b.bankLean || 0) * Math.max(0, 1 - safeDt * 4.0);
      if (state.wingFlap) {
        const baseRate = isCrystal ? (state.flapFreq * b.speedMul) : b.flapSpeed;
        b.flapPhase += dt * baseRate;
      }
    }

    // Perspective 3D scale & depth alpha
    const targetDepthScale = 1.0 + b.z * (isCrystal ? 0.42 : 0.36);
    const targetDepthAlpha = 0.68 + ((b.z + 0.44) / 0.88) * 0.36;
    b.depthScale += (targetDepthScale - b.depthScale) * Math.min(1, safeDt * 5.0);
    b.depthAlpha += (targetDepthAlpha - b.depthAlpha) * Math.min(1, safeDt * 5.0);

    // Expressive Head-First Orientation (Zero lag, zero backward frames!)
    const currSin = Math.sin(b.flapPhase);
    if (isCrystal) {
      b.layer = b.z >= 0 ? 1 : 0;
      if (state.freeFlight || state.followCursor) {
        // -cos(heading) is > 0 when flying LEFT (unflipped head-left), < 0 when flying RIGHT (flipped head-right)
        const c = -Math.cos(b.heading);
        b.facing = c;
        const pitch = -Math.sin(b.heading) * Math.tanh(c * 2.2) * 0.52;
        const flapNod = -(c >= 0 ? 1 : -1) * currSin * 0.055 * (1 - b.glideBlend);
        b.rot += (pitch + flapNod - b.rot) * Math.min(1, safeDt * 9.0);
      } else {
        b.facing += (1 - b.facing) * Math.min(1, safeDt * 3.5);
        b.rot += (b.baseRot - b.rot) * Math.min(1, safeDt * 4.5);
      }
    } else {
      if (state.freeFlight || state.followCursor) {
        // Spine-space head points straight UP (-π/2), so rotating by heading + π/2 aligns antennae 100% with travel!
        b.headingRot = b.heading + Math.PI * 0.5;
      } else {
        const restRot = SPINE_ANGLE + b.rotOffset;
        const diff = normalizeAngle(restRot - b.headingRot);
        b.headingRot = normalizeAngle(b.headingRot + diff * Math.min(1, safeDt * 4.0));
      }
    }
  }

  function updateAllPhysics(dt, time) {
    const safeDt = Math.max(0.001, dt);
    const hasCrystal = state.sceneMode === 'combined' || state.sceneMode === 'crystal';
    const hasLight = state.sceneMode === 'combined' || state.sceneMode === 'light';

    const targetTiltX = ((state.normMouseX / REF_W) - 0.5) * 1.25;
    const targetTiltY = ((state.normMouseY / REF_H) - 0.5) * 1.25;
    state.smoothTiltX += (targetTiltX - state.smoothTiltX) * 0.06;
    state.smoothTiltY += (targetTiltY - state.smoothTiltY) * 0.06;

    if (hasCrystal) {
      // Giant Hero Crystal Butterfly faces up-left: hover buoyantly in place with majestic wingbeat lift & occasional regal glides (never slides backwards to the right!)
      if (state.freeFlight) {
        state.heroModeTimer -= dt;
        if (state.heroModeTimer <= 0) {
          if (state.heroMode !== 'glide' && Math.random() < 0.30) {
            state.heroMode = 'glide';
            state.heroModeTimer = 0.85 + Math.random() * 0.75;
          } else {
            state.heroMode = 'cruise';
            state.heroModeTimer = 2.6 + Math.random() * 2.2;
          }
        }
        const targetHeroGlide = state.heroMode === 'glide' ? 1.0 : 0.0;
        state.heroGlideBlend += (targetHeroGlide - state.heroGlideBlend) * Math.min(1, safeDt * 3.0);

        const downstroke = Math.max(0, Math.cos(state.flapPhase)) * (1 - state.heroGlideBlend * 0.8);
        // Gentle buoyant hover breathing strictly around its majestic perch (never moving tail-first!)
        const hoverTargetX = -8 + Math.sin(time * 0.45) * 10 - downstroke * 6;
        const hoverTargetY = -6 + Math.cos(time * 0.62) * 14 - downstroke * 10 + state.heroGlideBlend * 8;
        const prevHX = state.flightOffsetX;
        const prevHY = state.flightOffsetY;
        state.flightOffsetX += (hoverTargetX - state.flightOffsetX) * Math.min(1, safeDt * 3.2);
        state.flightOffsetY += (hoverTargetY - state.flightOffsetY) * Math.min(1, safeDt * 3.2);
        state.flightVx = (state.flightOffsetX - prevHX) / safeDt;
        state.flightVy = (state.flightOffsetY - prevHY) / safeDt;
      } else {
        state.heroGlideBlend += (0 - state.heroGlideBlend) * Math.min(1, safeDt * 4.0);
        state.flightOffsetX += (0 - state.flightOffsetX) * Math.min(1, safeDt * 3.5);
        state.flightOffsetY += (0 - state.flightOffsetY) * Math.min(1, safeDt * 3.5);
        state.flightVx = 0;
        state.flightVy = 0;
      }

      if (state.wingFlap) {
        if (state.heroMode === 'glide' && state.freeFlight) {
          const baseCycle = Math.floor(state.flapPhase / TWO_PI) * TWO_PI;
          let openTarget = baseCycle + 1.32;
          if (openTarget < state.flapPhase - 0.5) openTarget += TWO_PI;
          state.flapPhase += (openTarget - state.flapPhase) * Math.min(1, safeDt * 4.2);
        } else {
          state.flapPhase += dt * state.flapFreq * (0.98 + 0.08 * Math.sin(time * 0.8));
        }
      }
      state.flapAmp = 1.12 * (1 - state.heroGlideBlend * 0.25);
      const targetBank = Math.max(-0.12, Math.min(0.12, -state.flightVy * 0.0022 + Math.sin(time * 0.55) * 0.035));
      state.flightBankRot += (targetBank - state.flightBankRot) * Math.min(1, safeDt * 4.5);

      const maxC = Math.min(state.crystalFlockCount, crystalFlock.length);
      for (let i = 0; i < maxC; i++) {
        stepOrganicFlockMember(crystalFlock[i], crystalFlock, maxC, i, dt, safeDt, time, true, false);
      }
    }

    if (hasLight) {
      const isComb = state.sceneMode === 'combined';
      const maxL = lightFlock.length;
      for (let i = 0; i < maxL; i++) {
        const b = lightFlock[i];
        const desiredScale = isComb ? b.bp.combinedScale : b.bp.scale;
        b.scale += (desiredScale - b.scale) * Math.min(1, dt * 4.0);
        stepOrganicFlockMember(b, lightFlock, maxL, i, dt, safeDt, time, false, i === 0);
      }
    }
  }

  function render(timestamp) {
    if (!isActive) {
      rafId = null;
      return;
    }
    if (!state.lastTimestamp) state.lastTimestamp = timestamp;
    const rawDt = Math.min(0.05, (timestamp - state.lastTimestamp) / 1000);
    state.lastTimestamp = timestamp;

    const dt = rawDt * state.speed;
    state.time += dt;
    const time = state.time;

    if (state.colorCycle) {
      state.colorCycleTimer += rawDt;
      if (state.colorCycleTimer >= 4.0) {
        state.colorCycleTimer = 0;
        const nextIdx = (THEME_ORDER.indexOf(state.themeKey) + 1) % (THEME_ORDER.length - 1);
        setTheme(THEME_ORDER[nextIdx]);
      }
    }

    const theme = THEMES[state.themeKey] || THEMES.rainbow;
    const isStandaloneUniverse = state.sceneMode === 'universe';
    if (!isStandaloneUniverse) {
      updateAllPhysics(dt, time);
      updateMeteorAndShatter(rawDt, dt, time, theme);
    } else {
      universeFade = 1;
      butterflyRemnantFade = 0;
    }

    const bloomMult = state.bloom;
    const hasCrystal = !isStandaloneUniverse && (state.sceneMode === 'combined' || state.sceneMode === 'crystal');
    const hasLight = !isStandaloneUniverse && (state.sceneMode === 'combined' || state.sceneMode === 'light');
    const showButterflies = !isStandaloneUniverse && butterflyRemnantFade > 0.005;

    const convP = (universe && state.sceneMode === 'combined' && meteorEvent.phase === 'universe')
      ? universe.getTreeConvergeProgress()
      : 0;

    // Contextual gentle guides for Chapter 2 (Butterflies -> Crystal Universe T -> Tree Convergence)
    if (meteorEvent.phase === 'countdown' && meteorEvent.timer < 4.2 && meteorEvent.timer > 0.45) {
      setStoryHint(
        'butterflies',
        '<span>✨ Di chuyển nhẹ để tạo dải bụi pha lê cùng đàn bướm</span><span class="guide-sep">&bull;</span><span>Đón xem phép màu sao băng...</span>'
      );
    } else if (meteorEvent.phase === 'universe' && convP < 0.02 && universeFade > 0.72) {
      setStoryHint(
        'universe',
        '<span>🌌 Kéo để xoay vũ trụ pha lê 3D</span><span class="guide-sep">&bull;</span><span>Cuộn để thu phóng</span><span class="guide-sep">&bull;</span><span>Chờ hội tụ thành cây thông...</span>'
      );
    } else {
      setStoryHint('', '');
    }

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    if (convP > 0) {
      // Transparent clear during Tree Convergence so the assembling 3D Christmas Tree on #crystal-canvas reveals directly behind!
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    } else {
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    // Deep cosmic background (fades in after meteor shatter, then melts away cleanly into the Christmas Tree sky!)
    if (universe && universeFade > 0.005) {
      const cosmicBgAlpha = universeFade * (convP > 0 ? universe.getCosmicBgFadeFactor() : 1);
      if (cosmicBgAlpha > 0.005) {
        universe.renderBackground(ctx, rawDt, timestamp / 1000, window.innerWidth, window.innerHeight, dpr, cosmicBgAlpha);
      }
    }

    if (showButterflies) {
      ctx.save();
      ctx.globalAlpha = butterflyRemnantFade;
      ctx.setTransform(stageScale, 0, 0, stageScale, stageOffsetX, stageOffsetY);

    if (hasCrystal) {
      const coreNow = transformWingPoint(THORAX_X, THORAX_Y, 0);
      const n1 = getThemeAccentColor(3, theme).rgb;
      const n2 = getThemeAccentColor(1, theme).rgb;
      const n3 = getThemeAccentColor(2, theme).rgb;
      const n4 = getThemeAccentColor(4, theme).rgb;

      const bgGlow = ctx.createRadialGradient(coreNow.x + 70, coreNow.y - 45, 10, coreNow.x + 90, coreNow.y - 45, 460);
      bgGlow.addColorStop(0,    `rgba(${n1[0]}, ${n1[1]}, ${n1[2]}, 0.12)`);
      bgGlow.addColorStop(0.32, `rgba(${n2[0]}, ${n2[1]}, ${n2[2]}, 0.09)`);
      bgGlow.addColorStop(0.60, `rgba(${n3[0]}, ${n3[1]}, ${n3[2]}, 0.06)`);
      bgGlow.addColorStop(0.82, `rgba(${n4[0]}, ${n4[1]}, ${n4[2]}, 0.03)`);
      bgGlow.addColorStop(1,    'rgba(0, 0, 0, 0)');
      ctx.fillStyle = bgGlow;
      ctx.fillRect(0, 0, REF_W, REF_H);

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const ambientWind = sampleWind(REF_W * 0.5, REF_H * 0.5, time);
      for (const b of bokehOrbs) {
        b.x += (b.vx + ambientWind.wx * 0.008) * state.speed;
        b.y += (b.vy + ambientWind.wy * 0.006) * state.speed;
        if (b.x < -20) b.x = REF_W + 20;
        if (b.x > REF_W + 20) b.x = -20;
        if (b.y < -20) b.y = REF_H + 20;
        if (b.y > REF_H + 20) b.y = -20;

        const pulse = 0.42 + 0.58 * Math.sin(time * b.speed + b.phase);
        const a = b.alpha * pulse;
        const col = getThemeAccentColor(b.colorIdx, theme).rgb;

        if (b.isBokeh) {
          const g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r * 2.4);
          g.addColorStop(0, `rgba(255, 255, 255, ${a * 0.78})`);
          g.addColorStop(0.4, `rgba(${col[0]}, ${col[1]}, ${col[2]}, ${a * 0.42})`);
          g.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.r * 2.4, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = `rgba(255, 255, 255, ${a})`;
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    const sortedLight = hasLight
      ? lightFlock.slice().sort((a, b) => ((a.z || 0) + a.scale) - ((b.z || 0) + b.scale))
      : [];

    if (hasCrystal) {
      drawCrystalButterflyFlock(ctx, time, 0, theme, bloomMult);
    }

    if (hasLight) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < sortedLight.length; i++) {
        if ((sortedLight[i].z || 0) < 0) {
          drawLightFlockMember(ctx, sortedLight[i], time, theme, bloomMult);
        }
      }
      ctx.restore();
    }

    if (hasCrystal && state.showRibbons && !state.shattered) {
      drawThoraxCoreAndGodRays(ctx, time, theme, bloomMult);
    }

    if (hasCrystal) {
      drawCrystalWingsWithCaustics(ctx, time, theme, bloomMult);
    }

    if (hasCrystal && state.showRibbons && !state.shattered) {
      drawSilkRibbons(ctx, time, theme);
    }

    if (hasCrystal) {
      drawCrystalParticles(ctx, time, dt, theme);
    }

    if (hasLight) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < sortedLight.length; i++) {
        if ((sortedLight[i].z || 0) >= 0) {
          drawLightFlockMember(ctx, sortedLight[i], time, theme, bloomMult);
        }
      }
      ctx.restore();
    }

    if (hasCrystal) {
      drawCrystalButterflyFlock(ctx, time, 1, theme, bloomMult);
    }

    if (hasCrystal) {
      drawCrystalShards3D(ctx, theme, state.speed);
    }

    if (hasLight || triShards.length > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = triShards.length - 1; i >= 0; i--) {
        const s = triShards[i];
        s.life += dt;
        if (s.life >= s.maxLife) {
          if (!hasLight || i >= state.shardCount || meteorEvent.phase === 'aftermath' || meteorEvent.phase === 'reforming') {
            triShards.splice(i, 1);
            continue;
          } else {
            triShards[i] = createTriShard(true);
            continue;
          }
        }
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.rotation += s.rotSpeed * dt;
        drawTriShard(ctx, s, theme, time);
      }
      ctx.restore();
    }

    if (hasCrystal && !state.shattered) {
      for (const st of STAR_GLINTS) {
        const pos = transformWingPoint(st.x, st.y, st.zone);
        const pulse = Math.pow(0.5 + 0.5 * Math.sin(time * st.speed + st.phase), 1.55);
        const r = st.r * (0.78 + 0.48 * pulse) * 1.25;
        drawStarGlint(
          ctx, pos.x, pos.y, r, st.spikes,
          0.38 + 0.62 * pulse,
          Math.sin(time * 0.5 + st.phase) * 0.16,
          getThemeAccentColor(st.colorIdx, theme)
        );
      }
    }

    // Shooting Star, Luminous Shockwave Wake & All Shattered Crystal Shards
    drawMeteorAndShatteredShards(ctx, time, theme, bloomMult);

    if (trailSparks.length > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = trailSparks.length - 1; i >= 0; i--) {
        const sp = trailSparks[i];
        sp.x += sp.vx;
        sp.y += sp.vy;
        sp.vy -= 0.032;
        sp.rot += sp.vRot;
        sp.life -= 0.022;
        if (sp.life <= 0) {
          trailSparks.splice(i, 1);
          continue;
        }
        const col = getThemeAccentColor(sp.colorIdx || 0, theme).rgb;
        ctx.save();
        ctx.translate(sp.x, sp.y);
        ctx.rotate(sp.rot);
        ctx.fillStyle = sp.isWhite
          ? `rgba(255, 255, 255, ${sp.life})`
          : `rgba(${col[0]}, ${col[1]}, ${col[2]}, ${sp.life})`;
        ctx.beginPath();
        ctx.moveTo(0, -sp.size);
        ctx.lineTo(sp.size * 0.85, sp.size * 0.75);
        ctx.lineTo(-sp.size * 0.85, sp.size * 0.65);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }

      ctx.restore();
    }

    // Crystal Universe 3D Jewel Crystals + Toothpick Light Beam Tracing Letter "T" + Convergence
    if (universe && (isStandaloneUniverse || (state.sceneMode === 'combined' && meteorEvent.phase === 'universe'))) {
      universe.updateAndRenderForeground(ctx, rawDt, timestamp / 1000, window.innerWidth, window.innerHeight, dpr, universeFade);
    }

    rafId = requestAnimationFrame(render);
  }

  // =========================================================================
  // 9. POINTER & UI EVENT HANDLERS
  // =========================================================================
  let lastMoveSpawn = 0;

  canvas.addEventListener('pointermove', (e) => {
    if (!isActive) return;
    if (isUniverseInteractive()) {
      universe.onPointerMove(e.clientX, e.clientY);
      return;
    }
    const pt = clientToScene(e.clientX, e.clientY);
    state.normMouseX = pt.x;
    state.normMouseY = pt.y;
    state.pointerActive = true;
    spawnTrailAt(pt.x, pt.y, 2);

    const now = performance.now();
    if (now - lastMoveSpawn > 42 && state.sceneMode !== 'crystal') {
      lastMoveSpawn = now;
      if (triShards.length < state.shardCount + 60) {
        const s = createTriShard(true, pt.x, pt.y);
        s.maxLife = 1.3 + Math.random() * 1.0;
        triShards.push(s);
      }
    }
  });

  canvas.addEventListener('pointerdown', (e) => {
    if (!isActive) return;
    state.pointerDown = true;
    state.pointerActive = true;
    if (isUniverseInteractive()) {
      universe.onPointerDown(e.clientX, e.clientY);
      return;
    }
    const pt = clientToScene(e.clientX, e.clientY);
    state.normMouseX = pt.x;
    state.normMouseY = pt.y;
    triggerCrystalBurst(pt.x, pt.y, 18);
  });

  window.addEventListener('pointermove', (e) => {
    if (!isActive) return;
    if (isUniverseInteractive() && universe.state.isDragging) {
      universe.onPointerMove(e.clientX, e.clientY);
    }
  });

  window.addEventListener('pointerup', (e) => {
    if (!isActive) return;
    state.pointerDown = false;
    if (isUniverseInteractive()) {
      universe.onPointerUp(e.clientX, e.clientY);
    }
  });
  canvas.addEventListener('pointerleave', () => { state.pointerActive = false; });

  canvas.addEventListener('wheel', (e) => {
    if (!isActive) return;
    if (isUniverseInteractive()) {
      e.preventDefault();
      universe.onWheel(e.deltaY);
    }
  }, { passive: false });

  function setTheme(key) {
    if (!THEMES[key]) key = 'rainbow';
    state.themeKey = key;
    refreshTintedLayers();
  }

  function setAudioEnabled(enabled) {
    state.audioEnabled = !!enabled;
    if (universe) universe.setSoundEnabled(state.audioEnabled);
    if (state.audioEnabled) {
      initAudio();
    }
  }

  // =========================================================================
  // 10. INITIALIZATION
  // =========================================================================
  initAmbientAndCrystalFlock();

  function startCrystalEngine() {
    if (!state.crystalAssetsReady && sourceImg.complete && sourceImg.naturalWidth > 0) {
      buildCrystalLayersAndParticles();
    }
  }

  sourceImg.addEventListener('load', startCrystalEngine);
  sourceImg.src = CRYSTAL_SRC;
  if (sourceImg.complete && sourceImg.naturalWidth > 0) {
    startCrystalEngine();
  }

  function setActive(flag) {
    if (flag) {
      if (!isActive) {
        isActive = true;
        state.lastTimestamp = 0;
        if (!rafId) rafId = requestAnimationFrame(render);
      } else if (!rafId) {
        rafId = requestAnimationFrame(render);
      }
    } else {
      isActive = false;
      state.pointerActive = false;
      state.pointerDown = false;
      setStoryHint('', '');
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    }
  }

  function startStory(options) {
    options = options || {};
    storyAutoAdvance = options.autoAdvance !== undefined ? !!options.autoAdvance : true;
    treeConvergeStarted = false;
    storyCompleteFired = false;
    state.sceneMode = 'combined';
    if (universe) universe.setTreeConvergeEnabled(storyAutoAdvance);
    updateStageTransform();
    replayFullSequence();
    setActive(true);
  }

  return {
    setActive,
    startStory,
    setAudioEnabled,
    replayFullSequence,
    updateStageTransform,
    getProjectedLetter: () => (universe ? universe.state.projectedLetter : 'T')
  };
};
})(window);
