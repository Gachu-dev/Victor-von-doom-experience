// Person B — Scene Manager (Stage 3)
// - Runs the exact 14 scene IDs from RULES.md in order
// - Smooth #0A0907 chapter crossfades (~300ms out, clean swap, ~350ms in)
// - Persistent mask crack state (default MAX_CRACKS = 3) + engine-level QTE impact feel
// - Atmospheric Defeat overlay ("THE MASK SHATTERS") with [ RETRY CHAPTER ] & [ RETURN TO TITLE ]
// - Clean GSAP timeline, timer, and listener teardown on restart/jump/defeat

import { qte as rawQte, cancelActiveQte, setQtePaused } from './qte.js';
import testScene from './testScene.js';

export const SCENE_ORDER = [
  'title',
  'prologue',
  'directive',
  'fightWanda',
  'conquest',
  'worldHeart',
  'alliance',
  'clashThor',
  'cannons',
  'fightSue',
  'vault',
  'finalThor',
  'incursion',
  'epilogue',
];

export const MAIN_FIGHTS = new Set(['fightWanda', 'fightSue', 'finalThor']);
export const MAX_CRACKS = 3;

const FADE_OUT_SEC = 0.3;
const FADE_IN_SEC = 0.35;

class SceneAbortError extends Error {
  constructor() {
    super('Scene execution aborted');
    this.name = 'SceneAbortError';
  }
}

function getCurtainElements() {
  return [
    document.getElementById('layer-fade'),
    document.getElementById('scene-curtain'),
  ].filter(Boolean);
}

function fadeCurtains(targetOpacity, durationSec) {
  const els = getCurtainElements();
  if (els.length === 0) return Promise.resolve();

  if (window.gsap) {
    window.gsap.killTweensOf(els);
    if (durationSec <= 0) {
      window.gsap.set(els, { opacity: targetOpacity });
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      window.gsap.to(els, {
        opacity: targetOpacity,
        duration: durationSec,
        ease: targetOpacity >= 1 ? 'power2.inOut' : 'power2.out',
        onComplete: resolve,
      });
    });
  }

  for (const el of els) {
    el.style.transition = durationSec > 0 ? `opacity ${Math.round(durationSec * 1000)}ms ease` : 'none';
    el.style.opacity = String(targetOpacity);
  }
  if (durationSec <= 0) return Promise.resolve();
  return new Promise((resolve) => window.setTimeout(resolve, Math.round(durationSec * 1000) + 16));
}

function killSceneTweens() {
  if (!window.gsap) return;
  const targets = [
    '#stage',
    '#layer-fx',
    '#layer-fx *',
    '#layer-qte',
    '#layer-qte *',
    '#layer-mask *',
    '#hit-vignette',
    '#damage-vignette',
    '#crack-flash',
    '.say',
    '.title',
    '.epilogue-transition-layer',
    '.epilogue-orb',
    '.epilogue-orb-emerald',
  ];
  for (const selector of targets) {
    const nodes = document.querySelectorAll(selector);
    if (nodes.length > 0) {
      window.gsap.killTweensOf(nodes);
    }
  }
  const stage = document.getElementById('stage');
  if (stage) {
    window.gsap.set(stage, { x: 0, y: 0, scale: 1 });
  }
}

function updateCrackIndicator(cracks) {
  const overlay = document.getElementById('crack-overlay');
  const seal = document.getElementById('mask-seal');
  const sealLabel = document.getElementById('mask-seal-label');
  const damageVignette = document.getElementById('damage-vignette');

  if (overlay) {
    overlay.classList.toggle('is-cracked', cracks >= 1);
    overlay.classList.toggle('is-crack-2', cracks >= 2);
    overlay.classList.toggle('is-shattered', cracks >= MAX_CRACKS);
  }
  if (seal) {
    seal.classList.toggle('is-cracked', cracks >= 1);
  }
  if (sealLabel) {
    if (cracks <= 0) {
      sealLabel.textContent = `MASK: INTACT (0 / ${MAX_CRACKS})`;
    } else if (cracks >= MAX_CRACKS) {
      sealLabel.textContent = `MASK: SHATTERED (${cracks} / ${MAX_CRACKS})`;
    } else {
      sealLabel.textContent = `MASK: CRACKED (${cracks} / ${MAX_CRACKS})`;
    }
  }
  if (damageVignette && cracks === 0) {
    if (window.gsap) {
      window.gsap.killTweensOf(damageVignette);
      window.gsap.set(damageVignette, { opacity: 0 });
    } else {
      damageVignette.style.opacity = '0';
    }
  }
}

