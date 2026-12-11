// machine learning, watched: optimizers, loss surfaces, diffusion, embeddings and networks, made of dots (Dec 10 board, round 4)
(() => {
setName('ai');
const G = 'Machine learning, watched';
// the first animation frame can land a hair before the tile's clock starts (t < 0): treat that as t = 0
const add = d => def(Object.assign({}, d, { frame: t => d.frame(clamp(t, 0, (d.intro || 0) + d.loop - 1)) }));

/* ---------- local helpers ---------- */
const TAU = Math.PI * 2, ease = easeIO;
const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
function line(f, x0, y0, x1, y1, st) {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy, n = 0;
  for (;;) { f.push([x0, y0, st]); if (x0 === x1 && y0 === y1 || ++n > 600) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
  return f;
}
// keep only cells inside the picture, one entry per cell (the last style wins)
const fin = (f, cols, rows) => { const m = new Map(); for (const c of f) { const x = Math.round(c[0]), y = Math.round(c[1]); if (x >= 0 && y >= 0 && x < cols && y < rows) m.set(y * 4096 + x, [x, y, c[2]]); } return [...m.values()]; };
const plus = (f, x, y, st) => { x = Math.round(x); y = Math.round(y); f.push([x, y, st], [x - 1, y, st], [x + 1, y, st], [x, y - 1, st], [x, y + 1, st]); return f; };
const disc = (f, x, y, r, st) => { for (let j = -Math.ceil(r); j <= r; j++) for (let i = -Math.ceil(r); i <= r; i++) if (i * i + j * j <= r * r + 0.3) f.push([Math.round(x) + i, Math.round(y) + j, st]); return f; };
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16), bayer = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];
function cached(fn, ms) { const c = new Map(); ms = ms || 33; return t => { const k = Math.floor(t / ms); let v = c.get(k); if (!v) { v = fn(k * ms); c.set(k, v); } return Array.isArray(v) ? v.slice() : Object.assign({}, v, { f: v.f.slice() }); }; }
// cells where a scalar field crosses one of a set of levels (1 cell thick)
function contours(W, H, val, levels) {
  const L = v => { let k = 0; while (k < levels.length && v > levels[k]) k++; return k; }, lv = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) lv.push(L(val(x, y)));
  const out = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const a = lv[y * W + x]; if ((x + 1 < W && lv[y * W + x + 1] > a) || (y + 1 < H && lv[(y + 1) * W + x] > a) || (x > 0 && lv[y * W + x - 1] > a) || (y > 0 && lv[(y - 1) * W + x] > a)) out.push([x, y, a]); }
  return out;
}
// the six classic optimizers, written out the way the papers write them
const OPT = {
  sgd: (lr) => { return (p, g) => { const q = g(p); return [p[0] - lr * q[0], p[1] - lr * q[1]]; }; },
  momentum: (lr, mu = 0.9) => { let v = [0, 0]; return (p, g) => { const q = g(p); v = [mu * v[0] + lr * q[0], mu * v[1] + lr * q[1]]; return [p[0] - v[0], p[1] - v[1]]; }; },
  nag: (lr, mu = 0.9) => { let v = [0, 0]; return (p, g) => { const q = g([p[0] - mu * v[0], p[1] - mu * v[1]]); v = [mu * v[0] + lr * q[0], mu * v[1] + lr * q[1]]; return [p[0] - v[0], p[1] - v[1]]; }; },
  adagrad: (lr) => { const s = [0, 0]; return (p, g) => { const q = g(p); s[0] += q[0] * q[0]; s[1] += q[1] * q[1]; return [p[0] - lr * q[0] / Math.sqrt(s[0] + 1e-8), p[1] - lr * q[1] / Math.sqrt(s[1] + 1e-8)]; }; },
  rmsprop: (lr, rho = 0.9) => { const s = [0, 0]; return (p, g) => { const q = g(p); for (const i of [0, 1]) s[i] = rho * s[i] + (1 - rho) * q[i] * q[i]; return [p[0] - lr * q[0] / Math.sqrt(s[0] + 1e-8), p[1] - lr * q[1] / Math.sqrt(s[1] + 1e-8)]; }; },
  adam: (lr, b1 = 0.9, b2 = 0.999) => { const m = [0, 0], v = [0, 0]; let t = 0; return (p, g) => { const q = g(p); t++; const o = p.slice(); for (const i of [0, 1]) { m[i] = b1 * m[i] + (1 - b1) * q[i]; v[i] = b2 * v[i] + (1 - b2) * q[i] * q[i]; o[i] -= lr * (m[i] / (1 - b1 ** t)) / (Math.sqrt(v[i] / (1 - b2 ** t)) + 1e-8); } return o; }; },
};
const RACERS = [['sgd', 'SGD', 'i'], ['momentum', 'MOMENTUM', 'g'], ['nag', 'NAG', 'p'], ['adagrad', 'ADAGRAD', 'b'], ['rmsprop', 'RMSPROP', 'y'], ['adam', 'ADAM', 'o']];
const runOpt = (step, p0, g, n) => { let p = p0.slice(); const out = [p]; for (let k = 0; k < n; k++) { p = step(p, g); out.push(p); } return out; };


