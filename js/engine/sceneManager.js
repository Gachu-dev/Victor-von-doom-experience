// Person B — Scene Manager
// Runs the exact 14 scene IDs from RULES.md in order, handles cracks, retries,
// forwards ui.say(lines, options) cleanly to Person C's UI, and falls back to
// testScene.js when a real scene file isn't connected yet.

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

class SceneAbortError extends Error {
  constructor() {
    super('Scene execution aborted');
    this.name = 'SceneAbortError';
  }
}

function updateCrackIndicator(cracks) {
  const overlay = document.getElementById('crack-overlay');
  const seal = document.getElementById('mask-seal');
  const sealLabel = document.getElementById('mask-seal-label');

  if (overlay) {
    overlay.classList.toggle('is-cracked', cracks >= 1);
    overlay.classList.toggle('is-shattered', cracks >= 2);
  }
  if (seal) {
    seal.classList.toggle('is-cracked', cracks >= 1);
  }
  if (sealLabel) {
    if (cracks <= 0) {
      sealLabel.textContent = 'MASK: INTACT';
    } else if (cracks === 1) {
      sealLabel.textContent = 'MASK: CRACKED';
    } else {
      sealLabel.textContent = `MASK: FRACTURED (${cracks})`;
    }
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
        ? 'MAIN FIGHT · FALLBACK BOSS-RHYTHM TEST (2 MISSES = RETRY)'
        : 'FALLBACK BOSS-RHYTHM TEST (MISSES REPEAT PROMPT)';
    } else {
      tag.textContent = isMain ? 'MAIN FIGHT' : '';
    }
  }
}

function clearExternalSceneDom() {
  // Person C's title.js and ui/say.js append .title and .say to document.body.
  // Also clean up any fallback placeholder elements when jumping or restarting scenes.
  document.querySelectorAll('.say, .title, .test-scene-surface, .placeholder-corner-tag').forEach((node) => {
    if (window.gsap) {
      window.gsap.killTweensOf(node);
    }
    node.remove();
  });
}

function fadeOutAndRemoveTitle(titleEl) {
  if (!titleEl || !titleEl.isConnected) return Promise.resolve();
  // Keep title above #layer-ui / #layer-qte / .say while fading out over blank #0A0907 #stage.
  titleEl.style.zIndex = '90';
  titleEl.style.pointerEvents = 'none';

  return new Promise((resolve) => {
    const finish = () => {
      titleEl.remove();
      resolve();
    };

    if (window.gsap) {
      window.gsap.to(titleEl, {
        opacity: 0,
        duration: 0.2,
        ease: 'power2.out',
        onComplete: finish,
      });
    } else {
      titleEl.style.transition = 'opacity 200ms ease-out';
      titleEl.style.opacity = '0';
      window.setTimeout(finish, 210);
    }
  });
}

async function resolveSceneFunction(sceneId) {
  try {
    const mod = await import(`../scenes/${sceneId}.js`);
    if (typeof mod.default === 'function') {
      return { fn: mod.default, isFallback: false };
    }
  } catch {
    // Expected for scenes Person C hasn't pushed yet.
  }
  return { fn: testScene, isFallback: true };
}

