'use strict';
const P = 5, R = 1.45;
const COL = { i: '#ebe6dc', m: '#7f7b73', d: '#2c2b28', h: '#c9c4ba', o: '#ff5a1f', b: '#4c8dff', g: '#38d98a', p: '#ff5fae', y: '#ffc94d', r: '#ff3b30', s: '#8a8378' };
// a 10-step brightness ramp, '0' (barely there) .. '9' (full ink), for shading, trails and fractals
for (let k = 0; k < 10; k++) { const a = 0.10 + 0.9 * Math.pow(k / 9, 1.25); COL[k] = `rgb(${Math.round(14 + (235 - 14) * a)},${Math.round(15 + (230 - 15) * a)},${Math.round(16 + (220 - 16) * a)})`; }
const ramp = v => String(clamp(Math.round(v * 9), 0, 9));
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const easeIO = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const hr = n => { let x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const lerp = (a, b, k) => a + (b - a) * k;

/* ---------- drawing helpers: a frame is a list of [x, y, style] cells ---------- */
const EXTRA = { ',': ['00', '00', '00', '01', '10'], ' ': ['00', '00', '00', '00', '00'] };
function T(str) { const cells = []; let cx = 0; for (const ch of String(str)) { let sh; if (EXTRA[ch]) { const r = EXTRA[ch]; sh = { cells: [], w: r[0].length }; r.forEach((row, y) => { for (let x = 0; x < row.length; x++) if (row[x] === '1') sh.cells.push([x, y]); }); } else sh = Dots.textShape(ch); for (const [x, y] of sh.cells) cells.push([cx + x, y]); cx += sh.w + 1; } return { cells, w: Math.max(1, cx - 1), h: 5 }; }
function scale(sh, k) { const cells = []; for (const [x, y] of sh.cells) for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) cells.push([x * k + a, y * k + b]); return { cells, w: sh.w * k, h: sh.h * k }; }
function put(f, sh, ox, oy, st) { const a = Array.isArray(f) ? f : f.cells; for (const c of sh.cells) a.push([ox + c[0], oy + c[1], c[2] || st || 'i']); return f; }
function rows(r, map) { const cells = []; r.forEach((row, y) => { for (let x = 0; x < row.length; x++) { const ch = row[x]; if (ch !== '.' && ch !== ' ') cells.push([x, y, ch === '#' ? (map && map['#']) || 'i' : (map && map[ch]) || ch]); } }); return { cells, w: Math.max(...r.map(x => x.length)), h: r.length }; }
const text = (f, s, x, y, st) => put(f, T(s), x, y, st);
const ctext = (f, s, cols, y, st, k) => { const sh = k ? scale(T(s), k) : T(s); return put(f, sh, Math.round((cols - sh.w) / 2), y, st); };
// keep the first p of a shape's cells, in the order key() gives (lower first)
function part(sh, p, key) { const c = sh.cells.slice().sort((a, b) => key(a) - key(b)); return { cells: c.slice(0, Math.ceil(c.length * clamp(p, 0, 1))), w: sh.w, h: sh.h }; }
const upward = c => -c[1] * 1000 + c[0], leftward = c => c[0] * 1000 + c[1];

