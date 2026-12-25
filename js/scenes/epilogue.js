export default async function epilogue({ fx, ui }) {
  await fx.play('throneReveal');
  await ui.say(['God Emperor Doom sits on the throne of Battleworld.'], { gold: true });
  await fx.play('shrinkToCard');
  await ui.say([
    'At the End of Time, Loki holds it all between two fingers.',
    '“Let him believe he built eternity.”',
    'TO BE CONTINUED...',
  ]);
  return true;
}
