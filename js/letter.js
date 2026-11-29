window.BirthdayLetter = (() => {
  let isOpened = false;

  function init(letterData) {
    const envelope = document.getElementById('envelope-box');
    const paper = document.getElementById('letter-paper');
    if (!envelope || !paper || !letterData) return;

    const paragraphsHtml = (letterData.paragraphs || [])
      .map((p) => `<p class="letter-paragraph">${p}</p>`)
      .join('');

    paper.innerHTML = `
      <p class="letter-salutation">${letterData.salutation || 'Sevgili Gülsüm,'}</p>
      ${paragraphsHtml}
      <p class="letter-signature">${letterData.signature || ''}</p>
    `;

    envelope.addEventListener('click', () => {
      if (isOpened) return;
      isOpened = true;
      envelope.classList.add('opened');
      window.BirthdayMusic.playChime();

      setTimeout(() => {
        paper.classList.add('visible');
        if (window.gsap && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          gsap.fromTo(paper, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out' });
          gsap.fromTo(
            paper.querySelectorAll('.letter-paragraph, .letter-salutation, .letter-signature'),
            { opacity: 0, y: 12 },
            { opacity: 1, y: 0, duration: 0.55, stagger: 0.22, ease: 'power2.out' }
          );
        }
      }, 380);
    });
  }

  return { init };
})();

