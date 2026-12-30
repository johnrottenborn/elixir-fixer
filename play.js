{
const $ = id => document.getElementById(id), NAMES = ['water', 'fire', 'leaf'];
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('orblings.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('orblings.' + k, JSON.stringify(v)); } catch {} } };
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const art = NAMES.map(n => Object.assign(new Image(), { src: n + '.png' }));
const COL = [['#d8f6ff', '#43b4f2', '#14528f'], ['#fff0a8', '#ff8a2b', '#a02c12'], ['#e9ffb0', '#6cc13a', '#24601f']];
let best = store.get('best', 1), level = Math.min(store.get('level', best), best), muted = store.get('muted', false);
let G = null, bot = null, foe = null, mode = '', paused = true, cell = 30, dpr = 1, wins = [0, 0], raf = 0, last = 0, clock = 0, count = 0, eaten = 0, done = false, skill = store.get('skill', 1), parts = [], floats = [], lastSend = 0, tapped = false;

// ---------- sound ----------
let ac; const note = (f, t = 0, d = .12, v = .07, type = 'triangle') => { if (muted || !ac) return; const o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + t; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v, s); g.gain.exponentialRampToValueAtTime(.0005, s + d); o.connect(g).connect(ac.destination); o.start(s); o.stop(s + d); };
const tune = (fs, gap = .09, d = .2) => fs.forEach((f, i) => note(f, i * gap, d));
addEventListener('pointerdown', () => { try { ac ??= new AudioContext(); ac.resume(); } catch {} }, true);
addEventListener('keydown', () => { try { ac ??= new AudioContext(); ac.resume(); } catch {} }, true);

// ---------- drawing ----------
const cache = {};
const gems = NAMES.map(n => Object.assign(new Image(), { src: 'gem-' + n + '.png', onload() { for (const k in cache) delete cache[k]; nextSeen = foeNext = ''; } }));
function charm(c, s) {                      // one half of a charm: dewdrop, ember or seed
  const px = Math.round(s * dpr), key = c + '_' + px; if (cache[key]) return cache[key];
  if (gems[c].complete && gems[c].naturalWidth) {      // painted gem, shrunk in halves so it stays clear at small sizes
    let from = gems[c], size = from.naturalWidth; while (size > px * 2) { size = Math.ceil(size / 2); const h = document.createElement('canvas'); h.width = h.height = size; h.getContext('2d').drawImage(from, 0, 0, size, size); from = h; }
    const k = document.createElement('canvas'), x = k.getContext('2d'); k.width = k.height = px; x.imageSmoothingQuality = 'high'; x.drawImage(from, 0, 0, px, px); return cache[key] = k;
  }
  const k = document.createElement('canvas'); k.width = k.height = px; const x = k.getContext('2d'); x.scale(px / 40, px / 40);
  const [hi, mid, lo] = COL[c]; x.lineJoin = 'round'; x.beginPath();
  if (c === 0) x.arc(20, 20, 16, 0, 7);
  else if (c === 1) { x.moveTo(20, 2.5); x.lineTo(37.5, 20); x.lineTo(20, 37.5); x.lineTo(2.5, 20); x.closePath(); }
  else x.roundRect(4.5, 4.5, 31, 31, 8);
  const g = x.createRadialGradient(14, 12, 2, 20, 21, 23); g.addColorStop(0, hi); g.addColorStop(.5, mid); g.addColorStop(1, lo);
  x.fillStyle = g; x.fill(); x.strokeStyle = lo; x.lineWidth = 2.4; x.stroke();
  x.fillStyle = '#ffffffd9'; x.strokeStyle = '#ffffffd9'; x.lineWidth = 2.4; x.lineCap = 'round'; x.beginPath();
  if (c === 0) { x.moveTo(20, 10); x.bezierCurveTo(29, 20, 27, 29, 20, 29); x.bezierCurveTo(13, 29, 11, 20, 20, 10); x.fill(); }
  else if (c === 1) { x.moveTo(21, 9.5); x.bezierCurveTo(22, 15, 28, 17, 27, 23); x.bezierCurveTo(26, 30, 14, 30, 13.5, 23); x.bezierCurveTo(13.5, 19, 17, 19, 17, 15); x.bezierCurveTo(19, 14, 21, 12, 21, 9.5); x.fill(); }
  else { x.moveTo(12, 28); x.bezierCurveTo(10, 14, 19, 11, 29, 11); x.bezierCurveTo(29, 22, 25, 30, 12, 28); x.fill(); x.strokeStyle = '#4a9a2a'; x.lineWidth = 2; x.beginPath(); x.moveTo(13, 27); x.lineTo(23, 17); x.stroke(); }
  return cache[key] = k;
}
const claspArt = Object.assign(new Image(), { src: 'clasp.png', onload() { nextSeen = foeNext = ''; } });
function claspAt(s) {                       // the painted connector, shrunk in halves so it stays clear
  const h = Math.max(4, Math.round(s * dpr * .54)), w = Math.max(3, Math.round(h * claspArt.naturalWidth / claspArt.naturalHeight)), key = 'clasp_' + h; if (cache[key]) return cache[key];
  let from = claspArt, a = from.naturalWidth, b = from.naturalHeight; while (b > h * 2) { a = Math.ceil(a / 2); b = Math.ceil(b / 2); const c = document.createElement('canvas'); c.width = a; c.height = b; c.getContext('2d').drawImage(from, 0, 0, a, b); from = c; }
  const k = document.createElement('canvas'), x = k.getContext('2d'); k.width = w; k.height = h; x.imageSmoothingQuality = 'high'; x.drawImage(from, 0, 0, w, h); return cache[key] = k;
}
const clasp = (x, cx, cy, s, vert) => { x.save(); x.translate(cx, cy); if (vert) x.rotate(Math.PI / 2); if (claspArt.complete && claspArt.naturalWidth) { const k = claspAt(s); x.drawImage(k, -k.width / dpr / 2, -k.height / dpr / 2, k.width / dpr, k.height / dpr); x.restore(); return; } x.fillStyle = '#ffd765'; x.strokeStyle = '#7d4b17'; x.lineWidth = Math.max(1, s * .05); x.beginPath(); x.roundRect(-s * .13, -s * .22, s * .26, s * .44, s * .09); x.fill(); x.stroke(); x.restore(); };
function setup(cv, w, h) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); cv.style.width = w + 'px'; cv.style.height = h + 'px'; const x = cv.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); return x; }
let bx, fx, nx, qx, qn, PAD = 100, foeNext = ''; const vs = () => mode && mode !== 'solo';
function fit() {
  dpr = Math.min(3, devicePixelRatio || 1); const r = $('play').getBoundingClientRect(); if (!r.width) return;
  const two = $('play').classList.contains('vs'), wide = r.width >= 720; $('play').classList.toggle('wide', wide); $('foe').hidden = !two;
  const keys = $('keys').offsetHeight, h = r.height - 20 - (keys ? keys + 10 : 0), bw = W + SIDE * 2, bh = H + TOP + BASE;
  const across = !two ? (r.width - 110) / bw : wide ? (r.width - 20 - 210 - 52 - 24) / (bw * 2) : (r.width - 20 - 18) / (bw * 2);
  cell = Math.max(12, Math.floor(Math.min(across, (h - (two && !wide ? $('mid').offsetHeight + 8 : 0)) / bh, 46))); PAD = Math.round(cell * 3.4);
  const L = SIDE * cell, T = TOP * cell, at = (e, x, y) => { e.style.left = x + 'px'; e.style.top = y + 'px'; };
  bx = setup($('board'), W * cell, H * cell); fx = setup($('fx'), W * cell + PAD * 2, H * cell + PAD * 2); nx = setup($('next'), cell * 2, cell);
  at($('board'), L, T); at($('fx'), L - PAD, T - PAD); at($('next'), L + cell * 3, T - cell * 1.2); paintBottle($('back'), $('front'), cell);
  for (const e of [$('orb'), $('foe')]) Object.assign(e.style, { width: bw * cell + 'px', height: bh * cell + 'px' });
  if (two) { qx = setup($('fboard'), W * cell, H * cell); qn = setup($('fnext'), cell * 2, cell); at($('fboard'), L, T); at($('fnext'), L + cell * 3, T - cell * 1.2); paintBottle($('foe').querySelector('.back'), $('foe').querySelector('.front'), cell); }
  const o = $('orb'), f = $('foe'); Object.assign($('over').style, { left: o.offsetLeft + 4 + 'px', width: (two ? f.offsetLeft + f.offsetWidth - o.offsetLeft : o.offsetWidth) - 8 + 'px', top: (two && !wide ? $('mid').offsetTop : o.offsetTop + T) + 'px', height: (two && !wide ? o.offsetTop + T + H * cell - $('mid').offsetTop : H * cell) + 'px' });
  nextSeen = foeNext = ''; if (G) hud();
}
const drawSprite = (x, c, px, py, s, a = 0) => { x.save(); x.translate(px, py); x.rotate(a); x.drawImage(art[c], -s / 2, -s / 2, s, s); x.restore(); };
function drawBoard(t) {
  const all = []; if (G) { G.g.forEach((row, r) => row.forEach((x, c) => x && all.push([r, c, x]))); if (G.p) for (const [r, c, k, l] of cellsOf(G.p)) all.push([r, c, { c: k, l }]); }
  paintCells(bx, all, t, G);
}
function drawFoe(b, next, t) {
  if (!qx) return; paintCells(qx, b ? unpackBoard(b) : [], t, null);
  if (next !== foeNext) { foeNext = next; qn.clearRect(0, 0, cell * 2, cell); if (next) drawPair(qn, next); }
}
function drawPair(x, two) { [...two].forEach((c, i) => x.drawImage(charm(+c, cell), i * cell, 0, cell, cell)); clasp(x, cell, cell / 2, cell); }
function paintCells(x, all, t, game) {
  x.clearRect(0, 0, W * cell, H * cell);
  for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) if ((r + c) % 2) { x.fillStyle = '#2f5f9d09'; x.fillRect(c * cell, r * cell, cell, cell); }
  const flash = new Set((game?.flash || []).map(q => q.join()));
  if (game?.p && !paused) { x.globalAlpha = .38; for (const [r, c, k] of cellsOf(game.ghost())) if (r >= 0) x.drawImage(charm(k, cell), c * cell, r * cell, cell, cell); x.globalAlpha = 1; }
  for (const [r, c, q] of all) {
    const f = flash.has(r + ',' + c), s = f ? .55 + .45 * Math.max(0, game.t / CLEAR) : 1;
    if (q.s) { const w = calm ? 0 : Math.sin(t / 260 + c * 1.7 + r); drawSprite(x, q.c, (c + .5) * cell, (r + .5) * cell - Math.abs(w) * cell * .05, cell * 1.04 * s, w * .1); }
    else x.drawImage(charm(q.c, cell), (c + .5 - s / 2) * cell, (r + .5 - s / 2) * cell, cell * s, cell * s);
    if (f) { x.globalAlpha = .5 * (1 - game.t / CLEAR) + .2; x.fillStyle = GLOW[q.c][0]; x.beginPath(); x.arc((c + .5) * cell, (r + .5) * cell, cell * .45, 0, 7); x.fill(); x.globalAlpha = 1; }
  }
  for (const [r, c, q] of all) { if (q.l === 'l') clasp(x, (c + 1) * cell, (r + .5) * cell, cell); if (q.l === 'u') clasp(x, (c + .5) * cell, (r + 1) * cell, cell, true); }
}
const star = (x, px, py, s) => { x.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, q = i % 2 ? s * .28 : s; x.lineTo(px + Math.cos(a) * q, py + Math.sin(a) * q); } x.fill(); };
function drawFx(dt) {
  fx.clearRect(0, 0, W * cell + PAD * 2, H * cell + PAD * 2); const o = PAD;
  parts = parts.filter(p => p.wait > 0 ? (p.wait -= dt, true) : (p.t -= dt) > 0); floats = floats.filter(p => (p.t -= dt) > 0);
  for (const p of parts) { if (p.wait > 0) continue; p.vy = (p.vy || 0) + (p.g || 0) * dt; if (p.kind !== 'sweep') { p.x += (p.vx || 0) * dt; p.y += (p.vy + (p.rise || 0)) * dt; } p.a += (p.spin || 0) * dt; if (p.orbit != null) p.orbit += p.turn * dt; drawPart(p, o); }
  for (const p of floats) { const k = 1 - p.t / p.d; fx.globalAlpha = Math.min(1, p.t / 350);
    if (p.text) { fx.font = `400 ${cell * 1.25}px "Berkshire Swash",serif`; fx.textAlign = 'center'; fx.lineWidth = 6; fx.strokeStyle = '#3a1d62'; fx.strokeText(p.text, o + p.x, o + p.y - k * 30); fx.fillStyle = '#fff3c9'; fx.fillText(p.text, o + p.x, o + p.y - k * 30); }
    else { const e = k * k * (3 - 2 * k), q = Math.min(1, k * 1.35), m = q * q * (3 - 2 * q); drawSprite(fx, p.c, o + p.x + (W * cell / 2 - p.x) * m, o + p.y + (-2.4 * cell - p.y) * e, cell * (1.1 + Math.sin(k * 3.1) * .7), Math.sin(k * 9) * .25); } /* up and out through the neck */ }
  fx.globalAlpha = 1;
}
// ---------- element effects ----------
// Little painted shapes, drawn once and reused for every match.
const shape = (draw) => { const k = document.createElement('canvas'); k.width = k.height = 64; const x = k.getContext('2d'); x.translate(32, 32); x.lineJoin = x.lineCap = 'round'; draw(x); return k; };
const grad = (x, y0, y1, ...c) => { const g = x.createLinearGradient(0, y0, 0, y1); c.forEach((v, i) => g.addColorStop(i / (c.length - 1), v)); return g; };
const BITS = {
  flame: shape(x => { x.beginPath(); x.moveTo(2, -29); x.bezierCurveTo(8, -14, 22, -6, 19, 11); x.bezierCurveTo(17, 26, -17, 26, -19, 10); x.bezierCurveTo(-20, 0, -11, -4, -10, -14); x.bezierCurveTo(-3, -13, 1, -20, 2, -29); x.fillStyle = grad(x, -28, 24, '#e8431a', '#ff7d1f', '#ffc23a'); x.fill(); x.strokeStyle = '#a82f10'; x.lineWidth = 3; x.stroke(); x.beginPath(); x.moveTo(1, -7); x.bezierCurveTo(10, 4, 10, 17, 0, 18); x.bezierCurveTo(-11, 17, -8, 5, 1, -7); x.fillStyle = '#fff0a0'; x.fill(); }),
  ember: shape(x => { x.beginPath(); x.arc(0, 0, 15, 0, 7); x.fillStyle = '#ffb52e'; x.fill(); x.strokeStyle = '#d9480f'; x.lineWidth = 6; x.stroke(); }),
  drop: shape(x => { x.beginPath(); x.moveTo(0, -28); x.bezierCurveTo(8, -12, 18, -2, 18, 9); x.bezierCurveTo(18, 30, -18, 30, -18, 9); x.bezierCurveTo(-18, -2, -8, -12, 0, -28); x.fillStyle = grad(x, -26, 24, '#d9f6ff', '#6fcbff', '#2a8fe0'); x.fill(); x.strokeStyle = '#1b5f9e'; x.lineWidth = 3; x.stroke(); x.beginPath(); x.ellipse(-7, 9, 3.5, 7, .3, 0, 7); x.fillStyle = '#ffffffd0'; x.fill(); }),
  leaf: shape(x => { x.beginPath(); x.moveTo(-27, 12); x.bezierCurveTo(-20, -18, 8, -24, 28, -13); x.bezierCurveTo(20, 16, -6, 24, -27, 12); x.fillStyle = grad(x, -20, 20, '#c3ec6a', '#6fc03c', '#3b8b2b'); x.fill(); x.strokeStyle = '#28611f'; x.lineWidth = 3; x.stroke(); x.beginPath(); x.moveTo(-26, 12); x.quadraticCurveTo(0, 6, 20, -9); x.lineWidth = 2; x.stroke(); })
};
const GLOW = [['#eafaff', '#4db9ff'], ['#fff3b8', '#ff7a1f'], ['#f0ffc4', '#62bb38']], rnd = (a, b) => a + Math.random() * (b - a);
function burst(cells, runs = [], chain = 1) {
  const at = v => (v + .5) * cell, more = Math.min(1.8, 1 + (chain - 1) * .3), u = cell / 30;
  for (const [r, c, k, s] of cells) if (s) floats.push({ x: at(c), y: at(r), c: k, t: 1300, d: 1300 });
  if (calm) return;
  for (const run of runs) {
    const [a, z] = [run.cells[0], run.cells.at(-1)], e = run.c;
    parts.push({ kind: 'sweep', c: e, x: at(a[1]), y: at(a[0]), x2: at(z[1]), y2: at(z[0]), t: 520, d: 520, wait: 0 });
    run.cells.forEach(([r, c], i) => {                 // the effect runs along the line, one cell after another
      const x = at(c), y = at(r), wait = i * 45, add = (kind, o) => { const d = o.d; parts.push({ kind, x, y, vx: 0, vy: 0, g: 0, a: 0, spin: 0, s: 8, t: d, wait: wait + (o.late || 0), ...o }); };
      if (e === 0) {
        add('ring', { d: 480, s: cell * .95 });
        for (let n = 0; n < 6 * more; n++) add('drop', { d: rnd(480, 760), vx: rnd(-.11, .11) * u, vy: rnd(-.24, -.1) * u, g: .00062 * u, s: rnd(.22, .42) * cell });
      } else if (e === 1) {
        for (let n = 0; n < 4 * more; n++) add('flame', { d: rnd(380, 640), late: n * 35, x: x + rnd(-.32, .32) * cell, y: y + rnd(-.1, .3) * cell, vx: rnd(-.02, .02) * u, vy: rnd(-.12, -.06) * u, s: rnd(.5, .85) * cell, sway: rnd(0, 6) });
        for (let n = 0; n < 4 * more; n++) add('ember', { d: rnd(500, 850), vx: rnd(-.08, .08) * u, vy: rnd(-.2, -.08) * u, g: -.00004 * u, s: rnd(.08, .16) * cell });
      } else {
        for (let n = 0; n < 6 * more; n++) add('leaf', { d: rnd(650, 1000), orbit: rnd(0, 6.3), turn: rnd(.005, .009) * (n % 2 ? 1 : -1), wide: rnd(.5, 1.15) * cell, rise: rnd(-.05, .025) * u, a: rnd(0, 6), spin: rnd(-.009, .009), s: rnd(.34, .56) * cell });
      }
      add('star', { d: rnd(350, 600), vx: rnd(-.06, .06) * u, vy: rnd(-.08, .02) * u, s: rnd(.1, .2) * cell });
    });
  }
}
function drawPart(p, o) {                    // k runs from 0 to 1 over the particle's life
  const k = 1 - p.t / p.d, x = o + p.x, y = o + p.y, fade = Math.min(1, (1 - k) * 2.6); fx.globalAlpha = Math.max(0, fade);
  if (p.kind === 'star') { fx.fillStyle = '#ffc62e'; fx.strokeStyle = '#8a4f12'; fx.lineWidth = 1; star(fx, x, y, p.s * (1 - k * .5)); fx.stroke(); return; }
  if (p.kind === 'ring') { fx.lineWidth = Math.max(1, cell * .1 * (1 - k)); for (const [col, m] of [['#2a8fe0', 1], ['#d9f6ff', .82]]) { fx.strokeStyle = col; fx.beginPath(); fx.arc(x, y, p.s * m * (.25 + k * .75), 0, 7); fx.stroke(); } return; }
  if (p.kind === 'sweep') {
    const head = Math.min(1, k * 2.4), tail = Math.max(0, k * 1.7 - .7), X = v => o + p.x + (p.x2 - p.x) * v, Y = v => o + p.y + (p.y2 - p.y) * v; fx.lineCap = 'round'; fx.globalAlpha = .85 * fade;
    for (const [col, m] of [[GLOW[p.c][1], .62], [GLOW[p.c][0], .3]]) { fx.strokeStyle = col; fx.lineWidth = cell * m * (1 - k * .6); fx.beginPath(); fx.moveTo(X(tail), Y(tail)); fx.lineTo(X(head) + .01, Y(head)); fx.stroke(); } return;
  }
  let s = p.s, a = p.a, px = x, py = y;
  if (p.kind === 'flame') { s *= Math.sin(Math.min(1, k * 1.5 + .25) * Math.PI * .9) + .12; px += Math.sin(k * 9 + p.sway) * cell * .08; a = Math.sin(k * 11 + p.sway) * .22; }
  if (p.kind === 'drop') a = Math.atan2(p.vy, p.vx) - Math.PI / 2; // the point trails behind
  if (p.kind === 'leaf') { const w = p.wide * Math.sin(Math.min(1, k * 1.6) * Math.PI / 2); px += Math.cos(p.orbit) * w; py += Math.sin(p.orbit) * w * .6; }
  if (p.kind === 'ember') s *= 1 - k * .7;
  s *= 1.6; fx.save(); fx.translate(px, py); fx.rotate(a); fx.drawImage(BITS[p.kind], -s / 2, -s / 2, s, s); fx.restore();
}
let nextSeen = '';
function hud() {
  const n = G.next.join(''); if (n !== nextSeen) { nextSeen = n; nx.clearRect(0, 0, cell * 2, cell); drawPair(nx, G.next); }
  const k = [0, 0, 0]; for (const row of G.g) for (const x of row) if (x?.s) k[x.c]++; k.forEach((v, i) => { const e = $('n' + i); if (e.textContent !== '' + v) e.textContent = v; });
  if ($('score').textContent !== '' + G.score) $('score').textContent = G.score; const n2 = '' + G.left; if ($('vleft').textContent !== n2) $('vleft').textContent = n2;
}
$('counts').innerHTML = NAMES.map((n, i) => `<div class="count"><img src="${n}.png" alt="${n} sprites left"><b id="n${i}">0</b></div>`).join('');

