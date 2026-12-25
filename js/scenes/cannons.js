export default async function cannons({ fx, ui, audio }) {
  audio.play('cannonCharge');
  fx.play('cannonFire');
  await ui.say([
    'The cannons fire. An entire universe is gone.',
    'Cyclops. Beast. So many others. Only two universes remain.',
  ]);
  return true;
}