/* 1 ─ THE OPTIMIZER RACE: six optimizers from one spot on Beale's function (after Alec Radford's 2014 animation) */
{
  const W = 150, H = 118;
  const X0 = -0.6, X1 = 3.9, Y0 = -1.6, Y1 = 1.94, U = W / (X1 - X0);
  const toX = x => (x - X0) * U, toY = y => (Y1 - y) * U, fromX = c => X0 + c / U, fromY = r => Y1 - r / U;
  const beale = (x, y) => (1.5 - x + x * y) ** 2 + (2.25 - x + x * y * y) ** 2 + (2.625 - x + x * y ** 3) ** 2;
  const grad = ([x, y]) => { const a = 1.5 - x + x * y, b = 2.25 - x + x * y * y, c = 2.625 - x + x * y ** 3; return [2 * a * (y - 1) + 2 * b * (y * y - 1) + 2 * c * (y ** 3 - 1), 2 * a * x + 4 * b * x * y + 6 * c * x * y * y]; };
  const N = 300, P0 = [0.7, 1.4];
  const LR = { sgd: 0.002, momentum: 0.002, nag: 0.002, adagrad: 0.5, rmsprop: 0.02, adam: 0.1 };
  const paths = RACERS.map(([k, , st]) => [runOpt(OPT[k](LR[k]), P0, grad, N).map(([x, y]) => [toX(x), toY(y)]), st]);
  // the legend sits in the empty lower-left corner; no contours under it
  const LGX = 3, LGY = H - 6 * 7 - 1, inLegend = (x, y) => x < LGX + 36 && y > LGY - 3;
  const lines = contours(W, H, (x, y) => Math.log(beale(fromX(x), fromY(y)) + 1e-9), [-2.5, -1, 0.5, 1.5, 2.5, 3.5, 4.5, 5.5, 6.5])
    .filter(([x, y]) => !inLegend(x, y) && (x + y) % 2 === 0).map(([x, y, a]) => [x, y, a <= 3 ? 's' : 'd']);
  const legend = []; RACERS.forEach(([, name, st], i) => text(legend, name, LGX, LGY + i * 7, st));
  const STAR = [toX(3), toY(0.5)];
  const MS = 40, RUN = N * MS, TAIL = 50, HOLD = RUN + 3600, BACK = HOLD + 1500, LOOP = BACK + 600;
  add({ g: G, title: 'The optimizer race', cols: W, rows: H, loop: LOOP, speed: 0.22,
    why: 'Six ways to walk downhill, all leaving the same spot on Beale\'s function at once (Alec Radford\'s famous race, rerun for real). Momentum and NAG swing out wide like heavy balls; Adagrad and Adam rescale each direction and cut across. Plain SGD never reaches the bottom (the gray x).',
    frame(t) {
      const f = lines.slice(); f.push(...legend);
      for (let i = -2; i <= 2; i++) if (i) f.push([STAR[0] + i, STAR[1] + i, 'm'], [STAR[0] + i, STAR[1] - i, 'm']);
      const k = t < RUN ? t / MS : N, ki = Math.min(N, Math.floor(k));
      const back = seg(t, HOLD, BACK);
      for (const [p, st] of paths) {
        // during the run, a short tail; at the end, the whole road; then the road rolls back up into the start
        const from = t < RUN ? Math.max(0, ki - TAIL) : Math.floor(N * ease(back));
        for (let j = from; j < ki; j++) line(f, p[j][0], p[j][1], p[j + 1][0], p[j + 1][1], st);
        const q = t < BACK ? p[ki] : p[0];
        if (t < BACK) plus(f, q[0], q[1], st);
      }
      if (t >= BACK || t < 300) plus(f, toX(P0[0]), toY(P0[1]), 'i');
      return fin(f, W, H);
    } });
}


