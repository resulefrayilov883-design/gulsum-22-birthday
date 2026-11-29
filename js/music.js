window.BirthdayMusic = (() => {
  let ctx = null;
  let masterGain = null;
  let isPlaying = false;
  let isMuted = false;
  let volume = 0.45;
  let loopTimer = null;
  let stepIndex = 0;

  // Gentle warm ambient arpeggio notes (F major / D minor peaceful chord progression)
  const melody = [
    349.23, 440.0, 523.25, 659.25,
    587.33, 440.0, 523.25, 440.0,
    392.0, 493.88, 587.33, 698.46,
    523.25, 440.0, 349.23, 440.0
  ];

  function ensureContext() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      masterGain.gain.value = isMuted ? 0 : volume;
      masterGain.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') {
      ctx.resume();
    }
    return true;
  }

  function playTone(freq, duration = 0.9, type = 'sine', gainScale = 0.14) {
    if (!ensureContext()) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(gainScale, now + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(g);
    g.connect(masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.05);
  }

  function scheduleNextNote() {
    if (!isPlaying) return;
    const freq = melody[stepIndex % melody.length];
    playTone(freq, 1.4, 'sine', 0.12);
    if (stepIndex % 4 === 0) {
      playTone(freq / 2, 2.2, 'triangle', 0.08);
    }
    stepIndex += 1;
    loopTimer = setTimeout(scheduleNextNote, 680);
  }

  function setPlaying(play) {
    if (!ensureContext()) return;
    if (play === isPlaying) return;
    isPlaying = play;
    const toggleBtn = document.getElementById('music-toggle-btn');
    const label = document.getElementById('music-status-label');

    if (isPlaying) {
      if (toggleBtn) toggleBtn.textContent = '❚❚';
      if (label) label.textContent = 'Çalıyor';
      scheduleNextNote();
    } else {
      clearTimeout(loopTimer);
      if (toggleBtn) toggleBtn.textContent = '▶';
      if (label) label.textContent = 'Müzik';
    }
  }

  function toggle() {
    setPlaying(!isPlaying);
  }

  function setVolume(val) {
    volume = Math.min(1, Math.max(0, Number(val)));
    const slider = document.getElementById('music-volume-slider');
    if (slider) slider.value = String(volume);
    if (masterGain && ctx) {
      masterGain.gain.setTargetAtTime(isMuted ? 0 : volume, ctx.currentTime, 0.05);
    }
  }

  function setMuted(muted) {
    isMuted = Boolean(muted);
    const muteBtn = document.getElementById('music-mute-btn');
    if (muteBtn) muteBtn.textContent = isMuted ? '🔇' : '🔊';
    if (masterGain && ctx) {
      masterGain.gain.setTargetAtTime(isMuted ? 0 : volume, ctx.currentTime, 0.05);
    }
  }

  function toggleMute() {
    setMuted(!isMuted);
  }

  function playChime() {
    if (isMuted) return;
    playTone(523.25, 0.45, 'sine', 0.12);
    setTimeout(() => playTone(659.25, 0.55, 'sine', 0.12), 90);
    setTimeout(() => playTone(783.99, 0.75, 'sine', 0.12), 180);
  }

  function playPop() {
    if (isMuted) return;
    playTone(620, 0.14, 'triangle', 0.14);
  }

  function init() {
    const toggleBtn = document.getElementById('music-toggle-btn');
    const volumeSlider = document.getElementById('music-volume-slider');
    const muteBtn = document.getElementById('music-mute-btn');

    toggleBtn?.addEventListener('click', toggle);
    volumeSlider?.addEventListener('input', (e) => setVolume(e.target.value));
    muteBtn?.addEventListener('click', toggleMute);
  }

  return {
    init,
    playChime,
    playPop,
    start: () => setPlaying(true),
    pause: () => setPlaying(false),
    setVolume,
    setMuted,
    getState: () => ({ isPlaying, isMuted, volume })
  };
})();

