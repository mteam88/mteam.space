// algorithms & math, watched (Dec 9 board, round 3)
(() => {
setName('algo');
const G = 'Algorithms, watched';
// the first animation frame can land a hair before the tile's clock starts (t < 0): treat that as t = 0
const add = d => def(Object.assign({}, d, { frame: t => d.frame(Math.max(0, t)) }));

/* ---------- local helpers ---------- */
// seeded PRNG: every "random" choice below is the same on every visit
const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// a 1-cell line (Bresenham)
function line(f, x0, y0, x1, y1, st) {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy;
  for (;;) { f.push([x0, y0, st]); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
  return f;
}
// keep only cells inside the picture (the pile lives just below it)
const clip = (f, cols, rows) => f.filter(c => c[0] >= 0 && c[1] >= 0 && c[0] < cols && c[1] < rows);
// one entry per cell, the last style wins (the engine sizes its crew from the list length)
const uniq = f => { const m = new Map(); for (const c of f) m.set(c[1] * 4096 + c[0], c); return [...m.values()]; };


/* 1 ─ SORTING: bars of dots that physically trade places; the two being compared light up */
{
  const n = 36, X0 = 4, BY = 37;
  // record every comparison / swap / write as a snapshot of the array plus the indices touched
  function rec(a0, algo) {
    const a = Array.from(a0), steps = [], snap = (i, j) => steps.push([Uint8Array.from(a), i, j]);
    algo({ a, n: a.length,
      cmp(i, j) { snap(i, j); return a[i] - a[j]; },
      look(i) { snap(i, -1); },
      swap(i, j) { const t = a[i]; a[i] = a[j]; a[j] = t; snap(i, j); },
      set(i, v) { a[i] = v; snap(i, -1); } });
    snap(-1, -1); return steps;
  }
  const quick = s => { const q = (lo, hi) => { if (lo >= hi) return; let i = lo; for (let j = lo; j < hi; j++) if (s.cmp(j, hi) < 0) { if (i !== j) s.swap(i, j); i++; } if (i !== hi) s.swap(i, hi); q(lo, i - 1); q(i + 1, hi); }; q(0, s.n - 1); };
  const merge = s => { const a = s.a, m = (lo, hi) => { if (hi <= lo) return; const mid = (lo + hi) >> 1; m(lo, mid); m(mid + 1, hi); const L = a.slice(lo, mid + 1), R = a.slice(mid + 1, hi + 1); let i = 0, j = 0, k = lo; while (i < L.length || j < R.length) s.set(k++, j >= R.length || (i < L.length && L[i] <= R[j]) ? L[i++] : R[j++]); }; m(0, s.n - 1); };
  const heap = s => { const sift = (i, end) => { for (;;) { let c = 2 * i + 1; if (c >= end) return; if (c + 1 < end && s.cmp(c + 1, c) > 0) c++; if (s.cmp(c, i) <= 0) return; s.swap(i, c); i = c; } }; for (let i = (s.n >> 1) - 1; i >= 0; i--) sift(i, s.n); for (let e = s.n - 1; e > 0; e--) { s.swap(0, e); sift(0, e); } };
  const radix = s => { const a = s.a; for (let sh = 1; sh < s.n; sh *= 4) { const b = [[], [], [], []]; for (let i = 0; i < s.n; i++) { s.look(i); b[Math.floor(a[i] / sh) % 4].push(a[i]); } let k = 0; for (const q of b) for (const v of q) s.set(k++, v); } };
  const ALGOS = [['QUICKSORT', quick], ['MERGE SORT', merge], ['HEAPSORT', heap], ['RADIX SORT', radix]];
  const SH = 1100, GAP = 350, SORT = 6200, SW = 700, HOLD = 1000, PH = SH + GAP + SORT + SW + HOLD;
  const sorted = Array.from({ length: n }, (_, i) => i);
  const phases = ALGOS.map(([name, algo], p) => {
    const rnd = mulberry(4100 + p * 17), a = sorted.slice(), shuf = [];
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; shuf.push([Uint8Array.from(a), i, j]); }
    return { name, shuf, steps: rec(a, algo) };
  });
  add({ g: G, small: true, title: 'Four ways to sort', cols: n + 2 * X0, rows: BY + 2, loop: PH * 4, speed: 0.45,
    why: 'Thirty-six bars of dots, shuffled, then sorted four ways: quicksort, merge sort, heapsort, radix. The two bars being compared light up, and every swap really moves the dots from one bar to the other.',
    frame(t) {
      t %= PH * 4; const f = [], p = Math.floor(t / PH), ph = phases[p], u = t - p * PH;
      let a = sorted, hi = -1, hj = -1, done = 0;
      if (u < SH) { const k = Math.min(ph.shuf.length - 1, Math.floor(u / SH * ph.shuf.length)); [a, hi, hj] = ph.shuf[k]; }
      else if (u < SH + GAP) a = ph.shuf[ph.shuf.length - 1][0];
      else if (u < SH + GAP + SORT) { const k = Math.min(ph.steps.length - 1, Math.floor((u - SH - GAP) / SORT * ph.steps.length)); [a, hi, hj] = ph.steps[k]; }
      else done = u > PH - 120 ? 0 : Math.ceil(n * seg(u, SH + GAP + SORT, SH + GAP + SORT + SW));
      for (let i = 0; i < n; i++) { const st = i === hi || i === hj || i < done ? 'o' : 'i'; for (let y = 0; y <= a[i]; y++) f.push([X0 + i, BY - y, st]); }
      return f;
    } });
}


/* 2 ─ MAZE: a recursive backtracker carves it, a breadth-first flood solves it */
{
  const MW = 27, MH = 17, GW = 2 * MW + 1, GH = 2 * MH + 1, gi = (x, y) => y * GW + x, gc = c => gi(2 * (c % MW) + 1, 2 * Math.floor(c / MW) + 1);
  const carve = new Int32Array(GW * GH).fill(-1), pop = new Int32Array(GW * GH).fill(1 << 30), wallTo = new Int32Array(MW * MH).fill(-1), heads = [];
  const rnd = mulberry(271828), vis = new Uint8Array(MW * MH), st = [0]; vis[0] = 1; carve[gc(0)] = 0; heads.push(0);
  let m = 0;
  while (st.length) {
    const c = st[st.length - 1], cx = c % MW, cy = Math.floor(c / MW), nb = [];
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = cx + dx, y = cy + dy; if (x >= 0 && y >= 0 && x < MW && y < MH && !vis[y * MW + x]) nb.push(y * MW + x); }
    m++;
    if (nb.length) {
      const nx = nb[Math.floor(rnd() * nb.length)]; vis[nx] = 1; st.push(nx);
      const w = gi(cx + (nx % MW) + 1, cy + Math.floor(nx / MW) + 1); wallTo[nx] = w; carve[w] = m; carve[gc(nx)] = m; heads.push(nx);
    } else { st.pop(); pop[gc(c)] = m; if (wallTo[c] >= 0) pop[wallTo[c]] = m; heads.push(st.length ? st[st.length - 1] : -1); }
  }
  const MOVES = m, ENT = gi(0, 1), EXIT = gi(GW - 1, GH - 2);
  carve[ENT] = 0; pop[ENT] = 0; carve[EXIT] = carve[gc(MW * MH - 1)]; pop[EXIT] = carve[EXIT];
  // breadth-first search from the entrance, stopping when it reaches the exit (an honest BFS doesn't keep going)
  const dist = new Int32Array(GW * GH).fill(-1), prev = new Int32Array(GW * GH).fill(-1), q = [ENT]; dist[ENT] = 0;
  for (let h = 0; h < q.length; h++) { const c = q[h]; if (c === EXIT) break; for (const d of [1, -1, GW, -GW]) { const nx = c + d; if (nx < 0 || nx >= GW * GH || carve[nx] < 0 || dist[nx] >= 0) continue; if ((d === 1 || d === -1) && Math.floor(nx / GW) !== Math.floor(c / GW)) continue; dist[nx] = dist[c] + 1; prev[nx] = c; q.push(nx); } }
  const DE = dist[EXIT], path = []; for (let c = EXIT; c >= 0; c = prev[c]) path.push(c);
  const cells = []; for (let k = 0; k < GW * GH; k++) if (carve[k] >= 0) cells.push(k);
  const T1 = 6500, T2 = 7000, T3 = 11000, T4 = 12600, T5 = 15600, T6 = 17200, LOOP = 17800;
  add({ g: G, small: true, title: 'Carve, then flood', cols: GW, rows: GH, loop: LOOP, speed: 0.4,
    why: 'A depth-first backtracker carves a maze, its bright tail the path back home. Then a breadth-first flood pours in from the left, and the moment it touches the exit, the shortest route lights up.',
    frame(t) {
      const f = [], mv = Math.floor(MOVES * seg(t, 0, T1)), front = DE * seg(t, T2, T3), np = Math.ceil(path.length * seg(t, T3, T4));
      const head = t < T1 ? heads[mv] : -1, onPath = new Set(path.slice(0, np));
      for (const k of cells) {
        if (carve[k] > mv) continue;
        if (t > T5 && hr(k * 0.37 + 1) < seg(t, T5, T6) * (onPath.has(k) ? 0.6 : 1.4)) continue;
        let s = t < T1 && mv < pop[k] ? 'i' : 'm';
        if (t >= T2 && dist[k] >= 0 && dist[k] <= front) s = 'i';
        if (onPath.has(k)) s = 'o';
        f.push([k % GW, Math.floor(k / GW), s]);
      }
      if (head >= 0) { const g = gc(head); f.push([g % GW, Math.floor(g / GW), 'o']); }
      return f;
    } });
}


/* 3 ─ GOSPER'S GLIDER GUN: Conway's Life, live cells only, gliders streaming out forever */
{
  const GUN = ['........................O...........', '......................O.O...........', '............OO......OO............OO', '...........O...O....OO............OO', 'OO........O.....O...OO..............', 'OO........O...O.OO....O.O...........', '..........O.....O.......O...........', '...........O...O....................', '............OO......................'];
  // after INTRO generations the view is exactly periodic (checked), so the loop is one 30-generation cycle
  const VW = 60, VH = 44, OX = 2, OY = 2, SW = VW + 90, SH = VH + 90, MS = 60, INTRO = 210, PER = 30;
  let g = new Uint8Array(SW * SH), nx = new Uint8Array(SW * SH);
  GUN.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x] === 'O') g[(y + OY) * SW + x + OX] = 1; });
  const gens = [];
  for (let k = 0; k <= INTRO + PER; k++) {
    const live = []; for (let y = 0; y < VH; y++) for (let x = 0; x < VW; x++) if (g[y * SW + x]) live.push([x, y, x < 38 && y < 12 ? 'i' : 'o']);
    gens.push(live);
    for (let y = 1; y < SH - 1; y++) for (let x = 1; x < SW - 1; x++) { const i = y * SW + x, s = g[i - SW - 1] + g[i - SW] + g[i - SW + 1] + g[i - 1] + g[i + 1] + g[i + SW - 1] + g[i + SW] + g[i + SW + 1]; nx[i] = s === 3 || (s === 2 && g[i]) ? 1 : 0; }
    [g, nx] = [nx, g];
  }
  add({ g: G, small: true, title: 'The glider gun', cols: VW, rows: VH, intro: INTRO * MS, loop: PER * MS, speed: 0.35,
    why: 'Conway\'s Game of Life: four rules, no player. Bill Gosper\'s gun (1970) shuttles back and forth and fires a glider every thirty generations, forever. They walk off the edge into the pile.',
    frame(t) { return gens[Math.min(gens.length - 1, Math.floor(t / MS))]; } });
}


