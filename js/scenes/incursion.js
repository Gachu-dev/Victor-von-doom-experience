export default async function incursion({ fx, qte, ui }) {
  fx.play('universesCollide');
  await ui.say(
    ['Above the ruins, the last two universes collide. The sky bleeds into the exact same blinding white fire that took Valeria and Malachi.'],
    {
      mode: 'chronicle',
      header: 'ZERO HOUR // THE FINAL INCURSION',
    }
  );
  await ui.say(
    ['Doom raises the stolen World Heart into the storm—pouring Chaos Magic and sheer iron will into the dying embers of creation.'],
    { mode: 'chronicle' }
  );

  await qte({ key: 'Space', type: 'hold', count: 3, label: 'BIND THE WORLD HEART' });

  await ui.say(
    ['This time, my hands do not shake.'],
    { speaker: 'DOOM' }
  );
  await fx.play('whiteout');
  return true;
}
