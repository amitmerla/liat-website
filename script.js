/* =========================================================
   אמנותי · ליאת פלד — interactions & animations
   ========================================================= */
(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = {
    inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
    out: (t) => 1 - Math.pow(1 - t, 3),
    in: (t) => t * t,
    slide: (t) => Math.pow(t, 1.7),
  };

  /* ---------------- Theme (dark mode on/off) ---------------- */
  const toggle = $('#themeToggle');
  const metaThemes = $$('meta[name="theme-color"]');

  function applyTheme(t, persist) {
    root.dataset.theme = t;
    toggle.setAttribute('aria-checked', String(t === 'dark'));
    toggle.setAttribute('aria-label', t === 'dark' ? 'מעבר למצב בהיר' : 'מעבר למצב כהה');
    metaThemes.forEach((m) => m.setAttribute('content', t === 'dark' ? '#000000' : '#ffffff'));
    if (persist) {
      try { localStorage.setItem('theme', t); } catch (e) { /* private mode */ }
    }
  }
  applyTheme(root.dataset.theme || 'light', false);

  toggle.addEventListener('click', () => {
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    if (!document.startViewTransition || reduced) return applyTheme(next, true);

    const r = toggle.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));

    root.classList.add('vt');
    const vt = document.startViewTransition(() => applyTheme(next, true));
    vt.ready.then(() => {
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${end}px at ${x}px ${y}px)`] },
        { duration: 750, easing: 'cubic-bezier(.65,0,.35,1)', pseudoElement: '::view-transition-new(root)' }
      );
    });
    vt.finished.finally(() => root.classList.remove('vt'));
  });

  // Follow the OS setting until the visitor picks one themselves
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
    let saved = null;
    try { saved = localStorage.getItem('theme'); } catch (err) {}
    if (!saved) applyTheme(e.matches ? 'dark' : 'light', false);
  });

  /* ---------------- Nav ---------------- */
  const nav = $('#nav');
  const burger = $('#burger');
  burger.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    burger.setAttribute('aria-expanded', String(open));
  });
  $$('#sheet a').forEach((a) =>
    a.addEventListener('click', () => {
      nav.classList.remove('open');
      burger.setAttribute('aria-expanded', 'false');
    })
  );

  // Active link highlighting
  const links = $$('.nav__links a');
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        links.forEach((l) => l.classList.toggle('active', l.getAttribute('href') === '#' + en.target.id));
      });
    },
    { rootMargin: '-45% 0px -50% 0px' }
  );
  ['about', 'projects', 'process', 'm21', 'contact'].forEach((id) => io.observe(document.getElementById(id)));

  /* ---------------- Scroll reveal ---------------- */
  // stagger siblings
  const groups = new Map();
  $$('.reveal').forEach((el) => {
    const p = el.parentElement;
    const i = groups.get(p) || 0;
    el.style.setProperty('--d', `${i * 0.09}s`);
    groups.set(p, i + 1);
  });
  const rio = new IntersectionObserver(
    (entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          en.target.classList.add('in');
          rio.unobserve(en.target);
        }
      });
    },
    { threshold: 0.15, rootMargin: '0px 0px -8% 0px' }
  );
  $$('.reveal').forEach((el) => rio.observe(el));

  /* ---------------- Magic text: split into words ---------------- */
  const magic = $('#magicText');
  const words = magic.textContent.trim().split(/\s+/);
  magic.innerHTML = words
    .map((w, i) => `<span class="w${i >= 6 && i <= 10 ? ' hl' : ''}">${w}</span>`)
    .join(' ');
  const wordEls = $$('.w', magic);

  /* ---------------- Scroll-driven effects ---------------- */
  const heroWrap = $('#heroLogoWrap');
  const hero = $('#hero');
  const expand = $('#reveal');
  const frame = $('#expandFrame');
  const steps = $('#steps');
  const stepsFill = $('#stepsFill');
  const fb = $('#m21');
  const fbImg = $('#parallaxImg');
  const carousel = $('#carousel');
  const cards = $$('.card', carousel);

  let ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(update);
  }

  function update() {
    ticking = false;
    const y = scrollY;
    const vh = innerHeight;

    nav.classList.toggle('is-scrolled', y > 8);
    nav.classList.toggle('show-logo', y > hero.offsetHeight * 0.45);

    // Hero logo drifts back & fades as you scroll
    if (!reduced) {
      const p = clamp(y / (vh * 0.7));
      heroWrap.style.transform = `translate3d(0, ${p * -60}px, 0) scale(${1 - p * 0.18})`;
      heroWrap.style.opacity = String(1 - p * 1.1);
    }

    // Expanding image
    const er = expand.getBoundingClientRect();
    const ep = clamp(-er.top / (er.height - vh) * 1.15);
    frame.style.setProperty('--p', reduced ? 1 : ep.toFixed(4));

    // Word highlighting
    const mr = magic.getBoundingClientRect();
    const mp = clamp((vh * 0.85 - mr.top) / (mr.height + vh * 0.35));
    const lit = Math.round(mp * wordEls.length);
    wordEls.forEach((w, i) => w.classList.toggle('lit', i < lit));

    // Steps progress line
    const sr = steps.getBoundingClientRect();
    stepsFill.style.setProperty('--fill', clamp((vh * 0.8 - sr.top) / (sr.height + vh * 0.2)).toFixed(3));

    // Parallax full-bleed
    const fr = fb.getBoundingClientRect();
    if (fr.bottom > 0 && fr.top < vh && !reduced) {
      const fp = (fr.top + fr.height / 2 - vh / 2) / vh;
      fbImg.style.transform = `translate3d(0, ${fp * 12}%, 0) scale(1.05)`;
    }

    updateCards();
  }

  function updateCards() {
    if (reduced) return;
    const cr = carousel.getBoundingClientRect();
    if (cr.bottom < 0 || cr.top > innerHeight) return;
    const mid = cr.left + cr.width / 2;
    cards.forEach((c) => {
      const r = c.getBoundingClientRect();
      const d = clamp((r.left + r.width / 2 - mid) / cr.width, -1, 1);
      c.style.setProperty('--ry', `${d * -14}deg`);
      c.style.setProperty('--s', (1 - Math.abs(d) * 0.08).toFixed(3));
    });
  }

  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  carousel.addEventListener('scroll', () => requestAnimationFrame(updateCards), { passive: true });
  update();

  /* ---------------- Carousel buttons + lightbox ---------------- */
  const step = () => cards[0].getBoundingClientRect().width + 20;
  // RTL: "next" moves visually left
  $('#next').addEventListener('click', () => carousel.scrollBy({ left: -step(), behavior: 'smooth' }));
  $('#prev').addEventListener('click', () => carousel.scrollBy({ left: step(), behavior: 'smooth' }));

  const lb = $('#lightbox');
  const lbImg = $('#lbImg');
  const closeLb = () => { lb.classList.remove('open'); lb.setAttribute('aria-hidden', 'true'); };
  cards.forEach((c) =>
    c.addEventListener('click', () => {
      const img = $('img', c);
      lbImg.src = img.src;
      lbImg.alt = img.alt;
      lb.classList.add('open');
      lb.setAttribute('aria-hidden', 'false');
    })
  );
  lb.addEventListener('click', (e) => { if (e.target !== lbImg) closeLb(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') closeLb(); });

  $('#year').textContent = new Date().getFullYear();

  /* =========================================================
     THE KID ON THE SLIDE (ת)
     ========================================================= */
  const svg = $('#heroLogo');
  const kid = $('#kid');
  const poseStand = $('#poseStand');
  const poseSlide = $('#poseSlide');
  const armL = $('#armL');
  const armR = $('#armR');
  const ride = $('#ride');
  const trail = $('#trail');
  const ladder = $('#ladder');
  const sparkG = $('#sparkles');
  const replayBtn = $('#replay');
  const ink = $('.hero-logo__ink');
  const SVGNS = 'http://www.w3.org/2000/svg';

  const ARM_L = 'M -2.5 -37 L -7 -23';
  const ARM_R = 'M 2.5 -37 L 8 -24';

  // Sample the ת path (in real units) so the glowing trail can follow the kid
  const tavGeom = document.createElementNS(SVGNS, 'path');
  tavGeom.setAttribute('d', $('#tav').getAttribute('d'));
  tavGeom.setAttribute('fill', 'none');
  tavGeom.setAttribute('stroke', 'none');
  svg.appendChild(tavGeom);
  const tavLen = tavGeom.getTotalLength();
  const tavSamples = Array.from({ length: 301 }, (_, i) => {
    const pt = tavGeom.getPointAtLength((i / 300) * tavLen);
    return { x: pt.x, y: pt.y, f: i / 300 };
  });
  const nearestTav = (x, y) => {
    let best = tavSamples[0];
    let bd = Infinity;
    for (const s of tavSamples) {
      const d = (s.x - x) ** 2 + (s.y - y) ** 2;
      if (d < bd) { bd = d; best = s; }
    }
    return best.f;
  };
  const rideLen = ride.getTotalLength();

  const K = 1.1; // kid size
  function setKid(x, y, a = 0, sx = 1, sy = 1, pivotY = 0) {
    sx *= K;
    sy *= K;
    pivotY *= K;
    kid.setAttribute(
      'transform',
      `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${a.toFixed(2)} 0 ${pivotY}) scale(${sx.toFixed(3)} ${sy.toFixed(3)})`
    );
  }
  function setPose(p) {
    poseStand.classList.toggle('on', p === 'stand');
    poseSlide.classList.toggle('on', p === 'slide');
  }
  function setTrail(from, to, opacity = 1) {
    const len = Math.max(0, to - from);
    trail.style.strokeDasharray = `${len} 2`;
    trail.style.strokeDashoffset = `${-from}`;
    trail.style.opacity = opacity;
  }

  let runId = 0;
  let playing = false;
  const alive = (id) => id === runId;

  function tween(id, dur, fn, e = (t) => t) {
    return new Promise((res) => {
      const t0 = performance.now();
      const frameFn = (now) => {
        if (!alive(id)) return res(false);
        const t = Math.min(1, (now - t0) / dur);
        fn(e(t), t);
        if (t < 1) requestAnimationFrame(frameFn);
        else res(true);
      };
      requestAnimationFrame(frameFn);
    });
  }
  const wait = (id, ms) => tween(id, ms, () => {});

  const COLORS = ['#8e3e8f', '#f39a3b', '#6fb1e6', '#9fcb50', '#f7c548', '#ff7aa8'];
  function burst(id, x, y, n = 18) {
    const parts = Array.from({ length: n }, (_, i) => {
      const star = i % 3 === 0;
      const el = document.createElementNS(SVGNS, star ? 'path' : 'circle');
      if (star) el.setAttribute('d', 'M0 -5 L1.4 -1.4 L5 0 L1.4 1.4 L0 5 L-1.4 1.4 L-5 0 L-1.4 -1.4Z');
      else el.setAttribute('r', String(2 + Math.random() * 2.5));
      el.setAttribute('fill', COLORS[i % COLORS.length]);
      el.setAttribute('class', 'spark');
      sparkG.appendChild(el);
      const ang = -Math.PI * (0.08 + Math.random() * 0.84);
      const sp = 70 + Math.random() * 120;
      return { el, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, rot: Math.random() * 360 };
    });
    return tween(id, 1100, (e, t) => {
      parts.forEach((p) => {
        const px = x + p.vx * t;
        const py = y + p.vy * t + 160 * t * t;
        p.el.setAttribute('transform', `translate(${px} ${py}) rotate(${p.rot + t * 400}) scale(${1 - t * 0.6})`);
        p.el.setAttribute('opacity', String(1 - t));
      });
    }).then((ok) => { parts.forEach((p) => p.el.remove()); return ok; });
  }

  async function play() {
    const id = ++runId;
    playing = true;
    sparkG.innerHTML = '';
    replayBtn.classList.remove('show');
    setTrail(0, 0, 0);
    armL.setAttribute('d', ARM_L);
    armR.setAttribute('d', ARM_R);

    if (reduced) {
      setPose('stand');
      setKid(400, 55.5);
      kid.classList.add('show');
      return;
    }

    // 1 — appear at the foot of the ladder
    setPose('stand');
    setKid(454, 236);
    ladder.classList.add('show');
    kid.classList.add('show');
    if (!(await wait(id, 400))) return;

    // 2 — climb
    if (!(await tween(id, 1600, (e, t) => {
      const bob = Math.sin(t * Math.PI * 12);
      setKid(454, lerp(236, 62, e) - Math.abs(bob) * 2.5);
      armL.setAttribute('d', bob > 0 ? 'M -2.5 -37 L -6 -52' : 'M -2.5 -37 L -8 -42');
      armR.setAttribute('d', bob > 0 ? 'M 2.5 -37 L 8 -42' : 'M 2.5 -37 L 6 -52');
    }, ease.inOut))) return;
    armL.setAttribute('d', ARM_L);
    armR.setAttribute('d', ARM_R);

    // 3 — hop onto the top of the ת
    if (!(await tween(id, 460, (e) => {
      setKid(lerp(454, 404, e), lerp(62, 55.5, e) - Math.sin(e * Math.PI) * 28);
    }, ease.out))) return;
    if (!(await tween(id, 200, (e) => {
      const s = Math.sin(e * Math.PI) * 0.18;
      setKid(404, 55.5, 0, 1 + s, 1 - s);
    }))) return;

    // 4 — little wave before going down
    if (!(await tween(id, 600, (e, t) => {
      armR.setAttribute('d', `M 2.5 -37 L ${9 + Math.sin(t * Math.PI * 6) * 4} -51`);
    }))) return;
    armR.setAttribute('d', ARM_R);

    // 5 — sit & slide!
    setPose('slide');
    if (!(await wait(id, 160))) return;
    const startF = nearestTav(404, 64);
    if (!(await tween(id, 1450, (e) => {
      const L = e * rideLen;
      const a = ride.getPointAtLength(Math.max(0, L - 0.6));
      const b = ride.getPointAtLength(Math.min(rideLen, L + 0.6));
      const p = ride.getPointAtLength(L);
      let ang = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI + 180;
      if (ang > 180) ang -= 360;
      // lean back into the slide instead of sticking out at a right angle
      setKid(p.x, p.y, ang * 0.55);
      const f = nearestTav(p.x, p.y + 8.5);
      setTrail(Math.max(startF, f - 0.32), f, 1);
    }, ease.slide))) return;

    // 6 — launch off the end with a flip
    const sx = 166, sy = 227.5, lx = 92, ly = 244.5;
    const endF = 1;
    const flight = tween(id, 720, (e, t) => {
      const x = lerp(sx, lx, t);
      const y = lerp(sy, ly, t) - Math.sin(t * Math.PI) * 46;
      setKid(x, y, -360 * ease.inOut(t), 1, 1, -24);
      setTrail(lerp(Math.max(startF, endF - 0.32), endF, t), endF, 1 - t);
    });
    if (!(await flight)) return;

    // 7 — land, squash, confetti, celebrate
    setPose('stand');
    armL.setAttribute('d', 'M -2.5 -37 L -9 -51');
    armR.setAttribute('d', 'M 2.5 -37 L 9 -51');
    ink.classList.remove('boing');
    void ink.getBoundingClientRect();
    ink.classList.add('boing');
    burst(id, lx, ly - 4);
    if (!(await tween(id, 260, (e) => {
      const s = Math.sin(e * Math.PI) * 0.25;
      setKid(lx, ly, 0, 1 + s, 1 - s);
    }))) return;
    if (!(await tween(id, 1300, (e, t) => {
      const j = Math.abs(Math.sin(t * Math.PI * 3)) * 9;
      setKid(lx, ly - j);
      armR.setAttribute('d', `M 2.5 -37 L ${9 + Math.sin(t * Math.PI * 8) * 4} -51`);
    }))) return;

    // 8 — bow out, then go again after a pause
    kid.classList.remove('show');
    ladder.classList.remove('show');
    replayBtn.classList.add('show');
    playing = false;
    if (!(await wait(id, 5200))) return;
    if (heroVisible) play();
  }

  // Start after the letters finish drawing; pause the loop when the hero is off-screen
  let heroVisible = true;
  new IntersectionObserver(([en]) => {
    const was = heroVisible;
    heroVisible = en.isIntersecting;
    if (heroVisible && !was && !playing) play();
  }).observe(hero);

  setTimeout(play, reduced ? 0 : 2300);
  svg.addEventListener('click', () => play());
  replayBtn.addEventListener('click', () => play());

  // Subtle 3D tilt of the logo following the pointer (desktop only)
  if (!reduced && matchMedia('(hover: hover)').matches) {
    let raf = 0;
    hero.addEventListener('pointermove', (e) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = hero.getBoundingClientRect();
        const dx = (e.clientX - r.left) / r.width - 0.5;
        const dy = (e.clientY - r.top) / r.height - 0.5;
        svg.style.transform = `perspective(900px) rotateY(${dx * 8}deg) rotateX(${dy * -6}deg)`;
      });
    });
    hero.addEventListener('pointerleave', () => { svg.style.transform = ''; });
  }
})();
