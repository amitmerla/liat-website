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

  // size, x (from the text edge outward; negative = tucked under the
  // headline's edge, beside the shorter subtitle), y (from the headline's
  // middle), depth. "wide" is scaled to the room each side of the headline.
  const LAYOUT = {
    right: {
      wide: [[150, -92, 132, 1], [100, 22, -36, 0.7], [72, 104, 72, 0.5], [50, 64, 190, 0.35]],
      narrow: [[96, 0, 0, 1], [70, 0, 0, 0.5]], // a centered row under the headline
      phone: [[74, 0, 0, 1], [54, 0, 0, 0.5]],
    },
    left: {
      wide: [[140, -86, 124, 0.95], [92, 26, -30, 0.65], [66, 110, 64, 0.45], [46, 56, 182, 0.3]],
      narrow: [[96, 0, 0, 1], [70, 0, 0, 0.5]],
      phone: [[74, 0, 0, 1], [54, 0, 0, 0.5]],
    },
  };
  const WIDE_REACH = 180; // furthest a "wide" bubble reaches past the headline at scale 1
  const title = document.querySelector('.hero__title');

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
    // room between the headline and the screen edge decides the scale
    const room = title.getBoundingClientRect().left - 20;
    const k = mode === 'wide' ? Math.max(0.75, Math.min(1.3, room / WIDE_REACH)) : 1;
    all.forEach((o) => {
      const spec = LAYOUT[o.side][mode][o.i];
      o.el.classList.toggle('off', !spec);
      if (!spec) return;
      const [s, x, y, d] = spec.map((v, j) => (j < 3 ? Math.round(v * k) : v));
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
  let rt = 0;
  addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(layout, 150); });

  /* =========================================================
     Click a bubble: it lifts out and blooms into a large photo.
     ========================================================= */
  const FULL = (src) => src.replace('bubbles/', 'bubbles/full/');
  const SPRING = 'cubic-bezier(.3,1.25,.4,1)';
  const SMOOTH = 'cubic-bezier(.22,1,.36,1)';
  let viewerOpen = false;

  const view = document.createElement('div');
  view.className = 'bview';
  view.setAttribute('role', 'dialog');
  view.setAttribute('aria-modal', 'true');
  view.setAttribute('aria-label', 'תמונה מוגדלת');
  view.innerHTML =
    '<div class="bview__backdrop"></div>' +
    '<figure class="bview__photo"><img alt=""></figure>' +
    '<button class="bview__btn bview__close" type="button" aria-label="סגירה"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>' +
    '<button class="bview__btn bview__nav bview__nav--prev" type="button" aria-label="התמונה הקודמת"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button>' +
    '<button class="bview__btn bview__nav bview__nav--next" type="button" aria-label="התמונה הבאה"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>' +
    '<div class="bview__count" aria-live="polite"></div>';
  document.body.appendChild(view);
  const backdrop = view.querySelector('.bview__backdrop');
  const fig = view.querySelector('.bview__photo');
  const count = view.querySelector('.bview__count');
  const closeBtn = view.querySelector('.bview__close');

  let cur = null;     // the bubble we came from
  let idx = 0;        // index in PHOTOS of the photo on show
  let lastFocus = null;

  const loadFull = (src) => {
    const im = new Image();
    im.alt = '';
    im.src = FULL(src);
    return im.decode().then(() => im, () => im);
  };

  function targetRect(im) {
    const ar = im && im.naturalWidth ? im.naturalWidth / im.naturalHeight : 4 / 3;
    const narrow = innerWidth < 700;
    const maxW = Math.min(innerWidth * (narrow ? 0.94 : 0.84), 1180);
    const maxH = innerHeight * (narrow ? 0.66 : 0.8);
    let w = maxW, h = w / ar;
    if (h > maxH) { h = maxH; w = h * ar; }
    return { l: (innerWidth - w) / 2, t: (innerHeight - h) / 2, w, h };
  }
  function place(r) {
    Object.assign(fig.style, { left: r.l + 'px', top: r.t + 'px', width: r.w + 'px', height: r.h + 'px' });
  }
  function bubbleGeom(o) {
    const b = o.box.getBoundingClientRect();
    return { d: b.width, x: b.left + b.width / 2, y: b.top + b.height / 2 };
  }
  function fromBubble(r, g) { // transform + clip that make the big frame look exactly like the bubble
    const m = Math.min(r.w, r.h);
    return {
      transform: `translate(${g.x - (r.l + r.w / 2)}px, ${g.y - (r.t + r.h / 2)}px) scale(${g.d / m})`,
      clipPath: `circle(${m / 2}px at 50% 50%)`,
    };
  }

  function shockwave(g) {
    [0, 160].forEach((delay, k) => {
      const ring = document.createElement('span');
      ring.className = 'bview__shock';
      Object.assign(ring.style, { left: g.x - g.d / 2 + 'px', top: g.y - g.d / 2 + 'px', width: g.d + 'px', height: g.d + 'px' });
      view.appendChild(ring);
      ring.animate(
        [{ transform: 'scale(1) rotate(0deg)', opacity: 1 }, { transform: `scale(${k ? 5 : 3.2}) rotate(140deg)`, opacity: 0 }],
        { duration: 1100, delay, easing: SMOOTH, fill: 'both' }
      ).finished.then(() => ring.remove());
    });
  }

  function setCount() { count.textContent = `${idx + 1} / ${PHOTOS.length}`; }

  async function openFrom(o) {
    if (viewerOpen) return;
    viewerOpen = true;
    cur = o;
    lastFocus = document.activeElement;
    const src = o.img.getAttribute('src');
    idx = Math.max(0, PHOTOS.indexOf(src));
    const g = bubbleGeom(o);

    setCount();
    // show the bubble's own photo at once, swap in the sharp one when ready
    const thumb = fig.querySelector('img');
    thumb.src = src;
    const full = await Promise.race([loadFull(src), new Promise((r) => setTimeout(() => r(null), 450))]);
    const r = targetRect(full || { naturalWidth: 4, naturalHeight: 3 });
    place(r);
    view.classList.add('open');
    document.documentElement.classList.add('bview-lock');
    o.el.classList.add('lifted');
    if (full) fig.replaceChildren(full);
    else loadFull(src).then((im) => { if (viewerOpen && PHOTOS[idx] === src) fig.replaceChildren(im); });

    const start = fromBubble(r, g);
    if (reduced) {
      backdrop.animate({ opacity: [0, 1] }, { duration: 200, fill: 'both' });
      fig.animate({ opacity: [0, 1] }, { duration: 200, fill: 'both' });
      fig.classList.add('settled');
    } else {
      backdrop.animate({ opacity: [0, 1] }, { duration: 600, easing: SMOOTH, fill: 'both' });
      fig.animate({ transform: [start.transform, 'none'] }, { duration: 950, easing: SPRING, fill: 'both' });
      fig.animate(
        { clipPath: [start.clipPath, `circle(${Math.hypot(r.w, r.h) / 2 + 2}px at 50% 50%)`] },
        { duration: 1000, easing: SMOOTH, fill: 'backwards' }
      ).finished.then(() => { if (viewerOpen) fig.classList.add('settled'); }, () => {});
      fig.firstElementChild.animate(
        [{ transform: 'scale(1.35)', filter: 'saturate(1.4) brightness(1.1)' }, { transform: 'scale(1)', filter: 'none' }],
        { duration: 1400, easing: SMOOTH }
      );
      shockwave(g);
    }
    setTimeout(() => { view.classList.add('ready'); closeBtn.focus({ preventScroll: true }); }, reduced ? 0 : 420);
  }

  async function close() {
    if (!viewerOpen || view.classList.contains('closing')) return;
    view.classList.add('closing');
    view.classList.remove('ready');
    fig.classList.remove('settled');
    const r = fig.getBoundingClientRect();
    const rect = { l: r.left, t: r.top, w: r.width, h: r.height };
    const same = cur && PHOTOS[idx] === cur.img.getAttribute('src');
    fig.getAnimations().forEach((a) => a.cancel());
    place(rect);
    let anim;
    if (reduced) {
      anim = fig.animate({ opacity: [1, 0] }, { duration: 200, fill: 'both' });
    } else if (same) { // fly back into the bubble it came from
      const end = fromBubble(rect, bubbleGeom(cur));
      anim = fig.animate(
        [{ transform: 'none', clipPath: `circle(${Math.hypot(rect.w, rect.h) / 2 + 2}px at 50% 50%)` }, end],
        { duration: 700, easing: 'cubic-bezier(.6,0,.2,1)', fill: 'both' }
      );
    } else { // a different photo: dissolve away
      anim = fig.animate(
        [{ transform: 'none', opacity: 1, filter: 'blur(0)' }, { transform: 'scale(.86)', opacity: 0, filter: 'blur(10px)' }],
        { duration: 520, easing: SMOOTH, fill: 'both' }
      );
    }
    backdrop.animate({ opacity: [1, 0] }, { duration: reduced ? 200 : 650, easing: SMOOTH, fill: 'both' });
    await anim.finished.catch(() => {});
    if (cur) cur.el.classList.remove('lifted');
    view.classList.remove('open', 'closing');
    document.documentElement.classList.remove('bview-lock');
    fig.getAnimations().forEach((a) => a.cancel());
    backdrop.getAnimations().forEach((a) => a.cancel());
    viewerOpen = false;
    cur = null;
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }

  let navBusy = false;
  async function go(step) {
    if (!viewerOpen || navBusy || view.classList.contains('closing')) return;
    navBusy = true;
    idx = (idx + step + PHOTOS.length) % PHOTOS.length;
    setCount();
    const im = await loadFull(PHOTOS[idx]);
    const r = targetRect(im);
    const old = fig.firstElementChild;
    fig.getAnimations().forEach((a) => { a.commitStyles && a.commitStyles(); a.cancel(); });
    fig.style.clipPath = 'none';
    fig.style.transform = 'none';
    // frame morphs to the new photo's shape while the photo opens from the side we're heading to
    const from = fig.getBoundingClientRect();
    place(r);
    fig.appendChild(im);
    const dir = step > 0 ? 'left' : 'right'; // RTL: "next" lies to the left
    if (!reduced) {
      fig.animate(
        { left: [from.left + 'px', r.l + 'px'], top: [from.top + 'px', r.t + 'px'], width: [from.width + 'px', r.w + 'px'], height: [from.height + 'px', r.h + 'px'] },
        { duration: 700, easing: SMOOTH }
      );
      im.animate(
        [{ clipPath: `circle(0% at ${dir === 'left' ? '0%' : '100%'} 50%)`, transform: 'scale(1.2)' }, { clipPath: `circle(150% at ${dir === 'left' ? '0%' : '100%'} 50%)`, transform: 'scale(1)' }],
        { duration: 900, easing: SMOOTH }
      );
      if (old) old.animate([{ transform: 'scale(1)', filter: 'brightness(1)' }, { transform: 'scale(.92)', filter: 'brightness(.5)' }], { duration: 900, easing: SMOOTH, fill: 'forwards' });
      await new Promise((res) => setTimeout(res, 900));
    }
    if (old && old !== im) old.remove();
    navBusy = false;
  }

  view.querySelector('.bview__nav--next').addEventListener('click', () => go(1));
  view.querySelector('.bview__nav--prev').addEventListener('click', () => go(-1));
  closeBtn.addEventListener('click', close);
  backdrop.addEventListener('click', close);
  addEventListener('keydown', (e) => {
    if (!viewerOpen) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowLeft') go(1);   // RTL
    else if (e.key === 'ArrowRight') go(-1);
    else if (e.key === 'Tab') { // keep focus inside the viewer
      const f = [...view.querySelectorAll('button')];
      const i = f.indexOf(document.activeElement);
      e.preventDefault();
      f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
    }
  });
  let sx = null;
  fig.addEventListener('pointerdown', (e) => { sx = e.clientX; });
  fig.addEventListener('pointerup', (e) => {
    if (sx === null) return;
    const dx = e.clientX - sx;
    sx = null;
    if (Math.abs(dx) > 40) go(dx > 0 ? 1 : -1); // RTL: swipe right for the next photo
  });
  addEventListener('resize', () => { if (viewerOpen && !navBusy) place(targetRect(fig.firstElementChild)); });

  all.forEach((o) => {
    o.el.addEventListener('click', () => openFrom(o));
    o.el.addEventListener('pointerenter', () => { new Image().src = FULL(o.img.getAttribute('src')); }, { once: true });
  });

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
    const amp = wideMq.matches ? 1 : 0.3; // in the centered row: a gentle bob that keeps the line tidy
    all.forEach((o) => {
      const x = Math.sin(now * o.fx + o.ph) * o.ax * amp - px * 26 * o.depth;
      const y = Math.cos(now * o.fy + o.ph * 1.3) * o.ay * amp - py * 20 * o.depth;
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
      if (!active() || viewerOpen) continue;
      const side = turn++ % 2 ? 'left' : 'right';
      const options = all.filter((o) => o.side === side && !o.busy && !o.el.classList.contains('off'));
      if (options.length) swap(options[(Math.random() * options.length) | 0]);
    }
  }
  cycle();
})();
