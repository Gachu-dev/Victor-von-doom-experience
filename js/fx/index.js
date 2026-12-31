import { finale } from './finale.js';
// All visual effects. Uses the global gsap. Every play() returns a Promise.
const $ = (s) => document.querySelector(s);
const bg = () => $('#layer-bg') || $('#stage');
const R = (a, b) => gsap.utils.random(a, b);
const done = (tl) => new Promise((res) => {
  tl.eventCallback('onComplete', res);
  tl.eventCallback('onInterrupt', res);
});

// glow = screen-blended light; otherwise normal paint. The element removes itself.
function make(cls, html = '', glow = true) {
  const el = document.createElement('div');
  el.className = `fx ${cls}${glow ? ' fx-glow' : ''}`;
  el.innerHTML = html;
  $('#stage').appendChild(el);
  return el;
}
const end = (tl, el) => done(tl.call(() => el.remove()));
const many = (n) => '<i></i>'.repeat(n);

function flash(color, d = 0.5, peak = 0.9) {
  const el = make('fx-flash');
  el.style.setProperty('--c', color);
  return end(gsap.timeline()
    .fromTo(el, { opacity: 0 }, { opacity: peak, duration: d * 0.15 })
    .to(el, { opacity: 0, duration: d * 0.85 }), el);
}
function shake(power = 20, d = 0.45) {
  return done(gsap.timeline()
    .to($('#stage'), { x: () => R(-power, power), y: () => R(-power, power), duration: d / 9, repeat: 7, repeatRefresh: true })
    .to($('#stage'), { x: 0, y: 0, duration: d / 9 }));
}
function rings(color, from, to, d, n = 3) {
  const el = make('fx-rings', many(n));
  el.style.setProperty('--c', color);
  return end(gsap.timeline().fromTo(el.children,
    { scale: from, opacity: 1 }, { scale: to, opacity: 0, duration: d, stagger: d / 5, ease: 'power1.in' }), el);
}
// Strokes of paint flying out from (or into) the centre
function sparks(color, n = 30, d = 1, inward = false) {
  const el = make('fx-sparks', many(n));
  el.style.setProperty('--c', color);
  const near = { x: 0, y: 0, scale: 0.2 };
  const far = { x: () => R(-60, 60) + 'vw', y: () => R(-60, 60) + 'vh', scale: () => R(0.6, 2) };
  return end(gsap.timeline().fromTo(el.children,
    { ...(inward ? far : near), rotation: () => R(0, 360) },
    { ...(inward ? near : far), opacity: 0, duration: d, ease: 'power2.out', stagger: d / n / 3 }), el);
}
function bolts(color, n = 4) {
  const paths = Array.from({ length: n }, () => {
    let x = R(10, 90);
    const pts = Array.from({ length: 9 }, (_, i) => `${(x += R(-7, 7))},${i * 9}`);
    return `<polyline points="${pts}" stroke="${color}"/>`;
  }).join('');
  const el = make('fx-bolts', `<svg viewBox="0 0 100 100" preserveAspectRatio="none">${paths}</svg>`);
  shake(18);
  return end(gsap.timeline().fromTo(el, { opacity: 1 }, { opacity: 0.1, duration: 0.08, repeat: 7, yoyo: true }), el);
}
function burst(d) {
  const el = make('fx-burst');
  return end(gsap.timeline()
    .fromTo(el, { scale: 0.15, rotation: 0, opacity: 0 }, { scale: 2.4, rotation: 60, duration: d, ease: 'power1.in' })
    .to(el, { opacity: 1, duration: d * 0.2 }, 0)
    .to(el, { opacity: 0, duration: 0.2 }), el);
}

const stage = () => $('#stage');
const layer = () => $('#layer-fx') || stage();
const finished = done;
let running = [];
new Image().src = 'assets/img/hex-burst.jpg';

