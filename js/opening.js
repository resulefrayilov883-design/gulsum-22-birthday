window.BirthdayOpening = (() => {
  let stopCanvas = null;
  let activeTimeline = null;

  function play(onComplete) {
    const openingView = document.getElementById('opening-view');
    const skipBtn = document.getElementById('opening-skip-btn');
    if (!openingView) {
      onComplete?.();
      return;
    }

    openingView.classList.remove('hidden');
    stopCanvas = window.BirthdayParticles.attachCanvas('opening-canvas', 'ambient', 45);

    const finish = () => {
      if (activeTimeline) {
        activeTimeline.kill();
        activeTimeline = null;
      }
      if (stopCanvas) {
        stopCanvas();
        stopCanvas = null;
      }
      openingView.classList.add('hidden');
      onComplete?.();
    };

    if (skipBtn) {
      skipBtn.onclick = finish;
    }

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || !window.gsap) {
      setTimeout(finish, 900);
      return;
    }

    gsap.set(['#opening-glow', '#opening-flower', '#opening-name', '#opening-line-1', '#opening-line-2', '#opening-line-3'], {
      opacity: 0,
      y: 18
    });

    activeTimeline = gsap.timeline({ onComplete: finish });
    activeTimeline
      .to('#opening-glow', { opacity: 1, scale: 1.08, duration: 1.1, ease: 'power2.out' })
      .to('#opening-flower', { opacity: 1, y: 0, duration: 0.9, ease: 'power3.out' }, '-=0.5')
      .to('#opening-name', { opacity: 1, y: 0, letterSpacing: '0.24em', duration: 1.2, ease: 'power3.out' }, '-=0.4')
      .to('#opening-line-1', { opacity: 1, y: 0, duration: 0.9, ease: 'power2.out' }, '+=0.2')
      .to('#opening-line-2', {
        opacity: 1,
        y: 0,
        duration: 0.9,
        ease: 'power2.out',
        onStart: () => {
          window.BirthdayParticles.launchConfetti(window.innerWidth / 2, window.innerHeight * 0.45, 70);
        }
      }, '+=0.25')
      .to('#opening-line-3', { opacity: 1, y: 0, duration: 0.8, ease: 'power2.out' }, '-=0.4')
      .to(openingView, { opacity: 0, duration: 0.8, ease: 'power2.inOut' }, '+=1.4')
      .set(openingView, { opacity: 1 });
  }

  return { play };
})();

