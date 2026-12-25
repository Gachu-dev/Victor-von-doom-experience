export default async function finalThor({ fx, qte, ui, audio }) {
  fx.play('goldLightning');
  await ui.say(['Thor returns, burning with the Odinforce.']);

  await qte({ key: 'Q', type: 'tap', timeMs: 4000, label: 'DISCHARGE CHAOS' });

  for (const [key, label] of [['A', 'PARRY'], ['D', 'COUNTER'], ['A', 'PARRY'], ['D', 'COUNTER']]) {
    await qte({ key, type: 'tap', timeMs: 3000, label });
  }

  await fx.play('maskRip');
  await audio.play('silence');
  await ui.say(['Thor stares. “Stark?”']);

  await qte({ key: 'Space', type: 'tap', timeMs: 4000, label: 'SEIZE THE OPENING' });
  await fx.play('finalStrike');
  await ui.say(['“You knew one Stark, but Doom has buried thousands.”']);
  return true;
}
