// particles and fluids: things where the dots ARE the particles (Dec 10 board, round 2)
(() => {
setName('fluid');
const G = 'Particles and fluids';

/* ---------- local helpers ---------- */
// a 1-cell line (Bresenham)
function line(f, x0, y0, x1, y1, st) {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy;
  for (;;) { f.push([x0, y0, st]); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
  return f;
}
// a filled disc; r2 is the squared radius
function disc(f, cx, cy, r2, st) {
  cx = Math.round(cx); cy = Math.round(cy); const r = Math.ceil(Math.sqrt(r2));
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r2) f.push([cx + x, cy + y, st]);
  return f;
}
// drop repeated cells, keeping the first style (things drawn first win)
function uniq(f) { const m = new Map(); for (const c of f) { const k = c[1] * 4096 + c[0]; if (!m.has(k)) m.set(k, c); } return [...m.values()]; }
// seeded PRNG for the simulations
const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const gauss = rnd => Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(6.2831853 * rnd());


/* 1 ─ PI FROM TWO BLOCKS: Galperin's billiards, 3Blue1Brown's colliding blocks */
{
  const cols = 96, rows = 44, FLOOR = 40, WALL = 3, SW = 4, V0 = -0.032, HOLD0 = 700, TAIL = 2300;
  // the big block is 100, then 10,000, then 1,000,000 times heavier. Each segment between two collisions
  // plays at its own speed, never shorter than `cost` ms, so the last flurry of thousands of clacks can be seen.
  const RUNS = [{ n: 1, big: 8, cost: 30 }, { n: 2, big: 12, cost: 4.2 }, { n: 3, big: 16, cost: 0.5 }];
  let start = 0;
  for (const r of RUNS) {
    const M = Math.pow(100, r.n); let xs = 30, vs = 0, xb = 66, vb = V0, ts = 0;
    const ev = [[0, xs, vs, xb, vb]];
    for (;;) {
      const tb = vs > vb ? (xb - xs - SW) / (vs - vb) : Infinity, tw = vs < 0 ? (xs - WALL - 1) / -vs : Infinity;
      if (!isFinite(tb) && !isFinite(tw)) break;
      const dt = Math.min(tb, tw); xs += vs * dt; xb += vb * dt; ts += dt;
      if (tb <= tw) { const a = ((1 - M) * vs + 2 * M * vb) / (1 + M), b = ((M - 1) * vb + 2 * vs) / (1 + M); vs = a; vb = b; } else vs = -vs; // elastic, then the wall
      ev.push([ts, xs, vs, xb, vb]);
    }
    const D = [0]; for (let k = 1; k < ev.length; k++) D.push(D[k - 1] + Math.max(ev[k][0] - ev[k - 1][0], r.cost));
    Object.assign(r, { ev, D, count: ev.length - 1, start, end: start + HOLD0 + D[D.length - 1] + TAIL });
    start = r.end;
  }
  const LOOP = start;
  // where everything is, `e` display-ms into a run
  const state = (r, e) => {
    const { ev, D } = r; if (e <= 0) return [ev[0][1], ev[0][3], 0];
    let lo = 0, hi = D.length - 1; if (e >= D[hi]) { const [ts, xs, vs, xb, vb] = ev[hi], s = e - D[hi]; return [xs + vs * s, xb + vb * s, hi]; }
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (D[m] <= e) lo = m; else hi = m; }
    const a = ev[lo], b = ev[hi], k = (e - D[lo]) / (D[hi] - D[lo]), s = (b[0] - a[0]) * k;
    return [a[1] + a[2] * s, a[3] + a[4] * s, lo];
  };
  const box = (f, x0, w, st) => { for (let y = FLOOR - w; y < FLOOR; y++) for (let x = x0; x < x0 + w; x++) f.push([x, y, st]); };
  def({ g: G, title: 'Pi from two blocks', cols, rows, intro: 0, loop: LOOP, speed: 0.2,
    why: 'A big block slides into a small one in front of a wall, and every bounce is perfectly elastic. Make the big one 100 times heavier and there are 31 collisions. 10,000 times heavier: 314. A million times: 3,141. The digits of pi, counted in clacks.',
    frame(t) {
      const f = [], r = RUNS.find(q => t < q.end) || RUNS[2], e = t - r.start - HOLD0;
      const [xs, xb, k] = state(r, e);
      // wall, with a little hatching behind it, and the floor
      for (let y = FLOOR - 24; y <= FLOOR; y++) { f.push([WALL, y, 'm']); if (y % 3 === 0) f.push([WALL - 1, y, 's']); }
      for (let x = WALL; x < cols; x++) f.push([x, FLOOR, 'm']);
      const sx = Math.max(WALL + 1, Math.round(xs)), bx = Math.max(sx + SW, Math.round(xb));
      box(f, sx, SW, 'o'); box(f, bx, r.big, 'i');
      // the counter: every collision, including the wall. When the run is over, a decimal point slides in.
      const done = e > r.D[r.D.length - 1] + 500, s = String(k), sh = { cells: [], w: 0, h: 5 };
      for (let j = 0; j < s.length; j++) { if (done && j === 1) { sh.cells.push([sh.w, 4]); sh.w += 2; } const g = T(s[j]); for (const [x, y] of g.cells) sh.cells.push([sh.w + x, y]); sh.w += g.w + 1; }
      sh.w--; const big = scale(sh, 2); put(f, big, Math.round((cols - big.w) / 2) + 6, 4, done ? 'o' : 'i');
      return uniq(f).filter(c => c[0] < cols);
    } });
}


/* 2 ─ THE SPINNING HEXAGON: the bouncing-ball test everyone gives a new model */
{
  const C = 56, cx = 27.5, cy = 28, RH = 25, AP = RH * Math.cos(Math.PI / 6), RB = 2.1, W = 1.0, GR = 95, E = 0.9, FR = 0.8;
  const RATE = 60, SUB = 10, SECS = 150, h = 1 / (RATE * SUB);
  // gravity, a restitution of 0.86, wall friction, and walls that move: a bounce off a spinning wall is
  // computed in the wall's own frame, so the hexagon can fling the ball as well as catch it
  const n = SECS * RATE, PX = new Float32Array(n), PY = new Float32Array(n), VX = new Float32Array(n), VY = new Float32Array(n);
  let px = cx + 6, py = cy - 8, vx = 22, vy = 0, time = 0;
  for (let k = 0; k < n; k++) {
    PX[k] = px; PY[k] = py; VX[k] = vx; VY[k] = vy;
    for (let j = 0; j < SUB; j++) {
      vy += GR * h; px += vx * h; py += vy * h; time += h;
      for (let s = 0; s < 6; s++) {
        const phi = W * time + Math.PI / 6 + s * Math.PI / 3, ux = Math.cos(phi), uy = Math.sin(phi);
        const pen = (px - cx) * ux + (py - cy) * uy - (AP - RB); if (pen <= 0) continue;
        const wx = -W * (py - cy), wy = W * (px - cx), rx = vx - wx, ry = vy - wy, vn = rx * ux + ry * uy;
        px -= pen * ux; py -= pen * uy; if (vn <= 0) continue;
        const tx = rx - vn * ux, ty = ry - vn * uy;
        vx = wx + tx * FR - E * vn * ux; vy = wy + ty * FR - E * vn * uy;
      }
    }
  }
  // find a stretch that starts and ends with the hexagon in the same pose and the ball nearly in the same state
  // (and a lively one: the ball should spend its time up in the air, not rolling around the floor)
  const per = Math.PI / 3 / W, SY = new Float64Array(n + 1); let best = [1e9, 0, 0];
  for (let k = 0; k < n; k++) SY[k + 1] = SY[k] + Math.hypot(PX[k] - cx, PY[k] - cy);
  for (let i = 2; i * per < SECS - 18; i++) for (let j = i + 1; (j - i) * per < 16; j++) {
    if ((j - i) * per < 10) continue;
    const a = Math.round(i * per * RATE), b = Math.round(j * per * RATE), rim = (SY[b] - SY[a]) / (b - a);
    const d = Math.hypot(PX[a] - PX[b], PY[a] - PY[b]) + 0.06 * Math.hypot(VX[a] - VX[b], VY[a] - VY[b]) + 2 * Math.max(0, rim - 11);
    if (d < best[0]) best = [d, i * per, j * per];
  }
  const T0 = best[1], LOOP = Math.round((best[2] - best[1]) * 1000);
  const at = s => { const q = s * RATE, k = Math.min(n - 2, Math.floor(q)), w = q - k; return [PX[k] + (PX[k + 1] - PX[k]) * w, PY[k] + (PY[k + 1] - PY[k]) * w]; };
  def({ g: G, title: 'Ball in a spinning hexagon', small: true, cols: C, rows: C, intro: 0, loop: LOOP, speed: 0.15,
    why: 'The internet\'s favourite physics test, done properly: gravity, friction, a little bounce lost on every hit, and walls that are moving when they hit the ball, so the spinning hexagon can fling it.',
    frame(t) {
      const f = [], s = T0 + t / 1000, th = W * s, [bx, by] = at(s);
      disc(f, bx, by, 4, 'o');
      // the last third of a second, strobed
      for (let j = 3; j <= 22; j += 1) { const [x, y] = at(s - j / RATE); if (Math.hypot(x - bx, y - by) > 2.6) f.push([Math.round(x), Math.round(y), j < 10 ? 's' : 'd']); }
      for (let s6 = 0; s6 < 6; s6++) { const a = th + s6 * Math.PI / 3, b = a + Math.PI / 3; line(f, cx + RH * Math.cos(a), cy + RH * Math.sin(a), cx + RH * Math.cos(b), cy + RH * Math.sin(b), 'i'); }
      return uniq(f);
    } });
}

/* 3 ─ ONE OUT, TWO IN: the ring with a gap */
{
  const C = 60, ROWS = 58, cx = 30, cy = 27, R = 22, W = 1.6, GAP0 = 0.4, CAP = 400, SP = 50, GR = 60, RATE = 50, SUB = 5, h = 1 / (RATE * SUB), PLAY = 1.2;
  // every ball that gets out through the turning gap is replaced by two new ones, until 400 have been born;
  // then the ring opens up and lets everyone go. Balls pass through each other; walls are perfectly elastic.
  const rnd = mulberry(8), balls = [{ x: cx, y: cy, vx: SP * .6, vy: -SP * .8, out: 0 }], frames = [], gaps = [], ang = [];
  let time = 0, spawned = 1, tcap = 1e9, gap = GAP0;
  for (let k = 0; k < 60 * RATE && (k < 5 || balls.length); k++) {
    const fr = []; for (const b of balls) { (b.hs || (b.hs = [])).unshift(Math.round(b.x), Math.round(b.y)); b.hs.length = Math.min(b.hs.length, 8); fr.push(b.out, ...b.hs.slice(0, 8)); while (fr.length % 9) fr.push(-99); } frames.push(fr); gaps.push(gap); ang.push(W * time);
    for (let j = 0; j < SUB; j++) {
      time += h; const ga = W * time, e = clamp((time - tcap - 1.5) / 4, 0, 1); gap = GAP0 + (Math.PI - GAP0) * e * e * (3 - 2 * e);
      for (const b of balls) {
        b.vy += GR * h; b.x += b.vx * h; b.y += b.vy * h; if (b.out) continue;
        const dx = b.x - cx, dy = b.y - cy, r2 = dx * dx + dy * dy; if (r2 <= (R - 1) * (R - 1)) continue; const r = Math.sqrt(r2);
        let da = Math.atan2(dy, dx) - ga; da = ((da % 6.2832) + 6.2832 + Math.PI) % 6.2832 - Math.PI;
        if (Math.abs(da) < gap) { b.out = 1; if (spawned < CAP) { for (let q = 0; q < 2; q++) { const a = rnd() * 6.2832; balls.push({ x: cx, y: cy, vx: SP * Math.cos(a), vy: SP * Math.sin(a), out: 0 }); } spawned += 2; if (spawned >= CAP) tcap = time; } }
        else { const ux = dx / r, uy = dy / r, vn = b.vx * ux + b.vy * uy; if (vn > 0) { b.vx -= 2 * vn * ux; b.vy -= 2 * vn * uy; } b.x = cx + ux * (R - 1); b.y = cy + uy * (R - 1); }
      }
      for (let i = balls.length - 1; i >= 0; i--) if (balls[i].y > ROWS + 2) balls.splice(i, 1);
    }
  }
  const NF = frames.length, LOOP = Math.round(NF / RATE * 1000 / PLAY) + 900;
  def({ g: G, title: 'One out, two in', small: true, cols: C, rows: ROWS, intro: 0, loop: LOOP, speed: 0.3,
    why: 'A ball bounces inside a ring with a turning gap. Every time one escapes, two more are let in. One becomes two hundred in about twenty seconds; then the ring opens and they all pour back into the pile.',
    frame(t) {
      const k = Math.min(NF - 1, Math.floor(t / 1000 * PLAY * RATE)), fr = frames[k], f = [];
      // each ball, then a short comet tail of where it was the last few frames
      for (let i = 0; i < fr.length; i += 9) f.push([fr[i + 1], fr[i + 2], fr[i] ? 'o' : 'i']);
      // the ring, minus its gap; as the gap opens at the end, the ring's own dots go home too
      const g = gaps[k], a0 = ang[k], n = Math.round(6.2832 * R * 1.15);
      for (let j = 0; j < n; j++) { const a = j / n * 6.2832; let da = a - a0; da = ((da % 6.2832) + 6.2832 + Math.PI) % 6.2832 - Math.PI; if (Math.abs(da) > g) f.push([Math.round(cx + R * Math.cos(a)), Math.round(cy + R * Math.sin(a)), 'm']); }
      for (let i = 0; i < fr.length; i += 9) for (let j = 1; j < 4; j++) if (fr[i + 1 + 2 * j] > -99) f.push([fr[i + 1 + 2 * j], fr[i + 2 + 2 * j], j < 2 ? 's' : 'd']);
      return uniq(f).filter(c => c[0] >= 0 && c[0] < C && c[1] >= 0 && c[1] < ROWS);
    } });
}

/* 4 ─ DAM BREAK: particle water in a tank */
// 936 particles of water, simulated with Clavet, Beaudoin & Poulin's double-density relaxation (SIGGRAPH 2005),
// too slow for page load, so it was run once in node and baked into fluid-dam.json: one bitmap of the tank per
// 33ms frame. Each particle owns one cell (a particle that rounds onto a taken cell takes the nearest free one),
// so every frame lights exactly as many dots as there are particles.
{
  let DAM = null; asset('/pictures/fluid-dam.json').then(d => { const b = atob(d.b64), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); DAM = Object.assign(d, { u, bytes: Math.ceil(d.w * d.h / 8) }); });
  const C = 96, ROWS = 61, FMS = 33, HOLD = 1100, LIFT = 350, AFTER = 700, REW = 4;
  const N = 205, GATE = 8, PLAY = (N - 1 - GATE) * FMS, LOOP = HOLD + PLAY + AFTER + PLAY / REW + 500;
  def({ g: G, title: 'Dam break', cols: C, rows: ROWS, intro: 0, loop: LOOP, speed: 0.4,
    why: 'Nine hundred particles of water held back by a gate. Each one only pushes away neighbours that get too close and pulls in ones that drift off, and that is enough to get the surge, the slam up the far wall, and the wave that rolls back. Then it rewinds.',
    frame(t) {
      const f = []; if (!DAM) return f;
      const { w, h, u, bytes } = DAM;
      let k, gy = 0;
      if (t < HOLD) { k = GATE; gy = t < HOLD - LIFT ? 0 : -Math.round(40 * seg(t, HOLD - LIFT, HOLD)); }
      else if (t < HOLD + PLAY) { k = GATE + Math.floor((t - HOLD) / FMS); gy = -40; }
      else if (t < HOLD + PLAY + AFTER) { k = N - 1; gy = -40; }
      else { const e = t - HOLD - PLAY - AFTER; k = Math.max(GATE, N - 1 - Math.floor(e * REW / FMS)); gy = e > PLAY / REW ? -Math.round(40 * (1 - seg(e, PLAY / REW, PLAY / REW + 400))) : -40; }
      const lit = (x, y) => x >= 0 && y >= 0 && x < w && y < h && (u[k * bytes + ((y * w + x) >> 3)] & (128 >> ((y * w + x) & 7)));
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        if (!lit(x, y)) continue;
        let nb = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && lit(x + dx, y + dy)) nb++;
        // spray and the open surface catch the light; the body of the water is blue
        f.push([x + 1, y, nb < 3 || (!lit(x, y - 1) && !lit(x, y - 2) && !lit(x, y - 3)) ? 'i' : 'b']);
      }
      // the tank, and the gate that holds the water back until it lifts
      for (let y = 8; y <= h; y++) f.push([0, y, 'm'], [C - 1, y, 'm']);
      for (let x = 0; x < C; x++) f.push([x, h, 'm']);
      if (gy > -38) for (let y = 20; y < h; y++) if (y + gy >= 0) f.push([28, y + gy, 'm']);
      return uniq(f);
    } });
}