// little people, 5x7
const MAN = {
  stand: ['..#..', '.###.', '#.#.#', '..#..', '..#..', '.#.#.', '#...#'],
  walk:  ['..#..', '.###.', '#.#.#', '..#..', '..#..', '..#..', '.#.#.'],
  up:    ['#.#.#', '.###.', '..#..', '..#..', '..#..', '.#.#.', '#...#'],
  up2:   ['..#..', '####.', '..#.#', '..#..', '..#..', '.#.#.', '#...#'],
};
const man = (f, pose, x, y, st) => put(f, rows(MAN[pose]), x, y, st || 'i');
const walker = (f, t, x, y, st) => man(f, Math.floor(t / 140) % 2 ? 'walk' : 'stand', Math.round(x), y, st);
/* ---------- a picture's crew: how many dots it needs, where its pile sits, and the clock ---------- */
// the most dots this picture ever lights at once (a screen picture: exactly its one frame)
function crewNeed(def) {
  if (def.pile === false) return def.frame(0).length;
  let need = 0; for (let t = 0; t < (def.intro || 0) + (def.loop || 0) + 50; t += 40) need = Math.max(need, def.frame(t).length);
  return need;
}
// the crew: what it needs plus a few spares, so a new cell can take a pile dot while freed ones are still on their way
// (a small picture gets a few spares, not sixteen: its whole point is fitting a small gap)
const crewSize = (def, need) => def.pile === false ? need : need + Math.min(16, Math.max(4, Math.ceil(need * 0.15)));
const pileSpare = N => Math.min(40, Math.max(8, Math.ceil(N * 0.3)));
// the pile lives under the picture: rows widest first, filled from the bottom-centre out, with room for up to 40
// more than the crew so a dot coming back always finds a free spot. Cells are [x, y] in the picture's grid. width: how
// wide the pile may spread (the picture's width on the board; the site makes big crews a lower, wider mound).
function pileOf(def, N, width) {
  const cols = def.cols, screen = def.pile === false;
  const base = Math.max(4, (width || cols) - 8), pileRows = []; for (let r = 0, n = 0; !screen && n < N + pileSpare(N); r++) { const w = Math.max(Math.ceil(base * 0.55), base - 2 * r); pileRows.push(w); n += w; }
  const rowsN = def.rows + (screen ? 0 : pileRows.length + 1);
  const slots = [];
  if (screen) for (const [x, y] of def.frame(0)) slots.push([x, y]);
  pileRows.forEach((w, r) => { const x0 = Math.round((cols - w) / 2), order = []; for (let k = 0; k < w; k++) order.push(x0 + k); order.sort((a, b) => Math.abs(a - cols / 2) - Math.abs(b - cols / 2)); for (const x of order) slots.push([x, rowsN - 1 - r]); });
  return { slots, rowsN };
}
// the same picture at half size: each 2x2 block of cells is one cell, lit if any of the four is, in its
// strongest style (colour over ink over the shading ramp over the dim ones). The site plays big pictures this way
// in the many places a full-size one doesn't fit.
const STRONG = 'rpoybgih9876543210msd';
function half(def) {
  if (def._half) return def._half;
  const cols = Math.ceil(def.cols / 2), rows = Math.ceil(def.rows / 2), rank = s => STRONG.indexOf(s);
  return (def._half = Object.assign({}, def, { cols, rows, half: true, frame(t) {
    const m = new Map();
    for (const [x, y, s] of def.frame(t)) { if (x < 0 || y < 0) continue; const k = (y >> 1) * cols + (x >> 1), o = m.get(k); if (o === undefined || rank(s) < rank(o)) m.set(k, s); }
    const out = []; for (const [k, s] of m) out.push([k % cols, (k / cols) | 0, s]); return out;
  } }));
}
// where in its story a picture is, t ms after it started (an intro plays once, then the loop repeats)
const clockAt = (def, t) => def.intro && t > def.intro + def.loop ? def.intro + ((t - def.intro) % def.loop) : (!def.intro ? t % def.loop : t);

/* ---------- the player: a fixed crew of dots acting out a picture ----------
   Motion and assignment only, no drawing: the board's tiles use it, and so does the site, where the crew is real
   dots that walked over from the depot. Each step is told what the picture looks like now: a cell that stays lit
   keeps its dot, a new cell takes the nearest freed or pile dot, and a dot nobody needs walks back to the first
   free pile slot. Nobody appears or vanishes. Positions are px from the picture's top-left cell (cell * P).
   slots: the pile's cells; at[k]: the slot dot k starts on; rowsN: the lowest row a picture may light. */
