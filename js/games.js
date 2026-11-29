window.BirthdayGames = (() => {
  let photos = [];
  let activeCleanup = null;

  function renderCatchGame(stage) {
    let score = 0;
    let timeLeft = 20;
    let running = true;

    stage.innerHTML = `
      <div style="display:flex;justify-content:space-between;width:100%;max-width:420px;margin-bottom:0.75rem;font-weight:600;color:var(--burgundy);">
        <span id="catch-score">Puan: 0</span>
        <span id="catch-time">Süre: 20s</span>
      </div>
      <div id="catch-area" style="position:relative;width:100%;height:260px;overflow:hidden;border-radius:12px;background:rgba(255,255,255,0.6);"></div>
    `;

    const area = document.getElementById('catch-area');
    const scoreEl = document.getElementById('catch-score');
    const timeEl = document.getElementById('catch-time');

    const spawner = setInterval(() => {
      if (!running || !area) return;
      const heart = document.createElement('button');
      heart.type = 'button';
      heart.className = 'game-floating-heart';
      heart.textContent = Math.random() < 0.25 ? '💛' : '💖';
      heart.style.fontSize = `${24 + Math.random() * 14}px`;
      heart.style.left = `${8 + Math.random() * 82}%`;
      heart.style.top = '250px';
      area.appendChild(heart);

      let y = 250;
      const speed = 1.6 + Math.random() * 1.8;
      const move = setInterval(() => {
        if (!running) {
          clearInterval(move);
          return;
        }
        y -= speed;
        heart.style.top = `${y}px`;
        if (y < -36) {
          clearInterval(move);
          heart.remove();
        }
      }, 24);

      heart.addEventListener('click', () => {
        if (!running) return;
        score += 1;
        if (scoreEl) scoreEl.textContent = `Puan: ${score}`;
        window.BirthdayMusic.playPop();
        clearInterval(move);
        heart.remove();
      });
    }, 620);

    const timer = setInterval(() => {
      timeLeft -= 1;
      if (timeEl) timeEl.textContent = `Süre: ${timeLeft}s`;
      if (timeLeft <= 0) {
        running = false;
        clearInterval(spawner);
        clearInterval(timer);
        if (area) {
          area.innerHTML = `
            <div style="height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0.75rem;">
              <p style="font-family:var(--font-display);font-size:1.8rem;color:var(--burgundy);">Harika! Toplam ${score} kalp yakaladın!</p>
              <button class="btn-primary" type="button" id="catch-restart">Tekrar Oyna</button>
            </div>
          `;
          document.getElementById('catch-restart')?.addEventListener('click', () => renderCatchGame(stage));
        }
      }
    }, 1000);

    return () => {
      running = false;
      clearInterval(spawner);
      clearInterval(timer);
    };
  }

  function renderMemoryGame(stage) {
    const picks = photos.slice(0, 6);
    const deck = [...picks, ...picks]
      .map((p, i) => ({ ...p, uid: `${p.id}-${i}`, sort: Math.random() }))
      .sort((a, b) => a.sort - b.sort);

    let first = null;
    let lock = false;
    let matchedPairs = 0;
    let moves = 0;

    stage.innerHTML = `
      <p id="memory-status" style="margin-bottom:0.85rem;font-weight:600;color:var(--burgundy);">Hamle: 0 • Eşleşen: 0 / ${picks.length}</p>
      <div class="memory-board">
        ${deck.map((card, idx) => `
          <button class="memory-card" type="button" data-idx="${idx}" data-id="${card.id}" aria-label="Kart ${idx + 1}">
            <span>✦</span>
            <img src="${card.thumbnail}" alt="${card.title}" />
          </button>
        `).join('')}
      </div>
    `;

    const statusEl = document.getElementById('memory-status');
    stage.querySelectorAll('.memory-card').forEach((cardEl) => {
      cardEl.addEventListener('click', () => {
        if (lock || cardEl.classList.contains('flipped') || cardEl.classList.contains('matched')) return;
        cardEl.classList.add('flipped');

        if (!first) {
          first = cardEl;
          return;
        }

        moves += 1;
        if (first.dataset.id === cardEl.dataset.id) {
          first.classList.add('matched');
          cardEl.classList.add('matched');
          matchedPairs += 1;
          first = null;
          window.BirthdayMusic.playChime();
          if (matchedPairs === picks.length) {
            window.BirthdayParticles.launchConfetti(window.innerWidth / 2, window.innerHeight * 0.5, 70);
            if (statusEl) statusEl.textContent = `Tebrikler! ${moves} hamlede tüm kartları eşleştirdin!`;
            return;
          }
        } else {
          lock = true;
          const prev = first;
          first = null;
          setTimeout(() => {
            prev.classList.remove('flipped');
            cardEl.classList.remove('flipped');
            lock = false;
          }, 700);
        }

        if (statusEl) statusEl.textContent = `Hamle: ${moves} • Eşleşen: ${matchedPairs} / ${picks.length}`;
      });
    });

    return () => {};
  }

  function renderBalloonsGame(stage) {
    const wishes = [
      'Yüzün hep gülsün!',
      'Sağlık ve huzur seninle olsun.',
      'Nice güzel anılara!',
      '22. yaşın şans getirsin.',
      'Hayallerin gerçek olsun!',
      'İyi ki doğdun Gülsüm!'
    ];

    stage.innerHTML = `
      <p id="balloon-msg" style="min-height:1.6em;font-family:var(--font-editorial);font-style:italic;color:var(--burgundy);margin-bottom:0.85rem;">Balonlara dokun ve içindeki dileği gör!</p>
      <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:1.25rem;padding:1rem;">
        ${wishes.map((w, i) => `
          <button type="button" class="btn-outline" data-wish="${w}" style="padding:1rem 1.35rem;border-radius:50% 50% 45% 45%;background:${i % 2 === 0 ? 'var(--burgundy)' : 'var(--rose)'};color:var(--white);border-color:var(--gold);">
            🎈
          </button>
        `).join('')}
      </div>
    `;

    const msgEl = document.getElementById('balloon-msg');
    stage.querySelectorAll('[data-wish]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        if (btn.disabled) return;
        btn.disabled = true;
        btn.style.opacity = '0.35';
        btn.textContent = '✨';
        if (msgEl) msgEl.textContent = btn.dataset.wish;
        window.BirthdayMusic.playPop();
        window.BirthdayParticles.launchConfetti(e.clientX || window.innerWidth / 2, e.clientY || window.innerHeight / 2, 24);
      });
    });

    return () => {};
  }

  function renderStarGame(stage) {
    const wishes = [
      'Yeni yaşın kalbine ferahlık, yoluna ışık getirsin.',
      'Sevdiklerinle geçireceğin en güzel yıllar senin olsun.',
      'Her sabahın umutla, her akşamın huzurla dolsun.',
      '22. yaşında tüm güzel dileklerin gerçekleşsin Gülsüm!'
    ];
    let idx = 0;

    stage.innerHTML = `
      <button id="wish-star-btn" class="wish-star-btn" type="button" aria-label="Dilek yıldızına dokun">✦</button>
      <p id="wish-star-text" style="margin-top:1.25rem;max-width:44ch;font-family:var(--font-editorial);font-style:italic;font-size:1.15rem;color:var(--burgundy);">
        Dilek yıldızına dokun ve yeni yaş dileğini aç...
      </p>
    `;

    const starBtn = document.getElementById('wish-star-btn');
    const textEl = document.getElementById('wish-star-text');
    starBtn?.addEventListener('click', (e) => {
      if (textEl) textEl.textContent = wishes[idx % wishes.length];
      idx += 1;
      window.BirthdayMusic.playChime();
      window.BirthdayParticles.launchConfetti(e.clientX || window.innerWidth / 2, e.clientY || window.innerHeight / 2, 35);
    });

    return () => {};
  }

  function loadGame(name) {
    const stage = document.getElementById('game-stage');
    if (!stage) return;
    if (activeCleanup) activeCleanup();

    if (name === 'catch') activeCleanup = renderCatchGame(stage);
    else if (name === 'memory') activeCleanup = renderMemoryGame(stage);
    else if (name === 'balloons') activeCleanup = renderBalloonsGame(stage);
    else if (name === 'star') activeCleanup = renderStarGame(stage);
  }

  function init(photoList) {
    photos = photoList || [];
    document.querySelectorAll('[data-game]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('[data-game]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        loadGame(btn.dataset.game);
      });
    });
    loadGame('catch');
  }

  return { init };
})();

