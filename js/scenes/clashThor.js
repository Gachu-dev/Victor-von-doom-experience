// Two-Finger Catch, Awakening the Sentinels, and X-Men Assemble.
// Scene ID: clashThor — transitions cleanly to cannons on return.

function sleep(ms) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function safeAudio(audio, name) {
  try {
    return Promise.resolve(audio?.play?.(name)).catch(() => {});
  } catch {
    return Promise.resolve();
  }
}

function safeFx(fx, name, options) {
  try {
    return Promise.resolve(fx?.play?.(name, options)).catch(() => {});
  } catch {
    return Promise.resolve();
  }
}

export default async function clashThor({ fx, qte, ui, audio }) {
  // 1. Opening chronicle
  await ui.say(
    ['Smoke hangs heavy over the ruined grounds, littered with the rusted shells of shattered Sentinels. Lightning splits the clouds overhead, and Thor Odinson steps out of the smoke, Stormbreaker crackling with raw thunder.'],
    {
      mode: 'chronicle',
      header: 'THE X-MEN UNIVERSE // FIRST CLASH',
    }
  );

  // 2. Thor's threat
  await ui.say(
    ['I swear on my brother, you will beg for hell long before I grant it.'],
    { speaker: 'THOR' }
  );

  // 3. The Charge -> Precision QTE (tight tap window labeled CATCH)
  // Miss handling (mask cracks + retry / defeat) is enforced by sceneManager.
  void safeFx(fx, 'lightning_strike');
  void safeAudio(audio, 'thunder_charge');

  await qte({
    key: 'Space',
    type: 'tap',
    timeMs: 1400,
    label: 'CATCH',
  });

  // On hit: brief dead-silence beat, metallic clang + crisp emerald impact
  await sleep(420);
  void safeAudio(audio, 'metal_catch');
  void safeFx(fx, 'hit_confirm');
  await sleep(260);

  // 4. The Catch
  await ui.say(
    ['Lightning crawls harmlessly across Latverian iron. Victor von Doom does not even step back. He stops the axe of a god between two fingers.'],
    { mode: 'chronicle' }
  );

  // 5. Doom's answer
  await ui.say(
    ['Hell answers to me, for I am Doom.'],
    { speaker: 'DOOM' }
  );

  // 6. Awakening the Sentinels — short ~1s hold QTE labeled COMMAND
  void safeFx(fx, 'sentinel_awaken');
  void safeAudio(audio, 'sentinel_powerup');

  await qte({
    key: 'E',
    type: 'hold',
    count: 1,
    timeMs: 3200,
    label: 'COMMAND',
  });

  await ui.say(
    ['Doom casts the Thunderer aside and raises his free hand. Emerald sorcery snakes across the dirt into the dead steel around them. Broken Sentinels grind upright, torn limbs snapping back into place as their optics burn to life.'],
    { mode: 'chronicle' }
  );

  // 7. The Call & Assemble
  await ui.say(
    ['Through the dust, a single ruby visor ignites. Scott Summers steps forward against the towering iron, refusing to yield an inch.'],
    { mode: 'chronicle' }
  );

  await ui.say(
    ['To me, my X-Men.'],
    { speaker: 'CYCLOPS' }
  );

  // Missing audio files fail silently and never stall the scene.
  void safeAudio(audio, 'assemble_swell');

  await ui.say(
    ['Figures step out of the smoke beside him—mutants and heroes rallying shoulder to shoulder beneath a dying sky.'],
    { mode: 'chronicle' }
  );

  await ui.say(
    ['Good. Gather them all in one place.'],
    { speaker: 'DOOM' }
  );

  return true;
}
