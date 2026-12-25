export default async function vault({ fx, ui }) {
  await fx.play('vaultPan'); // A: slow pull-back across the captives
  await ui.say([
    'Wanda. Strange. Wong. Hulk. Captain Marvel. Monica. Spider-Man. Reed. Sue.',
    'All of them, held in emerald silence.',
  ]);
  return true;
}
