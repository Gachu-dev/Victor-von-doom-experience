// Person B — Boss-Rhythm Fallback Test Scene
// Fills the full 16:9 #stage edge-to-edge and runs for any scene Person C hasn't written yet:
// (a) 1.8s tap (A)
// (b) drift: true tap (D)
// (c) 3.0s hold (SPACE)
// (d) 5-press mash (E)
// (e) 6 untimed SPACE presses

function mountPlaceholderSurface() {
  const sceneId = document.body.dataset.sceneId || 'unknown';
  const debugLayer = document.getElementById('layer-debug');

  // No separate boxed/gradient wrapper: #stage supplies the single seamless edge-to-edge background.
  const tag = document.createElement('div');
  tag.className = 'placeholder-corner-tag';
  tag.textContent = `[ PLACEHOLDER — waiting for js/scenes/${sceneId}.js ]`;
  if (debugLayer) {
    debugLayer.appendChild(tag);
  }

  return () => {
    tag.remove();
  };
}

export default async function testScene({ fx, qte, audio }) {
  const unmountPlaceholder = mountPlaceholderSurface();

  try {
    await audio.play('scene_ambience');
    await fx.play('scene_enter');

    // (a) 1.8s tap (A)
    await qte({
      key: 'A',
      type: 'tap',
      timeMs: 1800,
      label: 'PARRY LEFT',
    });

    // (b) drift: true tap (D)
    await qte({
      key: 'D',
      type: 'tap',
      timeMs: 2200,
      drift: true,
      x: 62,
      y: 62,
      label: 'HEX DRIFT — SHIFT',
    });

    // (c) 3.0s hold (SPACE)
    await qte({
      key: 'Space',
      type: 'hold',
      count: 3,
      timeMs: 5000,
      label: 'BRACE THE IRON',
    });

    // (d) 5-press mash (E)
    await qte({
      key: 'E',
      type: 'mash',
      count: 5,
      timeMs: 3200,
      label: 'BREAK FREE',
    });

    // (e) 6 untimed SPACE presses (heavy 180ms cooldown + 6 sharp notches)
    await qte({
      key: 'Space',
      type: 'mash',
      count: 6,
      label: 'WORLD HEART — FOCUS',
      onProgress(done, total) {
        console.log(`[TEST SCENE] Untimed SPACE progress: ${done} / ${total}`);
        fx.play('world_heart_zoom', { done, total });
      },
    });

    await fx.play('scene_clear');
  } finally {
    unmountPlaceholder();
  }
}