/* 5 ─ MAXWELL'S DEMON: a door that only opens for the right molecules */
{
  const C = 60, ROWS = 40, X0 = 1, X1 = 58, Y0 = 1, Y1 = 38, PX = 30, D0 = 9, D1 = 30, N = 150, RATE = 50, SUB = 6, h = 1 / (RATE * SUB);
  const SORT = 15, MIX = 4.5, SECS = SORT + MIX, rnd = mulberry(1867);
  // an ideal gas: point molecules, perfectly elastic walls, speeds from a 2D Maxwell-Boltzmann distribution.
  // The faster half is orange. The demon opens the door when a fast one comes at it from the left or a slow one
  // from the right, and slams it otherwise. Anything that happens to be in the doorway while it's open gets through.
  const x = [], y = [], vx = [], vy = [];
  for (let i = 0; i < N; i++) { x.push(X0 + rnd() * (X1 - X0)); y.push(Y0 + rnd() * (Y1 - Y0)); const s = 17; vx.push(gauss(rnd) * s); vy.push(gauss(rnd) * s); }
  const sp = x.map((_, i) => Math.hypot(vx[i], vy[i])), med = sp.slice().sort((a, b) => a - b)[N >> 1], fast = sp.map(v => v >= med);
  const n = SECS * RATE, PXs = new Int8Array(n * N), PYs = new Int8Array(n * N), OPEN = new Uint8Array(n);
  let time = 0;
  for (let k = 0; k < n; k++) {
    for (let i = 0; i < N; i++) { PXs[k * N + i] = Math.round(x[i]); PYs[k * N + i] = Math.round(y[i]); }
    let openAny = 0;
    for (let j = 0; j < SUB; j++) {
      time += h; const demon = time < SORT, gone = time >= SORT + 0.6;
      for (let i = 0; i < N; i++) {
        const ox = x[i]; x[i] += vx[i] * h; y[i] += vy[i] * h;
        if (x[i] < X0) { x[i] = 2 * X0 - x[i]; vx[i] = -vx[i]; } if (x[i] > X1) { x[i] = 2 * X1 - x[i]; vx[i] = -vx[i]; }
        if (y[i] < Y0) { y[i] = 2 * Y0 - y[i]; vy[i] = -vy[i]; } if (y[i] > Y1) { y[i] = 2 * Y1 - y[i]; vy[i] = -vy[i]; }
        // the demon only swings the door for a molecule it approves of, and only while that molecule is in it
        const ok = y[i] >= D0 - .5 && y[i] <= D1 + .5 && (fast[i] ? vx[i] > 0 && ox < PX + 1 : vx[i] < 0 && ox > PX - 1);
        if (ok && demon && Math.abs(x[i] - PX) < 2.5) openAny = 1;
        const wall = !gone && !ok;
        // the partition is a slab one cell either side of PX; a closed door is part of it
        if (wall && ox <= PX - 1 && x[i] > PX - 1) { x[i] = 2 * (PX - 1) - x[i]; vx[i] = -vx[i]; }
        if (wall && ox >= PX + 1 && x[i] < PX + 1) { x[i] = 2 * (PX + 1) - x[i]; vx[i] = -vx[i]; }
      }
    }
    OPEN[k] = gone(k) ? 2 : openAny;
    function gone(k) { return k / RATE >= SORT + 0.6; }
  }
  const LOOP = SECS * 1000;
  def({ g: G, title: "Maxwell's demon", small: true, cols: C, rows: ROWS, intro: 0, loop: LOOP, speed: 0.35,
    why: 'A box of gas, the faster half in orange. A tiny doorkeeper lets only fast molecules through to the right and only slow ones to the left. Without doing any work it makes one side hot and the other cold. When it leaves, the gas mixes right back.',
    frame(t) {
      const f = [], k = Math.min(n - 1, Math.floor(t / 1000 * RATE)), o = OPEN[k], s = t / 1000;
      for (let i = 0; i < N; i++) f.push([PXs[k * N + i], PYs[k * N + i], fast[i] ? 'o' : 'i']);
      // the box
      for (let xx = 0; xx < C; xx++) f.push([xx, 0, 'm'], [xx, ROWS - 1, 'm']);
      for (let yy = 1; yy < ROWS - 1; yy++) f.push([0, yy, 'm'], [C - 1, yy, 'm']);
      // the partition: it lifts out once the demon is done, and drops back in for the next round
      const lift = Math.round(ROWS * (s < SECS - 0.8 ? seg(s, SORT + 0.6, SORT + 1.4) : 1 - seg(s, SECS - 0.8, SECS - 0.1)));
      const wx = PX;
      for (let yy = 1; yy < ROWS - 1; yy++) { const door = yy >= D0 && yy <= D1; if (door && o) continue; const y2 = yy - lift; if (y2 >= 1) f.push([wx, y2, door ? 'h' : 'm']); }
      return uniq(f);
    } });
}

