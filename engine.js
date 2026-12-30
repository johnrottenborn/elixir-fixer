// Elixir Fixer rules: the board, falling charms, matches, attacks and the computer player. No drawing here.
const CLEAR = 360;                         // how long a match glows before it vanishes, in ms
const W = 8, H = 16;                       // board size in cells
const PARTNER = { l: [0, 1], r: [0, -1], u: [1, 0], d: [-1, 0] }; // 'l' = I am the left half, etc.

function rng(seed) {                       // small seeded random, so both online players get the same game
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function hash(s) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }

const newGrid = () => Array.from({ length: H }, () => Array(W).fill(null));
const spritesFor = level => Math.min(4 + level * 4, 72);

function layout(level, rand) {
  const total = spritesFor(level), top = level < 9 ? 7 : level < 13 ? 6 : 5;
  for (;;) {
    const g = newGrid(), spots = [];
    for (let r = top; r < H; r++) for (let c = 0; c < W; c++) spots.push([r, c]);
    for (let i = spots.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [spots[i], spots[j]] = [spots[j], spots[i]]; }
    let n = 0;
    for (const [r, c] of spots) {
      if (n >= total) break;
      const at = (y, x) => g[y]?.[x]?.c;
      for (let k = 0; k < 3; k++) {
        const col = (n + k) % 3;           // keeps the three elements balanced
        const near = [[0, 1], [1, 0]].some(([y, x]) => [-2, -1, 1, 2].filter(d => at(r + y * d, c + x * d) === col).length >= 2);
        if (!near) { g[r][c] = { c: col, s: 1 }; n++; break; }
      }
    }
    if (n >= total) return g;
  }
}

function cellsOf(p) {
  const { r, c, o, a, b } = p;
  return o === 0 ? [[r, c, a, 'l'], [r, c + 1, b, 'r']] : o === 1 ? [[r - 1, c, a, 'u'], [r, c, b, 'd']]
    : o === 2 ? [[r, c, b, 'l'], [r, c + 1, a, 'r']] : [[r - 1, c, b, 'u'], [r, c, a, 'd']];
}
const fits = (g, p) => cellsOf(p).every(([r, c]) => c >= 0 && c < W && r < H && (r < 0 || !g[r][c]));

function findLines(g) {
  const lines = [];
  const scan = (n, m, at) => { for (let i = 0; i < n; i++) for (let j = 0; j < m;) {
    const [r, c] = at(i, j), cell = g[r][c]; let k = j + 1;
    if (cell) { while (k < m) { const [y, x] = at(i, k); if (g[y][x]?.c !== cell.c) break; k++; }
      if (k - j >= 4) lines.push({ c: cell.c, cells: Array.from({ length: k - j }, (_, q) => at(i, j + q)) }); }
    j = k;
  } };
  scan(H, W, (i, j) => [i, j]); scan(W, H, (i, j) => [j, i]);
  return lines;
}
function removeCells(g, cells) {
  for (const [r, c] of cells) {
    const cell = g[r][c]; if (!cell) continue;
    if (cell.l) { const [y, x] = PARTNER[cell.l], o = g[r + y]?.[c + x]; if (o) delete o.l; }
    g[r][c] = null;
  }
}
function settleStep(g) {                    // everything loose falls one row; true if anything moved
  let moved = false;
  for (let r = H - 2; r >= 0; r--) for (let c = 0; c < W; c++) {
    const x = g[r][c]; if (!x || x.s || x.l === 'r' || g[r + 1][c]) continue;
    if (x.l === 'l') { if (g[r + 1][c + 1]) continue; g[r + 1][c + 1] = g[r][c + 1]; g[r][c + 1] = null; }
    g[r + 1][c] = x; g[r][c] = null; moved = true;
  }
  return moved;
}
function place(g, p) {
  for (const [r, c, col, l] of cellsOf(p)) if (r >= 0) g[r][c] = { c: col, l };
  for (const [r, c, , l] of cellsOf(p)) if (r < 0 && l === 'u' && g[r + 1]?.[c]) delete g[r + 1][c].l;
}

