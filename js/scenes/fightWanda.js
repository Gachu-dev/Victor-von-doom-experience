export default async function fightWanda({ fx, qte, ui }) {
  await ui.say(['“Your power is mine, Scarlet Witch.”'], { redFrom: 0.45, redTo: 0.75 });

  fx.play('hexBolt');
  const brace = await qte({ key: 'A', type: 'tap', timeMs: 3500, label: 'BRACE' });

  fx.play('crimsonGlitch');
  const focus = await qte({ key: 'D', type: 'tap', timeMs: 3500, label: 'BREAK FOCUS' });

  fx.play('siphonChaos');
  const siphon = await qte({ key: 'E', type: 'mash', count: 5, timeMs: 6000, label: 'SIPHON CHAOS' });

  return brace && focus && siphon;
}