// ---------- username and saved progress ----------
let after = null; const tidy = t => String(t || '').replace(/[\p{C}]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 12), myName = () => tidy(store.get('nick', ''));
const cloud = new Cloud({
  read: () => ({ best, hi: store.get('hi', {}), nick: myName(), nickAt: store.get('nickAt', 0) }),
  apply(d) { if (d.best > best) { best = d.best; if (!store.get('level')) level = best; } store.set('best', best); store.set('hi', d.hi); store.set('nick', d.nick); store.set('nickAt', d.nickAt); labels(); if (!$('home').hidden) homeLevel(); if (!$('account').hidden && !$('nick').value) $('nick').value = d.nick; },
  status() { $('saved').textContent = { wait: 'Looking for saved progress…', on: 'Progress is saved to your Claude account.', off: 'Progress is saved on this device only.' }[cloud.state]; }
});
function labels() { $('badge').textContent = myName() || 'Choose a username'; $('badge2').textContent = 'Playing as ' + myName() + ' (change)'; $('vname').textContent = myName() || 'You'; }
function account(then) { after = then; show('account'); $('nick').value = myName(); $('nameNote').textContent = ''; cloud.status(); }
$('nameOk').onclick = () => { const n = tidy($('nick').value); if (n.length < 2) { $('nameNote').textContent = 'Use 2 to 12 characters.'; $('nick').focus(); return; }
  if (n !== myName()) { store.set('nick', n); store.set('nickAt', Date.now()); cloud.later(); } labels(); (after || home)(); };
