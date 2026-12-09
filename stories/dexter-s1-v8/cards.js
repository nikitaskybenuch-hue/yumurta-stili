
// ---------------------------------------------------------------- CARDS: the motion-graphics layer (drawn on its own transparent layer)
export function overlayCards(g, t, ctx) {
  const { W: Wd, H: Hd } = ctx, a = A, s = Wd / 1080;
  const cl = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));
  const E = {
    out: x => 1 - Math.pow(1 - cl(x), 3),
    back: x => { x = cl(x); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); },
    io: x => { x = cl(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; },
    el: x => { x = cl(x); return x === 0 || x === 1 ? x : Math.pow(2, -9 * x) * Math.sin((x * 10 - .75) * (2 * Math.PI / 3)) + 1; },
  };
  const win = (t0, t1, inD = .45, outD = .35) => (t < t0 || t > t1) ? null : { i: cl((t - t0) / inD), o: cl((t1 - t) / outD), age: t - t0, left: t1 - t };
  const SANS = 'Inter, "Segoe UI Black", sans-serif', SERIF = '"DejaVu Serif", "Liberation Serif", Georgia, serif';
  const font = (w, sz, fam = SANS, it = '') => `${it ? it + ' ' : ''}${w} ${sz * s}px ${fam}`;
  const shOn = (c = 'rgba(0,0,0,.55)', b = 24, y = 10) => { g.shadowColor = c; g.shadowBlur = b * s; g.shadowOffsetY = y * s; };
  const shOff = () => { g.shadowColor = 'transparent'; g.shadowBlur = 0; g.shadowOffsetY = 0; };
  const hash = (i, k) => { const z = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return z - Math.floor(z); };
  const txt = (str, x, y, size, o = {}) => {
    g.save(); g.font = font(o.w || 900, size, o.fam, o.it); g.textAlign = o.align || 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    if (o.ls) g.letterSpacing = o.ls * s + 'px';
    if (o.sh) shOn(o.shc, o.shb ?? 16, o.shy ?? 6);
    if (o.stroke) { g.strokeStyle = o.stroke; g.lineWidth = (o.sw ?? size * .16) * s; g.strokeText(str, x, y); }
    g.fillStyle = o.fill || '#ffffff'; g.fillText(str, x, y); g.restore();
  };
  const panel = (x, y, w, h, o = {}) => {                                           // a glass panel with a gold edge, a soft gloss and an accent bar
    g.save(); shOn('rgba(0,0,0,.6)', 30, 14);
    const gr = g.createLinearGradient(x, y, x, y + h); gr.addColorStop(0, o.top || 'rgba(40,20,56,.9)'); gr.addColorStop(1, o.bot || 'rgba(14,8,26,.94)');
    g.fillStyle = gr; g.beginPath(); g.roundRect(x, y, w, h, (o.r ?? 30) * s); g.fill(); shOff();
    const eg = g.createLinearGradient(x, y, x + w, y + h); eg.addColorStop(0, o.edgeA || '#ffd774'); eg.addColorStop(.5, 'rgba(255,255,255,.35)'); eg.addColorStop(1, o.edgeA || '#ffd774');
    g.strokeStyle = eg; g.lineWidth = 3.5 * s; g.stroke(); g.save(); g.clip();
    const gl = g.createLinearGradient(0, y, 0, y + h * .55); gl.addColorStop(0, 'rgba(255,255,255,.16)'); gl.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gl; g.fillRect(x, y, w, h * .55);
    if (o.accent) { g.fillStyle = o.accent; g.fillRect(x, y, 14 * s, h); } g.restore(); g.restore();
  };

  // ---------- the progress bar: it fills as the story moves and ends on a flag, THE CHOICE
  if (t < a('вопрос') + .3) {
    const x0 = 56 * s, x1 = Wd - 56 * s, y = 30 * s, h = 12 * s, p = cl(t / DUR), fx = x0 + (x1 - x0) * (a('вопрос') / DUR);
    g.save(); g.fillStyle = 'rgba(10,6,20,.6)'; g.beginPath(); g.roundRect(x0, y, x1 - x0, h, h / 2); g.fill();
    const fw = (x1 - x0) * p; if (fw > h) { const gr = g.createLinearGradient(x0, 0, x1, 0); gr.addColorStop(0, '#ff6a7a'); gr.addColorStop(1, '#e01c2e'); shOn('rgba(255,40,60,.9)', 16, 0); g.fillStyle = gr; g.beginPath(); g.roundRect(x0, y, fw, h, h / 2); g.fill(); shOff(); }
    for (const c of [a('Знакомьтесь'), a('Приёмный'), a('началось'), a('Но', 2), a('поворот')]) { const cx = x0 + (x1 - x0) * (c / DUR); g.fillStyle = t >= c ? '#ffffff' : 'rgba(255,255,255,.35)'; g.beginPath(); g.arc(cx, y + h / 2, 5 * s, 0, 6.29); g.fill(); }
    const pul = 1 + .15 * Math.sin(t * 6); g.translate(fx, y + h / 2); g.scale(pul, pul); shOn('rgba(255,215,116,.9)', 18, 0); g.fillStyle = '#ffd774'; g.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 9 * s : 20 * s, an = -Math.PI / 2 + k * Math.PI / 5; g.lineTo(Math.cos(an) * r, Math.sin(an) * r); } g.closePath(); g.fill(); shOff(); g.restore();
    if (t < a('вопрос')) txt('ВЫБОР', fx, y + 58 * s, 24, { fill: '#ffd774', stroke: '#140808', ls: 2 });
  }

  // ---------- the promise: "watch to the end"
  { const w = win(a('Досмотри') - .1, a('самому') + .5, .5, .4);
    if (w) { const e = E.back(w.i), ex = E.io(1 - w.o), py = Hd * .115 + (1 - e) * -Hd * .2 - ex * Hd * .15, pw = Wd * .86, ph = 168 * s;
      g.save(); g.globalAlpha = cl(w.i * 2) * cl(w.o * 2); panel(Wd / 2 - pw / 2, py - ph / 2, pw, ph, { accent: '#e01c2e', edgeA: '#ff5a6a' });
      const ex0 = Wd / 2 - pw / 2 + 92 * s, ey = py; g.fillStyle = '#fff'; g.beginPath(); g.ellipse(ex0, ey, 44 * s, 26 * s, 0, 0, 6.29); g.fill(); g.fillStyle = '#e01c2e'; g.beginPath(); g.arc(ex0 + Math.sin(t * 3) * 7 * s, ey, 17 * s, 0, 6.29); g.fill(); g.fillStyle = '#140808'; g.beginPath(); g.arc(ex0 + Math.sin(t * 3) * 7 * s, ey, 8 * s, 0, 6.29); g.fill();
      txt('ДОСМОТРИ ДО КОНЦА', Wd / 2 + 60 * s, py - 20 * s, 56, { fill: '#ffd774', ls: 1 }); txt('в финале выбирать будешь ты', Wd / 2 + 60 * s, py + 40 * s, 34, { fill: '#ffffff', w: 700 }); g.restore(); } }

  // ---------- the DEXTER title: letters pop in, blood runs down from every one of them
  { const w = win(a('Знакомьтесь') + .05, a('Декстер') + 1.6, .3, .3);
    if (w) { const size = 150, word = 'DEXTER', y = Hd * .092; g.save(); g.font = font(900, size); g.letterSpacing = 6 * s + 'px'; const ws = [...word].map(c => g.measureText(c).width), tot = ws.reduce((p, q) => p + q, 0); g.restore();
      g.save(); g.globalAlpha = cl(w.o * 2); let x = Wd / 2 - tot / 2;
      g.fillStyle = 'rgba(120,6,16,.55)'; for (let k = 0; k < 4; k++) { g.beginPath(); g.ellipse(Wd / 2 + (k - 1.5) * 150 * s, y + 6 * s, (90 + k * 14) * s * E.out(w.age / .5), 56 * s * E.out(w.age / .5), 0, 0, 6.29); g.fill(); }
      [...word].forEach((c, i) => { const k = E.back((w.age - i * .06) / .38), cx = x + ws[i] / 2; x += ws[i];
        g.save(); g.translate(cx, y); g.scale(.4 + .6 * k, .4 + .6 * k); g.globalAlpha *= cl(k * 2); txt(c, 0, 0, size, { fill: '#e8142a', stroke: '#140404', sw: 20, sh: true, shc: 'rgba(0,0,0,.65)', shb: 20, shy: 10 }); g.restore();
        const len = (30 + 95 * hash(i, 3)) * s * E.out((w.age - .5 - i * .05) / 1.0); if (len > 2) { const dx = cx + (hash(i, 7) - .5) * 30 * s, top = y + size * .32 * s; g.fillStyle = '#e8142a'; g.strokeStyle = '#140404'; g.lineWidth = 4 * s;
          g.beginPath(); g.moveTo(dx - 9 * s, top); g.quadraticCurveTo(dx - 4 * s, top + len * .6, dx - 6 * s, top + len); g.arc(dx, top + len, 6 * s, Math.PI, 0, true); g.quadraticCurveTo(dx + 4 * s, top + len * .6, dx + 9 * s, top); g.closePath(); g.fill(); } });
      const k2 = E.back((w.age - .55) / .4), pw = 560 * s, ph = 56 * s; g.globalAlpha = cl(w.o * 2) * cl(k2 * 2); g.translate(Wd / 2, y + 128 * s); g.scale(k2, k2); g.fillStyle = 'rgba(20,8,24,.82)'; g.strokeStyle = '#ffd774'; g.lineWidth = 3 * s; g.beginPath(); g.roundRect(-pw / 2, -ph / 2, pw, ph, ph / 2); g.fill(); g.stroke(); txt('1 СЕЗОН  ·  SHOWTIME  ·  2006', 0, 1 * s, 28, { fill: '#ffd774', ls: 1.5 }); g.restore(); } }

  // ---------- Dexter's ID card
  { const w = win(a('Декстер') + .2, a('Эксперт') + 1.5, .5, .4);
    if (w) { const e = E.back(w.i), ex = E.io(1 - w.o), cw = 880 * s, ch = 250 * s, cx = Wd / 2 + (1 - e) * -Wd * .9 + ex * Wd * .9, cy = Hd * .235;
      g.save(); g.translate(cx, cy); g.rotate(-.03 + (1 - e) * -.18); shOn('rgba(0,0,0,.6)', 30, 16);
      g.fillStyle = '#f2e8cc'; g.beginPath(); g.roundRect(-cw / 2, -ch / 2, cw, ch, 22 * s); g.fill(); shOff(); g.strokeStyle = '#2a1a2c'; g.lineWidth = 4 * s; g.stroke(); g.save(); g.clip();
      g.fillStyle = '#14284a'; g.fillRect(-cw / 2, -ch / 2, cw, 56 * s); g.fillStyle = '#ffd774'; g.fillRect(-cw / 2, -ch / 2 + 56 * s, cw, 5 * s);
      txt('MIAMI METRO  ·  ОТДЕЛ ЭКСПЕРТИЗЫ', 0, -ch / 2 + 29 * s, 28, { fill: '#ffd774', ls: 2 });
      g.fillStyle = '#c8d8e8'; g.fillRect(-cw / 2 + 28 * s, -ch / 2 + 86 * s, 150 * s, 140 * s); g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(-cw / 2 + 103 * s, -ch / 2 + 160 * s, 48 * s, 52 * s, 0, 0, 6.29); g.fill(); g.strokeStyle = '#2a1a2c'; g.lineWidth = 5 * s; g.stroke();
      g.fillStyle = '#2a1d18'; g.beginPath(); g.ellipse(-cw / 2 + 103 * s, -ch / 2 + 130 * s, 48 * s, 24 * s, 0, 0, 6.29); g.fill(); g.fillStyle = '#2a1a2c'; g.fillRect(-cw / 2 + 80 * s, -ch / 2 + 158 * s, 14 * s, 5 * s); g.fillRect(-cw / 2 + 112 * s, -ch / 2 + 158 * s, 14 * s, 5 * s);
      const tx = -cw / 2 + 216 * s, name = 'МОРГАН, ДЕКСТЕР', n = Math.floor(name.length * cl((w.age - .35) / .6));
      txt(name.slice(0, n), tx, -ch / 2 + 110 * s, 52, { fill: '#2a1a2c', align: 'left', ls: 1 }); txt('эксперт-криминалист · анализ следов крови', tx, -ch / 2 + 160 * s, 28, { fill: '#5a4a6a', align: 'left', w: 700 });
      g.fillStyle = '#2a1a2c'; for (let k = 0; k < 28; k++) g.fillRect(tx + k * 9 * s, -ch / 2 + 190 * s, (hash(k, 4) > .5 ? 5 : 2.5) * s, 38 * s); txt('ID 0417', cw / 2 - 150 * s, -ch / 2 + 212 * s, 26, { fill: '#5a4a6a', ls: 2 });
      g.restore(); g.fillStyle = '#e8b83a'; g.strokeStyle = '#6a4a10'; g.lineWidth = 4 * s; g.beginPath(); g.arc(cw / 2 - 70 * s, -ch / 2 + 128 * s, 38 * s, 0, 6.29); g.fill(); g.stroke(); txt('★', cw / 2 - 70 * s, -ch / 2 + 130 * s, 44, { fill: '#6a4a10' });
      g.restore(); } }

  // ---------- the Dark Passenger: a glitching title
  { const w = win(a('Тёмным') + .1, a('Оно') - .2, .3, .3);
    if (w) { const j = Math.floor(t * 24), off = (hash(j, 1) - .5) * 14 * s * (hash(j, 2) > .6 ? 1.6 : .5), y = Hd * .165, sc = 1 + .03 * Math.sin(t * 20) * (hash(j, 5) > .8 ? 2 : 0);
      g.save(); g.globalAlpha = cl(w.i * 2) * cl(w.o * 2); g.translate(Wd / 2, y); g.scale(sc, sc);
      g.globalCompositeOperation = 'lighter'; txt('ТЁМНЫЙ ПАССАЖИР', -off, 0, 78, { fill: '#ff2a6a', ls: 2 }); txt('ТЁМНЫЙ ПАССАЖИР', off, 0, 78, { fill: '#2affd8', ls: 2 }); g.globalCompositeOperation = 'source-over';
      txt('ТЁМНЫЙ ПАССАЖИР', 0, 0, 78, { fill: '#e8fff6', ls: 2, sh: true, shc: 'rgba(40,255,190,.9)', shb: 34, shy: 0 });
      g.beginPath(); g.rect(-Wd / 2, -60 * s, Wd, 120 * s); g.clip(); g.fillStyle = 'rgba(0,20,16,.28)'; for (let yy = -60; yy < 60; yy += 6) g.fillRect(-Wd / 2, yy * s, Wd, 2 * s); g.restore();
      g.save(); g.globalAlpha = cl(w.i * 2) * cl(w.o * 2); txt('живёт внутри него', Wd / 2, y + 66 * s, 30, { fill: '#8affd8', w: 700, ls: 3 }); g.restore(); } }

  // ---------- Harry's Code: a notebook that opens, the rules are written in ink, a stamp lands
  { const t0 = a('Кодекс') - .05, t1 = a('заслужил') + 1.7, w = win(t0, t1, .5, .4);
    if (w) { const slide = E.back(w.i), sink = E.io(1 - w.o), nw = 910 * s, nh = 470 * s, cx = Wd / 2, cy = Hd * .205 + (1 - slide) * Hd * .45 + sink * Hd * .45, fl = E.io((w.age - .55) / .5);
      g.save(); g.globalAlpha = cl(w.o * 2.5); g.translate(cx, cy); g.rotate(-.035 + (1 - slide) * .22); shOn('rgba(0,0,0,.65)', 40, 22);
      if (fl < .5) { g.save(); g.scale(1 - 2 * fl, 1);                                                                        // the cover
        const cg = g.createLinearGradient(-nw / 2, 0, nw / 2, 0); cg.addColorStop(0, '#5a0e1a'); cg.addColorStop(.5, '#7a1626'); cg.addColorStop(1, '#4a0a14'); g.fillStyle = cg; g.beginPath(); g.roundRect(-nw / 2, -nh / 2, nw, nh, 26 * s); g.fill(); shOff();
        g.strokeStyle = '#e8b83a'; g.lineWidth = 5 * s; g.beginPath(); g.roundRect(-nw / 2 + 24 * s, -nh / 2 + 24 * s, nw - 48 * s, nh - 48 * s, 14 * s); g.stroke(); txt('КОДЕКС', 0, -20 * s, 110, { fill: '#e8b83a', fam: SERIF, ls: 8, sh: true, shc: 'rgba(0,0,0,.5)', shb: 6, shy: 4 }); txt('Г. МОРГАН', 0, 80 * s, 46, { fill: '#c89a2a', fam: SERIF, ls: 6 }); g.restore();
      } else { g.save(); g.scale(2 * fl - 1, 1);                                                                              // the page
        g.fillStyle = '#f6ebc9'; g.beginPath(); g.roundRect(-nw / 2, -nh / 2, nw, nh, 22 * s); g.fill(); shOff(); g.save(); g.clip();
        const pg = g.createLinearGradient(0, -nh / 2, 0, nh / 2); pg.addColorStop(0, 'rgba(255,255,255,.25)'); pg.addColorStop(1, 'rgba(160,120,60,.18)'); g.fillStyle = pg; g.fillRect(-nw / 2, -nh / 2, nw, nh);
        g.strokeStyle = 'rgba(70,110,170,.35)'; g.lineWidth = 2 * s; for (let yy = -nh / 2 + 150 * s; yy < nh / 2; yy += 62 * s) { g.beginPath(); g.moveTo(-nw / 2, yy); g.lineTo(nw / 2, yy); g.stroke(); }
        g.strokeStyle = 'rgba(200,40,50,.55)'; g.lineWidth = 3 * s; g.beginPath(); g.moveTo(-nw / 2 + 90 * s, -nh / 2); g.lineTo(-nw / 2 + 90 * s, nh / 2); g.stroke();
        g.fillStyle = 'rgba(120,80,30,.12)'; g.beginPath(); g.arc(nw / 2 - 120 * s, nh / 2 - 90 * s, 46 * s, 0, 6.29); g.fill(); g.restore();
        for (let k = 0; k < 6; k++) { g.fillStyle = '#9a8a7a'; g.beginPath(); g.arc(-nw / 2 + 36 * s, -nh / 2 + (60 + k * 74) * s, 11 * s, 0, 6.29); g.fill(); }
        const ink = '#2a2a7a', tx = -nw / 2 + 130 * s;
        txt('Кодекс Гарри', tx, -nh / 2 + 78 * s, 74, { fill: '#2a1a2c', fam: SERIF, it: 'italic', align: 'left', w: 800 });
        g.strokeStyle = '#c8202e'; g.lineWidth = 6 * s; g.lineCap = 'round'; g.beginPath(); g.moveTo(tx, -nh / 2 + 126 * s); g.quadraticCurveTo(tx + 250 * s, -nh / 2 + 140 * s, tx + 560 * s * E.out((w.age - .9) / .5), -nh / 2 + 122 * s); g.stroke();
        const rule = (str, r0, yy, mark) => { const k = cl((t - r0) / .7); if (k <= 0) return; g.save(); g.beginPath(); g.rect(tx - 10 * s, yy - 50 * s, (nw - 150 * s) * k, 100 * s); g.clip(); txt(str, tx, yy, 50, { fill: ink, fam: SERIF, it: 'italic', align: 'left', w: 700 }); g.restore();
          if (k < 1) { g.fillStyle = '#140808'; g.beginPath(); g.arc(tx + (nw - 150 * s) * k, yy + 8 * s, 5 * s, 0, 6.29); g.fill(); } else { const m = E.back((t - r0 - .7) / .3); g.save(); g.translate(nw / 2 - 90 * s, yy); g.scale(m, m); g.strokeStyle = '#1e9a4a'; g.lineWidth = 10 * s; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(-28 * s, 2 * s); g.lineTo(-8 * s, 24 * s); g.lineTo(30 * s, -22 * s); g.stroke(); g.restore(); } };
        rule('1.  Не попадись', a('попадись') - .05, -nh / 2 + 200 * s); rule('2.  Только виновные', a('выбирай') - .05, -nh / 2 + 292 * s);
        const sk = E.el((t - a('заслужил') - .15) / .5); if (sk > 0) { g.save(); g.translate(nw / 2 - 250 * s, nh / 2 - 70 * s); g.rotate(-.2); g.scale(sk * 1.1, sk * 1.1); g.globalAlpha *= cl(sk * 3); g.strokeStyle = '#c8202e'; g.lineWidth = 7 * s; g.beginPath(); g.roundRect(-170 * s, -42 * s, 340 * s, 84 * s, 12 * s); g.stroke(); txt('ЗАПОМНИ', 0, 3 * s, 54, { fill: '#c8202e', ls: 4 }); g.restore(); }
        g.restore(); }
      for (const sx of [-1, 1]) { g.save(); g.translate(sx * (nw / 2 - 70 * s), -nh / 2 + 6 * s); g.rotate(sx * .5); g.fillStyle = 'rgba(232,214,160,.88)'; g.fillRect(-52 * s, -16 * s, 104 * s, 32 * s); g.restore(); }
      g.restore(); } }

  // ---------- teaser cards: kinetic type
  { const w = win(a('странное') - .1, a('хранит') + 1.0, .4, .3);
    if (w) { const e = E.io(w.i), ex = E.io(1 - w.o), y = Hd * .16, bw = Wd * .92;
      g.save(); g.translate(0, y); g.transform(1, 0, -.18, 1, 0, 0); g.globalAlpha = cl(w.o * 2); shOn('rgba(0,0,0,.6)', 24, 10); g.fillStyle = '#d0101e'; g.fillRect(-Wd * .1 + (1 - e) * -Wd + ex * Wd, -92 * s, bw + Wd * .1, 184 * s); shOff();
      g.fillStyle = '#ffffff'; g.fillRect(-Wd * .1 + (1 - e) * -Wd + ex * Wd, 80 * s, bw + Wd * .1, 8 * s); g.restore();
      ['ЭТО ЕЩЁ', 'НЕ ВСЁ'].forEach((word, i) => { const k = E.el((w.age - .15 - i * .18) / .45), sc = 2.4 - 1.4 * k; if (k <= 0) return; g.save(); g.globalAlpha = cl(w.o * 2) * cl(k * 3); g.translate(Wd / 2, y + (i ? 46 : -42) * s); g.scale(sc, sc); txt(word, 0, 0, 84, { fill: '#ffffff', stroke: '#6a0a14', sw: 16, sh: true, shc: 'rgba(0,0,0,.5)' }); g.restore(); }); } }
  { const w = win(a('вмешивается') - .1, a('вмешивается') + 1.8, .35, .3);
    if (w) { const y = Hd * .15; g.save(); g.globalAlpha = cl(w.o * 2);
      const px = Wd * .82 + (1 - E.out(w.i)) * Wd * .3; g.fillStyle = 'rgba(8,6,16,.9)'; g.beginPath(); g.ellipse(px, y + 10 * s, 120 * s, 150 * s, 0, 0, 6.29); g.fill(); shOn('rgba(80,255,200,.95)', 30, 0); g.fillStyle = '#8affd8'; for (const dx of [-38, 36]) { g.beginPath(); g.ellipse(px + dx * s, y - 10 * s, 18 * s, 11 * s, 0, 0, 6.29); g.fill(); } shOff();
      const fl = Math.sin(t * 40) > .55 && Math.sin(t * 5) > .3 ? .35 : 1; g.globalAlpha *= fl; txt('КТО-ТО ЕЩЁ…', Wd * .42, y, 100, { fill: '#ffffff', stroke: '#2a0a14', sw: 18, sh: true, shc: 'rgba(224,28,46,.85)', shb: 36, shy: 0 }); g.restore(); } }
  { const w = win(a('ухажёра') - .1, a('ухажёра') + 1.9, .4, .3);
    if (w) { const y = Hd * .15, e = E.out(w.i); g.save(); g.globalAlpha = cl(w.o * 2);
      const rg = g.createRadialGradient(Wd / 2, y, 10 * s, Wd / 2, y, 420 * s); rg.addColorStop(0, 'rgba(255,215,116,.28)'); rg.addColorStop(1, 'rgba(255,215,116,0)'); g.fillStyle = rg; g.fillRect(0, y - 300 * s, Wd, 600 * s);
      g.strokeStyle = '#ffd774'; g.lineWidth = 4 * s; for (const [r, k] of [[250, 1], [180, .7]]) { g.globalAlpha = cl(w.o * 2) * .85; g.beginPath(); g.arc(Wd / 2, y, (r + (1 - e) * 220) * s * k, 0, 6.29); g.stroke(); }
      g.globalAlpha = cl(w.o * 2); for (const an of [0, 1.57, 3.14, 4.71]) { g.beginPath(); g.moveTo(Wd / 2 + Math.cos(an) * 160 * s, y + Math.sin(an) * 160 * s); g.lineTo(Wd / 2 + Math.cos(an) * 300 * s, y + Math.sin(an) * 300 * s); g.stroke(); }
      g.translate(Wd / 2, y); g.scale(.6 + .4 * E.el(w.age / .5), .6 + .4 * E.el(w.age / .5)); txt('ЗАПОМНИ ЕГО', 0, 0, 100, { fill: '#ffd774', stroke: '#140808', sw: 18, sh: true, shc: 'rgba(0,0,0,.6)' }); g.restore(); } }

  // ---------- the newspaper
  { const w = win(a('Газеты') + .1, a('безупречно') - .5, .6, .45);
    if (w) { const e = E.out(w.i), ex = E.io(1 - w.o), rot = (1 - e) * -Math.PI * 3 + ex * Math.PI * 1.5 - .05, sc = (.12 + .88 * e) * (1 - ex * .8), pw = 900 * s, ph = 600 * s;
      g.save(); g.globalAlpha = cl(w.o * 3); g.translate(Wd / 2, Hd * .255); g.rotate(rot); g.scale(sc, sc); shOn('rgba(0,0,0,.7)', 40, 24);
      g.fillStyle = '#ece1c4'; g.beginPath(); g.roundRect(-pw / 2, -ph / 2, pw, ph, 10 * s); g.fill(); shOff(); g.save(); g.clip();
      g.fillStyle = 'rgba(150,110,60,.12)'; g.fillRect(-pw / 2, -ph / 2, pw, ph);
      txt('ВЕСТНИК МАЙАМИ', 0, -ph / 2 + 56 * s, 64, { fill: '#1a1218', fam: SERIF, w: 800, ls: 2 }); g.fillStyle = '#1a1218'; g.fillRect(-pw / 2 + 30 * s, -ph / 2 + 100 * s, pw - 60 * s, 5 * s); g.fillRect(-pw / 2 + 30 * s, -ph / 2 + 112 * s, pw - 60 * s, 2 * s);
      const h1 = 'УБИЙЦА ИЗ', h2 = 'РЕФРИЖЕРАТОРА', n1 = Math.floor(h1.length * cl((w.age - .5) / .4)), n2 = Math.floor(h2.length * cl((w.age - .85) / .5));
      txt(h1.slice(0, n1), 0, -ph / 2 + 190 * s, 96, { fill: '#14080c', fam: SERIF, w: 900 }); txt(h2.slice(0, n2), 0, -ph / 2 + 296 * s, 74, { fill: '#a0101e', fam: SERIF, w: 900 });
      g.fillStyle = '#9a9aa4'; g.fillRect(-pw / 2 + 40 * s, -ph / 2 + 366 * s, 330 * s, 190 * s); g.fillStyle = '#e8eef4'; g.fillRect(-pw / 2 + 80 * s, -ph / 2 + 430 * s, 200 * s, 80 * s); g.fillStyle = '#2a5ab0'; g.fillRect(-pw / 2 + 80 * s, -ph / 2 + 490 * s, 200 * s, 14 * s); g.fillStyle = '#e8eef4'; g.fillRect(-pw / 2 + 280 * s, -ph / 2 + 452 * s, 70 * s, 58 * s);
      g.fillStyle = '#2a2a32'; for (const cx of [-pw / 2 + 120 * s, -pw / 2 + 320 * s]) { g.beginPath(); g.arc(cx, -ph / 2 + 514 * s, 20 * s, 0, 6.29); g.fill(); }
      g.fillStyle = '#6a6a74'; for (let r = 0; r < 7; r++) for (let c = 0; c < 2; c++) g.fillRect(-pw / 2 + 400 * s + c * 245 * s, -ph / 2 + 372 * s + r * 26 * s, (c ? 200 : 220) * s - (r % 3) * 18 * s, 8 * s);
      g.restore(); g.restore(); } }

  // ---------- brothers
  { const w = win(a('брат') - .05, a('мальчик') - .1, .5, .35);
    if (w) { const y = Hd * .17, e = E.out(w.i), gap = 330 * s * (1 - e) + 150 * s; g.save(); g.globalAlpha = cl(w.o * 2);
      for (const sg of [-1, 1]) { const x = Wd / 2 + sg * gap; g.fillStyle = sg < 0 ? '#2f86b0' : '#3a4a78'; g.strokeStyle = '#140808'; g.lineWidth = 6 * s; g.beginPath(); g.ellipse(x, y + 70 * s, 62 * s, 74 * s, 0, 0, 6.29); g.fill(); g.stroke(); g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(x, y - 20 * s, 56 * s, 60 * s, 0, 0, 6.29); g.fill(); g.stroke(); g.fillStyle = '#2a1d18'; g.beginPath(); g.ellipse(x, y - 56 * s, 56 * s, 28 * s, 0, 0, 6.29); g.fill(); }
      shOn('rgba(255,70,90,.95)', 24, 0); g.strokeStyle = '#ff4a5a'; g.lineWidth = 7 * s; g.setLineDash([16 * s, 10 * s]); g.lineDashOffset = -t * 60 * s; g.beginPath(); g.moveTo(Wd / 2 - gap + 70 * s, y + 30 * s); g.lineTo(Wd / 2 + gap - 70 * s, y + 30 * s); g.stroke(); g.setLineDash([]); shOff();
      const k = E.el((w.age - .3) / .5); g.translate(Wd / 2, y + 215 * s); g.scale(k, k); txt('БРАТЬЯ', 0, 0, 104, { fill: '#ffffff', stroke: '#140808', sw: 20, sh: true }); g.restore(); } }

  // ---------- THE CHOICE
  { const w = win(a('финале') + .6, a('выбирает') - .1, .4, .3);
    if (w) { const y = Hd * .17, k = E.el(w.age / .6); g.save(); g.globalAlpha = cl(w.o * 2);
      g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 6 * s; g.beginPath(); g.arc(Wd / 2, y, (80 + 420 * E.out(w.age / .7)) * s, 0, 6.29); g.globalAlpha = cl(w.o * 2) * (1 - E.out(w.age / .7)); g.stroke(); g.globalAlpha = cl(w.o * 2);
      const sp = E.out(w.age / .5) * 330 * s; shOn('rgba(0,0,0,.6)', 14, 4); g.fillStyle = '#e8323e'; g.fillRect(Wd / 2 - sp - 120 * s, y + 80 * s, sp, 10 * s); g.fillStyle = '#4a9aff'; g.fillRect(Wd / 2 + 120 * s, y + 80 * s, sp, 10 * s); shOff();
      g.translate(Wd / 2, y); g.scale(k, k); txt('ВЫБОР', 0, 0, 130, { fill: '#ffffff', stroke: '#140808', sw: 22, sh: true }); g.restore(); } }

  // ---------- the collection: a crate of glass slides, a red drop lands in a slot at every kill
  { const s0 = a('После') + .3, s1 = a('коллекция') + 1.4, w = win(s0, s1, .4, .35);
    if (w) { const cx = Wd / 2, cy = Hd * .8, e = E.back(w.i), cw = 700 * s, ch = 170 * s, n = Math.min(7, Math.floor((t - s0) / ((a('открытки') - s0) / 7)) + 1);
      g.save(); g.globalAlpha = cl(w.o * 2); g.translate(cx, cy + (1 - e) * 240 * s); shOn('rgba(0,0,0,.6)', 26, 14);
      const wg = g.createLinearGradient(0, -ch / 2, 0, ch / 2); wg.addColorStop(0, '#8a5a30'); wg.addColorStop(1, '#4a2a14'); g.fillStyle = wg; g.beginPath(); g.roundRect(-cw / 2, -ch / 2 + 40 * s, cw, ch - 40 * s, 20 * s); g.fill(); shOff();
      for (let i = 0; i < 7; i++) { const x = (-258 + i * 86) * s, filled = i < n, drop = filled ? cl((t - s0 - i * ((a('открытки') - s0) / 7)) / .35) : 0;
        g.fillStyle = 'rgba(200,232,248,.82)'; g.strokeStyle = 'rgba(20,10,30,.9)'; g.lineWidth = 4 * s; g.beginPath(); g.roundRect(x - 28 * s, -ch / 2 - 40 * s, 56 * s, 150 * s, 8 * s); g.fill(); g.stroke(); g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(x - 20 * s, -ch / 2 - 30 * s, 8 * s, 120 * s);
        if (filled) { const dy = (1 - E.out(drop)) * -170 * s, rr = 13 * s * (drop < 1 ? 1 : 1); g.fillStyle = '#c8101e'; g.strokeStyle = '#4a0610'; g.lineWidth = 3 * s; g.beginPath(); g.ellipse(x, -ch / 2 + 10 * s + dy, rr, rr * (drop < 1 ? 1.4 : 1.05), 0, 0, 6.29); g.fill(); g.stroke(); } }
      g.fillStyle = '#6a3a1c'; g.fillRect(-cw / 2, -ch / 2 + 74 * s, cw, 10 * s); g.fillStyle = '#d8b050'; g.strokeStyle = '#6a4a10'; g.lineWidth = 3 * s; g.beginPath(); g.roundRect(-150 * s, ch / 2 - 36 * s, 300 * s, 52 * s, 10 * s); g.fill(); g.stroke(); txt('КОЛЛЕКЦИЯ', 0, ch / 2 - 10 * s, 34, { fill: '#3a2410', ls: 4 }); for (const sx of [-130, 130]) { g.fillStyle = '#6a4a10'; g.beginPath(); g.arc(sx * s, ch / 2 - 10 * s, 5 * s, 0, 6.29); g.fill(); }
      g.restore(); } }

  // ---------- the morning routine from the opening titles, in a rounded frame
  { const m0 = a('остальном') + .35, per = .62, N = 4, m1 = m0 + per * N;
    if (t >= m0 && t < m1) {
      const idx = Math.floor((t - m0) / per), u = ((t - m0) % per) / per, PH = Hd * .62, pad = 30 * s, cx = Wd / 2, cy = PH * .52 + 20 * s, pop = E.back((t - m0) / .35), out = E.io(1 - cl((m1 - t) / .3));
      g.save(); g.translate(Wd / 2, PH / 2 + 30 * s); g.scale(.85 + .15 * pop, .85 + .15 * pop); g.translate(-Wd / 2, -(PH / 2 + 30 * s)); g.globalAlpha = cl((m1 - t) / .3); shOn('rgba(0,0,0,.65)', 34, 18);
      g.fillStyle = '#fff'; g.beginPath(); g.roundRect(pad, 40 * s, Wd - pad * 2, PH - 20 * s, 40 * s); g.fill(); shOff(); g.save(); g.beginPath(); g.roundRect(pad, 40 * s, Wd - pad * 2, PH - 20 * s, 40 * s); g.clip();
      g.fillStyle = ['#f6d9a8', '#ffd36a', '#cfe0f0', '#e8f0f4'][idx]; g.fillRect(0, 0, Wd, PH + 40 * s);
      g.translate(cx, cy); const z = 1 + .1 * u; g.scale(z, z); g.translate(-cx, -cy);
      g.lineJoin = 'round'; g.lineCap = 'round'; g.strokeStyle = '#2a1a2c'; g.lineWidth = 12 * s;
      if (idx === 0) {
        g.fillStyle = '#f2f2f4'; g.beginPath(); g.roundRect(cx - 150 * s, cy + 40 * s, 300 * s, 230 * s, 40 * s); g.fill(); g.stroke(); g.beginPath(); g.arc(cx + 170 * s, cy + 150 * s, 60 * s, -1.2, 1.2); g.stroke();
        g.fillStyle = '#4a2a18'; g.beginPath(); g.ellipse(cx, cy + 60 * s, 130 * s, 26 * s, 0, 0, 6.29); g.fill();
        g.strokeStyle = '#4a2a18'; g.lineWidth = 22 * s; g.beginPath(); g.moveTo(cx - 40 * s, 40 * s); g.quadraticCurveTo(cx - 30 * s + Math.sin(u * 14) * 8 * s, cy * .5, cx, cy + 56 * s); g.stroke();
        g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 10 * s; for (let i = 0; i < 3; i++) { g.beginPath(); for (let y = 0; y < 150; y += 10) g.lineTo(cx - 60 * s + i * 60 * s + Math.sin(y * .08 + u * 9 + i) * 14 * s, cy - 20 * s - y * s * 1.1); g.stroke(); }
      } else if (idx === 1) {
        const sq = Math.sin(Math.min(1, u * 2) * Math.PI) * 26 * s;
        g.fillStyle = '#f08a1c'; g.beginPath(); g.ellipse(cx, cy, (140 * s) - sq * .4, (140 * s) + sq * .3, 0, 0, 6.29); g.fill(); g.stroke();
        g.fillStyle = 'rgba(255,230,170,.85)'; g.beginPath(); g.ellipse(cx - 50 * s, cy - 60 * s, 34 * s, 18 * s, -.6, 0, 6.29); g.fill();
        g.fillStyle = '#5a3a62'; for (const sg of [-1, 1]) { g.beginPath(); g.roundRect(cx + sg * (170 * s - sq) - 55 * s, cy - 70 * s, 110 * s, 140 * s, 50 * s); g.fill(); g.stroke(); }
        g.fillStyle = '#c01020'; for (let i = 0; i < 7; i++) { const dy = ((u * 1.6 + i * .17) % 1) * 360 * s; g.beginPath(); g.ellipse(cx - 90 * s + i * 30 * s, cy + 140 * s + dy, 8 * s, 14 * s, 0, 0, 6.29); g.fill(); }
        g.fillStyle = '#c01020'; g.beginPath(); g.ellipse(cx, PH - 40 * s, 170 * s, 36 * s, 0, 0, 6.29); g.fill();
      } else if (idx === 2) {
        g.fillStyle = '#3a2a3e'; g.beginPath(); g.moveTo(cx - 260 * s, cy + 150 * s); g.quadraticCurveTo(cx - 220 * s, cy - 40 * s, cx + 40 * s, cy - 30 * s); g.quadraticCurveTo(cx + 260 * s, cy + 40 * s, cx + 270 * s, cy + 150 * s); g.closePath(); g.fill(); g.stroke();
        g.strokeStyle = '#f4f4f6'; g.lineWidth = 22 * s; const k2 = Math.min(1, u * 1.6); g.beginPath(); g.moveTo(cx - 40 * s, cy - 30 * s); g.quadraticCurveTo(cx - 190 * s * k2, cy - 190 * s * k2, cx - 40 * s * k2, cy - 70 * s); g.stroke(); g.beginPath(); g.moveTo(cx - 40 * s, cy - 30 * s); g.quadraticCurveTo(cx + 190 * s * k2, cy - 190 * s * k2, cx + 40 * s * k2, cy - 70 * s); g.stroke();
        g.beginPath(); g.moveTo(cx - 40 * s, cy - 30 * s); g.lineTo(cx - 90 * s * k2, cy + 120 * s); g.moveTo(cx - 40 * s, cy - 30 * s); g.lineTo(cx + 70 * s * k2, cy + 130 * s); g.stroke();
      } else {
        g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(cx, cy, 190 * s, 230 * s, 0, 0, 6.29); g.fill(); g.stroke();
        g.fillStyle = '#e8f4fa'; g.strokeStyle = '#9ab8c8'; g.lineWidth = 6 * s; const sweep = Math.min(1, u * 1.3); g.beginPath(); g.roundRect(cx - 150 * s, cy - 10 * s, 300 * s, 120 * s, 40 * s); g.fill(); g.stroke();
        g.fillStyle = '#ffffff'; g.fillRect(cx - 150 * s, cy + 5 * s, 300 * s * (1 - sweep * .85), 100 * s);
        g.fillStyle = '#b8c4d0'; g.strokeStyle = '#2a1a2c'; g.lineWidth = 10 * s; g.save(); g.translate(cx - 150 * s + sweep * 300 * s, cy + 50 * s); g.rotate(-.3); g.beginPath(); g.roundRect(-30 * s, -70 * s, 60 * s, 70 * s, 8 * s); g.fill(); g.stroke(); g.fillStyle = '#2a1a2c'; g.fillRect(-12 * s, 0, 24 * s, 150 * s); g.restore();
      }
      g.restore(); g.strokeStyle = '#2a1a2c'; g.lineWidth = 12 * s; g.beginPath(); g.roundRect(pad, 40 * s, Wd - pad * 2, PH - 20 * s, 40 * s); g.stroke();
      const ts = ['06:30', '06:42', '06:51', '07:03'][idx]; g.fillStyle = 'rgba(20,8,24,.85)'; g.beginPath(); g.roundRect(pad + 24 * s, 62 * s, 150 * s, 50 * s, 25 * s); g.fill(); txt(ts, pad + 99 * s, 88 * s, 30, { fill: '#ffd774', ls: 2 });
      if (u < .12) { g.fillStyle = `rgba(255,255,255,${.5 * (1 - u / .12)})`; g.beginPath(); g.roundRect(pad, 40 * s, Wd - pad * 2, PH - 20 * s, 40 * s); g.fill(); }
      g.restore();
    }
  }

  // ---------- the question: glass A / B buttons, VS, a comment bubble with replies popping in
  if (t >= a('вопрос') - .1) {
    const q0 = a('вопрос') + .5, hiA = t > a('сестра', 3) - .1 && t < a('Или', 2) - .1, hiB = t > a('брат', 3) - .1;
    const btn = (letter, sub, x, y, c1, c2, hi, delay) => {
      const k = E.back((t - q0 - delay) / .5); if (k <= 0) return; const pl = 1 + (hi ? .05 * Math.sin(t * 14) : 0), bw = 400 * s, bh = 166 * s;
      g.save(); g.translate(x, y); g.scale(k * pl, k * pl); g.globalAlpha = cl(k * 2); shOn(hi ? c2 : 'rgba(0,0,0,.6)', hi ? 44 : 24, hi ? 0 : 12);
      const bg = g.createLinearGradient(0, -bh / 2, 0, bh / 2); bg.addColorStop(0, c2); bg.addColorStop(1, c1); g.fillStyle = bg; g.beginPath(); g.roundRect(-bw / 2, -bh / 2, bw, bh, 44 * s); g.fill(); shOff();
      g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 4 * s; g.stroke(); g.save(); g.clip(); const gl = g.createLinearGradient(0, -bh / 2, 0, 0); gl.addColorStop(0, 'rgba(255,255,255,.4)'); gl.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gl; g.fillRect(-bw / 2, -bh / 2, bw, bh / 2); g.restore();
      txt(letter, -bw / 2 + 84 * s, -2 * s, 112, { fill: '#ffffff', stroke: 'rgba(20,8,24,.55)', sw: 14 }); txt(sub, 56 * s, 2 * s, 46, { fill: '#ffffff', ls: 2, sh: true, shc: 'rgba(0,0,0,.45)', shb: 8, shy: 3 }); g.restore();
    };
    btn('Б', 'БРАТ', Wd * .25, Hd * .2, '#a01826', hiB ? '#ff6a76' : '#e8323e', hiB, 0); btn('А', 'СЕСТРА', Wd * .75, Hd * .2, '#1e58b0', hiA ? '#7fc4ff' : '#3a8aea', hiA, .12);
    { const k = E.el((t - q0 - .3) / .5); if (k > 0) { g.save(); g.translate(Wd / 2, Hd * .2); g.scale(k, k); g.fillStyle = '#140c1c'; g.strokeStyle = '#ffd774'; g.lineWidth = 4 * s; g.beginPath(); g.arc(0, 0, 40 * s, 0, 6.29); g.fill(); g.stroke(); txt('VS', 0, 2 * s, 36, { fill: '#ffd774' }); g.restore(); } }
    // the comment bubble: "write in the comments" with replies popping in
    if (t >= a('Пиши') - .1 && t < a('Подпишись') - .1) {
      const k = E.back((t - a('Пиши') + .1) / .45), by = Hd * .905, bw = 940 * s, bh = 150 * s; g.save(); g.translate(Wd / 2, by + (1 - k) * 180 * s); g.globalAlpha = cl(k * 2); shOn('rgba(0,0,0,.6)', 26, 12);
      g.fillStyle = '#f6f4fa'; g.beginPath(); g.roundRect(-bw / 2, -bh / 2, bw, bh, 40 * s); g.moveTo(-60 * s, -bh / 2); g.lineTo(-90 * s, -bh / 2 - 36 * s); g.lineTo(-20 * s, -bh / 2); g.fill(); shOff();
      g.fillStyle = '#e01c2e'; g.beginPath(); g.arc(-bw / 2 + 80 * s, 0, 46 * s, 0, 6.29); g.fill(); txt('💬', -bw / 2 + 80 * s, 2 * s, 46, { fill: '#fff', w: 400 });
      txt('ПИШИ В КОММЕНТАРИЯХ', 70 * s, -34 * s, 50, { fill: '#2a1a3a', ls: 1 }); txt('А или Б ?', 70 * s, 34 * s, 62, { fill: '#e01c2e' });
      const dots = Math.floor(t * 3) % 4; for (let i = 0; i < 3; i++) { g.fillStyle = i < dots ? '#e01c2e' : '#d4cfe0'; g.beginPath(); g.arc(bw / 2 - 150 * s + i * 34 * s, 40 * s, 9 * s, 0, 6.29); g.fill(); }
      g.restore();
      const replies = [['А', '#3a8aea', 0], ['Б', '#e8323e', .55], ['А', '#3a8aea', 1.05], ['Б', '#e8323e', 1.5]];
      replies.forEach(([l, c, d], i) => { const kk = E.back((t - a('Пиши') - .4 - d) / .4); if (kk <= 0) return; const rx = Wd * (.18 + (i % 4) * .215), ry = Hd * .8 - (i % 2) * 16 * s; g.save(); g.translate(rx, ry); g.scale(kk, kk); g.globalAlpha = cl(kk * 2); shOn('rgba(0,0,0,.5)', 14, 6); g.fillStyle = 'rgba(246,244,250,.96)'; g.beginPath(); g.roundRect(-82 * s, -34 * s, 164 * s, 68 * s, 34 * s); g.fill(); shOff(); g.fillStyle = c; g.beginPath(); g.arc(-44 * s, 0, 24 * s, 0, 6.29); g.fill(); txt(l, -44 * s, 2 * s, 30, { fill: '#fff' }); txt('♥ ' + (3 + i * 4), 28 * s, 2 * s, 26, { fill: '#e01c2e', w: 800 }); g.restore(); });
    }
  }
  { const w = win(a('Ответишь') - .1, a('сезоне') - .4, .4, .3);
    if (w) { const e = E.back(w.i), pw = Wd * .9, ph = 112 * s, y = Hd * .077 - (1 - e) * 120 * s; g.save(); g.globalAlpha = cl(w.o * 2) * cl(w.i * 2); panel(Wd / 2 - pw / 2, y - ph / 2, pw, ph, { accent: '#2affd0', edgeA: '#2affd0', top: 'rgba(8,36,32,.9)', bot: 'rgba(4,16,16,.94)' }); txt('Б  =  ТВОЙ ТЁМНЫЙ ПАССАЖИР', Wd / 2 + 8 * s, y + 2 * s, 46, { fill: '#c8ffe8', ls: 1, sh: true, shc: 'rgba(40,255,190,.8)', shb: 22, shy: 0 }); g.restore(); } }

  // ---------- season 2 poster and the subscribe button
  { const w = win(a('сезоне') - .2, DUR - .1, .5, .35);
    if (w) { const e = E.back(w.i), pw = Wd * .74, ph = 150 * s, y = Hd * .072 - (1 - e) * 150 * s; g.save(); g.globalAlpha = cl(w.i * 2); panel(Wd / 2 - pw / 2, y - ph / 2, pw, ph, { accent: '#ffd774' });
      const k = E.el((w.age - .15) / .6); g.save(); g.translate(Wd / 2 - pw / 2 + 100 * s, y); g.scale(k, k); txt('2', 0, 0, 150, { fill: '#ffd774', stroke: '#140808', sw: 18, sh: true }); g.restore();
      txt('СЕЗОН ВТОРОЙ', Wd / 2 + 70 * s, y - 24 * s, 46, { fill: '#ffffff', ls: 2 }); txt('на него начнётся охота', Wd / 2 + 70 * s, y + 34 * s, 32, { fill: '#ff8a96', w: 700 });
      for (let i = 0; i < 6; i++) { g.fillStyle = (Math.floor(t * 6) + i) % 2 ? '#e01c2e' : '#2a5ac8'; g.fillRect(Wd / 2 - pw / 2 + 24 * s + i * (pw - 48 * s) / 6, y + ph / 2 - 14 * s, (pw - 48 * s) / 6 - 4 * s, 8 * s); } g.restore(); } }
  { const w = win(a('Подпишись') - .1, DUR - .1, .45, .3);
    if (w) { const e = E.back(w.i), press = cl((t - a('Подпишись') - .55) / .12), done = t > a('Подпишись') + .7, y = Hd * .79, bw = 640 * s, bh = 118 * s, sc = e * (1 - .07 * Math.sin(Math.min(1, press * 2) * Math.PI) * (press < 1 ? 1 : 0));
      g.save(); g.translate(Wd / 2, y); g.scale(sc, sc); g.globalAlpha = cl(w.i * 2); shOn(done ? 'rgba(0,0,0,.5)' : 'rgba(224,28,46,.8)', 30, 10);
      g.fillStyle = done ? '#4a4a58' : '#e01c2e'; g.beginPath(); g.roundRect(-bw / 2, -bh / 2, bw, bh, bh / 2); g.fill(); shOff(); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 4 * s; g.stroke();
      g.save(); g.translate(-bw / 2 + 80 * s, 0); g.rotate(done ? Math.sin(t * 14) * .35 * Math.max(0, 1 - (t - a('Подпишись') - .7) * 1.2) : 0); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-26 * s, 22 * s); g.quadraticCurveTo(-26 * s, -6 * s, 0, -24 * s); g.quadraticCurveTo(26 * s, -6 * s, 26 * s, 22 * s); g.closePath(); g.fill(); g.beginPath(); g.arc(0, 30 * s, 8 * s, 0, 6.29); g.fill(); g.restore();
      txt(done ? 'ВЫ ПОДПИСАНЫ' : 'ПОДПИСАТЬСЯ', 44 * s, 3 * s, 42, { fill: '#ffffff', ls: 1.5 });
      if (press > 0 && press < 1.0 || (t - a('Подпишись') - .55) < .6 && press >= 1) { const rk = cl((t - a('Подпишись') - .6) / .6); g.globalAlpha = (1 - rk) * .8; g.strokeStyle = '#ffffff'; g.lineWidth = 5 * s; g.beginPath(); g.roundRect(-bw / 2 - 40 * s * rk, -bh / 2 - 40 * s * rk, bw + 80 * s * rk, bh + 80 * s * rk, (bh / 2) + 40 * s * rk); g.stroke(); }
      g.restore(); } }
}