/* 6 ─ BROWNIAN MOTION: one pollen grain, kicked around by molecules too small to see */
{
  const C = 56, ROWS = 56, LO = 1, HI = 54, NM = 420, RG = 3.4, MG = 30, RATE = 50, SUB = 4, h = 1 / (RATE * SUB), SECS = 27, rnd = mulberry(1909);
  // hard-sphere physics: point molecules (mass 1) bounce elastically off a round grain (mass 30) and the walls.
  // Each kick is tiny and random; added up, they make the grain wander. Perrin tracked grains like this one in
  // 1909, marking where it was every 30 seconds and joining the marks with straight lines, and used it to weigh atoms.
  const mx = [], my = [], mvx = [], mvy = [];
  let gx = 28, gy = 28, gvx = 0, gvy = 0;
  for (let i = 0; i < NM; i++) { let x, y; do { x = LO + rnd() * (HI - LO); y = LO + rnd() * (HI - LO); } while (Math.hypot(x - gx, y - gy) < RG + 1); mx.push(x); my.push(y); mvx.push(gauss(rnd) * 22); mvy.push(gauss(rnd) * 22); }
  const n = SECS * RATE, GX = new Float32Array(n), GY = new Float32Array(n); let MXs = new Uint8Array(n * NM), MYs = new Uint8Array(n * NM);
  for (let k = 0; k < n; k++) {
    GX[k] = gx; GY[k] = gy; for (let i = 0; i < NM; i++) { MXs[k * NM + i] = Math.round(mx[i]); MYs[k * NM + i] = Math.round(my[i]); }
    for (let j = 0; j < SUB; j++) {
      gx += gvx * h; gy += gvy * h;
      if (gx < LO + RG) { gx = LO + RG; gvx = Math.abs(gvx); } if (gx > HI - RG) { gx = HI - RG; gvx = -Math.abs(gvx); }
      if (gy < LO + RG) { gy = LO + RG; gvy = Math.abs(gvy); } if (gy > HI - RG) { gy = HI - RG; gvy = -Math.abs(gvy); }
      for (let i = 0; i < NM; i++) {
        mx[i] += mvx[i] * h; my[i] += mvy[i] * h;
        if (mx[i] < LO) { mx[i] = 2 * LO - mx[i]; mvx[i] = -mvx[i]; } if (mx[i] > HI) { mx[i] = 2 * HI - mx[i]; mvx[i] = -mvx[i]; }
        if (my[i] < LO) { my[i] = 2 * LO - my[i]; mvy[i] = -mvy[i]; } if (my[i] > HI) { my[i] = 2 * HI - my[i]; mvy[i] = -mvy[i]; }
        const dx = mx[i] - gx, dy = my[i] - gy, d2 = dx * dx + dy * dy; if (d2 >= RG * RG || d2 < 1e-12) continue; const d = Math.sqrt(d2);
        const ux = dx / d, uy = dy / d, rel = (mvx[i] - gvx) * ux + (mvy[i] - gvy) * uy;
        if (rel < 0) { const J = 2 * rel / (1 + 1 / MG); mvx[i] -= J * ux; mvy[i] -= J * uy; gvx += J / MG * ux; gvy += J / MG * uy; }
        mx[i] = gx + ux * RG; my[i] = gy + uy * RG;
      }
    }
  }
  // loop on a stretch that ends where it began
  const MIN = 16 * RATE; let best = [1e9, 0, 0];
  for (let a = 0; a < n - MIN; a += 5) for (let b = a + MIN; b < Math.min(n, a + 28 * RATE); b += 5) { const ex = GX[a] - GX[b], ey = GY[a] - GY[b], d = Math.sqrt(ex * ex + ey * ey); if (d < best[0]) best = [d, a, b]; }
  const A = best[1], LEN = best[2] - best[1], LOOP = Math.round(LEN / RATE * 1000), MARK = 20; // a Perrin mark every 20 frames
  const WX = MXs.slice(A * NM, (A + LEN + 1) * NM), WY = MYs.slice(A * NM, (A + LEN + 1) * NM); // keep only the molecules we play
  MXs = MYs = null;
  def({ g: G, title: 'Brownian motion', small: true, cols: C, rows: ROWS, intro: 0, loop: LOOP, speed: 0.35,
    why: 'A grain of pollen in water, shoved from every side by molecules far too small to see. No single kick moves it much, but they never cancel out exactly, so it wanders. Einstein worked out how far in 1905, and that was how we learned atoms are real.',
    frame(t) {
      const f = [], q = t / 1000 * RATE, k = A + Math.min(LEN - 1, Math.floor(q)), w = q - Math.floor(q);
      const g = j => [GX[j], GY[j]], [x, y] = [lerp(GX[k], GX[k + 1], w), lerp(GY[k], GY[k + 1], w)];
      disc(f, x, y, RG * RG - 0.5, 'i');
      // Perrin's drawing: a mark every 400ms, joined by straight lines; it unwinds at the end of the loop
      const age = 14 * RATE, tailFrom = Math.max(A, k - age, A + Math.round(LEN * Math.max(0, (t - LOOP + 2200) / 2200))), m0 = Math.ceil((tailFrom - A) / MARK) * MARK + A;
      let px = null, py;
      for (let j = m0; j <= k; j += MARK) { const [jx, jy] = g(j); if (px !== null) line(f, px, py, jx, jy, 'o'); px = jx; py = jy; }
      if (px !== null) line(f, px, py, x, y, 'o');
      for (let i = 0; i < NM; i++) f.push([WX[(k - A) * NM + i], WY[(k - A) * NM + i], 'd']);
      for (let i = 0; i < C; i++) f.push([i, 0, 's'], [i, ROWS - 1, 's']); for (let i = 1; i < ROWS - 1; i++) f.push([0, i, 's'], [C - 1, i, 's']);
      return uniq(f);
    } });
}

