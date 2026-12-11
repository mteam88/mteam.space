// small pictures for the small gaps: phone screens and the leftovers beside the big pictures (Dec 10)
(() => {
setName('tiny');
const G = 'Small, for the small gaps';
const TAU = Math.PI * 2;

/* ---------- local helpers ---------- */
// every tile goes through here: t clamped at 0, cells kept inside the picture, one entry per cell (last style wins)
const add = d => def(Object.assign({ g: G, small: true }, d, { frame: t => {
  const m = new Map();
  for (const c of d.frame(Math.max(0, t))) { const x = Math.round(c[0]), y = Math.round(c[1]); if (x >= 0 && y >= 0 && x < d.cols && y < d.rows) m.set(y * 4096 + x, [x, y, c[2]]); }
  return [...m.values()];
} }));
const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// a 1-cell line (Bresenham)
function line(f, x0, y0, x1, y1, st) {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy;
  for (;;) { f.push([x0, y0, st]); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
  return f;
}
// a filled disc; r2 is the squared radius (1: a plus, 2: a 3x3, 5: a round 5-wide)
function disc(f, cx, cy, r2, st) { cx = Math.round(cx); cy = Math.round(cy); const r = Math.ceil(Math.sqrt(r2)); for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r2) f.push([cx + x, cy + y, st]); return f; }
// a sprite from rows of text ('#' lit), stamped at x, y
const sprite = (f, rs, x, y, st) => { rs.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === '#') f.push([x + i, y + j, st]); }); return f; };
const tri = u => 1 - Math.abs(1 - 2 * (u - Math.floor(u))); // 0 → 1 → 0, period 1
const easeIn = k => k * k;


/* 1 ─ THE GLIDER: five cells of Conway's Life that walk */
{
  const W = 12, H = 12, MS = 170, GEN = 4 * W; // one cell diagonally every 4 generations: 48 brings it home on a 12x12 torus
  let g = new Uint8Array(W * H), nx = new Uint8Array(W * H);
  [[1, 0], [2, 1], [0, 2], [1, 2], [2, 2]].forEach(([x, y]) => { g[(y + 4) * W + x + 4] = 1; });
  const gens = [];
  for (let k = 0; k < GEN; k++) {
    const live = []; for (let i = 0; i < W * H; i++) if (g[i]) live.push([i % W, Math.floor(i / W), 'i']);
    gens.push(live);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let s = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (dx || dy) s += g[((y + dy + H) % H) * W + (x + dx + W) % W];
      nx[y * W + x] = s === 3 || (s === 2 && g[y * W + x]) ? 1 : 0;
    }
    [g, nx] = [nx, g];
  }
  add({ title: 'Glider', cols: W, rows: H, loop: GEN * MS, speed: 0.6, endFrame: true,
    why: 'Five cells of Conway\'s Game of Life. Every generation, each cell lives or dies by counting its neighbours, and the shape that results is itself, one step over. It walks forever, here round a little world that wraps.',
    frame(t) { return gens[Math.floor(t / MS) % GEN]; } });
}


/* 2 ─ PONG: two paddles, one ball, a dotted net */
{
  const cols = 25, rows = 13, TX = 2600, L = 3 * TX, TY = L / 4;
  const bx = t => 2 + 20 * tri(t / TX), by = t => 12 * tri(t / TY + 0.15);
  // each paddle meets the ball where it will arrive, gliding there between hits
  const paddle = (t, off) => { const k = Math.floor((t - off) / TX), a = off + k * TX, b = a + TX; return clamp(lerp(by(a), by(b), easeIO(seg(t, a + TX * 0.35, b - TX * 0.08))), 1, rows - 2); };
  add({ title: 'Rally', cols, rows, loop: L, speed: 0.5, endFrame: true,
    why: 'Atari, 1972: two paddles, a ball, a net. The rally never ends, because both players always get there in time.',
    frame(t) {
      const f = [];
      for (let y = 0; y < rows; y += 2) f.push([12, y, 's']);
      const pl = Math.round(paddle(t, 0)), pr = Math.round(paddle(t, TX / 2));
      for (let d = -1; d <= 1; d++) f.push([1, pl + d, 'i'], [23, pr + d, 'i']);
      f.push([Math.round(bx(t)), Math.round(by(t)), 'o']);
      return f;
    } });
}


