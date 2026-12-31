export default async function vault({ fx, ui }) {
  void fx.play('vaultPan').catch(() => {}); // the text appears while the camera pans; // A: slow pull-back across the captives
  await ui.say(
    ['Wanda—returned to her cage. Strange. Wong. Hulk. Captain Marvel. Monica. Spider-Man. Reed. Sue.'],
    {
      mode: 'chronicle',
      header: 'CASTLE DOOM // THE EMERALD VAULT',
    }
  );
  await ui.say(
    ['Every pretender, every savior, held in emerald silence. None remain to stop the end.'],
    { speaker: 'DOOM' }
  );
  return true;
}