/* 7 ─ THE BREAK: fifteen reds, one cue ball */
{
  const C = 100, ROWS = 56, L = 4, R = 95, T0 = 4, B = 51, BR = 1.5, PR = 2.6, RATE = 100, SUB = 10, h = 1 / (RATE * SUB);
  const STRIKE = 1300, PLAY = 7000, HOLD = 1300, RACK = 1100, LOOP = STRIKE + PLAY + HOLD + RACK;
  const cy = (T0 + B) / 2, pockets = [[L - .5, T0 - .5], [(L + R) / 2, T0 - 1.2], [R + .5, T0 - .5], [L - .5, B + .5], [(L + R) / 2, B + 1.2], [R + .5, B + .5]];
  // the rack: an apex ball on the spot, rows behind it, a hair of slack so the break isn't perfectly symmetric
  const rack = []; for (let r = 0; r < 5; r++) for (let i = 0; i <= r; i++) rack.push([70 + r * 2.62, cy + (i - r / 2) * 3.02]);
  const home = [[24, cy], ...rack];
  // elastic discs of equal mass (restitution 0.94), rolling friction, cushions that keep 75% of the speed
  const n = PLAY / 1000 * RATE, NB = 16, X = new Float32Array(n * NB), Y = new Float32Array(n * NB), IN = new Uint8Array(n * NB);
  const x = home.map(p => p[0]), y = home.map(p => p[1]), vx = new Array(NB).fill(0), vy = new Array(NB).fill(0), live = new Array(NB).fill(1);
  vx[0] = 330; vy[0] = -1.0;
  for (let k = 0; k < n; k++) {
    for (let i = 0; i < NB; i++) { X[k * NB + i] = x[i]; Y[k * NB + i] = y[i]; IN[k * NB + i] = live[i]; }
    for (let j = 0; j < SUB; j++) {
      for (let i = 0; i < NB; i++) {
        if (!live[i]) continue;
        const sp = Math.sqrt(vx[i] * vx[i] + vy[i] * vy[i]); if (sp > 0) { const ns = Math.max(0, sp - 13 * h); vx[i] *= ns / sp; vy[i] *= ns / sp; }
        x[i] += vx[i] * h; y[i] += vy[i] * h;
        if (x[i] > L + 4 && x[i] < R - 4 && y[i] > T0 + 4 && y[i] < B - 4) continue; // nowhere near a cushion
        let nearPocket = false;
        for (const [px, py] of pockets) { const dx = x[i] - px, dy = y[i] - py; if (dx * dx + dy * dy < PR * PR) live[i] = 0; if (Math.abs(dx) < 3.6 && Math.abs(dy) < 3.6) nearPocket = true; }
        if (live[i] && !nearPocket) {
          if (x[i] < L + BR) { x[i] = L + BR; vx[i] = Math.abs(vx[i]) * .75; } if (x[i] > R - BR) { x[i] = R - BR; vx[i] = -Math.abs(vx[i]) * .75; }
          if (y[i] < T0 + BR) { y[i] = T0 + BR; vy[i] = Math.abs(vy[i]) * .75; } if (y[i] > B - BR) { y[i] = B - BR; vy[i] = -Math.abs(vy[i]) * .75; }
        }
      }
      for (let a = 0; a < NB; a++) for (let b = a + 1; b < NB; b++) {
        if (!live[a] || !live[b]) continue;
        const dx = x[b] - x[a], dy = y[b] - y[a], d2 = dx * dx + dy * dy; if (d2 >= 4 * BR * BR) continue;
        const d = Math.sqrt(d2), ux = dx / d, uy = dy / d, rel = (vx[a] - vx[b]) * ux + (vy[a] - vy[b]) * uy, ov = (2 * BR - d) / 2;
        x[a] -= ux * ov; y[a] -= uy * ov; x[b] += ux * ov; y[b] += uy * ov;
        if (rel > 0) { const J = rel * (1 + .94) / 2; vx[a] -= J * ux; vy[a] -= J * uy; vx[b] += J * ux; vy[b] += J * uy; }
      }
    }
  }
  const ball = (f, bx, by, st) => { const X0 = Math.round(bx), Y0 = Math.round(by); f.push([X0, Y0, st], [X0 - 1, Y0, st], [X0 + 1, Y0, st], [X0, Y0 - 1, st], [X0, Y0 + 1, st]); };
  def({ g: G, title: 'The break', cols: C, rows: ROWS, intro: 0, loop: LOOP, speed: 0.4,
    why: 'Fifteen balls racked tight, one cue ball at speed. Every collision is two equal discs trading momentum along the line between their centres, and a fraction of a degree of aim decides where every ball ends up.',
    frame(t) {
      const f = [], e = t - STRIKE;
      if (e < 0 || t > STRIKE + PLAY + HOLD) for (let i = 0; i < NB; i++) ball(f, home[i][0], home[i][1], i ? 'o' : 'i');
      else { const k = Math.min(n - 1, Math.floor(e / 1000 * RATE)); for (let i = 0; i < NB; i++) if (IN[k * NB + i]) ball(f, X[k * NB + i], Y[k * NB + i], i ? 'o' : 'i'); }
      // the cue: slides in, two practice strokes, then through
      if (t < STRIKE + 250) {
        const back = t < 300 ? 30 * (1 - seg(t, 0, 300)) : t < STRIKE - 80 ? 2.5 + 2.5 * Math.sin((t - 300) / 140) ** 2 * (t < STRIKE - 400 ? 1 : 1.8) : t < STRIKE ? lerp(5.5, 0, seg(t, STRIKE - 80, STRIKE)) : -20 * seg(t, STRIKE, STRIKE + 250);
        const tip = 24 - 2.5 - back; if (t < STRIKE) line(f, tip, cy, tip - 22, cy + .4, 'h'); else if (t < STRIKE + 250) line(f, 1, cy, Math.max(1, tip - 22 + 20 * seg(t, STRIKE, STRIKE + 250)), cy, 'h');
      }
      // the rack's triangle, set around the balls while they gather and lifted off before the shot
      if (t < 700 || t > STRIKE + PLAY + HOLD + 200) { const a = [66.6, cy], b = [83.6, cy - 9.2], c = [83.6, cy + 9.2]; line(f, ...a, ...b, 'm'); line(f, ...b, ...c, 'm'); line(f, ...c, ...a, 'm'); }
      // the table: cushions with six pockets cut out
      const gap = (px, py) => pockets.some(([qx, qy]) => Math.abs(px - qx) < 3.2 && Math.abs(py - qy) < 3.2);
      for (let xx = L - 1; xx <= R + 1; xx++) for (const yy of [T0 - 1, B + 1]) if (!gap(xx, yy)) f.push([xx, yy, 'm']);
      for (let yy = T0; yy <= B; yy++) for (const xx of [L - 1, R + 1]) if (!gap(xx, yy)) f.push([xx, yy, 'm']);
      for (const [px, py] of pockets) f.push([Math.round(px), Math.round(py), 's']);
      f.push([24, Math.round(cy), 's']); // the head spot
      return uniq(f).filter(c => c[0] >= 0);
    } });
}