$('nick').onkeydown = e => { if (e.key === 'Enter') $('nameOk').click(); };
$('nameBack').onclick = () => home();

// ---------- screens ----------
function show(id) { for (const s of ['home', 'account', 'lobby', 'play']) $(s).hidden = s !== id; if (id === 'play') fit(); labels(); }
function homeLevel() { level = Math.min(level, best); $('solo').textContent = 'Play level ' + level; $('lvDown').disabled = level <= 1; $('lvUp').disabled = level >= best; for (const b of ['lvDown', 'lvUp']) $(b).style.opacity = $(b).disabled ? .4 : 1; }
function home() { quit(); show('home'); homeLevel(); }
function quit() { cancelAnimationFrame(raf); raf = 0; G = bot = foe = null; mode = ''; net.leave(); }
function over(parts) {                      // parts: [tag, text, onClick, class]
  const o = $('over'); o.replaceChildren(...parts.map(([tag, text, go, cls]) => { const e = document.createElement(tag); if (tag === 'img') { e.src = text; e.alt = ''; } else if (tag === 'div' && Array.isArray(text)) { e.className = 'seg'; text.forEach((t, i) => { const b = document.createElement('button'); b.textContent = t; b.setAttribute('aria-pressed', i === skill); b.onclick = () => { skill = i; store.set('skill', i); [...e.children].forEach((x, j) => x.setAttribute('aria-pressed', i === j)); }; e.append(b); }); } else e.textContent = text; if (go) e.onclick = go; if (cls) e.className = cls; return e; })); o.hidden = false; o.classList.remove('count');
}
const HOW = () => matchMedia('(hover:hover) and (pointer:fine)').matches ? 'Arrow keys move and turn. Space drops.' : 'Swipe to move, tap to turn, flick down to drop.';
const STAR = '<svg viewBox="0 0 24 24"><path d="M12 2.500l2.900 6.200 6.600.8-4.900 4.600 1.300 6.700L12 17.500l-5.900 3.300 1.300-6.700L2.500 9.500l6.600-.8z"/></svg>';
function tally() { [$('mePanel'), $('rival')].forEach((e, i) => { const q = e.querySelector('.stars'); if (!q.firstChild) q.innerHTML = STAR.repeat(3); [...q.children].forEach((x, j) => x.classList.toggle('on', j < wins[i])); q.setAttribute('aria-label', wins[i] + ' rounds won'); }); }
function sideFor(two) { $('play').classList.toggle('vs', two); $('lvl').textContent = 'Level ' + level; $('vlevel').textContent = mode === 'cpu' ? ['Easy', 'Medium', 'Hard'][skill] : 'Online'; $('pause2').textContent = mode === 'net' ? 'Leave' : 'Pause'; tally(); fit(); }
const champ = () => Math.max(...wins) >= 3, freshMatch = () => { if (champ()) wins = [0, 0]; tally(); };