function Player(def, slots, at, rowsN) {
  const N = at.length, cols = def.cols;
  const SX = new Float32Array(N), SY = new Float32Array(N), TX = new Float32Array(N), TY = new Float32Array(N), T0 = new Float64Array(N), DUR = new Float32Array(N), ST = new Array(N).fill('h'), SLOT = new Int32Array(N).fill(-1);
  const slotOcc = new Int32Array(slots.length).fill(-1);
  let cur = new Map();
  function reset() {
    cur = new Map(); slotOcc.fill(-1);
    for (let i = 0; i < N; i++) { const s = at[i], [sx, sy] = slots[s]; SX[i] = TX[i] = sx * P; SY[i] = TY[i] = sy * P; T0[i] = 0; DUR[i] = 1; ST[i] = 'h'; SLOT[i] = s; slotOcc[s] = i; }
  }
  function pos(i, now) { const k = DUR[i] > 0 ? clamp((now - T0[i]) / DUR[i], 0, 1) : 1, e = easeIO(k); return [SX[i] + (TX[i] - SX[i]) * e, SY[i] + (TY[i] - SY[i]) * e]; }
  function move(i, cx, cy, now, delay) {
    const [x, y] = pos(i, now); SX[i] = x; SY[i] = y; TX[i] = cx * P; TY[i] = cy * P;
    const d = Math.hypot(TX[i] - x, TY[i] - y); T0[i] = now + (delay || 0); DUR[i] = Math.min(760, 40 + d * (def.speed || 1.5));
  }
  function toPile(i, now) {
    let best = -1; for (let s = 0; s < slots.length; s++) if (slotOcc[s] < 0) { best = s; break; }
    slotOcc[best] = i; SLOT[i] = best; ST[i] = 'h'; move(i, slots[best][0], slots[best][1], now, Math.random() * 60);
  }
  // tt: the picture's own time, or null for an empty frame (everyone goes back to the pile)
  function step(now, tt) {
    const want = new Map();
    if (tt != null) for (const [x, y, s] of def.frame(tt)) if (x >= 0 && y >= 0 && x < cols && y < rowsN) want.set(y * cols + x, s);
    // on fast-frame pictures, a dot that just went dark stays where it is (dim) instead of walking home
    const linger = tt != null && def.linger && def.linger(tt);
    const next = new Map(), pending = [], freed = [];
    for (const [k, s] of want) { const i = cur.get(k); if (i != null) { next.set(k, i); ST[i] = s; } else pending.push(k); }
    for (const [k, i] of cur) if (!want.has(k)) freed.push([k, i]);
    const used = new Set();
    if (pending.length) {
      const cand = freed.map(f => f[1]); for (let i = 0; i < N; i++) if (SLOT[i] >= 0) cand.push(i);
      const cx = new Float32Array(cand.length), cy = new Float32Array(cand.length), taken = new Uint8Array(cand.length);
      cand.forEach((i, n) => { const p = pos(i, now); cx[n] = p[0]; cy[n] = p[1]; });
      for (const k of pending) {
        const gx = (k % cols) * P, gy = Math.floor(k / cols) * P; let bn = -1, bd = 1e18;
        for (let n = 0; n < cand.length; n++) { if (taken[n]) continue; const dx = cx[n] - gx, dy = cy[n] - gy, d = dx * dx + dy * dy; if (d < bd) { bd = d; bn = n; } }
        if (bn < 0) break; taken[bn] = 1; const i = cand[bn]; used.add(i);
        if (SLOT[i] >= 0) { slotOcc[SLOT[i]] = -1; SLOT[i] = -1; }
        next.set(k, i); ST[i] = want.get(k); move(i, k % cols, Math.floor(k / cols), now, 0);
      }
    }
    for (const [k, i] of freed) {
      if (used.has(i)) continue;
      if (linger && !next.has(k)) { next.set(k, i); ST[i] = 'd'; }
      else toPile(i, now);
    }
    cur = next;
  }
  // everyone is back on the pile and standing still
  function settled(now) { for (let i = 0; i < N; i++) if (SLOT[i] < 0 || now < T0[i] + DUR[i]) return false; return true; }
  reset();
  return { N, ST, SLOT, slots, pos, step, reset, settled };
}

/* ---------- a tile (the board): a player, its pile under it, and a canvas ---------- */
const tiles = [];
function Tile(def) {
  const cols = def.cols, N = crewSize(def, crewNeed(def)), { slots, rowsN } = pileOf(def, N);
  const cv = document.createElement('canvas'), dpr = Math.min(2, devicePixelRatio || 1);
  cv.width = cols * P * dpr; cv.height = rowsN * P * dpr; cv.style.width = cols * P + 'px';
  const ctx = cv.getContext('2d'); ctx.scale(dpr, dpr);
  const pl = Player(def, slots, Array.from({ length: N }, (_, i) => i), rowsN);
  let t0 = performance.now();
  function reset() { pl.reset(); t0 = performance.now(); }
  function draw(now) {
    ctx.fillStyle = '#0e0f10'; ctx.fillRect(0, 0, cols * P, rowsN * P);
    const byC = {};
    for (let i = 0; i < N; i++) { const [x, y] = pl.pos(i, now); (byC[pl.ST[i]] || (byC[pl.ST[i]] = [])).push(x + P / 2, y + P / 2); }
    for (const st in byC) { const a = byC[st]; ctx.fillStyle = COL[st] || st; ctx.beginPath(); for (let k = 0; k < a.length; k += 2) { ctx.moveTo(a[k] + R, a[k + 1]); ctx.arc(a[k], a[k + 1], R, 0, 6.2832); } ctx.fill(); }
  }
  cv.addEventListener('click', reset);
  const t = { cv, def, visible: true, tick(now) { pl.step(now, clockAt(def, Math.max(0, now - t0))); draw(now); }, reset };
  tiles.push(t); return t;
}