/* 4 ─ LANGTON'S ANT: ten thousand steps of mess, then it builds a highway */
{
  const W = 200, S = 11700, dx = [0, 1, 0, -1], dy = [-1, 0, 1, 0];
  // run once to find where it goes, then replay per frame (cheap: S steps)
  const run = (n, g) => { let x = 100, y = 100, d = 0; for (let s = 0; s < n; s++) { const i = y * W + x; if (!g[i]) { d = (d + 1) & 3; g[i] = 1; } else { d = (d + 3) & 3; g[i] = 0; } x += dx[d]; y += dy[d]; } return [x, y]; };
  let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1; { const g = new Uint8Array(W * W); run(S, g); for (let i = 0; i < W * W; i++) if (g[i]) { const x = i % W, y = Math.floor(i / W); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }
  const M = 3, cols = x1 - x0 + 1 + 2 * M, rows = y1 - y0 + 1 + 2 * M;
  // steps shown at time t: crawl, then fast-forward exponentially to the highway, then watch it build
  const steps = t => t < 2200 ? Math.floor(t / 2200 * 70) : t < 8500 ? Math.floor(70 * Math.pow(9950 / 70, seg(t, 2200, 8500))) : Math.floor(lerp(9950, S, seg(t, 8500, 13000)));
  const D0 = 15000, D1 = 16600, LOOP = 17200;
  add({ g: G, title: 'Langton\'s ant', cols, rows, loop: LOOP, speed: 0.35,
    why: 'One ant, two rules: on an empty square turn right, on a dot turn left, flip the square, step. For ten thousand steps it makes a mess. Then, for no reason anyone has proven, it starts building a highway.',
    frame(t) {
      const g = new Uint8Array(W * W), [ax, ay] = run(steps(Math.min(t, D0)), g), f = [], out = seg(t, D0, D1);
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = y * W + x; if (g[i] && hr(i * 0.13) >= out) f.push([x - x0 + M, y - y0 + M, 'i']); }
      if (t < D0) f.push([ax - x0 + M, ay - y0 + M, 'o']);
      return f;
    } });
}


