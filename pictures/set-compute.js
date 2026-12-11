// chance & computation: probability, geometry algorithms and machine learning, made of dots (Dec 10 board, round 3b)
(() => {
setName('compute');
const G = 'Chance and computation';
// the first animation frame can land a hair before the tile's clock starts (t < 0): treat that as t = 0
const add = d => def(Object.assign({}, d, { frame: t => d.frame(clamp(t, 0, (d.intro || 0) + d.loop - 1)) }));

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
// keep only cells inside the picture, one entry per cell (the last style wins)
const fin = (f, cols, rows) => { const m = new Map(); for (const c of f) { const x = Math.round(c[0]), y = Math.round(c[1]); if (x >= 0 && y >= 0 && x < cols && y < rows) m.set(y * 4096 + x, [x, y, c[2]]); } return [...m.values()]; };
const plus = (f, x, y, st) => { x = Math.round(x); y = Math.round(y); f.push([x, y, st], [x - 1, y, st], [x + 1, y, st], [x, y - 1, st], [x, y + 1, st]); return f; };
const ease = easeIO;


/* 1 ─ LLOYD RELAXATION: a clump of random points, each repeatedly moved to the centre of its Voronoi cell */
{
  const W = 54, H = 54, N = 18, rnd = mulberry(90210), K = 20;
  // start: a lopsided clump, so every iteration visibly spreads it out
  let S = []; for (let i = 0; i < N; i++) { const a = rnd() * 6.2832, r = Math.sqrt(rnd()) * 13; S.push([20 + r * Math.cos(a), 22 + r * Math.sin(a) * 0.8]); }
  const its = [S.map(p => p.slice())];
  const SS = 1;
  for (let k = 0; k < K; k++) {
    const sx = new Float64Array(N), sy = new Float64Array(N), n = new Float64Array(N);
    for (let y = 0; y < H * SS; y++) for (let x = 0; x < W * SS; x++) {
      const px = (x + 0.5) / SS - 0.5, py = (y + 0.5) / SS - 0.5; let b = 0, bd = 1e9;
      for (let i = 0; i < N; i++) { const dx = S[i][0] - px, dy = S[i][1] - py, d = dx * dx + dy * dy; if (d < bd) { bd = d; b = i; } }
      sx[b] += px; sy[b] += py; n[b]++;
    }
    S = S.map((p, i) => [sx[i] / n[i], sy[i] / n[i]]); its.push(S.map(p => p.slice()));
  }
  // iteration k takes DT(k) ms: the first few slow enough to read, then quicker
  const DT = k => 260 + 700 * Math.exp(-k / 4), at = [0]; for (let k = 0; k < K; k++) at.push(at[k] + DT(k));
  const RUN = at[K], HOLD = RUN + 2600, BACK = HOLD + 1600, LOOP = BACK + 500;
  const sitesAt = t => {
    if (t >= HOLD) { const e = ease(seg(t, HOLD, BACK)); return its[K].map((p, i) => [lerp(p[0], its[0][i][0], e), lerp(p[1], its[0][i][1], e)]); }
    let k = 0; while (k < K - 1 && at[k + 1] <= t) k++;
    const e = ease(clamp((t - at[k]) / (DT(k) * 0.8), 0, 1)); return its[k].map((p, i) => [lerp(p[0], its[k + 1][i][0], e), lerp(p[1], its[k + 1][i][1], e)]);
  };
  add({ g: G, small: true, title: 'Lloyd\'s relaxation', cols: W, rows: H, loop: LOOP, speed: 0.4,
    why: 'Eighteen points in a random clump, each owning the patch of floor closest to it. Move every point to the middle of its patch, redraw, repeat: the clump spreads into an even, almost-honeycomb layout.',
    frame(t) {
      const s = sitesAt(t), f = [];
      // a cell is on an edge if it sits within half a cell of the bisector between its two nearest points
      for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
        let a = -1, ad = 1e9, b = -1, bd = 1e9;
        for (let i = 0; i < N; i++) { const dx = s[i][0] - x, dy = s[i][1] - y, d = dx * dx + dy * dy; if (d < ad) { b = a; bd = ad; a = i; ad = d; } else if (d < bd) { b = i; bd = d; } }
        if ((bd - ad) / (2 * Math.hypot(s[a][0] - s[b][0], s[a][1] - s[b][1])) < 0.5) f.push([x, y, 'm']);
      }
      for (let x = 0; x < W; x++) f.push([x, 0, 'm'], [x, H - 1, 'm']);
      for (let y = 0; y < H; y++) f.push([0, y, 'm'], [W - 1, y, 'm']);
      for (const [x, y] of s) plus(f, x, y, 'o');
      return fin(f, W, H);
    } });
}


/* 2 ─ GIFT WRAPPING: a ray swings around each corner until it hits the next point of the convex hull */
{
  const W = 50, H = 50, NP = 17, SETS = 3;
  const sets = []; for (let s = 0; s < SETS; s++) { const r = mulberry(777 + s * 31), P = []; while (P.length < NP) { const x = 4 + r() * (W - 8), y = 4 + r() * (H - 8); if (Math.hypot(x - W / 2, y - H / 2) < 21 && P.every(q => Math.hypot(q[0] - x, q[1] - y) > 5)) P.push([Math.round(x), Math.round(y)]); } sets.push(P); }
  // Jarvis march, recorded as a list of [from, to, start angle, end angle] sweeps
  const march = P => {
    let cur = P.reduce((b, p, i) => p[0] < P[b][0] ? i : b, 0); const start = cur, hull = [cur], sweeps = []; let ang = -Math.PI / 2;   // start pointing straight up
    for (;;) {
      let best = -1, bd = 1e9;
      for (let i = 0; i < P.length; i++) { if (i === cur) continue; let a = Math.atan2(P[i][1] - P[cur][1], P[i][0] - P[cur][0]) - ang; while (a < -1e-9) a += 6.2832; while (a >= 6.2832 - 1e-9) a -= 6.2832; if (a < bd) { bd = a; best = i; } }
      sweeps.push([cur, best, ang, ang + bd]); ang += bd; cur = best; if (cur === start) break; hull.push(cur);
    }
    return sweeps;
  };
  const marches = sets.map(march);
  const SW = 650, MOVE = 1300, HOLD = 1500;
  const plan = marches.map(m => { const d = m.map(([, , a0, a1]) => 180 + (a1 - a0) / 6.2832 * SW * 2.4); return { d, run: d.reduce((a, b) => a + b, 0) }; });
  const PH = plan.map(p => MOVE + p.run + HOLD), LOOP = PH.reduce((a, b) => a + b, 0);
  add({ g: G, small: true, title: 'Gift wrapping', cols: W, rows: H, loop: LOOP, speed: 0.35,
    why: 'To find the rubber band around a scatter of points, stand on the leftmost one and swing a ray clockwise until it hits another point. Walk there and swing again. When you\'re back where you started, that\'s the convex hull.',
    frame(t) {
      let s = 0; while (t >= PH[s]) { t -= PH[s]; s++; }
      const P = sets[s], Q = sets[(s + SETS - 1) % SETS], m = marches[s], f = [];
      // the points slide from the last set to this one
      const e = ease(seg(t, 0, MOVE * 0.85));
      const pts = P.map((p, i) => [lerp(Q[i][0], p[0], e), lerp(Q[i][1], p[1], e)]);
      let u = t - MOVE, j = 0;
      if (u >= 0) {
        while (j < m.length && u >= plan[s].d[j]) { u -= plan[s].d[j]; j++; }
        for (let k = 0; k < Math.min(j, m.length); k++) line(f, P[m[k][0]][0], P[m[k][0]][1], P[m[k][1]][0], P[m[k][1]][1], 'o');
        if (j < m.length) {
          const [c, , a0, a1] = m[j], k = clamp(u / (plan[s].d[j] - 120), 0, 1), a = lerp(a0, a1, k), [cx, cy] = P[c];
          line(f, cx, cy, cx + Math.cos(a) * 80, cy + Math.sin(a) * 80, k < 1 ? 's' : 'o');
        }
      }
      for (const [x, y] of pts) plus(f, x, y, 'i');
      if (u >= 0 && j < m.length) plus(f, P[m[j][0]][0], P[m[j][0]][1], 'o');
      return fin(f, W, H);
    } });
}


/* 3 ─ DOWNHILL: plain gradient descent vs. a heavy ball with momentum, from the same spot on the same hill */
{
  const W = 104, H = 56, U = 27;   // U cells per unit
  // a curved ravine with a shallow dip near the start and a deeper basin past a low ridge
  const f = (x, y) => { const v = y - 0.35 * x * x + 0.2; return 3.2 * v * v + 0.3 * (x * x - 1) ** 2 + 0.22 * x + 0.12 * Math.sin(3 * x); };
  const grad = (x, y) => { const h = 1e-5; return [(f(x + h, y) - f(x - h, y)) / 2 / h, (f(x, y + h) - f(x, y - h)) / 2 / h]; };
  const toX = x => W / 2 + x * U, toY = y => H / 2 - (y - 0.32) * U, fromX = x => (x - W / 2) / U, fromY = y => 0.32 + (H / 2 - y) / U;
  const STEPS = 130, X0 = 1.95, Y0 = 1.3;
  const run = (lr, beta) => { let x = X0, y = Y0, vx = 0, vy = 0; const p = [[toX(x), toY(y)]]; for (let k = 0; k < STEPS; k++) { const [gx, gy] = grad(x, y); vx = beta * vx - lr * gx; vy = beta * vy - lr * gy; x += vx; y += vy; p.push([toX(x), toY(y)]); } return p; };
  const paths = [[run(0.02, 0), 'i'], [run(0.02, 0.9), 'o']];   // same step size; one keeps 90% of its last step
  // a topographic map: a handful of contour levels, tight near the bottom, drawn where a level passes within half a cell
  let fmin = 1e9; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) fmin = Math.min(fmin, f(fromX(x), fromY(y)));
  const LV = [0.06, 0.22, 0.53, 0.9, 1.5, 2.4], contour = [];
  const val = (x, y) => f(fromX(x), fromY(y)) - fmin;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const v = val(x, y), gm = Math.hypot(val(x + 0.5, y) - val(x - 0.5, y), val(x, y + 0.5) - val(x, y - 0.5));
    for (const c of LV) if (Math.abs(v - c) < 0.5 * gm) { contour.push([x, y, 's']); break; }
  }
  const MS = 66, RUN = STEPS * MS, HOLD = RUN + 2600, WIPE = HOLD + 1400, LOOP = WIPE + 700;
  add({ g: G, title: 'Downhill', cols: W, rows: H, loop: LOOP, speed: 0.3,
    why: 'Two balls start at the same spot on the same hill, both following the slope. The plain one (white) settles into the first dip it finds. The heavy one carries momentum, rolls over the ridge, and finds the deeper valley.',
    frame(t) {
      const f = contour.slice(), k = t < RUN ? t / MS : STEPS, ki = Math.floor(k), fr = k - ki;
      const tail = Math.floor(STEPS * ease(seg(t, HOLD, WIPE)));
      for (const [p, st] of paths) {
        for (let j = Math.max(tail, 0); j < Math.min(ki, STEPS); j++) line(f, p[j][0], p[j][1], p[j + 1][0], p[j + 1][1], st);
        const q = ki < STEPS ? [lerp(p[ki][0], p[ki + 1][0], fr), lerp(p[ki][1], p[ki + 1][1], fr)] : p[STEPS];
        const b = t < WIPE ? q : [lerp(q[0], p[0][0], ease(seg(t, WIPE, LOOP - 100))), lerp(q[1], p[0][1], ease(seg(t, WIPE, LOOP - 100)))];
        plus(f, b[0], b[1], st);
      }
      return fin(f, W, H);
    } });
}


