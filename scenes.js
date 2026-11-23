/* =========================================================
   Learning scenes living inside the אמנותי letters
   - ת  : class board, two kids drawing & imagining ideas
   - מ  : study corner (laptop, shelf, lamp) + kid writing on the roof
   - נ  : reading nook with letters floating out of the book
   ========================================================= */
(() => {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const host = document.getElementById('scenes');
  const svg = document.getElementById('heroLogo');
  if (!host || !svg) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  function el(tag, attrs = {}, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  /* ---------------- Kid factory ---------------- */
  // Local coords: kid faces LEFT, origin = feet (stand) or seat (sitting).
  // Mid-grade proportions: smaller head, neck, longer torso & legs.
  const POSES = {
    stand: { legs: 'M -3.2 0 L -1.4 -21 M 3.2 0 L 1.4 -21', shoes: 'M -3.2 0 H -7 M 3.2 0 H -0.6', body: [-5.5, -40, 11, 21], sh: [0, -37], head: [0, -49] },
    floor: { legs: 'M 3 -2 L -10 -17 L -19 -1', shoes: 'M -19 -1 H -23', body: [-5.5, -27, 11, 25], sh: [0, -24], head: [-1, -36] },
    chair: { legs: 'M 3 -2 L -13 -2 L -14 15', shoes: 'M -14 15 H -18', body: [-5.5, -26, 11, 24], sh: [0, -23], head: [-1, -35] },
  };
  const R = 6.3; // head radius
  const kids = [];

  function makeKid(parent, o) {
    const P = POSES[o.pose || 'stand'];
    const s = o.s || 1;
    const g = el('g', { class: 'skid' }, parent);
    const bob = el('g', {}, g);
    const legs = el('path', { d: P.legs, class: 'kid-leg' }, bob);
    if (o.pants) legs.style.stroke = o.pants;
    el('path', { d: P.shoes, class: 'kid-shoe' }, bob);
    const armB = el('path', { class: 'kid-arm' }, bob);
    const [bx, by, bw, bh] = P.body;
    const [hx, hy] = P.head;
    el('path', { d: `M ${hx + 0.5} ${hy + 4} L ${P.sh[0] + 0.5} ${P.sh[1] - 2}`, class: 'kid-neck', style: `stroke:${o.skin}` }, bob);
    el('rect', { x: bx, y: by, width: bw, height: bh, rx: 4, class: 'kid-shirt', style: `fill:${o.shirt}` }, bob);
    const props = el('g', {}, bob); // things held in hands
    const armF = el('path', { class: 'kid-arm' }, bob);
    const head = el('g', {}, bob);
    const hairEls = [];
    // hair that sits behind the head
    if (o.hair === 'pony') hairEls.push(el('path', { d: `M ${hx + 4.5} ${hy - 4.5} Q ${hx + 12} ${hy - 2} ${hx + 10} ${hy + 9} Q ${hx + 8} ${hy + 3} ${hx + 4} ${hy} Z` }, head));
    if (o.hair === 'long') hairEls.push(el('path', { d: `M ${hx - 3} ${hy - 6} Q ${hx + 8} ${hy - 7} ${hx + 7.5} ${hy + 4} Q ${hx + 8.5} ${hy + 11} ${hx + 6} ${hy + 14} L ${hx + 1} ${hy + 13} Q ${hx + 3} ${hy + 5} ${hx + 1} ${hy} Z` }, head));
    if (o.hair === 'bun') hairEls.push(el('circle', { cx: hx + 3.5, cy: hy - 8, r: 3.6 }, head));
    el('circle', { cx: hx, cy: hy, r: R, class: 'kid-head', style: `fill:${o.skin}` }, head);
    if (o.hair === 'curly') {
      [[-5.2, -4], [-2.6, -6.6], [0.8, -7.2], [4.2, -5.8], [6, -2.4], [5.8, 1.2]].forEach(([a, b]) =>
        hairEls.push(el('circle', { cx: hx + a, cy: hy + b, r: 3 }, head))
      );
    } else {
      // cap of hair (with a side part); girls get a fuller fringe
      const girl = o.hair === 'pony' || o.hair === 'long' || o.hair === 'bun';
      hairEls.push(el('path', {
        d: girl
          ? `M ${hx - 6.6} ${hy + 0.5} Q ${hx - 6.8} ${hy - 8.5} ${hx} ${hy - 7.8} Q ${hx + 7.2} ${hy - 7.6} ${hx + 6.7} ${hy + 2} Q ${hx + 4} ${hy - 3} ${hx - 1} ${hy - 3.6} Q ${hx - 4.5} ${hy - 3.2} ${hx - 6.6} ${hy + 0.5} Z`
          : `M ${hx - 6.4} ${hy - 1} Q ${hx - 6} ${hy - 8.2} ${hx} ${hy - 7.8} Q ${hx + 7} ${hy - 7.6} ${hx + 6.6} ${hy + 0.5} Q ${hx + 3.5} ${hy - 4} ${hx - 1.5} ${hy - 3.6} Q ${hx - 4.5} ${hy - 3} ${hx - 6.4} ${hy - 1} Z`,
      }, head));
    }
    hairEls.forEach((hEl) => { hEl.setAttribute('class', 'kid-hair'); hEl.style.fill = o.hairColor; });
    el('path', { d: `M ${hx - 4.6} ${hy - 2.6} L ${hx - 1.8} ${hy - 3}`, class: 'kid-brow', style: `stroke:${o.hairColor}` }, head);
    el('circle', { cx: hx - 3, cy: hy - 0.6, r: 0.85, class: 'kid-eye' }, head);
    el('path', { d: `M ${hx - 4.8} ${hy + 3} Q ${hx - 3.4} ${hy + 4.2} ${hx - 2} ${hy + 3.2}`, class: 'kid-smile' }, head);
    if (o.glasses) {
      el('circle', { cx: hx - 3, cy: hy - 0.6, r: 2.1, class: 'kid-glasses' }, head);
      el('path', { d: `M ${hx - 0.9} ${hy - 0.8} L ${hx + 4} ${hy - 1.6}`, class: 'kid-glasses' }, head);
    }
    armF.style.stroke = o.skin;
    armB.style.stroke = o.skin;

    const k = {
      g, bob, props, head, P, hopAt: -10,
      arm(which, dx, dy) {
        const [sx, sy] = P.sh;
        const ox = which === 'f' ? -1.5 : 2;
        (which === 'f' ? armF : armB).setAttribute('d', `M ${sx + ox} ${sy} L ${sx + dx} ${sy + dy}`);
      },
      pose(dx = 0, dy = 0, rot = 0) {
        bob.setAttribute('transform', `translate(${dx} ${dy}) rotate(${rot})`);
      },
      tilt(a) { head.setAttribute('transform', `rotate(${a} ${hx} ${hy + 6})`); },
      place(x, y, rot = 0, flip = o.flip) {
        g.setAttribute('transform', `translate(${x} ${y}) rotate(${rot}) scale(${flip ? -s : s} ${s})`);
      },
    };
    k.place(o.x, o.y);
    k.arm('f', -4, 14);
    k.arm('b', 4, 14);
    // click a kid → happy hop (and don't trigger the slide replay)
    g.addEventListener('click', (e) => { e.stopPropagation(); k.hopAt = now; });
    kids.push(k);
    return k;
  }

  // shared with sides.js (kids registered here also get idle breathing + click hops)
  window.Amnuti = { makeKid, el };

  /* =========================================================
     ת — CLASS BOARD
     ========================================================= */
  const gb = el('g', { class: 'scene' }, host);
  el('path', { d: 'M 312 188 L 307 236 M 384 188 L 389 236 M 309.5 214 H 386.5', class: 'board-leg' }, gb);
  el('rect', { x: 302, y: 128, width: 92, height: 60, rx: 4, class: 'board' }, gb);
  el('path', { d: 'M 306 191.5 H 390', class: 'board-tray' }, gb);
  [['#f39a3b', 362], ['#6fb1e6', 370], ['#8e3e8f', 378]].forEach(([c, x]) =>
    el('rect', { x, y: 188.5, width: 6, height: 2.4, rx: 1, fill: c }, gb)
  );

  // Ideas that get drawn on the board, one after another
  const DOODLES = [
    // light bulb
    [
      ['M 343 166 Q 343 160 339 156 A 11 11 0 1 1 357 156 Q 353 160 353 166 Z', '#f39a3b'],
      ['M 343 170 H 353 M 344.5 174 H 351.5', '#f39a3b'],
      ['M 348 135 V 131 M 334 142 L 331 139 M 362 142 L 365 139 M 330 154 H 326 M 366 154 H 370', '#f7c548'],
    ],
    // rocket
    [
      ['M 348 136 Q 358 146 356 168 H 340 Q 338 146 348 136 Z', '#6fb1e6'],
      ['M 345 151 A 3 3 0 1 0 351 151 A 3 3 0 1 0 345 151', '#6fb1e6'],
      ['M 340 159 L 333 172 L 340 168 M 356 159 L 363 172 L 356 168', '#8e3e8f'],
      ['M 343.5 171 Q 348 185 352.5 171', '#f39a3b'],
    ],
    // house + sun
    [
      ['M 328 183 V 161 L 345 147 L 362 161 V 183 Z', '#8e3e8f'],
      ['M 341 183 V 171 H 349 V 183', '#8e3e8f'],
      ['M 368 145 A 6 6 0 1 0 380 145 A 6 6 0 1 0 368 145', '#f39a3b'],
      ['M 374 134 V 131 M 383 145 H 386 M 365 145 H 362 M 380.5 138.5 L 383 136', '#f7c548'],
    ],
    // star
    [['M 348 135 L 354 150 L 370 151 L 357 161 L 362 177 L 348 168 L 334 177 L 339 161 L 326 151 L 342 150 Z', '#f7c548']],
    // growing plant
    [
      ['M 348 185 V 154', '#9fcb50'],
      ['M 348 174 Q 337 166 334 173 Q 341 180 348 174 M 348 166 Q 359 158 362 165 Q 355 172 348 166', '#9fcb50'],
      ['M 343 150 A 5 5 0 1 0 353 150 A 5 5 0 1 0 343 150', '#ff7aa8'],
    ],
  ];
  const doodleGroups = DOODLES.map((parts) => {
    const g = el('g', { opacity: 0 }, gb);
    const paths = parts.map(([d, c]) => el('path', { d, class: 'doodle', stroke: c, pathLength: 1, 'stroke-dasharray': '1 1', 'stroke-dashoffset': 1 }, g));
    return { g, paths };
  });

  const drawer = makeKid(gb, { x: 294, y: 236, flip: true, pose: 'stand', shirt: '#8a3a52', hair: 'long', hairColor: '#2b1d16', skin: '#e8b98f', pants: '#3a3a40' });
  const marker = el('rect', { x: -2, y: -1.5, width: 6, height: 3, rx: 1.2, fill: '#f39a3b' }, drawer.props);

  const thinker = makeKid(gb, { x: 409, y: 236, pose: 'stand', shirt: '#2f3e66', hair: 'curly', hairColor: '#1d1d1f', skin: '#a86b45', pants: '#a08f6b', glasses: true });
  const pointer = el('path', { class: 'pointer' }, thinker.props);

  const bulb = el('g', { class: 'idea-bulb', opacity: 0 }, gb);
  el('circle', { cx: 0, cy: 0, r: 5.5 }, bulb);
  el('path', { d: 'M -2.5 6.5 H 2.5 M 0 -9 V -12 M -8 -5 L -10.5 -7 M 8 -5 L 10.5 -7', }, bulb);

  /* =========================================================
     מ — STUDY CORNER
     ========================================================= */
  const gs = el('g', { class: 'scene' }, host);
  // shelf with books + globe
  el('path', { d: 'M 700 129 H 742', class: 'wood-thin' }, gs);
  [[702, 13, '#8e3e8f'], [707, 16, '#f39a3b'], [712, 12, '#6fb1e6'], [717, 15, '#9fcb50']].forEach(([x, h, c]) =>
    el('rect', { x, y: 128 - h, width: 4.2, height: h, rx: 0.8, fill: c }, gs)
  );
  el('rect', { x: 722, y: 124, width: 13, height: 4, rx: 1, fill: '#ff7aa8', transform: 'rotate(-12 728 126)' }, gs);
  // hanging lamp
  el('path', { d: 'M 760 73 V 94', class: 'lamp-cord' }, gs);
  const lampGlow = el('path', { d: 'M 753 101 L 738 197 H 784 L 767 101 Z', class: 'lamp-glow', opacity: 0.14 }, gs);
  el('path', { d: 'M 751 102 L 755 93 H 765 L 769 102 Z', fill: '#f39a3b' }, gs);
  // desk, laptop, mug
  el('path', { d: 'M 716 199 H 781', class: 'wood' }, gs);
  el('path', { d: 'M 720 200 V 227 M 777 200 V 227', class: 'wood-thin' }, gs);
  el('path', { d: 'M 723 196.5 H 748 L 753 176', class: 'metal' }, gs);
  const screen = el('path', { d: 'M 747.5 194 L 751.5 178.5', class: 'screen' }, gs);
  el('rect', { x: 766, y: 189, width: 7, height: 8, rx: 1.5, fill: '#f39a3b' }, gs);
  el('path', { d: 'M 773 191 Q 777 193 773 195', fill: 'none', stroke: '#f39a3b', 'stroke-width': 1.4 }, gs);
  // chair
  el('path', { d: 'M 693 207 H 711 M 694 207 V 185 M 696 207 V 227 M 709 207 V 227', class: 'metal' }, gs);
  const coder = makeKid(gs, { x: 703, y: 205, flip: true, pose: 'chair', shirt: '#6f8f6a', hair: 'long', hairColor: '#6b3e26', skin: '#d9a074', pants: '#2b3a55' });

  // kid on the roof of the מ writing in a notebook + paper planes
  const gt = el('g', { class: 'scene' }, host);
  const writer = makeKid(gt, { x: 752, y: 55.5, pose: 'chair', shirt: '#c99a2e', hair: 'bun', hairColor: '#b8863b', skin: '#f6c7a1', pants: '#5b6b7f' });
  el('rect', { x: -19, y: -9, width: 12, height: 3.5, rx: 0.8, fill: '#fff', stroke: '#c9ccd3', 'stroke-width': 0.8 }, writer.props);
  const pencil = el('path', { stroke: '#f7c548', 'stroke-width': 1.8, 'stroke-linecap': 'round' }, writer.props);
  const plane = el('path', { d: 'M -9 0 L 7 -5 L 3 0 L 7 4.5 Z M 3 0 L -9 0', class: 'plane', opacity: 0 }, gt);

  /* =========================================================
     נ — READING NOOK
     ========================================================= */
  const gr = el('g', { class: 'scene' }, host);
  el('path', { d: 'M 573 228 Q 566 207 584 203 Q 604 198 613 211 L 613.5 228 Z', fill: '#8e3e8f', opacity: 0.85 }, gr);
  const reader = makeKid(gr, { x: 601, y: 217, pose: 'floor', shirt: '#b5553c', hair: 'short', hairColor: '#3b2a20', skin: '#f1d2b6', pants: '#2b3a55' });
  // open book held in front (local coords of the reader)
  el('path', { d: 'M -16 -13 L -25 -27 L -9 -29 Z', fill: '#f39a3b' }, reader.props);
  el('path', { d: 'M -16 -14.5 L -23.5 -26.5 Q -19 -27 -16.5 -25 Z', class: 'page' }, reader.props);
  el('path', { d: 'M -16 -14.5 L -10.5 -27.5 Q -14 -27.5 -16.5 -25 Z', class: 'page' }, reader.props);
  const flipPage = el('path', { d: 'M -16 -14.5 L -23.5 -26.5 Q -19 -27 -16.5 -25 Z', class: 'page' }, reader.props);
  const LETTERS = 'אבגדהוזחטיכלמנסעפצקרשת';
  const LCOL = ['#8e3e8f', '#f39a3b', '#6fb1e6', '#9fcb50'];
  const floaters = Array.from({ length: 4 }, () => el('text', { class: 'float-letter', opacity: 0 }, gr));

  /* ---------------- Animation loop ---------------- */
  let now = 0;
  const DOODLE_T = 4.8;

  function update(t) {
    now = t;

    // --- board: draw → admire → erase → next idea
    const cycle = Math.floor(t / DOODLE_T);
    const ct = t % DOODLE_T;
    const drawP = clamp(ct / 2.3);
    const drawing = ct < 2.3;
    const fade = ct > 3.9 ? 1 - clamp((ct - 3.9) / 0.6) : 1;
    doodleGroups.forEach((dg, i) => {
      const active = i === cycle % doodleGroups.length;
      dg.g.setAttribute('opacity', active ? fade : 0);
      if (!active) return;
      const n = dg.paths.length;
      dg.paths.forEach((p, j) => p.setAttribute('stroke-dashoffset', 1 - clamp(drawP * n - j)));
    });
    const w = drawing ? Math.sin(t * 22) : 0;
    drawer.arm('f', -11 + w * 2.2, -19 + Math.cos(t * 17) * (drawing ? 3 : 0));
    drawer.arm('b', 4, 14);
    marker.setAttribute('transform', `translate(${-11 + w * 2.2} ${-56 + Math.cos(t * 17) * (drawing ? 3 : 0)}) rotate(-60)`);
    drawer.tilt(drawing ? -6 : 4 * Math.sin(t * 2));

    // thinker: hand on chin while drawing, "aha!" jump when idea is done
    const aha = !drawing && ct < 3.9;
    const ahaT = clamp((ct - 2.3) / 1.6);
    if (aha) {
      thinker.arm('f', -9, -15);
      pointer.setAttribute('d', 'M -9 -52 L -20 -74');
      thinker.arm('b', 6, -16 + Math.sin(t * 16) * 3); // waving
    } else {
      thinker.arm('f', -5, -8 + Math.sin(t * 3) * 0.8); // hand on chin, thinking
      thinker.arm('b', -3, 8);
      pointer.setAttribute('d', 'M -3 -29 L -9 -4');
    }
    thinker.tilt(aha ? 0 : -8 + Math.sin(t * 1.5) * 3);
    const jump = aha ? Math.abs(Math.sin(ahaT * Math.PI * 2)) * 6 : 0;
    const s = aha ? Math.min(1, ahaT * 5) * (1 + Math.sin(t * 10) * 0.08) : 0;
    bulb.setAttribute('opacity', aha ? Math.min(1, ahaT * 6) : 0);
    bulb.setAttribute('transform', `translate(409 ${158 - jump}) scale(${s || 0.01})`);

    // --- coder: typing, stretching every few seconds
    const stretch = (t % 7) > 5.8;
    if (stretch) {
      coder.arm('f', -6, -20);
      coder.arm('b', 4, -21);
      coder.tilt(10);
    } else {
      coder.arm('f', -18, 9 + Math.sin(t * 26) * 1.4);
      coder.arm('b', -15, 10 + Math.cos(t * 24) * 1.4);
      coder.tilt(-4 + Math.sin(t * 1.3) * 2);
    }
    screen.setAttribute('stroke', `hsl(${200 + Math.sin(t * 0.9) * 40} 80% 72%)`);
    lampGlow.setAttribute('opacity', (0.12 + Math.sin(t * 3) * 0.02).toFixed(3));

    // --- writer on the roof + paper plane every 8s
    const pt = t % 8;
    const throwing = pt > 6.2 && pt < 6.6;
    if (throwing) {
      writer.arm('f', -12, -16);
      pencil.setAttribute('d', 'M 0 0 L 0 0');
    } else {
      const wx = -13 + Math.sin(t * 9) * 2.5;
      writer.arm('f', wx, 11);
      pencil.setAttribute('d', `M ${wx} -12 L ${wx - 3} -18`);
    }
    writer.arm('b', -8, 11);
    writer.tilt(throwing ? -12 : 10);
    if (pt > 6.35) {
      const f = clamp((pt - 6.35) / 1.6);
      const P = [[738, 38], [650, -14], [560, 44], [470, 6]];
      const u = 1 - f;
      const bx = u * u * u * P[0][0] + 3 * u * u * f * P[1][0] + 3 * u * f * f * P[2][0] + f * f * f * P[3][0];
      const by = u * u * u * P[0][1] + 3 * u * u * f * P[1][1] + 3 * u * f * f * P[2][1] + f * f * f * P[3][1];
      const dx = 3 * u * u * (P[1][0] - P[0][0]) + 6 * u * f * (P[2][0] - P[1][0]) + 3 * f * f * (P[3][0] - P[2][0]);
      const dy = 3 * u * u * (P[1][1] - P[0][1]) + 6 * u * f * (P[2][1] - P[1][1]) + 3 * f * f * (P[3][1] - P[2][1]);
      const ang = (Math.atan2(dy, dx) * 180) / Math.PI + 180;
      plane.setAttribute('transform', `translate(${bx} ${by}) rotate(${ang})`);
      plane.setAttribute('opacity', f < 0.85 ? 1 : (1 - f) / 0.15);
    } else {
      plane.setAttribute('opacity', 0);
    }

    // --- reader: page flips + letters float out of the book
    const pf = (t % 3.2) / 0.6;
    const k = pf < 1 ? Math.cos(pf * Math.PI) : 1;
    flipPage.setAttribute('transform', `translate(-16 0) scale(${k.toFixed(3)} 1) translate(16 0)`);
    flipPage.setAttribute('opacity', pf < 1 ? 1 : 0);
    reader.arm('f', -18, -3);
    reader.arm('b', -11, -4);
    reader.tilt(-3 + Math.sin(t * 1.1) * 2);
    floaters.forEach((ft, i) => {
      const tt = t + i * 0.8;
      const ph = (tt % 3.2) / 3.2;
      const n = Math.floor(tt / 3.2) * 4 + i;
      ft.textContent = LETTERS[n % LETTERS.length];
      ft.setAttribute('fill', LCOL[n % LCOL.length]);
      ft.setAttribute('x', (584 + Math.sin(ph * 6 + i * 2) * 7).toFixed(2));
      ft.setAttribute('y', (190 - ph * 95).toFixed(2));
      ft.setAttribute('opacity', Math.sin(ph * Math.PI).toFixed(3));
    });

    // --- idle breathing + click hops for every kid
    kids.forEach((kd, i) => {
      const h = t - kd.hopAt;
      const hop = h >= 0 && h < 0.6 ? Math.sin((h / 0.6) * Math.PI) * 12 : 0;
      const extra = kd === thinker ? jump : 0;
      kd.pose(0, -hop - extra + Math.sin(t * 2 + i) * 0.4);
    });
  }

  /* ---------------- Start / pause ---------------- */
  const scenesEls = [gb, gs, gt, gr];
  let t0 = 0;
  let raf = 0;
  let visible = true;
  const loop = (ts) => {
    if (!t0) t0 = ts;
    update((ts - t0) / 1000);
    if (visible) raf = requestAnimationFrame(loop);
  };

  update(reduced ? 3.2 : 0);
  setTimeout(() => {
    scenesEls.forEach((g, i) => setTimeout(() => g.classList.add('show'), i * 180));
    if (!reduced) raf = requestAnimationFrame(loop);
  }, reduced ? 0 : 1900);

  new IntersectionObserver(([en]) => {
    const was = visible;
    visible = en.isIntersecting;
    if (visible && !was && !reduced) {
      const pausedAt = now;
      t0 = 0;
      raf = requestAnimationFrame((ts) => { t0 = ts - pausedAt * 1000; loop(ts); });
    }
  }).observe(document.getElementById('hero'));
})();
