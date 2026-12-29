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

  portalShatter: () => Promise.all([rings('#ff9a30', 1.2, 0.2, 0.7), sparks('#ffb050', 36), shake()]),
  runeChains() {
    const el = make('fx-chains', many(4), false);
    return end(gsap.timeline()
      .fromTo(el.children, { scaleX: 0 }, { scaleX: 1, duration: 0.45, stagger: 0.1, ease: 'power4.in' })
      .call(() => shake(24))
      .to(el, { opacity: 0, duration: 0.4 }, '+=0.5'), el);
  },
  swallowPhoton: () => flash('#bfe4ff', 0.6).then(() => sparks('#e0263a', 30, 0.8, true)),
  yankWeb() {
    const el = make('fx-web', '', false);
    return end(gsap.timeline()
      .fromTo(el, { scaleY: 0 }, { scaleY: 1, duration: 0.18 })
      .call(() => shake(26, 0.3))
      .to(el, { y: '100vh', rotation: 12, duration: 0.35, ease: 'back.in(2)' }, '+=0.1'), el);
  },
  heartZoom({ done: n = 1, total = 6 } = {}) {
    flash('#3f8a5f', 0.6, 0.25 + 0.5 * n / total);
    return done(gsap.timeline()
      .to(bg(), { scale: 1 + n * 0.09, duration: 0.15, ease: 'power3.out' })
      .to(bg(), { scale: 1 + n * 0.07, duration: 0.35 }));
  },
  huskCollapse() {
    gsap.set(bg(), { clearProps: 'transform' });
    return sparks('#8a7a5c', 50, 1.3).then(() => flash('#4dff8a', 0.35));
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
  witchFreeze: () => Promise.all([flash('#3fd07a', 1), sparks('#8dffc0', 40, 1.2, true)]),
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

export const fx = {
  play(name, options) {
    if (!effects[name]) { console.warn(`fx: "${name}" is not built`); return Promise.resolve(); }
    return effects[name](options);
  },
};
