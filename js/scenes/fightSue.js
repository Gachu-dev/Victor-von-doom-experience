export default async function fightSue({ fx, qte, ui }) {
  await ui.say(['Sue Storm storms the castle, looking for Reed.']);

  fx.play('invisibleShockwave');
  await qte({ key: 'A', type: 'tap', timeMs: 4000, label: 'BRACE' });

  fx.play('tunnelVision');
  await qte({ key: 'Space', type: 'mash', count: 6, timeMs: 7000, label: 'FIGHT FOR BREATH' });

  await qte({ key: 'Q', type: 'tap', timeMs: 4000, label: 'SIGNAL THE WITCH' });
  await fx.play('witchFreeze');
  return true;
}