function playHitImpact() {
  const stage = document.getElementById('stage');
  const hitVignette = document.getElementById('hit-vignette');

  if (window.gsap) {
    if (stage) {
      window.gsap.fromTo(
        stage,
        { scale: 1.012 },
        { scale: 1, duration: 0.18, ease: 'power2.out', clearProps: 'scale' }
      );
    }
    if (hitVignette) {
      window.gsap.killTweensOf(hitVignette);
      window.gsap.fromTo(
        hitVignette,
        { opacity: 0.58 },
        { opacity: 0, duration: 0.28, ease: 'power2.out' }
      );
    }
  }
}

function playMissImpact(cracks, { heavy = false } = {}) {
  const stage = document.getElementById('stage');
  const damageVignette = document.getElementById('damage-vignette');
  const residual = Math.min(0.42, cracks * 0.12);
  const amp = heavy ? 1.55 : 1;

  if (window.gsap) {
    if (stage) {
      window.gsap.killTweensOf(stage);
      window.gsap.timeline({
        onComplete: () => {
          window.gsap.set(stage, { x: 0, y: 0, clearProps: 'x,y' });
        },
      })
        .to(stage, { x: -10 * amp, y: heavy ? 3 : 0, duration: 0.038 })
        .to(stage, { x: 9 * amp, y: heavy ? -3 : 0, duration: 0.042 })
        .to(stage, { x: -7 * amp, y: heavy ? 2 : 0, duration: 0.04 })
        .to(stage, { x: 5 * amp, y: heavy ? -2 : 0, duration: 0.038 })
        .to(stage, { x: -3 * amp, y: 0, duration: 0.035 })
        .to(stage, { x: 0, y: 0, duration: heavy ? 0.07 : 0.045, ease: 'power2.out' });
    }
    if (damageVignette) {
      window.gsap.killTweensOf(damageVignette);
      window.gsap.fromTo(
        damageVignette,
        { opacity: heavy ? 1 : 0.92 },
        { opacity: residual, duration: heavy ? 0.58 : 0.45, ease: 'power2.out' }
      );
    }
  } else if (damageVignette) {
    damageVignette.style.opacity = String(residual);
  }
}

function updateBackdropHeader(sceneId, index, isFallback) {
  const eyebrow = document.getElementById('scene-eyebrow');
  const title = document.getElementById('scene-title');
  const tag = document.getElementById('scene-tag');

  const num = String(index + 1).padStart(2, '0');
  const total = String(SCENE_ORDER.length).padStart(2, '0');
  const isMain = MAIN_FIGHTS.has(sceneId);

  if (eyebrow) {
    eyebrow.textContent = `${isMain ? 'MAIN FIGHT' : 'CHRONICLE'} · ${num} / ${total}`;
  }
  if (title) {
    title.textContent = sceneId;
  }
  if (tag) {
    tag.classList.toggle('is-main-fight', isMain);
    if (isFallback) {
      tag.textContent = isMain
        ? `MAIN FIGHT · FALLBACK TEST (${MAX_CRACKS} MISSES = DEFEAT)`
        : 'FALLBACK TEST SCENE (MISSES REPEAT PROMPT)';
    } else {
      tag.textContent = '';
    }
  }
}

function clearExternalSceneDom() {
  // Always clear epilogue theme classes & temporary transition veils so light mode never sticks.
  document.body.classList.remove('theme-battleworld');
  // Person C's title.js and ui/say.js append .title and .say; clean up fallback & epilogue nodes too.
  document.querySelectorAll(
    '.say, .title, .test-scene-surface, .placeholder-corner-tag, .epilogue-transition-layer'
  ).forEach((node) => {
    if (window.gsap) {
      window.gsap.killTweensOf(node);
    }
    node.remove();
  });
}

async function resolveSceneFunction(sceneId) {
  try {
    const mod = await import(`../scenes/${sceneId}.js`);
    if (typeof mod.default === 'function') {
      return { fn: mod.default, isFallback: false };
    }
  } catch {
    // Expected for scenes not yet pushed.
  }
  return { fn: testScene, isFallback: true };
}

