export default async function cannons({ fx, ui, audio }) {
  audio.play('cannonCharge');
  fx.play('cannonFire');
  await ui.say(
    ['The awakened Sentinels were never meant to defeat the X-Men. They were only meant to hold them in place. While Cyclops, Beast, and the assembled heroes tear through the iron tide, Doom steps back through the breach—and gives the order.'],
    {
      mode: 'chronicle',
      header: 'THE TRAP SPRINGS // COLLAPSE',
    }
  );
  await ui.say(
    ['The cannons fire. Blinding light swallows the X-Men universe whole. Cyclops. Beast. All of them—erased in a single flash. Only Thor is hurled clear into the void. Across all of creation, only two universes remain.'],
    { mode: 'chronicle' }
  );
  return true;
}
