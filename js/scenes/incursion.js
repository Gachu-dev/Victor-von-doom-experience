export default async function incursion({ fx, qte, ui }) {
  fx.play('universesCollide');
  await ui.say(['The last two universes collide. The same white fire.']);

  await qte({ key: 'Space', type: 'hold', count: 3, label: 'BIND THE WORLD HEART' });

  await ui.say(['“This time, my hands do not shake.”']);
  await fx.play('whiteout');
  return true;
}