const effects = {
  stop() {
    running.forEach((end) => end());
    running = [];
    return Promise.resolve();
  },

  // Painted burst (assets/img/hex-burst.jpg): two copies turning against each other
  hexBolt({ duration = 1.4 } = {}) {
    const el = document.createElement('div');
    el.className = 'fx-bolt';
    el.innerHTML = '<i></i><i></i>';
    layer().appendChild(el);
    const [back, front] = el.children;
    const tl = gsap.timeline()
      .fromTo(el,
        { xPercent: -50, yPercent: -50, scale: 0.15 },
        { scale: 2.6, duration, ease: 'power1.in' })
      .fromTo(el, { opacity: 0 }, { opacity: 1, duration: duration * 0.2 }, 0)
      .fromTo(back, { rotation: 0 }, { rotation: 70, duration, ease: 'none' }, 0)
      .fromTo(front, { rotation: 180, scale: 0.7 }, { rotation: 90, scale: 0.9, duration, ease: 'none' }, 0)
      .to(el, { opacity: 0, duration: 0.2 })
      .call(() => el.remove());
    running.push(() => {
      if (!el.isConnected) return;
      tl.kill();
      gsap.to(el, { opacity: 0, duration: 0.2, onComplete: () => el.remove() });
    });
    return finished(tl);
  },

  // Reality warps: the scene swirls like wet paint and slowly bleeds crimson
  crimsonGlitch({ duration = 2 } = {}) {
    if (!document.querySelector('#fx-warp')) {
      document.body.insertAdjacentHTML('beforeend',
        '<svg width="0" height="0" style="position:absolute"><filter id="fx-warp" x="-10%" y="-10%" width="120%" height="120%">' +
        '<feTurbulence type="fractalNoise" baseFrequency="0.006 0.012" numOctaves="2" seed="4"/>' +
        '<feDisplacementMap in="SourceGraphic" scale="0" xChannelSelector="R" yChannelSelector="G"/>' +
        '<feColorMatrix type="matrix"/>' +
        '</filter></svg>');
    }
    const el = document.querySelector('#layer-bg') || stage(); // background only, so prompts stay readable
    const map = document.querySelector('#fx-warp feDisplacementMap');
    const tint = document.querySelector('#fx-warp feColorMatrix');
    // identity = normal colours; red = brightness pushed into red, almost no green or blue
    const identity = [1,0,0,0,0, 0,1,0,0,0, 0,0,1,0,0, 0,0,0,1,0];
    const red = [0.5,1.2,0.2,0,0, 0.02,0.07,0.01,0,0, 0.02,0.07,0.01,0,0, 0,0,0,1,0];
    const warp = { k: 0 };
    const noise = document.querySelector('#fx-warp feTurbulence');
    const update = () => {
      const k = warp.k;
      map.setAttribute('scale', 180 * k);
      const drift = tl.progress() * 0.004; // the swirl flows instead of jumping
      noise.setAttribute('baseFrequency', `${0.005 + drift} ${0.01 + drift}`);
      tint.setAttribute('values', identity.map((v, i) => v + (red[i] - v) * k).join(' '));
      el.style.filter = 'url(#fx-warp)';
      gsap.set(el, { scale: 1 + 0.2 * k }); // hides the torn edges
    };
    const tl = gsap.timeline({ onUpdate: update })
      .to(warp, { k: 1, duration: duration * 0.25, ease: 'power2.inOut' })
      .to(warp, { k: 0.75, duration: duration * 0.6, ease: 'sine.inOut' })
      .to(warp, { k: 0, duration: duration * 0.15, ease: 'sine.in' })
      .set(el, { clearProps: 'filter,transform' });
    running.push(() => {
      if (!tl.isActive()) return;
      tl.kill();
      gsap.to(warp, { k: 0, duration: 0.25, onUpdate: update,
        onComplete: () => gsap.set(el, { clearProps: 'filter,transform' }) });
    });
    return finished(tl).then(() => { el.style.filter = ''; });
  },

  // One pull per E press: painted magic leaves the centre and pours into Doom. step = 1 to 5
  siphonChaos({ step = 1, duration = 0.7 } = {}) {
    const el = document.createElement('div');
    el.className = 'fx-siphon';
    el.innerHTML = '<i></i>'.repeat(3 + step);
    layer().appendChild(el);
    const rand = gsap.utils.random;
    const tl = gsap.timeline()
      .fromTo(el.children,
        { xPercent: -50, yPercent: -50, x: () => rand(-80, 80), y: () => rand(-60, 60),
          scale: 0.3 + step * 0.08, rotation: () => rand(0, 360), opacity: 0 },
        { x: 0, y: () => window.innerHeight * 0.6, scale: 1.6 + step * 0.25, rotation: '+=120',
          opacity: 1, duration, stagger: 0.06, ease: 'power2.in' })
      .to(el, { opacity: 0, duration: 0.2 })
      .call(() => el.remove());
    return finished(tl);
  },

  // The witch in the first fight
  foeRise({ src = 'witch', keep = false, side = 0 } = {}) {
    if (!keep) document.querySelectorAll('.foe').forEach((f) => f.remove());
    const el = document.createElement('div');
    el.className = `foe foe-${src}`;
    el.innerHTML = `<div class="foe-view"><div class="foe-body"><img src="assets/img/${src}.png" alt=""></div></div>`;
    const body = el.querySelector('.foe-body');
    $('#stage').appendChild(el);
    body.style.translate = `${side}vw 0`;
    gsap.fromTo(body, { y: '40%', opacity: 0 }, { y: '0%', opacity: 1, duration: 1.2, ease: 'power2.out' });
    gsap.to(body.firstChild, { y: -14, duration: 1.8, repeat: -1, yoyo: true, ease: 'sine.inOut' });
    return Promise.resolve();
  },
  foeLunge: () => done(gsap.timeline()
    .to('.foe-body', { scale: 1.15, duration: 3.5, ease: 'power2.in' })
    .to('.foe-body', { scale: 1, duration: 0.3 })),
  foeReel: () => done(gsap.timeline()
    .to('.foe-body', { skewX: 9, x: 40, duration: 0.7, repeat: 3, yoyo: true, ease: 'sine.inOut' })
    .set('.foe-body', { skewX: 0, x: 0 })),
  foeDrain({ step = 1 } = {}) {
    return done(gsap.timeline()
      .to('.foe-body', { x: 'random(-18, 18)', duration: 0.07, repeat: 5, repeatRefresh: true })
      .to('.foe-body', { x: 0, scale: 1 - step * 0.05, filter: `saturate(${1 - step * 0.14}) brightness(${1 - step * 0.07})`, duration: 0.2 }));
  },
  // Sealed in emerald stasis, then gone
  foeSeal() {
    const el = $('.foe-body');
    if (!el) return Promise.resolve();
    const root = $('.foe');
    gsap.killTweensOf([el, el.firstChild]);
    flash('#4dff8a', 0.8, 0.7);
    return end(gsap.timeline()
      .to(el, { filter: 'sepia(1) hue-rotate(75deg) saturate(2.5) brightness(0.9)', duration: 0.5 })
      .to(el, { scale: 0.2, opacity: 0, duration: 0.7, ease: 'power3.in' }, '+=0.9'), root);
  },

  // The portal spins open towards you and keeps turning until it is broken
  portalShatter() {
    document.querySelectorAll('.fx-portal').forEach((p) => p.remove());
    document.body.classList.add('sanctum');
    effects.foeRise({ src: 'warden' });
    const el = make('fx-portal', '<i></i>');
    gsap.fromTo(el.firstChild, { scale: 0.05, opacity: 0 }, { scale: 1.15, opacity: 1, duration: 3.5, ease: 'power1.out' });
    gsap.to(el.firstChild, { rotation: 360, duration: 4, repeat: -1, ease: 'none' });
    return Promise.resolve();
  },
  // Cracks into twelve wedges of paint that fly past the mask
  portalBreak() {
    const el = $('.fx-portal');
    if (!el) return Promise.resolve();
    const ring = el.firstChild;
    gsap.killTweensOf(ring);
    effects.foeSeal(); // the warden is taken as his portal breaks
    const pieces = Array.from({ length: 12 }, (_, n) => {
      const piece = ring.cloneNode();
      const at = (d) => `${50 + 75 * Math.cos(d * Math.PI / 6)}% ${50 + 75 * Math.sin(d * Math.PI / 6)}%`;
      piece.style.clipPath = `polygon(50% 50%, ${at(n)}, ${at(n + 1)})`;
      el.appendChild(piece);
      return piece;
    });
    ring.remove();
    const angle = (n) => ((n + 0.5) * Math.PI) / 6 + (gsap.getProperty(pieces[n], 'rotation') * Math.PI) / 180;
    flash('#ffb050', 0.5, 0.7);
    shake(28);
    return done(gsap.timeline()
      .to(pieces, {
        x: (n) => Math.cos(angle(n)) * window.innerWidth * 0.6,
        y: (n) => Math.sin(angle(n)) * window.innerWidth * 0.6,
        rotation: '+=random(-90, 90)', scale: 2, opacity: 0, duration: 0.9, ease: 'power2.out',
      })
      .call(() => { el.remove(); document.body.classList.remove('sanctum'); }));
  },
  // Chains whip in from alternate sides and stay, straining, until chainSlam
  runeChains() {
    effects.foeRise({ src: 'colossus' });
    document.querySelectorAll('.fx-bind').forEach((c) => c.remove());
    const el = make('fx-bind', many(4));
    const tilt = [18, -16, 6, -7];
    gsap.set(el.children, { rotation: (n) => tilt[n] });
    gsap.fromTo(el.children,
      { x: (n) => (n % 2 ? '110vw' : '-110vw') },
      { x: 0, duration: 0.45, stagger: 0.3, ease: 'power3.in' });
    gsap.to(el.children, { y: 6, duration: 0.09, repeat: -1, yoyo: true, delay: 1.4 });
    return Promise.resolve();
  },
  chainSlam() {
    const el = $('.fx-bind');
    if (!el) return Promise.resolve();
    gsap.killTweensOf(el.children);
    effects.foeSeal();
    shake(30);
    flash('#4dff8a', 0.6, 0.6);
    return end(gsap.timeline()
      .to(el.children, { x: 0, y: 0, rotation: '*=0.5', scale: 0.85, duration: 0.2, ease: 'back.in(3)' })
      .to(el, { opacity: 0, duration: 0.5 }, '+=0.5'), el);
  },
  // The blast swells towards you until photonSwallow drags it down
  swallowPhoton() {
    effects.foeRise({ src: 'knight' });
    document.querySelectorAll('.fx-photon').forEach((p) => p.remove());
    const el = make('fx-photon', '<i></i>');
    gsap.fromTo(el.firstChild, { scale: 0.3, opacity: 0 }, { scale: 1, duration: 1.2, ease: 'power2.out' });
    gsap.to(el.firstChild, { opacity: 1, duration: 0.2 });
    gsap.to(el.firstChild, { rotation: 360, duration: 6, repeat: -1, ease: 'none' });
    return Promise.resolve();
  },
  photonSwallow() {
    const el = $('.fx-photon');
    if (!el) return Promise.resolve();
    const blast = el.firstChild;
    gsap.killTweensOf(blast);
    effects.foeSeal();
    sparks('#e0263a', 44, 0.9, true);
    return end(gsap.timeline()
      .to(blast, { y: '30vh', scale: 0.05, rotation: '+=540', filter: 'hue-rotate(140deg)', duration: 0.8, ease: 'power3.in' })
      .call(() => { shake(24); flash('#c4121f', 0.5, 0.6); }), el);
  },
  // Twisted strands of silk shoot in and burst into a sagging web over the mask
  yankWeb() {
    effects.foeRise({ src: 'acrobat' });
    document.querySelectorAll('.fx-silk').forEach((w) => w.remove());
    const cx = 800, cy = 380;
    const P = (x, y) => `${x.toFixed(0)} ${y.toFixed(0)}`;
    const path = (d, w, o, cls) => `<path class="${cls}" d="${d}" pathLength="1" stroke-width="${w}" opacity="${o}"/>`;
    const rope = ''; // cobweb only, no trailing strand
    // the splat: uneven spokes joined by drooping threads
    const spokes = Array.from({ length: 13 }, (_, n) => ({ a: (n / 13) * Math.PI * 2 + R(-0.18, 0.18), r: R(230, 440) }));
    const at = (s, f) => [cx + Math.cos(s.a) * s.r * f, cy + Math.sin(s.a) * s.r * f];
    let web = spokes.map((s) => path(`M${P(cx, cy)} Q${P(...at({ a: s.a + 0.09, r: s.r }, 0.5))} ${P(...at(s, 1))}`, R(2, 5), 0.85, 'splat')).join('');
    for (const f of [0.14, 0.25, 0.38, 0.53, 0.7, 0.87]) {
      spokes.forEach((s, n) => {
        const t = spokes[(n + 1) % spokes.length];
        const [x1, y1] = at(s, f * R(0.92, 1.08)), [x2, y2] = at(t, f * R(0.92, 1.08));
        web += path(`M${P(x1, y1)} Q${P(cx + ((x1 + x2) / 2 - cx) * 0.8, cy + ((y1 + y2) / 2 - cy) * 0.8 + R(0, 18))} ${P(x2, y2)}`, R(0.8, 2.2), R(0.4, 0.8), 'splat');
      });
    }
    const el = make('fx-silk', `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">${rope}${web}
      <circle class="knot" cx="${cx}" cy="${cy}" r="26"/></svg>`, false);
    gsap.set(el.querySelectorAll('path'), { strokeDasharray: 1, strokeDashoffset: 1 });
    gsap.timeline()
      .to(el.querySelectorAll('.splat'), { strokeDashoffset: 0, duration: 0.22, stagger: 0.002, ease: 'power3.out' })
      .fromTo(el.querySelector('.knot'), { opacity: 0 }, { opacity: 0.8, duration: 0.1 }, 0.2)
      .call(() => shake(18, 0.3), [], 0.2);
    return Promise.resolve();
  },
  webYank() {
    const el = $('.fx-silk');
    if (!el) return Promise.resolve();
    effects.foeSeal();
    return end(gsap.timeline()
      .to(el, { y: -25, duration: 0.12 })
      .call(() => { shake(30); flash('#c4121f', 0.35, 0.4); })
      .to(el, { y: '110vh', rotation: 16, opacity: 0, duration: 0.4, ease: 'power3.in' }), el);
  },
  // Each press: closer to the tree, the heart thuds harder, the dark closes in
  heartZoom({ done: n = 1, total = 6 } = {}) {
    let heart = $('.fx-heart');
    if (!heart) heart = make('fx-heart', '<i></i><b></b>', false);
    const [glow, dark] = heart.children;
    const k = n / total;
    shake(4 + 14 * k, 0.3);
    gsap.to('.foe', { scale: 1 + n * 0.12, duration: 0.3 });
    return done(gsap.timeline()
      .to(bg(), { scale: 1 + n * 0.14, duration: 0.18, ease: 'power3.out' }, 0)
      .fromTo(glow, { scale: 0.5 + k, opacity: 1 }, { scale: 1.3 + k * 2, opacity: 0.25 + 0.4 * k, duration: 0.55 }, 0)
      .to(dark, { opacity: k, duration: 0.3 }, 0)
      .to(bg(), { scale: 1 + n * 0.12, duration: 0.4 }, 0.18));
  },
  // Silence, the light goes out, the body crumbles, one glint of green
  huskCollapse() {
    $('.fx-heart')?.remove();
    gsap.to('.foe', { filter: 'grayscale(1) brightness(0.4)', scaleY: 0.2, y: '25%', opacity: 0, duration: 1.6, delay: 0.9 });
    const el = make('fx-white fx-dead', '', false);
    return done(gsap.timeline().fromTo(el, { opacity: 0 }, { opacity: 0.9, duration: 0.15 }).to({}, { duration: 0.9 }))
      .then(() => sparks('#8a7a5c', 60, 1.6))
      .then(() => flash('#4dff8a', 0.3))
      .then(() => { el.remove(); gsap.set(bg(), { clearProps: 'transform' }); });
  },
  lightning_strike: () => (document.body.classList.remove('mask-off'), Promise.all([bolts('#ffe9a0'), flash('#fff3c4', 0.4, 0.6)])),
  hit_confirm: () => Promise.all([shake(24), sparks('#ffc070', 26, 0.6)]),
  hit_miss: () => Promise.all([shake(36, 0.6), flash('#b01020', 0.6)]),
  sentinel_awaken: () => Promise.all([rings('#3f8a5f', 0.2, 2, 1.1), shake(10, 0.9)]),
  mask_crack: ({ final } = {}) => effects.crack().then(() => { if (final) document.body.classList.add('mask-off'); }).then(() => sparks('#c9a36a', 40)),
  crack() {
    const lines = Array.from({ length: 7 }, (_, i) => {
      let [x, y] = [72, 18];
      const a = i * 0.9;
      const pts = Array.from({ length: 6 }, () => `${(x += Math.cos(a) * R(4, 12))},${(y += Math.sin(a) * R(4, 12))}`);
      return `<polyline points="72,18 ${pts.join(' ')}" stroke="#ffd9a0"/>`;
    }).join('');
    const el = make('fx-bolts', `<svg viewBox="0 0 100 100" preserveAspectRatio="none">${lines}</svg>`);
    shake(22);
    return end(gsap.timeline().to(el, { opacity: 0, duration: 0.6 }, 0.2), el);
  },
  cannonFire: () => rings('#7fffd0', 0.1, 3, 1).then(() => Promise.all([flash('#eaffff', 1.2), shake(32, 1)])),
  invisibleShockwave: () => Promise.all([rings('#a9d8ff', 0.1, 3.2, 1.2, 4), shake(14, 1)]),
  tunnelVision() {
    const el = make('fx-tunnel', '', false);
    return end(gsap.timeline()
      .fromTo(el, { scale: 2.6, opacity: 0 }, { scale: 1, opacity: 1, duration: 3 })
      .to(el, { opacity: 0, duration: 0.5 }, '+=1'), el);
  },
  witchFreeze: () => (effects.foeRise({ src: 'hexer', keep: true, side: 24 }), gsap.delayedCall(3, () => $('.foe') && effects.foeSeal()), Promise.all([flash('#3fd07a', 1), sparks('#8dffc0', 40, 1.2, true)])),
  vaultPan: () => done(gsap.timeline()
    .fromTo(bg(), { scale: 1.6, xPercent: -18 }, { scale: 1.6, xPercent: 18, duration: 4, ease: 'sine.inOut' })
    .to(bg(), { scale: 1, xPercent: 0, duration: 1.2 })
    .set(bg(), { clearProps: 'transform' })),
  universesCollide() {
    const el = make('fx-worlds', many(2));
    const [a, b] = el.children;
    shake(16, 2.4);
    return end(gsap.timeline()
      .fromTo(a, { x: '-60vw' }, { x: 0, duration: 2.4, ease: 'power2.in' }, 0)
      .fromTo(b, { x: '60vw' }, { x: 0, duration: 2.4, ease: 'power2.in' }, 0)
      .to(el, { scale: 2, opacity: 0, duration: 0.5 }), el);
  },
  whiteout() {
    const el = make('fx-white', '', false);
    return end(gsap.timeline()
      .fromTo(el, { opacity: 0 }, { opacity: 1, duration: 1.2 })
      .to(el, { opacity: 0, duration: 1.2 }, '+=0.4'), el);
  },
  throneReveal: () => Promise.all([flash('#ffe6a8', 2.5), sparks('#ffe6a8', 40, 3)]),
  shrinkToCard() {
    const el = make('fx-card', '', false);
    return end(gsap.timeline()
      .fromTo(el, { scale: 5 }, { scale: 1, duration: 2.2, ease: 'power3.inOut' })
      .to(el, { opacity: 0, duration: 0.8 }, '+=1'), el);
  },
};

Object.assign(effects, finale({ effects, make, end, done, flash, shake, rings, sparks }));

export const fx = {
  play(name, options) {
    if (!effects[name]) { console.warn(`fx: "${name}" is not built`); return Promise.resolve(); }
    return effects[name](options);
  },
};

// Opponents belong to one scene: clear them on a change, and bring in the storm warrior
new MutationObserver(() => {
  document.querySelectorAll('.foe, .vault, .ep-art').forEach((f) => f.remove());
  const src = { clashThor: 'stormlord', finalThor: 'stormlord', fightSue: 'veil', worldHeart: 'keeper' }[document.body.dataset.sceneId];
  if (src) effects.foeRise({ src });
  if (src === 'keeper') gsap.killTweensOf('.foe img'); // he does not move
}).observe(document.body, { attributes: true, attributeFilter: ['data-scene-id'] });