function begin(opts) {
  parts = []; floats = []; done = false; eaten = 0; nextSeen = '';
  G = new Game({ ...opts, on: heard }); count = 2400; clock = 0; paused = true; $('over').hidden = true; hud(); drawBoard(0); last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
}
function solo() {
  mode = 'solo'; show('play'); sideFor(false); const go = () => begin({ level, seed: Math.random() * 2 ** 32, speed: 1 + Math.min(level, 20) * .05 });
  if (store.get('taught')) return go();
  drawBoardEmpty(); over([['img', 'fire.png'], ['h2', 'Free the sprites'], ['p', 'Line up four of a color, across or down. Any sprite in the line floats free.'], ['p', HOW()], ['button', 'Start', () => { store.set('taught', 1); go(); }, 'main']]);
}
function drawBoardEmpty() { cancelAnimationFrame(raf); raf = 0; G = null; drawBoard(0); drawFx(9e9); nx.clearRect(0, 0, cell * 2, cell); for (let i = 0; i < 3; i++) $('n' + i).textContent = 0; if (vs()) drawFoe(null, '', 0); $('vleft').textContent = $('rleft').textContent = 0; }
function cpuMenu() { mode = 'cpu'; wins = [0, 0]; show('play'); sideFor(true); $('rname').textContent = 'Computer'; drawBoardEmpty();
  over([['h2', 'Race the computer'], ['p', 'Empty your bottle first. Clear two lines in one drop to send beads to your rival.'], ['div', ['Easy', 'Medium', 'Hard']], ['p', HOW()], ['button', 'Start', cpu, 'main'], ['button', 'Back', home, 'plain']]); }
