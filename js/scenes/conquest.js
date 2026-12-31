// Four fast takedowns. A miss cracks the mask and the engine repeats that prompt.
const takedowns = [
  {
    line: 'Sorcerers play at guarding time. Strange and Wong fall first.',
    fx: 'portalShatter',
    qte: { key: 'Q', type: 'tap', timeMs: 4000, label: 'SHATTER THE PORTAL' },
  },
  {
    line: 'Brute rage means nothing against Chaos Magic. Bind the beast.',
    fx: 'runeChains',
    qte: { key: 'Space', type: 'hold', count: 1.5, timeMs: 5000, label: 'CHAIN THE HULK' },
  },
  {
    line: 'Starfire and photon light—Captain Marvel and Monica burn bright, and burn out fast.',
    fx: 'swallowPhoton',
    qte: { key: 'E', type: 'tap', timeMs: 4000, label: 'SWALLOW THE BLAST' },
  },
  {
    line: 'A boy swinging on threads against the end of all things. Enough.',
    fx: 'yankWeb',
    qte: { key: 'Space', type: 'tap', timeMs: 3000, label: 'YANK THE WEB' },
  },
];

export default async function conquest({ fx, qte, ui }) {
  await ui.say(
    ['Before the sky falls, the guardians of this world must be removed from the board. Not slain—sealed.'],
    {
      mode: 'chronicle',
      header: 'THE HARVEST // NEUTRALIZING THREATS',
    }
  );

  for (const t of takedowns) {
    await ui.say([t.line], { speaker: 'DOOM' });
    // some takedowns stay on screen during the prompt, then play a finish
    const finish = { portalShatter: 'portalBreak', runeChains: 'chainSlam', swallowPhoton: 'photonSwallow', yankWeb: 'webYank' }[t.fx];
    if (!finish) fx.play(t.fx);
    await qte(finish ? { ...t.qte, onStart: () => { fx.play(t.fx); } } : t.qte);
    if (finish) await fx.play(finish);
  }

  await ui.say(
    ['Six titans neutralized. Not one drop of blood wasted—every single one sealed away in emerald silence.'],
    { mode: 'chronicle' }
  );

  return true;
}