/* 3 ─ TOWER OF HANOI, three disks: seven moves there, seven back */
{
  const cols = 25, rows = 7, PEG = [4, 12, 20], BASE = 6, LIFT = 0, MV = 760, HOLD = 1000;
  const moves = []; const solve = (k, a, b, c) => { if (!k) return; solve(k - 1, a, c, b); moves.push([k, a, c]); solve(k - 1, b, a, c); };
  solve(3, 0, 1, 2); solve(3, 2, 1, 0);
  const H1 = 7 * MV + HOLD, LOOP = 2 * H1;
  // where the disk in flight is: up its peg, across, down the other (one path, eased as a whole)
  const flight = (y0, x0, y1, x1, u) => { const a = y0 - LIFT, b = Math.abs(x1 - x0), c = y1 - LIFT, s = easeIO(u) * (a + b + c); return s < a ? [x0, y0 - s] : s < a + b ? [x0 + Math.sign(x1 - x0) * (s - a), LIFT] : [x1, LIFT + (s - a - b)]; };
  add({ title: 'Three disks', cols, rows, loop: LOOP, speed: 0.4, endFrame: true,
    why: 'The Tower of Hanoi, small enough to watch every move: one disk at a time, never a big one on a small one. Three disks take seven moves (2³ − 1). Then it carries the tower home again.',
    frame(t) {
      const f = [], half = t >= H1 ? 1 : 0, u = t - half * H1, m = Math.min(7, Math.floor(u / MV)), base = half * 7;
      const pegs = [[3, 2, 1], [], []];
      for (let i = 0; i < base + m; i++) { const [k, a, c] = moves[i]; pegs[a].pop(); pegs[c].push(k); }
      let fly = null;
      if (m < 7) { // the disk in the air: off its peg, on its way to the next
        const [k, a, c] = moves[base + m]; pegs[a].pop();
        fly = [k, flight(BASE - 1 - pegs[a].length, PEG[a], BASE - 1 - pegs[c].length, PEG[c], seg(u - m * MV, 0, MV * 0.86))];
      }
      for (let x = 1; x < cols - 1; x++) f.push([x, BASE, 's']);
      for (const px of PEG) for (let y = 2; y < BASE; y++) f.push([px, y, 'm']);
      pegs.forEach((pg, p) => pg.forEach((k, h) => { for (let x = -k; x <= k; x++) f.push([PEG[p] + x, BASE - 1 - h, 'i']); }));
      if (fly) { const [k, [fx, fy]] = fly; for (let x = -k; x <= k; x++) f.push([Math.round(fx) + x, Math.round(fy), 'o']); }
      return f;
    } });
}


/* 4 ─ BUBBLE SORT: eight bars, neighbours swap until they're in order */
{
  const n = 8, cols = 2 * n + 1, rows = 10, BOT = 9, SH = 1300, ST = 230, SW = 1000, HOLD = 1400;
  const a0 = Array.from({ length: n }, (_, i) => i); let shuf = [];
  // the first seeded shuffle that's properly scrambled: plenty of pairs out of order, tallest and shortest not home already
  for (let seed = 8128; ; seed++) {
    const rnd = mulberry(seed), a = a0.slice(), sh = [];
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); if (j !== i) { [a[i], a[j]] = [a[j], a[i]]; sh.push([a.slice(), i, j]); } }
    let inv = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (a[i] > a[j]) inv++;
    if (inv >= 15 && inv <= 19 && a[n - 1] !== n - 1 && a[0] !== 0) { shuf = sh; break; }
  }
  const start = shuf.length ? shuf[shuf.length - 1][0] : a0, steps = [];
  { const a = start.slice(); for (let e = n - 1; e > 0; e--) { let sw = false; for (let i = 0; i < e; i++) { steps.push([a.slice(), i, i + 1]); if (a[i] > a[i + 1]) { [a[i], a[i + 1]] = [a[i + 1], a[i]]; sw = true; steps.push([a.slice(), i, i + 1]); } } if (!sw) break; } }
  const SORT = steps.length * ST, LOOP = SH + 300 + SORT + SW + HOLD;
  add({ title: 'Bubble sort', cols, rows, loop: LOOP, speed: 0.55, endFrame: true,
    why: 'Eight bars, shuffled. Bubble sort walks along comparing neighbours (the two lit orange) and swaps any pair that\'s out of order, so the tallest bar bubbles to the end each pass.',
    frame(t) {
      let a = a0, hi = -1, hj = -1, done = 0;
      if (t < SH) { const k = Math.floor(t / SH * (shuf.length + 1)) - 1; if (k >= 0) [a, hi, hj] = shuf[Math.min(k, shuf.length - 1)]; }
      else if (t < SH + 300) a = start;
      else if (t < SH + 300 + SORT) [a, hi, hj] = steps[Math.min(steps.length - 1, Math.floor((t - SH - 300) / ST))];
      else { a = a0; done = Math.ceil(n * seg(t, SH + 300 + SORT, SH + 300 + SORT + SW * 0.6)); if (t > LOOP - HOLD + 300) done = 0; }
      const f = [];
      for (let i = 0; i < n; i++) { const st = i === hi || i === hj || i < done ? 'o' : 'i'; for (let y = 0; y <= a[i] + 1; y++) f.push([1 + 2 * i, BOT - y, st]); }
      return f;
    } });
}


