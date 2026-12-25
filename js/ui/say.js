// ui.say(lines): one line at a time. Click, Enter or Space to advance.
const open = new Set(); // slides currently on screen

export function say(lines, { redFrom = 0, redTo = 0, gold = false } = {}) {
  return new Promise((resolve) => {
    if (!lines.length) return resolve();
    const box = document.createElement('div');
    box.className = gold ? 'say gold' : 'say';
    box.innerHTML = '<p class="say-line" aria-live="polite"></p>';
    box.style.setProperty('--red', redFrom);
    (document.getElementById('layer-ui') || document.body).append(box);
    const remove = () => {
      document.removeEventListener('keydown', onKey);
      box.remove();
      open.delete(remove);
    };
    open.add(remove);
    const line = box.querySelector('.say-line');
    let i = 0;
    let last = 0;

    function show() {
      line.textContent = lines[i];
      line.classList.remove('in');
      void line.offsetWidth; // restart the fade
      line.classList.add('in');
      box.style.setProperty('--red', redFrom + ((redTo - redFrom) * (i + 1)) / lines.length);
    }
    function next() {
      if (performance.now() - last < 300) return; // stops accidental skips
      last = performance.now();
      if (++i < lines.length) return show();
      remove();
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

// used by the engine when it jumps or restarts a scene
export function clear() {
  open.forEach((remove) => remove());
  document.querySelector('.title')?.remove();
}

export const ui = { say, clear };
