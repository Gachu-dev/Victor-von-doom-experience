// Epilogue — God Emperor Doom (Battleworld alabaster/gold) -> flicker-free Eclipse -> static Loki void.

function sleep(ms) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function getUiMount() {
  return document.getElementById('layer-ui') || document.body;
}

function safeFx(fx, name, options) {
  try {
    return Promise.resolve(fx?.play?.(name, options)).catch(() => {});
  } catch {
    return Promise.resolve();
  }
}

function animateOpacity(el, to, durationSec, ease = 'power2.inOut') {
  if (!el) return Promise.resolve();
  if (window.gsap) {
    return new Promise((resolve) => {
      window.gsap.to(el, {
        opacity: to,
        duration: durationSec,
        ease,
        onComplete: resolve,
      });
    });
  }
  el.style.transition = `opacity ${Math.round(durationSec * 1000)}ms ease`;
  el.style.opacity = String(to);
  return sleep(Math.round(durationSec * 1000) + 16);
}

function cleanupEpilogue() {
  document.body.classList.remove('theme-battleworld', 'theme-void');
  const nodes = document.querySelectorAll('.epilogue-transition-layer, .epilogue-orb, .epilogue-orb-emerald');
  if (window.gsap && nodes.length > 0) {
    window.gsap.killTweensOf(nodes);
  }
  document.querySelectorAll('.epilogue-transition-layer').forEach((node) => node.remove());
}

async function runWhiteFireBloom(fx) {
  const veil = document.createElement('div');
  veil.className = 'epilogue-transition-layer epilogue-white-veil';
  getUiMount().append(veil);

  // Fade warm-white bloom in (0.7s).
  await animateOpacity(veil, 1, 0.7, 'power2.inOut');

  // While fully veiled in white, swap instantly to alabaster/gold Battleworld backdrop.
  document.body.classList.remove('theme-void');
  document.body.classList.add('theme-battleworld');
  void document.body.offsetHeight; // commit theme swap behind veil
  void safeFx(fx, 'throneReveal');

  // Dissolve white bloom smoothly (1.1s, power2.out) before Slide 1 appears.
  await animateOpacity(veil, 0, 1.1, 'power2.out');
  veil.remove();
}

export default async function epilogue({ fx, ui }) {
  try {
    // Smooth white-fire bloom bridging incursion -> alabaster/gold Battleworld.
    await runWhiteFireBloom(fx);

    await ui.say(
      ['The white fire fades—and for the first time in eternity, the sky is still. From the wreckage of infinite dying realities, one single, unbroken realm rises. No more incursions. No more reckless crossings. Only order.'],
      {
        mode: 'chronicle',
        header: 'BATTLEWORLD // A NEW CREATION',
        gold: true,
        fadeInMs: 450,
      }
    );
    await ui.say(
      ['The scarred green cloak and battered iron are gone. Clad in blinding white and sovereign gold, Victor von Doom ascends the marble steps of a kingdom forged by his will alone.'],
      {
        mode: 'chronicle',
        gold: true,
      }
    );
    await ui.say(
      ['Heroes who swore to stop him are silenced. Gods who dared strike him lie in the dust. Every horizon on Battleworld endures because he commands it; every law of existence bends to a single mind.'],
      {
        mode: 'chronicle',
        gold: true,
      }
    );
    await ui.say(
      ['They called themselves saviors while reality bled to death in their hands. Where gods failed, Doom endured. Where creation broke, Doom remade it. Look upon eternity—and kneel.'],
      {
        speaker: 'DOOM',
        gold: true,
      }
    );
    await ui.say(
      ['Upon the highest throne in existence sits the sole architect of all that remains. Victor von Doom. Monarch. Savior. God Emperor of Battleworld.'],
      {
        mode: 'chronicle',
        gold: true,
        fadeOutMs: 400,
      }
    );

    // Opaque eclipse fade -> hidden instant swap to static #060807 void -> orb zoom-out -> remove veil.
    // No eclipse veil: the throne shrinks in one continuous shot.
    document.body.classList.remove('theme-battleworld');
    document.body.classList.add('theme-void');
    await safeFx(fx, 'shrinkToCard');

    // Slides 6–8 share the completely static body.theme-void #060807 backdrop (zero overlays/resets).
    await ui.say(
      ["Silence settles over his gilded throne. Then the view begins to pull back—past the white spires, past the golden sky, past the edge of Battleworld itself—until all of Doom's eternity shrinks to a single glowing sphere, resting effortlessly between two fingers."],
      {
        mode: 'chronicle',
        header: 'THE END OF TIME',
        fadeInMs: 500,
      }
    );
    void safeFx(fx, 'lokiSmile');
    await ui.say(
      ['Let him believe he built eternity.'],
      { speaker: 'LOKI', fadeInMs: 400 }
    );
    await ui.say(['TO BE CONTINUED...'], { fadeInMs: 500 });

    return true;
  } finally {
    cleanupEpilogue();
  }
}
