window.BirthdayGallery = (() => {
  let allPhotos = [];
  let filteredPhotos = [];
  let currentMode = 'polaroid';
  let currentFilter = 'all';
  let cinematicIndex = 0;
  let lightboxIndex = 0;
  let touchStartX = 0;

  function applyFilter(filter) {
    currentFilter = filter;
    filteredPhotos = filter === 'all'
      ? [...allPhotos]
      : allPhotos.filter((p) => p.category === filter);
    cinematicIndex = 0;
    renderCurrentMode();
  }

  function openLightbox(photoId) {
    const idx = filteredPhotos.findIndex((p) => p.id === photoId);
    lightboxIndex = idx >= 0 ? idx : allPhotos.findIndex((p) => p.id === photoId);
    const list = idx >= 0 ? filteredPhotos : allPhotos;
    if (lightboxIndex < 0) return;

    const modal = document.getElementById('lightbox-modal');
    modal.classList.remove('hidden');
    updateLightboxContent(list);
    document.body.style.overflow = 'hidden';
  }

  function updateLightboxContent(list = filteredPhotos.length ? filteredPhotos : allPhotos) {
    const photo = list[lightboxIndex];
    if (!photo) return;
    const img = document.getElementById('lightbox-img');
    const title = document.getElementById('lightbox-title');
    const caption = document.getElementById('lightbox-caption');
    const counter = document.getElementById('lightbox-counter');

    img.src = photo.file;
    img.alt = photo.title || `Anı ${photo.sourcePage}`;
    title.textContent = photo.title || `Anı #${photo.sourcePage}`;
    caption.textContent = photo.caption || photo.description || `Orijinal PDF Sayfası: ${photo.sourcePage}`;
    counter.textContent = `${lightboxIndex + 1} / ${list.length}`;
  }

  function stepLightbox(delta) {
    const list = filteredPhotos.length ? filteredPhotos : allPhotos;
    if (!list.length) return;
    lightboxIndex = (lightboxIndex + delta + list.length) % list.length;
    updateLightboxContent(list);
  }

  function closeLightbox() {
    document.getElementById('lightbox-modal')?.classList.add('hidden');
    document.body.style.overflow = '';
  }

  function renderCurrentMode() {
    const viewport = document.getElementById('gallery-viewport');
    if (!viewport) return;

    if (!filteredPhotos.length) {
      viewport.innerHTML = '<p style="text-align:center;color:var(--ink-muted);">Bu kategoride fotoğraf bulunamadı.</p>';
      return;
    }

    if (currentMode === 'polaroid') {
      const rotations = [-2.2, 1.8, -1.2, 2.4, -1.8, 1.3];
      viewport.innerHTML = `<div class="polaroid-grid">${filteredPhotos.map((p, idx) => `
        <article class="polaroid-card" style="--rot:${rotations[idx % rotations.length]}deg" data-photo-id="${p.id}" tabindex="0">
          <div class="polaroid-img-wrap">
            <img src="${p.thumbnail}" alt="${p.title}" loading="lazy" style="object-position:${p.objectPosition || 'center 25%'}" />
          </div>
          <p class="polaroid-caption">${p.title}</p>
        </article>
      `).join('')}</div>`;
    } else if (currentMode === 'masonry') {
      viewport.innerHTML = `<div class="masonry-grid">${filteredPhotos.map((p) => `
        <article class="masonry-item" data-photo-id="${p.id}" tabindex="0">
          <img src="${p.thumbnail}" alt="${p.title}" loading="lazy" />
        </article>
      `).join('')}</div>`;
    } else if (currentMode === 'swipe') {
      viewport.innerHTML = `<div class="swipe-carousel">${filteredPhotos.map((p) => `
        <article class="swipe-card" data-photo-id="${p.id}" tabindex="0">
          <img src="${p.thumbnail}" alt="${p.title}" loading="lazy" style="object-position:${p.objectPosition || 'center 25%'}" />
          <div class="swipe-card-body">
            <p style="font-family:var(--font-editorial);font-style:italic;color:var(--burgundy);">${p.title}</p>
            <p style="font-size:0.78rem;color:var(--ink-muted);">Sayfa ${p.sourcePage}</p>
          </div>
        </article>
      `).join('')}</div>`;
    } else if (currentMode === 'cinematic') {
      const p = filteredPhotos[cinematicIndex] || filteredPhotos[0];
      viewport.innerHTML = `
        <div class="cinematic-stage">
          <div class="cinematic-slide">
            <img src="${p.file}" alt="${p.title}" />
          </div>
          <div class="cinematic-overlay-info">
            <div>
              <p style="font-size:0.76rem;letter-spacing:0.16em;text-transform:uppercase;color:var(--gold-bright);">Sayfa ${p.sourcePage}</p>
              <h4 style="font-family:var(--font-display);font-size:1.75rem;">${p.title}</h4>
            </div>
            <div class="cinematic-controls">
              <button class="circle-btn" type="button" id="cine-prev" aria-label="Önceki">←</button>
              <button class="circle-btn" type="button" id="cine-expand" aria-label="Tam ekran">⤢</button>
              <button class="circle-btn" type="button" id="cine-next" aria-label="Sonraki">→</button>
            </div>
          </div>
        </div>
      `;
      document.getElementById('cine-prev')?.addEventListener('click', () => {
        cinematicIndex = (cinematicIndex - 1 + filteredPhotos.length) % filteredPhotos.length;
        renderCurrentMode();
      });
      document.getElementById('cine-next')?.addEventListener('click', () => {
        cinematicIndex = (cinematicIndex + 1) % filteredPhotos.length;
        renderCurrentMode();
      });
      document.getElementById('cine-expand')?.addEventListener('click', () => openLightbox(p.id));
    }

    viewport.querySelectorAll('[data-photo-id]').forEach((el) => {
      el.addEventListener('click', () => openLightbox(el.dataset.photoId));
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openLightbox(el.dataset.photoId);
        }
      });
    });
  }

  function renderChapters(chapters) {
    const container = document.getElementById('chapters-container');
    if (!container || !chapters) return;

    const byId = new Map(allPhotos.map((p) => [p.id, p]));
    container.innerHTML = chapters.map((ch) => {
      const photos = ch.photoIds.map((id) => byId.get(id)).filter(Boolean);
      return `
        <article class="chapter-card" data-theme="${ch.theme || 'ivory'}">
          <span class="eyebrow">${ch.number}</span>
          <h3 class="section-title" style="font-size:clamp(1.75rem,3.6vw,2.6rem);">${ch.title}</h3>
          <p class="section-subtitle">${ch.description}</p>
          <div class="chapter-photos-grid">
            ${photos.map((p) => `
              <div class="chapter-photo-item" data-photo-id="${p.id}" tabindex="0">
                <img src="${p.thumbnail}" alt="${p.title}" loading="lazy" style="object-position:${p.objectPosition || 'center 25%'}" />
              </div>
            `).join('')}
          </div>
        </article>
      `;
    }).join('');

    container.querySelectorAll('[data-photo-id]').forEach((el) => {
      el.addEventListener('click', () => openLightbox(el.dataset.photoId));
    });
  }

  function renderSpecialStories() {
    const grid = document.getElementById('special-stories-grid');
    if (!grid) return;

    const featuredIds = ['memory-001', 'memory-008', 'memory-013', 'memory-021', 'memory-022', 'memory-009'];
    const featured = featuredIds
      .map((id) => allPhotos.find((p) => p.id === id))
      .filter(Boolean);

    grid.innerHTML = featured.map((p) => `
      <article class="story-photo-card" data-photo-id="${p.id}">
        <img src="${p.thumbnail}" alt="${p.title}" loading="lazy" style="object-position:${p.objectPosition || 'center 25%'}" />
        <div class="story-photo-meta">
          <span class="story-page-tag">PDF Sayfa ${p.sourcePage}</span>
          <h4 style="font-family:var(--font-display);font-size:1.45rem;color:var(--burgundy);margin-top:0.25rem;">${p.title}</h4>
          <p style="font-size:0.9rem;color:var(--ink-muted);margin-top:0.3rem;">${p.description || p.caption || 'Anı açıklaması isteğe bağlı olarak eklenebilir.'}</p>
        </div>
      </article>
    `).join('');

    grid.querySelectorAll('[data-photo-id]').forEach((el) => {
      el.addEventListener('click', () => openLightbox(el.dataset.photoId));
    });
  }

  function renderFinalStrip() {
    const strip = document.getElementById('final-sequence-strip');
    if (!strip) return;
    const picks = ['memory-001', 'memory-003', 'memory-013', 'memory-019', 'memory-021', 'memory-022']
      .map((id) => allPhotos.find((p) => p.id === id))
      .filter(Boolean);

    strip.innerHTML = picks.map((p) => `
      <div class="final-thumb">
        <img src="${p.thumbnail}" alt="${p.title}" loading="lazy" style="object-position:${p.objectPosition || 'center 25%'}" />
      </div>
    `).join('');
  }

  function init(photos, chapters) {
    allPhotos = photos || [];
    filteredPhotos = [...allPhotos];

    const heroImg = document.getElementById('hero-portrait-img');
    const birthdayPhoto = allPhotos.find((p) => p.id === 'memory-001') || allPhotos[0];
    if (heroImg && birthdayPhoto) {
      heroImg.src = birthdayPhoto.file;
    }

    document.querySelectorAll('[data-gallery-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('[data-gallery-mode]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        currentMode = btn.dataset.galleryMode;
        renderCurrentMode();
      });
    });

    document.querySelectorAll('[data-filter]').forEach((chip) => {
      chip.addEventListener('click', () => {
        document.querySelectorAll('[data-filter]').forEach((c) => c.classList.remove('active'));
        chip.classList.add('active');
        applyFilter(chip.dataset.filter);
      });
    });

    // Lightbox events
    const modal = document.getElementById('lightbox-modal');
    document.getElementById('lightbox-close-btn')?.addEventListener('click', closeLightbox);
    document.getElementById('lightbox-prev-btn')?.addEventListener('click', () => stepLightbox(-1));
    document.getElementById('lightbox-next-btn')?.addEventListener('click', () => stepLightbox(1));

    modal?.addEventListener('click', (e) => {
      if (e.target === modal) closeLightbox();
    });
    modal?.addEventListener('touchstart', (e) => {
      touchStartX = e.changedTouches[0].clientX;
    }, { passive: true });
    modal?.addEventListener('touchend', (e) => {
      const dx = e.changedTouches[0].clientX - touchStartX;
      if (Math.abs(dx) > 45) stepLightbox(dx < 0 ? 1 : -1);
    }, { passive: true });

    document.addEventListener('keydown', (e) => {
      if (modal?.classList.contains('hidden')) return;
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowLeft') stepLightbox(-1);
      if (e.key === 'ArrowRight') stepLightbox(1);
    });

    renderCurrentMode();
    renderChapters(chapters);
    renderSpecialStories();
    renderFinalStrip();
  }

  return { init, openLightbox };
})();