/* 4 ─ 2-OPT: a tangled salesman's tour, untangled one crossing at a time */
{
  const W = 64, H = 50, NC = 22, SETS = 2;
  const sets = [];
  for (let s = 0; s < SETS; s++) {
    const r = mulberry(4242 + 99 * s), P = [];
    while (P.length < NC) { const x = 3 + Math.round(r() * (W - 7)), y = 3 + Math.round(r() * (H - 7)); if (P.every(q => Math.hypot(q[0] - x, q[1] - y) > 7)) P.push([x, y]); }
    // a random tour, then 2-opt: each move cuts two edges and reconnects the other way round (reversing the
    // stretch between them); always take the move that shortens the tour most
    const tour = P.map((_, i) => i); for (let i = NC - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [tour[i], tour[j]] = [tour[j], tour[i]]; }
    const d = (a, b) => Math.hypot(P[a][0] - P[b][0], P[a][1] - P[b][1]), steps = [tour.slice()], cuts = [];
    for (;;) {
      const T = steps[steps.length - 1]; let best = 1e-9, bi = -1, bj = -1;
      for (let i = 0; i < NC - 1; i++) for (let j = i + 2; j < NC; j++) { if (i === 0 && j === NC - 1) continue; const a = T[i], b = T[i + 1], c = T[j], e = T[(j + 1) % NC], g = d(a, b) + d(c, e) - d(a, c) - d(b, e); if (g > best) { best = g; bi = i; bj = j; } }
      if (bi < 0) break;
      cuts.push([[T[bi], T[bi + 1]], [T[bj], T[(bj + 1) % NC]], [T[bi], T[bj]], [T[bi + 1], T[(bj + 1) % NC]]]);
      steps.push(T.slice(0, bi + 1).concat(T.slice(bi + 1, bj + 1).reverse(), T.slice(bj + 1)));
    }
    sets.push({ P, steps, cuts });
  }
  const SLIDE = 1400, MV = 720, HOLD = 2600, PH = sets.map(S => SLIDE + S.cuts.length * MV + HOLD), LOOP = PH.reduce((a, b) => a + b, 0);
  add({ g: G, small: true, title: 'Untangling the salesman', cols: W, rows: H, loop: LOOP, speed: 0.45,
    why: 'Twenty-two cities joined in a random order. 2-opt finds two roads that cross, cuts them, and reconnects the ends the other way, which always makes the trip shorter. Repeat until nothing crosses.',
    frame(t) {
      let s = 0; while (t >= PH[s]) { t -= PH[s]; s++; }
      const S = sets[s], Q = sets[(s + SETS - 1) % SETS].P, f = [];
      const e = ease(seg(t, 0, SLIDE * 0.85)), pts = S.P.map((p, i) => [lerp(Q[i][0], p[0], e), lerp(Q[i][1], p[1], e)]);
      const u = t - SLIDE, m = u < 0 ? 0 : Math.min(S.cuts.length, Math.floor(u / MV)), w = u - m * MV;
      // during move m: first the two doomed roads light up, then they swing over to their new ends
      const swapped = m < S.cuts.length && u >= 0 && w > MV * 0.45, T = S.steps[m + (swapped ? 1 : 0)];
      const hot = m < S.cuts.length && u >= 0 && w < MV * 0.85 ? (swapped ? S.cuts[m].slice(2) : S.cuts[m].slice(0, 2)) : [];
      const isHot = (a, b) => hot.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
      const cold = [], warm = [];
      for (let i = 0; i < NC; i++) { const a = T[i], b = T[(i + 1) % NC]; (isHot(a, b) ? warm : cold).push([a, b]); }
      for (const [a, b] of cold) line(f, pts[a][0], pts[a][1], pts[b][0], pts[b][1], 'm');
      for (const [a, b] of warm) line(f, pts[a][0], pts[a][1], pts[b][0], pts[b][1], 'o');
      // solved: the salesman drives the route once
      const h = u - S.cuts.length * MV - 200;
      if (h > 0 && h < HOLD - 500) { const road = []; for (let i = 0; i < NC; i++) { const a = T[i], b = T[(i + 1) % NC], seg1 = line([], pts[a][0], pts[a][1], pts[b][0], pts[b][1], 'o'); road.push(...seg1.slice(1)); } const k = Math.floor(road.length * h / (HOLD - 500)); for (let j = Math.max(0, k - 6); j <= k; j++) f.push(road[j]); }
      for (const [x, y] of pts) plus(f, x, y, 'i');
      return fin(f, W, H);
    } });
}