class Game {
  constructor({ level, seed, speed = 1, on = () => {} }) {
    const rand = rng(seed);
    this.g = layout(level, rand); this.pieceRand = rng(seed ^ 0x5bd1e995); this.junkRand = rng(seed ^ 0x9e3779b9);
    this.speed = speed; this.on = on; this.state = 'play'; this.phase = 'wait'; this.t = 350; this.time = 0;
    this.pieces = 0; this.score = 0; this.chain = 0; this.sent = []; this.junk = []; this.soft = false;
    this.next = this.draw(); this.p = null; this.flash = null;
  }
  draw() { return [Math.floor(this.pieceRand() * 3), Math.floor(this.pieceRand() * 3)]; }
  get left() { let n = 0; for (const row of this.g) for (const x of row) if (x?.s) n++; return n; }
  get delay() { return Math.max(110, 820 / this.speed * Math.pow(.965, Math.floor(this.pieces / 8))); }
  spawn() {
    if (this.junk.length) {                 // beads sent by the rival arrive between charms
      const beads = this.junk.shift(), start = Math.floor(this.junkRand() * W);
      [...beads].forEach((c, i) => { const x = (start + i * 2 + (i * 2 >= W ? 1 : 0)) % W; if (!this.g[0][x]) this.g[0][x] = { c: +c }; });
      this.on('junk', beads); this.phase = 'settle'; this.t = 60; this.fromJunk = true; return;
    }
    const [a, b] = this.next; this.next = this.draw(); this.pieces++;
    this.p = { r: 0, c: 3, o: 0, a, b }; this.chain = 0; this.sent = []; this.phase = 'fall'; this.t = this.delay; this.lockT = 0;
    if (!fits(this.g, this.p)) { this.p = null; this.end('lost'); }
  }
  end(s) { this.state = s; this.phase = 'over'; this.on(s); }
  try(q) { if (this.phase === 'fall' && this.state === 'play' && fits(this.g, q)) { this.p = q; return true; } return false; }
  move(d) { const ok = this.p && this.try({ ...this.p, c: this.p.c + d }); if (ok) this.on('move'); return ok; }
  turn(d = 1) {
    if (!this.p) return false; const q = { ...this.p, o: (this.p.o + d + 4) % 4 };
    const ok = this.try(q) || this.try({ ...q, c: q.c - 1 }) || (q.o % 2 === 1 && this.try({ ...q, c: q.c + 1 }));
    if (ok) this.on('turn'); return ok;
  }
  down() { if (!this.p) return false; if (this.try({ ...this.p, r: this.p.r + 1 })) { this.t = this.delay; return true; } this.lock(); return false; }
  ghost() { if (!this.p) return null; let q = this.p; while (fits(this.g, { ...q, r: q.r + 1 })) q = { ...q, r: q.r + 1 }; return q; }
  drop() { if (!this.p || this.phase !== 'fall') return; this.p = this.ghost(); this.lock(); }
  lock() { place(this.g, this.p); this.p = null; this.fromJunk = false; this.on('lock'); this.resolve(); }
  resolve() {
    const lines = findLines(this.g);
    if (!lines.length) {
      if (this.sent.length >= 2 && !this.fromJunk) this.on('attack', this.sent.slice(0, 4).join(''));
      this.sent = []; this.phase = 'wait'; this.t = 130; return;
    }
    this.chain++; for (const l of lines) this.sent.push(l.c);
    this.flash = [...new Map(lines.flatMap(l => l.cells).map(x => [x.join(), x])).values()];
    const freed = this.flash.filter(([r, c]) => this.g[r][c].s);
    this.score += (freed.length * 100 + this.flash.length * 10) * this.chain;
    this.phase = 'clear'; this.t = CLEAR; this.on('clear', { cells: this.flash.map(([r, c]) => [r, c, this.g[r][c].c, this.g[r][c].s]), chain: this.chain, lines: lines.length, runs: lines });
  }
  tick(dt) {
    if (this.state !== 'play') return;
    this.time += dt; this.t -= this.soft && this.phase === 'fall' ? dt * Math.max(1, this.delay / 45) : dt;
    if (this.t > 0) return;
    if (this.phase === 'wait') this.spawn();
    else if (this.phase === 'fall') {
      if (this.try({ ...this.p, r: this.p.r + 1 })) { this.t = this.delay; this.lockT = 0; }
      else if (!this.lockT && !this.soft) { this.lockT = 1; this.t = Math.max(0, 420 - this.delay * .3); } // a moment to slide before it sticks
      else this.lock();
    } else if (this.phase === 'clear') {
      removeCells(this.g, this.flash); this.flash = null;
      if (!this.left) return this.end('won');
      this.phase = 'settle'; this.t = 40;
    } else if (this.phase === 'settle') { if (settleStep(this.g)) this.t = 45; else this.resolve(); }
  }
}

