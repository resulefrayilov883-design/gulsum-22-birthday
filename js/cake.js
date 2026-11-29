window.BirthdayCake = (() => {
  const TOTAL_CANDLES = 22;
  let blownCount = 0;
  let micStream = null;
  let micRaf = 0;

  function checkAllOut() {
    const wishBox = document.getElementById('cake-wish-box');
    const relightBtn = document.getElementById('relight-candles-btn');
    if (blownCount >= TOTAL_CANDLES) {
      wishBox?.classList.add('visible');
      relightBtn?.classList.remove('hidden');
      window.BirthdayParticles.launchConfetti(window.innerWidth / 2, window.innerHeight * 0.5, 90);
      window.BirthdayMusic.playChime();
      stopMic();
    }
  }

  function extinguishCandle(btn) {
    if (!btn || btn.classList.contains('out')) return;
    btn.classList.add('out');
    btn.setAttribute('aria-pressed', 'true');
    blownCount += 1;
    window.BirthdayMusic.playPop();
    checkAllOut();
  }

  function extinguishAll() {
    const candles = Array.from(document.querySelectorAll('.candle-btn:not(.out)'));
    candles.forEach((btn, idx) => {
      setTimeout(() => extinguishCandle(btn), idx * 45);
    });
  }

  function relightAll() {
    blownCount = 0;
    document.querySelectorAll('.candle-btn').forEach((btn) => {
      btn.classList.remove('out');
      btn.setAttribute('aria-pressed', 'false');
    });
    document.getElementById('cake-wish-box')?.classList.remove('visible');
    document.getElementById('relight-candles-btn')?.classList.add('hidden');
  }

  function stopMic() {
    if (micRaf) cancelAnimationFrame(micRaf);
    if (micStream) {
      micStream.getTracks().forEach((t) => t.stop());
      micStream = null;
    }
  }

  async function startMicDetection() {
    const note = document.getElementById('mic-status-note');
    if (!navigator.mediaDevices?.getUserMedia) {
      if (note) note.textContent = 'Tarayıcınız mikrofonu desteklemiyor; "Mumları Üfle" butonunu kullanabilirsiniz.';
      return;
    }

    try {
      micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (note) note.textContent = 'Mikrofon açık — şimdi mumlara doğru üfleyin!';

      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const audioCtx = new AudioCtx();
      const source = audioCtx.createMediaStreamSource(micStream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);

      const data = new Uint8Array(analyser.frequencyBinCount);
      const detect = () => {
        if (!micStream || blownCount >= TOTAL_CANDLES) return;
        analyser.getByteFrequencyData(data);
        const avg = data.reduce((a, b) => a + b, 0) / data.length;
        if (avg > 42) {
          extinguishAll();
          if (note) note.textContent = 'Harika! Tüm mumlar söndü!';
          return;
        }
        micRaf = requestAnimationFrame(detect);
      };
      micRaf = requestAnimationFrame(detect);
    } catch {
      if (note) note.textContent = 'Mikrofon izni verilmedi; "Mumları Üfle" butonuna dokunabilirsiniz.';
    }
  }

  function init() {
    const rack = document.getElementById('candles-rack');
    if (!rack) return;

    rack.innerHTML = Array.from({ length: TOTAL_CANDLES }, (_, i) => `
      <button class="candle-btn" type="button" aria-label="Mum ${i + 1}" aria-pressed="false">
        <span class="flame" aria-hidden="true"></span>
        <span class="candle-stick" aria-hidden="true"></span>
      </button>
    `).join('');

    rack.querySelectorAll('.candle-btn').forEach((btn) => {
      btn.addEventListener('click', () => extinguishCandle(btn));
    });

    document.getElementById('blow-manual-btn')?.addEventListener('click', extinguishAll);
    document.getElementById('blow-mic-btn')?.addEventListener('click', startMicDetection);
    document.getElementById('relight-candles-btn')?.addEventListener('click', relightAll);
  }

  return { init };
})();