/* 5 ─ TWO SPIRALS: a small neural network learning to tell two interleaved spirals apart */
{
  // trained offline (2 → 10 tanh → 10 tanh → 1, Adam, full batch, 440 steps); the asset holds the points and, every
  // 4 steps, the cells within half a cell of where the network's output crosses zero (its decision boundary)
  const W = 56, H = 56, NET = { pts: [], b: [] }, cache = new Map();
  asset('/pictures/compute-spiral.json').then(j => Object.assign(NET, j));
  const boundary = k => { if (!cache.has(k)) { const s = NET.b[k], c = []; for (let i = 0; i < s.length; i += 2) c.push([s.charCodeAt(i) - 48, s.charCodeAt(i + 1) - 48, 'm']); cache.set(k, c); } return cache.get(k); };
  const MS = 95, NS = 110, RUN = NS * MS, HOLD = RUN + 3200, BACK = HOLD + 1500, LOOP = BACK + 400;
  add({ g: G, small: true, title: 'Two spirals', cols: W, rows: H, loop: LOOP, speed: 0.4,
    why: 'Two spirals of points wound into each other, and a tiny neural network (two layers of ten neurons) learning where one ends and the other begins. The gray line is its decision boundary, step by step through training.',
    frame(t) {
      if (!NET.b.length) return [];
      const k = t < RUN ? Math.floor(t / MS) : t < HOLD ? NS - 1 : Math.max(0, Math.floor((NS - 1) * (1 - seg(t, HOLD, BACK))));
      const f = boundary(Math.min(NS - 1, k)).slice();
      for (const [x, y, c] of NET.pts) f.push([x, y, c ? 'o' : 'i']);
      return fin(f, W, H);
    } });
}


