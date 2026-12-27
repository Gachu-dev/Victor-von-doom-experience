// Person B — QTE Engine (Detroit: Become Human style prompt plate).
// Contract: qte({ key, type, count, timeMs, label, x, y, drift, onProgress }) -> Promise<boolean>
// Supports: 'tap', 'hold', 'mash', untimed mode (no timeMs), custom x/y (%), drift jitter,
// 180ms untimed press cooldown, auto-pause on tab switch, and Esc pause menu control.

const RING_RADIUS = 38;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;
const HOLD_RING_RADIUS = 32;
const HOLD_RING_CIRCUMFERENCE = 2 * Math.PI * HOLD_RING_RADIUS;
const UNTIMED_COOLDOWN_MS = 180;
const DEFAULT_X_PERCENT = 50;
const DEFAULT_Y_PERCENT = 74;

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

let activeController = null;
let manualPaused = false;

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
  if (activeController) {
    const ctrl = activeController;
    activeController = null;
    ctrl.cancel();
  }
}

export function setQtePaused(paused) {
  manualPaused = Boolean(paused);
  if (activeController) {
    activeController.syncPause();
  }
}

export function qte({
  key = 'Space',
  type = 'tap',
  count,
  timeMs,
  label = '',
  x,
  y,
  drift = false,
  scriptedFail = false,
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

  const posX = typeof x === 'number' && Number.isFinite(x) ? x : DEFAULT_X_PERCENT;
  const posY = typeof y === 'number' && Number.isFinite(y) ? y : DEFAULT_Y_PERCENT;

  // Build prompt plate DOM
  const anchor = document.createElement('div');
  anchor.className = 'qte-anchor';
  anchor.style.left = `${posX}%`;
  anchor.style.top = `${posY}%`;

  const plate = document.createElement('div');
  plate.className =
    `qte-plate is-mode-${mode}` +
    `${isUntimed ? ' is-untimed' : ''}` +
    `${drift ? ' is-drifting' : ''}`;
  plate.setAttribute('role', 'group');
  plate.setAttribute('aria-label', label || `${mode} ${keySpec.display}`);

  const flashOverlay = document.createElement('div');
  flashOverlay.className = 'qte-flash';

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

  // Right: metadata, label, progress notches/bar
  const info = document.createElement('div');
  info.className = 'qte-info';

  const typeRow = document.createElement('div');
  typeRow.className = 'qte-type-row';

  const verbEl = document.createElement('span');
  verbEl.textContent = mode === 'hold' ? 'HOLD' : (mode === 'mash' ? 'RAPID' : 'PRESS');

  const modeTag = document.createElement('span');
  modeTag.className = 'qte-mode-tag';
  const defaultModeLabel = isUntimed ? 'UNTIMED' : `${(timeMs / 1000).toFixed(1)}S`;
  modeTag.textContent = defaultModeLabel;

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
    countReadout.textContent = drift ? 'UNSTABLE · KEY/CLICK' : 'KEY OR CLICK';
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

  plate.appendChild(flashOverlay);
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
    let lastAcceptedPressAt = 0;

    // Timer & pause state (tracks active elapsed ms so pauses freeze cleanly)
    let activeElapsedMs = 0;
    let lastFrameTime = performance.now();
    let tabHiddenPaused = Boolean(document.hidden);

    // Drift jitter state (for Wanda)
    let nextDriftAt = 0;
    let driftX = 0;
    let driftY = 0;
    let driftSkew = 0;

    // Hold state
    let keyHeld = false;
    let pointerHeld = false;
    let activePointerId = null;
    let holdElapsedMs = 0;
    let lastProgressBucket = -1;

    const isPaused = () => manualPaused || tabHiddenPaused;
    const isCurrentlyHolding = () => keyHeld || pointerHeld;

    const clearHeldState = () => {
      keyHeld = false;
      pointerHeld = false;
      activePointerId = null;
      plate.classList.remove('is-holding', 'is-pressed');
    };

    const syncPause = () => {
      const paused = isPaused();
      plate.classList.toggle('is-paused', paused);
      modeTag.textContent = paused ? 'PAUSED' : defaultModeLabel;
      if (paused) {
        clearHeldState();
        if (drift && window.gsap) {
          window.gsap.set(plate, { x: 0, y: 0, skewX: 0 });
        }
      } else {
        lastFrameTime = performance.now();
      }
    };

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

    const pulsePlate = (heavy = false) => {
      plate.classList.add('is-pressed');
      window.setTimeout(() => plate.classList.remove('is-pressed'), heavy ? 140 : 90);
      if (window.gsap) {
        window.gsap.fromTo(
          keyBtn,
          { scale: heavy ? 0.84 : 0.9 },
          { scale: 1, duration: heavy ? 0.2 : 0.14, ease: 'power2.out', clearProps: 'transform' }
        );
        if (heavy) {
          window.gsap.fromTo(
            plate,
            { y: 3 },
            { y: 0, duration: 0.18, ease: 'power2.out' }
          );
        }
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
      plate.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      keyBtn.removeEventListener('click', onClick);
      if (activeController === controller) {
        activeController = null;
      }
    };

    const finalize = (result, instant = false) => {
      if (settled) return;
      settled = true;
      detachListeners();

      if (window.gsap) {
        window.gsap.killTweensOf(plate);
        window.gsap.killTweensOf(keyBtn);
        window.gsap.killTweensOf(flashOverlay);
      }

      if (instant) {
        anchor.remove();
        resolve(result);
        return;
      }

      plate.classList.remove('is-holding', 'is-urgent', 'is-paused');

      // Scripted overwhelm: even on perfect timing, shatter the plate in gold/crimson
      // and display OVERRIDDEN / SHATTERED without counting as a lethal miss.
      if (scriptedFail) {
        plate.classList.add('is-fail', 'is-scripted-fail');
        const failText = /MASK/i.test(label) ? 'SHATTERED' : 'OVERRIDDEN';
        labelEl.textContent = failText;
        labelEl.style.color = '#E8C478';
        modeTag.textContent = 'OVERWHELMED';
        modeTag.style.color = '#E8C478';
        plate.style.borderColor = '#C9A65C';
        plate.style.background = 'rgba(52, 22, 14, 0.96)';
        plate.style.boxShadow =
          '0 0 36px rgba(201, 166, 92, 0.52), 0 0 22px rgba(186, 74, 58, 0.48), 0 20px 52px rgba(0, 0, 0, 0.85)';
        flashOverlay.style.background =
          'linear-gradient(135deg, rgba(201, 166, 92, 0.78) 0%, rgba(186, 74, 58, 0.78) 100%)';

        if (window.gsap) {
          window.gsap.set(plate, { x: 0, y: 0, skewX: 0 });
          window.gsap.timeline({
            onComplete: () => {
              anchor.remove();
              resolve(false);
            },
          })
            .fromTo(flashOverlay, { opacity: 1 }, { opacity: 0.28, duration: 0.34, ease: 'power2.out' }, 0)
            .to(plate, { x: -10, duration: 0.035 }, 0)
            .to(plate, { x: 10, duration: 0.04 }, 0.035)
            .to(plate, { x: -8, duration: 0.035 }, 0.075)
            .to(plate, { x: 7, duration: 0.035 }, 0.11)
            .to(plate, { x: -5, duration: 0.035 }, 0.145)
            .to(plate, { x: 3, duration: 0.035 }, 0.18)
            .to(plate, { x: 0, duration: 0.05 }, 0.215)
            .to(plate, { opacity: 0, scale: 0.97, duration: 0.22, ease: 'power2.in' }, 0.34);
        } else {
          flashOverlay.style.opacity = '0.85';
          finishTimer = window.setTimeout(() => {
            anchor.remove();
            resolve(false);
          }, 480);
        }
        return;
      }

      plate.classList.add(result ? 'is-success' : 'is-fail');

      if (window.gsap) {
        if (result) {
          // Crisp muted-emerald lock-in flash
          window.gsap.set(plate, { x: 0, y: 0, skewX: 0 });
          window.gsap.timeline({
            onComplete: () => {
              anchor.remove();
              resolve(true);
            },
          })
            .fromTo(flashOverlay, { opacity: 0.9 }, { opacity: 0, duration: 0.24, ease: 'power2.out' }, 0)
            .to(plate, { scale: 1.04, duration: 0.08, ease: 'power2.out' }, 0)
            .to(plate, { scale: 1.0, opacity: 0, duration: 0.18, ease: 'power2.in' }, 0.09);
        } else {
          // Tight crimson horizontal shudder
          window.gsap.set(plate, { x: 0, y: 0, skewX: 0 });
          window.gsap.timeline({
            onComplete: () => {
              anchor.remove();
              resolve(false);
            },
          })
            .fromTo(flashOverlay, { opacity: 0.95 }, { opacity: 0.25, duration: 0.22, ease: 'power2.out' }, 0)
            .to(plate, { x: -7, duration: 0.035 }, 0)
            .to(plate, { x: 7, duration: 0.04 }, 0.035)
            .to(plate, { x: -5, duration: 0.035 }, 0.075)
            .to(plate, { x: 4, duration: 0.035 }, 0.11)
            .to(plate, { x: -2, duration: 0.03 }, 0.145)
            .to(plate, { x: 0, opacity: 0, duration: 0.14, ease: 'power2.in' }, 0.18);
        }
      } else {
        flashOverlay.style.opacity = '0.8';
        finishTimer = window.setTimeout(() => {
          anchor.remove();
          resolve(result);
        }, 220);
      }
    };

    const cancel = () => {
      finalize(false, true);
    };

    const controller = { cancel, syncPause };

    const registerPress = () => {
      if (settled || isPaused()) return;

      // Untimed prompts use a 180ms cooldown so presses feel heavy (e.g. Loki's 6 SPACE presses).
      if (isUntimed) {
        const now = performance.now();
        if (lastAcceptedPressAt > 0 && now - lastAcceptedPressAt < UNTIMED_COOLDOWN_MS) {
          return;
        }
        lastAcceptedPressAt = now;
      }

      pulsePlate(isUntimed);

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
      if (isPaused()) return;

      // Prevent Space from scrolling the page during an active prompt.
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
      if (isPaused()) return;
      if (event.button !== undefined && event.button !== 0) return;
      event.preventDefault();
      event.stopPropagation();

      if (mode === 'hold') {
        pointerHeld = true;
        activePointerId = event.pointerId ?? null;
        if (typeof plate.setPointerCapture === 'function' && activePointerId !== null) {
          try {
            plate.setPointerCapture(activePointerId);
          } catch {
            // Safe ignore if browser rejects capture
          }
        }
        plate.classList.add('is-holding', 'is-pressed');
      } else {
        registerPress();
      }
    };

    const onPointerUp = (event) => {
      if (mode !== 'hold') return;
      if (activePointerId !== null && event.pointerId !== undefined && event.pointerId !== activePointerId) {
        return;
      }
      if (typeof plate.releasePointerCapture === 'function' && activePointerId !== null) {
        try {
          if (plate.hasPointerCapture?.(activePointerId)) {
            plate.releasePointerCapture(activePointerId);
          }
        } catch {
          // Ignore
        }
      }
      pointerHeld = false;
      activePointerId = null;
      if (!isCurrentlyHolding()) {
        plate.classList.remove('is-holding', 'is-pressed');
      }
    };

    const onClick = (event) => {
      // Prevent double firing with pointerdown; click handles synthetic keyboard activation.
      if (event.detail === 0 && mode !== 'hold') {
        registerPress();
      }
    };

    const onBlur = () => {
      clearHeldState();
    };

    const onVisibilityChange = () => {
      tabHiddenPaused = Boolean(document.hidden);
      syncPause();
    };

    const applyDrift = (now) => {
      if (!drift) return;
      if (now >= nextDriftAt) {
        // Brief chaotic glitch jitter for Wanda
        const spike = Math.random() < 0.25;
        driftX = (Math.random() - 0.5) * (spike ? 26 : 10);
        driftY = (Math.random() - 0.5) * (spike ? 14 : 6);
        driftSkew = spike ? (Math.random() - 0.5) * 9 : 0;
        nextDriftAt = now + (spike ? 55 : 95 + Math.random() * 80);

        if (window.gsap) {
          window.gsap.to(plate, {
            x: driftX,
            y: driftY,
            skewX: driftSkew,
            duration: 0.06,
            ease: 'power1.out',
          });
        } else {
          plate.style.transform = `translate(${driftX}px, ${driftY}px) skewX(${driftSkew}deg)`;
        }
      }
    };

    const tick = (now) => {
      if (settled) return;

      if (isPaused()) {
        lastFrameTime = now;
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      const dt = Math.max(0, Math.min(100, now - lastFrameTime));
      lastFrameTime = now;
      activeElapsedMs += dt;

      applyDrift(now);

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
          const remaining = 1 - activeElapsedMs / timeMs;
          updateTimerVisual(remaining);
          if (activeElapsedMs >= timeMs && !holding) {
            finalize(false);
            return;
          }
        }
      } else if (hasTimeMs) {
        const remaining = 1 - activeElapsedMs / timeMs;
        updateTimerVisual(remaining);
        if (activeElapsedMs >= timeMs) {
          finalize(false);
          return;
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    activeController = controller;
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('keyup', onKeyUp, true);
    window.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onVisibilityChange);
    plate.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    keyBtn.addEventListener('click', onClick);

    syncPause();
    rafId = window.requestAnimationFrame(tick);
  });
}
