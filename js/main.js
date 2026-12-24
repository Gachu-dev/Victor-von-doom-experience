// Person B — Main entry point
// Handles fixed 16:9 stage scaling, toggleable scene-select bar (`), and engine boot.

import { createStubs } from './engine/stubs.js';
import { createSceneManager, SCENE_ORDER, MAIN_FIGHTS } from './engine/sceneManager.js';

const STAGE_WIDTH = 1280;
const STAGE_HEIGHT = 720;

function fitStageToWindow() {
  const stage = document.getElementById('stage');
  if (!stage) return;

  const scaleX = window.innerWidth / STAGE_WIDTH;
  const scaleY = window.innerHeight / STAGE_HEIGHT;
  const scale = Math.min(scaleX, scaleY);

  stage.style.transform = `scale(${scale})`;
}

function buildSceneDevBar(manager) {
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
      onClick();
    });
    return btn;
  };

  actions.appendChild(makeAction('◀ PREV', () => manager.prevScene()));
  actions.appendChild(makeAction('↻ RETRY', () => manager.restartCurrent()));
  actions.appendChild(makeAction('NEXT ▶', () => manager.nextScene()));
  actions.appendChild(makeAction('CLOSE', () => bar.classList.remove('is-open')));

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
      manager.jumpTo(sceneId);
      bar.classList.remove('is-open');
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
    bar.classList.toggle('is-open');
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

function init() {
  fitStageToWindow();
  window.addEventListener('resize', fitStageToWindow);

  // Prevent Space from scrolling the viewport even between QTE prompts.
  window.addEventListener('keydown', (event) => {
    if (event.code === 'Space' || event.key === ' ') {
      const target = event.target;
      const isEditable = target && (
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable
      );
      if (!isEditable) {
        event.preventDefault();
      }
    }
  });

  const { fx, ui, audio } = createStubs();
  const manager = createSceneManager({ fx, ui, audio });

  buildSceneDevBar(manager);

  // Optional ?scene=<id> query param for quick reloads during testing.
  const params = new URLSearchParams(window.location.search);
  const initialScene = params.get('scene') || SCENE_ORDER[0];
  manager.start(initialScene);

  // Expose minimal handle on window for console debugging.
  window.__DOOM_ENGINE__ = manager;
}

init();