/* 5 ─ THE CHAOS GAME: pick a corner at random, jump halfway there, drop a dot. Repeat. */
{
  const cols = 57, rows = 50, V = [[28, 1.5], [1, 47.5], [55, 47.5]], rnd = mulberry(1618);
  let px = V[0][0], py = V[0][1]; const seen = new Map(), order = [], hist = [[px, py, 0]];
  for (let s = 1; s <= 9000; s++) {
    const v = Math.floor(rnd() * 3); px = (px + V[v][0]) / 2; py = (py + V[v][1]) / 2; if (s <= 40) hist.push([px, py, v]);
    const k = Math.round(py) * cols + Math.round(px); if (!seen.has(k)) { seen.set(k, s); order.push([Math.round(px), Math.round(py), s]); }
  }
  const A = 4200, B = 11000, D0 = 13800, D1 = 15200, LOOP = 15800;
  const steps = t => t < A ? Math.floor(t / A * 12) : Math.floor(12 * Math.pow(9000 / 12, seg(t, A, B)));
  add({ g: G, small: true, title: 'The chaos game', cols, rows, loop: LOOP, speed: 0.5,
    why: 'Pick one of three corners at random, jump halfway toward it, drop a dot. Do it nine thousand times. Out of pure randomness, Sierpinski\'s triangle appears.',
    frame(t) {
      const f = [], s = steps(t), out = seg(t, D0, D1);
      for (const [x, y, k] of order) if (k <= s && hr(k * 0.71) >= out) f.push([x, y, 'i']);
      for (const [x, y] of V) if (t < D1) f.push([Math.round(x), Math.round(y), 'o']);
      // early on, show the move: a faint line toward the chosen corner, the new point in orange
      if (s >= 1 && s < hist.length && t < A + 600) { const [x0, y0] = hist[s - 1], [x1, y1, v] = hist[s]; line(f, x0, y0, V[v][0], V[v][1], 'd'); f.push([Math.round(x1), Math.round(y1), 'o']); }
      return f;
    } });
}


