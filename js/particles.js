window.BirthdayParticles = (() => {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const confettiBursts = [];

  function createParticle(width, height, mode = 'ambient') {
    const isPetal = mode === 'ambient' && Math.random() < 0.25;
    return {
      x: Math.random() * width,
      y: Math.random() * height,
      r: isPetal ? 3.5 + Math.random() * 3.5 : 1 + Math.random() * 2.3,
      vx: (Math.random() - 0.5) * (isPetal ? 0.55 : 0.25),
      vy: isPetal ? 0.35 + Math.random() * 0.55 : -0.18 - Math.random() * 0.35,
      alpha: 0.25 + Math.random() * 0.55,
      color: isPetal
        ? (Math.random() < 0.5 ? '#C98798' : '#EED8DA')
        : (Math.random() < 0.7 ? '#E8CA96' : '#FFFFFF'),
      isPetal,
      angle: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.02
    };
  }

  function attachCanvas(canvasId, mode = 'ambient', density = 36) {
    const canvas = document.getElementById(canvasId);
    if (!canvas || prefersReducedMotion) return () => {};

    const ctx = canvas.getContext('2d');
    let width = 0;
    let height = 0;
    let rafId = 0;
    let particles = [];
    const count = window.innerWidth < 640 ? Math.min(density, 22) : density;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth || window.innerWidth;
      height = canvas.clientHeight || window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (particles.length === 0) {
        particles = Array.from({ length: count }, () => createParticle(width, height, mode));
      }
    }

    function tick() {
      ctx.clearRect(0, 0, width, height);

      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.angle += p.spin;

        if (p.y < -12) p.y = height + 10;
        if (p.y > height + 12) p.y = -10;
        if (p.x < -12) p.x = width + 10;
        if (p.x > width + 12) p.x = -10;

        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.translate(p.x, p.y);
        if (p.isPetal) {
          ctx.rotate(p.angle);
          ctx.beginPath();
          ctx.ellipse(0, 0, p.r * 1.4, p.r * 0.75, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      if (canvasId === 'ambient-canvas') {
        for (let i = confettiBursts.length - 1; i >= 0; i--) {
          const c = confettiBursts[i];
          c.x += c.vx;
          c.y += c.vy;
          c.vy += 0.14;
          c.vx *= 0.99;
          c.angle += c.spin;
          c.life -= 1;

          ctx.save();
          ctx.globalAlpha = Math.max(0, c.life / c.maxLife);
          ctx.fillStyle = c.color;
          ctx.translate(c.x, c.y);
          ctx.rotate(c.angle);
          ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
          ctx.restore();

          if (c.life <= 0) confettiBursts.splice(i, 1);
        }
      }

      rafId = requestAnimationFrame(tick);
    }

    resize();
    window.addEventListener('resize', resize, { passive: true });
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }

  function launchConfetti(x = window.innerWidth / 2, y = window.innerHeight / 2, amount = 65) {
    if (prefersReducedMotion) return;
    const palette = ['#D5B078', '#E8CA96', '#C98798', '#541C2B', '#F8F2EC', '#EED8DA'];
    for (let i = 0; i < amount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 2.5 + Math.random() * 6.5;
      confettiBursts.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 3.5,
        w: 6 + Math.random() * 6,
        h: 4 + Math.random() * 5,
        color: palette[i % palette.length],
        angle: Math.random() * Math.PI,
        spin: (Math.random() - 0.5) * 0.25,
        life: 95 + Math.random() * 45,
        maxLife: 135
      });
    }
  }

  return { attachCanvas, launchConfetti };
})();