/* 2 ─ THE SADDLE: the same six optimizers on z = x² − y², a shaded surface turning slowly (lit like donut.c) */
{
  const W = 72, H = 68, N = 190, P0 = [1.05, 0.001], LIM = 1.25, K = 0.45;   // K squashes the height a little
  const f2 = (x, y) => x * x - y * y, grad = ([x, y]) => [2 * x, -2 * y];
  const LR = { sgd: 0.01, momentum: 0.004, nag: 0.004, adagrad: 0.1, rmsprop: 0.01, adam: 0.02 };
  // each ball rolls until it reaches the rim of the patch, then rests there
  const paths = RACERS.map(([k, , st]) => { const p = runOpt(OPT[k](LR[k]), P0, grad, N); let out = false; return [p.map(q => { if (out || Math.hypot(q[0], q[1]) > LIM) { out = true; return null; } return q; }), st]; });
  for (const [p] of paths) for (let j = 1; j < p.length; j++) if (!p[j]) p[j] = p[j - 1];
  const MS = 55, RUN = N * MS, HOLD = RUN + 2200, LOOP = HOLD + 1200, TAIL = 28;
  const view = t => { const a = 0.6 + t / LOOP * Math.PI, e = 0.62; return { ca: Math.cos(a), sa: Math.sin(a), ce: Math.cos(e), se: Math.sin(e) }; };
  const S = 26, CX = W / 2, CY = H / 2 + 1;
  const proj = (v, x, y, z) => { const X = x * v.ca - y * v.sa, D = x * v.sa + y * v.ca; return [CX + S * X, CY - S * (z * K * v.ce + D * v.se), D * v.ce - z * K * v.se]; };
  // light from the upper left, a little in front
  const Lt = [-0.5, -0.45, 0.75], Ln = Math.hypot(...Lt), L = Lt.map(c => c / Ln);
  const surface = cached(t => {
    const v = view(t), zb = new Float32Array(W * H).fill(1e9), lum = new Float32Array(W * H);
    for (let x = -LIM; x <= LIM; x += 0.016) for (let y = -LIM; y <= LIM; y += 0.016) {
      if (x * x + y * y > LIM * LIM + 0.01) continue;
      const [px, py, d] = proj(v, x, y, f2(x, y)), cx = Math.round(px), cy = Math.round(py);
      if (cx < 0 || cy < 0 || cx >= W || cy >= H) continue;
      // normal in world space, turned into view space so the light stays put while the surface turns
      let nx = -2 * x * K, ny = 2 * y * K, nz = 1; const nl = Math.hypot(nx, ny, nz); nx /= nl; ny /= nl; nz /= nl;
      const NX = nx * v.ca - ny * v.sa, ND = nx * v.sa + ny * v.ca, NY = nz * v.ce + ND * v.se, NZ = ND * v.ce - nz * v.se;
      const l = Math.abs(NX * L[0] + NY * -L[1] + NZ * -L[2]), k = cy * W + cx;
      if (d < zb[k]) { zb[k] = d; lum[k] = l; }
    }
    const f = [], GL = 10;
    for (let i = 1; i < GL; i++) for (let s = 0; s <= 1; s++) for (let u = -LIM; u <= LIM; u += 0.01) {
      const c = -LIM + 2 * LIM * i / GL, x = s ? c : u, y = s ? u : c; if (x * x + y * y > LIM * LIM) continue; const [px, py, d] = proj(v, x, y, f2(x, y)), cx = Math.round(px), cy = Math.round(py);
      if (cx < 0 || cy < 0 || cx >= W || cy >= H || d > zb[cy * W + cx] + 0.06) continue;
      f.push([cx, cy, 's']);
    }
    // the rim
    for (let a = 0; a < TAU; a += 0.006) { const x = LIM * Math.cos(a), y = LIM * Math.sin(a), [px, py, d] = proj(v, x, y, f2(x, y)), cx = Math.round(px), cy = Math.round(py); if (cx >= 0 && cy >= 0 && cx < W && cy < H && d <= zb[cy * W + cx] + 0.06) f.push([cx, cy, 'i']); }
    return { f, zb };
  }, 40);
  add({ g: G, small: true, title: 'The saddle', cols: W, rows: H, loop: LOOP, speed: 0.25,
    why: 'The same six optimizers, set down a hair off the top of a saddle. Downhill points almost straight at the middle, where the slope vanishes, so plain SGD (white) stalls there; the adaptive ones notice the tiny sideways slope and roll off first.',
    frame(t) {
      const v = view(t), { f, zb } = surface(t), k = t < RUN ? t / MS : N, ki = Math.min(N, Math.floor(k));
      const fade = t < HOLD ? 1 : 1 - seg(t, HOLD, LOOP - 200);
      for (const [p, st] of paths) {
        const q = p[ki], [bx, by, bd] = proj(v, q[0], q[1], f2(q[0], q[1]));
        for (let j = Math.max(0, ki - TAIL); j < ki; j++) {
          const a = proj(v, p[j][0], p[j][1], f2(p[j][0], p[j][1])), b = proj(v, p[j + 1][0], p[j + 1][1], f2(p[j + 1][0], p[j + 1][1]));
          for (const c of line([], a[0], a[1], b[0], b[1], st)) { const z = zb[c[1] * W + c[0]]; if (!(z < Math.min(a[2], b[2]) - 0.08)) f.push(c); }
        }
        const cx = Math.round(bx), cy = Math.round(by), z = cx >= 0 && cx < W && cy >= 0 && cy < H ? zb[cy * W + cx] : 1e9;
        if (fade > 0.5 && !(z < bd - 0.08)) disc(f, bx, by, 1.5, st);
      }
      return fin(f, W, H);
    } });
}


