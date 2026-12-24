// ui.say(lines): one line at a time. Click, Enter or Space to advance.
export function say(lines, { redTo = 0 } = {}) {
  return new Promise((resolve) => {
    if (!lines.length) return resolve();
    const box = document.createElement('div');
    box.className = 'say';
    box.innerHTML = '<p class="say-line" aria-live="polite"></p>';
    document.body.append(box);
    const line = box.querySelector('.say-line');
    let i = 0;
    let last = 0;

    function show() {
      line.textContent = lines[i];
      line.classList.remove('in');
      void line.offsetWidth; // restart the fade
      line.classList.add('in');
      box.style.setProperty('--red', (redTo * (i + 1)) / lines.length);
    }
    function next() {
      if (performance.now() - last < 300) return; // stops accidental skips
      last = performance.now();
      if (++i < lines.length) return show();
      document.removeEventListener('keydown', onKey);
      box.remove();
      resolve();
    }
    function onKey(e) {
      if ((e.key !== 'Enter' && e.code !== 'Space') || e.repeat) return;
      e.preventDefault();
      next();
    }
    box.addEventListener('click', next);
    document.addEventListener('keydown', onKey);
    show();
    last = performance.now();
  });
}

export const ui = { say };
