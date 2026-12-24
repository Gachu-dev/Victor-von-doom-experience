// Person B — QTE Engine (Detroit: Become Human style prompt plate).
// Contract: qte({ key, type, count, timeMs, label, onProgress }) -> Promise<boolean>
// Supports: 'tap', 'hold', 'mash', and untimed mode (when timeMs is omitted).

const RING_RADIUS = 38;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;
const HOLD_RING_RADIUS = 32;
const HOLD_RING_CIRCUMFERENCE = 2 * Math.PI * HOLD_RING_RADIUS;

const SPECIAL_KEY_LABELS = {
  space: 'SPACE',
  ' ': 'SPACE',
  enter: 'ENTER',
  escape: 'ESC',
  arrowup: '↑',
  arrowdown: '↓',
  arrowleft: '←',
  arrowright: '→',
  shift: 'SHIFT',
};

let activeCancelFn = null;

function normalizeKeySpec(rawKey = 'Space') {
  const input = String(rawKey).trim();
  const lower = input.toLowerCase();

  if (lower === 'space' || lower === 'spacebar' || input === ' ') {
    return { display: 'SPACE', codes: ['Space'], keys: [' ', 'space', 'spacebar'], preventScroll: true };
  }

  if (/^key[a-z]$/i.test(input)) {
    const ch = input.slice(3).toUpperCase();
    return { display: ch, codes: [`Key${ch}`], keys: [ch.toLowerCase()], preventScroll: false };
  }

  if (/^digit[0-9]$/i.test(input)) {
    const d = input.slice(5);
    return { display: d, codes: [`Digit${d}`], keys: [d], preventScroll: false };
  }

  if (/^[a-z]$/i.test(input)) {
    const ch = input.toUpperCase();
    return { display: ch, codes: [`Key${ch}`], keys: [ch.toLowerCase()], preventScroll: false };
  }

  if (/^[0-9]$/.test(input)) {
    return { display: input, codes: [`Digit${input}`], keys: [input], preventScroll: false };
  }

  const label = SPECIAL_KEY_LABELS[lower] || input.toUpperCase();
  const preventScroll = lower.startsWith('arrow');
  return {
    display: label,
    codes: [input, input.charAt(0).toUpperCase() + input.slice(1)],
    keys: [lower],
    preventScroll,
  };
}

function matchesKey(event, spec) {
  const eventCode = (event.code || '').toLowerCase();
  const eventKey = (event.key || '').toLowerCase();
  if (spec.codes.some((c) => c.toLowerCase() === eventCode)) return true;
  if (spec.keys.some((k) => k === eventKey)) return true;
  return false;
}

function createSvgElement(tag, attrs = {}) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  return el;
}

export function cancelActiveQte() {
  if (typeof activeCancelFn === 'function') {
    const fn = activeCancelFn;
    activeCancelFn = null;
    fn();
  }
}

