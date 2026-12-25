/* ==========================================================================
   Vũ Trụ Pha Lê — Luồng Ánh Sáng Chiếu Chữ T (Pure JavaScript Engine)
   Chuyển đổi & tích hợp mượt từ v_tr_pha_l_lu_ng_nh_s_ng_chi_u_ch_t.html
   ========================================================================== */
(function (global) {
  'use strict';

  // Rich multicolor crystal jewel palettes: [highlight, main, mid, shadow, glow]
  const CRYSTAL_PALETTES = [
    { hi: '#fff0f8', main: '#ff5ca8', mid: '#d6287c', dark: '#5e0a36', glow: 'rgba(255, 92, 168, 0.7)' },
    { hi: '#e8f9ff', main: '#38bdf8', mid: '#0284c7', dark: '#082f49', glow: 'rgba(56, 189, 248, 0.72)' },
    { hi: '#f7ecff', main: '#c084fc', mid: '#7e22ce', dark: '#3b0764', glow: 'rgba(192, 132, 252, 0.72)' },
    { hi: '#e6fff6', main: '#34d399', mid: '#059669', dark: '#064e3b', glow: 'rgba(52, 211, 153, 0.7)' },
    { hi: '#fffbe6', main: '#fbbf24', mid: '#d97706', dark: '#78350f', glow: 'rgba(251, 191, 36, 0.72)' },
    { hi: '#e0ffff', main: '#22d3ee', mid: '#0891b2', dark: '#164e63', glow: 'rgba(34, 211, 238, 0.72)' },
    { hi: '#fff1f2', main: '#fb7185', mid: '#e11d48', dark: '#881337', glow: 'rgba(251, 113, 133, 0.7)' },
    { hi: '#ffffff', main: '#a5b4fc', mid: '#4f46e5', dark: '#1e1b4b', glow: 'rgba(165, 180, 252, 0.72)' }
  ];

  const DENSITY_LEVELS = [
    { label: '💎 Mật độ: Siêu kín', count: 780 },
    { label: '💎 Mật độ: Cực dày', count: 980 }
  ];

  // Sequence timeline (in seconds since universe activation)
  const SEQ_OPENING_END = 1.6;          // Pure super-dense crystal universe opening
  const SEQ_OUTLINE_DUR = 4.2;          // Toothpick beam traces the full glowing outline of "T"
  const SEQ_GATHER_START = 6.0;         // Letter crystals converge inside "T", while Tree crystals stay glittering around!
  const SEQ_TREE_CONVERGE_START = 10.4; // Remaining tree crystals converge into Christmas Tree + "T" shrinks onto light garlands!
  const SEQ_TREE_CONVERGE_DUR = 2.85;   // Duration of simultaneous Tree convergence & "T" shrinking onto garlands

  const CHIME_FREQS = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

  function easeInOutQuad(x) {
    return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
  }

  function easeInOutCubic(x) {
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  }

  function createCrystalUniverseEngine() {
    const state = {
      width: window.innerWidth,
      height: window.innerHeight,
      motionMode: 0, // 0: free float, 1: galaxy swirl
      densityIdx: 1, // Default 980 super-dense crystals (520 for Letter T + 460 remaining for Christmas Tree)
      soundEnabled: false,
      projectedLetter: 'T',
      treeConvergeEnabled: true,
      seqElapsed: 0,
      beamSoundPlayed: false,
      revealSoundPlayed: false,
      gatherSoundPlayed: false,
      treeConvergeSoundPlayed: false,
      // Morph-in transition from shattered butterfly shards
      morphElapsed: 99,
      morphDuration: 1.25,
      // 3D Camera
      camRotY: 0,
      camRotX: 0.1,
      targetRotX: 0.1,
      zoom: 1.0,
      targetZoom: 1.0,
      isDragging: false,
      velY: 0,
      lastX: 0,
      lastY: 0,
      downX: 0,
      downY: 0,
      pointerX: -9999,
      pointerY: -9999
    };

    const stars = [];
    const nebulae = [];
    const crystals = [];
    const shockwaves = [];
    const shootingStars = [];
    const beamSparks = [];
    const letterSparkles = [];
    const garlandTrailTargets = [
      { p: 0.21, ang: -1.1 }, { p: 0.27, ang: 1.0 },
      { p: 0.34, ang: -2.1 }, { p: 0.40, ang: -1.57 },
      { p: 0.46, ang: 0.35 }, { p: 0.52, ang: -0.75 },
      { p: 0.59, ang: 1.85 }, { p: 0.65, ang: -2.55 },
      { p: 0.72, ang: 0.95 }, { p: 0.78, ang: -1.35 },
      { p: 0.84, ang: 2.35 }, { p: 0.89, ang: -0.25 }
    ];

    let audioCtx = null;
    let shootTimer = 3.6;

    // -----------------------------------------------------------------------
    // Audio Synth (Crystal Chimes & Reveal Chord)
    // -----------------------------------------------------------------------
    function ensureAudio() {
      const AC = global.AudioContext || global.webkitAudioContext;
      if (!audioCtx && AC) audioCtx = new AC();
      if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
      return audioCtx;
    }

    function playCrystalTone(index) {
      if (!state.soundEnabled) return;
      const ac = ensureAudio();
      if (!ac) return;

      const freq = CHIME_FREQS[index % CHIME_FREQS.length];
      const now = ac.currentTime;
      const osc = ac.createOscillator();
      const overtone = ac.createOscillator();
      const gain = ac.createGain();
      const gOver = ac.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(freq * 2.003, now);

      gOver.gain.setValueAtTime(0.12, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.11, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.5);

      osc.connect(gain);
      overtone.connect(gOver);
      gOver.connect(gain);
      gain.connect(ac.destination);

      osc.start(now);
      overtone.start(now);
      osc.stop(now + 1.55);
      overtone.stop(now + 1.55);
    }

    function playRevealChord() {
      if (!state.soundEnabled) return;
      const ac = ensureAudio();
      if (!ac) return;
      const chord = [523.25, 659.25, 783.99, 1046.5];
      chord.forEach((f, idx) => {
        const now = ac.currentTime + idx * 0.07;
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.065, now + 0.06);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);
        osc.connect(gain);
        gain.connect(ac.destination);
        osc.start(now);
        osc.stop(now + 2.45);
      });
    }

    // -----------------------------------------------------------------------
    // Universe & Crystal Generation
    // -----------------------------------------------------------------------
    function initUniverse() {
      stars.length = 0;
      for (let i = 0; i < 240; i++) {
        stars.push({
          x: Math.random(),
          y: Math.random(),
          r: 0.4 + Math.random() * 1.5,
          phase: Math.random() * Math.PI * 2,
          speed: 0.5 + Math.random() * 2.2,
          color: i % 5 === 0 ? '#ffd6f5' : (i % 4 === 0 ? '#cceeff' : '#ffffff')
        });
      }

      nebulae.length = 0;
      const nebColors = [
        'rgba(138, 43, 226, 0.16)',
        'rgba(219, 39, 119, 0.13)',
        'rgba(14, 165, 233, 0.14)',
        'rgba(16, 185, 129, 0.09)',
        'rgba(99, 102, 241, 0.15)'
      ];
      for (let i = 0; i < 6; i++) {
        nebulae.push({
          x: 0.12 + Math.random() * 0.76,
          y: 0.12 + Math.random() * 0.76,
          radius: 0.32 + Math.random() * 0.34,
          color: nebColors[i % nebColors.length],
          phase: Math.random() * Math.PI * 2,
          drift: 0.03 + Math.random() * 0.03
        });
      }
    }

    function assignCrystalTargets(text) {
      const txt = (text || 'T').trim() || 'T';
      const isDefaultT = txt.toUpperCase() === 'T';
      const letterCrystals = crystals.filter((c) => c.role === 'letter');
      const n = letterCrystals.length;
      if (n === 0) return;

      if (isDefaultT) {
        const barCount = Math.floor(n * 0.45);
        const stemCount = n - barCount;

        const barCols = Math.max(8, Math.round(Math.sqrt(barCount * 4.5)));
        const barRows = Math.max(3, Math.ceil(barCount / barCols));
        const barPts = [];
        for (let r = 0; r < barRows; r++) {
          for (let c = 0; c < barCols; c++) {
            const u = (c + 0.15 + Math.random() * 0.7) / barCols;
            const v = (r + 0.15 + Math.random() * 0.7) / barRows;
            barPts.push({
              nx: -0.385 + u * 0.77,
              ny: -0.465 + v * 0.16
            });
          }
        }

        const stemCols = Math.max(4, Math.round(Math.sqrt(stemCount * 0.24)));
        const stemRows = Math.max(10, Math.ceil(stemCount / stemCols));
        const stemPts = [];
        for (let r = 0; r < stemRows; r++) {
          for (let c = 0; c < stemCols; c++) {
            const u = (c + 0.15 + Math.random() * 0.7) / stemCols;
            const v = (r + 0.15 + Math.random() * 0.7) / stemRows;
            stemPts.push({
              nx: -0.09 + u * 0.18,
              ny: -0.305 + v * 0.81
            });
          }
        }

        const allPts = barPts.slice(0, barCount).concat(stemPts.slice(0, stemCount));
        for (let i = allPts.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          const tmp = allPts[i];
          allPts[i] = allPts[j];
          allPts[j] = tmp;
        }

        for (let i = 0; i < n; i++) {
          const pt = allPts[i % allPts.length];
          letterCrystals[i].txNorm = pt.nx;
          letterCrystals[i].tyNorm = pt.ny;
          letterCrystals[i].gatherDelay = (i / n) * 0.85 + Math.random() * 0.35;
        }
      } else {
        const off = document.createElement('canvas');
        off.width = 280;
        off.height = 280;
        const octx = off.getContext('2d');
        const fSize = txt.length === 1 ? 210 : (txt.length === 2 ? 145 : (txt.length === 3 ? 110 : 84));
        octx.font = `900 ${fSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
        octx.textAlign = 'center';
        octx.textBaseline = 'middle';
        octx.fillStyle = '#ffffff';
        octx.fillText(txt, 140, 145);

        const data = octx.getImageData(0, 0, 280, 280).data;
        const pts = [];
        for (let y = 0; y < 280; y += 4) {
          for (let x = 0; x < 280; x += 4) {
            if (data[(y * 280 + x) * 4 + 3] > 160) {
              pts.push({ nx: (x - 140) / 210, ny: (y - 145) / 210 });
            }
          }
        }
        for (let i = 0; i < n; i++) {
          const pt = pts.length > 0 ? pts[Math.floor(Math.random() * pts.length)] : { nx: 0, ny: 0 };
          letterCrystals[i].txNorm = pt.nx;
          letterCrystals[i].tyNorm = pt.ny;
          letterCrystals[i].gatherDelay = (i / n) * 0.85 + Math.random() * 0.35;
        }
      }
    }

    function sampleLetterSparkles(text) {
      letterSparkles.length = 0;
      const off = document.createElement('canvas');
      off.width = 300;
      off.height = 300;
      const octx = off.getContext('2d');
      const txt = (text || 'T').trim() || 'T';
      const fSize = txt.length === 1 ? 225 : (txt.length === 2 ? 155 : (txt.length === 3 ? 115 : 88));
      octx.font = `900 ${fSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
      octx.textAlign = 'center';
      octx.textBaseline = 'middle';
      octx.fillStyle = '#ffffff';
      octx.fillText(txt, 150, 155);

      const data = octx.getImageData(0, 0, 300, 300).data;
      const candidates = [];
      for (let y = 0; y < 300; y += 6) {
        for (let x = 0; x < 300; x += 6) {
          if (data[(y * 300 + x) * 4 + 3] > 160) {
            candidates.push({ nx: (x - 150) / 150, ny: (y - 150) / 150 });
          }
        }
      }

      const count = Math.min(85, candidates.length);
      for (let i = 0; i < count; i++) {
        const pick = candidates[Math.floor(Math.random() * candidates.length)];
        letterSparkles.push({
          nx: pick.nx,
          ny: pick.ny,
          r: 1.0 + Math.random() * 2.2,
          phase: Math.random() * Math.PI * 2,
          speed: 2.0 + Math.random() * 3.5,
          color: i % 3 === 0 ? '#fff5cc' : (i % 3 === 1 ? '#ffd6f5' : '#ccf2ff')
        });
      }
    }

    function populateCrystals(count) {
      crystals.length = 0;
      const spreadX = 820;
      const spreadY = 580;
      const spreadZ = 820;
      // Split: ~53% fill Letter T densely, ~47% remain glittering in cosmos as Christmas Tree crystals!
      const letterQuota = Math.round(count * 0.53);
      // Christmas tree crystal color accents: emerald(3), gold(4), ruby(6), violet(2), sky(1), pink(0)
      const treePalettePool = [3, 3, 4, 4, 6, 2, 1, 3, 4, 6];

      for (let i = 0; i < count; i++) {
        const isLetter = i < letterQuota;
        const role = isLetter ? 'letter' : 'tree';

        let x, y, z;
        if (isLetter) {
          const radius = 60 + Math.pow(Math.random(), 0.62) * 500;
          const theta = Math.random() * Math.PI * 2;
          const phi = Math.acos(2 * Math.random() - 1);
          const useSphere = i % 3 !== 0;
          x = useSphere ? radius * Math.sin(phi) * Math.cos(theta) * 1.35 : (Math.random() - 0.5) * spreadX * 1.3;
          y = useSphere ? radius * Math.cos(phi) * 0.92 : (Math.random() - 0.5) * spreadY * 1.25;
          z = useSphere ? radius * Math.sin(phi) * Math.sin(theta) * 1.15 : (Math.random() - 0.5) * spreadZ;
        } else {
          // Remaining Christmas Tree crystals orbit gracefully in a rich cosmic halo framing "T"
          const ringR = 175 + Math.pow(Math.random(), 0.55) * 440;
          const theta = Math.random() * Math.PI * 2;
          const elev = (Math.random() - 0.5) * 2.0;
          x = Math.cos(theta) * ringR * 1.32;
          y = elev * 320 + (Math.random() - 0.5) * 90;
          z = Math.sin(theta) * ringR * 1.05;
        }

        // Exact 3D Christmas Tree cone coordinates matching tree-scene.js for smooth convergence!
        const treeRoll = Math.random();
        let treeX = 0, treeY = 0, treeZ = 0;
        if (treeRoll < 0.05) {
          // Top star crown (-0.94)
          const sa = Math.random() * Math.PI * 2;
          const sr = Math.random() * 0.11;
          treeX = Math.cos(sa) * sr;
          treeY = -0.94 + (Math.random() - 0.5) * 0.11;
          treeZ = Math.sin(sa) * sr;
        } else if (treeRoll < 0.16) {
          // Base gifts & snowy crystal ring (+0.80 .. +0.88)
          const ga = Math.random() * Math.PI * 2;
          const gr = 0.24 + Math.random() * 0.34;
          treeX = Math.cos(ga) * gr;
          treeY = 0.74 + Math.random() * 0.16;
          treeZ = Math.sin(ga) * gr;
        } else {
          // Conical Christmas tree boughs + 4 spiral garlands (y: -0.84 -> +0.54)
          const pCone = Math.pow(Math.random(), 0.72);
          const coneR = (0.025 + Math.pow(pCone, 0.92) * 0.58) * (0.48 + Math.random() * 0.55);
          const coneAng = Math.random() * Math.PI * 2;
          treeX = Math.cos(coneAng) * coneR;
          treeY = -0.84 + pCone * 1.38;
          treeZ = Math.sin(coneAng) * coneR;
        }

        const shapeType = i % 3;
        crystals.push({
          role,
          x, y, z,
          treeX, treeY, treeZ,
          treeConvergeDelay: Math.max(0, ((treeY + 0.95) / 1.9) * 0.28 + Math.random() * 0.18),
          treeConvergeDur: 1.45 + Math.random() * 0.55,
          baseR: Math.hypot(x, z),
          orbitAngle: Math.atan2(z, x),
          orbitSpeed: (0.06 + Math.random() * 0.15) * (Math.random() > 0.5 ? 1 : -1),
          driftPhase: Math.random() * Math.PI * 2,
          driftAmp: 5 + Math.random() * 14,
          size: isLetter
            ? (1.9 + Math.pow(Math.random(), 1.8) * 5.2)
            : (2.0 + Math.pow(Math.random(), 1.65) * 5.6),
          elongation: shapeType === 0 ? (1.45 + Math.random() * 0.55) : (shapeType === 1 ? 1.15 : 1.75),
          shapeType,
          paletteIdx: isLetter
            ? Math.floor(Math.random() * CRYSTAL_PALETTES.length)
            : treePalettePool[i % treePalettePool.length],
          spinAngle: Math.random() * Math.PI * 2,
          spinSpeed: (0.4 + Math.random() * 1.2) * (Math.random() > 0.5 ? 1 : -1),
          tilt: (Math.random() - 0.5) * 1.2,
          sparklePhase: Math.random() * Math.PI * 2,
          sparkleSpeed: 1.6 + Math.random() * 3.0,
          energy: 0,
          sx: 0,
          sy: 0,
          sr: 10,
          originSx: 0,
          originSy: 0,
          originSize: 3,
          hasMorphOrigin: false,
          txNorm: 0,
          tyNorm: 0,
          gatherDelay: Math.random() * 1.15,
          gatherDur: 1.55 + Math.random() * 0.75,
          swirlX: (Math.random() - 0.5) * 140,
          swirlY: (Math.random() - 0.5) * 140
        });
      }
      assignCrystalTargets(state.projectedLetter);
    }

    function spawnShootingStar() {
      shootingStars.push({
        x: Math.random() * state.width * 0.8 + state.width * 0.1,
        y: Math.random() * state.height * 0.4,
        vx: 320 + Math.random() * 260,
        vy: 120 + Math.random() * 140,
        life: 1.0,
        len: 55 + Math.random() * 55
      });
    }

    // Seed crystals seamlessly from the exact screen positions of shattered butterfly shards
    function seedFromScreenPoints(points) {
      state.seqElapsed = 0;
      state.beamSoundPlayed = false;
      state.revealSoundPlayed = false;
      state.gatherSoundPlayed = false;
      state.treeConvergeSoundPlayed = false;
      state.camRotY = 0;
      state.camRotX = 0.1;
      state.targetRotX = 0.1;
      state.zoom = 1.0;
      state.targetZoom = 1.0;
      state.velY = 0;
      beamSparks.length = 0;
      shockwaves.length = 0;
      assignCrystalTargets(state.projectedLetter);

      if (points && points.length > 0) {
        state.morphElapsed = 0;
        for (let i = 0; i < crystals.length; i++) {
          const src = points[Math.floor((i / crystals.length) * points.length)];
          crystals[i].originSx = src.x;
          crystals[i].originSy = src.y;
          crystals[i].originSize = Math.max(1.8, Math.min(6.0, src.size || 3.2));
          crystals[i].hasMorphOrigin = true;
          crystals[i].energy = 0.65;
        }
      } else {
        state.morphElapsed = 99;
        for (let i = 0; i < crystals.length; i++) {
          crystals[i].hasMorphOrigin = false;
          crystals[i].energy = 0;
        }
      }
    }

    function restartSequence() {
      seedFromScreenPoints(null);
    }

    // -----------------------------------------------------------------------
    // 3D Projection & Faceted Crystal Rendering
    // -----------------------------------------------------------------------
    function project(x, y, z, cx, cy, fov) {
      const cosY = Math.cos(state.camRotY);
      const sinY = Math.sin(state.camRotY);
      const rx = x * cosY - z * sinY;
      const rz1 = x * sinY + z * cosY;

      const cosX = Math.cos(state.camRotX);
      const sinX = Math.sin(state.camRotX);
      const ry = y * cosX - rz1 * sinX;
      const rz = y * sinX + rz1 * cosX;

      const camDist = 720 / state.zoom;
      const depth = camDist + rz;
      if (depth < 50) return null;

      const scale = fov / depth;
      return {
        sx: cx + rx * scale,
        sy: cy + ry * scale,
        scale,
        z: rz
      };
    }

    function drawFacetedCrystal(ctx, c, sx, sy, s, t, masterAlpha) {
      const pal = CRYSTAL_PALETTES[c.paletteIdx];
      const shimmer = 0.5 + 0.5 * Math.sin(t * c.sparkleSpeed + c.sparklePhase);
      const boost = c.energy;
      const rW = s * (1 + boost * 0.42);
      const rH = rW * c.elongation;

      ctx.save();
      ctx.globalAlpha = masterAlpha;
      ctx.translate(sx, sy);
      ctx.rotate(c.tilt + Math.sin(t * 0.7 + c.driftPhase) * 0.18);

      const glowRadius = rH * (1.85 + shimmer * 0.55 + boost * 1.45);
      const aura = ctx.createRadialGradient(0, 0, rW * 0.1, 0, 0, glowRadius);
      aura.addColorStop(0, pal.glow);
      aura.addColorStop(0.45, pal.glow.replace('0.7', '0.18').replace('0.72', '0.18'));
      aura.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, glowRadius, 0, Math.PI * 2);
      ctx.fill();

      const ridgeX = Math.sin(c.spinAngle) * rW * 0.55;
      const midY = c.shapeType === 1 ? -rH * 0.12 : 0;

      if (c.shapeType === 2) {
        const topY = -rH;
        const shoulderTop = -rH * 0.48;
        const shoulderBot = rH * 0.48;
        const botY = rH;

        ctx.beginPath();
        ctx.moveTo(0, topY);
        ctx.lineTo(-rW * 0.72, shoulderTop);
        ctx.lineTo(-rW * 0.72, shoulderBot);
        ctx.lineTo(0, botY);
        ctx.lineTo(ridgeX, shoulderBot);
        ctx.lineTo(ridgeX, shoulderTop);
        ctx.closePath();
        ctx.fillStyle = pal.main;
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(0, topY);
        ctx.lineTo(rW * 0.72, shoulderTop);
        ctx.lineTo(rW * 0.72, shoulderBot);
        ctx.lineTo(0, botY);
        ctx.lineTo(ridgeX, shoulderBot);
        ctx.lineTo(ridgeX, shoulderTop);
        ctx.closePath();
        ctx.fillStyle = pal.mid;
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(0, topY);
        ctx.lineTo(-rW * 0.72, shoulderTop);
        ctx.lineTo(ridgeX, shoulderTop);
        ctx.closePath();
        ctx.fillStyle = pal.hi;
        ctx.globalAlpha = masterAlpha * (0.78 + boost * 0.22);
        ctx.fill();

        ctx.globalAlpha = masterAlpha * 0.65;
        ctx.strokeStyle = pal.hi;
        ctx.lineWidth = Math.max(0.6, rW * 0.08);
        ctx.beginPath();
        ctx.moveTo(0, topY);
        ctx.lineTo(ridgeX, shoulderTop);
        ctx.lineTo(ridgeX, shoulderBot);
        ctx.lineTo(0, botY);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(0, -rH);
        ctx.lineTo(-rW, midY);
        ctx.lineTo(ridgeX, midY);
        ctx.closePath();
        ctx.fillStyle = pal.hi;
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(0, -rH);
        ctx.lineTo(rW, midY);
        ctx.lineTo(ridgeX, midY);
        ctx.closePath();
        ctx.fillStyle = pal.main;
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(0, rH);
        ctx.lineTo(-rW, midY);
        ctx.lineTo(ridgeX, midY);
        ctx.closePath();
        ctx.fillStyle = pal.mid;
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(0, rH);
        ctx.lineTo(rW, midY);
        ctx.lineTo(ridgeX, midY);
        ctx.closePath();
        ctx.fillStyle = pal.dark;
        ctx.fill();

        ctx.strokeStyle = pal.hi;
        ctx.globalAlpha = masterAlpha * (0.55 + shimmer * 0.35);
        ctx.lineWidth = Math.max(0.55, rW * 0.08);
        ctx.beginPath();
        ctx.moveTo(0, -rH);
        ctx.lineTo(ridgeX, midY);
        ctx.lineTo(0, rH);
        ctx.moveTo(-rW, midY);
        ctx.lineTo(rW, midY);
        ctx.stroke();
      }

      if (shimmer > 0.84 || boost > 0.18) {
        const glintScale = (boost > 0.18 ? boost : (shimmer - 0.84) / 0.16) * rW * 1.45;
        ctx.globalAlpha = masterAlpha * Math.min(1, 0.55 + boost * 0.6);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(0.8, rW * 0.1);
        ctx.beginPath();
        ctx.moveTo(-glintScale, -rH * 0.35);
        ctx.lineTo(glintScale, -rH * 0.35);
        ctx.moveTo(0, -rH * 0.35 - glintScale);
        ctx.lineTo(0, -rH * 0.35 + glintScale);
        ctx.stroke();
      }

      ctx.restore();
    }

    // Exact Christmas Tree screen metrics matching tree-scene.js pixel-for-pixel
    function getTreeScreenMetrics(w, h) {
      const isMobile = w <= 640;
      const cx = w * 0.5;
      const cy = h * (isMobile ? 0.52 : 0.53);
      const scale = Math.min(w * 0.58, h * (isMobile ? 0.35 : 0.39));
      return { cx, cy, scale };
    }

    function projectTreePoint(tx, ty, tz, rotY, metrics) {
      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);
      const cosX = Math.cos(0.14);
      const sinX = Math.sin(0.14);
      const rx = tx * cosY - tz * sinY;
      const rz1 = tx * sinY + tz * cosY;
      const ry = ty * cosX - rz1 * sinX;
      const rz = ty * sinX + rz1 * cosX;
      const fov = 2.65;
      const depth = Math.max(0.4, fov + rz);
      const pScale = (fov / depth) * metrics.scale;
      return {
        sx: metrics.cx + rx * pScale,
        sy: metrics.cy + ry * pScale,
        pScale,
        rz
      };
    }

    function getTreeConvergeProgress() {
      if (!state.treeConvergeEnabled || state.seqElapsed < SEQ_TREE_CONVERGE_START) return 0;
      return Math.max(0, Math.min(1, (state.seqElapsed - SEQ_TREE_CONVERGE_START) / SEQ_TREE_CONVERGE_DUR));
    }

    function getCosmicBgFadeFactor() {
      const p = getTreeConvergeProgress();
      if (p <= 0) return 1;
      return Math.max(0, 1 - easeInOutCubic(Math.min(1, p / 0.65)));
    }

    function getMorphFgFadeFactor() {
      const p = getTreeConvergeProgress();
      if (p <= 0.76) return 1;
      return Math.max(0, 1 - easeInOutQuad((p - 0.76) / 0.24));
    }

    // -----------------------------------------------------------------------
    // Toothpick Light Beam Tracing Hollow Outline of Letter "T" (or Custom)
    // -----------------------------------------------------------------------
    function getTOutlinePath(w, h, t) {
      const baseCx = w / 2 + Math.sin(state.camRotY) * 16;
      const baseCy = h / 2 + Math.sin(t * 1.15) * 6 + state.camRotX * 20;
      const minDim = Math.min(w, h);
      const zoomScale = 0.85 + 0.15 * state.zoom;
      const baseHeight = minDim * 0.38 * zoomScale;

      let cx = baseCx;
      let cy = baseCy;
      let height = baseHeight;
      let shrinkScale = 1.0;

      // During Tree Convergence, smoothly shrink "T" & spiral it onto the tree's front light garland!
      const convP = getTreeConvergeProgress();
      if (convP > 0) {
        const shrinkE = easeInOutCubic(Math.min(1, convP / 0.82));
        const tm = getTreeScreenMetrics(w, h);
        // Matches tree-scene.js Hero Front "T" charm position on the upper-middle light garland!
        const goalX = tm.cx;
        const goalY = tm.cy - tm.scale * 0.23;
        const targetHeight = Math.max(20, tm.scale * 0.105);
        const spiralArc = Math.sin(shrinkE * Math.PI);
        cx = baseCx + (goalX - baseCx) * shrinkE + spiralArc * tm.scale * 0.22;
        cy = baseCy + (goalY - baseCy) * shrinkE - spiralArc * tm.scale * 0.10;
        height = baseHeight + (targetHeight - baseHeight) * shrinkE;
        shrinkScale = height / Math.max(1, baseHeight);
      }

      const width = height * 0.80;
      const barH = height * 0.19;
      const stemW = height * 0.21;

      const topY = cy - height * 0.48;
      const barBotY = topY + barH;
      const botY = cy + height * 0.52;
      const leftX = cx - width * 0.5;
      const rightX = cx + width * 0.5;
      const stemL = cx - stemW * 0.5;
      const stemR = cx + stemW * 0.5;

      const pts = [
        { x: leftX, y: topY },
        { x: rightX, y: topY },
        { x: rightX, y: barBotY },
        { x: stemR, y: barBotY },
        { x: stemR, y: botY },
        { x: stemL, y: botY },
        { x: stemL, y: barBotY },
        { x: leftX, y: barBotY },
        { x: leftX, y: topY }
      ];

      const segLens = [];
      let totalLen = 0;
      for (let i = 0; i < pts.length - 1; i++) {
        const d = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
        segLens.push(d);
        totalLen += d;
      }
      return { cx, cy, height, shrinkScale, pts, segLens, totalLen };
    }

    function sampleOutlineAt(pathInfo, p) {
      const targetDist = Math.max(0, Math.min(1, p)) * pathInfo.totalLen;
      const drawn = [pathInfo.pts[0]];
      let acc = 0;
      let tip = pathInfo.pts[0];

      for (let i = 0; i < pathInfo.segLens.length; i++) {
        const len = pathInfo.segLens[i];
        const a = pathInfo.pts[i];
        const b = pathInfo.pts[i + 1];
        if (acc + len <= targetDist) {
          drawn.push(b);
          tip = b;
          acc += len;
        } else {
          const frac = len > 0 ? (targetDist - acc) / len : 0;
          tip = { x: a.x + (b.x - a.x) * frac, y: a.y + (b.y - a.y) * frac };
          drawn.push(tip);
          break;
        }
      }
      return { drawn, tip };
    }

    function renderLightBeam(ctx, seqT, dt, w, h, masterAlpha) {
      if (seqT < SEQ_OPENING_END) return;

      const rawP = Math.max(0, Math.min(1, (seqT - SEQ_OPENING_END) / SEQ_OUTLINE_DUR));
      const traceP = easeInOutQuad(rawP);

      if (!state.beamSoundPlayed) {
        state.beamSoundPlayed = true;
        playCrystalTone(5);
      }

      if (rawP > 0 && rawP < 1) {
        const pathInfo = getTOutlinePath(w, h, seqT);
        const { tip } = sampleOutlineAt(pathInfo, traceP);

        for (let i = 0; i < crystals.length; i++) {
          const c = crystals[i];
          const dist = Math.hypot(c.sx - tip.x, c.sy - tip.y);
          if (dist < 105) {
            c.energy = Math.max(c.energy, (1 - dist / 105) * 1.0);
          }
        }

        for (let k = 0; k < 4; k++) {
          const ang = Math.random() * Math.PI * 2;
          const spd = 14 + Math.random() * 50;
          beamSparks.push({
            x: tip.x + (Math.random() - 0.5) * 6,
            y: tip.y + (Math.random() - 0.5) * 6,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            life: 0.6 + Math.random() * 0.5,
            maxLife: 1.1,
            r: 0.9 + Math.random() * 1.9,
            color: k % 3 === 0 ? '#ffffff' : (k % 3 === 1 ? '#fde68a' : '#f0abfc')
          });
        }

        const originX = w * 0.16;
        const originY = -h * 0.06;
        ctx.save();
        ctx.globalAlpha = masterAlpha;
        const rayGrad = ctx.createLinearGradient(originX, originY, tip.x, tip.y);
        rayGrad.addColorStop(0, 'rgba(255, 250, 225, 0)');
        rayGrad.addColorStop(0.55, 'rgba(240, 171, 252, 0.24)');
        rayGrad.addColorStop(0.9, 'rgba(255, 248, 210, 0.72)');
        rayGrad.addColorStop(1, 'rgba(255, 255, 255, 0.98)');

        ctx.strokeStyle = rayGrad;
        ctx.lineWidth = 8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(originX, originY);
        ctx.lineTo(tip.x, tip.y);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.96)';
        ctx.lineWidth = 2.0;
        ctx.shadowColor = '#fde68a';
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.moveTo(originX, originY);
        ctx.lineTo(tip.x, tip.y);
        ctx.stroke();

        const flare = ctx.createRadialGradient(tip.x, tip.y, 1, tip.x, tip.y, 38);
        flare.addColorStop(0, '#ffffff');
        flare.addColorStop(0.25, 'rgba(255, 242, 185, 0.94)');
        flare.addColorStop(0.6, 'rgba(232, 121, 249, 0.34)');
        flare.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = flare;
        ctx.beginPath();
        ctx.arc(tip.x, tip.y, 38, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(tip.x - 20, tip.y);
        ctx.lineTo(tip.x + 20, tip.y);
        ctx.moveTo(tip.x, tip.y - 20);
        ctx.lineTo(tip.x, tip.y + 20);
        ctx.stroke();
        ctx.restore();
      }

      for (let i = beamSparks.length - 1; i >= 0; i--) {
        const sp = beamSparks[i];
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.life -= dt;
        if (sp.life <= 0) {
          beamSparks.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = masterAlpha * Math.min(1, sp.life / sp.maxLife);
        ctx.fillStyle = sp.color;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    function renderProjectedLetter(ctx, seqT, t, w, h, masterAlpha) {
      if (seqT < SEQ_OPENING_END) return;

      const txt = (state.projectedLetter || 'T').trim() || 'T';
      const isDefaultT = txt.toUpperCase() === 'T';
      const rawP = Math.max(0, Math.min(1, (seqT - SEQ_OPENING_END) / SEQ_OUTLINE_DUR));
      const traceP = easeInOutQuad(rawP);

      if (!state.revealSoundPlayed && rawP > 0.85) {
        state.revealSoundPlayed = true;
        playRevealChord();
      }

      const pathInfo = getTOutlinePath(w, h, t);
      ctx.save();
      ctx.globalAlpha = masterAlpha;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (isDefaultT) {
        const { drawn } = sampleOutlineAt(pathInfo, traceP);
        if (drawn.length > 1) {
          const pulse = 0.88 + 0.12 * Math.sin(t * 2.6);
          const traceSubpath = () => {
            ctx.beginPath();
            ctx.moveTo(drawn[0].x, drawn[0].y);
            for (let i = 1; i < drawn.length; i++) {
              ctx.lineTo(drawn[i].x, drawn[i].y);
            }
            if (rawP >= 0.999) ctx.closePath();
          };

          // Layer 1: Wide prismatic violet-pink outer glow (scales gracefully as "T" shrinks onto tree!)
          const lineScale = Math.max(0.28, pathInfo.shrinkScale || 1);
          traceSubpath();
          ctx.strokeStyle = `rgba(232, 121, 249, ${(0.28 * pulse).toFixed(3)})`;
          ctx.lineWidth = 14 * lineScale;
          ctx.shadowColor = 'rgba(232, 121, 249, 0.85)';
          ctx.shadowBlur = 24 * lineScale;
          ctx.stroke();

          // Layer 2: Shifting rose-gold-cyan luminous rim
          const shift = Math.sin(t * 1.4) * pathInfo.height * 0.35;
          const rimGrad = ctx.createLinearGradient(
            pathInfo.cx - pathInfo.height * 0.45 + shift,
            pathInfo.cy - pathInfo.height * 0.5,
            pathInfo.cx + pathInfo.height * 0.45 + shift,
            pathInfo.cy + pathInfo.height * 0.5
          );
          rimGrad.addColorStop(0, '#ffffff');
          rimGrad.addColorStop(0.32, '#f9a8d4');
          rimGrad.addColorStop(0.65, '#7dd3fc');
          rimGrad.addColorStop(1, '#fef08a');

          traceSubpath();
          ctx.strokeStyle = rimGrad;
          ctx.lineWidth = Math.max(1.5, 4.5 * lineScale);
          ctx.shadowColor = 'rgba(255, 240, 200, 0.9)';
          ctx.shadowBlur = 12 * lineScale;
          ctx.stroke();

          // Layer 3: Crisp bright white inner filament
          traceSubpath();
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.98)';
          ctx.lineWidth = Math.max(0.9, 1.8 * lineScale);
          ctx.shadowBlur = 4 * lineScale;
          ctx.stroke();

          // Subtle twinkling vertex light glints
          for (let i = 0; i < drawn.length - 1; i++) {
            const pt = drawn[i];
            const tw = 0.35 + 0.65 * Math.sin(t * 3.2 + i * 1.4);
            ctx.globalAlpha = masterAlpha * tw * 0.85;
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, 2.0, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      } else {
        const minDim = Math.min(w, h);
        const baseScale = txt.length === 1 ? 0.38 : (txt.length === 2 ? 0.26 : (txt.length === 3 ? 0.20 : 0.15));
        const shrinkMul = pathInfo.shrinkScale || 1;
        const fontSize = Math.max(12, Math.round(minDim * baseScale * (0.85 + 0.15 * state.zoom) * shrinkMul));

        ctx.font = `900 ${fontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.setLineDash([fontSize * 3.8 * traceP, fontSize * 4.2]);

        ctx.strokeStyle = 'rgba(232, 121, 249, 0.45)';
        ctx.lineWidth = Math.max(2, 10 * shrinkMul);
        ctx.shadowColor = 'rgba(232, 121, 249, 0.9)';
        ctx.shadowBlur = 20 * shrinkMul;
        ctx.strokeText(txt, pathInfo.cx, pathInfo.cy);

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(1, 2.6 * shrinkMul);
        ctx.shadowColor = '#fde68a';
        ctx.shadowBlur = 10 * shrinkMul;
        ctx.strokeText(txt, pathInfo.cx, pathInfo.cy);
      }

      // Launch shimmering mini-"T" stardust trails flying outward from shrinking "T" onto the tree's spiral light garlands!
      const convP = getTreeConvergeProgress();
      if (convP > 0.22 && convP < 0.98) {
        const tm = getTreeScreenMetrics(w, h);
        const txt = (state.projectedLetter || 'T').trim().toUpperCase() || 'T';
        for (let i = 0; i < garlandTrailTargets.length; i++) {
          const gt = garlandTrailTargets[i];
          const delay = 0.22 + (i / garlandTrailTargets.length) * 0.26;
          const flyRaw = (convP - delay) / 0.42;
          if (flyRaw <= 0) continue;
          const flyClamped = Math.min(1, flyRaw);
          const flyE = easeInOutCubic(flyClamped);

          const ribbonR = 0.015 + Math.pow(gt.p, 0.92) * 0.56 + 0.036;
          const tx = Math.cos(gt.ang) * ribbonR;
          const ty = -0.84 + gt.p * 1.38 + 0.052;
          const tz = Math.sin(gt.ang) * ribbonR;
          const proj = projectTreePoint(tx, ty, tz, convP * 0.55, tm);

          const arc = Math.sin(flyClamped * Math.PI);
          const midArcX = (i % 2 === 0 ? 1 : -1) * tm.scale * 0.26;
          const curX = pathInfo.cx + (proj.sx - pathInfo.cx) * flyE + arc * midArcX;
          const curY = pathInfo.cy + (proj.sy - pathInfo.cy) * flyE - arc * tm.scale * 0.12;
          const miniH = Math.max(10, (12 + gt.p * 8) * (0.45 + 0.55 * flyE));
          const trailAlpha = masterAlpha * Math.min(1, flyClamped * 2.2) * (1 - Math.max(0, (convP - 0.80) / 0.20));

          if (trailAlpha <= 0.02) continue;
          ctx.save();
          ctx.globalAlpha = trailAlpha;

          // Luminous stardust ribbon tail behind flying mini-T
          const prevE = easeInOutCubic(Math.max(0, flyClamped - 0.14));
          const prevArc = Math.sin(Math.max(0, flyClamped - 0.14) * Math.PI);
          const prevX = pathInfo.cx + (proj.sx - pathInfo.cx) * prevE + prevArc * midArcX;
          const prevY = pathInfo.cy + (proj.sy - pathInfo.cy) * prevE - prevArc * tm.scale * 0.12;
          const tailGrad = ctx.createLinearGradient(curX, curY, prevX, prevY);
          tailGrad.addColorStop(0, 'rgba(255, 248, 210, 0.92)');
          tailGrad.addColorStop(1, 'rgba(255, 200, 120, 0)');
          ctx.strokeStyle = tailGrad;
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(curX, curY);
          ctx.lineTo(prevX, prevY);
          ctx.stroke();

          // Glowing miniature crystal letter arriving onto the spiral light garland
          ctx.translate(curX, curY);
          ctx.font = `900 ${miniH.toFixed(1)}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.shadowColor = '#fde68a';
          ctx.shadowBlur = 10;
          ctx.fillStyle = '#fef08a';
          ctx.fillText(txt, 0, 0);
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.0;
          ctx.strokeText(txt, 0, 0);
          ctx.restore();
        }
      }

      ctx.restore();
    }

    // -----------------------------------------------------------------------
    // Main Step & Render (Draws in CSS pixels with dpr transform)
    // -----------------------------------------------------------------------
    function renderBackground(ctx, dt, t, w, h, dpr, bgAlpha) {
      if (bgAlpha <= 0.005) return;
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = bgAlpha;

      // 1. Deep Cosmic Gradient
      const bg = ctx.createRadialGradient(w * 0.5, h * 0.45, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.85);
      bg.addColorStop(0, '#120829');
      bg.addColorStop(0.45, '#08051a');
      bg.addColorStop(1, '#020108');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // 2. Soft Multi-Color Cosmic Nebulae
      for (let i = 0; i < nebulae.length; i++) {
        const n = nebulae[i];
        const nx = (n.x + Math.sin(t * n.drift + n.phase) * 0.04) * w;
        const ny = (n.y + Math.cos(t * n.drift + n.phase) * 0.04) * h;
        const nr = n.radius * Math.max(w, h);
        const g = ctx.createRadialGradient(nx, ny, 0, nx, ny, nr);
        g.addColorStop(0, n.color);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }

      // 3. Distant Twinkling Starfield
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const a = (0.2 + 0.8 * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase))) * bgAlpha;
        ctx.globalAlpha = a;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = bgAlpha;

      // 4. Occasional Background Shooting Stars
      shootTimer -= dt;
      if (shootTimer <= 0) {
        spawnShootingStar();
        shootTimer = 4.5 + Math.random() * 5.5;
      }
      for (let i = shootingStars.length - 1; i >= 0; i--) {
        const st = shootingStars[i];
        st.x += st.vx * dt;
        st.y += st.vy * dt;
        st.life -= dt * 1.1;
        if (st.life <= 0) {
          shootingStars.splice(i, 1);
          continue;
        }
        const mag = Math.hypot(st.vx, st.vy) || 1;
        const tx = st.x - (st.vx / mag) * st.len;
        const ty = st.y - (st.vy / mag) * st.len;
        const sg = ctx.createLinearGradient(st.x, st.y, tx, ty);
        sg.addColorStop(0, `rgba(255,255,255,${(st.life * bgAlpha).toFixed(2)})`);
        sg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.strokeStyle = sg;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(st.x, st.y);
        ctx.lineTo(tx, ty);
        ctx.stroke();
      }

      ctx.restore();
    }

    function updateAndRenderForeground(ctx, dt, t, w, h, dpr, masterAlpha) {
      if (masterAlpha <= 0.005) return;
      state.width = w;
      state.height = h;
      state.seqElapsed += dt;
      if (state.morphElapsed < state.morphDuration) {
        state.morphElapsed = Math.min(state.morphDuration, state.morphElapsed + dt);
      }

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = 'source-over';

      // Camera rotation & zoom inertia
      const autoRot = state.motionMode === 1 ? 0.22 : 0.085;
      if (!state.isDragging) {
        state.camRotY += (autoRot + state.velY) * dt;
        state.velY *= Math.pow(0.08, dt);
      }
      state.camRotX += (state.targetRotX - state.camRotX) * Math.min(1, dt * 5);
      state.zoom += (state.targetZoom - state.zoom) * Math.min(1, dt * 6);

      const cx = w / 2;
      const cy = h / 2;
      const fov = Math.min(w, h) * 0.92;
      const behind = [];
      const front = [];
      const gatheringActive = state.seqElapsed >= SEQ_GATHER_START;
      const convP = getTreeConvergeProgress();
      const treeConverging = convP > 0;
      const pathInfo = gatheringActive ? getTOutlinePath(w, h, t) : null;
      const treeMetrics = treeConverging ? getTreeScreenMetrics(w, h) : null;
      const fgAlpha = masterAlpha * getMorphFgFadeFactor();

      if (gatheringActive && !state.gatherSoundPlayed) {
        state.gatherSoundPlayed = true;
        playRevealChord();
        shockwaves.push({ x: pathInfo.cx, y: pathInfo.cy, r: 16, life: 1.25, color: '#fde68a' });
        shockwaves.push({ x: pathInfo.cx, y: pathInfo.cy, r: 4, life: 1.45, color: '#f0abfc' });
      }

      if (treeConverging && !state.treeConvergeSoundPlayed) {
        state.treeConvergeSoundPlayed = true;
        playRevealChord();
        shockwaves.push({ x: treeMetrics.cx, y: treeMetrics.cy, r: 12, life: 1.35, color: '#34d399' });
        shockwaves.push({ x: treeMetrics.cx, y: treeMetrics.cy, r: 28, life: 1.2, color: '#fde68a' });
      }

      const morphRaw = state.morphDuration > 0 ? Math.min(1, state.morphElapsed / state.morphDuration) : 1;
      const morphEase = 1 - Math.pow(1 - morphRaw, 3);
      const shrinkScale = pathInfo ? (pathInfo.shrinkScale || 1) : 1;

      for (let i = 0; i < crystals.length; i++) {
        const c = crystals[i];
        c.spinAngle += (c.spinSpeed + c.energy * 3.5) * dt;
        if (c.energy > 0) c.energy = Math.max(0, c.energy - dt * 1.15);

        let px = c.x;
        let py = c.y + Math.sin(t * 0.9 + c.driftPhase) * c.driftAmp;
        let pz = c.z;

        // Remaining Christmas Tree crystals gracefully orbit around "T" while waiting to form the Tree!
        if ((state.motionMode === 1 && !gatheringActive) || (c.role === 'tree' && gatheringActive && !treeConverging)) {
          c.orbitAngle += c.orbitSpeed * dt * (c.role === 'tree' ? 1.15 : 1.8);
          px = Math.cos(c.orbitAngle) * c.baseR;
          pz = Math.sin(c.orbitAngle) * c.baseR;
        }

        const p = project(px, py, pz, cx, cy, fov);
        let curSx = p ? p.sx : (cx + px * 0.8);
        let curSy = p ? p.sy : (cy + py * 0.8);
        let curSize = p ? (c.size * p.scale) : (c.size * 0.7);
        let curZ = p ? p.z : 100;

        // Smooth morph-out from shattered butterfly shard coordinates into 3D space
        if (c.hasMorphOrigin && morphRaw < 1) {
          curSx = c.originSx + (curSx - c.originSx) * morphEase;
          curSy = c.originSy + (curSy - c.originSy) * morphEase;
          curSize = c.originSize + (curSize - c.originSize) * morphEase;
        } else if (c.role === 'letter' && gatheringActive && pathInfo) {
          // Letter "T" crystals fill "T" densely — then shrink & glide together with "T" onto the tree's light garland!
          const gElapsed = state.seqElapsed - SEQ_GATHER_START - c.gatherDelay;
          if (gElapsed > 0) {
            const rawG = Math.min(1, gElapsed / c.gatherDur);
            const easeG = easeInOutCubic(rawG);

            const goalX = pathInfo.cx + c.txNorm * pathInfo.height + Math.sin(t * 1.6 + c.driftPhase) * (1.4 * shrinkScale);
            const goalY = pathInfo.cy + c.tyNorm * pathInfo.height + Math.cos(t * 1.4 + c.driftPhase) * (1.4 * shrinkScale);
            const baseGoalSize = Math.max(2.6, c.size * (0.76 + 0.22 * (0.85 + 0.15 * state.zoom)));
            const goalSize = Math.max(0.85, baseGoalSize * (0.28 + 0.72 * shrinkScale));

            const arc = Math.sin(rawG * Math.PI);
            curSx = curSx + (goalX - curSx) * easeG + arc * c.swirlX * (1 - easeG * 0.4);
            curSy = curSy + (goalY - curSy) * easeG + arc * c.swirlY * (1 - easeG * 0.4);
            curSize = curSize + (goalSize - curSize) * easeG;
            curZ = curZ * (1 - easeG) + ((i % 20) - 10) * easeG;

            if (rawG > 0.05 && rawG < 0.94) {
              c.energy = Math.max(c.energy, arc * 0.75);
            }
            if (treeConverging) {
              c.energy = Math.max(c.energy, 0.55 * Math.sin(convP * Math.PI));
            }
          } else if (!p) {
            continue;
          }
        } else if (c.role === 'tree' && treeConverging && treeMetrics) {
          // Remaining ~460 Christmas Tree crystals spiral inward from cosmos directly into the 3D Christmas Tree silhouette!
          const tElapsed = state.seqElapsed - SEQ_TREE_CONVERGE_START - c.treeConvergeDelay;
          if (tElapsed > 0) {
            const rawT = Math.min(1, tElapsed / c.treeConvergeDur);
            const easeT = easeInOutCubic(rawT);
            const swirlRot = (1 - easeT) * 2.4 + convP * 0.45;
            const projTree = projectTreePoint(c.treeX, c.treeY, c.treeZ, swirlRot, treeMetrics);

            const arc = Math.sin(rawT * Math.PI);
            curSx = curSx + (projTree.sx - curSx) * easeT + arc * c.swirlX * 0.65;
            curSy = curSy + (projTree.sy - curSy) * easeT + arc * c.swirlY * 0.45;
            const goalSize = Math.max(1.8, c.size * 0.62);
            curSize = curSize + (goalSize - curSize) * easeT;
            curZ = curZ * (1 - easeT) + (projTree.rz * 120) * easeT;
            c.energy = Math.max(c.energy, arc * 0.92);
          } else if (!p) {
            continue;
          }
        } else if (!p) {
          continue;
        }

        const distToPointer = Math.hypot(curSx - state.pointerX, curSy - state.pointerY);
        if (distToPointer < 64) {
          c.energy = Math.max(c.energy, (1 - distToPointer / 64) * 0.55);
        }

        if (curSize < 0.65) continue;

        c.sx = curSx;
        c.sy = curSy;
        c.sr = Math.max(16, curSize * 1.6);

        const entry = { c, sx: curSx, sy: curSy, size: curSize, z: curZ };
        if (curZ >= -40) behind.push(entry);
        else front.push(entry);
      }

      behind.sort((a, b) => b.z - a.z);
      front.sort((a, b) => b.z - a.z);

      for (let i = 0; i < behind.length; i++) {
        const item = behind[i];
        drawFacetedCrystal(ctx, item.c, item.sx, item.sy, item.size, t, fgAlpha);
      }

      renderProjectedLetter(ctx, state.seqElapsed, t, w, h, fgAlpha);

      for (let i = 0; i < front.length; i++) {
        const item = front[i];
        drawFacetedCrystal(ctx, item.c, item.sx, item.sy, item.size, t, fgAlpha);
      }

      renderLightBeam(ctx, state.seqElapsed, dt, w, h, fgAlpha);

      for (let i = shockwaves.length - 1; i >= 0; i--) {
        const sw = shockwaves[i];
        sw.r += 165 * dt;
        sw.life -= dt * 1.4;
        if (sw.life <= 0) {
          shockwaves.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.strokeStyle = sw.color;
        ctx.globalAlpha = fgAlpha * sw.life * 0.75;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      ctx.restore();
    }

    // -----------------------------------------------------------------------
    // Interactive Camera & Crystal Tap Handlers
    // -----------------------------------------------------------------------
    function onPointerDown(clientX, clientY) {
      state.isDragging = true;
      state.lastX = clientX;
      state.lastY = clientY;
      state.downX = clientX;
      state.downY = clientY;
      state.velY = 0;
    }

    function onPointerMove(clientX, clientY) {
      state.pointerX = clientX;
      state.pointerY = clientY;
      if (!state.isDragging) return;
      const dx = clientX - state.lastX;
      const dy = clientY - state.lastY;
      state.camRotY += dx * 0.0065;
      state.velY = dx * 0.032;
      state.targetRotX = Math.max(-0.7, Math.min(0.7, state.targetRotX + dy * 0.0045));
      state.lastX = clientX;
      state.lastY = clientY;
    }

    function onPointerUp(clientX, clientY) {
      if (!state.isDragging) return;
      state.isDragging = false;
      const moved = Math.hypot(clientX - state.downX, clientY - state.downY);
      if (moved < 10) {
        let hit = null;
        let bestDist = 55;
        for (let i = 0; i < crystals.length; i++) {
          const c = crystals[i];
          const d = Math.hypot(clientX - c.sx, clientY - c.sy);
          if (d < Math.max(24, c.sr) && d < bestDist) {
            bestDist = d;
            hit = c;
          }
        }
        if (hit) {
          hit.energy = 1.0;
          const pal = CRYSTAL_PALETTES[hit.paletteIdx];
          shockwaves.push({ x: hit.sx, y: hit.sy, r: 8, life: 1.0, color: pal.main });
          playCrystalTone(hit.paletteIdx);
          for (let i = 0; i < crystals.length; i++) {
            const other = crystals[i];
            const d2 = Math.hypot(other.sx - hit.sx, other.sy - hit.sy);
            if (d2 < 140) {
              other.energy = Math.max(other.energy, (1 - d2 / 140) * 0.75);
            }
          }
        } else {
          shockwaves.push({ x: clientX, y: clientY, r: 6, life: 0.85, color: '#c084fc' });
        }
      }
    }

    function onWheel(deltaY) {
      state.targetZoom = Math.max(0.6, Math.min(1.85, state.targetZoom - deltaY * 0.0009));
    }

    function setProjectedLetter(text) {
      const clean = (text || 'T').trim().slice(0, 4).toUpperCase() || 'T';
      state.projectedLetter = clean;
      assignCrystalTargets(clean);
      sampleLetterSparkles(clean);
    }

    function setSoundEnabled(enabled) {
      state.soundEnabled = !!enabled;
    }

    function setMotionMode(mode) {
      state.motionMode = mode ? 1 : 0;
    }

    function setDensityIdx(idx) {
      state.densityIdx = idx % DENSITY_LEVELS.length;
      populateCrystals(DENSITY_LEVELS[state.densityIdx].count);
    }

    function setTreeConvergeEnabled(enabled) {
      state.treeConvergeEnabled = !!enabled;
    }

    function resize(w, h) {
      state.width = w;
      state.height = h;
    }

    // Bootstrap immediately
    initUniverse();
    populateCrystals(DENSITY_LEVELS[state.densityIdx].count);
    sampleLetterSparkles(state.projectedLetter);

    return {
      state,
      SEQ_TREE_CONVERGE_START,
      SEQ_TREE_CONVERGE_DUR,
      renderBackground,
      updateAndRenderForeground,
      seedFromScreenPoints,
      restartSequence,
      getTreeConvergeProgress,
      getCosmicBgFadeFactor,
      getMorphFgFadeFactor,
      setTreeConvergeEnabled,
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onWheel,
      setProjectedLetter,
      setSoundEnabled,
      setMotionMode,
      setDensityIdx,
      resize
    };
  }

  global.createCrystalUniverseEngine = createCrystalUniverseEngine;
})(window);