/* 6 ─ THE MARBLE ADDER: five rockers count marbles in binary (after Matthias Wandel's wooden adding machine) */
{
  const W = 96, H = 52, NB = 5, M = 14, S = 500, g = 0.00022;
  const RX = k => 68 - 13 * k, RY = k => 17 + 5 * k, L = 6, AA = 0.5, EX = L * Math.cos(AA), EY = L * Math.sin(AA);   // rocker pivots, stepping down to the left
  const yT = x => 46 + 3 * (x - 3) / 85;                         // the return trough, sloping down to the lift
  const LX = 91, TOP = 4, gate = [RX(0), RY(0) - 6], top = [LX - 3, TOP + 1];
  const fd = [top[0] - gate[0], top[1] - gate[1]], fl = Math.hypot(fd[0], fd[1]), feed = s => [gate[0] + fd[0] * s / fl, gate[1] + fd[1] * s / fl];
  const fall = h => Math.sqrt(2 * Math.max(0, h) / g);
  // one marble's trip for a counter value v: its carry runs through every trailing 1 of v
  const trips = [];
  for (let v = 0; v < 32; v++) {
    let d = 0; while (d < NB && (v >> d) & 1) d++;
    const segs = [], hit = []; let tt = 0;
    const go = (dur, fn) => { segs.push([tt, tt + dur, fn]); tt += dur; };
    go(fall(4), k => [gate[0], gate[1] + 4 * k * k]);
    for (let k = 0; k <= Math.min(d, NB - 1); k++) {
      const cx = RX(k), cy = RY(k) - 2; hit.push(tt);
      go(110, () => [cx, cy]);
      if (k < d) {
        go(130, q => [cx - EX * q, cy + EY * q]);
        if (k < NB - 1) { const x1 = RX(k + 1), y1 = RY(k + 1) - 2; go(230, q => [lerp(cx - EX, x1, q), lerp(cy + EY, y1, q * q)]); }
      } else go(130, q => [cx + EX * q, cy + EY * q]);
    }
    // off the end: drop into the trough, roll to the lift, ride up, roll down the feeder to the queue
    const [ex, ey] = segs[segs.length - 1][2](1), dx = d < NB ? 2 : -3, ty = yT(ex + dx) - 2, fdur = fall(ty - ey);
    go(fdur, q => [ex + dx * q, ey + (ty - ey) * q * q]);
    const x0 = ex + dx; go((LX - 4 - x0) / 0.05, q => [lerp(x0, LX - 4, q), yT(lerp(x0, LX - 4, q)) - 2]);
    go(140, q => [lerp(LX - 4, LX, q), yT(LX - 4) - 2]);
    const yb = yT(LX - 4) - 2; go((yb - TOP) / 0.045, q => [LX, lerp(yb, TOP, q)]);
    go(140, q => [lerp(LX, top[0], q), lerp(TOP, top[1], q)]);
    trips.push({ segs, hit, J: tt, d });
  }
  const at = (tr, u) => { for (const [a, b, fn] of tr.segs) if (u < b) return fn(clamp((u - a) / (b - a), 0, 1)); return top; };
  const LOOP = 32 * S;
  add({ g: G, title: 'The marble adder', cols: W, rows: H, loop: LOOP, speed: 0.35,
    why: 'Every marble that rolls in adds one. A rocker at 0 flips to 1 and sends the marble home; a rocker at 1 flips to 0 and passes the marble on as a carry. Five rockers count to 31 in binary, then one marble clears them all.',
    frame(t) {
      const f = [], q = Math.floor(t / S) + 1;   // q: the next release to happen
      // the frame: trough, lift rails, feeder rail with its gate post, rocker posts
      line(f, 3, yT(3) + 1, LX - 3, yT(LX - 3) + 1, 's');
      for (let y = TOP - 2; y <= yT(LX) + 1; y++) { f.push([LX + 2, y, 's']); if (y > TOP + 2) f.push([LX - 2, y, 's']); }
      for (let x = LX - 2; x <= LX + 2; x++) f.push([x, TOP - 3, 's']);
      line(f, gate[0] + 3, gate[1] + 2, top[0], top[1] + 2, 's');
      for (let k = 0; k < NB; k++) for (let y = 1; y <= 4; y++) for (let x = -(y >> 1); x <= y >> 1; x++) f.push([RX(k) + x, RY(k) + y, 's']);
      // rockers: bit k is whatever the last marble to reach it left it as; it swings over 110 ms
      for (let k = 0; k < NB; k++) {
        let st = 0, ph = 1;
        for (let r = q - 1; r > q - 1 - 40; r--) { const tr = trips[((r % 32) + 32) % 32]; if (tr.d < k) continue; const h = r * S + tr.hit[k]; if (h > t) continue; st = ((((r + 1) % 32) + 32) % 32 >> k) & 1; ph = clamp((t - h) / 110, 0, 1); break; }
        const a0 = st ? AA : -AA, a = lerp(-a0, a0, ease(ph)), c = Math.cos(a), sn = Math.sin(a);
        line(f, RX(k) - L * c, RY(k) - L * sn, RX(k) + L * c, RY(k) + L * sn, st ? 'o' : 'i');
        line(f, RX(k) - (L - 1) * c, RY(k) + 1 - (L - 1) * sn, RX(k) + (L - 1) * c, RY(k) + 1 + (L - 1) * sn, st ? 'o' : 'i');
      }
      // marbles: the last M releases are every marble there is; each is either on its trip or back in the queue
      for (let r = q - M; r < q; r++) {
        const tr = trips[((r % 32) + 32) % 32], u = t - r * S;
        let p;
        if (u < tr.J) p = at(tr, u);
        else { const rank = r + M - q, s = Math.max(4 * rank, fl - 0.04 * (u - tr.J)); p = feed(Math.min(s, fl)); }
        plus(f, p[0], p[1], 'i');
      }
      return fin(f, W, H);
    } });
}