function cpu() {
  freshMatch(); sideFor(true);
  const seed = Math.random() * 2 ** 32; begin({ level: 4, seed, speed: 1.15 });
  foe = new Game({ level: 4, seed, speed: 1.15, on: (e, d) => { if (e === 'attack') G.junk.push(d); } });
  bot = new Bot(foe, [{ every: 430, noise: 110 }, { every: 260, noise: 40 }, { every: 130, noise: 5 }][skill]);
}
function heard(e, d) {
  if (e === 'move') note(420, 0, .04, .025); if (e === 'turn') note(620, 0, .05, .03); if (e === 'lock') { note(170, 0, .08, .06, 'sine'); G.soft = false; dragDead = true; }
  if (e === 'junk') tune([240, 190], .08);
  if (e === 'clear') { burst(d.cells, d.runs, d.chain); tune([523, 659, 784].map(f => f * (1 + (d.chain - 1) * .19)), .06); if (d.chain > 1 || d.lines > 1) floats.push({ text: d.chain > 1 ? 'Chain ×' + d.chain : 'Double!', x: W * cell / 2, y: H * cell * .4, t: 900, d: 900 }); }
  if (e === 'attack') { if (mode === 'cpu') foe.junk.push(d); if (mode === 'net') { atk.push(d); push(true); } }
  if (e === 'won' || e === 'lost') { if (mode === 'net') { push(true); netResult(); } else finish(e === 'won'); }
}
function finish(won) {
  if (done) return; done = true; if (G.state === 'play') G.state = 'end'; tune(won ? [523, 659, 784, 1047] : [392, 330, 262], .13, .35); const pic = ['img', won ? 'fire.png' : 'water.png'];
  setTimeout(() => {
    if (mode === 'solo') { const old = store.get('hi', {}), hi = Math.max(old[level] || 0, won ? G.score : 0); if (won) store.set('hi', { ...old, [level]: hi });
      if (won) { best = Math.max(best, Math.min(20, level + 1)); store.set('best', best); }
      const played = level; if (won) level = Math.min(20, level + 1); store.set('level', level); if (won) cloud.later();
      over([pic, ['h2', won ? 'All free!' : 'The bottle filled up'], ['p', won ? `Score ${G.score}. Best on level ${played}: ${hi}.` : `${G.left} still inside.`], ['button', won ? 'Level ' + level : 'Try again', solo, 'main'], ['button', 'Home', home, 'plain']]); }
    if (mode === 'cpu') { wins[won ? 0 : 1]++; tally(); over([pic, ['h2', (won ? 'You win' : 'Computer wins') + (champ() ? ' the match!' : ' the round')], ['p', `You ${wins[0]}, computer ${wins[1]}`], ['div', ['Easy', 'Medium', 'Hard']], ['button', champ() ? 'New match' : 'Next round', cpu, 'main'], ['button', 'Home', home, 'plain']]); }
  }, 900);
}

