/* ==========================================================================
   Master 3-Chapter Cinematic Director
   Hồi 1: Thiệp Mở Đầu Merry Christmas trên nền Đêm Cực Quang & Hồ Băng (intro)
   Hồi 2: Song Điệp Pha Lê -> Sao Băng 5s -> Vũ Trụ Pha Lê Chữ T & Pha Lê Cây Thông (story)
   Hồi 3: Hội tụ đồng thời thành Cây Thông Noel Pha Lê 3D & Chữ T thu nhỏ treo quanh dải đèn (tree)
   ========================================================================== */
(function () {
  'use strict';

  const stageCanvas = document.getElementById('stage-canvas');
  const transitionVeil = document.getElementById('transition-veil');

  let currentChapter = 'intro'; // 'intro' | 'story' | 'converging' | 'tree'
  let audioEnabled = false;
  let pauseTimer = null;

  function triggerTransitionVeil() {
    if (!transitionVeil) return;
    transitionVeil.classList.remove('is-flashing');
    void transitionVeil.offsetWidth;
    transitionVeil.classList.add('is-flashing');
  }

  function clearPendingPause() {
    if (pauseTimer) {
      clearTimeout(pauseTimer);
      pauseTimer = null;
    }
  }

  function syncAudioState(enabled) {
    audioEnabled = !!enabled;
    if (audioEnabled) {
      treeScene.startMusic();
    } else {
      treeScene.stopMusic();
    }
    butterflyScene.setAudioEnabled(audioEnabled);
  }

  function toggleAudio() {
    syncAudioState(!audioEnabled);
  }

  // Hồi 1: Thiệp Mở Đầu Merry Christmas trên khung cảnh đêm cực quang & hồ băng
  function goToIntro() {
    clearPendingPause();
    currentChapter = 'intro';
    treeScene.showIntroBackdrop();
    stageCanvas.classList.add('is-hidden-scene');

    pauseTimer = setTimeout(() => {
      if (currentChapter === 'intro') {
        butterflyScene.setActive(false);
      }
    }, 1300);
  }

  // Hồi 2: Song Điệp Pha Lê (5s) -> Sao băng vỡ pha lê -> Vũ trụ pha lê chiếu chữ T + pha lê cây thông
  function goToStory(startMusicIfNeeded) {
    clearPendingPause();
    currentChapter = 'story';

    if (startMusicIfNeeded && !audioEnabled) {
      syncAudioState(true);
    } else {
      butterflyScene.setAudioEnabled(audioEnabled);
    }

    triggerTransitionVeil();
    treeScene.hideIntroCard();
    treeScene.hideFinaleChrome();

    butterflyScene.startStory({ autoAdvance: true });
    stageCanvas.classList.remove('is-hidden-scene');

    pauseTimer = setTimeout(() => {
      if (currentChapter === 'story') {
        treeScene.setActive(false);
      }
    }, 1300);
  }

  // Pha chuyển tiếp liên mạch: Pha lê còn lại quanh chữ T hội tụ thành Cây Thông & chữ T thu nhỏ treo quanh dải đèn
  function startTreeConvergenceUnderneath(letter) {
    clearPendingPause();
    currentChapter = 'converging';
    treeScene.resize();
    treeScene.enterFinaleReveal({
      letter: letter || 'T',
      fromUniverseMorph: true,
      deferToast: true
    });
  }

  // Hoàn tất bàn giao sang Hồi 3 Cây Thông Noel Pha Lê 3D
  function finishTreeFinaleHandoff() {
    clearPendingPause();
    currentChapter = 'tree';
    stageCanvas.classList.add('is-hidden-scene');
    treeScene.showFinaleToast();

    pauseTimer = setTimeout(() => {
      if (currentChapter === 'tree') {
        butterflyScene.setActive(false);
      }
    }, 650);
  }

  const giftModal = window.createGiftModalController({
    onOpenChange: (open, giftId, openedSet) => {
      treeScene.setModalOpen(open, openedSet);
    },
    onGiftChime: (mult) => {
      treeScene.playGiftChime(mult);
    }
  });

  const treeScene = window.createTreeScene({
    onOpenGift: () => goToStory(true),
    onReplayIntro: () => goToIntro(),
    onGotoStory: () => goToStory(false),
    onToggleAudio: () => toggleAudio(),
    onOpenGiftBox: (giftId, letter, sx, sy) => giftModal.openGift(giftId, letter, sx, sy)
  });

  const butterflyScene = window.createButterflyScene({
    onTreeConvergeStart: (letter) => startTreeConvergenceUnderneath(letter),
    onStoryComplete: () => finishTreeFinaleHandoff(),
    onReplayIntro: () => goToIntro(),
    onToggleAudio: () => toggleAudio()
  });

  // Khởi động ở Hồi 1: Thiệp Mở Đầu trên nền Đêm Cực Quang & Hồ Băng
  stageCanvas.classList.add('is-hidden-scene');
  butterflyScene.setActive(false);
  treeScene.showIntroBackdrop();
})();
