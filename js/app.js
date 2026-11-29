(() => {
  let contentLoaded = false;
  let stopAmbientCanvas = null;

  function initGiftBox() {
    const btn = document.getElementById('gift-box-btn');
    const msg = document.getElementById('gift-message-card');
    if (!btn || !msg) return;

    btn.addEventListener('click', () => {
      if (btn.classList.contains('opened')) return;
      btn.classList.add('opened');
      msg.classList.add('visible');
      window.BirthdayMusic.playChime();
      const rect = btn.getBoundingClientRect();
      window.BirthdayParticles.launchConfetti(rect.left + rect.width / 2, rect.top + 40, 75);
    });
  }

  function initScrollAnimations() {
    if (!window.gsap || !window.ScrollTrigger) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    gsap.registerPlugin(ScrollTrigger);
    gsap.utils.toArray('.chapter-card').forEach((card) => {
      gsap.from(card, {
        opacity: 0,
        y: 32,
        duration: 0.75,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: card,
          start: 'top 84%',
          once: true
        }
      });
    });

    const sections = document.querySelectorAll('#main-experience section[id]');
    const navLinks = document.querySelectorAll('.site-nav .nav-link');
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            navLinks.forEach((link) => {
              link.classList.toggle('active', link.getAttribute('href') === `#${entry.target.id}`);
            });
          }
        });
      },
      { rootMargin: '-40% 0px -50% 0px' }
    );
    sections.forEach((s) => observer.observe(s));
  }

  async function loadContent() {
    if (contentLoaded) return;
    contentLoaded = true;

    const [photosRes, letterRes, memoriesRes, filmRes] = await Promise.all([
      fetch('data/photos.json'),
      fetch('data/letter.json'),
      fetch('data/memories.json'),
      fetch('data/film.json')
    ]);

    if (!photosRes.ok || !letterRes.ok || !memoriesRes.ok || !filmRes.ok) {
      throw new Error('Failed to load static birthday data.');
    }

    const photosData = await photosRes.json();
    const letterData = await letterRes.json();
    const memoriesData = await memoriesRes.json();
    const filmData = await filmRes.json();

    const photos = photosData.photos || [];
    const chapters = memoriesData.chapters || [];

    window.BirthdayGallery.init(photos, chapters);
    window.BirthdayFilm.init(filmData);
    window.BirthdayCake.init();
    window.BirthdayLetter.init(letterData);
    window.BirthdaySurprises.init(photos);
    window.BirthdayGames.init(photos);
    window.BirthdayMusic.init();
    initGiftBox();
    initScrollAnimations();

    document.getElementById('replay-opening-btn')?.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      window.BirthdayOpening.play(() => {});
    });
  }

  async function enterBirthdayExperience(skipOpening = false) {
    const countdownView = document.getElementById('countdown-view');
    const mainExperience = document.getElementById('main-experience');

    window.BirthdayCountdown.stop();
    countdownView?.classList.add('hidden');

    await loadContent();

    if (!stopAmbientCanvas) {
      stopAmbientCanvas = window.BirthdayParticles.attachCanvas('ambient-canvas', 'ambient', 28);
    }

    if (skipOpening) {
      mainExperience?.classList.remove('hidden');
      return;
    }

    window.BirthdayOpening.play(() => {
      mainExperience?.classList.remove('hidden');
      if (window.ScrollTrigger) ScrollTrigger.refresh();
    });
  }

  function initLogoutButtons() {
    document.querySelectorAll('.logout-trigger').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          await fetch('/api/auth/logout', { method: 'POST' });
        } finally {
          window.location.replace('/');
        }
      });
    });
  }

  async function bootstrap() {
    initLogoutButtons();

    const params = new URLSearchParams(window.location.search);
    const skipOpening = params.get('skipOpening') === '1';
    const previewRequested = params.get('preview') === '1';

    if (window.BirthdayCountdown.isActivated() || previewRequested) {
      await enterBirthdayExperience(skipOpening);
      return;
    }

    const skipBtn = document.getElementById('skip-countdown-btn');
    skipBtn?.addEventListener('click', async () => {
      await enterBirthdayExperience(false);
    });

    window.BirthdayCountdown.init(() => {
      enterBirthdayExperience(false);
    });
  }

  document.addEventListener('DOMContentLoaded', bootstrap);
})();
