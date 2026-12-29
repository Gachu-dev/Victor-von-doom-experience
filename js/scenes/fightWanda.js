export default async function fightWanda({ fx, qte, ui }) {
  await ui.say(
    ['Wanda Maximoff bends reality out of grief, chasing ghosts she can never hold. Such fire is wasted on a broken mind.'],
    {
      mode: 'chronicle',
      header: 'TARGET 01 // CHAOS MAGIC',
      redFrom: 0.45,
      redTo: 0.55,
    }
  );
  await ui.say(
    ['Your power is mine, Scarlet Witch.'],
    {
      speaker: 'DOOM',
      redFrom: 0.45,
      redTo: 0.75,
    }
  );

  const brace = await qte({ key: 'A', type: 'tap', timeMs: 3500, label: 'BRACE', onStart: () => { fx.play('hexBolt', { duration: 3.5 }); } });
  await fx.play('stop');

  const focus = await qte({ key: 'D', type: 'tap', timeMs: 3500, label: 'BREAK FOCUS', onStart: () => { fx.play('crimsonGlitch', { duration: 3.5 }); } });
  await fx.play('stop');

  const siphon = await qte({ key: 'E', type: 'mash', count: 5, timeMs: 6000, label: 'SIPHON CHAOS',
    onProgress: (step) => { fx.play('siphonChaos', { step }); } });

  await ui.say(
    ['Chaos Magic floods the iron. Doom does not kill the witch—he binds her fractured mind in emerald chains. She will answer when called.'],
    { mode: 'chronicle' }
  );

  return brace && focus && siphon;
}
