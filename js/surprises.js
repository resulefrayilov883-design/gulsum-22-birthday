window.BirthdaySurprises = (() => {
  const STORAGE_KEY = 'gulsum_22_discovered_hearts';
  let discovered = new Set();

  const heartPayloads = {
    '1': {
      title: '1. Sürpriz: Güzel Bir Kare',
      body: 'Güllerle dolu bu kare, senin gibi zarif ve içten bir gülümsemeyi hatırlatıyor.',
      photoId: 'memory-013'
    },
    '2': {
      title: '2. Sürpriz: Doğum Günü Dileği',
      body: 'Yeni yaşında karşına çıkan her yol huzura, her adım mutluluğa çıksın Gülsüm.',
      photoId: null
    },
    '3': {
      title: '3. Sürpriz: Çiçekli Kemer',
      body: 'Doğanın ve çiçeklerin içinde en güzel anılardan biri.',
      photoId: 'memory-021'
    },
    '4': {
      title: '4. Sürpriz: Şefkat Dolu Bir An',
      body: 'En masum ve sıcacık gülümsemelerin eşlik ettiği unutulmaz bir kare.',
      photoId: 'memory-008'
    },
    '5': {
      title: '5. Sürpriz: Büyük Final Kutlaması',
      body: 'İyi ki varsın, iyi ki bizimlesin Gülsüm! 22. yaşın ömrünün en güzel yılı olsun.',
      photoId: 'memory-001'
    }
  };

  function loadSaved() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr)) discovered = new Set(arr.map(String));
      }
    } catch {
      discovered = new Set();
    }
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...discovered]));
    } catch {
      // Ignore storage quota errors
    }
  }

  function updateUI() {
    const count = discovered.size;
    const pill = document.getElementById('hearts-progress-pill');
    const text = document.getElementById('hearts-progress-text');
    const fill = document.getElementById('hearts-progress-fill');
    const unlock = document.getElementById('hearts-unlock-msg');

    if (pill) pill.textContent = `5 sürprizden ${count} tanesi keşfedildi`;
    if (text) text.textContent = `5 sürprizden ${count} tanesi keşfedildi.`;
    if (fill) fill.style.width = `${(count / 5) * 100}%`;

    document.querySelectorAll('[data-heart-id]').forEach((btn) => {
      if (discovered.has(btn.dataset.heartId)) {
        btn.classList.add('found');
      }
    });

    if (count >= 5 && unlock) {
      unlock.classList.remove('hidden');
    }
  }

  function openModal(id, photos) {
    const payload = heartPayloads[id];
    if (!payload) return;

    const modal = document.getElementById('surprise-modal');
    const img = document.getElementById('surprise-modal-img');
    const title = document.getElementById('surprise-modal-title');
    const body = document.getElementById('surprise-modal-body');

    const photo = payload.photoId ? photos.find((p) => p.id === payload.photoId) : null;
    if (photo) {
      img.src = photo.thumbnail;
      img.alt = photo.title;
      img.classList.remove('hidden');
    } else {
      img.classList.add('hidden');
    }

    title.textContent = payload.title;
    body.textContent = payload.body;
    modal.classList.remove('hidden');
  }

  function init(photos) {
    loadSaved();
    updateUI();

    document.querySelectorAll('[data-heart-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.heartId;
        const isNew = !discovered.has(id);
        discovered.add(id);
        save();
        updateUI();
        window.BirthdayMusic.playChime();
        if (isNew && discovered.size === 5) {
          window.BirthdayParticles.launchConfetti(window.innerWidth / 2, window.innerHeight / 2, 100);
        } else {
          window.BirthdayParticles.launchConfetti(window.innerWidth / 2, window.innerHeight * 0.4, 30);
        }
        openModal(id, photos);
      });
    });

    const modal = document.getElementById('surprise-modal');
    document.getElementById('surprise-modal-close')?.addEventListener('click', () => {
      modal?.classList.add('hidden');
    });
    modal?.addEventListener('click', (e) => {
      if (e.target === modal) modal.classList.add('hidden');
    });
  }

  return { init };
})();

