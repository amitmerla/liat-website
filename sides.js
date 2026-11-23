/* =========================================================
   Floating photo scenes on both sides of the first screen
   LEFT  : a kid pulls a rope → theatre curtain rises over a photo
   RIGHT : a kid with a paint roller paints the photo onto the wall,
           then paints over it in a brand colour for the next one
   ========================================================= */
(() => {
  'use strict';
  const A = window.Amnuti;
  const L = document.getElementById('sideLeft');
  const R = document.getElementById('sideRight');
  if (!A || !L || !R) return;
  const { makeKid, el } = A;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const bounceOut = (t) => {
    const n = 7.5625, d = 2.75;
    if (t < 1 / d) return n * t * t;
    if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75;
    if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375;
    return n * (t -= 2.625 / d) * t + 0.984375;
  };

  /* ---------------- Photo deck (no repeats, never the same on both sides) ---------------- */
  const PHOTOS = Array.from({ length: 10 }, (_, i) => `assets/img/thumb/m${i + 1}.jpg`);
  PHOTOS.forEach((src) => { const im = new Image(); im.src = src; });
  const shuffle = (a) => {
    for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };
  let deck = [];
  const showing = { L: null, R: null };
  function nextPhoto(side) {
    const other = showing[side === 'L' ? 'R' : 'L'];
    if (deck.length < 3) deck = shuffle(PHOTOS.slice()).concat(deck);
    let i = deck.length - 1;
    while (i >= 0 && (deck[i] === other || deck[i] === showing[side])) i--;
    const p = deck.splice(i < 0 ? deck.length - 1 : i, 1)[0];
    showing[side] = p;
    return p;
  }

  const FX = 20, FY = 20, FW = 220, FH = 165; // photo area inside each frame
  const CX = FX + FW / 2, CY = FY + FH / 2;

  function baseDefs(svg, id) {
    const defs = el('defs', {}, svg);
    const clip = el('clipPath', { id: `clip-${id}` }, defs);
    el('rect', { x: FX, y: FY, width: FW, height: FH, rx: 12 }, clip);
    return defs;
  }

  /* =========================================================
     LEFT — rope + curtain
     ========================================================= */
  const defsL = baseDefs(L, 'L');
  const grad = el('linearGradient', { id: 'curtainGrad', x1: 0, y1: 0, x2: 22, y2: 0, gradientUnits: 'userSpaceOnUse', spreadMethod: 'repeat' }, defsL);
  [[0, '#55205a'], [0.5, '#a64fa8'], [1, '#55205a']].forEach(([o, c]) => el('stop', { offset: o, 'stop-color': c }, grad));

  el('ellipse', { cx: 236, cy: 331, rx: 24, ry: 4.5, class: 'side-shadow' }, L);
  el('circle', { cx: 130, cy: 4, r: 3, class: 'nail' }, L);
  const swingG = el('g', {}, L);
  el('path', { d: 'M 130 4 L 40 14 M 130 4 L 220 14', class: 'hang-string' }, swingG);
  el('rect', { x: FX - 7, y: FY - 7, width: FW + 14, height: FH + 14, rx: 18, class: 'frame-back' }, swingG);
  const photoL = el('g', { 'clip-path': 'url(#clip-L)' }, swingG);
  el('rect', { x: FX, y: FY, width: FW, height: FH, class: 'photo-bg' }, photoL);
  const imgL = el('image', { x: FX, y: FY, width: FW, height: FH, preserveAspectRatio: 'xMidYMid slice' }, photoL);
  const curtRect = el('rect', { x: FX, y: FY, width: FW, fill: 'url(#curtainGrad)' }, photoL);
  const scallop = el('path', { fill: 'url(#curtainGrad)' }, photoL);
  const fringe = el('path', { class: 'fringe' }, photoL);
  // valance (fixed drape on top)
  let vd = `M ${FX - 7} ${FY - 7} H ${FX + FW + 7} V ${FY + 6}`;
  const VN = 9, VW = (FW + 14) / VN;
  for (let i = 0; i < VN; i++) {
    const x = FX + FW + 7 - i * VW;
    vd += ` Q ${x - VW / 2} ${FY + 19} ${x - VW} ${FY + 6}`;
  }
  el('path', { d: vd + ' Z', class: 'valance' }, swingG);
  el('path', { d: `M ${FX - 3} ${FY - 3} H ${FX + FW + 3}`, class: 'gold' }, swingG);
  // sparkles that twinkle when the photo is revealed
  const twinkles = [[12, 60], [248, 118], [30, 200], [200, 4], [70, 196]].map(([x, y]) =>
    el('path', { d: 'M0 -6 L1.6 -1.6 L6 0 L1.6 1.6 L0 6 L-1.6 1.6 L-6 0 L-1.6 -1.6Z', class: 'twinkle', transform: `translate(${x} ${y}) scale(0)` }, L)
  );
  // pulley + rope
  el('circle', { cx: 252, cy: 13, r: 5.5, class: 'pulley' }, L);
  const rope = el('path', { class: 'rope' }, L);
  const tassel = el('path', { d: 'M -3 0 H 3 L 4.5 9 Q 0 12 -4.5 9 Z', class: 'tassel' }, L);

  const puller = makeKid(L, { x: 236, y: 328, s: 1.6, flip: true, pose: 'stand', shirt: '#f39a3b', hair: 'pony', hairColor: '#3b2a20', skin: '#d9a074', pants: '#3e6fb0' });
  const PS = 1.6;
  const handTo = (kid, kx, ky, flip, which, hx, hy) =>
    kid.arm(which, ((hx - kx) / PS) * (flip ? -1 : 1), (hy - ky) / PS + 27);

  function setCurtain(h) {
    curtRect.setAttribute('height', Math.max(0, h));
    const y = FY + h;
    let d = `M ${FX} ${y - 1}`;
    let f = `M ${FX} ${y + 4}`;
    for (let x = FX; x < FX + FW; x += 22) {
      d += ` Q ${x + 11} ${y + 8} ${x + 22} ${y - 1}`;
      f += ` Q ${x + 11} ${y + 12} ${x + 22} ${y + 4}`;
    }
    scallop.setAttribute('d', d + ` V ${y - 2} H ${FX} Z`);
    fringe.setAttribute('d', f);
  }

  let ropeOffset = 0;
  let lastLT = 0;
  let cycleL = -1;
  const L_T = 4.4;

  function updateLeft(t) {
    const cyc = Math.floor(t / L_T);
    const ct = t - cyc * L_T;
    if (cyc !== cycleL) { cycleL = cyc; imgL.setAttribute('href', nextPhoto('L')); }

    let h = FH; // curtain height
    let lean = 0;
    let fy, by; // front/back hand heights (world)
    const dt = Math.max(0, t - lastLT);
    lastLT = t;
    let tw = 0;

    if (ct < 1.0) { // pull, hand over hand
      const p = ct / 1.0;
      h = FH * (1 - easeOut(p)) + 4 * easeOut(p);
      const q = (ct * 2.4) % 1;
      fy = lerp(250, 292, q);
      by = lerp(292, 250, q);
      lean = -7 * Math.sin(p * Math.PI);
      ropeOffset -= dt * 120;
    } else if (ct < 3.6) { // reveal & admire
      h = 4;
      const ht = ct - 1.0;
      const cheer = ht < 0.7;
      fy = cheer ? 254 + Math.sin(ht * 20) * 4 : 272;
      by = 276;
      tw = Math.min(1, ht * 3) * (ct > 3.2 ? (3.6 - ct) / 0.4 : 1);
    } else if (ct < 4.1) { // curtain drops
      const p = (ct - 3.6) / 0.5;
      h = 4 + (FH - 4) * bounceOut(p);
      fy = 262; by = 262;
      ropeOffset += dt * 90;
    } else {
      fy = 274; by = 278;
    }
    setCurtain(h);

    // gentle swing after the reveal
    const st = ct - 1.0;
    const swing = st > 0 && st < 3 ? Math.sin(st * 7) * 1.8 * Math.exp(-st * 1.4) : 0;
    swingG.setAttribute('transform', `rotate(${swing.toFixed(3)} 130 4)`);
    // Ken Burns on the photo while visible
    const kb = 1 + clamp((ct - 0.6) / 3) * 0.07;
    imgL.setAttribute('transform', `translate(${CX} ${CY}) scale(${kb.toFixed(4)}) translate(${-CX} ${-CY})`);

    puller.place(236, 328, lean, true);
    handTo(puller, 236, 328, true, 'f', 252, fy);
    handTo(puller, 236, 328, true, 'b', 251, by);
    puller.tilt(ct < 1 ? -6 : ct < 3.6 ? 6 : 0);

    // rope: from pulley to just below the lowest hand, with moving twist pattern
    const end = Math.max(fy, by) + 22;
    rope.setAttribute('d', `M 252 18 V ${end}`);
    rope.style.strokeDashoffset = ropeOffset.toFixed(1);
    tassel.setAttribute('transform', `translate(252 ${end}) rotate(${Math.sin(t * 5) * 6})`);

    twinkles.forEach((s, i) => {
      const k = tw * Math.max(0, Math.sin(t * 5 + i * 1.7));
      const [x, y] = [[12, 60], [248, 118], [30, 200], [200, 4], [70, 196]][i];
      s.setAttribute('transform', `translate(${x} ${y}) scale(${k.toFixed(3)}) rotate(${t * 60})`);
    });
  }

  /* =========================================================
     RIGHT — paint roller
     ========================================================= */
  const defsR = baseDefs(R, 'R');
  const bandsClip = el('clipPath', { id: 'bands-R' }, defsR);
  const COLS = 5, CW = FW / COLS;
  const bands = Array.from({ length: COLS }, (_, j) =>
    el('rect', { x: FX + FW - CW * (j + 1) - 0.5, y: FY + FH, width: CW + 1, height: 0 }, bandsClip)
  );

  el('ellipse', { cx: 130, cy: 331, rx: 30, ry: 4.5, class: 'side-shadow' }, R);
  el('rect', { x: FX - 7, y: FY - 7, width: FW + 14, height: FH + 14, rx: 18, class: 'frame-back' }, R);
  const canvasG = el('g', { 'clip-path': 'url(#clip-R)' }, R);
  const base = el('rect', { x: FX, y: FY, width: FW, height: FH }, canvasG);
  const imgWrap = el('g', { 'clip-path': 'url(#bands-R)' }, canvasG);
  const imgR = el('image', { x: FX, y: FY, width: FW, height: FH, preserveAspectRatio: 'xMidYMid slice' }, imgWrap);
  const drip = el('path', {}, canvasG);
  // tape on the corners
  [[FX + 4, FY - 4, -35], [FX + FW - 4, FY - 4, 35]].forEach(([x, y, r]) =>
    el('rect', { x: -12, y: -4, width: 24, height: 8, rx: 1.5, class: 'tape', transform: `translate(${x} ${y}) rotate(${r})` }, R)
  );
  // paint tray on the floor
  el('path', { d: 'M 214 318 L 248 318 L 244 330 L 218 330 Z', class: 'tray' }, R);
  const trayPaint = el('path', { d: 'M 217 320 L 245 320 L 244 323 L 218 323 Z' }, R);

  const pole = el('path', { class: 'pole' }, R);
  const painter = makeKid(R, { x: 130, y: 328, s: 1.6, pose: 'stand', shirt: '#9fcb50', hair: 'curly', hairColor: '#1d1d1f', skin: '#a86b45', pants: '#38425a' });
  const roller = el('g', {}, R);
  el('path', { d: 'M 0 5 V 14', class: 'roller-frame' }, roller);
  const rollerHead = el('rect', { x: -24, y: -6, width: 48, height: 12, rx: 6, class: 'roller-head' }, roller);
  const splats = Array.from({ length: 6 }, () => el('circle', { r: 2.2, opacity: 0 }, R));
  let splatState = [];

  const PAINTS = ['#8e3e8f', '#f39a3b', '#6fb1e6', '#9fcb50', '#ff7aa8', '#f7c548'];
  let paintIdx = 0;
  let baseColor = '#f7c548';
  let paint = PAINTS[0];
  let drips = [];
  const newDrips = () => { drips = Array.from({ length: 12 }, () => 4 + Math.random() * 20); };
  newDrips();
  let cycleR = -1;
  let lastStroke = -1;
  const R_T = 4.8;
  let kidX = 130;

  function colX(j) { return FX + FW - CW * (j + 0.5); }

  function updateRight(t) {
    if (t < 0) { // waiting for its turn: plain coloured wall
      base.setAttribute('fill', baseColor);
      bands.forEach((b) => b.setAttribute('height', 0));
      drip.setAttribute('d', '');
      placeRoller(t, 200, 300, false);
      return;
    }
    const cyc = Math.floor(t / R_T);
    const ct = t - cyc * R_T;
    if (cyc !== cycleR) {
      if (cycleR >= 0) { baseColor = paint; paintIdx = (paintIdx + 1) % PAINTS.length; paint = PAINTS[paintIdx]; }
      cycleR = cyc;
      imgR.setAttribute('href', nextPhoto('R'));
      newDrips();
      lastStroke = -1;
    }
    base.setAttribute('fill', baseColor);
    rollerHead.setAttribute('fill', paint);
    trayPaint.setAttribute('fill', paint);

    let rx, ry;
    let dripY = -1;
    if (ct < 2.5) { // five strokes, right → left
      const j = Math.min(COLS - 1, Math.floor(ct / 0.5));
      const sp = (ct - j * 0.5) / 0.5;
      bands.forEach((b, k) => {
        if (k < j) { b.setAttribute('y', FY - 2); b.setAttribute('height', FH + 4); }
        else if (k > j) b.setAttribute('height', 0);
      });
      if (sp < 0.22) { // travel to the bottom of the next column
        const q = easeInOut(sp / 0.22);
        const fx = j === 0 ? 228 : colX(j - 1);
        const fy = j === 0 ? 300 : FY + 6;
        rx = lerp(fx, colX(j), q);
        ry = lerp(fy, FY + FH - 6, q) - Math.sin(q * Math.PI) * 14;
        bands[j].setAttribute('height', 0);
      } else { // paint upward
        const q = easeInOut((sp - 0.22) / 0.78);
        rx = colX(j) + Math.sin(q * Math.PI * 3) * 2;
        ry = lerp(FY + FH - 6, FY + 6, q);
        bands[j].setAttribute('y', ry - 6);
        bands[j].setAttribute('height', FY + FH + 2 - (ry - 6));
        if (q > 0.97 && lastStroke !== j) { lastStroke = j; splat(rx, FY + 4, t); }
      }
    } else if (ct < 3.7) { // admire
      bands.forEach((b) => { b.setAttribute('y', FY - 2); b.setAttribute('height', FH + 4); });
      const q = easeInOut(clamp((ct - 2.5) / 0.4));
      rx = lerp(colX(COLS - 1), 228, q);
      ry = lerp(FY + 6, 296, q);
    } else if (ct < 4.5) { // paint over with the next colour
      const p = easeInOut((ct - 3.7) / 0.8);
      dripY = FY - 4 + (FH + 30) * p;
      rx = CX + Math.sin(p * Math.PI * 4) * 82;
      ry = Math.min(dripY - 4, FY + FH - 6);
    } else {
      dripY = FY + FH + 30;
      const q = easeInOut((ct - 4.5) / 0.3);
      rx = lerp(CX, 228, q);
      ry = lerp(FY + FH - 6, 300, q);
    }

    if (dripY > 0) {
      let d = `M ${FX - 2} ${FY - 2} H ${FX + FW + 2} V ${dripY}`;
      const sw = (FW + 4) / drips.length;
      drips.forEach((dd, i) => {
        const x0 = FX + FW + 2 - i * sw;
        d += ` Q ${x0 - sw / 2} ${dripY + dd} ${x0 - sw} ${dripY}`;
      });
      drip.setAttribute('d', d + ` V ${FY - 2} Z`);
      drip.setAttribute('fill', paint);
    } else drip.setAttribute('d', '');

    // Ken Burns
    const kb = 1 + clamp(ct / 4) * 0.06;
    imgR.setAttribute('transform', `translate(${CX} ${CY}) scale(${kb.toFixed(4)}) translate(${-CX} ${-CY})`);

    placeRoller(t, rx, ry, ct > 2.6 && ct < 3.6);
    updateSplats(t);
  }

  function placeRoller(t, rx, ry, happy) {
    roller.setAttribute('transform', `translate(${rx.toFixed(2)} ${ry.toFixed(2)})`);
    // the painter follows the roller along the wall
    kidX = lerp(kidX, clamp(130 + (rx - 130) * 0.55, 48, 200), 0.12);
    const ky = 328 - (happy ? Math.abs(Math.sin(t * 9)) * 6 : 0);
    const flip = rx > kidX;
    painter.place(kidX, ky, clamp((rx - kidX) / 12, -8, 8), flip);
    // hands sit on the pole, ~22 units from the shoulder towards the roller
    const sx = kidX, sy = ky - 27 * PS;
    const bx = rx, byy = ry + 14;
    const len = Math.hypot(bx - sx, byy - sy) || 1;
    const ux = (bx - sx) / len, uy = (byy - sy) / len;
    const hx = sx + ux * 20, hy = sy + uy * 20;
    handTo(painter, kidX, ky, flip, 'f', hx + ux * 6, hy + uy * 6);
    handTo(painter, kidX, ky, flip, 'b', hx - ux * 4, hy - uy * 4);
    pole.setAttribute('d', `M ${bx.toFixed(2)} ${byy.toFixed(2)} L ${(hx - ux * 10).toFixed(2)} ${(hy - uy * 10).toFixed(2)}`);
    painter.tilt(happy ? 8 : -10);
  }

  function splat(x, y, t) {
    splatState = splats.map(() => ({
      x, y, t0: t,
      vx: (Math.random() - 0.5) * 120,
      vy: -40 - Math.random() * 60,
    }));
    splats.forEach((s) => s.setAttribute('fill', paint));
  }
  function updateSplats(t) {
    splats.forEach((s, i) => {
      const p = splatState[i];
      if (!p) return;
      const dt = t - p.t0;
      if (dt > 0.7) { s.setAttribute('opacity', 0); return; }
      s.setAttribute('cx', p.x + p.vx * dt);
      s.setAttribute('cy', p.y + p.vy * dt + 260 * dt * dt);
      s.setAttribute('opacity', 1 - dt / 0.7);
    });
  }

  /* ---------------- Loop, pause off-screen ---------------- */
  const R_OFFSET = 2.2; // right side starts later so both never change together
  let now = 0;
  function update(t) {
    now = t;
    updateLeft(t);
    updateRight(t - R_OFFSET);
  }

  if (reduced) {
    update(2.0 + R_OFFSET); // curtain up, wall fully painted
    updateLeft(2.0);
    return;
  }
  update(0);

  let t0 = 0;
  let visible = true;
  const loop = (ts) => {
    if (!t0) t0 = ts - now * 1000;
    update((ts - t0) / 1000);
    if (visible) requestAnimationFrame(loop);
  };
  setTimeout(() => requestAnimationFrame(loop), 1500);

  const hero = document.getElementById('hero');
  new IntersectionObserver(([en]) => {
    const was = visible;
    visible = en.isIntersecting;
    if (visible && !was) { t0 = 0; requestAnimationFrame(loop); }
  }).observe(hero);

  /* ---------------- Scroll drift + pointer tilt ---------------- */
  const scrollers = [...document.querySelectorAll('.side__scroll')];
  const svgs = [L, R];
  addEventListener('scroll', () => {
    const p = clamp(scrollY / (innerHeight * 0.8));
    scrollers.forEach((s, i) => {
      s.style.transform = `translate3d(${(i ? 1 : -1) * p * 40}px, ${p * -70}px, 0)`;
      s.style.opacity = String(1 - p * 1.1);
    });
  }, { passive: true });

  if (matchMedia('(hover: hover)').matches) {
    hero.addEventListener('pointermove', (e) => {
      const dx = e.clientX / innerWidth - 0.5;
      const dy = e.clientY / innerHeight - 0.5;
      svgs.forEach((s, i) => {
        s.style.transform = `perspective(800px) rotateY(${dx * (i ? -12 : 12)}deg) rotateX(${dy * -8}deg)`;
      });
    });
    hero.addEventListener('pointerleave', () => svgs.forEach((s) => { s.style.transform = ''; }));
  }
})();