/* 3 ─ WHERE THE RAIN GOES: 900 balls let go on a grid over a bumpy loss surface, each sliding downhill, then sent home coloured by where it ended */
{
  const W = 64, H = 64, SP = 2, U = (W - 2) / 10;   // the patch is x, y in [-5, 5]
  const toC = v => 1 + (v + 5) * U, WR = mulberry(13), WELLS = [];
  // a made-up loss landscape: a shallow bowl with six dents of different widths and depths
  while (WELLS.length < 6) { const c = [WR() * 8 - 4, WR() * 8 - 4]; if (WELLS.every(w => Math.hypot(w[0] - c[0], w[1] - c[1]) > 2.4)) WELLS.push([c[0], c[1], 0.6 + WR() * 0.9, 0.9 + WR() * 1.1]); }
  const grad = (x, y) => { let gx = 0.04 * x, gy = 0.04 * y; for (const [cx, cy, s, a] of WELLS) { const dx = x - cx, dy = y - cy, e = a * Math.exp(-(dx * dx + dy * dy) / (2 * s * s)) / (s * s); gx += e * dx; gy += e * dy; } return [gx, gy]; };
  const MST = ['o', 'b', 'g', 'y', 'p', 'i'];
  // gradient descent with a fixed step length (normalized), so every ball rolls at the same speed and the far ones arrive last
  const NF = 46, balls = [];
  for (let cy = 1; cy < H - 1; cy += SP) for (let cx = 1; cx < W - 1; cx += SP) {
    let x = (cx - 1) / U - 5, y = 5 - (cy - 1) / U; const road = [[cx, cy]];
    for (let k = 1; k <= NF; k++) { for (let s = 0; s < 25; s++) { const [gx, gy] = grad(x, y), g = Math.hypot(gx, gy) + 1e-12, d = Math.min(0.005, 0.002 * g); x -= d * gx / g; y -= d * gy / g; } road.push([toC(x), 1 + (5 - y) * U]); }
    let b = 0, bd = 1e9; WELLS.forEach(([mx, my], i) => { const d = Math.hypot(mx - x, my - y); if (d < bd) { bd = d; b = i; } });
    balls.push({ road, st: MST[b] });
  }
  const DOWN = 5800, SETTLE = DOWN + 500, PAINT = SETTLE + 900, HOME = PAINT + 4200, HOLD = HOME + 3600, GRAY = HOLD + 1200, LOOP = GRAY + 600;
  const at = (b, k) => { const i = Math.min(NF - 1, Math.floor(k)), e = k - i; return [lerp(b.road[i][0], b.road[i + 1][0], e), lerp(b.road[i][1], b.road[i + 1][1], e)]; };
  add({ g: G, small: true, title: 'Where the rain goes', cols: W, rows: H, loop: LOOP, speed: 0.35,
    why: 'Nine hundred balls set on a grid over a bumpy loss surface with six valleys. Each slides straight downhill and lands in one. Then every ball goes back to where it started, coloured by the valley it found: a map of which minimum each starting point leads to.',
    frame(t) {
      const f = [];
      // forward: gray balls slide down; they take their valley's colour once they arrive; then the roads run backwards
      const k = t < DOWN ? NF * t / DOWN : t < PAINT ? NF : t < HOME ? NF * (1 - ease(seg(t, PAINT, HOME))) : 0;
      const lit = t >= SETTLE && t < GRAY + 200;
      for (const b of balls) { const [x, y] = at(b, k); f.push([x, y, lit ? b.st : 'm']); }
      return fin(f, W, H);
    } });
}