/* 5 ─ TETRIS: nine pieces stack four rows with one column left open, and the long bar drops in */
{
  // a tiling of the 9x4 stack (x across, y up from the floor), found by search so every piece can fall straight in, in order
  const STACK = [['I', [[0, 0], [1, 0], [2, 0], [3, 0]]], ['T', [[4, 0], [5, 0], [5, 1], [6, 0]]], ['O', [[7, 0], [7, 1], [8, 0], [8, 1]]], ['J', [[0, 1], [0, 2], [1, 1], [2, 1]]], ['Z', [[3, 1], [4, 1], [4, 2], [5, 2]]], ['L', [[6, 1], [6, 2], [7, 2], [8, 2]]], ['S', [[0, 3], [1, 2], [1, 3], [2, 2]]], ['T', [[2, 3], [3, 2], [3, 3], [4, 3]]], ['I', [[5, 3], [6, 3], [7, 3], [8, 3]]]];
  const cols = 12, FL = 11, rows = FL + 1, DROP = 85, LOCK = 140, SPAWN = 4;
  const sy = yUp => FL - 1 - yUp, sx = c => c + 1; // field cell → picture cell
  // each piece: spawns at the top near the middle, slides one column per row toward its spot while it falls
  const pieces = STACK.map(([k, cells]) => {
    const xs = cells.map(c => c[0]), ys = cells.map(c => sy(c[1])), minx = Math.min(...xs), top = Math.min(...ys);
    const shift0 = SPAWN - minx, fall = top; // rows to fall from y=0 to its resting row
    return { cells: cells.map(c => [sx(c[0]), sy(c[1])]), shift0, fall, dur: fall * DROP + LOCK, top };
  });
  let acc = 300; for (const p of pieces) { p.t0 = acc; acc += p.dur; }
  const BUILD = acc + 250, HOVER = 700, INTRO = BUILD + HOVER;
  const IDROP = 45, ICOL = sx(9), FLASH = 520, CLEAR = 10 * IDROP + FLASH + 250, LOOP = CLEAR + INTRO;
  const walls = []; for (let y = 1; y <= FL; y++) walls.push([0, y, 'm'], [cols - 1, y, 'm']); for (let x = 1; x < cols - 1; x++) walls.push([x, FL, 'm']);
  // b: time into a build (0..INTRO). Returns the settled cells and the falling piece
  const build = (f, b) => {
    for (const p of pieces) {
      const e = b - p.t0; if (e < 0) break;
      if (e >= p.dur) { for (const [x, y] of p.cells) f.push([x, y, 'i']); continue; }
      const r = Math.min(p.fall, Math.floor(e / DROP)), sh = Math.sign(p.shift0) * Math.max(0, Math.abs(p.shift0) - r);
      for (const [x, y] of p.cells) f.push([x + sh, y - p.top + r, 'o']);
    }
    if (b >= BUILD) for (let y = 0; y < 4; y++) f.push([ICOL, y, 'o']); // the long bar, waiting at the top
  };
  add({ title: 'Four lines', cols, rows, intro: INTRO, loop: LOOP, speed: 0.6, endFrame: true,
    why: 'Nine pieces, every kind, stacked four rows deep with one column left open. Then the long bar comes down the gap and four lines clear at once.',
    frame(t) {
      const f = walls.slice();
      if (t < INTRO) { build(f, t); return f; }
      const u = (t - INTRO) % LOOP;
      if (u < CLEAR) {
        const iy = Math.min(FL - 4, Math.floor(u / IDROP)), landed = iy >= FL - 4, fl = landed && u < 10 * IDROP + FLASH;
        if (landed && !fl) return f; // cleared: the field is empty
        for (const p of pieces) for (const [x, y] of p.cells) f.push([x, y, fl && Math.floor((u - 10 * IDROP) / 130) % 2 === 0 ? 'o' : 'i']);
        for (let y = 0; y < 4; y++) f.push([ICOL, iy + y, fl && Math.floor((u - 10 * IDROP) / 130) % 2 === 1 ? 'i' : 'o']);
        return f;
      }
      build(f, u - CLEAR); return f;
    } });
}