export function qte({
  key = 'Space',
  type = 'tap',
  count,
  timeMs,
  label = '',
  onProgress,
} = {}) {
  // Ensure only one prompt is active at a time.
  cancelActiveQte();

  const root = document.getElementById('layer-qte');
  if (!root) {
    console.warn('[QTE] Missing #layer-qte container');
    return Promise.resolve(false);
  }

  const mode = type === 'hold' || type === 'mash' ? type : 'tap';
  const keySpec = normalizeKeySpec(key);
  const hasTimeMs = typeof timeMs === 'number' && Number.isFinite(timeMs) && timeMs > 0;
  const hasExplicitCount = typeof count === 'number' && Number.isFinite(count) && count > 0;
  const isUntimed = !hasTimeMs;

  const targetCount = mode === 'mash' ? Math.max(1, Math.round(hasExplicitCount ? count : 3)) : 1;

  // Hold duration:
  // - If `count` is provided, hold for `count` seconds.
  // - Else if `timeMs` is provided, hold for `timeMs` ms.
  // - Fallback: 1500ms.
  const holdRequiredMs = mode === 'hold'
    ? (hasExplicitCount ? count * 1000 : (hasTimeMs ? timeMs : 1500))
    : 0;

  // Build prompt plate DOM
  const anchor = document.createElement('div');
  anchor.className = 'qte-anchor';

  const plate = document.createElement('div');
  plate.className = `qte-plate is-mode-${mode}${isUntimed ? ' is-untimed' : ''}`;
  plate.setAttribute('role', 'group');
  plate.setAttribute('aria-label', label || `${mode} ${keySpec.display}`);

  // Left: key button wrapped with SVG timer ring & optional hold ring
  const control = document.createElement('div');
  control.className = 'qte-control';

  const svg = createSvgElement('svg', {
    class: 'qte-ring-svg',
    viewBox: '0 0 84 84',
    'aria-hidden': 'true',
  });

  const ringTrack = createSvgElement('circle', {
    class: 'qte-ring-track',
    cx: 42,
    cy: 42,
    r: RING_RADIUS,
  });

  const ringProgress = createSvgElement('circle', {
    class: 'qte-ring-progress',
    cx: 42,
    cy: 42,
    r: RING_RADIUS,
    'stroke-dasharray': RING_CIRCUMFERENCE,
    'stroke-dashoffset': 0,
  });

  svg.appendChild(ringTrack);
  svg.appendChild(ringProgress);

  let holdRing = null;
  if (mode === 'hold') {
    holdRing = createSvgElement('circle', {
      class: 'qte-ring-hold',
      cx: 42,
      cy: 42,
      r: HOLD_RING_RADIUS,
      'stroke-dasharray': HOLD_RING_CIRCUMFERENCE,
      'stroke-dashoffset': HOLD_RING_CIRCUMFERENCE,
    });
    svg.appendChild(holdRing);
  }

  const keyBtn = document.createElement('button');
  keyBtn.type = 'button';
  keyBtn.className = `qte-key-btn${keySpec.display.length > 2 ? ' is-wide-key' : ''}`;
  keyBtn.textContent = keySpec.display;
  keyBtn.setAttribute('aria-label', `${mode} ${keySpec.display}`);

  control.appendChild(svg);
  control.appendChild(keyBtn);

  // Right: metadata, label, progress pips/bar
  const info = document.createElement('div');
  info.className = 'qte-info';

  const typeRow = document.createElement('div');
  typeRow.className = 'qte-type-row';

  const verbEl = document.createElement('span');
  verbEl.textContent = mode === 'hold' ? 'HOLD' : (mode === 'mash' ? 'RAPID' : 'PRESS');

  const modeTag = document.createElement('span');
  modeTag.className = 'qte-mode-tag';
  modeTag.textContent = isUntimed ? 'UNTIMED' : `${(timeMs / 1000).toFixed(1)}S`;

  typeRow.appendChild(verbEl);
  typeRow.appendChild(modeTag);

  const labelEl = document.createElement('div');
  labelEl.className = 'qte-label';
  labelEl.textContent = label || keySpec.display;

  const subRow = document.createElement('div');
  subRow.className = 'qte-subrow';

  const pips = [];
  let holdBarFill = null;
  let countReadout = null;

  if (mode === 'mash') {
    const pipWrap = document.createElement('div');
    pipWrap.className = 'qte-pips';
    for (let i = 0; i < targetCount; i += 1) {
      const pip = document.createElement('span');
      pip.className = 'qte-pip';
      pips.push(pip);
      pipWrap.appendChild(pip);
    }
    countReadout = document.createElement('span');
    countReadout.className = 'qte-count-readout';
    countReadout.textContent = `0 / ${targetCount}`;
    subRow.appendChild(pipWrap);
    subRow.appendChild(countReadout);
  } else if (mode === 'hold') {
    const track = document.createElement('div');
    track.className = 'qte-progress-track';
    holdBarFill = document.createElement('div');
    holdBarFill.className = 'qte-progress-fill';
    track.appendChild(holdBarFill);
    countReadout = document.createElement('span');
    countReadout.className = 'qte-count-readout';
    countReadout.textContent = `0.0 / ${(holdRequiredMs / 1000).toFixed(1)}S`;
    subRow.appendChild(track);
    subRow.appendChild(countReadout);
  } else {
    countReadout = document.createElement('span');
    countReadout.className = 'qte-count-readout';
    countReadout.textContent = 'KEY OR CLICK';
    subRow.appendChild(countReadout);
  }

  info.appendChild(typeRow);
  info.appendChild(labelEl);
  info.appendChild(subRow);

  // Bottom razor-thin shrinking timer bar (hidden when untimed)
  const barWrap = document.createElement('div');
  barWrap.className = 'qte-bar-wrap';
  const barFill = document.createElement('div');
  barFill.className = 'qte-bar-fill';
  barWrap.appendChild(barFill);

  plate.appendChild(control);
  plate.appendChild(info);
  plate.appendChild(barWrap);
  anchor.appendChild(plate);
  root.appendChild(anchor);

  // Entrance animation
  if (window.gsap) {
    window.gsap.fromTo(
      plate,
      { opacity: 0, y: 12, scale: 0.96 },
      { opacity: 1, y: 0, scale: 1, duration: 0.18, ease: 'power2.out' }
    );
  }

  return new Promise((resolve) => {
    let settled = false;
    let rafId = 0;
    let finishTimer = 0;
    let doneCount = 0;

    // Hold state
    let keyHeld = false;
    let pointerHeld = false;
    let holdElapsedMs = 0;
    let lastProgressBucket = -1;

    const startTime = performance.now();
    let lastFrameTime = startTime;

    const isCurrentlyHolding = () => keyHeld || pointerHeld;

    const updateTimerVisual = (remainingFraction) => {
      if (isUntimed) return;
      const clamped = Math.max(0, Math.min(1, remainingFraction));
      const offset = RING_CIRCUMFERENCE * (1 - clamped);
      ringProgress.setAttribute('stroke-dashoffset', String(offset));
      barFill.style.transform = `scaleX(${clamped})`;
      if (clamped < 0.3) {
        plate.classList.add('is-urgent');
      } else {
        plate.classList.remove('is-urgent');
      }
    };

    const updateHoldVisual = (fraction) => {
      const clamped = Math.max(0, Math.min(1, fraction));
      if (holdRing) {
        const offset = HOLD_RING_CIRCUMFERENCE * (1 - clamped);
        holdRing.setAttribute('stroke-dashoffset', String(offset));
      }
      if (holdBarFill) {
        holdBarFill.style.width = `${clamped * 100}%`;
      }
      if (countReadout) {
        const currentSec = ((holdRequiredMs * clamped) / 1000).toFixed(1);
        const totalSec = (holdRequiredMs / 1000).toFixed(1);
        countReadout.textContent = `${currentSec} / ${totalSec}S`;
      }
    };

    const pulsePlate = () => {
      plate.classList.add('is-pressed');
      window.setTimeout(() => plate.classList.remove('is-pressed'), 90);
      if (window.gsap) {
        window.gsap.fromTo(
          keyBtn,
          { scale: 0.9 },
          { scale: 1, duration: 0.14, ease: 'power2.out', clearProps: 'transform' }
        );
      }
    };

    const detachListeners = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      if (finishTimer) {
        window.clearTimeout(finishTimer);
        finishTimer = 0;
      }
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('keyup', onKeyUp, true);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      keyBtn.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      keyBtn.removeEventListener('click', onClick);
      if (activeCancelFn === cancel) {
        activeCancelFn = null;
      }
    };

    const finalize = (result, instant = false) => {
      if (settled) return;
      settled = true;
      detachListeners();

      if (instant) {
        anchor.remove();
        resolve(result);
        return;
      }

      plate.classList.remove('is-holding', 'is-urgent');
      plate.classList.add(result ? 'is-success' : 'is-fail');

      if (window.gsap) {
        if (result) {
          window.gsap.to(plate, {
            scale: 1.04,
            opacity: 0,
            duration: 0.22,
            ease: 'power2.out',
            onComplete: () => {
              anchor.remove();
              resolve(true);
            },
          });
        } else {
          window.gsap.timeline({
            onComplete: () => {
              anchor.remove();
              resolve(false);
            },
          })
            .to(plate, { x: -8, duration: 0.05 })
            .to(plate, { x: 8, duration: 0.06 })
            .to(plate, { x: -5, duration: 0.05 })
            .to(plate, { x: 0, opacity: 0, duration: 0.18 });
        }
      } else {
        finishTimer = window.setTimeout(() => {
          anchor.remove();
          resolve(result);
        }, 200);
      }
    };

    const cancel = () => {
      if (window.gsap) {
        window.gsap.killTweensOf(plate);
        window.gsap.killTweensOf(keyBtn);
      }
      finalize(false, true);
    };

    const registerPress = () => {
      if (settled) return;
      pulsePlate();

      if (mode === 'tap') {
        if (typeof onProgress === 'function') {
          onProgress(1, 1);
        }
        finalize(true);
        return;
      }

      if (mode === 'mash') {
        doneCount += 1;
        if (pips[doneCount - 1]) {
          pips[doneCount - 1].classList.add('is-done');
        }
        if (countReadout) {
          countReadout.textContent = `${doneCount} / ${targetCount}`;
        }
        if (typeof onProgress === 'function') {
          onProgress(doneCount, targetCount);
        }
        if (doneCount >= targetCount) {
          finalize(true);
        }
      }
    };

    const onKeyDown = (event) => {
      // Prevent Space from scrolling the page at all times during an active prompt.
      if (event.code === 'Space' || event.key === ' ') {
        event.preventDefault();
      }
      if (!matchesKey(event, keySpec)) return;
      if (keySpec.preventScroll) {
        event.preventDefault();
      }

      // Ignore held-key auto-repeat on 'tap' and 'mash'.
      if (mode === 'tap' || mode === 'mash') {
        if (event.repeat) return;
        registerPress();
        return;
      }

      // 'hold' mode
      if (event.repeat) return;
      if (!keyHeld) {
        keyHeld = true;
        plate.classList.add('is-holding', 'is-pressed');
      }
    };

    const onKeyUp = (event) => {
      if (!matchesKey(event, keySpec)) return;
      if (mode === 'hold') {
        keyHeld = false;
        if (!isCurrentlyHolding()) {
          plate.classList.remove('is-holding', 'is-pressed');
        }
      }
    };

    const onPointerDown = (event) => {
      if (event.button !== undefined && event.button !== 0) return;
      event.preventDefault();
      if (mode === 'hold') {
        pointerHeld = true;
        plate.classList.add('is-holding', 'is-pressed');
      } else {
        registerPress();
      }
    };

    const onPointerUp = () => {
      if (mode === 'hold') {
        pointerHeld = false;
        if (!isCurrentlyHolding()) {
          plate.classList.remove('is-holding', 'is-pressed');
        }
      }
    };

    const onClick = (event) => {
      // Prevent double firing with pointerdown; click handles keyboard activation (Enter/Space on focused button).
      if (event.detail === 0 && mode !== 'hold') {
        registerPress();
      }
    };

    const onBlur = () => {
      keyHeld = false;
      pointerHeld = false;
      plate.classList.remove('is-holding', 'is-pressed');
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        onBlur();
      }
    };

    const tick = (now) => {
      if (settled) return;
      const dt = Math.max(0, Math.min(100, now - lastFrameTime));
      lastFrameTime = now;
      const elapsedTotal = now - startTime;

      if (mode === 'hold') {
        const holding = isCurrentlyHolding();
        if (holding) {
          holdElapsedMs = Math.min(holdRequiredMs, holdElapsedMs + dt);
        } else {
          // Smoothly drain hold progress if released early
          holdElapsedMs = Math.max(0, holdElapsedMs - dt * 1.4);
        }

        const holdRatio = holdRequiredMs > 0 ? holdElapsedMs / holdRequiredMs : 1;
        updateHoldVisual(holdRatio);

        if (typeof onProgress === 'function') {
          const bucket = Math.floor(holdRatio * 20);
          if (bucket !== lastProgressBucket && holding) {
            lastProgressBucket = bucket;
            onProgress(Number(holdRatio.toFixed(2)), 1);
          }
        }

        if (holdElapsedMs >= holdRequiredMs) {
          if (typeof onProgress === 'function') {
            onProgress(1, 1);
          }
          finalize(true);
          return;
        }

        if (hasTimeMs) {
          const remaining = 1 - elapsedTotal / timeMs;
          updateTimerVisual(remaining);
          // Allow finishing a hold that was already started before the window closed;
          // miss if the timer expired while not holding.
          if (elapsedTotal >= timeMs && !holding) {
            finalize(false);
            return;
          }
        }
      } else if (hasTimeMs) {
        const remaining = 1 - elapsedTotal / timeMs;
        updateTimerVisual(remaining);
        if (elapsedTotal >= timeMs) {
          finalize(false);
          return;
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    activeCancelFn = cancel;
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('keyup', onKeyUp, true);
    window.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onVisibilityChange);
    keyBtn.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    keyBtn.addEventListener('click', onClick);

    rafId = window.requestAnimationFrame(tick);
  });
}