// ---------- online ----------
let foeView = null, atk = [], rname = 'Rival', verdict = '', rdyShown = '';
const net = new Net({ lobby, matched, failed() { net.say(null); lobbyMsg('That match fell through. Looking again…'); net.seek(wordNow()); } });
const wordNow = () => $('word').value.trim().toLowerCase(), nickNow = myName;
const lobbyMsg = t => { if ($('lobbyNote').textContent !== t) $('lobbyNote').textContent = t; };
function lobby() {
  if ($('lobby').hidden) return; const s = net.seeking, n = net.others().length;
  $('lobby').classList.toggle('seeking', s); $('badge2').hidden = $('wordL').hidden = s; $('seek').hidden = s; $('lobbyBack').textContent = s ? 'Stop looking' : 'Back';
  $('lobbyTitle').textContent = s ? 'Looking for a rival…' : 'Play online';
  $('seek').disabled = !net.ready; $('seek').style.opacity = net.ready ? 1 : .5;
  lobbyMsg(net.dead ? 'Online play needs you to be signed in and invited to this game. You can still race the computer.' : !net.ready ? 'Connecting…' : s ? (wordNow() ? `Waiting for someone with the word “${wordNow()}”.` : n ? 'Others are here. You’ll be matched as soon as one is looking.' : 'No one else is here yet. Keep this open and ask a friend to join.') : n ? `${n} other ${n === 1 ? 'player is' : 'players are'} here now.` : 'No one else is here yet. Share the game to play a friend.');
}
function matched() { mode = 'net'; wins = [0, 0]; atk = []; rdyShown = ''; foeView = null; show('play'); sideFor(true); drawBoardEmpty(); $('rname').textContent = 'Rival'; net.send({ nick: nickNow(), rdy: 1, round: 0, st: 'end' }); over([['h2', 'Rival found!'], ['p', 'Getting the bottles ready…']]); tune([523, 784]); }
let sendQ = 0;
function push(now) { const t = performance.now(); if (!now && t - lastSend < 110) return; lastSend = t; if (G) net.send({ round: net.match.round, st: G.state, tm: Math.round(G.time), left: G.left, b: packBoard(G), nx: G.next.join(''), atk }); }
function netTick() {                        // runs on a timer, so it also works between rounds
  const m = net.match; if (mode !== 'net' || !m) return; const R = net.rival();
  if (!G || G.state !== 'play') net.send({});
  if ((R && R.bye) || net.silent > (m.met ? 15000 : 8000)) return left(!!R?.bye);
  if (!R) return; if (R.nick !== rname) rname = R.nick; $('rname').textContent = rname;
  if (R.round === m.round && m.round) { foeView = R; $('rleft').textContent = R.left; }
  if (m.out.rdy === m.round + 1 && (R.rdy === m.round + 1 || R.round === m.round + 1)) {
    m.round++; freshMatch(); foeView = null; atk = []; verdict = ''; rdyShown = ''; const seed = hash(m.name + '#' + m.round); begin({ level: 4, seed, speed: 1.15 }); net.send({ round: m.round, st: 'play', atk: [], tm: 0, left: G.left, b: packBoard(G), nx: G.next.join('') }); return;
  }
  if (G && R.round === m.round) { while (eaten < R.atk.length) G.junk.push(R.atk[eaten++]); if (R.st !== 'play') netResult(); }
  if (verdict) waitLine(R);
}
function netResult() {
  const m = net.match, R = net.rival(); if (!m || !G) return; const r = R && R.round === m.round ? R : { st: 'play', tm: 0 }, s = G.state; let v;
  if (s === 'won') v = r.st === 'won' && (r.tm < G.time - .5 || (Math.abs(r.tm - G.time) <= 1 && m.opp < net.me())) ? 'lose' : 'win';
  else if (s === 'lost') v = r.st === 'lost' && (r.tm < G.time - .5 || (Math.abs(r.tm - G.time) <= 1 && m.opp < net.me())) ? 'win' : 'lose';
  else v = r.st === 'won' ? 'lose' : r.st === 'lost' ? 'win' : '';
  if (!v || v === verdict) return;
  if (s === 'play') { G.state = 'end'; push(true); }
  if (verdict) wins[verdict === 'win' ? 0 : 1]--; else tune(v === 'win' ? [523, 659, 784, 1047] : [392, 330, 262], .13, .35);
  verdict = v; wins[v === 'win' ? 0 : 1]++; tally(); rdyShown = '';
}
function waitLine(R) {                      // result card, redrawn only when something on it changes
  const m = net.match, mine = m.out.rdy > m.round, theirs = R.rdy > m.round, key = [verdict, mine, theirs, wins].join(); if (key === rdyShown || count > 0) return; rdyShown = key;
  over([['img', verdict === 'win' ? 'fire.png' : 'water.png'], ['h2', (verdict === 'win' ? 'You win' : rname + ' wins') + (champ() ? ' the match!' : ' the round')], ['p', `You ${wins[0]}, ${rname} ${wins[1]}`], ['p', mine ? 'Waiting for ' + rname + '…' : theirs ? rname + ' is ready!' : ''], ...(mine ? [] : [['button', champ() ? 'New match' : 'Next round', () => { net.send({ rdy: m.round + 1 }); netTick(); }, 'main']]), ['button', 'Leave', home, 'plain']]);
}
function left(bye) { const was = G && G.state === 'play' && !verdict; if (G && G.state === 'play') G.state = 'end'; net.leave(); mode = 'gone'; $('pause2').textContent = 'Home';
  over([['img', 'leaf.png'], ['h2', was ? 'You win!' : 'Match over'], ['p', rname + (bye ? ' left the match.' : ' lost connection.')], ['button', 'Find another match', () => { quit(); show('lobby'); net.seek(wordNow()); lobby(); }, 'main'], ['button', 'Home', home, 'plain']]); }