export function createSceneManager({ fx, ui, audio }) {
  let currentIndex = 0;
  let cracks = 0;
  let isFallback = false;
  let runToken = 0;
  let isTransitioning = false;
  let overlayCleanup = null;
  let titleClickCleanup = null;
  const listeners = new Set();

  const setSceneState = (state) => {
    document.body.dataset.sceneState = state;
  };

  const emitState = () => {
    const state = {
      sceneId: SCENE_ORDER[currentIndex],
      index: currentIndex,
      total: SCENE_ORDER.length,
      cracks,
      maxCracks: MAX_CRACKS,
      isMainFight: MAIN_FIGHTS.has(SCENE_ORDER[currentIndex]),
      isFallback,
    };
    for (const listener of listeners) {
      listener(state);
    }
  };

  const clearOverlay = () => {
    if (typeof overlayCleanup === 'function') {
      overlayCleanup();
      overlayCleanup = null;
    }
    const root = document.getElementById('layer-overlay');
    if (root) {
      root.innerHTML = '';
    }
  };

  const showChoiceOverlay = ({ eyebrow, title, subtitle, buttons, isFailure = false }) => {
    clearOverlay();
    const root = document.getElementById('layer-overlay');
    if (!root) return Promise.resolve(buttons[0]?.value);

    return new Promise((resolve) => {
      const backdrop = document.createElement('div');
      backdrop.className = `stage-overlay${isFailure ? ' is-failure' : ''}`;
      backdrop.setAttribute('role', 'alertdialog');
      backdrop.setAttribute('aria-modal', 'true');

      const panel = document.createElement('div');
      panel.className = 'stage-overlay-panel';

      if (eyebrow) {
        const eyebrowEl = document.createElement('div');
        eyebrowEl.className = 'stage-overlay-eyebrow';
        eyebrowEl.textContent = eyebrow;
        panel.appendChild(eyebrowEl);
      }

      const heading = document.createElement('h2');
      heading.className = 'stage-overlay-title';
      heading.textContent = title;
      panel.appendChild(heading);

      if (subtitle) {
        const sub = document.createElement('p');
        sub.className = 'stage-overlay-sub';
        sub.textContent = subtitle;
        panel.appendChild(sub);
      }

      const actionWrap = document.createElement('div');
      actionWrap.className = 'stage-overlay-actions';

      const btnEls = buttons.map((cfg) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'iron-btn';
        btn.textContent = `[ ${cfg.label} ]`;
        btn.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          choose(cfg.value);
        });
        actionWrap.appendChild(btn);
        return btn;
      });

      panel.appendChild(actionWrap);
      backdrop.appendChild(panel);
      root.appendChild(backdrop);

      if (window.gsap) {
        window.gsap.fromTo(
          backdrop,
          { opacity: 0 },
          { opacity: 1, duration: 0.28, ease: 'power2.out' }
        );
      }

      let done = false;
      let keyReady = false;
      const readyTimer = window.setTimeout(() => {
        keyReady = true;
        btnEls[0]?.focus();
      }, 320);

      const cleanup = () => {
        if (done) return;
        done = true;
        window.clearTimeout(readyTimer);
        window.removeEventListener('keydown', onKeyDown, true);
        if (overlayCleanup === cleanup) overlayCleanup = null;
        if (window.gsap) window.gsap.killTweensOf(backdrop);
        backdrop.remove();
      };

      const choose = (value) => {
        if (done) return;
        cleanup();
        resolve(value);
      };

      const onKeyDown = (event) => {
        if (event.repeat || !keyReady) return;
        if (event.key === 'Enter' || event.code === 'Space') {
          event.preventDefault();
          event.stopPropagation();
          const focusedIdx = btnEls.indexOf(document.activeElement);
          const idx = focusedIdx >= 0 ? focusedIdx : 0;
          choose(buttons[idx]?.value);
        }
      };

      overlayCleanup = cleanup;
      window.addEventListener('keydown', onKeyDown, true);
    });
  };

  const detachTitleInterceptor = () => {
    if (typeof titleClickCleanup === 'function') {
      titleClickCleanup();
      titleClickCleanup = null;
    }
  };

  const abortCurrentRun = () => {
    runToken += 1;
    detachTitleInterceptor();
    setQtePaused(false);
    cancelActiveQte();
    killSceneTweens();
    const qteRoot = document.getElementById('layer-qte');
    if (qteRoot) {
      qteRoot.innerHTML = '';
    }
    const debugBanners = document.getElementById('debug-banners');
    if (debugBanners) {
      debugBanners.innerHTML = '';
    }
    if (typeof ui?.clear === 'function') {
      ui.clear();
    }
    clearExternalSceneDom();
    clearOverlay();
    return runToken;
  };

  const attachTitleEnterInterceptor = (token, runTargetScene) => {
    detachTitleInterceptor();

    const onTitleEnter = (event) => {
      const btn = event.target?.closest?.('body > .title button');
      if (!btn) return;

      // Intercept in capture phase so title.js's 1.6s timer never exposes #stage underneath.
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();

      if (btn.disabled || token !== runToken || isTransitioning) return;
      btn.disabled = true;

      detachTitleInterceptor();
      void runTargetScene(currentIndex + 1, { withFadeOut: true });
    };

    window.addEventListener('click', onTitleEnter, true);
    titleClickCleanup = () => {
      window.removeEventListener('click', onTitleEnter, true);
    };
  };

  const runScene = async (index, { withFadeOut = true } = {}) => {
    const targetIndex = ((index % SCENE_ORDER.length) + SCENE_ORDER.length) % SCENE_ORDER.length;
    const token = runToken + 1;
    runToken = token;
    isTransitioning = true;

    detachTitleInterceptor();
    setQtePaused(false);
    cancelActiveQte();

    // Smooth crossfade to #0A0907 (~300ms) before tearing down the previous scene DOM.
    if (withFadeOut) {
      await fadeCurtains(1, FADE_OUT_SEC);
      if (token !== runToken) return;
    } else {
      await fadeCurtains(1, 0);
    }

    // Complete teardown behind the solid #0A0907 curtain so nothing flashes or double-fires.
    killSceneTweens();
    const qteRoot = document.getElementById('layer-qte');
    if (qteRoot) qteRoot.innerHTML = '';
    const debugBanners = document.getElementById('debug-banners');
    if (debugBanners) debugBanners.innerHTML = '';
    if (typeof ui?.clear === 'function') ui.clear();
    clearExternalSceneDom();
    clearOverlay();

    currentIndex = targetIndex;
    const sceneId = SCENE_ORDER[currentIndex];
    const isMainFight = MAIN_FIGHTS.has(sceneId);

    setSceneState('loading');
    cracks = 0;
    updateCrackIndicator(cracks);

    const loaded = await resolveSceneFunction(sceneId);
    if (token !== runToken) return;

    isFallback = loaded.isFallback;
    document.body.dataset.sceneId = sceneId;

    if (sceneId !== 'title') {
      updateBackdropHeader(sceneId, currentIndex, isFallback);
    }
    emitState();

    console.log(
      `[ENGINE] Scene ${currentIndex + 1}/${SCENE_ORDER.length}: "${sceneId}"` +
      `${isMainFight ? ' [MAIN FIGHT]' : ''}` +
      `${isFallback ? ' (fallback: testScene.js)' : ''}`
    );

    const ensureAlive = () => {
      if (token !== runToken) {
        throw new SceneAbortError();
      }
    };

    const sceneStateApi = {
      get sceneId() { return sceneId; },
      get isMainFight() { return isMainFight; },
      get cracks() { return cracks; },
      get maxCracks() { return MAX_CRACKS; },
      addCrack(amount = 1) {
        ensureAlive();
        cracks = Math.max(0, cracks + amount);
        updateCrackIndicator(cracks);
        emitState();
        playMissImpact(cracks);
        return cracks;
      },
      resetCracks() {
        ensureAlive();
        cracks = 0;
        updateCrackIndicator(cracks);
        emitState();
      },
      shake({ heavy = true } = {}) {
        ensureAlive();
        playMissImpact(cracks, { heavy });
      },
    };

    const guardedFx = {
      async play(name, options) {
        ensureAlive();
        if (sceneId !== 'title') {
          setSceneState('active');
        }
        const res = await fx.play(name, options);
        ensureAlive();
        return res;
      },
    };

    const guardedUi = {
      // Return the exact Promise from Person C's ui.say without wrapping or resolving early.
      say(lines, options) {
        ensureAlive();
        return ui.say(lines, options);
      },
    };

    const guardedAudio = {
      async play(name) {
        ensureAlive();
        const res = await audio.play(name);
        ensureAlive();
        return res;
      },
    };

    const managedQte = async (options) => {
      while (true) {
        ensureAlive();
        if (sceneId !== 'title') {
          setSceneState('active');
        }
        const isScriptedFail = Boolean(options?.scriptedFail);
        options.onStart?.();
        const passed = await rawQte(options);
        if (!passed) void fx.play('stop');
        ensureAlive();

        if (isScriptedFail) {
          // Scripted overwhelm: heavy shake + crimson vignette + mask_crack visual ONLY.
          // Never increment lethal Defeat cracks and never trigger THE MASK SHATTERS.
          playMissImpact(Math.max(2, cracks), { heavy: true });
          await guardedFx.play('mask_crack', { sceneId, cracks, maxCracks: MAX_CRACKS, scripted: true });
          return false;
        }

        if (passed) {
          playHitImpact();
          return true;
        }

        // Miss: increment cracks, trigger screen shake + crimson vignette + fx.play('crack').
        cracks += 1;
        updateCrackIndicator(cracks);
        emitState();
        playMissImpact(cracks);

        await guardedFx.play('crack', { sceneId, cracks, maxCracks: MAX_CRACKS });

        if (isMainFight && cracks >= MAX_CRACKS) {
          const action = await showChoiceOverlay({
            eyebrow: `${sceneId} · ${cracks} / ${MAX_CRACKS} CRACKS`,
            title: 'THE MASK SHATTERS',
            subtitle: 'THE IRON COULD NOT HOLD',
            isFailure: true,
            buttons: [
              { label: 'RETRY CHAPTER', value: 'retry' },
              { label: 'RETURN TO TITLE', value: 'title' },
            ],
          });
          ensureAlive();
          if (action === 'title') {
            void runScene(0, { withFadeOut: true });
          } else {
            void runScene(currentIndex, { withFadeOut: true });
          }
          throw new SceneAbortError();
        }
      }
    };

    if (sceneId === 'title') {
      setSceneState('title');
      attachTitleEnterInterceptor(token, runScene);
    } else if (isFallback) {
      setSceneState('active');
    }

    let scenePromise;
    try {
      scenePromise = Promise.resolve(
        loaded.fn({
          fx: guardedFx,
          qte: managedQte,
          ui: guardedUi,
          audio: guardedAudio,
          state: sceneStateApi,
        })
      );
    } catch (syncError) {
      scenePromise = Promise.reject(syncError);
    }

    // Fade curtain back in (~350ms) once the new scene has mounted underneath.
    isTransitioning = false;
    void fadeCurtains(0, FADE_IN_SEC);

    try {
      await scenePromise;
      ensureAlive();
    } catch (error) {
      if (error instanceof SceneAbortError) {
        return;
      }
      console.error(`[ENGINE] Error in scene "${sceneId}":`, error);
      return;
    }

    // Advance smoothly to the next scene in order.
    if (currentIndex + 1 < SCENE_ORDER.length) {
      await runScene(currentIndex + 1, { withFadeOut: true });
    } else {
      cracks = 0;
      updateCrackIndicator(cracks);
      emitState();
      await fadeCurtains(1, FADE_OUT_SEC);
      if (token !== runToken) return;
      clearExternalSceneDom();
      await showChoiceOverlay({
        eyebrow: 'DOOMSDAY',
        title: 'CHRONICLE COMPLETE',
        subtitle: 'ALL 14 CHAPTERS TRAVERSED',
        buttons: [{ label: 'RETURN TO TITLE', value: 'title' }],
      });
      if (token === runToken) {
        await runScene(0, { withFadeOut: false });
      }
    }
  };

  return {
    SCENE_ORDER,
    MAIN_FIGHTS,
    MAX_CRACKS,

    start(startSceneId) {
      const idx = startSceneId ? SCENE_ORDER.indexOf(startSceneId) : 0;
      return runScene(idx >= 0 ? idx : 0, { withFadeOut: false });
    },

    jumpTo(sceneId) {
      const idx = SCENE_ORDER.indexOf(sceneId);
      if (idx === -1) {
        console.warn(`[ENGINE] Unknown scene ID: "${sceneId}"`);
        return Promise.resolve();
      }
      return runScene(idx, { withFadeOut: true });
    },

    restartCurrent() {
      return runScene(currentIndex, { withFadeOut: true });
    },

    returnToTitle() {
      return runScene(0, { withFadeOut: true });
    },

    nextScene() {
      return runScene(currentIndex + 1, { withFadeOut: true });
    },

    prevScene() {
      return runScene(currentIndex - 1, { withFadeOut: true });
    },

    getState() {
      return {
        sceneId: SCENE_ORDER[currentIndex],
        index: currentIndex,
        total: SCENE_ORDER.length,
        cracks,
        maxCracks: MAX_CRACKS,
        isMainFight: MAIN_FIGHTS.has(SCENE_ORDER[currentIndex]),
        isFallback,
      };
    },

    onStateChange(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },

    abort: abortCurrentRun,
  };
}
