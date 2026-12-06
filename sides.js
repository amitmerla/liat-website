/* =========================================================
   First screen: an AI assistant on a laptop explains why Liat,
   key phrases float out of the screen, and photo cards on the
   other side change with every sentence. Calm & slow.
   (All claims come from the original site's own text.)
   ========================================================= */
(() => {
  'use strict';
  const chat = document.getElementById('aiChat');
  const stack = document.getElementById('photoStack');
  const focus = document.getElementById('focus');
  const leftSide = document.querySelector('.side--left');
  const hero = document.getElementById('hero');
  if (!chat || !stack) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const QUESTION = 'למה לבחור בליאת פלד לעיצוב סביבת הלמידה שלנו?';
  // [plain, keyword, plain] — keyword glows and floats out as a chip
  const ANSWER = [
    ['ליאת היא בוגרת ', 'המדרשה לאמנות', ' ברמת השרון.'],
    ['יש לה ', 'ותק רב בהוראה ובהדרכה', ' בבתי ספר, כך שהיא מכירה את עולם החינוך מבפנים.'],
    ['היא נהנית מ', 'מוניטין רב', ' בתחום עיצוב סביבה לימודית.'],
    ['בעבודה שלה ניכרות ', 'מקצועיות והקשבה ללקוח', ' והפנמת צרכיו.'],
    ['התהליך ברור: היכרות עם הצוות, ', 'סקיצות בדו ותלת מימד', ' והתקנה בפיקוח שלה.'],
    ['והסוד? היא ', 'אוהבת את מה שהיא עושה', '.'],
  ];

  const WORD_MS = 110;     // typing speed (calm)
  const READ_MS = 4300;    // pause after each sentence

  /* ---------------- helpers ---------------- */
  let heroVisible = true;
  new IntersectionObserver(([en]) => { heroVisible = en.isIntersecting; }).observe(hero);
  const active = () => heroVisible && !document.hidden;
  async function sleep(ms) { // pauses while the hero is off-screen or the tab is hidden
    let left = ms;
    while (left > 0) {
      const step = Math.min(left, 100);
      await new Promise((r) => setTimeout(r, step));
      if (active()) left -= step;
    }
  }
  const h = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  };
  const scrollChat = () => { chat.scrollTop = chat.scrollHeight; };

  /* ---------------- photo cards ---------------- */
  const PHOTOS = Array.from({ length: 10 }, (_, i) => `assets/img/thumb/m${i + 1}.jpg`);
  PHOTOS.forEach((src) => { const im = new Image(); im.src = src; });
  let deck = [];
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  let order = [...stack.querySelectorAll('.pcard')].sort((a, b) => a.dataset.pos - b.dataset.pos);
  const visibleSrcs = () => order.map((c) => c.querySelector('img').getAttribute('src'));
  function nextPhoto() {
    const seen = visibleSrcs();
    if (deck.length < 4) deck = shuffle(PHOTOS.slice()).concat(deck);
    let i = deck.length - 1;
    while (i > 0 && seen.includes(deck[i])) i--;
    return deck.splice(i, 1)[0];
  }
  order.forEach((c) => c.querySelector('img').setAttribute('src', nextPhoto()));

  function showFocus() {
    if (!focus) return;
    focus.classList.remove('on');
    void focus.offsetWidth;
    focus.classList.add('on');
  }

  async function advanceCards() {
    const [front, mid, back] = order;
    front.classList.remove('scan');
    front.classList.add('out');
    mid.dataset.pos = '0';
    back.dataset.pos = '1';
    mid.classList.add('scan');
    showFocus();
    order = [mid, back, front];
    await new Promise((r) => setTimeout(r, 1100));
    front.querySelector('img').setAttribute('src', nextPhoto());
    front.dataset.pos = '2';
    front.classList.remove('out');
  }

  /* ---------------- floating chips ---------------- */
  let chipN = 0;
  function floatChip(text) {
    if (!leftSide) return;
    const chip = h('div', 'chip', text);
    chip.setAttribute('aria-hidden', 'true');
    leftSide.appendChild(chip);
    const wide = innerWidth >= 1200;
    const n = chipN++;
    chip.style.left = wide ? '38%' : '30%';
    chip.style.top = '42%';
    const dx = wide ? 140 + (n % 3) * 40 : 30 + (n % 2) * 30;
    const dy = -(wide ? 120 + (n % 2) * 50 : 90);
    chip.animate(
      [
        { transform: 'translate(0, 10px) scale(0.85)', opacity: 0, filter: 'blur(6px)' },
        { transform: `translate(${dx * 0.35}px, ${dy * 0.3}px) scale(1)`, opacity: 1, filter: 'blur(0)', offset: 0.22 },
        { transform: `translate(${dx * 0.75}px, ${dy * 0.75}px) scale(1)`, opacity: 1, filter: 'blur(0)', offset: 0.7 },
        { transform: `translate(${dx}px, ${dy}px) scale(0.95)`, opacity: 0, filter: 'blur(4px)' },
      ],
      { duration: 6200, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' }
    ).finished.then(() => chip.remove());
  }

  /* ---------------- conversation ---------------- */
  async function typeSentence(p, kw, seg, caret) {
    const parts = [[seg[0], null], [seg[1], kw], [seg[2], null]];
    for (const [text, span] of parts) {
      const target = span || document.createTextNode('');
      p.insertBefore(target, caret);
      const words = text.split(/(\s+)/).filter(Boolean);
      for (const w of words) {
        target.textContent += w;
        if (!/^\s+$/.test(w)) { scrollChat(); await sleep(WORD_MS); }
      }
    }
  }

  async function run() {
    while (true) {
      // clear the previous conversation
      [...chat.children].forEach((m) => m.classList.remove('in'));
      await sleep(800);
      chat.innerHTML = '';

      const q = h('div', 'msg msg--user', QUESTION);
      chat.appendChild(q);
      requestAnimationFrame(() => q.classList.add('in'));
      await sleep(1200);

      const ai = h('div', 'msg msg--ai');
      const orb = h('span', 'ai-orb thinking');
      const body = h('div');
      const dots = h('span', 'dots');
      dots.innerHTML = '<i></i><i></i><i></i>';
      body.appendChild(dots);
      ai.append(orb, body);
      chat.appendChild(ai);
      requestAnimationFrame(() => ai.classList.add('in'));
      scrollChat();
      await sleep(1600);
      dots.remove();

      const caret = h('span', 'caret');
      let prev = null;
      for (const seg of ANSWER) {
        const p = h('p');
        const kw = h('span', 'kw');
        body.appendChild(p);
        p.appendChild(caret);
        if (prev) prev.classList.add('past');
        orb.classList.add('thinking');
        await typeSentence(p, kw, seg, caret);
        orb.classList.remove('thinking');
        kw.classList.add('on');
        floatChip(seg[1]);
        advanceCards();
        prev = p;
        await sleep(READ_MS);
      }
      caret.remove();
      await sleep(3500);
    }
  }

  function renderStatic() {
    chat.appendChild(h('div', 'msg msg--user in', QUESTION));
    const ai = h('div', 'msg msg--ai in');
    const body = h('div');
    ANSWER.forEach((seg) => {
      const p = h('p');
      p.append(seg[0], h('span', 'kw on', seg[1]), seg[2]);
      body.appendChild(p);
    });
    ai.append(h('span', 'ai-orb'), body);
    chat.appendChild(ai);
    scrollChat();
  }

  if (reduced) renderStatic();
  else setTimeout(run, 2300);

  /* ---------------- scroll drift + pointer tilt ---------------- */
  const scrollers = [...document.querySelectorAll('.side__scroll')];
  addEventListener('scroll', () => {
    const p = Math.min(1, scrollY / (innerHeight * 0.8));
    scrollers.forEach((s, i) => {
      const side = innerWidth >= 1200 ? (i ? 1 : -1) * p * 40 : 0; // stacked layout: stay centered
      s.style.transform = `translate3d(${side}px, ${p * -70}px, 0)`;
      s.style.opacity = String(1 - p * 1.1);
    });
  }, { passive: true });

  const laptop = document.getElementById('laptop');
  if (!reduced && matchMedia('(hover: hover)').matches) {
    hero.addEventListener('pointermove', (e) => {
      const dx = e.clientX / innerWidth - 0.5;
      const dy = e.clientY / innerHeight - 0.5;
      laptop.style.transform = `perspective(900px) rotateY(${dx * 10}deg) rotateX(${dy * -6}deg)`;
      stack.style.transform = `perspective(900px) rotateY(${dx * -10}deg) rotateX(${dy * -6}deg)`;
    });
    hero.addEventListener('pointerleave', () => { laptop.style.transform = ''; stack.style.transform = ''; });
  }
})();
