// Loki offers no resistance: six untimed Space presses, no fail.
export default async function worldHeart({ fx, qte, ui, audio }) {
  await ui.say(['The Tree of Life. Loki does not move.']);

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
  return true;
}