/* 8 ─ HOURGLASS, pocket size: every grain one dot */
{
  const cols = 15, cx = 7, ny = 10, top = 2, bot = 18, rows = 21;
  const hw = u => 0.5 + 4.9 * Math.pow(Math.sin(Math.min(1, u * 1.15) * Math.PI / 2), 1.5) - (u > 0.86 ? (u - 0.86) * 6 : 0);
  const wAt = y => hw(Math.abs(y - ny) / (ny - top));
  const inside = (x, y) => Math.abs(x - cx) <= wAt(y) - 0.5;
  const top0 = []; for (let y = 5; y < ny; y++) for (let x = 0; x < cols; x++) if (inside(x, y)) top0.push([x, y]);
  top0.sort((a, b) => a[1] - b[1] || Math.abs(a[0] - cx) - Math.abs(b[0] - cx));
  const N = top0.length;
  const drain = top0.slice().sort((a, b) => (a[1] + 0.35 * Math.abs(a[0] - cx)) - (b[1] + 0.35 * Math.abs(b[0] - cx)) || a[0] - b[0]);
  const cone = []; for (let y = ny + 1; y <= bot; y++) for (let x = 0; x < cols; x++) if (inside(x, y)) cone.push([x, y]);
  cone.sort((a, b) => ((bot - a[1]) + 0.62 * Math.abs(a[0] - cx)) - ((bot - b[1]) + 0.62 * Math.abs(b[0] - cx)) || a[0] - b[0]);
  const T0 = 400, dt = 120, g = 0.00012, DR = T0 + N * dt + 600, FL = DR + 500, FE = FL + 1300, SE = FE + 700, loop = SE + 600;
  const glass = []; for (let y = top; y <= bot; y++) { const w = Math.round(wAt(y) + 0.5); glass.push([cx - w, y], [cx + w, y]); }
  const caps = []; for (let x = cx - 6; x <= cx + 6; x++) caps.push([x, top - 1], [x, bot + 1]);
  const grain = (j, t) => {
    const [x0, y0] = drain[j], [x1, y1] = cone[j], e = t - (T0 + j * dt); if (e < 0) return [x0, y0];
    const sl = Math.hypot(x0 - cx, y0 - ny) * 30; if (e < sl) { const k = e / sl; return [lerp(x0, cx, k), lerp(y0, ny, k)]; }
    const apex = Math.max(ny + 1, y1 - Math.abs(x1 - cx) * 0.62), s = e - sl, fall = Math.sqrt(2 * Math.max(0, apex - ny) / g);
    if (s < fall) return [cx, ny + 0.5 * g * s * s];
    const k = clamp((s - fall) / (60 + Math.abs(x1 - cx) * 45), 0, 1); return [lerp(cx, x1, k), lerp(apex, y1, k)];
  };
  add({ title: 'Hourglass, pocket size', cols, rows, loop, speed: 0.6, endFrame: true,
    why: 'Every grain is one dot. A crater opens in the top, a cone grows at the bottom, then the glass turns over and it starts again.',
    frame(t) {
      const f = [], ang = Math.PI * easeIO(seg(t, FL, FE)), ca = Math.cos(ang), sa = Math.sin(ang);
      const rot = (x, y) => [cx + (x - cx) * ca - (y - ny) * sa, ny + (x - cx) * sa + (y - ny) * ca];
      for (const [x, y] of caps) { const p = rot(x, y); f.push([p[0], p[1], 'm']); }
      for (const [x, y] of glass) { const p = rot(x, y); f.push([p[0], p[1], 's']); }
      for (let j = 0; j < N; j++) {
        let p;
        if (t < FE) { const q = grain(j, t); p = rot(q[0], q[1]); }
        else { const [x1, y1] = cone[j], rx = 2 * cx - x1, ry = 2 * ny - y1, [x0, y0] = top0[j]; const k = easeIn(seg(t, FE + (ny - ry) * 18, SE + (ny - ry) * 18 - 200)); p = [lerp(rx, x0, k), lerp(ry, y0, k)]; }
        f.push([p[0], p[1], 'o']);
      }
      return f;
    } });
}


