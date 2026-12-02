(() => {
  const form = document.getElementById('login-form');
  const input = document.getElementById('login-password');
  const toggle = document.getElementById('toggle-pw-btn');
  const feedback = document.getElementById('login-feedback');
  const button = document.getElementById('login-submit-btn');

  const PASSWORD = '2004';
  const ATTEMPTS_KEY = 'gulsum_attempts';
  const LOCK_KEY = 'gulsum_lock';
  const LOCK_TIME = 15 * 60 * 1000;
  let timer;

  function message(text, error = true) {
    if (!feedback) return;
    feedback.textContent = text;
    feedback.classList.remove('hidden');
    feedback.style.color = error ? '#FCA5A5' : '#6EE7B7';
  }

  function lockCountdown() {
    clearInterval(timer);

    function update() {
      const left = Math.max(
        0,
        Number(localStorage.getItem(LOCK_KEY) || 0) - Date.now()
      );

      if (left <= 0) {
        clearInterval(timer);
        localStorage.removeItem(LOCK_KEY);
        localStorage.removeItem(ATTEMPTS_KEY);
        if (button) button.disabled = false;
        if (input) input.disabled = false;
        feedback?.classList.add('hidden');
        return;
      }

      if (button) button.disabled = true;
      if (input) input.disabled = true;

      const seconds = Math.ceil(left / 1000);
      const minutes = String(Math.floor(seconds / 60)).padStart(2, '0');
      const secs = String(seconds % 60).padStart(2, '0');

      message(`Çok fazla hatalı deneme. ${minutes}:${secs} sonra tekrar deneyin.`);
    }

    update();
    timer = setInterval(update, 1000);
  }

  if (sessionStorage.getItem('gulsum_access') === 'true') {
    window.location.replace('app.html');
    return;
  }

  if (Number(localStorage.getItem(LOCK_KEY) || 0) > Date.now()) {
    lockCountdown();
  }

  toggle?.addEventListener('click', () => {
    if (input) {
      input.type = input.type === 'password' ? 'text' : 'password';
    }
  });

  form?.addEventListener('submit', (event) => {
    event.preventDefault();

    if (Number(localStorage.getItem(LOCK_KEY) || 0) > Date.now()) {
      lockCountdown();
      return;
    }

    if (localStorage.getItem(LOCK_KEY)) {
      localStorage.removeItem(LOCK_KEY);
      localStorage.removeItem(ATTEMPTS_KEY);
    }

    const password = input?.value?.trim() || '';

    if (!password) {
      message('Lütfen şifreyi girin.');
      input?.focus();
      return;
    }

    if (password === PASSWORD) {
      sessionStorage.setItem('gulsum_access', 'true');
      localStorage.removeItem(ATTEMPTS_KEY);
      localStorage.removeItem(LOCK_KEY);
      message('Giriş başarılı, yönlendiriliyorsunuz...', false);
      window.location.href = 'app.html';
      return;
    }

    const attempts =
      Number(localStorage.getItem(ATTEMPTS_KEY) || 0) + 1;

    localStorage.setItem(ATTEMPTS_KEY, String(attempts));

    if (attempts >= 3) {
      localStorage.setItem(LOCK_KEY, String(Date.now() + LOCK_TIME));
      lockCountdown();
    } else {
      message(`Hatalı şifre. Kalan deneme hakkı: ${3 - attempts}`);
      if (input) input.value = '';
      input?.focus();
    }
  });
})();