/* 7 ─ BUFFON'S NEEDLE: drop needles on a plank floor; the fraction that cross a crack gives you π */
{
  const W = 56, D = 11, NL = 9, Y0 = 2, NLINE = 5, FH = Y0 + D * (NLINE - 1), H = FH + 9, NMAX = 3000, SHOW = 34;
  // (seeded so the run ends on 3.14; any seed converges, this one just converges on camera)
  const r = mulberry(17), nd = [], hits = [0];
  for (let n = 0; n < NMAX; n++) {
    const y = r() * D * (NLINE - 1), a = r() * Math.PI, x = 5 + r() * (W - 10), h = Math.sin(a) * NL / 2, c = Math.floor((y - h) / D) !== Math.floor((y + h) / D);
    nd.push([x - Math.cos(a) * NL / 2, Y0 + y - h, x + Math.cos(a) * NL / 2, Y0 + y + h, c]); hits.push(hits[n] + (c ? 1 : 0));
  }
  const SLOW = 12, T1 = SLOW * 420, T2 = T1 + 8000, HOLD = T2 + 3200, LOOP = HOLD + 900;
  const count = t => t < T1 ? Math.floor(t / 420) + 1 : t < T2 ? Math.floor(SLOW * Math.pow(NMAX / SLOW, seg(t, T1, T2))) : NMAX;
  add({ g: G, small: true, title: 'Buffon\'s needle', cols: W, rows: H, loop: LOOP, speed: 0.5,
    why: 'Drop a needle on a floor of planks as wide as the needle is long (almost). The chance it lands across a crack is 2/π, so counting crossings measures π. Three thousand needles in, the count says 3.14.',
    frame(t) {
      const f = [], n = count(t), gone = seg(t, HOLD, LOOP - 100);
      for (let k = 0; k < NLINE; k++) for (let x = 0; x < W; x++) f.push([x, Y0 + D * k, 's']);
      const lo = Math.max(0, n - SHOW), keep = Math.round((n - lo) * (1 - gone));
      for (let j = n - keep; j < n; j++) { const [x0, y0, x1, y1, c] = nd[j]; line(f, x0, y0, x1, y1, c ? 'o' : 'i'); }
      if (hits[n] > 0 && t < HOLD) ctext(f, (2 * NL * n / (D * hits[n])).toFixed(2), W, FH + 3, 'i');
      return fin(f, W, H);
    } });
}