/* 9 ─ THE LORENZ BUTTERFLY: one point, three equations, drawn as it goes */
{
  const cols = 37, rows = 23, sig = 10, rho = 28, beta = 8 / 3, H = 0.004, SUBS = 3;
  let x = 1, y = 1, z = 20; const pts = [];
  const d = (x, y, z) => [sig * (y - x), x * (rho - z) - y, x * y - beta * z];
  for (let k = 0; k < 400; k++) { const [a, b, c] = d(x, y, z); x += a * H; y += b * H; z += c * H; } // settle onto the attractor
  for (let k = 0; k < 2400; k++) {
    for (let s = 0; s < SUBS; s++) { const k1 = d(x, y, z), k2 = d(x + H / 2 * k1[0], y + H / 2 * k1[1], z + H / 2 * k1[2]), k3 = d(x + H / 2 * k2[0], y + H / 2 * k2[1], z + H / 2 * k2[2]), k4 = d(x + H * k3[0], y + H * k3[1], z + H * k3[2]); x += H / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]); y += H / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]); z += H / 6 * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]); }
    pts.push([18 + x * 0.86, 22 - (z - 3) * 0.47]);
  }
  // a long trail behind the moving point, sampled every few steps so fast stretches open up into a dotted line
  const SKIP = 700, TRAIL = 300, EVERY = 3, LOOP = 14000, n = 1150; // SKIP: start once it has visited both wings // n: steps the head moves in one loop (~1.5 laps a second)
  add({ title: 'Lorenz', cols, rows, loop: LOOP, speed: 0.35, endFrame: false,
    why: 'Three simple equations for air rolling over a heater (Lorenz, 1963). The point never repeats and never settles: it loops round one wing a few times, then, with no warning, flips to the other.',
    frame(t) {
      const f = [], k = SKIP + TRAIL + Math.floor(n * (t % LOOP) / LOOP);
      for (let j = k - TRAIL + ((k - TRAIL) % EVERY ? EVERY - (k - TRAIL) % EVERY : 0); j < k; j += EVERY) f.push([pts[j][0], pts[j][1], k - j < TRAIL * 0.35 ? 'i' : 'm']);
      f.push([pts[k - 2][0], pts[k - 2][1], 'o'], [pts[k][0], pts[k][1], 'o']);
      return f;
    } });
}


/* 10 ─ BOUNCING BALL IN DIMINISHING ARCS: Berenice Abbott's strobe photograph, MIT, 1958 */
{
  const cols = 44, rows = 19, FLOOR = 17, X0 = 1, h = FLOOR - 1, e = 0.76, T1 = 950, g = 2 * h / (T1 * T1), v0 = g * T1;
  // flight times: the drop, then each bounce shorter by e
  const fl = [T1]; for (let v = v0 * e; v > v0 * 0.14; v *= e) fl.push(2 * v / g);
  const TOT = fl.reduce((a, b) => a + b, 0), VX = (cols - 3) / TOT, STROBE = 150;
  const ballAt = s => {
    if (s <= T1) return [X0 + VX * s, 1 + 0.5 * g * s * s];
    let u = s - T1, v = v0 * e;
    for (let i = 1; i < fl.length; i++) { if (u <= fl[i]) return [X0 + VX * s, FLOOR - (v * u - 0.5 * g * u * u)]; u -= fl[i]; v *= e; }
    return [X0 + VX * TOT, FLOOR];
  };
  const marks = []; for (let s = 0; s <= TOT; s += STROBE) { const [x, y] = ballAt(s); marks.push([Math.round(x), Math.round(y), s]); }
  const START = 500, HOLD = 2600, LOOP = START + TOT + HOLD;
  add({ title: 'Diminishing arcs', cols, rows, loop: LOOP, speed: 0.4, endFrame: true,
    why: 'A ball bounces across a room under a strobe light, after Berenice Abbott\'s 1958 photograph. Every flash leaves a dot: far apart where the ball is fast, bunched at the top of each arc where it slows, each bounce lower than the last.',
    frame(t) {
      const f = [], s = t - START;
      for (const [x, y, ms] of marks) if (ms <= s) f.push([x, y, 'i']);
      if (t < LOOP - HOLD + 500) { const [bx, by] = ballAt(clamp(s, 0, TOT)); f.push([bx, by, 'o']); }
      return f;
    } });
}


