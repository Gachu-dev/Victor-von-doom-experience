export default async function fightSue({ fx, qte, ui }) {
  await ui.say(
    ["Susan Storm tears through the fortress gates alone, hunting for her missing husband. Her force fields crack the stone floor beneath Doom's boots."],
    {
      mode: 'chronicle',
      header: 'CASTLE DOOM // THE INVISIBLE WOMAN',
    }
  );
  await ui.say(
    ['Reed chose a dying multiverse, Susan. Step aside.'],
    { speaker: 'DOOM' }
  );

  fx.play('invisibleShockwave');
  await qte({ key: 'A', type: 'tap', timeMs: 4000, label: 'BRACE' });

  await ui.say(
    ["She does not yield—an invisible bubble closes tight around Doom's throat, crushing the air out of the iron."],
    { mode: 'chronicle' }
  );

  fx.play('tunnelVision');
  await qte({ key: 'Space', type: 'mash', count: 6, timeMs: 7000, label: 'FIGHT FOR BREATH' });

  await ui.say(
    ['Enough. Witch—break her.'],
    { speaker: 'DOOM' }
  );

  await qte({ key: 'Q', type: 'tap', timeMs: 4000, label: 'SIGNAL THE WITCH' });
  await fx.play('witchFreeze');

  await ui.say(
    ['Crimson chaos shatters the invisible barrier from the shadows. Susan falls—and joins her husband in the dark.'],
    { mode: 'chronicle' }
  );

  return true;
}
