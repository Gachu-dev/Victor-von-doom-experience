// Two intro slides, then the title. Click ENTER (or press the Enter key) to start.
let introSeen = false; // show the slides once per page load, not on every return to title

const INTRO = [
  `<p class="intro-statement">This is a reimagination of Avengers: Doomsday, told through the eyes of Doctor Doom. We’ve added elements of our own to elevate the experience.</p>`,
  `<p class="intro-eyebrow">WARNING</p>
   <h2>SPOILERS AHEAD</h2>
   <p class="intro-text">This experience reveals events from Avengers: Doomsday.</p>`,
];

// Full-screen cinematic card. Click, Space or Enter moves on.
function introCard(html) {
  return new Promise((resolve) => {
    // "title" class lets the engine remove the card on a scene jump
    const card = document.createElement('div');
    card.className = 'title intro';
    card.innerHTML = `<div class="intro-body">${html}</div>`;
    (document.getElementById('layer-ui') || document.body).append(card);

    const shownAt = performance.now();
    let leaving = false;
    const next = () => {
      if (leaving || performance.now() - shownAt < 600) return;
      leaving = true;
      document.removeEventListener('keydown', onKey);
      card.classList.add('intro-out');
      setTimeout(() => { card.remove(); resolve(); }, 700);
    };
    const onKey = (e) => {
      if (!card.isConnected) return document.removeEventListener('keydown', onKey);
      if ((e.key !== 'Enter' && e.code !== 'Space') || e.repeat) return;
      e.preventDefault();
      next();
    };
    card.addEventListener('click', next);
    document.addEventListener('keydown', onKey);
  });
}

export default async function title() {
  new Image().src = 'assets/img/bg-title.jpg'; // load while the intro cards are showing

  if (!introSeen) {
    for (const html of INTRO) await introCard(html);
    introSeen = true;
  }

  return new Promise((resolve) => {
    const box = document.createElement('div');
    box.className = 'title';
    box.innerHTML = '<h1>DOOMSDAY</h1><button type="button">ENTER</button>';
    (document.getElementById('layer-ui') || document.body).append(box);
    const button = box.querySelector('button');
    button.addEventListener('click', () => {
      box.classList.add('leaving');
      setTimeout(() => {
        box.remove();
        resolve(true);
      }, 1600);
    }, { once: true });

    // A Space press that closed the last slide must not also press ENTER when released.
    let pressedHere = false;
    button.addEventListener('keydown', () => { pressedHere = true; });
    button.addEventListener('keyup', (e) => { if (!pressedHere) e.preventDefault(); });
    button.focus();
  });
}