/* 4 ─ THE STEP SIZE: the same parabola, four learning rates: too small, right, too big, much too big */
{
  const PW = 38, PH = 30, GX = 4, W = 2 * PW + GX, H = 2 * PH + 3, N = 24, X0 = -0.6;
  // f(x) = x²: each step is x ← (1 − 2·lr)·x, so lr = 0.05 crawls, 0.3 settles, 0.9 rattles in, 1.04 is thrown out
  const RATES = [0.05, 0.3, 0.9, 1.04];
  const cx = x => PW / 2 + x * 15, cy = y => PH - 3 - y * 16.5;
  const runs = RATES.map(lr => { const xs = [X0]; for (let k = 0; k < N; k++) xs.push(xs[k] * (1 - 2 * lr)); return xs; });
  const curve = []; for (let i = 0; i <= 400; i++) { const x = -1.3 + 2.6 * i / 400, y = x * x; if (cy(y) >= 0) curve.push([Math.round(cx(x)), Math.round(cy(y))]); }
  const MS = 520, RUN = N * MS, HOLD = RUN + 1800, LOOP = HOLD + 900;
  add({ g: G, small: true, title: 'The step size', cols: W, rows: H, loop: LOOP, speed: 0.3,
    why: 'One bowl, four step sizes. Too small and it crawls (top left). About right and it settles (top right). Too big and it rattles from wall to wall on its way down. A little bigger still and every bounce lands higher, until it\'s thrown out of the bowl.',
    frame(t) {
      const f = [];
      RATES.forEach((lr, p) => {
        const ox = (p % 2) * (PW + GX), oy = Math.floor(p / 2) * (PH + 3), xs = runs[p];
        for (const [x, y] of curve) if ((x + y) % 2 === 0) f.push([ox + x, oy + y, 'm']);
        const k = t < RUN ? t / MS : N, ki = Math.min(N - 1, Math.floor(k)), e = k - ki;
        // each step is a hop: a little arc from where it was to where the rule sends it
        const hop = (a, b, u) => { const h = 0.18 + 0.25 * Math.abs(b - a); return [cx(lerp(a, b, u)), cy(lerp(a * a, b * b, u) + 4 * h * u * (1 - u))]; };
        for (let j = Math.max(0, ki - 2); j < ki; j++) for (let u = 0; u <= 1; u += 0.04) { const [x, y] = hop(xs[j], xs[j + 1], u); if (x >= 0 && x < PW && y >= 0) f.push([ox + x, oy + y, 's']); }
        const [bx, by] = t < RUN ? hop(xs[ki], xs[ki + 1], ease(Math.min(1, e * 1.25))) : hop(xs[N], xs[N], 0);
        if (bx >= 1 && bx < PW - 1 && by >= 1 && t < HOLD + 400) disc(f, ox + bx, oy + by - 1.5, 1, 'o');
      });
      return fin(f, W, H);
    } });
}


/* 5 ─ DIFFUSION: a real (tiny) diffusion model; 1200 samples drawn from pure noise into the world, a horse, a galaxy */
{
  // trained offline (pictures/ai-diffusion.json): a class-conditional DDPM with 200 steps whose network (an MLP) learned
  // to predict the noise added to points of three pictures: land on a world map, a Muybridge horse, a spiral galaxy.
  // Sampling starts from Gaussian noise; every second step of the reverse chain is stored, then the honest forward
  // process (adding noise back) every fifth step, so each picture dissolves into the static the next one starts from.
  const DF = { n: 0 }, dec = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
  asset('/pictures/ai-diffusion.json').then(j => Object.assign(DF, j, { shapes: j.shapes.map(s => Object.assign(s, { rev: dec(s.rev), fwd: dec(s.fwd) })) }));
  const W = 112, H = 66, IN = 500, REV = IN + 8000, HOLD = REV + 3200, FWD = HOLD + 2600, PH = FWD + 200;
  const cells = (arr, k) => { const f = [], o = k * DF.n * 2; for (let i = 0; i < DF.n; i++) { const x = arr[o + 2 * i]; if (x !== 255) f.push([x, arr[o + 2 * i + 1], 'i']); } return f; };
  add({ g: G, title: 'Noise into a world', cols: W, rows: H, loop: PH * 3, speed: 0.3,
    why: 'A real diffusion model, just very small: it was trained to take a little noise off points of three pictures. Start from pure static and ask it two hundred times; each pass is a small nudge plus fresh noise, and a world map condenses out. Noise goes back in, and the same static becomes a galloping horse, then a galaxy.',
    frame(t) {
      if (!DF.n) return [];
      const S = DF.shapes[Math.floor(t / PH) % 3]; t %= PH;
      if (t < IN) return cells(S.rev, 0);
      // the reverse chain, a little slower at the end where the shape appears
      if (t < REV) return cells(S.rev, Math.min(S.nr - 1, Math.floor((S.nr - 1) * Math.pow(seg(t, IN, REV), 0.8))));
      if (t < HOLD) return cells(S.rev, S.nr - 1);
      return cells(S.fwd, Math.min(S.nf - 1, Math.floor((S.nf - 1) * seg(t, HOLD, FWD))));
    } });
}


