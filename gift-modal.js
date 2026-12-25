/* ==========================================================================
   Gift Showcase Controller — Single-File Ribbon Parade -> 3D Circular Orbit
   Exact unified sequence when clicking ANY crystal gift box under the tree:
   1. Wave 1 (0.00s -> 0.94s): 12 Luminous Flower Bouquets fly out FIRST
      along the sweeping stardust ribbon right over the 3D Christmas Tree!
   2. Wave 2 (1.02s -> 1.98s): All 5 real photos follow right behind the
      flowers in an orderly single-file train ("kéo thành hàng") along the
      EXACT SAME sweeping ribbon curve, peeling cleanly onto the tilted
      3D elliptical circular orbit ("khoang tròn")!
   3. Wave 3 (2.28s): Central "Lá Thư" follows right at the tail of Photo 5
      along the same ribbon line and glides smoothly into the orbit center!
   4. Background (1.85s -> 3.45s): Full Vườn Bó Hoa Ánh Sáng Tinh Tú blooms
      smoothly in behind the soaring parade!
   5. Interactive: Click any orbiting photo -> smooth zoom to center with
      caption + "✕" button to shrink & return it to its live orbital slot.
      Click "Lá Thư" -> opens the heartfelt Christmas Letter with "✕" close!
   ========================================================================== */
