// Acts III and IV: replaces the quick placeholder effects with layered ones.
export function finale({ effects, make, end, done, flash, shake, rings, sparks }) {
  const R = (a, b) => gsap.utils.random(a, b);
  const many = (n) => '<i></i>'.repeat(n);

  // jagged bolt with side branches, in a 1600x900 box
  const bolt = (x, y, tx, ty, color, w) => {
    const pts = Array.from({ length: 11 }, (_, i) => {
      const k = i / 10, j = i && i < 10 ? R(-55, 55) : 0;
      return [x + (tx - x) * k + j, y + (ty - y) * k + j * 0.3];
    });
    const line = (p, sw) => `<polyline points="${p.join(' ')}" stroke="${color}" stroke-width="${sw}"/>`;
    const branches = [3, 6].map((i) => line([pts[i], [pts[i][0] + R(-90, 90), pts[i][1] + R(40, 120)], [pts[i][0] + R(-180, 180), pts[i][1] + R(120, 240)]], w / 3)).join('');
    return line(pts, w) + line(pts, w / 3).replace(color, '#fff') + branches;
  };
  const storm = () => {
    const blue = document.body.dataset.sceneId === 'clashThor';
    const color = blue ? '#4db8ff' : '#ffd35a';
    const el = make('fx-storm', `<svg viewBox="0 0 1600 900" preserveAspectRatio="none">${
      [0, 1, 2].map(() => `<g>${bolt(R(100, 1500), -20, R(500, 1100), R(500, 800), color, 12)}</g>`).join('')}</svg>`);
    el.firstChild.style.filter = `drop-shadow(0 0 14px ${blue ? '#1e8fff' : '#ffc940'})`;
    return end(gsap.timeline()
      .fromTo(el.querySelectorAll('g'), { opacity: 0 }, { opacity: 1, duration: 0.05, stagger: 0.18, repeat: 3, yoyo: true })
      .to(el, { opacity: 0, duration: 0.3 }), el);
  };

  // rising motes of light
  const embers = (color, n = 40, d = 2) => {
    const el = make('fx-embers', many(n));
    el.style.setProperty('--c', color);
    return end(gsap.timeline().fromTo(el.children,
      { x: () => R(0, window.innerWidth), y: () => window.innerHeight + 20, scale: () => R(0.4, 1.6), opacity: 1 },
      { y: () => R(0, window.innerHeight * 0.6), x: '+=random(-80, 80)', opacity: 0, duration: d, stagger: d / n / 2, ease: 'power1.out' }), el);
  };

  // epilogue art lives in the UI layer, behind the text cards
  const art = (cls, html) => {
    document.querySelectorAll('.ep-art').forEach((n) => n.remove());
    const el = document.createElement('div');
    el.className = `ep-art ${cls}`;
    el.innerHTML = html;
    (document.getElementById('layer-ui') || document.body).prepend(el);
    return el;
  };

  return {
    // chains snap shut around him, then break like glass
    sealShatter() {
      const el = make('fx-seal', many(3), false);
      const links = el.children;
      gsap.set(links, { rotation: (n) => [14, -14, 0][n], y: (n) => [-60, 60, 0][n] });
      return end(gsap.timeline()
        .fromTo(links, { scaleX: 2.2, opacity: 0 }, { scaleX: 1, opacity: 1, duration: 0.35, stagger: 0.08, ease: 'power3.in' })
        .call(() => { shake(30); flash('#4dff8a', 0.5, 0.7); sparks('#8dffc0', 60, 1); }, [], '+=0.4')
        .to(links, { y: () => R(-500, 500), rotation: () => R(-90, 90), opacity: 0, duration: 0.5, ease: 'power2.out' }), el);
    },
    chaosScatter: () => (shake(18, 0.4), Promise.all([flash('#e0263a', 0.5, 0.7), sparks('#ff4a5a', 60, 1), rings('#c4121f', 0.2, 1.8, 0.6, 2)])),
    // emerald chains haul someone off into the dark
    dragChains() {
      const el = make('fx-seal fx-drag', many(2), false);
      gsap.set(el.children, { rotation: (n) => [8, -8][n] });
      return end(gsap.timeline()
        .fromTo(el.children, { x: '100vw' }, { x: 0, duration: 0.45, stagger: 0.15, ease: 'power3.in' })
        .call(() => { shake(20); flash('#2f9a62', 0.6, 0.6); })
        .to(el.children, { x: '130vw', duration: 0.9, ease: 'power2.in' }, '+=0.6'), el);
    },
    // a gold strike glances off a green ward
    thorParry() {
      gsap.fromTo('.foe-body', { scale: 1.18, x: -30 }, { scale: 1, x: 0, duration: 0.4 });
      return Promise.all([shake(22, 0.35), flash('#ffd35a', 0.3, 0.5), rings('#3f8a5f', 0.2, 1.6, 0.5, 2), sparks('#ffe9a0', 24, 0.5)]);
    },
    thorCounter() {
      gsap.fromTo('.foe-body', { x: 60, skewX: -8 }, { x: 0, skewX: 0, duration: 0.5, ease: 'back.out(3)' });
      return Promise.all([shake(28, 0.4), flash('#4dff8a', 0.35, 0.55), sparks('#8dffc0', 36, 0.6)]);
    },
    // wraiths climb out of the floor and pile onto him until swarmBurst
    swarm() {
      document.querySelector('.fx-swarm')?.remove();
      const el = make('fx-swarm', many(28), false);
      shake(16, 1);
      return done(gsap.timeline().fromTo(el.children,
        { x: () => R(-55, 55) + 'vw', y: '65vh', scale: () => R(0.5, 1), opacity: 0 },
        { x: () => R(-14, 14) + 'vw', y: () => R(-12, 22) + 'vh', scale: () => R(0.8, 1.6), rotation: () => R(-35, 35), opacity: 0.95, duration: 1.1, stagger: 0.05, ease: 'power2.out' }));
    },
    swarmBurst() {
      const el = document.querySelector('.fx-swarm');
      if (!el) return Promise.resolve();
      gsap.killTweensOf(el.children);
      sparks('#ffd35a', 60, 1.2);
      return end(gsap.timeline().to(el.children,
        { x: () => R(-80, 80) + 'vw', y: () => R(-80, 60) + 'vh', scale: 0.2, opacity: 0, duration: 0.8, ease: 'power3.out' }), el);
    },
    // a lance of green magic from below, through the opponent
    doomBeam() {
      const el = make('fx-beam', '<i></i><b></b>');
      const [beam, hit] = el.children;
      shake(34, 1.1);
      gsap.to('.foe-body', { x: 14, duration: 0.06, repeat: 17, yoyo: true });
      return end(gsap.timeline()
        .fromTo(beam, { scaleY: 0 }, { scaleY: 1, duration: 0.18, ease: 'power4.in' })
        .fromTo(hit, { scale: 0 }, { scale: 2, duration: 0.3 })
        .call(() => { flash('#baffd6', 0.7, 0.9); sparks('#8dffc0', 40, 0.9); })
        .to(el, { opacity: 0, duration: 0.5 }, '+=0.4'), el);
    },

    lightning_strike() {
      document.body.classList.remove('mask-off');
      gsap.fromTo('.foe-body', { scale: 1 }, { scale: 1.12, duration: 0.15, repeat: 1, yoyo: true });
      shake(24, 0.6);
      return Promise.all([storm(), flash(document.body.dataset.sceneId === 'clashThor' ? '#bfe4ff' : '#fff3c4', 0.5, 0.6)]);
    },

    sentinel_awaken: () => (shake(12, 1.2), Promise.all([rings('#3f8a5f', 0.2, 2.4, 1.4, 4), embers('#6dffa6', 60, 2.2)])),

    // two beams charge, converge on the horizon, then everything goes white
    cannonFire() {
      const el = make('fx-cannon', '<i></i><i></i><b></b>');
      const beams = el.querySelectorAll('i'), core = el.querySelector('b');
      gsap.set(beams, { rotation: (n) => (n ? -145 : -35), scaleX: 0 });
      sparks('#8dffe0', 40, 1.1, true);
      return end(gsap.timeline()
        .fromTo(core, { scale: 0 }, { scale: 0.4, duration: 1 })
        .to(beams, { scaleX: 1, duration: 0.25, ease: 'power4.in' })
        .call(() => { shake(40, 1.2); rings('#7fffd0', 0.1, 3, 1); })
        .to(core, { scale: 6, duration: 1, ease: 'power2.in' })
        .call(() => flash('#eaffff', 1.4, 1))
        .to(el, { opacity: 0, duration: 0.5 }), el);
    },

    // an unseen force: soft rings swell outward while the view sways once
    invisibleShockwave() {
      const el = make('fx-force', many(3), false);
      gsap.fromTo('#stage', { x: -10 }, { x: 0, duration: 1.2, ease: 'elastic.out(1, 0.35)' });
      gsap.to('.foe-body', { scale: 1.07, duration: 0.6, repeat: 1, yoyo: true, ease: 'sine.inOut' });
      return end(gsap.timeline().fromTo(el.children,
        { scale: 0.2, opacity: 0 },
        { keyframes: { '0%': { scale: 0.2, opacity: 0 }, '25%': { opacity: 0.9 }, '100%': { scale: 3, opacity: 0 } }, duration: 1.8, stagger: 0.35, ease: 'sine.out' }), el);
    },

    // vision closes in steadily, breathing in long slow waves
    tunnelVision() {
      const el = make('fx-tunnel', '', false);
      const tl = gsap.timeline().fromTo(el, { scale: 2.6, opacity: 0 }, { scale: 1.3, opacity: 1, duration: 1.6, ease: 'sine.inOut' });
      for (let i = 1; i <= 3; i++) {
        tl.to(el, { scale: 1.3 - i * 0.1, duration: 0.7, ease: 'sine.inOut' }).to(el, { scale: 1.36 - i * 0.1, duration: 0.6, ease: 'sine.inOut' });
      }
      return end(tl.to(el, { opacity: 0, scale: 1.8, duration: 0.9, ease: 'sine.inOut' }), el);
    },

    // Doom calls her: Wanda returns in crimson, strikes, and Sue is sealed with no dead air
    witchFreeze() {
      const target = document.querySelector('.foe-body');
      flash('#c4121f', 0.6, 0.6);
      rings('#e0263a', 0.2, 2, 0.9, 3);
      effects.foeRise({ src: 'witch', keep: true, side: 24 });
      gsap.delayedCall(0.6, () => {
        if (!target?.isConnected) return;
        sparks('#ff4a5a', 40, 0.8);
        shake(16, 0.35);
        gsap.to(target, { filter: 'sepia(1) hue-rotate(75deg) saturate(2)', scale: 0.2, opacity: 0, duration: 0.9, delay: 0.3, ease: 'power2.in' });
      });
      return new Promise((resolve) => window.setTimeout(resolve, 1800));
    },

    // the storm warrior breaks apart from the head down into drifting gold dust
    goldDust() {
      const img = document.querySelector('.foe-body img');
      if (!img || !img.complete) return Promise.resolve();
      gsap.killTweensOf([img, img.parentElement]);
      const box = img.getBoundingClientRect(), stage = document.getElementById('stage').getBoundingClientRect();
      const W = 150, H = Math.round(W * box.height / box.width);
      const probe = Object.assign(document.createElement('canvas'), { width: W, height: H }).getContext('2d');
      probe.drawImage(img, 0, 0, W, H);
      const data = probe.getImageData(0, 0, W, H).data;
      const dust = [];
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        if (data[(y * W + x) * 4 + 3] < 120 || Math.random() > 0.5) continue;
        dust.push({ x: box.left - stage.left + (x / W) * box.width, y: box.top - stage.top + (y / H) * box.height,
          born: (y / H) * 2.2 + Math.random() * 0.3, vx: 20 + Math.random() * 110, vy: -15 - Math.random() * 80,
          r: 1 + Math.random() * 2.5, c: ['#ffd35a', '#ffe9a0', '#e8a92a'][x % 3] });
      }
      const canvas = Object.assign(document.createElement('canvas'), { className: 'fx-dust', width: stage.width, height: stage.height });
      document.getElementById('stage').appendChild(canvas);
      const g = canvas.getContext('2d');
      return new Promise((resolve) => {
        const start = performance.now();
        const frame = (now) => {
          const t = (now - start) / 1000, cut = Math.min(100, (t / 2.2) * 100);
          img.style.maskImage = img.style.webkitMaskImage = `linear-gradient(transparent ${cut}%, #000 ${cut + 9}%, #000 ${Math.max(75, cut + 9)}%, transparent ${Math.max(100, cut + 10)}%)`;
          if (cut === 100) img.style.visibility = 'hidden';
          g.clearRect(0, 0, canvas.width, canvas.height);
          for (const d of dust) {
            const age = t - d.born;
            if (age < 0 || age > 1.8) continue;
            g.globalAlpha = 1 - age / 1.8;
            g.fillStyle = d.c;
            g.fillRect(d.x + d.vx * age * age + Math.sin(age * 5 + d.r * 4) * 6, d.y + d.vy * age, d.r, d.r);
          }
          if (t < 4.4 && canvas.isConnected) return requestAnimationFrame(frame);
          canvas.remove();
          img.closest('.foe')?.remove();
          resolve();
        };
        requestAnimationFrame(frame);
      });
    },

    mask_crack({ final } = {}) {
      shake(40, 0.7);
      flash('#ffe9b0', 0.6, 0.8);
      if (!final) return sparks('#c9a36a', 40);
      const el = make('fx-shards', many(14), false);
      document.body.classList.add('mask-off');
      return end(gsap.timeline().fromTo(el.children,
        { x: () => R(-35, 35) + 'vw', y: () => R(-25, 20) + 'vh', rotation: () => R(0, 360), scale: () => R(0.5, 1.8) },
        { x: '+=random(-200, 200)', y: '110vh', rotation: '+=random(-360, 360)', duration: 1.4, ease: 'power2.in', stagger: 0.02 }), el);
    },

    // slow pan across the captives; they stay until the scene changes
    vaultPan() {
      document.querySelector('.vault')?.remove();
      const el = document.createElement('div');
      el.className = 'vault';
      el.innerHTML = ['witch', 'warden', 'colossus', 'knight', 'acrobat', 'veil']
        .map((n) => `<figure><img src="assets/img/${n}.png" alt=""></figure>`).join('');
      document.querySelector('#stage').appendChild(el);
      gsap.to(el.querySelectorAll('img'), { y: -12, duration: 2, repeat: -1, yoyo: true, ease: 'sine.inOut', stagger: 0.3 });
      return done(gsap.timeline()
        .fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.8 })
        .fromTo(el.querySelector('img'), { yPercent: -110 }, { yPercent: 0, duration: 1.4, ease: 'power2.out' }, 0.3)
        .fromTo(el, { xPercent: 0, scale: 1.8, transformOrigin: '0 60%' }, { xPercent: -80, duration: 4, ease: 'sine.inOut' }, 0)
        .to(el, { xPercent: 0, scale: 1, duration: 1.4, ease: 'power2.inOut' }));
    },

    universesCollide() {
      const el = make('fx-worlds', many(2));
      const [a, b] = el.children;
      shake(16, 2.4);
      embers('#ffd0a0', 50, 3);
      return end(gsap.timeline()
        .fromTo(a, { x: '-60vw', rotation: 0 }, { x: 0, rotation: 90, duration: 2.4, ease: 'power2.in' }, 0)
        .fromTo(b, { x: '60vw', rotation: 0 }, { x: 0, rotation: -90, duration: 2.4, ease: 'power2.in' }, 0)
        .call(() => { flash('#fff', 0.8, 1); rings('#fff0d0', 0.2, 4, 1.2); shake(40, 0.9); })
        .to(el, { scale: 2.5, opacity: 0, duration: 0.8 }), el);
    },

    // Loki opens his eyes to the joke: crossfade to the smiling art as he speaks
    lokiSmile() {
      const smile = document.querySelector('.ep-smile');
      if (!smile?.naturalWidth) return Promise.resolve(); // keeps the calm face if the file is missing
      smile.classList.add('is-on');
      smile.previousElementSibling.classList.add('is-off');
      return Promise.resolve();
    },

    // Battleworld: an empty throne under turning rays. Add assets/img/emperor.png to seat a figure on it.
    throneReveal() {
      const el = art('ep-throne', '<div class="ep-rays"></div><div class="ep-seat"></div><img src="assets/img/emperor.png" alt="" onload="this.parentElement.classList.add(&quot;has-art&quot;)" onerror="this.remove()"><div class="ep-steps"><i></i><i></i><i></i></div>');
      gsap.to(el.querySelector('.ep-rays'), { rotation: 360, duration: 90, repeat: -1, ease: 'none' });
      gsap.from(el.querySelectorAll('.ep-seat, .ep-steps i'), { y: 60, opacity: 0, duration: 1.4, stagger: 0.15, delay: 0.8 });
      return Promise.resolve(); // #stage effects would be hidden under the solid epilogue backdrop
    },

    // End of Time: the throne shrinks until it rests between Loki's hands, wrapped in green energy
    shrinkToCard() {
      const el = art('ep-void', '<div class="ep-tree"></div><img class="ep-loki" src="assets/img/keeper.png" alt=""><img class="ep-loki ep-smile" src="assets/img/keeper-smile.png" alt="" onerror="this.remove()"><div class="ep-mini"><i class="aura"></i><div class="ep-realm"><div class="ep-seat"></div><img src="assets/img/emperor.png" alt="" onload="this.parentElement.classList.add(&quot;has-art&quot;)" onerror="this.remove()"></div><i></i><i></i></div>');
      const mini = el.querySelector('.ep-mini');
      const size = Math.min(window.innerWidth, window.innerHeight) * 0.18;
      gsap.to(mini.querySelectorAll('i'), { rotation: (n) => (n ? -360 : 360), duration: 4, repeat: -1, ease: 'none' });
      return done(gsap.timeline()
        .fromTo(mini, { xPercent: -50, yPercent: -50, width: '100%', height: '100%', top: '50%' },
          { width: size, height: size, top: '66%', duration: 4.5, ease: 'power2.inOut' })
        .fromTo(mini.querySelector('.ep-realm'), { '--edge': '180%' }, { '--edge': '104%', duration: 4, ease: 'power1.inOut' }, 0.3)
        .call(() => mini.classList.add('is-orb'), [], 1.8)
        .from(mini.querySelectorAll('i'), { opacity: 0, duration: 2 }, 1.5)
        .from(el.querySelector('.ep-tree'), { opacity: 0, duration: 2.5 }, 1.5)
        .from(el.querySelector('.ep-loki'), { opacity: 0, duration: 2.5 }, 2)
        .call(() => gsap.to(mini, { y: -8, duration: 1.4, repeat: -1, yoyo: true, ease: 'sine.inOut' })));
    },

  };
}