// Computer player: tries every landing spot and scores the board that results.
function rate(g0, p) {
  const g = g0.map(r => r.map(x => x && { ...x })); place(g, p); let score = 0;
  for (let k = 0; k < 6; k++) {
    const lines = findLines(g); if (!lines.length) break;
    for (const l of lines) for (const [r, c] of l.cells) score += g[r][c]?.s ? 260 : 14;
    removeCells(g, lines.flatMap(l => l.cells)); while (settleStep(g));
  }
  const win = [0, 1, 6, 22, 0];
  for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
    if (g[r][c] && !g[r][c].s) score -= 3 + (r < 5 ? (5 - r) * 14 : 0) + (r < 3 && (c === 3 || c === 4) ? 90 : 0);
    for (const [y, x, w] of [[1, 0, 1], [0, 1, .55]]) {
      if (r + y * 3 >= H || c + x * 3 >= W) continue;
      let col = -1, n = 0, s = 0, ok = true;
      for (let i = 0; i < 4; i++) { const q = g[r + y * i][c + x * i]; if (!q) continue; if (col >= 0 && q.c !== col) { ok = false; break; } col = q.c; n++; if (q.s) s++; }
      if (ok && n) score += win[n] * w * (s ? 2.4 : 1);
    }
  }
  for (let c = 0; c < W; c++) { let above = -1, mixed = 0; for (let r = 0; r < H; r++) { const q = g[r][c]; if (!q) continue; if (above >= 0 && q.c !== above) mixed++; if (q.s) score -= mixed * 16; above = q.c; } }
  return score;
}
class Bot {
  constructor(game, { every = 260, noise = 0 }) { this.game = game; this.every = every; this.noise = noise; this.t = 0; this.id = -1; }
  tick(dt) {
    const G = this.game; if (!G.p || G.phase !== 'fall') return;
    if (this.id !== G.pieces) { this.id = G.pieces; this.goal = this.plan(); this.t = this.every * 1.6; }
    this.t -= dt; if (this.t > 0) return; this.t = this.every;
    if (!this.goal) return G.drop();
    if (G.p.o !== this.goal.o) { if (!G.turn()) this.goal = null; }
    else if (G.p.c !== this.goal.c) { if (!G.move(Math.sign(this.goal.c - G.p.c))) this.goal = null; }
    else if (this.every < 60) G.drop(); else if (G.down()) this.t = this.every * .4;
  }
  plan() {
    const G = this.game; let best = null, top = -1e9;
    for (let o = 0; o < 4; o++) for (const dir of [-1, 1]) for (let c = 3; c >= 0 && c < W; c += dir) {
      let q = { ...G.p, r: 0, o, c }; if (!fits(G.g, q)) break;
      while (fits(G.g, { ...q, r: q.r + 1 })) q = { ...q, r: q.r + 1 };
      const s = rate(G.g, q) + Math.random() * this.noise; if (s > top) { top = s; best = q; }
    }
    return best;
  }
}

// A board as 128 letters, for drawing the rival: abc = sprites, 012 = loose beads, then left, right, top and bottom halves.
const HALF = { l: 'def', r: 'ghi', u: 'jkl', d: 'mno' };
const packBoard = G => {
  const g = G.g.map(r => r.map(x => x ? (x.s ? 'abc' : x.l ? HALF[x.l] : '012')[x.c] : '.'));
  if (G.p) for (const [r, c, col, l] of cellsOf(G.p)) if (r >= 0) g[r][c] = HALF[l][col];
  return g.map(r => r.join('')).join('');
};
const unpackBoard = b => { const out = []; for (let i = 0; i < 128; i++) { const q = b[i]; if (q === '.') continue; const r = i >> 3, c = i % 8, n = 'abcdefghijklmno'.indexOf(q);
  out.push([r, c, n < 0 ? { c: +q } : n < 3 ? { c: n, s: 1 } : { c: n % 3, l: 'lrud'[Math.floor(n / 3) - 1] }]); } return out; };
if (typeof module !== 'undefined') module.exports = { Game, Bot, layout, rng, findLines, W, H, packBoard, spritesFor };
