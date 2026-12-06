/* =========================================================
   Photo bubbles on both sides of the headline.
   Each bubble floats on its own slow path, reacts to the
   pointer by depth, and every few seconds one of them reveals
   a new photo through an expanding circle.
   ========================================================= */
(() => {
  'use strict';
  const left = document.getElementById('bubblesLeft');
  const right = document.getElementById('bubblesRight');
  const hero = document.getElementById('hero');
  if (!left || !right) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wideMq = matchMedia('(min-width: 1200px)');
  const phoneMq = matchMedia('(max-width: 699px)');

  const PHOTOS = [1, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18]
    .map((n) => `assets/img/bubbles/b${n}.jpg`);

  // size, x (from the text edge outward), y (from the text's middle), depth
  const LAYOUT = {
    right: {
      wide: [[118, 30, -10, 1], [78, 150, -60, 0.6], [60, 140, 62, 0.45], [40, 8, 74, 0.3]],
      narrow: [[64, 12, -12, 1], [40, 66, -52, 0.5]],
      phone: [[54, 14, -40, 1], [34, 6, 22, 0.5]],
    },
    left: {
      wide: [[104, 36, 14, 0.9], [70, 150, -48, 0.55], [56, 132, 70, 0.4], [38, 10, -64, 0.3]],
      narrow: [[58, 14, 10, 1], [38, 62, 46, 0.5]],
      phone: [[48, 18, -34, 1], [32, 4, 26, 0.5]],
    },
  };

  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pool = shuffle(PHOTOS.slice());
  const all = [];

  function make(container, side, i) {
    const b = document.createElement('div');
    b.className = 'bubble';
    b.innerHTML = '<div class="bubble__float"><span class="bubble__ring"></span><div class="bubble__img"><img alt="" decoding="async"></div></div>';
    const img = b.querySelector('img');
    img.src = pool.pop();
    container.appendChild(b);
    const o = {
      el: b, side, i,
      float: b.querySelector('.bubble__float'),
      box: b.querySelector('.bubble__img'),
      img,
      // each bubble gets its own slow Lissajous path
      ax: 5 + Math.random() * 6, ay: 7 + Math.random() * 7,
      fx: 0.00018 + Math.random() * 0.00016, fy: 0.00022 + Math.random() * 0.00018,
      ph: Math.random() * Math.PI * 2,
      depth: 1,
      busy: false,
    };
    all.push(o);
    return o;
  }
  for (let i = 0; i < 4; i++) { make(right, 'right', i); make(left, 'left', i); }

  function layout() {
    const mode = wideMq.matches ? 'wide' : phoneMq.matches ? 'phone' : 'narrow';
    all.forEach((o) => {
      const spec = LAYOUT[o.side][mode][o.i];
      o.el.classList.toggle('off', !spec);
      if (!spec) return;
      const [s, x, y, d] = spec;
      o.depth = d;
      o.el.style.setProperty('--s', s + 'px');
      o.el.style.setProperty('--x', x + 'px');
      o.el.style.setProperty('--y', y + 'px');
      // stagger: big ones first, alternating sides, after the headline reveal
      o.el.style.setProperty('--delay', (1.9 + o.i * 0.22 + (o.side === 'left' ? 0.11 : 0)).toFixed(2) + 's');
    });
  }
  layout();
  wideMq.addEventListener('change', layout);
  phoneMq.addEventListener('change', layout);

  if (reduced) return;

  /* ---------------- visibility ---------------- */
  let heroVisible = true;
  new IntersectionObserver(([en]) => {
    heroVisible = en.isIntersecting;
    if (heroVisible) loop();
  }).observe(hero);
  const active = () => heroVisible && !document.hidden;
  document.addEventListener('visibilitychange', () => { if (active()) loop(); });

  /* ---------------- idle float + pointer parallax ---------------- */
  let px = 0, py = 0, tx = 0, ty = 0;
  if (matchMedia('(hover: hover)').matches) {
    hero.addEventListener('pointermove', (e) => {
      tx = e.clientX / innerWidth - 0.5;
      ty = e.clientY / innerHeight - 0.5;
    });
    hero.addEventListener('pointerleave', () => { tx = 0; ty = 0; });
  }

  let running = false;
  function frame(now) {
    if (!active()) { running = false; return; }
    px += (tx - px) * 0.06;
    py += (ty - py) * 0.06;
    all.forEach((o) => {
      const x = Math.sin(now * o.fx + o.ph) * o.ax - px * 26 * o.depth;
      const y = Math.cos(now * o.fy + o.ph * 1.3) * o.ay - py * 20 * o.depth;
      const s = 1 + Math.sin(now * 0.0006 + o.ph) * 0.025;
      o.float.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${s.toFixed(4)})`;
    });
    requestAnimationFrame(frame);
  }
  function loop() {
    if (running || !active()) return;
    running = true;
    requestAnimationFrame(frame);
  }
  loop();

  /* ---------------- photo swaps ---------------- */
  const shown = () => all.map((o) => o.img.getAttribute('src'));
  function nextPhoto() {
    const seen = shown();
    if (!pool.length) pool.push(...shuffle(PHOTOS.slice()));
    let i = pool.length - 1;
    while (i > 0 && seen.includes(pool[i])) i--;
    if (seen.includes(pool[i])) { // pool ran low: refill and retry once
      pool.unshift(...shuffle(PHOTOS.filter((p) => !seen.includes(p) && !pool.includes(p))));
      i = pool.length - 1;
      while (i > 0 && seen.includes(pool[i])) i--;
    }
    return pool.splice(i, 1)[0];
  }

  async function swap(o) {
    o.busy = true;
    const src = nextPhoto();
    const next = new Image();
    next.alt = '';
    next.className = 'next';
    next.src = src;
    try { await next.decode(); } catch (e) { /* show anyway */ }
    o.box.appendChild(next);
    void next.offsetWidth;
    next.classList.add('reveal');
    o.el.classList.remove('flash');
    void o.el.offsetWidth;
    o.el.classList.add('flash');
    const old = o.img;
    pool.unshift(old.getAttribute('src')); // back to the bottom of the pile
    o.img = next;
    await new Promise((r) => setTimeout(r, 2100));
    next.classList.add('snap');
    next.classList.remove('next', 'reveal', 'snap');
    old.remove();
    o.el.classList.remove('flash');
    o.busy = false;
  }

  let turn = 0;
  async function cycle() {
    await new Promise((r) => setTimeout(r, 5200)); // let the entrance finish
    while (true) {
      await new Promise((r) => setTimeout(r, 3200));
      if (!active()) continue;
      const side = turn++ % 2 ? 'left' : 'right';
      const options = all.filter((o) => o.side === side && !o.busy && !o.el.classList.contains('off'));
      if (options.length) swap(options[(Math.random() * options.length) | 0]);
    }
  }
  cycle();
})();