(function (global) {
  'use strict';

  const PHOTO_ITEMS = [
    {
      id: 'photo-1',
      src: 'images/photo-1.jpg',
      tag: 'Khoảnh khắc 1 / 5',
      caption: 'Nụ cười sáng hơn cả ngàn ánh đèn Giáng Sinh đêm nay.'
    },
    {
      id: 'photo-2',
      src: 'images/photo-2.jpg',
      tag: 'Khoảnh khắc 2 / 5',
      caption: 'Một chút tinh nghịch đủ làm cả mùa đông bỗng hóa dịu dàng.'
    },
    {
      id: 'photo-3',
      src: 'images/photo-3.jpg',
      tag: 'Khoảnh khắc 3 / 5',
      caption: 'Chỉ một bóng lưng giữa nắng vàng thôi cũng đẹp tựa một khung phim.'
    },
    {
      id: 'photo-4',
      src: 'images/photo-4.jpg',
      tag: 'Khoảnh khắc 4 / 5',
      caption: 'Dịu dàng như sắc hồng sớm mai, nhìn một lần là nhớ mãi.'
    },
    {
      id: 'photo-5',
      src: 'images/photo-5.jpg',
      tag: 'Khoảnh khắc 5 / 5',
      caption: 'Nháy mắt một cái là giữ trọn bình yên cho cả mùa Giáng Sinh rồi.'
    }
  ];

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

  function easeInOutCubic(x) {
    const t = clamp01(x);
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function createGiftModalController(hooks) {
    hooks = hooks || {};

    const modal = document.getElementById('gift-modal');
    const flowerCanvas = document.getElementById('flower-canvas');

    const orbitEnvelopeBtn = document.getElementById('orbit-envelope-btn');
    const orbitFocusVeil = document.getElementById('orbit-focus-veil');
    const orbitPhotoLayer = document.getElementById('orbit-photo-layer');
    const orbitHint = document.getElementById('orbit-stage-hint');

    const letterReaderOverlay = document.getElementById('letter-reader-overlay');
    const letterReaderBackdrop = document.getElementById('letter-reader-backdrop');
    const btnCloseLetter = document.getElementById('btn-close-letter');
    const letterPaper = document.getElementById('letter-paper');
    const letterRecipientEl = document.getElementById('letter-recipient-initial');
    const letterSignEl = document.getElementById('letter-sign-initial');
    const envelopeSealLetterEl = document.getElementById('envelope-seal-letter');

    const flowerEngine = flowerCanvas && global.createFlowerGardenEngine
      ? global.createFlowerGardenEngine(flowerCanvas)
      : null;

    let isOpen = false;
    let rafId = null;
    let lastFrameNow = 0;
    let openElapsed = 0;
    let launchOriginX = window.innerWidth * 0.5;
    let launchOriginY = window.innerHeight * 0.78;
    let currentLetterChar = 'T';

    let orbitAngle = -1.22;
    let hoveredPhotoIdx = -1;
    let focusedPhotoIdx = -1;
    let isLetterOpen = false;
    let envelopeBurstFired = false;
    let lastOrbitHintKey = '';
    const openedSet = new Set();

    function updateOrbitHint(key, html) {
      if (!orbitHint || key === lastOrbitHintKey) return;
      lastOrbitHintKey = key;
      if (!html) {
        orbitHint.classList.remove('is-visible');
      } else {
        orbitHint.innerHTML = html;
        orbitHint.classList.add('is-visible');
      }
    }

    // Build 5 GPU-animated orbiting photo cards
    const photoCards = [];
    if (orbitPhotoLayer) {
      orbitPhotoLayer.innerHTML = '';
      PHOTO_ITEMS.forEach((item, idx) => {
        const card = document.createElement('div');
        card.className = 'orbit-photo-card';
        card.setAttribute('role', 'button');
        card.setAttribute('tabindex', '0');
        card.setAttribute('aria-label', `Phóng to ${item.tag}`);
        card.innerHTML = `
          <button type="button" class="orbit-photo-close" aria-label="Thu nhỏ và trả ảnh về quỹ đạo" title="Thu nhỏ trả ảnh về quỹ đạo">✕</button>
          <div class="orbit-photo-frame">
            <img src="${item.src}" alt="${item.caption}" draggable="false" />
          </div>
          <div class="orbit-photo-meta">
            <span class="orbit-photo-tag">✦ ${item.tag} ✦</span>
            <p class="orbit-photo-caption">${item.caption}</p>
          </div>
        `;

        const closeBtn = card.querySelector('.orbit-photo-close');
        closeBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          if (focusedPhotoIdx === idx) {
            closeFocusedPhoto();
          }
        });

        card.addEventListener('click', (e) => {
          e.stopPropagation();
          const pState = photoCards[idx];
          if (!pState || openElapsed < pState.launchDelay + pState.launchDur * 0.85) return;
          if (isLetterOpen) closeLetterReader();
          if (focusedPhotoIdx === idx) return;
          focusPhoto(idx);
        });

        card.addEventListener('mouseenter', () => {
          hoveredPhotoIdx = idx;
        });
        card.addEventListener('mouseleave', () => {
          if (hoveredPhotoIdx === idx) hoveredPhotoIdx = -1;
        });

        orbitPhotoLayer.appendChild(card);

        photoCards.push({
          idx,
          item,
          el: card,
          // Negative clockwise offsets so Photo 1 enters orbit first and Photos 2..5 follow cleanly behind!
          baseOffset: -idx * ((Math.PI * 2) / PHOTO_ITEMS.length),
          // Wave 2: departs cleanly in single file right behind the 12 flowers (0.00s -> 0.94s)!
          launchDelay: 1.02 + idx * 0.24,
          launchDur: 1.88,
          burstFired: false,
          zoomT: 0 // 0 = orbiting in 3D ring, 1 = zoomed in at center
        });
      });
    }

    function fallbackParadePoint(u, startX, startY, geom) {
      const t = clamp01(u);
      const { cx, cy, rx, ry } = geom;
      const p0x = startX;
      const p0y = startY;
      const p1x = cx - rx * 1.1;
      const p1y = cy + ry * 0.35;
      const p2x = cx - rx * 0.08;
      const p2y = cy - ry * 1.5;
      const p3x = cx + rx * 0.96;
      const p3y = cy - ry * 0.18;
      const mt = 1 - t;
      return {
        x: mt * mt * mt * p0x + 3 * mt * mt * t * p1x + 3 * mt * t * t * p2x + t * t * t * p3x,
        y: mt * mt * mt * p0y + 3 * mt * mt * t * p1y + 3 * mt * t * t * p2y + t * t * t * p3y,
        angle: 0
      };
    }

    function focusPhoto(idx) {
      focusedPhotoIdx = idx;
      if (orbitFocusVeil) orbitFocusVeil.classList.add('is-visible');
      photoCards.forEach((p, i) => {
        p.el.classList.toggle('is-focused', i === idx);
      });
      if (flowerEngine) {
        flowerEngine.spawnBurst(window.innerWidth * 0.5, window.innerHeight * 0.5, 22);
      }
      if (hooks.onGiftChime) hooks.onGiftChime(1.1);
    }

    function closeFocusedPhoto() {
      if (focusedPhotoIdx < 0) return;
      focusedPhotoIdx = -1;
      if (orbitFocusVeil) orbitFocusVeil.classList.remove('is-visible');
      photoCards.forEach((p) => {
        p.el.classList.remove('is-focused');
      });
      if (hooks.onGiftChime) hooks.onGiftChime(0.92);
    }

    function openLetterReader() {
      closeFocusedPhoto();
      isLetterOpen = true;
      if (letterRecipientEl) letterRecipientEl.textContent = currentLetterChar;
      if (letterSignEl) letterSignEl.textContent = currentLetterChar;
      if (orbitEnvelopeBtn) orbitEnvelopeBtn.classList.add('is-reading');
      if (letterReaderOverlay) {
        letterReaderOverlay.classList.add('is-visible');
        letterReaderOverlay.setAttribute('aria-hidden', 'false');
      }
      if (letterPaper) {
        letterPaper.classList.remove('is-revealed');
        void letterPaper.offsetWidth;
        letterPaper.classList.add('is-revealed');
      }
      if (flowerEngine) {
        flowerEngine.spawnBurst(window.innerWidth * 0.5, window.innerHeight * 0.5, 32);
      }
      if (hooks.onGiftChime) hooks.onGiftChime(1.22);
    }

    function closeLetterReader() {
      if (!isLetterOpen) return;
      isLetterOpen = false;
      if (orbitEnvelopeBtn) orbitEnvelopeBtn.classList.remove('is-reading');
      if (letterReaderOverlay) {
        letterReaderOverlay.classList.remove('is-visible');
        letterReaderOverlay.setAttribute('aria-hidden', 'true');
      }
      if (hooks.onGiftChime) hooks.onGiftChime(0.95);
    }

    function stepOrbitAnimation(now) {
      if (!isOpen) {
        rafId = null;
        return;
      }
      if (!lastFrameNow) lastFrameNow = now;
      const dt = Math.min(0.05, (now - lastFrameNow) / 1000);
      lastFrameNow = now;
      openElapsed += dt;

      const w = window.innerWidth;
      const h = window.innerHeight;
      const geom = flowerEngine
        ? flowerEngine.getOrbitGeometry()
        : { cx: w * 0.5, cy: h * 0.5, rx: Math.min(w * 0.40, 460), ry: Math.min(h * 0.24, 190), tilt: -0.25 };

      const { cx, cy, rx, ry, tilt } = geom;
      const cosT = Math.cos(tilt);
      const sinT = Math.sin(tilt);

      const sampleRibbon = (u) => flowerEngine && flowerEngine.sampleParadePoint
        ? flowerEngine.sampleParadePoint(u, launchOriginX, launchOriginY)
        : fallbackParadePoint(u, launchOriginX, launchOriginY, geom);

      // Gentle continuous clockwise orbit rotation matching the parade flow & user sketch
      const speedMult = focusedPhotoIdx >= 0 ? 0.24 : (hoveredPhotoIdx >= 0 ? 0.36 : 1.0);
      orbitAngle += dt * 0.44 * speedMult;

      // =========================================================================
      // WAVE 3 (2.28s): Central "Lá Thư" trails right behind Photo 5 in single file!
      // Follows the exact same sweeping ribbon curve up-left, then curls gracefully
      // into screen center (cx, cy) as the 5 photos orbit continuously around it!
      // =========================================================================
      const ENV_DELAY = 2.28;
      const ENV_DUR = 1.52;
      if (orbitEnvelopeBtn) {
        if (openElapsed < ENV_DELAY) {
          orbitEnvelopeBtn.style.opacity = '0';
          orbitEnvelopeBtn.style.pointerEvents = 'none';
          orbitEnvelopeBtn.style.transform = `translate3d(${launchOriginX.toFixed(1)}px, ${launchOriginY.toFixed(1)}px, 0) translate(-50%, -50%) scale(0.08)`;
        } else {
          if (!envelopeBurstFired) {
            envelopeBurstFired = true;
            if (flowerEngine) flowerEngine.spawnBurst(launchOriginX, launchOriginY, 18);
            if (hooks.onGiftChime) hooks.onGiftChime(1.18);
          }

          const envRaw = clamp01((openElapsed - ENV_DELAY) / ENV_DUR);
          const envEase = easeOutCubic(envRaw);
          const ribPt = sampleRibbon(envEase * 0.56);
          const settleCenter = smoothstep(0.42, 1.0, envRaw);
          const hoverBob = Math.sin(openElapsed * 2.0) * 6.5 * settleCenter;

          const envX = ribPt.x + (cx - ribPt.x) * settleCenter;
          const envY = ribPt.y + ((cy + hoverBob) - ribPt.y) * settleCenter;
          const envScale = (0.12 + 0.88 * envEase) * (isLetterOpen ? 0.86 : 1.0);
          const envRot = (1 - settleCenter) * -14 + Math.sin(openElapsed * 1.35) * 1.8 * settleCenter;
          const envOpacity = clamp01(envRaw * 4.2) * (focusedPhotoIdx >= 0 ? 0.30 : (isLetterOpen ? 0.14 : 1));

          orbitEnvelopeBtn.style.transform = `translate3d(${envX.toFixed(2)}px, ${envY.toFixed(2)}px, 0) translate(-50%, -50%) scale(${envScale.toFixed(4)}) rotate(${envRot.toFixed(2)}deg)`;
          orbitEnvelopeBtn.style.opacity = envOpacity.toFixed(3);
          orbitEnvelopeBtn.style.pointerEvents = (envRaw > 0.86 && focusedPhotoIdx < 0 && !isLetterOpen) ? 'auto' : 'none';
        }
      }

      if (orbitHint) {
        if (isLetterOpen) {
          updateOrbitHint(
            'letter',
            '<span>📜 Cuộn nhẹ để đọc trọn bức thư</span><span class="guide-sep">&bull;</span><span>Nhấn dấu <strong>✕</strong> hoặc chạm ra ngoài để đóng</span>'
          );
        } else if (focusedPhotoIdx >= 0) {
          updateOrbitHint(
            'photo',
            '<span>✕ Nhấn dấu <strong>✕</strong> ở góc ảnh hoặc chạm nền tối để thu nhỏ trả ảnh về quỹ đạo</span>'
          );
        } else if (openElapsed >= 0.35 && openElapsed < 3.45) {
          updateOrbitHint(
            'parade',
            '<span>✨ Hoa ánh sáng, 5 khung hình &amp; Lá Thư đang bay ra từ hộp quà...</span>'
          );
        } else if (openElapsed >= 3.65) {
          updateOrbitHint(
            'orbit',
            '<span>🖼️ Chạm từng ảnh để phóng to</span><span class="guide-sep">&bull;</span><span>💌 Chạm <strong>Lá Thư</strong> ở giữa để đọc</span><span class="guide-sep">&bull;</span><span>🌸 Chạm nền trời để nở thêm hoa</span>'
          );
        } else {
          updateOrbitHint('', '');
        }
      }

      // =========================================================================
      // WAVE 2 (1.02s -> 1.98s): All 5 Photos depart in single file ("kéo thành hàng")
      // right behind the luminous flowers along the EXACT SAME ribbon curve, then
      // peel seamlessly onto their live 3D tilted elliptical orbital slots!
      // =========================================================================
      const baseCardW = w < 640 ? 240 : 280;
      const orbitBaseRatio = (w < 640 ? 114 : 150) / baseCardW;
      const focusTargetW = Math.min(w * 0.84, h * 0.62, 390);
      const focusScale = focusTargetW / baseCardW;

      for (let i = 0; i < photoCards.length; i++) {
        const p = photoCards[i];

        // Keep photo hidden inside gift box until its exact turn in the single-file train
        if (openElapsed < p.launchDelay) {
          p.el.style.opacity = '0';
          p.el.style.pointerEvents = 'none';
          p.el.style.transform = `translate3d(${launchOriginX.toFixed(1)}px, ${launchOriginY.toFixed(1)}px, 0) translate(-50%, -50%) scale(0.08)`;
          continue;
        }

        if (!p.burstFired) {
          p.burstFired = true;
          if (flowerEngine) flowerEngine.spawnBurst(launchOriginX, launchOriginY, 10);
          if (hooks.onGiftChime && i === 0) hooks.onGiftChime(1.04);
        }

        const a = orbitAngle + p.baseOffset;
        const lx = Math.cos(a) * rx;
        const ly = Math.sin(a) * ry;

        const orbitX = cx + lx * cosT - ly * sinT;
        const orbitY = cy + lx * sinT + ly * cosT;
        const depthNorm = Math.sin(a); // -1 (far back behind envelope) .. +1 (closest front in front of envelope)
        const depth01 = (depthNorm + 1) * 0.5;
        const orbitScale = orbitBaseRatio * (0.68 + depth01 * 0.44) * (hoveredPhotoIdx === i && focusedPhotoIdx < 0 ? 1.10 : 1.0);
        const orbitRot = Math.cos(a) * -7.5;
        const orbitOpacity = 0.76 + depth01 * 0.24;

        // Single-file ribbon travel -> smooth seamless merge onto live moving orbital slot!
        const launchRaw = clamp01((openElapsed - p.launchDelay) / p.launchDur);
        const ribU = easeOutCubic(launchRaw);
        const ribPt = sampleRibbon(ribU);
        const blendOrbit = smoothstep(0.60, 1.0, launchRaw);

        const flightScale = orbitBaseRatio * (0.12 + 0.80 * easeOutCubic(clamp01(launchRaw * 1.35)));
        let curX = ribPt.x + (orbitX - ribPt.x) * blendOrbit;
        let curY = ribPt.y + (orbitY - ribPt.y) * blendOrbit;
        let curScale = flightScale + (orbitScale - flightScale) * blendOrbit;
        let curRot = (Math.sin(launchRaw * Math.PI) * -9) * (1 - blendOrbit) + orbitRot * blendOrbit;
        let curOpacity = clamp01(launchRaw * 5.0) * (0.94 * (1 - blendOrbit) + orbitOpacity * blendOrbit);

        // Smooth Zoom-In to center & Shrink-Back onto live moving orbit slot!
        const targetZoom = focusedPhotoIdx === i ? 1 : 0;
        const zoomSpeed = targetZoom > p.zoomT ? 2.5 : 2.3;
        if (p.zoomT < targetZoom) {
          p.zoomT = Math.min(1, p.zoomT + dt * zoomSpeed);
        } else if (p.zoomT > targetZoom) {
          p.zoomT = Math.max(0, p.zoomT - dt * zoomSpeed);
        }

        const zE = easeInOutCubic(p.zoomT);
        if (zE > 0.001) {
          const focusCenterY = cy - (h < 680 ? 10 : 18);
          curX = curX + (cx - curX) * zE;
          curY = curY + (focusCenterY - curY) * zE;
          curScale = curScale + (focusScale - curScale) * zE;
          curRot = curRot * (1 - zE);
          curOpacity = curOpacity + (1 - curOpacity) * zE;
        } else if (focusedPhotoIdx >= 0 || isLetterOpen) {
          curOpacity *= 0.28;
        }

        // True 3D Z-index interleaving: during parade stay cleanly ordered; once in orbit pass behind & in front of "Lá Thư" (z=20)!
        let zIdx;
        if (p.zoomT > 0.08) {
          zIdx = 60;
        } else if (launchRaw < 0.92) {
          zIdx = 30 - i; // Earlier photos slightly above trailing ones in the single-file train
        } else if (depthNorm < 0) {
          zIdx = Math.round(10 + depth01 * 14); // 10..17 (behind envelope z=20)
        } else {
          zIdx = Math.round(22 + depth01 * 14); // 29..36 (in front of envelope z=20)
        }

        p.el.style.zIndex = String(zIdx);
        p.el.style.pointerEvents = (launchRaw > 0.86 && !isLetterOpen) ? 'auto' : 'none';
        p.el.style.transform = `translate3d(${curX.toFixed(2)}px, ${curY.toFixed(2)}px, 0) translate(-50%, -50%) scale(${curScale.toFixed(4)}) rotate(${curRot.toFixed(2)}deg)`;
        p.el.style.opacity = curOpacity.toFixed(3);
        p.el.classList.toggle('is-zoom-settled', p.zoomT > 0.62);
      }

      rafId = requestAnimationFrame(stepOrbitAnimation);
    }

    function openGift(giftId, letterChar, originX, originY) {
      if (letterChar) currentLetterChar = letterChar;
      if (giftId) openedSet.add(giftId);

      launchOriginX = typeof originX === 'number' ? originX : window.innerWidth * 0.5;
      launchOriginY = typeof originY === 'number' ? originY : window.innerHeight * 0.76;

      if (envelopeSealLetterEl) envelopeSealLetterEl.textContent = currentLetterChar;
      if (letterRecipientEl) letterRecipientEl.textContent = currentLetterChar;
      if (letterSignEl) letterSignEl.textContent = currentLetterChar;

      // Reset states cleanly for the unified single-file parade (Flowers -> Photos -> Envelope)
      openElapsed = 0;
      lastFrameNow = 0;
      orbitAngle = -1.22;
      focusedPhotoIdx = -1;
      hoveredPhotoIdx = -1;
      isLetterOpen = false;
      envelopeBurstFired = false;
      lastOrbitHintKey = '';

      if (orbitFocusVeil) orbitFocusVeil.classList.remove('is-visible');
      if (orbitEnvelopeBtn) {
        orbitEnvelopeBtn.classList.remove('is-reading');
        orbitEnvelopeBtn.style.opacity = '0';
        orbitEnvelopeBtn.style.pointerEvents = 'none';
      }
      if (letterReaderOverlay) {
        letterReaderOverlay.classList.remove('is-visible');
        letterReaderOverlay.setAttribute('aria-hidden', 'true');
      }
      if (orbitHint) orbitHint.classList.remove('is-visible');

      photoCards.forEach((p) => {
        p.zoomT = 0;
        p.burstFired = false;
        p.el.style.opacity = '0';
        p.el.style.pointerEvents = 'none';
        p.el.classList.remove('is-focused', 'is-zoom-settled');
      });

      isOpen = true;
      modal.classList.add('is-open');
      modal.setAttribute('aria-hidden', 'false');

      if (flowerEngine) {
        flowerEngine.start(launchOriginX, launchOriginY);
      }

      if (!rafId) {
        rafId = requestAnimationFrame(stepOrbitAnimation);
      }

      if (hooks.onOpenChange) hooks.onOpenChange(true, giftId, openedSet);
    }

    if (orbitEnvelopeBtn) {
      orbitEnvelopeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (openElapsed < 3.55) return;
        openLetterReader();
      });
    }

    if (orbitFocusVeil) {
      orbitFocusVeil.addEventListener('click', () => closeFocusedPhoto());
    }

    if (btnCloseLetter) btnCloseLetter.addEventListener('click', () => closeLetterReader());
    if (letterReaderBackdrop) letterReaderBackdrop.addEventListener('click', () => closeLetterReader());

    window.addEventListener('keydown', (e) => {
      if (!isOpen) return;
      if (e.key === 'Escape') {
        if (isLetterOpen) closeLetterReader();
        else if (focusedPhotoIdx >= 0) closeFocusedPhoto();
      }
    });

    return {
      openGift,
      isOpen: () => isOpen,
      isGiftOpened: (id) => openedSet.has(id)
    };
  }

  global.createGiftModalController = createGiftModalController;
})(window);