/* 6 ─ FOURIER EPICYCLES: fifty spinning circles, end to end, draw a treble clef */
{
  // one stroke, in staff spaces (y up): bottom ball, hook, up the stem, over the top loop, across, round the belly, into the curl
  const PTS = [[-0.55, -1.5], [-0.4, -1.3], [-0.3, -1.55], [-0.5, -1.75], [-0.8, -1.9], [-0.45, -2.25], [0, -2.2], [0.3, -1.8], [0.35, -1], [0.3, 0.2], [0.25, 1.5], [0.18, 3], [0.12, 4.3], [0.15, 5.3], [0.3, 6.2], [0.55, 6.75], [0.8, 6.5], [0.85, 5.9], [0.6, 5.2], [0.2, 4.4], [-0.35, 3.7], [-0.85, 3], [-1.2, 2.2], [-1.3, 1.3], [-1.1, 0.5], [-0.6, -0.05], [0.1, -0.2], [0.75, 0.05], [1.15, 0.6], [1.2, 1.3], [0.95, 1.95], [0.4, 2.3], [-0.15, 2.2], [-0.45, 1.75], [-0.4, 1.15], [-0.05, 0.85], [0.35, 0.95]];
  const K = 6.2, cols = 50, rows = 64, CX = 25, CY = 31;
  // Catmull-Rom through the points, then resample evenly by arc length
  const dense = [];
  for (let i = 0; i < PTS.length - 1; i++) { const p0 = PTS[Math.max(0, i - 1)], p1 = PTS[i], p2 = PTS[i + 1], p3 = PTS[Math.min(PTS.length - 1, i + 2)]; for (let k = 0; k < 20; k++) { const u = k / 20, u2 = u * u, u3 = u2 * u; dense.push([0, 1].map(d => 0.5 * (2 * p1[d] + (-p0[d] + p2[d]) * u + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * u2 + (-p0[d] + 3 * p1[d] - 3 * p2[d] + p3[d]) * u3))); } }
  dense.push(PTS[PTS.length - 1]);
  const acc = [0]; for (let i = 1; i < dense.length; i++) acc.push(acc[i - 1] + Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]));
  const Mh = 256, z = [];
  for (let j = 0, i = 0; j < Mh; j++) { const L = acc[acc.length - 1] * j / (Mh - 1); while (acc[i + 1] < L && i < acc.length - 2) i++; const k = (L - acc[i]) / (acc[i + 1] - acc[i] || 1); z.push([lerp(dense[i][0], dense[i + 1][0], k), -lerp(dense[i][1], dense[i + 1][1], k)]); }
  const zz = z.concat(z.slice().reverse()), M = zz.length;   // out and back: a closed loop the circles can draw
  const terms = [];
  for (let fr = -M / 2; fr < M / 2; fr++) { let re = 0, im = 0; for (let n = 0; n < M; n++) { const a = -2 * Math.PI * fr * n / M, c = Math.cos(a), s = Math.sin(a); re += zz[n][0] * c - zz[n][1] * s; im += zz[n][0] * s + zz[n][1] * c; } terms.push({ fr, re: re / M * K, im: im / M * K, r: Math.hypot(re, im) / M * K }); }
  const dc = terms.find(c => c.fr === 0); terms.sort((a, b) => b.r - a.r);
  const TERMS = terms.filter(c => c.fr !== 0).slice(0, 60);
  const ox = CX - dc.re, oy = CY - dc.im;   // centre the clef in the tile
  const chain = u => { let x = ox + dc.re, y = oy + dc.im; const pts = [[x, y]]; for (const c of TERMS) { const a = 2 * Math.PI * c.fr * u, co = Math.cos(a), si = Math.sin(a); x += c.re * co - c.im * si; y += c.re * si + c.im * co; pts.push([x, y]); } return pts; };
  const NS = 900, tip = []; for (let j = 0; j <= NS; j++) { const p = chain(j / NS); tip.push(p[p.length - 1]); }
  const DRAW = 10000, HOLD = 12800, BACK = 16600, LOOP = 17000;
  add({ g: G, small: true, title: 'Circles on circles', cols, rows, loop: LOOP, speed: 0.3,
    why: 'Sixty circles, each spinning at a whole-number speed, stacked end to end. Any drawing is just a sum of these (Fourier showed how to find them). Here they draw a treble clef, then wind it back up.',
    frame(t) {
      const f = []; let u, a = 0, b = 0, circles = true, st = 'o';
      if (t < DRAW) { u = 0.5 * t / DRAW; b = u; }
      else if (t < HOLD) { u = 0.5; b = 0.5; circles = t < DRAW + 250; st = 'i'; }
      else { u = 0.5 + 0.5 * seg(t, HOLD, BACK); b = 1 - u; }
      const n1 = Math.floor(b * NS);
      for (let j = Math.ceil(a * NS); j < n1; j++) line(f, tip[j][0], tip[j][1], tip[j + 1][0], tip[j + 1][1], st);
      if (circles && t < BACK) {
        const pts = chain(u);
        TERMS.forEach((c, k) => {
          const [x, y] = pts[k], [x2, y2] = pts[k + 1];
          if (c.r >= 2.4 && k < 9) { const nn = Math.ceil(c.r * 7); for (let j = 0; j < nn; j++) f.push([Math.round(x + c.r * Math.cos(j / nn * 6.2832)), Math.round(y + c.r * Math.sin(j / nn * 6.2832)), 'd']); }
          if (k < 24) line(f, x, y, x2, y2, 'm');
        });
        const p = pts[pts.length - 1]; f.push([Math.round(p[0]), Math.round(p[1]), 'i']);
      }
      return uniq(clip(f, cols, rows));
    } });
}