export function createSceneManager({ fx, ui, audio }) {
  let currentIndex = 0;
  let cracks = 0;
  let isFallback = true;
  let runToken = 0;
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

  const showOverlay = ({ title, subtitle, buttonLabel, isFailure = false }) => {
    clearOverlay();
    const root = document.getElementById('layer-overlay');
    if (!root) return Promise.resolve();

    return new Promise((resolve) => {
      const panel = document.createElement('div');
      panel.className = `stage-overlay${isFailure ? ' is-failure' : ''}`;
      panel.setAttribute('role', 'alertdialog');

      const heading = document.createElement('h2');
      heading.className = 'stage-overlay-title';
      heading.textContent = title;

      const sub = document.createElement('p');
      sub.className = 'stage-overlay-sub';
      sub.textContent = subtitle;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'iron-btn';
      btn.textContent = `[ ${buttonLabel} ]`;

      panel.appendChild(heading);
      panel.appendChild(sub);
      panel.appendChild(btn);
      root.appendChild(panel);

      if (window.gsap) {
        window.gsap.fromTo(
          panel,
          { opacity: 0 },
          { opacity: 1, duration: 0.24, ease: 'power2.out' }
        );
      }

      let done = false;
      let keyReady = false;
      const readyTimer = window.setTimeout(() => {
        keyReady = true;
      }, 350);

      const cleanup = () => {
        if (done) return;
        done = true;
        window.clearTimeout(readyTimer);
        btn.removeEventListener('click', onConfirm);
        window.removeEventListener('keydown', onKeyDown, true);
        if (overlayCleanup === cleanup) overlayCleanup = null;
        panel.remove();
      };

      const onConfirm = (event) => {
        if (event) {
          event.preventDefault();
          event.stopPropagation();
        }
        cleanup();
        resolve();
      };

      const onKeyDown = (event) => {
        if (event.repeat || !keyReady) return;
        if (event.key === 'Enter' || event.code === 'Space') {
          onConfirm(event);
        }
      };

      overlayCleanup = cleanup;
      btn.addEventListener('click', onConfirm);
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
    const qteRoot = document.getElementById('layer-qte');
    if (qteRoot) {
      qteRoot.innerHTML = '';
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

      // Intercept in capture phase so title.js's 1.6s remove timer never exposes #stage underneath.
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();

      if (btn.disabled || token !== runToken) return;
      btn.disabled = true;

      // Keep #stage completely blank (#0A0907) while title fades out and is removed FIRST.
      setSceneState('loading');
      detachTitleInterceptor();

      const titleBox = btn.closest('.title');
      const nextIndex = currentIndex + 1; // Follows RULES.md order: title -> prologue -> directive

      void fadeOutAndRemoveTitle(titleBox).then(() => {
        // Only start the next scene AFTER the fade completes and outside the click event turn.
        if (token !== runToken) return;
        void runTargetScene(nextIndex);
      });
    };

    window.addEventListener('click', onTitleEnter, true);
    titleClickCleanup = () => {
      window.removeEventListener('click', onTitleEnter, true);
    };
  };

  const runScene = async (index) => {
    const token = abortCurrentRun();
    currentIndex = ((index % SCENE_ORDER.length) + SCENE_ORDER.length) % SCENE_ORDER.length;
    const sceneId = SCENE_ORDER[currentIndex];
    const isMainFight = MAIN_FIGHTS.has(sceneId);

    // Keep #stage completely blank (#0A0907) and all non-UI layers hidden while loading.
    setSceneState('loading');

    // Cracks always reset between scenes.
    cracks = 0;
    updateCrackIndicator(cracks);

    const loaded = await resolveSceneFunction(sceneId);
    if (token !== runToken) return;

    isFallback = loaded.isFallback;
    document.body.dataset.sceneId = sceneId;

    // Only populate backdrop/debug chrome when not on the title screen.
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
      // Return the exact Promise from Person C's ui.say without wrapping/resolving early.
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
        const passed = await rawQte(options);
        ensureAlive();

        if (passed) {
          return true;
        }

        // Miss handling per RULES.md:
        // 1st miss cracks the iron mask (fx.play('crack')).
        // 2nd miss in a main fight shows "THE IRON BROKE." + [ RETRY ] to restart the scene.
        // Misses outside main fights crack the mask and repeat the prompt.
        cracks += 1;
        updateCrackIndicator(cracks);
        emitState();

        await guardedFx.play('crack', { sceneId, cracks });

        if (isMainFight && cracks >= 2) {
          await showOverlay({
            title: 'THE IRON BROKE.',
            subtitle: `${sceneId} · MASK SHATTERED`,
            buttonLabel: 'RETRY',
            isFailure: true,
          });
          ensureAlive();
          void runScene(currentIndex);
          throw new SceneAbortError();
        }
      }
    };

    if (sceneId === 'title') {
      setSceneState('title');
      attachTitleEnterInterceptor(token, runScene);
    } else if (isFallback) {
      // Reveal #stage chrome only for fallback test scenes (real scenes own their full viewport UI).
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
        })
      );
    } catch (syncError) {
      scenePromise = Promise.reject(syncError);
    }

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

    // Advance automatically to the next scene in order.
    if (currentIndex + 1 < SCENE_ORDER.length) {
      await runScene(currentIndex + 1);
    } else {
      cracks = 0;
      updateCrackIndicator(cracks);
      emitState();
      await showOverlay({
        title: 'CHRONICLE COMPLETE',
        subtitle: 'ALL 14 SCENES TRAVERSED',
        buttonLabel: 'RESTART',
        isFailure: false,
      });
      if (token === runToken) {
        await runScene(0);
      }
    }
  };

  return {
    SCENE_ORDER,
    MAIN_FIGHTS,

    start(startSceneId) {
      const idx = startSceneId ? SCENE_ORDER.indexOf(startSceneId) : 0;
      return runScene(idx >= 0 ? idx : 0);
    },

    jumpTo(sceneId) {
      const idx = SCENE_ORDER.indexOf(sceneId);
      if (idx === -1) {
        console.warn(`[ENGINE] Unknown scene ID: "${sceneId}"`);
        return Promise.resolve();
      }
      return runScene(idx);
    },

    restartCurrent() {
      return runScene(currentIndex);
    },

    nextScene() {
      return runScene(currentIndex + 1);
    },

    prevScene() {
      return runScene(currentIndex - 1);
    },

    getState() {
      return {
        sceneId: SCENE_ORDER[currentIndex],
        index: currentIndex,
        total: SCENE_ORDER.length,
        cracks,
        isMainFight: MAIN_FIGHTS.has(SCENE_ORDER[currentIndex]),
        isFallback,
      };
    },

    onStateChange(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