/* 11 ─ DOUBLE PENDULUM, pocket size: released from high up, then chaos */
{
  const GR = 9.81, o = [0, 0, 0, 0], K1 = [0, 0, 0, 0], K2 = [0, 0, 0, 0], K3 = [0, 0, 0, 0], K4 = [0, 0, 0, 0];
  const der = (a, b, w1, w2, out) => { const sd = Math.sin(a - b), cd = Math.cos(a - b), den = 4 - 2 * cd * cd; out[0] = w1; out[1] = w2; out[2] = (-3 * GR * Math.sin(a) - GR * (Math.sin(a - b) * Math.cos(b) - cd * Math.sin(b)) * 1 - 2 * sd * (w2 * w2 + w1 * w1 * cd)) / den; out[3] = (2 * sd * (2 * w1 * w1 + 2 * GR * Math.cos(a) + w2 * w2 * cd)) / den; };
  const stepS = (s, hh) => { der(s[0], s[1], s[2], s[3], K1); der(s[0] + hh / 2 * K1[0], s[1] + hh / 2 * K1[1], s[2] + hh / 2 * K1[2], s[3] + hh / 2 * K1[3], K2); der(s[0] + hh / 2 * K2[0], s[1] + hh / 2 * K2[1], s[2] + hh / 2 * K2[2], s[3] + hh / 2 * K2[3], K3); der(s[0] + hh * K3[0], s[1] + hh * K3[1], s[2] + hh * K3[2], s[3] + hh * K3[3], K4); for (let i = 0; i < 4; i++) s[i] += hh / 6 * (K1[i] + 2 * K2[i] + 2 * K3[i] + K4[i]); };
  const RATE = 100, SECS = 13, a0 = 2.2, b0 = 2.9, n = SECS * RATE + 1, A = new Float32Array(n), B = new Float32Array(n);
  { const s = [a0, b0, 0, 0]; for (let k = 0; k < n; k++) { A[k] = s[0]; B[k] = s[1]; for (let j = 0; j < 6; j++) stepS(s, 1 / (RATE * 6)); } }
  const cols = 23, rows = 23, cx = 11, cy = 11, L = 5.2, HOLD = 900, RUN = SECS * 1000, BACK = 1500, LOOP = HOLD + RUN + BACK;
  // after the run, both arms swing (the short way round) back up to where they were let go
  const wrap = a => a - TAU * Math.round(a / TAU);
  const angAt = t => {
    if (t < HOLD) return [a0, b0, 0];
    if (t < HOLD + RUN) { const k = Math.min(n - 1, Math.floor((t - HOLD) * RATE / 1000)); return [A[k], B[k], k]; }
    const u = easeIO(seg(t, HOLD + RUN, LOOP - 200)), ea = A[n - 1], eb = B[n - 1];
    return [ea + wrap(a0 - ea) * u, eb + wrap(b0 - eb) * u, -1];
  };
  const pts = (a, b) => { const jx = cx + L * Math.sin(a), jy = cy + L * Math.cos(a); return [jx, jy, jx + L * Math.sin(b), jy + L * Math.cos(b)]; };
  add({ title: 'Double pendulum', cols, rows, loop: LOOP, speed: 0.3, endFrame: true,
    why: 'A pendulum hanging from a pendulum. Let go from high up, it whips, tumbles and flips over the top with no pattern you can follow; the orange dots are where its tip has just been.',
    frame(t) {
      const f = [], [a, b, k] = angAt(t);
      if (k > 0) for (let j = Math.max(0, k - 70); j < k - 1; j += 3) { const p = pts(A[j], B[j]); f.push([p[2], p[3], 'o']); }
      const [jx, jy, tx, ty] = pts(a, b);
      line(f, cx, cy, jx, jy, 'm'); line(f, jx, jy, tx, ty, 'm');
      disc(f, jx, jy, 1, 'i'); disc(f, tx, ty, 1, 'i'); f.push([cx, cy, 'i']);
      return f;
    } });
}


})();