/* 6 ─ t-SNE: 800 handwritten digits, each a point in 784 dimensions, laid out flat by t-SNE; then each cluster shows what it is */
{
  // computed offline (pictures/ai-tsne.json): exact t-SNE on 80 of each digit from the MNIST test set, every iteration
  // of the first 300 kept 1 in 3 and after that 1 in 10; the zoom follows the cloud. The glyphs are the average image of
  // each digit's 80 samples (the 42 brightest of 14×14 cells), placed at its cluster.
  const TS = { n: 0 }, ST = ['o', 'b', 'g', 'p', 'y', 'r', 'm', 'i', 'h', 's'];
  asset('/pictures/ai-tsne.json').then(j => { const b = atob(j.xy), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); Object.assign(TS, j, { xy: u, lab: [...j.lab].map(Number) }); });
  const W = 104, H = 84, F0 = 2, MS = 46, IN = 900;
  const RUN = IN + (188 - F0) * MS, SHOW = RUN + 1800, GL = SHOW + 3600, BACK = GL + 900, LOOP = BACK + 600;
  const at = k => { const f = [], o = k * TS.n * 2; for (let i = 0; i < TS.n; i++) if (TS.xy[o + 2 * i] !== 255) f.push([TS.xy[o + 2 * i], TS.xy[o + 2 * i + 1], ST[TS.lab[i]]]); return f; };
  add({ g: G, title: 'Eight hundred digits', cols: W, rows: H, loop: LOOP, speed: 0.3,
    why: 'Eight hundred handwritten digits, each one a point in 784 dimensions (one per pixel). t-SNE squashes them flat while trying to keep neighbours together. Nobody tells it which digit is which; the colours are only for us. At the end, each cluster forms its own average digit.',
    frame(t) {
      if (!TS.n) return [];
      if (t < IN) return at(F0);
      if (t < SHOW) return at(Math.min(TS.nf - 1, F0 + Math.floor((t - IN) / MS)));
      if (t < GL) { const f = []; TS.glyph.forEach((g, d) => { for (const [x, y] of g) f.push([x, y, ST[d]]); }); return f; }
      return at(F0);
    } });
}


/* 7 ─ A FORWARD PASS: a handwritten digit through the 784-16-16-10 network from 3Blue1Brown's neural network videos */
{
  // trained offline (pictures/ai-mlp.json): sigmoid layers, 94.8% on the MNIST test set. For each test digit we kept
  // the real activations and, for every neuron, the three inputs that pushed it hardest (largest weight × activation).
  const NN = { digits: [] };
  asset('/pictures/ai-mlp.json').then(j => Object.assign(NN, j));
  const W = 122, H = 78, DX = 3, DY = 25, LX = [48, 76, 104];
  const ny = (l, j) => l < 2 ? Math.round(5 + j * 4.5) : Math.round(9 + j * 6.6);
  const pos = (l, j) => [LX[l], ny(l, j)];
  const D = 5200, FORM = 700, P1 = 1600, P2 = 2450, P3 = 3300, LOOP_N = 8;
  // a neuron is a disc whose size is its activation: one dot when quiet, a fat 13-dot disc when it fires
  const neuron = (f, x, y, a, st) => { if (a < 0.25) f.push([x, y, 'm']); else if (a < 0.6) plus(f, x, y, st || 'm'); else disc(f, x, y, 1.5, st || 'i'); };
  const packets = (f, srcs, from, to, u, n) => { // dots running from each source to its neuron
    srcs.forEach((s, j) => { if (!s) return; const [tx, ty] = to(j); s.forEach(([sx, sy], q) => {
      // the wire, faint and dotted, then a two-dot pulse running along it
      const w = line([], sx, sy, tx, ty, 'd'); for (let i = 0; i < w.length; i += 2) f.push(w[i]);
      const k = clamp(u * 1.5 - q * 0.18 - (j % 4) * 0.03, 0, 1); if (k <= 0 || k >= 1) return; const e = ease(k), e2 = ease(Math.max(0, k - 0.05));
      f.push([lerp(sx, tx, e), lerp(sy, ty, e), 'i'], [lerp(sx, tx, e2), lerp(sy, ty, e2), 'i']); }); });
  };
  add({ g: G, title: 'A forward pass', cols: W, rows: H, loop: D * LOOP_N, speed: 0.3,
    why: 'The little network from 3Blue1Brown\'s neural network videos (784 pixels, two layers of 16, ten outputs), trained for real. A handwritten digit\'s ink streams into the first layer, each layer lights up in turn, and the output for the right digit fires. Each neuron is drawn as big as it is active.',
    frame(t) {
      if (!NN.digits.length) return [];
      const n = Math.floor(t / D) % NN.digits.length, u = t % D, dg = NN.digits[n], f = [];
      // the digit (28×28, one dot per inked pixel)
      for (const [x, y] of dg.px) f.push([DX + x, DY + y, 'i']);
      const a1 = u < P1 ? 0 : 1, a2 = u < P2 ? 0 : 1, a3 = u < P3 ? 0 : 1;
      dg.h1.forEach((a, j) => neuron(f, ...pos(0, j), a * a1));
      dg.h2.forEach((a, j) => neuron(f, ...pos(1, j), a * a2));
      const win = dg.o.indexOf(Math.max(...dg.o));
      dg.o.forEach((a, j) => { const [x, y] = pos(2, j); neuron(f, x, y, a * a3, j === win ? 'o' : 'i'); text(f, String(j), x + 5, y - 2, a3 && j === win ? 'o' : 'm'); });
      // the signal: packets along the strongest connections of each neuron that ends up active
      if (u > FORM && u < P1) packets(f, dg.s1.map((s, j) => dg.h1[j] > 0.5 && s.map(k => [DX + k % 28, DY + Math.floor(k / 28)])), 0, j => pos(0, j), seg(u, FORM, P1));
      if (u > P1 && u < P2) packets(f, dg.s2.map((s, j) => dg.h2[j] > 0.5 && s.map(k => pos(0, k))), 0, j => pos(1, j), seg(u, P1, P2));
      if (u > P2 && u < P3) packets(f, dg.s3.map((s, j) => j === win && s.map(k => pos(1, k))), 0, j => pos(2, j), seg(u, P2, P3));
      for (const [x, y] of dg.px) f.push([DX + x, DY + y, 'i']);   // the ink stays on top of the wires
      return fin(f, W, H);
    } });
}


