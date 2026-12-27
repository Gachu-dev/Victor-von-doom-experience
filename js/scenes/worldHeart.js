// Loki offers no resistance: six untimed Space presses, no fail.
export default async function worldHeart({ fx, qte, ui, audio }) {
  await ui.say(
    ["With Earth's loudest defenders caged, Doom steps beyond reality into the Time Variance Authority. Their dampeners shatter. Their halls fall quiet. Beyond the ruined doors stands Yggdrasil—the living Tree of Life."],
    {
      mode: 'chronicle',
      header: 'OUTSIDE TIME // THE TVA BREACH',
    }
  );

  await ui.say(
    ['Bound to its throne sits Loki, holding every dying branch together. He does not fight. He does not even move.'],
    { mode: 'chronicle' }
  );

  await ui.say(
    ["A fool's mercy. Release the heart, trickster."],
    { speaker: 'DOOM' }
  );

  await qte({
    key: 'Space',
    type: 'mash',
    count: 6,
    label: 'TEAR OUT THE WORLD HEART',
    onProgress(done, total) {
      fx.play('heartZoom', { done, total }).catch(() => {});
      audio.play('heartbeat').catch(() => {});
    },
  });

  await audio.play('silence');
  await fx.play('huskCollapse');

  await ui.say(
    ['The World Heart tears free. Across creation, the emerald branches snap—and violent Incursions ignite across every surviving universe.'],
    { mode: 'chronicle' }
  );

  return true;
}
