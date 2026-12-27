// ui.say(lines, options): one line or chronicle paragraph at a time. Click, Enter or Space to advance.
// Backwards-compatible with ui.say(lines) and ui.say(lines, { redFrom, redTo, gold }).
// Also supports:
//   - mode: 'chronicle'  (comic-caption paragraph card with typewriter reveal; 1st click finishes reveal, 2nd advances)
//   - header: string     (small tracked uppercase stamp above the text)
//   - speaker: string    (uppercase speaker label with subtle color accents: THOR, DOOM, CYCLOPS)

const open = new Set(); // slides currently on screen

const TYPEWRITER_CHAR_MS = 18;
const POST_REVEAL_GUARD_MS = 160;
const SLIDE_GUARD_MS = 300;

function normalizeSpeakerKey(speaker) {
  return String(speaker || '').trim().toLowerCase();
}

export function say(
  lines,
  {
    redFrom = 0,
    redTo = 0,
    gold = false,
    mode = null,
    header = '',
    speaker = '',
    fadeInMs = 0,
    fadeOutMs = 0,
  } = {}
) {
  const list = Array.isArray(lines) ? lines : [lines];
  return new Promise((resolve) => {
    if (!list.length) return resolve();

    const isChronicle = mode === 'chronicle';
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    const speakerText = String(speaker || '').trim();
    const headerText = String(header || '').trim();

    // ui.say never mutates theme classes on body, #stage, or #layer-ui.
    // options.gold only styles this slide's text/card accents; epilogue.js owns the stage backdrop.
    const box = document.createElement('div');
    const classes = ['say'];
    if (gold) classes.push('gold');
    if (isChronicle) classes.push('is-chronicle');
    if (speakerText) classes.push('has-speaker');
    box.className = classes.join(' ');
    box.style.setProperty('--red', redFrom);

    if (speakerText) {
      box.dataset.speaker = normalizeSpeakerKey(speakerText);
    }

    const panel = document.createElement('div');
    panel.className = isChronicle ? 'say-chronicle-card' : 'say-inner';

    if (headerText) {
      const headerEl = document.createElement('div');
      headerEl.className = 'say-header';
      headerEl.textContent = headerText;
      panel.append(headerEl);
    }

    if (speakerText) {
      const speakerEl = document.createElement('div');
      speakerEl.className = 'say-speaker';
      speakerEl.dataset.speaker = normalizeSpeakerKey(speakerText);
      speakerEl.textContent = speakerText.toUpperCase();
      panel.append(speakerEl);
    }

    const line = document.createElement('p');
    line.className = 'say-line';
    line.setAttribute('aria-live', 'polite');
    panel.append(line);

    let cueEl = null;
    if (isChronicle) {
      cueEl = document.createElement('div');
      cueEl.className = 'say-cue';
      cueEl.textContent = 'CLICK TO CONTINUE';
      panel.append(cueEl);
    }

    box.append(panel);
    if (fadeInMs > 0 && !reducedMotion) {
      box.style.opacity = '0';
    }
    (document.getElementById('layer-ui') || document.body).append(box);
    if (fadeInMs > 0 && !reducedMotion) {
      if (window.gsap) {
        window.gsap.to(box, { opacity: 1, duration: fadeInMs / 1000, ease: 'power2.out' });
      } else {
        box.style.transition = `opacity ${fadeInMs}ms ease-out`;
        window.requestAnimationFrame(() => {
          box.style.opacity = '1';
        });
      }
    }

    let i = 0;
    let lastShownAt = 0;
    let revealedAt = 0;
    let isRevealing = false;
    let typeTimer = 0;
    let fullText = '';
    let finished = false;
    let closing = false;
    let fadeOutTimer = 0;

    const stopTypewriter = () => {
      if (typeTimer) {
        window.clearInterval(typeTimer);
        typeTimer = 0;
      }
    };

    const remove = () => {
      if (finished) return;
      finished = true;
      stopTypewriter();
      if (fadeOutTimer) {
        window.clearTimeout(fadeOutTimer);
        fadeOutTimer = 0;
      }
      if (window.gsap) {
        window.gsap.killTweensOf(box);
      }
      document.removeEventListener('keydown', onKey);
      box.remove();
      open.delete(remove);
    };
    open.add(remove);

    function finishReveal() {
      stopTypewriter();
      isRevealing = false;
      revealedAt = performance.now();
      line.textContent = fullText;
      if (cueEl) {
        cueEl.classList.add('is-ready');
      }
    }

    function show() {
      stopTypewriter();
      fullText = String(list[i] ?? '');
      lastShownAt = performance.now();
      box.style.setProperty('--red', redFrom + ((redTo - redFrom) * (i + 1)) / list.length);

      if (isChronicle && !reducedMotion && fullText.length > 0) {
        isRevealing = true;
        revealedAt = 0;
        let charIndex = 0;
        line.textContent = '';
        line.classList.remove('in');
        if (cueEl) {
          cueEl.classList.remove('is-ready');
        }
        const step = fullText.length > 160 ? 2 : 1;
        typeTimer = window.setInterval(() => {
          charIndex = Math.min(fullText.length, charIndex + step);
          line.textContent = fullText.slice(0, charIndex);
          if (charIndex >= fullText.length) {
            finishReveal();
          }
        }, TYPEWRITER_CHAR_MS);
      } else {
        isRevealing = false;
        revealedAt = lastShownAt;
        line.textContent = fullText;
        line.classList.remove('in');
        void line.offsetWidth; // restart the fade
        line.classList.add('in');
        if (cueEl) {
          cueEl.classList.add('is-ready');
        }
      }
    }

    function next() {
      if (finished || closing) return;

      // In chronicle mode, first click finishes revealing the paragraph immediately.
      if (isChronicle && isRevealing) {
        finishReveal();
        return;
      }

      const now = performance.now();
      if (isChronicle) {
        if (now - revealedAt < POST_REVEAL_GUARD_MS) return;
      } else {
        if (now - lastShownAt < SLIDE_GUARD_MS) return; // stops accidental skips
      }

      if (++i < list.length) {
        show();
        return;
      }

      if (fadeOutMs > 0 && !reducedMotion) {
        closing = true;
        box.style.pointerEvents = 'none';
        const done = () => {
          remove();
          resolve();
        };
        if (window.gsap) {
          window.gsap.to(box, {
            opacity: 0,
            duration: fadeOutMs / 1000,
            ease: 'power2.inOut',
            onComplete: done,
          });
        } else {
          box.style.transition = `opacity ${fadeOutMs}ms ease-in-out`;
          box.style.opacity = '0';
          fadeOutTimer = window.setTimeout(done, fadeOutMs + 20);
        }
        return;
      }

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
  });
}

// used by the engine when it jumps or restarts a scene
export function clear() {
  open.forEach((remove) => remove());
  document.querySelector('.title')?.remove();
}

export const ui = { say, clear };