/* 8 ─ BUBBLE CHAMBER: charged particles curling in a magnetic field */
{
  const C = 60, ROWS = 60, EV = 4200, NEV = 3, LOOP = EV * NEV, V = 0.055; // track growth, cells per ms
  // a beam particle comes in from the left and smashes into a nucleus. The magnetic field points out of the
  // screen, so positive tracks curl one way (orange) and negative ones the other (ink); each one loses energy to the
  // liquid as it goes, so its radius shrinks and it winds into a spiral. Neutral particles leave no track at all.
  const events = [];
  for (let e = 0; e < NEV; e++) {
    const rnd = mulberry(1952 + e * 31), vx = 14 + rnd() * 8, vy = 24 + rnd() * 12, tracks = [];
    const run = (x, y, th, p, q, loss, pmin) => { const pts = []; for (let s = 0; s < 300 && p > pmin && x > -2 && x < C + 2 && y > -2 && y < ROWS + 2; s++) { pts.push([x, y]); x += Math.cos(th) * 0.5; y += Math.sin(th) * 0.5; th += q * 0.5 / p; p -= loss; } return pts; };
    const n = 4 + Math.floor(rnd() * 4);
    for (let k = 0; k < n; k++) { const q = rnd() < .5 ? 1 : -1; tracks.push({ q, d0: 0, pts: run(vx, vy, -1.3 + rnd() * 2.6, 22 + rnd() * 70, q, 0.03 + rnd() * 0.1, 2) }); }
    // one or two low-energy electrons knocked out of atoms along the way: they wind into tight spirals
    const occ = new Set(); for (const tr of tracks) for (const [px, py] of tr.pts) occ.add(Math.round(px / 2) * 100 + Math.round(py / 2));
    for (let k = 0, m = 1 + (rnd() < .6); k < n && m > 0; k++) {
      const tr = tracks[(k + e) % n]; if (tr.pts.length < 70) continue;
      const j = 36 + Math.floor(rnd() * Math.min(40, tr.pts.length - 40)), [x, y] = tr.pts[j], p0 = 7 + rnd() * 3, a0 = rnd() * 6.283;
      // of eight directions, the one whose spiral keeps clearest of the vertex and stays in the picture
      let best = null, bs = -1e9;
      for (let d = 0; d < 8; d++) { const pts = run(x, y, a0 + d * 0.785, p0, -1, 0.04, 2.6), mx = pts.reduce((a, q) => a + q[0], 0) / pts.length, my = pts.reduce((a, q) => a + q[1], 0) / pts.length;
        let hit = 0; for (const [px, py] of pts) if (occ.has(Math.round(px / 2) * 100 + Math.round(py / 2))) hit++;
        const sc = Math.hypot(mx - vx, my - vy) * 0.3 - hit + pts.length * 0.05 - (pts.length < 120 ? 40 : 0); if (sc > bs) { bs = sc; best = pts; } }
      tracks.push({ q: -1, d0: j, pts: best }); m--;
    }
    events.push({ vx, vy, tracks });
  }
  def({ g: G, title: 'Bubble chamber', small: true, cols: C, rows: ROWS, intro: 0, loop: LOOP, speed: 0.3,
    why: 'A particle flies into superheated liquid and smashes a nucleus. Everything charged leaves a trail of bubbles, and the magnetic field bends positive one way and negative the other. Losing energy as they go, they curl into spirals. CERN photographed millions of these.',
    frame(t) {
      const f = [], k = Math.min(NEV - 1, Math.floor(t / EV)), e = t - k * EV, ev = events[k], BEAM = 450, fade = seg(e, EV - 700, EV - 150);
      // the beam's track, from the left edge to the vertex
      const bx = Math.min(ev.vx, -2 + e / BEAM * (ev.vx + 2));
      for (let x = Math.ceil(Math.max(0, -2 + (ev.vx + 2) * fade)); x <= bx; x++) f.push([x, Math.round(ev.vy), 'i']);
      if (e > BEAM) {
        const s = (e - BEAM) * V * 2, f0 = fade;
        for (const tr of ev.tracks) {
          const m = Math.min(tr.pts.length, Math.floor(s - tr.d0)), a = Math.floor(tr.pts.length * f0);
          for (let j = Math.max(0, a); j < m; j++) f.push([Math.round(tr.pts[j][0]), Math.round(tr.pts[j][1]), tr.q > 0 ? 'o' : 'i']);
        }
      }
      return uniq(f).filter(c => c[0] >= 0 && c[0] < C && c[1] >= 0 && c[1] < ROWS);
    } });
}

})();
