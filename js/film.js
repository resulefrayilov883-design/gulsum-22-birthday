window.BirthdayFilm = (() => {
  let filmData = null;
  let scenes = [];
  let currentIndex = 0;
  let isPlaying = false;
  let sceneTimer = null;
  let progressInterval = null;
  let sceneElapsedMs = 0;
  let stopParticles = null;
  let customAudio = null;
  let isMuted = false;
  let volume = 0.45;

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function syncAudioPlay(play) {
    if (customAudio) {
      if (play) {
        customAudio.volume = isMuted ? 0 : volume;
        customAudio.play().catch(() => {});
      } else {
        customAudio.pause();
      }
      return;
    }

    if (play) {
      window.BirthdayMusic.setVolume(volume);
      window.BirthdayMusic.setMuted(isMuted);
      window.BirthdayMusic.start();
    } else {
      window.BirthdayMusic.pause();
    }
  }

  function buildSceneMarkup(scene) {
    if (scene.type === 'title') {
      return `
        <div class="film-scene-layer">
          <div class="film-vignette"></div>
          <div class="film-caption-box" data-pos="center">
            <p class="eyebrow" style="margin-bottom:0.65rem;">03 Aralık • 22. Yaş</p>
            <h3 class="film-caption-title" style="font-size:clamp(1.85rem,4.5vw,3.1rem);">${scene.caption}</h3>
            ${scene.subtitle ? `<p class="film-caption-sub">${scene.subtitle}</p>` : ''}
          </div>
        </div>
      `;
    }

    if (scene.type === 'finale') {
      const collage = (scene.collageImages || [])
        .map((src) => `<img src="${src}" alt="Gülsüm anı karesi" loading="lazy" />`)
        .join('');
      return `
        <div class="film-scene-layer" style="background:radial-gradient(circle at center, #4E1828 0%, #160409 85%);">
          <div class="film-finale-wrap">
            <div style="font-size:2.4rem;margin-bottom:0.4rem;" aria-hidden="true">🎂</div>
            <h3 class="film-caption-title" style="font-size:clamp(1.9rem,4.2vw,3rem);">${scene.caption}</h3>
            <p class="film-caption-sub" style="font-size:1.25rem;">${scene.subtitle || ''}</p>
            <div class="film-finale-collage">${collage}</div>
          </div>
        </div>
      `;
    }

    return `
      <div class="film-scene-layer">
        <img class="film-photo-bg-blur" src="${scene.image}" alt="" aria-hidden="true" />
        <img class="film-photo-main" src="${scene.image}" alt="${scene.caption}" />
        <div class="film-vignette"></div>
        <div class="film-caption-box" data-pos="${scene.textPosition || 'bottom-left'}">
          <p class="film-caption-title">${scene.caption}</p>
          ${scene.subtitle ? `<p class="film-caption-sub">${scene.subtitle}</p>` : ''}
        </div>
      </div>
    `;
  }

  function animateSceneIn(layer, scene) {
    if (!window.gsap || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const photo = layer.querySelector('.film-photo-main');
    const caption = layer.querySelector('.film-caption-box');
    const transition = scene.transition || 'fade';

    if (transition === 'slide-up') {
      gsap.fromTo(layer, { opacity: 0, y: 36 }, { opacity: 1, y: 0, duration: 0.9, ease: 'power3.out' });
    } else if (transition === 'cross-zoom') {
      gsap.fromTo(layer, { opacity: 0, scale: 1.08 }, { opacity: 1, scale: 1, duration: 1.0, ease: 'power2.out' });
    } else if (transition === 'iris') {
      gsap.fromTo(layer, { opacity: 0, scale: 0.94 }, { opacity: 1, scale: 1, duration: 1.05, ease: 'power3.out' });
    } else {
      gsap.fromTo(layer, { opacity: 0 }, { opacity: 1, duration: 0.85, ease: 'power2.out' });
    }

    if (photo) {
      const duration = scene.duration || 4.5;
      gsap.fromTo(photo, { scale: 1 }, { scale: 1.08, duration: duration + 0.6, ease: 'none' });
    }

    if (caption) {
      const anim = scene.textAnimation || 'fade-up';
      if (anim === 'soft-scale') {
        gsap.fromTo(caption, { opacity: 0, scale: 0.94 }, { opacity: 1, scale: 1, duration: 0.8, delay: 0.25, ease: 'power2.out' });
      } else {
        gsap.fromTo(caption, { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.75, delay: 0.25, ease: 'power2.out' });
      }
    }
  }

  function updateProgressUI() {
    const fill = document.getElementById('film-progress-fill');
    const track = document.getElementById('film-progress-track');
    const counter = document.getElementById('film-scene-counter');
    const scene = scenes[currentIndex];
    if (!scene || !scenes.length) return;

    const sceneDurMs = (scene.duration || 4.5) * 1000;
    const pct = Math.min(100, ((currentIndex + Math.min(1, sceneElapsedMs / sceneDurMs)) / scenes.length) * 100);

    if (fill) fill.style.width = `${pct.toFixed(1)}%`;
    if (track) track.setAttribute('aria-valuenow', String(Math.round(pct)));
    if (counter) counter.textContent = `${pad2(currentIndex + 1)} / ${pad2(scenes.length)}`;
  }

  function clearTimers() {
    if (sceneTimer) clearTimeout(sceneTimer);
    if (progressInterval) clearInterval(progressInterval);
    sceneTimer = null;
    progressInterval = null;
  }

  function showScene(index) {
    if (!scenes.length) return;
    clearTimers();
    currentIndex = Math.max(0, Math.min(index, scenes.length - 1));
    sceneElapsedMs = 0;

    const stage = document.getElementById('film-stage');
    const scene = scenes[currentIndex];
    if (!stage || !scene) return;

    stage.innerHTML = buildSceneMarkup(scene);
    const layer = stage.querySelector('.film-scene-layer');
    if (layer) animateSceneIn(layer, scene);

    if (scene.type === 'finale') {
      window.BirthdayParticles.launchConfetti(window.innerWidth / 2, window.innerHeight * 0.45, 70);
    }

    updateProgressUI();

    if (isPlaying) {
      scheduleAdvance(scene);
    }
  }

  function scheduleAdvance(scene) {
    const totalMs = (scene.duration || 4.5) * 1000;
    const remainingMs = Math.max(200, totalMs - sceneElapsedMs);

    progressInterval = setInterval(() => {
      sceneElapsedMs += 150;
      updateProgressUI();
    }, 150);

    sceneTimer = setTimeout(() => {
      if (!isPlaying) return;
      if (currentIndex < scenes.length - 1) {
        showScene(currentIndex + 1);
      } else {
        pause();
      }
    }, remainingMs);
  }

  function play() {
    if (!scenes.length) return;
    isPlaying = true;
    const btn = document.getElementById('film-play-btn');
    if (btn) btn.textContent = '❚❚';
    syncAudioPlay(true);
    scheduleAdvance(scenes[currentIndex]);
  }

  function pause() {
    isPlaying = false;
    clearTimers();
    const btn = document.getElementById('film-play-btn');
    if (btn) btn.textContent = '▶';
    syncAudioPlay(false);
  }

  function startFromCover() {
    const cover = document.getElementById('film-cover');
    const wrap = document.getElementById('film-stage-wrap');
    cover?.classList.add('hidden');
    wrap?.classList.remove('hidden');

    if (!stopParticles) {
      stopParticles = window.BirthdayParticles.attachCanvas('film-particles-canvas', 'ambient', 26);
    }

    isPlaying = true;
    const btn = document.getElementById('film-play-btn');
    if (btn) btn.textContent = '❚❚';
    syncAudioPlay(true);
    showScene(0);
  }

  function init(data) {
    filmData = data;
    scenes = data?.scenes || [];
    if (!scenes.length) return;

    const coverBg = document.getElementById('film-cover-bg');
    const firstPhoto = scenes.find((s) => s.photoId === 'memory-001') || scenes.find((s) => s.image);
    if (coverBg && firstPhoto?.image) {
      coverBg.src = firstPhoto.image;
    }

    if (data.audio?.mode === 'custom' && data.audio?.customSrc) {
      customAudio = new Audio(data.audio.customSrc);
      customAudio.loop = true;
    }

    document.getElementById('film-start-btn')?.addEventListener('click', startFromCover);

    document.getElementById('film-play-btn')?.addEventListener('click', () => {
      if (isPlaying) pause();
      else {
        if (currentIndex === scenes.length - 1 && sceneElapsedMs >= (scenes[currentIndex].duration || 4.5) * 900) {
          showScene(0);
        }
        play();
      }
    });

    document.getElementById('film-prev-btn')?.addEventListener('click', () => {
      showScene((currentIndex - 1 + scenes.length) % scenes.length);
    });

    document.getElementById('film-next-btn')?.addEventListener('click', () => {
      showScene((currentIndex + 1) % scenes.length);
    });

    document.getElementById('film-replay-btn')?.addEventListener('click', () => {
      isPlaying = true;
      const btn = document.getElementById('film-play-btn');
      if (btn) btn.textContent = '❚❚';
      syncAudioPlay(true);
      showScene(0);
    });

    document.getElementById('film-mute-btn')?.addEventListener('click', () => {
      isMuted = !isMuted;
      const btn = document.getElementById('film-mute-btn');
      if (btn) btn.textContent = isMuted ? '🔇' : '🔊';
      if (customAudio) customAudio.volume = isMuted ? 0 : volume;
      else window.BirthdayMusic.setMuted(isMuted);
    });

    document.getElementById('film-volume-slider')?.addEventListener('input', (e) => {
      volume = Number(e.target.value);
      if (customAudio) customAudio.volume = isMuted ? 0 : volume;
      else window.BirthdayMusic.setVolume(volume);
    });

    document.getElementById('film-progress-track')?.addEventListener('click', (e) => {
      const rect = e.currentTarget.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const targetIdx = Math.min(scenes.length - 1, Math.floor(ratio * scenes.length));
      showScene(targetIdx);
    });

    document.getElementById('film-fullscreen-btn')?.addEventListener('click', () => {
      const shell = document.getElementById('film-player-shell');
      if (!shell) return;
      if (document.fullscreenElement) {
        document.exitFullscreen?.();
      } else {
        shell.requestFullscreen?.();
      }
    });
  }

  return { init, pause };
})();

