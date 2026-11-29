(() => {
  const form = document.getElementById('login-form');
  const input = document.getElementById('login-password');
  const toggleBtn = document.getElementById('toggle-pw-btn');
  const feedback = document.getElementById('login-feedback');
  const submitBtn = document.getElementById('login-submit-btn');

  let lockTimer = null;

  function showMessage(text, isError = true) {
    if (!feedback) return;
    feedback.textContent = text;
    feedback.classList.remove('hidden');
    feedback.style.color = isError ? '#FCA5A5' : '#6EE7B7';
  }

  function startLockCountdown(seconds) {
    if (lockTimer) clearInterval(lockTimer);
    let remaining = Math.max(1, Math.floor(seconds));
    if (submitBtn) submitBtn.disabled = true;
    if (input) input.disabled = true;

    const render = () => {
      const m = String(Math.floor(remaining / 60)).padStart(2, '0');
      const s = String(remaining % 60).padStart(2, '0');
      showMessage(`Çok fazla hatalı deneme. Lütfen ${m}:${s} sonra tekrar deneyin.`, true);
      if (remaining <= 0) {
        clearInterval(lockTimer);
        if (submitBtn) submitBtn.disabled = false;
        if (input) input.disabled = false;
        feedback?.classList.add('hidden');
      }
      remaining -= 1;
    };

    render();
    lockTimer = setInterval(render, 1000);
  }

  toggleBtn?.addEventListener('click', () => {
    if (!input) return;
    input.type = input.type === 'password' ? 'text' : 'password';
  });

  async function checkExistingSession() {
    try {
      const res = await fetch('/api/auth/status', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      if (data.authenticated) {
        window.location.replace('/app.html');
        return;
      }
      if (data.blocked && data.retryAfterSeconds > 0) {
        startLockCountdown(data.retryAfterSeconds);
      }
    } catch {
      // Ignore transient network check errors
    }
  }

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const password = input?.value?.trim() || '';
    if (!password) {
      showMessage('Lütfen şifreyi girin.', true);
      input?.focus();
      return;
    }

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Kontrol ediliyor...';
    }

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password })
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok && data.authenticated) {
        showMessage('Giriş başarılı, yönlendiriliyorsunuz...', false);
        window.location.replace('/app.html');
        return;
      }

      if (res.status === 429 || data.blocked) {
        startLockCountdown(data.retryAfterSeconds || 900);
      } else {
        showMessage(data.error || 'Hatalı şifre.', true);
        if (submitBtn) submitBtn.disabled = false;
      }
    } catch {
      showMessage('Bağlantı hatası oluştu. Lütfen tekrar deneyin.', true);
      if (submitBtn) submitBtn.disabled = false;
    } finally {
      if (submitBtn && !submitBtn.disabled) {
        submitBtn.textContent = 'Giriş Yap';
      } else if (submitBtn) {
        submitBtn.textContent = 'Giriş Yap';
      }
    }
  });

  document.addEventListener('DOMContentLoaded', checkExistingSession);
})();