/* 8 ─ MOVE 37: AlphaGo (black) vs Lee Sedol, game 2, Seoul, 10 March 2016, replayed stone by stone */
{
  // the game record as played (211 moves, two letters each, SGF coordinates), from the DeepMind commentary file
  const REC = 'pddpcdqpopoqnqpqcnfqmpqnicdjpoqocpcqbqcobpbodobndqepdrcmjpcgedqfqepfndpiojoinjmhgpgqdndmfohphoeoenfnemelfmgnflgoekdkdlclehdipjqirfrgkdhnomrerdsffigkhminhlkokpgcdfidjcgedgcfchbhdhbihdhegdfdhcfeecghfcgiiihkikilimijjljjifkmklljlklolikjcicjmjnrmrlqlpmqnplrlmkhhgqcqdrcpcsdggcebdqbhijghjobpbpanbdeeegjhhejnfmfmerkfhelnhnglglhmgogkgnijhnakimijincmbodmcockrmsioipjojnirhrqlrlqmrmaobmlnknmobeaeafadmalaoaddbglbpnonercrfpiqhqqjrjks';
  const N = REC.length / 2, SP = 4, W = 18 * SP + 5, H = W, O = 2;
  // replay with real captures: after each move, any enemy group left with no liberties comes off the board
  const boards = [new Int8Array(361)];
  for (let m = 0; m < N; m++) {
    const b = boards[m].slice(), x = REC.charCodeAt(2 * m) - 97, y = REC.charCodeAt(2 * m + 1) - 97, me = m % 2 ? 2 : 1, op = 3 - me;
    b[y * 19 + x] = me;
    const nb = k => { const x = k % 19, y = (k / 19) | 0, o = []; if (x > 0) o.push(k - 1); if (x < 18) o.push(k + 1); if (y > 0) o.push(k - 19); if (y < 18) o.push(k + 19); return o; };
    for (const s of nb(y * 19 + x)) if (b[s] === op) {
      const grp = [s], seen = new Set(grp); let free = false;
      for (let i = 0; i < grp.length; i++) for (const q of nb(grp[i])) { if (!b[q]) free = true; else if (b[q] === op && !seen.has(q)) { seen.add(q); grp.push(q); } }
      if (!free) for (const q of grp) b[q] = 0;
    }
    boards.push(b);
  }
  const STAR = [3, 9, 15];
  const MS = 190, T37 = 36 * MS, PAUSE = 3400, FAST = 55, END = T37 + PAUSE + (N - 37) * FAST, HOLD = END + 3000, LOOP = HOLD + 800;
  const shown = t => t < T37 ? Math.floor(t / MS) : t < T37 + PAUSE ? 37 : Math.min(N, 37 + Math.floor((t - T37 - PAUSE) / FAST));
  const at37 = [REC.charCodeAt(72) - 97, REC.charCodeAt(73) - 97];
  add({ g: G, title: 'Move 37', cols: W, rows: H, loop: LOOP, speed: 0.3,
    why: 'AlphaGo (gray) against Lee Sedol (white), game two, replayed from the real record. Move 37 is the orange stone: a shoulder hit on the fifth line that no professional would play, which AlphaGo itself rated a one-in-ten-thousand move. It won the game.',
    frame(t) {
      const f = [], n = t < HOLD ? shown(t) : 0, b = boards[n];
      for (let y = 0; y < 19; y++) for (let x = 0; x < 19; x++) {
        const cx = O + x * SP, cy = O + y * SP, v = b[y * 19 + x];
        if (!v) { f.push([cx, cy, STAR.includes(x) && STAR.includes(y) ? 'm' : 'd']); continue; }
        const st = x === at37[0] && y === at37[1] && n >= 37 ? 'o' : v === 1 ? 'm' : 'i';
        plus(f, cx, cy, st);
      }
      // while the game holds its breath on move 37, a ring settles around the stone
      if (t >= T37 && t < T37 + PAUSE) { const r = 6 - 3 * ease(seg(t, T37, T37 + 900)); for (let a = 0; a < TAU; a += 0.12) f.push([O + at37[0] * SP + Math.cos(a) * r, O + at37[1] * SP + Math.sin(a) * r, 'o']); }
      return fin(f, W, H);
    } });
}