setInterval(netTick, 150);

// ---------- game loop ----------
function advance(dt) {
  if (count > 0) { count -= dt; const n = Math.ceil(count / 800); if (count <= 0) { $('over').hidden = true; paused = false; note(784, 0, .3); } else if (n !== clock) { clock = n; over([['div', String(n), null, 'big'], ['p', mode === 'solo' ? `Level ${level}: free ${G.left} sprites` : 'Free ' + G.left + ' sprites first']]); $('over').classList.add('count'); note(523, 0, .12); } return; }
  if (paused || !G) return;
  for (let left = dt; left > 0 && G && G.state === 'play'; left -= 16) { const s = Math.min(16, left); held(s); G.tick(s); if (bot && !done) { bot.tick(s); foe.tick(s); if (foe.state !== 'play' && G.state === 'play') finish(foe.state === 'lost'); } }
}
function frame(t) {
  raf = requestAnimationFrame(frame); const dt = Math.min(mode === 'net' ? 1500 : 60, t - last); last = t; if (dt <= 0) return; advance(dt); if (!G) return;
  drawBoard(t); drawFx(dt); hud(); if (mode === 'net' && net.match && G.state === 'play') push(); if (foe) { drawFoe(packBoard(foe), foe.next.join(''), t); $('rleft').textContent = foe.left; } else if (mode === 'net' && foeView?.b) drawFoe(foeView.b, foeView.nx, t);
}
setInterval(() => { if (document.hidden && mode === 'net' && G) { const t = performance.now(), dt = Math.min(1500, t - last); last = t; if (dt > 0) advance(dt); if (net.match && G.state === 'play') push(); } }, 500);
document.addEventListener('visibilitychange', () => { if (document.hidden) { act = {}; if (G) G.soft = false; if (mode !== 'net') pause(); } });
function pause() { if (!G || G.state !== 'play' || paused || (mode !== 'solo' && mode !== 'cpu')) return; paused = true; G.soft = false; over([['h2', 'Paused'], ['button', 'Keep playing', () => { paused = false; $('over').hidden = true; }, 'main'], ['button', 'Home', home, 'plain']]); }
$('pause').onclick = $('pause2').onclick = () => mode === 'net' || mode === 'gone' || !G ? home() : pause();

