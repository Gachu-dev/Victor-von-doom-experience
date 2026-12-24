// Person B — Temporary stubs for Person A (fx) and Person C (ui, audio).
// Follows RULES.md contract: every method returns a Promise.

const MAX_BANNERS = 4;
const BANNER_LIFETIME_MS = 2800;

function getBannerRoot() {
  return document.getElementById('debug-banners');
}

function getUiRoot() {
  return document.getElementById('layer-ui');
}

function formatOptions(options) {
  if (options === undefined || options === null) return '';
  if (typeof options === 'string') return ` ${options}`;
  try {
    const str = JSON.stringify(options);
    return str === '{}' ? '' : ` ${str}`;
  } catch {
    return '';
  }
}

export function showDebugBanner(channel, text, variant = channel) {
  const root = getBannerRoot();
  if (!root) return;

  const el = document.createElement('div');
  el.className = `debug-banner is-${variant}`;

  const tag = document.createElement('span');
  tag.className = 'debug-banner-tag';
  tag.textContent = channel;

  const msg = document.createElement('span');
  msg.textContent = text;

  el.appendChild(tag);
  el.appendChild(msg);
  root.appendChild(el);

  while (root.children.length > MAX_BANNERS) {
    root.removeChild(root.firstElementChild);
  }

  if (window.gsap) {
    window.gsap.fromTo(
      el,
      { opacity: 0, x: -10 },
      { opacity: 1, x: 0, duration: 0.16, ease: 'power2.out' }
    );
  }

  window.setTimeout(() => {
    if (!el.isConnected) return;
    if (window.gsap) {
      window.gsap.to(el, {
        opacity: 0,
        duration: 0.25,
        onComplete: () => el.remove(),
      });
    } else {
      el.remove();
    }
  }, BANNER_LIFETIME_MS);
}

function pulseCrackFlash() {
  const flash = document.getElementById('crack-flash');
  const stage = document.getElementById('stage');
  if (flash && window.gsap) {
    window.gsap.fromTo(
      flash,
      { opacity: 0.9 },
      { opacity: 0, duration: 0.38, ease: 'power2.out' }
    );
  }
  if (stage && window.gsap) {
    window.gsap.fromTo(
      stage,
      { x: -6 },
      {
        x: 0,
        duration: 0.28,
        ease: 'elastic.out(1, 0.3)',
        clearProps: 'x',
      }
    );
  }
}

export function createStubs() {
  let activeSayCleanup = null;

  const fx = {
    play(name, options) {
      const detail = `${name}${formatOptions(options)}`;
      console.log(`[FX STUB] play(${detail})`);
      const isCrack = name === 'crack';
      showDebugBanner('fx', `play("${name}")${formatOptions(options)}`, isCrack ? 'crack' : 'fx');

      if (isCrack) {
        pulseCrackFlash();
        return new Promise((resolve) => window.setTimeout(resolve, 260));
      }

      return new Promise((resolve) => window.setTimeout(resolve, 120));
    },
  };

  const ui = {
    say(lines) {
      const list = (Array.isArray(lines) ? lines : [lines])
        .filter((entry) => entry !== undefined && entry !== null && entry !== '');

      if (list.length === 0) {
        return Promise.resolve();
      }

      console.log('[UI STUB] say:', list);
      showDebugBanner('ui', `say(${list.length} line${list.length === 1 ? '' : 's'})`, 'ui');

      if (typeof activeSayCleanup === 'function') {
        activeSayCleanup();
      }

      const root = getUiRoot();
      if (!root) {
        return Promise.resolve();
      }

      return new Promise((resolve) => {
        let index = 0;
        let finished = false;

        const card = document.createElement('div');
        card.className = 'stub-say-wrap';
        card.setAttribute('role', 'dialog');
        card.setAttribute('aria-live', 'polite');

        const speakerEl = document.createElement('div');
        speakerEl.className = 'stub-say-speaker';

        const textEl = document.createElement('p');
        textEl.className = 'stub-say-text';

        const footerEl = document.createElement('div');
        footerEl.className = 'stub-say-footer';

        const counterEl = document.createElement('span');
        const hintEl = document.createElement('span');
        hintEl.className = 'stub-say-hint';
        hintEl.textContent = '[ CLICK / ENTER ]';

        footerEl.appendChild(counterEl);
        footerEl.appendChild(hintEl);
        card.appendChild(speakerEl);
        card.appendChild(textEl);
        card.appendChild(footerEl);
        root.appendChild(card);

        const renderLine = () => {
          const entry = list[index];
          if (typeof entry === 'string') {
            speakerEl.textContent = 'CHRONICLE · STUB';
            textEl.textContent = entry;
          } else {
            speakerEl.textContent = entry.speaker || 'CHRONICLE · STUB';
            textEl.textContent = entry.text || '';
          }
          counterEl.textContent = `${index + 1} / ${list.length}`;

          if (window.gsap) {
            window.gsap.fromTo(
              card,
              { opacity: 0.35, y: 6 },
              { opacity: 1, y: 0, duration: 0.16, ease: 'power2.out' }
            );
          }
        };

        const cleanup = () => {
          if (finished) return;
          finished = true;
          card.removeEventListener('click', onAdvance);
          window.removeEventListener('keydown', onKeyDown, true);
          if (activeSayCleanup === cleanup) {
            activeSayCleanup = null;
          }
          card.remove();
          resolve();
        };

        const onAdvance = (event) => {
          if (event) {
            event.preventDefault();
            event.stopPropagation();
          }
          index += 1;
          if (index >= list.length) {
            cleanup();
          } else {
            renderLine();
          }
        };

        const onKeyDown = (event) => {
          if (event.repeat) return;
          if (event.key === 'Enter') {
            // Do not swallow Enter while the failure overlay is active.
            const overlay = document.getElementById('layer-overlay');
            if (overlay && overlay.children.length > 0) return;
            onAdvance(event);
          }
        };

        activeSayCleanup = cleanup;
        card.addEventListener('click', onAdvance);
        window.addEventListener('keydown', onKeyDown, true);
        renderLine();
      });
    },

    clear() {
      if (typeof activeSayCleanup === 'function') {
        activeSayCleanup();
      }
    },
  };

  const audio = {
    play(name) {
      console.log(`[AUDIO STUB] play("${name}")`);
      showDebugBanner('audio', `play("${name}")`, 'audio');
      return Promise.resolve();
    },
  };

  return { fx, ui, audio };
}