/* 7 ─ TIMES TABLES ON A CIRCLE: join n to k×n, and let k slide */
{
  const N = 40, R = 24, C = 25, cols = 51, rows = 51;
  const kAt = t => { const u = (t % 30000) / 15000, w = u < 1 ? u : 2 - u, s = w * 5, i = Math.min(4, Math.floor(s)), fr = s - i; return 2 + i + easeIO(clamp((fr - 0.25) / 0.75, 0, 1)); };
  const P = a => [C + R * Math.cos(a + Math.PI), C + R * Math.sin(a + Math.PI)];
  add({ g: G, small: true, title: 'Times tables', cols, rows, loop: 30000, speed: 0.5,
    why: 'Forty points on a circle; join each point n to point 2n. Every chord is straight, yet together they bend around a cardioid. Slide 2 up to 3 (a nephroid), 4, 5, 6, and back, like Mathologer\'s famous video.',
    frame(t) {
      const k = kAt(t), f = [];
      for (let i = 0; i < N; i++) { const a = 2 * Math.PI * i / N, [x1, y1] = P(a), [x2, y2] = P(a * k); line(f, x1, y1, x2, y2, 'd'); }
      for (let j = 0; j < 150; j++) { const [x, y] = P(j / 150 * 6.2832); f.push([Math.round(x), Math.round(y), 'm']); }
      // the envelope the chords trace: each chord touches it a 1/(k+1) of the way along, an epicycloid with k-1 cusps
      for (let j = 0; j < 420; j++) { const a = j / 420 * 6.2832, [x1, y1] = P(a), [x2, y2] = P(a * k); f.push([Math.round((k * x1 + x2) / (k + 1)), Math.round((k * y1 + y2) / (k + 1)), 'o']); }
      for (let i = 0; i < N; i++) { const [x, y] = P(2 * Math.PI * i / N); f.push([Math.round(x), Math.round(y), 'i']); }
      return uniq(f);
    } });
}


