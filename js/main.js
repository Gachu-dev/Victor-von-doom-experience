// Person B — Main entry point
// Wires Person C's real ui.say, keeps fx/audio stubs,
// handles the Esc Pause Menu and backtick (`) scene-select shortcut bar.
// (16:9 #stage sizing is handled directly in CSS via min(100vw, 100vh*16/9).)

import { ui as realUi } from './ui/say.js';
import { createStubs } from './engine/stubs.js';
import { setQtePaused } from './engine/qte.js';
import { createSceneManager, SCENE_ORDER, MAIN_FIGHTS } from './engine/sceneManager.js';

function setupPauseMenu(manager) {
  const overlay = document.getElementById('pause-overlay');
  const sceneLabel = document.getElementById('pause-scene-label');
  const resumeBtn = document.getElementById('pause-resume-btn');
  const restartBtn = document.getElementById('pause-restart-btn');
  if (!overlay) return { close: () => {} };

  let isOpen = false;

  const open = () => {
    if (isOpen) return;
    isOpen = true;
    setQtePaused(true);
    const state = manager.getState();
    if (sceneLabel) {
      sceneLabel.textContent = `${state.sceneId} · ${String(state.index + 1).padStart(2, '0')} / ${state.total}`;
    }
    overlay.classList.add('is-open');
    resumeBtn?.focus();
  };

  const close = () => {
    if (!isOpen) return;
    isOpen = false;
    overlay.classList.remove('is-open');
    setQtePaused(false);
  };

  resumeBtn?.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    close();
  });

  restartBtn?.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    close();
    manager.restartCurrent();
  });

  // Capture phase so Esc / Enter / Space inside Pause don't leak into QTE or ui.say.
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;

    if (event.key === 'Escape' || event.code === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      if (isOpen) {
        close();
      } else {
        open();
      }
      return;
    }

    if (isOpen && (event.code === 'Space' || event.key === ' ')) {
      event.stopPropagation();
    }
    if (isOpen && event.key === 'Enter') {
      const target = event.target;
      if (target !== resumeBtn && target !== restartBtn) {
        event.preventDefault();
        event.stopPropagation();
      }
    }
  }, true);

  return { close, isOpen: () => isOpen };
}

function buildSceneDevBar(manager, pauseMenu) {
  const bar = document.getElementById('scene-dev-bar');
  const toggleBtn = document.getElementById('dev-toggle-btn');
  if (!bar) return;

  const topRow = document.createElement('div');
  topRow.className = 'scene-dev-top';

  const heading = document.createElement('span');
  heading.textContent = 'SCENE SELECT (` TO CLOSE) · ◆ = MAIN FIGHT';

  const actions = document.createElement('div');
  actions.className = 'scene-dev-actions';

  const makeAction = (label, onClick) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'scene-dev-btn';
    btn.textContent = label;
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      pauseMenu.close();
      onClick();
    });
    return btn;
  };

  let logsEnabled = false;
  const logsBtn = document.createElement('button');
  logsBtn.type = 'button';
  logsBtn.className = 'scene-dev-btn';
  logsBtn.textContent = 'LOGS: OFF';
  logsBtn.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    logsEnabled = !logsEnabled;
    document.body.dataset.showLogs = logsEnabled ? 'true' : 'false';
    logsBtn.textContent = logsEnabled ? 'LOGS: ON' : 'LOGS: OFF';
    logsBtn.classList.toggle('is-on', logsEnabled);
  });

  actions.appendChild(logsBtn);
  actions.appendChild(makeAction('◀ PREV', () => manager.prevScene()));
  actions.appendChild(makeAction('↻ RETRY', () => manager.restartCurrent()));
  actions.appendChild(makeAction('NEXT ▶', () => manager.nextScene()));
  actions.appendChild(makeAction('CLOSE', () => {
    bar.classList.remove('is-open');
    document.body.dataset.debugOpen = 'false';
  }));

  topRow.appendChild(heading);
  topRow.appendChild(actions);

  const grid = document.createElement('div');
  grid.className = 'scene-dev-grid';

  const chips = new Map();
  SCENE_ORDER.forEach((sceneId, index) => {
    const chip = document.createElement('button');
    chip.type = 'button';
    const isMain = MAIN_FIGHTS.has(sceneId);
    chip.className = `scene-chip${isMain ? ' is-main-fight' : ''}`;

    const idxSpan = document.createElement('span');
    idxSpan.className = 'scene-chip-idx';
    idxSpan.textContent = `${String(index + 1).padStart(2, '0')}${isMain ? '◆' : ''}`;

    const nameSpan = document.createElement('span');
    nameSpan.textContent = sceneId;

    chip.appendChild(idxSpan);
    chip.appendChild(nameSpan);
    chip.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      pauseMenu.close();
      manager.jumpTo(sceneId);
      bar.classList.remove('is-open');
      document.body.dataset.debugOpen = 'false';
    });

    chips.set(sceneId, chip);
    grid.appendChild(chip);
  });

  bar.appendChild(topRow);
  bar.appendChild(grid);

  const syncActive = (state) => {
    for (const [id, chip] of chips.entries()) {
      chip.classList.toggle('is-active', id === state.sceneId);
    }
  };

  manager.onStateChange(syncActive);
  syncActive(manager.getState());

  const toggleBar = () => {
    const open = bar.classList.toggle('is-open');
    document.body.dataset.debugOpen = open ? 'true' : 'false';
  };

  if (toggleBtn) {
    toggleBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      toggleBar();
    });
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    if (event.key === '`' || event.code === 'Backquote') {
      const target = event.target;
      const isEditable = target && (
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable
      );
      if (isEditable) return;
      event.preventDefault();
      toggleBar();
    }
  });
}

async function init() {
  // Prevent Space from scrolling the page while still allowing focused buttons to activate.
  window.addEventListener('keydown', (event) => {
    if (event.code === 'Space' || event.key === ' ') {
      const target = event.target;
      const isInteractive = target && (
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'BUTTON' ||
        target.isContentEditable
      );
      if (!isInteractive) {
        event.preventDefault();
      }
    }
  });

  // Wire Person C's real UI.
  // No real js/fx/, css/fx.css, or audio module exists in the repo yet — keep safe stubs.
  const { audio } = createStubs();
  const { fx } = await import('./fx/index.js');
  const manager = createSceneManager({ fx, ui: realUi, audio });

  const pauseMenu = setupPauseMenu(manager);
  buildSceneDevBar(manager, pauseMenu);

  // Optional ?scene=<id> query param for quick reloads during testing.
  const params = new URLSearchParams(window.location.search);
  const initialScene = params.get('scene') || SCENE_ORDER[0];
  manager.start(initialScene);

  // Expose minimal handle on window for console debugging.
  window.__DOOM_ENGINE__ = manager;
}

init();
