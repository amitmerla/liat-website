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
     LIGHT STREAK — a band of light runs up the ת, across the top
     and "slides" down its curved leg, then flares at the foot.
     ========================================================= */
  const svg = $('#heroLogo');
  const core = $('#streakCore');
  const glow = $('#streakGlow');
  const head = $('#streakHead');
  const flare = $('#streakFlare');
  const SVGNS = 'http://www.w3.org/2000/svg';

  // geometry copy without pathLength, to place the glowing head
  const geom = document.createElementNS(SVGNS, 'path');
  geom.setAttribute('d', core.getAttribute('d'));
  geom.setAttribute('fill', 'none');
  geom.setAttribute('stroke', 'none');
  svg.appendChild(geom);
  const len = geom.getTotalLength();

  const TAIL = 0.24;
  function setStreak(f, opacity) {
    const from = Math.max(0, f - TAIL);
    const dash = `${Math.max(0.0001, f - from)} 2`;
    [core, glow].forEach((p) => {
      p.style.strokeDasharray = dash;
      p.style.strokeDashoffset = String(-from);
      p.style.opacity = String(opacity);
    });
    const pt = geom.getPointAtLength(f * len);
    head.setAttribute('cx', pt.x.toFixed(2));
    head.setAttribute('cy', pt.y.toFixed(2));
    head.style.opacity = String(opacity);
  }
  setStreak(0, 0);

  let runId = 0;
  function tween(id, dur, fn) {
    return new Promise((res) => {
      const t0 = performance.now();
      const step = (now) => {
        if (id !== runId) return res(false);
        const t = Math.min(1, (now - t0) / dur);
        fn(t);
        if (t < 1) requestAnimationFrame(step); else res(true);
      };
      requestAnimationFrame(step);
    });
  }

  let heroVisible = true;
  async function run() {
    const id = ++runId;
    // travel: slow up the leg, glide across, accelerate down the curve
    if (!(await tween(id, 2600, (t) => setStreak(0.04 + ease.inOut(t) * 0.96, Math.min(1, t * 6))))) return;
    // flare at the foot of the ת
    if (!(await tween(id, 900, (t) => {
      const e = ease.out(t);
      flare.setAttribute('r', (2 + e * 16).toFixed(2));
      flare.style.opacity = String(1 - t);
      setStreak(1 + e * TAIL, 1 - t);
    }))) return;
    setStreak(0, 0);
    flare.style.opacity = '0';
    await tween(id, 4200, () => {});
    if (id === runId && heroVisible) run();
  }

  new IntersectionObserver(([en]) => {
    const was = heroVisible;
    heroVisible = en.isIntersecting;
    if (heroVisible && !was && !reduced) run();
  }).observe(hero);

  if (!reduced) {
    setTimeout(run, 2700);
    svg.addEventListener('click', () => run());
  }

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