/* 8 ─ THE DRAGON CURVE: fold a strip of paper in half eight times, open every fold to a right angle */
{
  // raw vertices on the integer lattice: each fold appends a copy of the whole curve, reversed, turned 90° about the end
  let P = [[0, 0], [1, 0]]; const FOLDS = 8, levels = [P];
  for (let j = 0; j < FOLDS; j++) { const [ex, ey] = P[P.length - 1], cp = P.slice(0, -1).reverse().map(([x, y]) => [ex - (y - ey), ey + (x - ex)]); P = P.concat(cp); levels.push(P); }
  const L = 32, FD = 1100, HOLD = 3200, BACKD = 450;
  const UP = FOLDS * FD, T_H = UP + HOLD, LOOP = T_H + FOLDS * BACKD + 900;
  // shape at fold j with angle phi: the copy turns about the end; the whole thing shrinks by 1/√2 and turns 45° per fold so it stays put
  const verts = (j, phi) => {
    const B = levels[j], [ex, ey] = B[B.length - 1], th = phi * Math.PI / 2, c = Math.cos(th), s = Math.sin(th);
    const pts = phi > 0 ? B.concat(B.slice(0, -1).reverse().map(([x, y]) => [ex + (x - ex) * c - (y - ey) * s, ey + (x - ex) * s + (y - ey) * c])) : B;
    const e = j + phi, sc = L * Math.pow(Math.SQRT1_2, e), r = -Math.PI / 4 * e, rc = Math.cos(r) * sc, rs = Math.sin(r) * sc;
    return { pts, n: B.length, map: ([x, y]) => [x * rc - y * rs, x * rs + y * rc] };
  };
  // a camera that drifts from each shape's centre to the next, so every stage sits in the middle of the tile
  const box = v => { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const p of v.pts) { const [x, y] = v.map(p); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return [x0, x1, y0, y1]; };
  const ctr = (j, phi) => { const b = box(verts(j, phi)); return [(b[0] + b[1]) / 2, (b[2] + b[3]) / 2]; };
  const CEN = []; for (let j = 0; j <= FOLDS; j++) CEN.push(j < FOLDS ? ctr(j, 0) : ctr(FOLDS - 1, 1));
  const cam = (j, phi) => { const e = easeIO(phi); return [lerp(CEN[j][0], CEN[j + 1][0], e), lerp(CEN[j][1], CEN[j + 1][1], e)]; };
  let hw = 0, hh = 0;
  for (let j = 0; j < FOLDS; j++) for (let q = 0; q <= 12; q++) { const [cx, cy] = cam(j, q / 12), b = box(verts(j, q / 12)); hw = Math.max(hw, cx - b[0], b[1] - cx); hh = Math.max(hh, cy - b[2], b[3] - cy); }
  const cols = 2 * Math.ceil(hw) + 5, rows = 2 * Math.ceil(hh) + 5;
  add({ g: G, small: true, title: 'Fold it eight times', cols, rows, loop: LOOP, speed: 0.4,
    why: 'Fold a strip of paper in half, again and again, then open every crease to a right angle. Each fold doubles the strip by swinging a copy of it around its end. Eight folds in, you\'re holding the Heighway dragon.',
    frame(t) {
      let j, phi;
      if (t < UP) { j = Math.floor(t / FD); phi = easeIO(clamp((t - j * FD) / (FD * 0.8), 0, 1)); }
      else if (t < T_H) { j = FOLDS - 1; phi = 1; }
      else { const k = Math.min(FOLDS - 1, Math.floor((t - T_H) / BACKD)); j = FOLDS - 1 - k; phi = 1 - easeIO(clamp((t - T_H - k * BACKD) / BACKD, 0, 1)); }
      const v = verts(j, phi), f = [], moving = t < T_H ? phi < 1 : phi > 0;
      let prev = null; const [cx, cy] = cam(j, phi), ox = cols / 2 - cx, oy = rows / 2 - cy;
      v.pts.forEach((p, i) => { const [x, y] = v.map(p), q = [x + ox, y + oy]; if (prev) line(f, prev[0], prev[1], q[0], q[1], moving && i >= v.n ? 'o' : 'i'); prev = q; });
      return uniq(f);
    } });
}


