/* ==========================================================================
   Vườn Bó Hoa Ánh Sáng Tinh Tú — Interactive Luminous Flower Garden Engine
   Stage 1 (0.0s -> 1.85s): Transparent canvas over live 3D Christmas Tree!
     12 luminous flower bouquets soar out FIRST from the clicked crystal gift
     box in a flowing single-file ribbon ("hoa bay ra đầu tiên kéo thành hàng").
   Stage 2 (1.85s -> 3.45s): Smoothly blooms into the full starry Flower
     Garden tapestry (matching v_n_b_hoa_nh_s_ng_tinh_t.html) + hero pink
     bouquet + upward pinpoint stars + multicolor bokeh + tilted orbit track!
   ========================================================================== */
(function (global) {
  'use strict';

  const VARIETY_DEFS = [
    {
      key: 'pink',
      name: 'Hồng Anh Đào',
      auraInner: 'rgba(255, 160, 215, 0.34)',
      auraOuter: 'rgba(255, 105, 180, 0.09)',
      heartColor: '#ffd6eb'
    },
    {
      key: 'blue',
      name: 'Xanh Thiên Thanh',
      auraInner: 'rgba(110, 205, 255, 0.32)',
      auraOuter: 'rgba(70, 165, 255, 0.08)',
      heartColor: '#b8ecff'
    },
    {
      key: 'gold',
      name: 'Vàng Ánh Dương',
      auraInner: 'rgba(255, 210, 105, 0.32)',
      auraOuter: 'rgba(255, 170, 60, 0.08)',
      heartColor: '#fff0b3'
    },
    {
      key: 'purple',
      name: 'Tím Tinh Vân',
      auraInner: 'rgba(195, 130, 255, 0.32)',
      auraOuter: 'rgba(150, 80, 240, 0.08)',
      heartColor: '#e9ccff'
    },
    {
      key: 'ruby',
      name: 'Hồng Đỏ Ruby',
      auraInner: 'rgba(255, 85, 120, 0.32)',
      auraOuter: 'rgba(220, 40, 85, 0.08)',
      heartColor: '#ffb3c6'
    }
  ];

  function rand(min, max) {
    return Math.random() * (max - min) + min;
  }

  function clamp01(x) {
    return Math.max(0, Math.min(1, x));
  }

  function smoothstep(edge0, edge1, x) {
    const t = clamp01((x - edge0) / Math.max(0.0001, edge1 - edge0));
    return t * t * (3 - 2 * t);
  }

  function easeOutCubic(x) {
    return 1 - Math.pow(1 - clamp01(x), 3);
  }

  function createFlowerGardenEngine(canvas) {
    const ctx = canvas.getContext('2d');
    const assets = global.FLOWER_ASSETS || {};

    const varieties = VARIETY_DEFS.map((def) => {
      const img = new Image();
      if (assets[def.key]) img.src = assets[def.key];
      return Object.assign({ img }, def);
    });

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let isActive = false;
    let rafId = null;
    let startTimestamp = 0;

    let originX = width * 0.5;
    let originY = height * 0.78;

    let targetTiltX = 0;
    let targetTiltY = 0;
    let tiltX = 0;
    let tiltY = 0;

    let pinpointStars = [];
    let bokehOrbs = [];
    let interactiveSparks = [];
    let floatingBouquets = [];
    let paradeFlowers = [];
    let ribbonMotes = [];
    let orbitDust = [];

    function getOrbitGeometry() {
      const isNarrow = width < 680;
      const cx = width * 0.5;
      const cy = height * 0.50;
      const rx = isNarrow ? width * 0.42 : Math.min(width * 0.40, 480);
      const ry = isNarrow ? height * 0.25 : Math.min(height * 0.24, 195);
      const tilt = isNarrow ? -0.18 : -0.25;
      return { cx, cy, rx, ry, tilt };
    }

    // Shared single-file sweeping cubic Bezier ribbon curve from the clicked crystal gift box
    // -> sweeps gracefully up-left -> soars across upper sky -> merges tangentially into right rim of 3D orbit!
    function sampleParadePoint(u, startX, startY) {
      const t = clamp01(u);
      const { cx, cy, rx, ry, tilt } = getOrbitGeometry();
      const cosT = Math.cos(tilt);
      const sinT = Math.sin(tilt);

      const p0x = startX !== undefined ? startX : originX;
      const p0y = startY !== undefined ? startY : originY;

      // Control point 1: lifts cleanly out & sweeps toward the left side of the tree
      const p1x = Math.max(width * 0.05, cx - rx * 1.15);
      const p1y = Math.min(height * 0.72, Math.max(cy + ry * 0.12, p0y - height * 0.14));

      // Control point 2: arcs gracefully high across the upper sky
      const p2x = cx - rx * 0.08;
      const p2y = Math.max(height * 0.06, cy - ry * 1.56);

      // End point: exact right-hand entry on the tilted 3D elliptical orbit (a = 0.05 rad)
      const endA = 0.05;
      const ex = Math.cos(endA) * rx;
      const ey = Math.sin(endA) * ry;
      const p3x = cx + ex * cosT - ey * sinT;
      const p3y = cy + ex * sinT + ey * cosT;

      const mt = 1 - t;
      const mt2 = mt * mt;
      const t2 = t * t;

      const x = mt2 * mt * p0x + 3 * mt2 * t * p1x + 3 * mt * t2 * p2x + t2 * t * p3x;
      const y = mt2 * mt * p0y + 3 * mt2 * t * p1y + 3 * mt * t2 * p2y + t2 * t * p3y;

      // Exact curve derivative for smooth flight orientation
      const dx = 3 * mt2 * (p1x - p0x) + 6 * mt * t * (p2x - p1x) + 3 * t2 * (p3x - p2x);
      const dy = 3 * mt2 * (p1y - p0y) + 6 * mt * t * (p2y - p1y) + 3 * t2 * (p3y - p2y);

      return { x, y, dx, dy, angle: Math.atan2(dy, dx) };
    }

    function createFloatingBouquet(nx, ny, sizeScale, depth, flipX, varietyIdx, customAngle) {
      return {
        nx,
        ny,
        sizeScale,
        depth,
        flipX,
        varietyIdx: ((varietyIdx % varieties.length) + varieties.length) % varieties.length,
        baseAngle: customAngle !== undefined ? customAngle : rand(-0.42, 0.42),
        driftAmpX: rand(6, 18) * depth,
        driftAmpY: rand(8, 22) * depth,
        driftSpeedX: rand(0.24, 0.56),
        driftSpeedY: rand(0.28, 0.64),
        phase: rand(0, Math.PI * 2),
        pulseSpeed: rand(1.0, 2.0),
        alpha: Math.min(0.96, 0.46 + depth * 0.50),
        heartAngle: rand(0, Math.PI * 2),
        spawnScale: 0.01,
        bloomDelay: rand(1.95, 3.05),
        hasCustomPos: false,
        px: 0,
        py: 0,
        isHero: false
      };
    }

    function initParadeFlowers() {
      paradeFlowers = [];
      // 12 luminous flower bouquets flying out FIRST in single file (0.00s -> 0.94s departure!)
      const destAnchors = [
        { nx: 0.88, ny: 0.14 },
        { nx: 0.94, ny: 0.34 },
        { nx: 0.92, ny: 0.64 },
        { nx: 0.86, ny: 0.86 },
        { nx: 0.66, ny: 0.90 },
        { nx: 0.36, ny: 0.92 },
        { nx: 0.12, ny: 0.86 },
        { nx: 0.06, ny: 0.56 },
        { nx: 0.07, ny: 0.24 },
        { nx: 0.28, ny: 0.10 },
        { nx: 0.62, ny: 0.10 },
        { nx: 0.35, ny: 0.50 } // Final parade bouquet blooms right into the signature left-center pink hero!
      ];

      for (let i = 0; i < destAnchors.length; i++) {
        const isLastHero = i === destAnchors.length - 1;
        paradeFlowers.push({
          idx: i,
          varietyIdx: isLastHero ? 0 : (i % varieties.length),
          delay: i * 0.085,
          dur: 1.72,
          destNx: destAnchors[i].nx,
          destNy: destAnchors[i].ny,
          sizeScale: isLastHero ? 0.82 : rand(0.46, 0.64),
          flipX: i % 2 === 1,
          spinOffset: rand(-0.28, 0.28),
          phase: rand(0, Math.PI * 2),
          sparkAcc: 0,
          launched: false
        });
      }

      ribbonMotes = [];
      for (let i = 0; i < 64; i++) {
        ribbonMotes.push({
          u: i / 64,
          speed: rand(0.28, 0.44),
          perp: rand(-14, 14),
          size: rand(1.1, 2.8),
          phase: rand(0, Math.PI * 2),
          color: i % 3 === 0 ? '#fde68a' : (i % 3 === 1 ? '#ffb8df' : '#ffffff')
        });
      }
    }

    function initBouquets() {
      floatingBouquets = [];
      let cursor = 0;

      // 1. Dense 6x5 cosmic flower tapestry covering the full viewport (matching v_n_b_hoa_nh_s_ng_tinh_t.html)
      const cols = 6;
      const rows = 5;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const cellX = (c + 0.5) / cols + rand(-0.055, 0.055);
          const cellY = (r + 0.5) / rows + rand(-0.06, 0.06);
          const distCenter = Math.hypot((cellX - 0.5) * 1.1, (cellY - 0.5) * 1.35);
          const isCenter = distCenter < 0.27;
          const depth = isCenter ? rand(0.26, 0.40) : rand(0.42, 0.68);
          const scale = isCenter ? rand(0.32, 0.44) : rand(0.44, 0.66);
          const vIdx = (r * 2 + c + cursor) % varieties.length;
          cursor++;
          const b = createFloatingBouquet(
            Math.max(0.02, Math.min(0.98, cellX)),
            Math.max(0.02, Math.min(0.98, cellY)),
            scale,
            depth,
            (r + c) % 2 === 1,
            vIdx,
            rand(-0.45, 0.45)
          );
          // Bloom smoothly AFTER the initial parade ("sau khi bay 1 lúc rồi sẽ hiện như file html còn lại")
          b.bloomDelay = 1.95 + distCenter * 0.95;
          floatingBouquets.push(b);
        }
      }

      // 2. Mid-ground lush framing bouquets
      const midRing = [
        { nx: 0.05, ny: 0.14, scale: 0.64, depth: 0.72, flip: false, v: 1, a: -0.25 },
        { nx: 0.32, ny: 0.08, scale: 0.56, depth: 0.66, flip: true,  v: 2, a:  0.18 },
        { nx: 0.67, ny: 0.09, scale: 0.60, depth: 0.70, flip: false, v: 3, a: -0.15 },
        { nx: 0.94, ny: 0.15, scale: 0.66, depth: 0.72, flip: true,  v: 4, a:  0.22 },
        { nx: 0.05, ny: 0.48, scale: 0.60, depth: 0.68, flip: true,  v: 3, a: -0.18 },
        { nx: 0.95, ny: 0.48, scale: 0.66, depth: 0.72, flip: false, v: 2, a:  0.16 },
        { nx: 0.08, ny: 0.86, scale: 0.64, depth: 0.72, flip: false, v: 4, a:  0.26 },
        { nx: 0.35, ny: 0.92, scale: 0.54, depth: 0.66, flip: true,  v: 1, a: -0.20 },
        { nx: 0.68, ny: 0.90, scale: 0.58, depth: 0.70, flip: false, v: 0, a:  0.19 },
        { nx: 0.93, ny: 0.86, scale: 0.66, depth: 0.74, flip: true,  v: 3, a: -0.24 }
      ];
      midRing.forEach((p, idx) => {
        const b = createFloatingBouquet(p.nx, p.ny, p.scale, p.depth, p.flip, p.v, p.a);
        b.bloomDelay = 2.08 + (idx / midRing.length) * 0.85;
        floatingBouquets.push(b);
      });

      // 3. Foreground corner bouquets
      const foreRing = [
        { nx: 0.03, ny: 0.05, scale: 0.68, depth: 0.86, flip: false, v: 2, a:  0.22 },
        { nx: 0.96, ny: 0.06, scale: 0.68, depth: 0.88, flip: true,  v: 1, a: -0.24 },
        { nx: 0.03, ny: 0.94, scale: 0.70, depth: 0.90, flip: false, v: 3, a: -0.18 },
        { nx: 0.96, ny: 0.93, scale: 0.72, depth: 0.92, flip: true,  v: 4, a:  0.20 },
        { nx: 0.83, ny: 0.28, scale: 0.56, depth: 0.80, flip: true,  v: 0, a: -0.14 },
        { nx: 0.16, ny: 0.76, scale: 0.54, depth: 0.78, flip: false, v: 2, a:  0.16 }
      ];
      foreRing.forEach((p, idx) => {
        const b = createFloatingBouquet(p.nx, p.ny, p.scale, p.depth, p.flip, p.v, p.a);
        b.bloomDelay = 2.25 + idx * 0.10;
        floatingBouquets.push(b);
      });

      // Signature Hero Pink Bouquet slightly left-center behind the floating Envelope & Orbiting Photos
      const hero = createFloatingBouquet(0.35, 0.50, 0.96, 0.82, false, 0, -0.08);
      hero.alpha = 0.94;
      hero.bloomDelay = 2.15;
      hero.isHero = true;
      floatingBouquets.push(hero);

      floatingBouquets.sort((a, b) => a.depth - b.depth);
    }

    function initParticles() {
      pinpointStars = [];
      bokehOrbs = [];
      orbitDust = [];

      const areaFactor = Math.max(0.75, (width * height) / (1024 * 576));
      const starCount = Math.min(420, Math.floor(320 * areaFactor));
      const starColors = ['#ffffff', '#ffffff', '#ffffff', '#ffd6eb', '#ff99cc', '#d4f5ff', '#fff0b3'];
      for (let i = 0; i < starCount; i++) {
        pinpointStars.push({
          x: rand(0, width),
          y: rand(0, height),
          size: rand(0.65, 1.85),
          color: starColors[Math.floor(Math.random() * starColors.length)],
          vy: -rand(0.45, 1.3),
          vx: rand(0.04, 0.22),
          waveAmp: rand(0.08, 0.28),
          waveFreq: rand(0.8, 2.2),
          phase: rand(0, Math.PI * 2),
          twinkleSpeed: rand(1.8, 5.2),
          alpha: rand(0.35, 0.98)
        });
      }

      const bokehColors = [
        { core: '#ffffff', halo: 'rgba(77, 255, 136, 0.85)', outer: 'rgba(77, 255, 136, 0)' },
        { core: '#ffffff', halo: 'rgba(77, 243, 255, 0.85)', outer: 'rgba(77, 243, 255, 0)' },
        { core: '#ffffff', halo: 'rgba(255, 77, 196, 0.85)', outer: 'rgba(255, 77, 196, 0)' },
        { core: '#ffffff', halo: 'rgba(184, 102, 255, 0.85)', outer: 'rgba(184, 102, 255, 0)' },
        { core: '#ffffff', halo: 'rgba(255, 230, 89, 0.85)', outer: 'rgba(255, 230, 89, 0)' },
        { core: '#ffffff', halo: 'rgba(255, 150, 210, 0.85)', outer: 'rgba(255, 150, 210, 0)' },
        { core: '#ffffff', halo: 'rgba(235, 245, 255, 0.85)', outer: 'rgba(235, 245, 255, 0)' }
      ];
      for (let i = 0; i < 58; i++) {
        bokehOrbs.push({
          x: rand(0, width),
          y: rand(0, height),
          radius: rand(2.8, 6.6),
          cObj: bokehColors[i % bokehColors.length],
          vy: -rand(0.55, 1.4),
          vx: rand(0.05, 0.24),
          phase: rand(0, Math.PI * 2),
          pulseSpeed: rand(1.4, 3.6)
        });
      }

      for (let i = 0; i < 84; i++) {
        orbitDust.push({
          angle: (i / 84) * Math.PI * 2 + rand(-0.04, 0.04),
          speed: rand(0.24, 0.42),
          radialJitter: rand(-14, 14),
          size: rand(0.9, 2.3),
          phase: rand(0, Math.PI * 2),
          color: i % 3 === 0 ? '#fde68a' : (i % 3 === 1 ? '#ffd6eb' : '#ffffff')
        });
      }
    }

    function drawMiniHeart(x, y, size, rot, color, alpha) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.scale(size * 0.12, size * 0.12);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, 3);
      ctx.bezierCurveTo(0, 0, -5, -4, -9, 0);
      ctx.bezierCurveTo(-13, 4, -8, 11, 0, 16);
      ctx.bezierCurveTo(8, 11, 13, 4, 9, 0);
      ctx.bezierCurveTo(5, -4, 0, 0, 0, 3);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    function spawnBurst(bx, by, count) {
      const colors = ['#ffffff', '#ff85c2', '#ff4da6', '#ffe680', '#66f7ff', '#70ff94', '#ffd9ec'];
      for (let i = 0; i < count; i++) {
        const angle = rand(0, Math.PI * 2);
        const speed = rand(0.9, 5.0);
        interactiveSparks.push({
          x: bx + rand(-8, 8),
          y: by + rand(-8, 8),
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - rand(0.2, 0.8),
          size: rand(1.6, 3.9),
          isHeart: Math.random() < 0.48,
          rot: rand(-0.5, 0.5),
          color: colors[Math.floor(Math.random() * colors.length)],
          life: 1.0,
          decay: rand(0.012, 0.025)
        });
      }
    }

    function spawnBouquetAt(x, y) {
      const b = createFloatingBouquet(
        x / Math.max(1, width),
        y / Math.max(1, height),
        rand(0.36, 0.62),
        rand(0.55, 0.92),
        Math.random() < 0.5,
        Math.floor(Math.random() * varieties.length),
        rand(-0.38, 0.38)
      );
      b.hasCustomPos = true;
      b.px = x;
      b.py = y;
      b.bloomDelay = 0;
      floatingBouquets.push(b);
      if (floatingBouquets.length > 68) {
        floatingBouquets.splice(47, 1);
      }
    }

    // Glowing golden-pink stardust ribbon stream guiding Flowers -> Photos -> Envelope single-file out of the gift box
    function drawParadeRibbon(time, elapsed) {
      const fadeIn = smoothstep(0.0, 0.35, elapsed);
      const fadeOut = 1 - smoothstep(3.0, 4.15, elapsed);
      const alpha = fadeIn * fadeOut;
      if (alpha <= 0.01) return;

      const maxU = clamp01(elapsed / 1.35);

      ctx.save();
      ctx.beginPath();
      const steps = 42;
      for (let i = 0; i <= steps; i++) {
        const u = (i / steps) * maxU;
        const pt = sampleParadePoint(u, originX, originY);
        if (i === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.strokeStyle = `rgba(255, 224, 168, ${(0.34 * alpha).toFixed(3)})`;
      ctx.lineWidth = 2.0;
      ctx.setLineDash([8, 10]);
      ctx.lineDashOffset = -time * 48;
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.strokeStyle = `rgba(255, 168, 220, ${(0.14 * alpha).toFixed(3)})`;
      ctx.lineWidth = 12;
      ctx.stroke();

      // Gliding ribbon dust sparkles flowing forward along the line
      for (let i = 0; i < ribbonMotes.length; i++) {
        const m = ribbonMotes[i];
        const u = (m.u + elapsed * m.speed) % 1;
        if (u > maxU) continue;
        const pt = sampleParadePoint(u, originX, originY);
        const len = Math.hypot(pt.dx, pt.dy) || 1;
        const nx = -pt.dy / len;
        const ny = pt.dx / len;
        const wave = Math.sin(time * 4 + m.phase) * 4;
        const mx = pt.x + nx * (m.perp + wave);
        const my = pt.y + ny * (m.perp + wave);
        const tw = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(time * 3.8 + m.phase), 2);
        const edgeFade = Math.sin(u * Math.PI);
        ctx.globalAlpha = alpha * tw * edgeFade * 0.92;
        ctx.fillStyle = m.color;
        ctx.beginPath();
        ctx.arc(mx, my, m.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      ctx.globalAlpha = 1;
    }

    // Wave 1: 12 luminous flower bouquets flying out FIRST in single file ("hoa bay ra đầu tiên kéo thành hàng")
    function drawParadeFlowers(time, elapsed, baseSize) {
      if (elapsed > 3.95) return;

      for (let i = 0; i < paradeFlowers.length; i++) {
        const pf = paradeFlowers[i];
        const localT = elapsed - pf.delay;
        if (localT < 0) continue;

        if (!pf.launched) {
          pf.launched = true;
          spawnBurst(originX, originY, 6);
        }

        const rawU = localT / pf.dur;
        if (rawU > 1.48) continue;

        const variety = varieties[pf.varietyIdx] || varieties[0];
        const img = variety.img;
        if (!img || !img.complete || img.naturalWidth === 0) continue;

        const curveU = clamp01(rawU);
        const pt = sampleParadePoint(curveU, originX, originY);

        // Once the flower reaches the end of the single-file ribbon (rawU > 0.72), it fans out gracefully into the garden!
        const fanT = smoothstep(0.72, 1.32, rawU);
        const destX = pf.destNx * width;
        const destY = pf.destNy * height;
        const x = pt.x + (destX - pt.x) * fanT;
        const y = pt.y + (destY - pt.y) * fanT;

        const grow = easeOutCubic(clamp01(rawU * 1.45));
        const fadeOut = 1 - smoothstep(1.08, 1.45, rawU);
        const drawSize = baseSize * pf.sizeScale * (0.14 + 0.86 * grow);
        const rot = pf.spinOffset + Math.sin(time * 2.2 + pf.phase) * 0.10 + (1 - fanT) * (pt.angle * 0.08);
        const alpha = clamp01(rawU * 5.0) * fadeOut * 0.96;

        if (alpha <= 0.01) continue;

        // Subtle sparkling trail drifting off the flying bouquet
        if (rawU < 1.0 && Math.random() < 0.24) {
          interactiveSparks.push({
            x: x + rand(-14, 14),
            y: y + rand(-14, 14),
            vx: rand(-0.6, 0.6),
            vy: rand(-0.9, 0.3),
            size: rand(1.4, 2.8),
            isHeart: Math.random() < 0.35,
            rot: rand(-0.4, 0.4),
            color: variety.heartColor,
            life: 0.85,
            decay: rand(0.022, 0.038)
          });
        }

        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot);
        if (pf.flipX) ctx.scale(-1, 1);

        const auraR = drawSize * 0.62;
        const auraGrad = ctx.createRadialGradient(0, 0, auraR * 0.08, 0, 0, auraR);
        auraGrad.addColorStop(0, variety.auraInner);
        auraGrad.addColorStop(0.55, variety.auraOuter);
        auraGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.globalAlpha = alpha;
        ctx.fillStyle = auraGrad;
        ctx.beginPath();
        ctx.arc(0, 0, auraR, 0, Math.PI * 2);
        ctx.fill();

        ctx.drawImage(img, -drawSize * 0.5, -drawSize * 0.5, drawSize, drawSize);
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    }

    function drawTiltedOrbitTrack(time, elapsed) {
      const reveal = smoothstep(2.25, 3.45, elapsed);
      if (reveal <= 0.01) return;

      const { cx, cy, rx, ry, tilt } = getOrbitGeometry();
      const cosT = Math.cos(tilt);
      const sinT = Math.sin(tilt);

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(tilt);

      ctx.strokeStyle = `rgba(255, 224, 172, ${(0.20 * reveal).toFixed(3)})`;
      ctx.lineWidth = 1.4;
      ctx.setLineDash([6, 10]);
      ctx.lineDashOffset = -time * 22;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.strokeStyle = `rgba(255, 180, 225, ${(0.09 * reveal).toFixed(3)})`;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      for (let i = 0; i < orbitDust.length; i++) {
        const d = orbitDust[i];
        const a = d.angle + time * d.speed;
        const lx = Math.cos(a) * (rx + d.radialJitter);
        const ly = Math.sin(a) * (ry + d.radialJitter * 0.6);
        const px = cx + lx * cosT - ly * sinT;
        const py = cy + lx * sinT + ly * cosT;
        const tw = 0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(time * 3.0 + d.phase), 2);

        ctx.globalAlpha = tw * 0.78 * reveal;
        ctx.fillStyle = d.color;
        ctx.beginPath();
        ctx.arc(px, py, d.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    function drawFloatingBouquet(b, time, elapsed, baseSize, gardenAlpha) {
      if (gardenAlpha <= 0.01) return;
      const variety = varieties[b.varietyIdx] || varieties[0];
      const img = variety.img;
      if (!img || !img.complete || img.naturalWidth === 0) return;

      if (elapsed < b.bloomDelay) return;
      if (b.spawnScale < 1.0) {
        b.spawnScale = Math.min(1.0, b.spawnScale + 0.048);
      }

      const easePop = 1 - Math.pow(1 - b.spawnScale, 3);
      const bx = (b.hasCustomPos ? b.px : b.nx * width)
        + Math.sin(time * b.driftSpeedX + b.phase) * b.driftAmpX
        + tiltX * 26 * b.depth;
      const by = (b.hasCustomPos ? b.py : b.ny * height)
        + Math.cos(time * b.driftSpeedY + b.phase) * b.driftAmpY
        + tiltY * 18 * b.depth;

      const breath = 0.965 + 0.035 * Math.sin(time * b.pulseSpeed + b.phase);
      const drawSize = baseSize * b.sizeScale * breath * easePop;
      const rot = b.baseAngle + Math.sin(time * 0.7 + b.phase) * 0.055 + tiltX * 0.035 * b.depth;

      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(rot);
      if (b.flipX) ctx.scale(-1, 1);

      const auraR = drawSize * 0.58;
      const auraGrad = ctx.createRadialGradient(0, -drawSize * 0.03, auraR * 0.08, 0, -drawSize * 0.03, auraR);
      auraGrad.addColorStop(0, variety.auraInner);
      auraGrad.addColorStop(0.55, variety.auraOuter);
      auraGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.globalAlpha = b.alpha * easePop * gardenAlpha;
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.arc(0, -drawSize * 0.03, auraR, 0, Math.PI * 2);
      ctx.fill();

      ctx.drawImage(img, -drawSize * 0.5, -drawSize * 0.5, drawSize, drawSize);

      const hCount = b.isHero ? 6 : 2;
      const hOrbitR = drawSize * 0.44;
      for (let k = 0; k < hCount; k++) {
        const ha = time * 0.52 + b.heartAngle + (k / hCount) * Math.PI * 2;
        const hx = Math.cos(ha) * hOrbitR;
        const hy = Math.sin(ha) * hOrbitR * 0.85;
        const tw = Math.pow(0.5 + 0.5 * Math.sin(time * 2.8 + b.phase + k * 1.9), 2);
        if (tw > 0.14) {
          drawMiniHeart(
            hx,
            hy,
            drawSize * (b.isHero ? 0.018 : 0.022),
            Math.sin(time + k) * 0.3,
            k % 2 === 0 ? variety.heartColor : '#ffffff',
            tw * b.alpha * 0.88 * easePop * gardenAlpha
          );
        }
      }
      ctx.restore();
    }

    function animate(now) {
      if (!isActive) {
        rafId = null;
        return;
      }
      if (!startTimestamp) startTimestamp = now;
      const time = now * 0.001;
      const elapsed = (now - startTimestamp) * 0.001;

      tiltX += (targetTiltX - tiltX) * 0.06;
      tiltY += (targetTiltY - tiltY) * 0.06;

      // Clear transparently so the live 3D Crystal Christmas Tree remains visible underneath during the initial parade!
      ctx.clearRect(0, 0, width, height);

      // Smoothly transition into the deep starry Vườn Bó Hoa Ánh Sáng Tinh Tú after the parade flies out ("sau khi bay 1 lúc")
      const gardenBgAlpha = smoothstep(1.85, 3.45, elapsed);
      const baseCompanionSize = Math.max(width, height) * 0.33;

      if (gardenBgAlpha > 0.005) {
        ctx.fillStyle = `rgba(0, 0, 0, ${gardenBgAlpha.toFixed(4)})`;
        ctx.fillRect(0, 0, width, height);

        // 1. Upward pinpoint stars
        for (let i = 0; i < pinpointStars.length; i++) {
          const s = pinpointStars[i];
          s.y += s.vy;
          s.x += s.vx + Math.sin(time * s.waveFreq + s.phase) * s.waveAmp;
          if (s.y < -10) {
            s.y = height + 8;
            s.x = rand(0, width);
          }
          if (s.x > width + 10) s.x = -8;
          if (s.x < -10) s.x = width + 8;

          const tw = 0.2 + 0.8 * Math.pow(0.5 + 0.5 * Math.sin(time * s.twinkleSpeed + s.phase), 2);
          ctx.globalAlpha = s.alpha * tw * gardenBgAlpha;
          ctx.fillStyle = s.color;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        // 2. Full-screen blooming 5-color flower bouquet garden + signature pink hero bouquet
        for (let i = 0; i < floatingBouquets.length; i++) {
          drawFloatingBouquet(floatingBouquets[i], time, elapsed, baseCompanionSize, gardenBgAlpha);
        }

        // 3. Soft dark center vignette so central "Lá Thư" & orbiting photos stand out crisply
        const spotR = Math.min(width, height) * 0.54;
        const spotGrad = ctx.createRadialGradient(width * 0.5, height * 0.5, spotR * 0.12, width * 0.5, height * 0.5, spotR);
        spotGrad.addColorStop(0, `rgba(5, 2, 10, ${(0.54 * gardenBgAlpha).toFixed(3)})`);
        spotGrad.addColorStop(0.58, `rgba(4, 2, 9, ${(0.24 * gardenBgAlpha).toFixed(3)})`);
        spotGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = spotGrad;
        ctx.beginPath();
        ctx.arc(width * 0.5, height * 0.5, spotR, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. Glowing stardust ribbon filament & Wave 1 Single-File Flower Parade flying FIRST over the 3D Tree!
      drawParadeRibbon(time, elapsed);
      drawParadeFlowers(time, elapsed, baseCompanionSize);

      // 5. Shimmering tilted elliptical orbit track ("khoang tròn")
      drawTiltedOrbitTrack(time, elapsed);

      // 6. Multicolor glowing bokeh orbs rising upward
      if (gardenBgAlpha > 0.02) {
        for (let i = 0; i < bokehOrbs.length; i++) {
          const orb = bokehOrbs[i];
          orb.y += orb.vy;
          orb.x += orb.vx + Math.sin(time * 1.1 + orb.phase) * 0.18;
          if (orb.y < -20) {
            orb.y = height + 18;
            orb.x = rand(0, width);
          }
          if (orb.x > width + 20) orb.x = -15;

          const pulse = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(time * orb.pulseSpeed + orb.phase), 2);
          const r = orb.radius * (0.85 + 0.25 * pulse);
          const grad = ctx.createRadialGradient(orb.x, orb.y, r * 0.12, orb.x, orb.y, r);
          grad.addColorStop(0, orb.cObj.core);
          grad.addColorStop(0.45, orb.cObj.halo);
          grad.addColorStop(1, orb.cObj.outer);

          ctx.globalAlpha = pulse * 0.90 * gardenBgAlpha;
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(orb.x, orb.y, r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      // 7. Interactive heart & sparkle bursts (active immediately from t = 0!)
      for (let i = interactiveSparks.length - 1; i >= 0; i--) {
        const p = interactiveSparks[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.98;
        p.vy *= 0.98;
        p.life -= p.decay;
        if (p.life <= 0) {
          interactiveSparks.splice(i, 1);
          continue;
        }
        if (p.isHeart) {
          drawMiniHeart(p.x, p.y, p.size * p.life * 1.35, p.rot, p.color, p.life);
        } else {
          ctx.globalAlpha = p.life;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;

      rafId = requestAnimationFrame(animate);
    }

    function resize() {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      initParticles();
    }

    function handleMove(clientX, clientY) {
      if (!isActive) return;
      targetTiltX = (clientX / Math.max(1, width) - 0.5) * 2;
      targetTiltY = (clientY / Math.max(1, height) - 0.5) * 2;
      if (Math.random() < 0.35) {
        spawnBurst(clientX, clientY, 1);
      }
    }

    function handleClick(clientX, clientY) {
      if (!isActive) return;
      spawnBurst(clientX, clientY, 26);
      spawnBouquetAt(clientX, clientY);
    }

    canvas.addEventListener('mousemove', (e) => handleMove(e.clientX, e.clientY));
    canvas.addEventListener('click', (e) => handleClick(e.clientX, e.clientY));
    canvas.addEventListener('touchmove', (e) => {
      if (e.touches.length > 0) handleMove(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });
    canvas.addEventListener('touchstart', (e) => {
      if (e.touches.length > 0) handleClick(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });

    window.addEventListener('resize', () => {
      if (isActive) resize();
    });

    function start(sx, sy) {
      isActive = true;
      startTimestamp = 0;
      resize();
      originX = typeof sx === 'number' ? sx : width * 0.5;
      originY = typeof sy === 'number' ? sy : height * 0.76;
      initParadeFlowers();
      initBouquets();
      spawnBurst(originX, originY, 44);
      if (!rafId) rafId = requestAnimationFrame(animate);
    }

    function stop() {
      isActive = false;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      interactiveSparks.length = 0;
      paradeFlowers.length = 0;
    }

    return {
      start,
      stop,
      spawnBurst,
      getOrbitGeometry,
      sampleParadePoint,
      resize
    };
  }

  global.createFlowerGardenEngine = createFlowerGardenEngine;
})(window);
