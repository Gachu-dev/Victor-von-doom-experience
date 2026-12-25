// Two beats: catch Stormbreaker, then cast Thor aside.
export default async function clashThor({ fx, qte, ui, audio }) {
  await ui.say(['Thor breaks first.']);

  fx.play('stormbreakerThrow');
  await qte({ key: 'Space', type: 'tap', timeMs: 4000, label: 'CATCH STORMBREAKER' });
  await audio.play('silence');
  await fx.play('stormbreakerStop');

  await qte({ key: 'E', type: 'tap', timeMs: 4000, label: 'CAST HIM ASIDE' });
  await fx.play('thorCastAside');
  return true;
}
