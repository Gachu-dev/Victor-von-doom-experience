// audio.play(name): starts assets/audio/<name>.mp3. 'silence' cuts everything.
// Resolves as soon as playback is requested, so scenes never wait on a sound.
const NAMES = [
  'cannonCharge', 'thunder_charge', 'metal_catch', 'sentinel_powerup',
  'assemble_swell', 'odinforce_burst', 'magic_pierce', 'heartbeat',
];

const sounds = Object.fromEntries(NAMES.map((name) => {
  const el = new Audio(`assets/audio/${name}.mp3`);
  el.preload = 'auto';
  return [name, el];
}));

export const audio = {
  play(name) {
    if (name === 'silence') {
      Object.values(sounds).forEach((el) => el.pause());
    } else if (sounds[name]) {
      sounds[name].currentTime = 0;
      sounds[name].play().catch((err) => console.warn(`[audio] ${name}:`, err.message));
    } else {
      console.warn(`[audio] no sound called "${name}"`);
    }
    return Promise.resolve();
  },
};