// ---------- controls ----------
let act = {}, dragDead = false; const live = () => G && !paused && G.state === 'play';
function press(k) { if (!live()) return; if (k === 'left' || k === 'right') { G.move(k === 'left' ? -1 : 1); act = { k, t: 190 }; } else if (k === 'turn') G.turn(); else if (k === 'back') G.turn(-1); else if (k === 'down') G.soft = true; else if (k === 'drop') G.drop(); }
function release(k) { if (act.k === k) act = {}; if (k === 'down' && G) G.soft = false; }
function held(dt) { if (act.k && (act.t -= dt) <= 0) { G.move(act.k === 'left' ? -1 : 1); act.t = 55; } }
const KEYS = { ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right', ArrowDown: 'down', s: 'down', ArrowUp: 'turn', w: 'turn', x: 'turn', z: 'back', ' ': 'drop' };
addEventListener('keydown', e => { if ($('play').hidden) return; if (e.key === 'Escape' || e.key === 'p') { if (!e.repeat) { if (paused && G && mode !== 'net') document.querySelector('#over .main')?.click(); else pause(); } return; } const k = KEYS[e.key] || KEYS[e.key.toLowerCase?.()]; if (!k || !live()) return; e.preventDefault(); if (!e.repeat) press(k); });
addEventListener('keyup', e => { const k = KEYS[e.key] || KEYS[e.key.toLowerCase?.()]; if (k) release(k); });
for (const b of document.querySelectorAll('#keys button')) { const k = b.dataset.k; b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); press(k); }); for (const ev of ['pointerup', 'pointercancel']) b.addEventListener(ev, () => release(k)); b.addEventListener('contextmenu', e => e.preventDefault()); }
let g0 = null; const st = $('stage');
st.addEventListener('pointerdown', e => { if (e.target.closest('button') || !live()) return; e.preventDefault(); st.setPointerCapture(e.pointerId); dragDead = false; g0 = { id: e.pointerId, x: e.clientX, y: e.clientY, ax: e.clientX, ay: e.clientY, t: performance.now(), moved: false }; });
st.addEventListener('pointermove', e => { if (!g0 || e.pointerId !== g0.id || !live()) return; const s = Math.max(24, cell * .92);
  while (Math.abs(e.clientX - g0.ax) >= s) { const d = Math.sign(e.clientX - g0.ax); g0.ax += d * s; g0.moved = true; g0.ay = e.clientY; if (!dragDead) G.move(d); }
  while (e.clientY - g0.ay >= s && performance.now() - g0.t > 160) { g0.ay += s; g0.moved = true; if (!dragDead && G.p) { const q = { ...G.p, r: G.p.r + 1 }; if (fits(G.g, q)) G.down(); } } });
st.addEventListener('pointerup', e => { if (!g0 || e.pointerId !== g0.id) return; const q = g0, dx = e.clientX - q.x, dy = e.clientY - q.y, ms = performance.now() - q.t; g0 = null; if (!live() || dragDead) return;
  if (dy > 45 && dy > Math.abs(dx) * 1.5 && ms < 260) G.drop(); else if (!q.moved && Math.hypot(dx, dy) < 14 && ms < 400) G.turn(); });
st.addEventListener('pointercancel', () => { g0 = null; });

// ---------- no zooming ----------
// iPhones ignore the viewport's zoom limit, so pinches and double taps are stopped here as well.
for (const ev of ['gesturestart', 'gesturechange', 'gestureend', 'dblclick']) document.addEventListener(ev, e => e.preventDefault(), { passive: false });
for (const ev of ['touchstart', 'touchmove']) document.addEventListener(ev, e => { if (e.touches.length > 1 && e.cancelable && !e.target.closest('button')) e.preventDefault(); }, { passive: false });
let lastTap = 0; document.addEventListener('touchend', e => { const t = Date.now(); if (t - lastTap < 350 && e.cancelable && !e.target.closest('button,input,label')) e.preventDefault(); lastTap = t; }, { passive: false });

// ---------- menu ----------
$('solo').onclick = solo; $('cpu').onclick = cpuMenu; $('badge').onclick = () => account(home); $('lvDown').onclick = () => { level--; store.set('level', level); home(); }; $('lvUp').onclick = () => { level++; store.set('level', level); home(); };
const goLobby = () => { show('lobby'); lobby(); }; $('online').onclick = () => myName() ? goLobby() : account(goLobby); $('badge2').onclick = () => account(goLobby); $('seek').onclick = () => { net.seek(wordNow()); lobby(); };
$('lobbyBack').onclick = () => { if (net.seeking) { net.stop(); lobby(); } else home(); };
const snd = () => { document.querySelector('#sound .on').style.display = muted ? 'none' : ''; document.querySelector('#sound .off').style.display = muted ? '' : 'none'; $('sound').setAttribute('aria-label', muted ? 'Turn sound on' : 'Turn sound off'); }; $('sound').onclick = () => { muted = !muted; store.set('muted', muted); snd(); }; snd();
addEventListener('resize', () => { if (!$('play').hidden) { fit(); drawBoard(0); } }); new ResizeObserver(() => { if (!$('play').hidden) fit(); }).observe($('play'));
const SITE = /(^|\.)vercel\.app$/.test(location.hostname); // the public site has no match service yet, so online play stays hidden there
if (SITE) $('online').hidden = true;
home(); net.start(); cloud.start();
if (window.__test) window.__orb = { get G() { return G; }, get mode() { return mode; }, get verdict() { return verdict; }, get wins() { return wins; }, net, Bot };
}
