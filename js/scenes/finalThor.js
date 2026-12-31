// Final Thor — 3-Phase Odinforce Climax
// Phase 1: Real combat stakes (PARRY/COUNTER/SWARM)
// Phase 2: Odinforce Unbound (scriptedFail: true — non-lethal overwhelm)
// Phase 3: The Face & The Opening (transitions cleanly into incursion)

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

export default async function finalThor({ fx, qte, ui, audio, state }) {
  // ── PHASE 1 — THE EXCHANGE & THE SWARM (Real Combat Stakes) ──────────────────
  await ui.say(
    ['The roof of Castle Doom splits in half. Thor Odinson drops through the smoke—bruised, furious, and crackling with raw thunder.'],
    {
      mode: 'chronicle',
      header: 'CASTLE DOOM // THE ODINFORCE',
    }
  );
  await ui.say(
    ['You survived the fall of one world only to die on the floor of mine, Odinson.'],
    { speaker: 'DOOM' }
  );

  // Exchange of blows (normal crack/defeat rules apply)
  await qte({ key: 'A', type: 'tap', timeMs: 3000, label: 'PARRY' });
  void safeFx(fx, 'thorParry');
  await qte({ key: 'D', type: 'tap', timeMs: 3000, label: 'COUNTER' });
  void safeFx(fx, 'thorCounter');
  await qte({ key: 'A', type: 'tap', timeMs: 2800, label: 'PARRY' });
  void safeFx(fx, 'thorParry');
  await qte({ key: 'D', type: 'tap', timeMs: 2800, label: 'COUNTER' });
  void safeFx(fx, 'thorCounter');

  // The Swarm
  await ui.say(
    ['Enough steel. Drag him down.'],
    { speaker: 'DOOM' }
  );
  await qte({ key: 'E', type: 'hold', count: 1.2, timeMs: 3500, label: 'UNLEASH THE SWARM' });
  void safeFx(fx, 'swarm');
  await ui.say(
    ['Black sorcery splits the stone floor. Clawing necromantic wraiths pour out of the cracks—dozens of hollow, shrieking horrors piling onto Thor at once, burying the Thunderer beneath a writhing mountain of dead magic.'],
    { mode: 'chronicle' }
  );

  // ── PHASE 2 — ODINFORCE UNBOUND (Scripted Overwhelm, Non-Lethal) ─────────────
  void safeFx(fx, 'swarmBurst');
  void safeFx(fx, 'lightning_strike');
  void safeAudio(audio, 'odinforce_burst');
  state?.shake?.({ heavy: true });
  await sleep(220);

  await ui.say(
    ['Beneath the pile, a single eye ignites pure gold. Then the Odinforce erupts at full fury—blinding golden Odinforce lightning tearing outward, vaporizing every last creature into ash. Thor rises from the crater, wreathed in roaring golden lightning.'],
    {
      mode: 'chronicle',
      header: 'THE ODINFORCE AWAKENS',
    }
  );
  await ui.say(
    ['Neither speaks. Across the ruined hall, god and monarch walk straight toward each other.'],
    { mode: 'chronicle' }
  );

  // The Binding Spell Fails
  await ui.say(
    ['Join the rest in emerald silence.'],
    { speaker: 'DOOM' }
  );
  await qte({ key: 'Space', type: 'hold', count: 1, timeMs: 3000, label: 'SEAL THE GOD', scriptedFail: true });
  void safeFx(fx, 'sealShatter');
  await ui.say(
    ["The exact emerald chains that broke Strange, Hulk, and Reed snap shut around Thor's chest—and shatter like glass. He does not slow down. He does not even flinch. Thor walks straight through Doom's strongest spell."],
    { mode: 'chronicle' }
  );
  await ui.say(
    ['...Impossible.'],
    { speaker: 'DOOM' }
  );

  // Every Attack Shatters (Doom Driven Back)
  await qte({ key: 'Q', type: 'tap', timeMs: 2500, label: 'DISCHARGE CHAOS', scriptedFail: true });
  void safeFx(fx, 'chaosScatter');
  await ui.say(
    ["Chaos Magic slams into Thor's chest and scatters harmlessly into sparks. His counterblow cracks the armor and drives Doom backward."],
    { mode: 'chronicle' }
  );
  await qte({ key: 'A', type: 'tap', timeMs: 2500, label: 'BRACE', scriptedFail: true });
  state?.shake?.({ heavy: true });
  void safeFx(fx, 'hit_miss');
  await ui.say(
    ['A thunderous blow launches Victor von Doom straight across the hall—crashing hard into the stone steps of his own throne.'],
    { mode: 'chronicle' }
  );

  // Breaking the Mask
  await ui.say(
    ['Thor advances through the smoke, storm raging in his fists. He grabs Doom by the cloak and drives blow after brutal blow into the Latverian iron—cracking it, splintering it, tearing the mask away to see the monster hiding beneath.'],
    { mode: 'chronicle' }
  );
  await qte({ key: 'Space', type: 'mash', count: 4, timeMs: 2600, label: 'HOLD THE MASK', scriptedFail: true });
  state?.shake?.({ heavy: true });
  void safeFx(fx, 'mask_crack', { final: true });
  await sleep(280);

  // ── PHASE 3 — THE FACE & THE OPENING ─────────────────────────────────────────
  await safeAudio(audio, 'silence');
  await ui.say(
    ["The broken iron hits the floor. Golden lightning dims to a flicker. Thor's raised fist stops dead in midair as he stares at the scarred face beneath."],
    { mode: 'chronicle' }
  );
  await ui.say(
    ['Stark?'],
    { speaker: 'THOR' }
  );

  // Final Real Strike (normal QTE)
  await qte({ key: 'Space', type: 'tap', timeMs: 3500, label: 'SEIZE THE OPENING' });

  void safeFx(fx, 'doomBeam');
  void safeAudio(audio, 'magic_pierce');

  await ui.say(
    ["For one fatal heartbeat, the god of thunder sees only the face of his dearest friend—and drops his guard. Victor von Doom does not hesitate. He drives his palm forward and unleashes a massive torrent of raw magic straight into Thor's stomach—a blinding beam tearing clean through Odinson's body and erupting out the other side."],
    { mode: 'chronicle' }
  );

  await ui.say(
    ['You knew one Stark, but Doom has buried thousands.'],
    { speaker: 'DOOM' }
  );

  await ui.say(
    ["The golden lightning dies in Odinson's eyes. The last god standing collapses onto the shattered stone—and Doom steps over him toward the collapsing sky."],
    { mode: 'chronicle' }
  );

  await safeFx(fx, 'goldDust');

  return true;
}