/* ---------- registry: sets of pictures call def({...}) ---------- */
// curation shared by the board and the site: duplicates between sets (the bigger version stays), whole sets
// that are out, and tiles renamed after the fact (votes are keyed by the new name)
const CURATION = {
  CUT: new Set(['small:Eliminate the middleman', 'small:The mailroom', 'small:/ai anvil gun', 'small:Continue?', 'first:The town crier', 'art:The Creation of Adam', 'fluid:Dam break']),
  // Dec 9 round 3: jokes and tweet references are out (the whole life set); shimmer: he 👎'd all five on sight (Dec 10)
  CUT_SETS: new Set(['life', 'shimmer']),
  RENAME: { 'Momentum is provably conserved': "Newton's cradle" },
  // never shown at half size: their small text or fine grids turn to mush when each 2x2 block becomes one cell
  NO_HALF: new Set(['first:Words typed today', 'first:Prompts, in crates', 'motion:Today, in two seconds', 'first:Followers, by crane', 'first:Raising the tree',
    'first:Fast frames: the horse', 'algo:Carve, then flood', 'ai:Move 37', 'scenes:Wanderer above the sea of fog', 'cosmos:Unknown pleasures', 'ai:A forward pass']),
};
const DEFS = [], ASSETS = [];
let SET = '';
const setName = n => { SET = n; };
// Live numbers: mteam.space/live.json, today's totals from Yosef on yosef-hub (hub/live.py), which the site puts on
// window.DOTS_LIVE. A picture that shows them says live: [keys it needs], and the site only plays it while those are
// there and fresh, so a counter never shows a made-up number. LIVE_SAMPLE is only for the board and the build's size
// probe: wide digits, so the crew it measures covers real numbers.
const LIVE_SAMPLE = { followers: 18888, words: 8888, prompts: 388, steps: 18888, taps: 888, unlocks: 188, sent: 888, received: 888, sessions: 888, sleep_h: 8.8 };
const LIVE = () => (typeof window !== 'undefined' && window.DOTS_LIVE) || LIVE_SAMPLE;
const def = d => DEFS.push(Object.assign({ set: SET }, d, CURATION.RENAME[d.title] ? { title: CURATION.RENAME[d.title] } : {}));
// assets are lazy: asset(url) hands back a promise straight away, but nothing is fetched until loadAssets asks.
// The board asks for everything up front; the site only for the picture it's about to play.
const LAZY = new Map();
const assetRoot = { from: '/pictures/', to: '/pictures/' }; // the site serves them from somewhere else
const assetURL = u => u.startsWith(assetRoot.from) ? assetRoot.to + u.slice(assetRoot.from.length) : u;
function lazyAsset(url, bin) {
  if (LAZY.has(url)) return LAZY.get(url).p;
  let ok, no; const p = new Promise((a, b) => { ok = a; no = b; });
  const e = { url, set: SET, p, go: null };
  e.load = () => e.go || (e.go = fetch(assetURL(url)).then(r => { if (!r.ok) throw new Error(url + ': HTTP ' + r.status); return bin ? r.arrayBuffer() : r.json(); }).then(ok, no).then(() => p));
  LAZY.set(url, e); ASSETS.push(p); return p;
}
const asset = url => lazyAsset(url, false);     // JSON
const assetBin = url => lazyAsset(url, true);   // ArrayBuffer
// fetch (once) and decode the given assets, or all of them; resolves after the sets' own .then() handlers ran
const loadAssets = urls => Promise.allSettled((urls || [...LAZY.keys()]).map(u => LAZY.has(u) ? LAZY.get(u).load() : Promise.reject(new Error('no asset ' + u))));
