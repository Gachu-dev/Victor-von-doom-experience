// Four fast takedowns. A miss cracks the mask and the engine repeats that prompt.
const takedowns = [
  { fx: 'portalShatter', qte: { key: 'Q', type: 'tap', timeMs: 4000, label: 'SHATTER THE PORTAL' } },
  { fx: 'runeChains', qte: { key: 'Space', type: 'hold', count: 1.5, timeMs: 5000, label: 'CHAIN THE HULK' } },
  { fx: 'swallowPhoton', qte: { key: 'E', type: 'tap', timeMs: 4000, label: 'SWALLOW THE BLAST' } },
  { fx: 'yankWeb', qte: { key: 'Space', type: 'tap', timeMs: 3000, label: 'YANK THE WEB' } },
];

export default async function conquest({ fx, qte }) {
  for (const t of takedowns) {
    fx.play(t.fx);
    await qte(t.qte);
  }
  return true;
}