/* 8 ─ BROWNIAN MOTION: one heavy grain in a gas of light, fast molecules */
{
  const W = 58, H = 58, NM = 200, R = 3.6, MASS = 30, DT = 6, REC = 40, FWD = 12000, r = mulberry(1905);
  // an honest little simulation: point molecules bounce off the walls and off the grain (elastic, momentum conserved)
  const mx = new Float64Array(NM), my = new Float64Array(NM), vx = new Float64Array(NM), vy = new Float64Array(NM);
  let gx = W / 2, gy = H / 2, gvx = 0, gvy = 0;
  for (let i = 0; i < NM; i++) { do { mx[i] = 1 + r() * (W - 3); my[i] = 1 + r() * (H - 3); } while (Math.hypot(mx[i] - gx, my[i] - gy) < R + 1); const a = r() * 6.2832, sp = 0.045 + 0.03 * r(); vx[i] = sp * Math.cos(a); vy[i] = sp * Math.sin(a); }
  const frames = [], grain = [];
  for (let k = 0; k <= FWD / REC; k++) {
    const fr = new Int16Array(NM * 2); for (let i = 0; i < NM; i++) { fr[2 * i] = Math.round(mx[i]); fr[2 * i + 1] = Math.round(my[i]); } frames.push(fr); grain.push([gx, gy]);
    for (let s = 0; s < REC / DT; s++) {
      gx += gvx * DT; gy += gvy * DT;
      if (gx < R + 0.5 && gvx < 0 || gx > W - 1.5 - R && gvx > 0) gvx = -gvx;
      if (gy < R + 0.5 && gvy < 0 || gy > H - 1.5 - R && gvy > 0) gvy = -gvy;
      for (let i = 0; i < NM; i++) {
        mx[i] += vx[i] * DT; my[i] += vy[i] * DT;
        if (mx[i] < 0 && vx[i] < 0 || mx[i] > W - 1 && vx[i] > 0) vx[i] = -vx[i];
        if (my[i] < 0 && vy[i] < 0 || my[i] > H - 1 && vy[i] > 0) vy[i] = -vy[i];
        const dx = mx[i] - gx, dy = my[i] - gy, d2 = dx * dx + dy * dy;
        if (d2 < R * R) { const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, rel = (vx[i] - gvx) * nx + (vy[i] - gvy) * ny; if (rel < 0) { const j = 2 * rel / (1 + 1 / MASS); vx[i] -= j * nx; vy[i] -= j * ny; gvx += j / MASS * nx; gvy += j / MASS * ny; } }
      }
    }
  }
  const NF = frames.length - 1, BACK = 4000, HOLD = 600, LOOP = FWD + HOLD + BACK + HOLD;
  // forward, then the whole thing runs backwards to where it began (the equations don't mind)
  const kAt = t => t < FWD ? t / REC : t < FWD + HOLD ? NF : t < FWD + HOLD + BACK ? NF * (1 - (t - FWD - HOLD) / BACK) : 0;
  add({ g: G, small: true, title: 'Brownian motion', cols: W, rows: H, loop: LOOP, speed: 0.25,
    why: 'One heavy grain in a box of light, fast molecules. No single hit moves it much, but the hits never quite balance, so it wanders. Einstein used this jitter in 1905 to prove atoms are real. Then it all runs backwards.',
    frame(t) {
      const k = kAt(t), ki = Math.min(NF, Math.floor(k)), fr = frames[ki], f = [];
      for (let j = 0; j < ki; j += 2) line(f, grain[j][0], grain[j][1], grain[Math.min(ki, j + 2)][0], grain[Math.min(ki, j + 2)][1], 'o');
      for (let i = 0; i < NM; i++) f.push([fr[2 * i], fr[2 * i + 1], 'm']);
      const [cx, cy] = grain[ki];
      for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const X = Math.round(cx) + x, Y = Math.round(cy) + y, d = Math.hypot(X - cx, Y - cy); if (d <= R - 0.1) f.push([X, Y, 'i']); }
      return fin(f, W, H);
    } });
}

})();