/* 9 ─ THE HORSE, LEARNED: one network learns all fifteen frames of Muybridge's galloping horse, and plays them while it learns */
{
  // trained offline (pictures/ai-gallop.json): input is a cell (x, y) plus where in the stride we are; output is inside or
  // outside the horse. 34 snapshots from step 4 to step 2500 (spaced out logarithmically), each with the network's
  // decision boundary drawn for every one of the fifteen frames. Final accuracy: 99.996% of cells.
  const GL = { b: [] }, cache = new Map();
  asset('/pictures/ai-gallop.json').then(j => Object.assign(GL, j));
  const W = 84, H = 56, FMS = 105, SNAP = 420;
  const outline = (k, f) => { const key = k * 64 + f; if (!cache.has(key)) { const s = GL.b[k][f], c = []; for (let i = 0; i < s.length; i += 2) c.push([s.charCodeAt(i) - 48, s.charCodeAt(i + 1) - 48, 'i']); cache.set(key, c); } return cache.get(key); };
  const NS = 34, RUN = NS * SNAP, HOLD = RUN + 5200, LOOP = HOLD + 400;
  add({ g: G, small: true, title: 'The horse, learned', cols: W, rows: H, loop: LOOP, speed: 0.12,
    why: 'One small network given a single job: for any spot in any of Muybridge\'s fifteen frames, say whether it\'s horse. Here it plays back its own answer while it trains, from a wobbling blob at step four to the full gallop, rider and all, at step 2,500. The line is where it changes its mind.',
    frame(t) {
      if (!GL.b.length) return [];
      const k = t < RUN ? Math.floor(t / SNAP) : NS - 1, f = Math.floor(t / FMS) % GL.nf;
      return outline(Math.min(GL.b.length - 1, k), f).slice();
    } });
}


/* 10 ─ GROWING NEURAL CELLULAR AUTOMATA: one cell grows into a lizard, gets bitten, and grows back (after Mordvintsev et al., Distill 2020) */
{
  // trained offline (pictures/ai-nca.json): every cell runs the same tiny network on what it senses of its neighbours
  // (16 hidden channels); it was trained, with damage, until the colony reliably grows and repairs the target picture.
  // Every second step of one run is stored; the bites happen at steps 200 and 380.
  const CA = { f: [] }, cache = new Map();
  asset('/pictures/ai-nca.json').then(j => Object.assign(CA, j));
  const W = 56, H = 56, MS = 85, OFF = 0;
  const cells = k => { if (!cache.has(k)) { const s = CA.f[k], c = []; for (let i = 0; i < s.length; i += 3) c.push([s.charCodeAt(i) - 48, s.charCodeAt(i + 1) - 48, s[i + 2]]); cache.set(k, c); } return cache.get(k); };
  const N = 280, RUN = N * MS, LOOP = RUN + 2600;
  add({ g: G, small: true, title: 'Regrowing a lizard', cols: W, rows: H, loop: LOOP, speed: 0.3,
    why: 'Every cell runs the same tiny neural network, which only sees its neighbours. Nobody holds the blueprint, yet one cell grows into a lizard. Bite a chunk out and the cells notice and grow it back; cut it in half and it rebuilds the rest. A real model, after the 2020 Distill paper.',
    frame(t) {
      if (!CA.f.length) return [];
      return cells(Math.min(N - 1, Math.floor(t / MS))).slice();
    } });
}

})();