/* 9 ─ TOWER OF HANOI: seven disks, 127 moves, never a big one on a small one */
{
  const ND = 7, PW = 17, cols = PW * 3 + 3, BASE = 21, rows = BASE + 2;
  const moves = []; const solve = (k, a, b, c) => { if (!k) return; solve(k - 1, a, c, b); moves.push([k, a, c]); solve(k - 1, b, a, c); };
  solve(ND, 0, 1, 2); const back = moves.map(([k, a, c]) => [k, c, a]).reverse();   // then undo it, move for move
  const all = moves.concat(back), MV = 170, LOOP = all.length * MV + 2400;
  // state after m moves, replayed (cheap)
  const state = m => { const pegs = [[7, 6, 5, 4, 3, 2, 1], [], []]; for (let i = 0; i < m; i++) { const [k, a, c] = all[i]; pegs[a].pop(); pegs[c].push(k); } return pegs; };
  add({ g: G, small: true, title: 'Tower of Hanoi', cols, rows, loop: LOOP, speed: 1.1,
    why: 'Move the tower one disk at a time, never a big disk on a small one. Seven disks take 127 moves (2⁷ − 1); the legend\'s 64 would take longer than the universe has existed. Here it solves, then undoes itself.',
    frame(t) {
      const half = moves.length * MV, m = t < half ? Math.floor(t / MV) : t < half + 1200 ? moves.length : Math.min(all.length, moves.length + Math.floor((t - half - 1200) / MV));
      const pegs = state(m), f = [], last = m > 0 && m <= all.length && (t < half + 1200 || t < LOOP - 1200) ? all[m - 1][0] : 0;
      for (let x = 0; x < cols; x++) f.push([x, BASE, 's']);
      for (let p = 0; p < 3; p++) { const cx = 2 + PW * p + (PW >> 1); for (let y = BASE - 2 * ND - 3; y < BASE; y++) f.push([cx, y, 'm']); }
      pegs.forEach((pg, p) => { const cx = 2 + PW * p + (PW >> 1); pg.forEach((k, h) => { for (let dy = 0; dy < 2; dy++) for (let x = -k; x <= k; x++) f.push([cx + x, BASE - 1 - 2 * h - dy, k === last ? 'o' : 'i']); }); });
      return f;
    } });
}

})();
