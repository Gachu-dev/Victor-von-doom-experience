// Person B — Day-1 fallback test scene.
// Verifies all 4 prompt modes with zero art:
// 1) tap   2) hold   3) mash (3 presses)   4) untimed 6-press SPACE with onProgress

export default async function testScene({ fx, qte, ui, audio }) {
  await audio.play('scene_ambience');
  await fx.play('scene_enter');

  await ui.say([
    'Engine test sequence ready. Press Enter or click to begin the four QTE checks.',
  ]);

  // 1. Tap
  await qte({
    key: 'E',
    type: 'tap',
    timeMs: 3000,
    label: 'TAP — PARRY',
  });

  // 2. Hold (1.5 seconds inside a 4.5s window)
  await qte({
    key: 'Space',
    type: 'hold',
    count: 1.5,
    timeMs: 4500,
    label: 'HOLD — BRACE IRON',
  });

  // 3. Mash (3 rapid presses, per RULES.md)
  await qte({
    key: 'A',
    type: 'mash',
    count: 3,
    timeMs: 3500,
    label: 'MASH — BREAK FREE',
  });

  // 4. Untimed 6-press SPACE (World Heart style — calls onProgress on every press)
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
}

