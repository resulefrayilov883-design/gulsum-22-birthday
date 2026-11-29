window.BirthdayCountdown = (() => {
  // 03 December 2026 00:00:00 Europe/Istanbul (UTC+3)
  const ACTIVATION_ISO = '2026-12-03T00:00:00+03:00';
  const ACTIVATION_UTC_MS = Date.parse(ACTIVATION_ISO);

  let tickInterval = null;
  let onActivatedCallback = null;
  let hasActivated = false;
  let stopCanvas = null;

  function pad(n) {
    return String(Math.max(0, Math.floor(n))).padStart(2, '0');
  }

  function isActivated() {
    return Date.now() >= ACTIVATION_UTC_MS;
  }

  function updateDisplay() {
    if (hasActivated) return;

    const diffMs = Math.max(0, ACTIVATION_UTC_MS - Date.now());
    const totalSeconds = Math.floor(diffMs / 1000);

    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    const dEl = document.getElementById('cd-days');
    const hEl = document.getElementById('cd-hours');
    const mEl = document.getElementById('cd-minutes');
    const sEl = document.getElementById('cd-seconds');

    if (dEl) dEl.textContent = pad(days);
    if (hEl) hEl.textContent = pad(hours);
    if (mEl) mEl.textContent = pad(minutes);
    if (sEl) sEl.textContent = pad(seconds);

    if (diffMs <= 0 && !hasActivated) {
      hasActivated = true;
      stop();
      onActivatedCallback?.();
    }
  }

  function stop() {
    hasActivated = true;
    if (tickInterval) {
      clearInterval(tickInterval);
      tickInterval = null;
    }
    if (stopCanvas) {
      stopCanvas();
      stopCanvas = null;
    }
  }

  function init(onActivated) {
    onActivatedCallback = onActivated;
    hasActivated = false;
    stopCanvas = window.BirthdayParticles.attachCanvas('countdown-canvas', 'ambient', 42);
    updateDisplay();
    if (!hasActivated) {
      tickInterval = setInterval(updateDisplay, 250);
    }
  }

  return { init, stop, isActivated };
})();
