// living systems: biology and emergent life, with dots as creatures (Dec 10 board, round 3b)
(() => {
setName('nature');
const G = 'Living systems';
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
// one entry per cell, the last style wins (the engine sizes its crew from the list length)
const uniq = f => { const m = new Map(); for (const c of f) m.set(c[1] * 4096 + c[0], c); return [...m.values()]; };
// one entry per cell, the FIRST style wins (for drawing front-to-back)
const first = f => { const m = new Map(); for (const c of f) { const k = c[1] * 4096 + c[0]; if (!m.has(k)) m.set(k, c); } return [...m.values()]; };
const clip = (f, cols, rows) => f.filter(c => c[0] >= 0 && c[1] >= 0 && c[0] < cols && c[1] < rows);
const easeOut = k => 1 - Math.pow(1 - k, 3);


/* 1 ─ SUNFLOWER: seeds born at the centre, each 137.5° round from the last */
{
  const cols = 64, rows = 64, CX = 31.5, CY = 31.5, N = 330, C = 1.7, PHI = Math.PI * (3 - Math.sqrt(5));
  const GROW = 9000, LOOP = 24000;
  add({ g: G, small: true, title: 'Sunflower', cols, rows, loop: LOOP, speed: 0.35,
    why: 'Each new seed is born in the middle, 137.5 degrees round from the last one, and pushes the older seeds out. That one angle is all it takes: the 8, 13, 21 and 34 spirals in every sunflower fall out of it.',
    frame(t) {
      const f = [], n = t < GROW ? Math.floor(N * Math.pow(seg(t, 0, GROW), 1.6)) : t < LOOP - 3000 ? N : Math.floor(N * (1 - seg(t, LOOP - 3000, LOOP - 400)));
      // after growing: light the 21 arms one way, then the 34 the other way
      const A1 = GROW + 1000, A2 = GROW + 6000, A3 = LOOP - 3600;
      const arms = t < A1 || t > A3 ? 0 : t < A2 ? 1 : 2, reach = arms === 1 ? seg(t, A1, A1 + 2200) * (1 - seg(t, A2 - 700, A2)) : seg(t, A2, A2 + 2200) * (1 - seg(t, A3 - 700, A3));
      const P = [];
      for (let k = 0; k < n; k++) {
        const age = n - 1 - k, r = C * Math.sqrt(age + 0.5), a = k * PHI;
        P.push([CX + r * Math.cos(a), CY + r * Math.sin(a)]);
        f.push([Math.round(P[k][0]), Math.round(P[k][1]), 'i']);
      }
      // the parastichies: join each seed to the one born F later, for one handedness of Fibonacci F, but only where
      // they really are neighbours (8 near the middle hands over to 21 further out, 13 to 34)
      if (arms) for (let k = 0; k < n; k++) {
        if (n - 1 - k >= reach * n) continue;
        let best = 1e9, bk = -1;
        for (const F of arms === 1 ? [8, 21] : [13, 34]) if (k + F < n) { const d = Math.hypot(P[k + F][0] - P[k][0], P[k + F][1] - P[k][1]); if (d < best) { best = d; bk = k + F; } }
        if (bk >= 0 && best < C * 2.1) line(f, P[k][0], P[k][1], P[bk][0], P[bk][1], 'o');
      }
      return first(f);
    } });
}


/* 2 ─ SLIME MOLD: Jones's Physarum agents, one dot each, start on one oat and find the rest */
// The agents sim is ~200ms of work, too slow for page load, so it was run once (node, this exact code) and baked into
// nature-slime.json: each agent's starting cell, then one 4-bit step (dx, dy in -1..1) per agent per tick.
// It isn't called at runtime.
const SLIME = { W: 110, H: 70, N: 700, STEPS: 520, OATS: [[14, 50], [30, 14], [56, 36], [84, 12], [98, 48], [34, 58], [74, 60], [10, 24], [60, 10]] };
function simulateSlime() {
  const { W, H, N, STEPS, OATS } = SLIME, START = 2, SA = Math.PI / 6, RA = Math.PI / 6, SO = 9, DEP = 5, DEC = 0.2, FOODV = 10;
  const rnd = mulberry(90210);
  const tr = new Float32Array(W * H), tmp = new Float32Array(W * H), occ = new Uint8Array(W * H);
  const px = new Float32Array(N), py = new Float32Array(N), ph = new Float32Array(N);
  // the slime starts as a blob sitting on one oat, half the cells taken
  { const R = Math.sqrt(N / (0.5 * Math.PI)); let i = 0;
    while (i < N) { const a = rnd() * 6.2832, r = Math.sqrt(rnd()) * R, x = Math.floor(OATS[START][0] + Math.cos(a) * r), y = Math.floor(OATS[START][1] + Math.sin(a) * r), k = y * W + x; if (occ[k]) continue; occ[k] = 1; px[i] = x + .5; py[i] = y + .5; ph[i] = a; i++; } }
  const sense = (x, y, a) => { const sx = Math.round(x + Math.cos(a) * SO), sy = Math.round(y + Math.sin(a) * SO); return sx < 0 || sy < 0 || sx >= W || sy >= H ? -1 : tr[sy * W + sx]; };
  const POS = new Int16Array(STEPS * N);
  for (let s = 0; s < STEPS; s++) {
    for (let i = 0; i < N; i++) POS[s * N + i] = Math.floor(py[i]) * W + Math.floor(px[i]);
    // oats leak food into the trail map, so the slime is drawn to them
    for (const [fx, fy] of OATS) for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) tr[(fy + dy) * W + fx + dx] += FOODV;
    // each agent sniffs ahead-left, ahead, ahead-right, turns toward the strongest, steps (if the cell is free), and leaves a trail
    for (let i = 0; i < N; i++) {
      const F = sense(px[i], py[i], ph[i]), L = sense(px[i], py[i], ph[i] - SA), R = sense(px[i], py[i], ph[i] + SA);
      if (F >= L && F >= R) {} else if (F < L && F < R) ph[i] += (rnd() < .5 ? -1 : 1) * RA; else if (L > R) ph[i] -= RA; else ph[i] += RA;
      const nx = px[i] + Math.cos(ph[i]), ny = py[i] + Math.sin(ph[i]);
      if (nx < 1 || ny < 1 || nx >= W - 1 || ny >= H - 1) { ph[i] = Math.atan2(H / 2 - py[i], W / 2 - px[i]) + rnd() - .5; continue; }
      const ko = Math.floor(py[i]) * W + Math.floor(px[i]), kn = Math.floor(ny) * W + Math.floor(nx);
      if (kn !== ko && occ[kn]) { ph[i] = rnd() * 6.2832; continue; }
      occ[ko] = 0; occ[kn] = 1; px[i] = nx; py[i] = ny; tr[kn] += DEP;
    }
    // the trail spreads (3x3 box blur, done as two passes) and fades, faster near the walls so nothing roots there
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = y * W + x; tmp[k] = tr[k] + (x > 0 ? tr[k - 1] : 0) + (x < W - 1 ? tr[k + 1] : 0); }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = y * W + x, edge = Math.min(x, y, W - 1 - x, H - 1 - y) < 4 ? 0.5 : 1; tr[k] = (tmp[k] + (y > 0 ? tmp[k - W] : 0) + (y < H - 1 ? tmp[k + W] : 0)) / 9 * (1 - DEC) * edge; }
  }
  const out = new Uint8Array(N * 2 + Math.ceil((STEPS - 1) * N / 2));
  for (let i = 0; i < N; i++) { out[2 * i] = POS[i] & 255; out[2 * i + 1] = POS[i] >> 8; }
  for (let s = 1, j = 0; s < STEPS; s++) for (let i = 0; i < N; i++, j++) {
    const a = POS[(s - 1) * N + i], b = POS[s * N + i], dx = b % W - a % W, dy = Math.floor(b / W) - Math.floor(a / W);
    out[N * 2 + (j >> 1)] |= ((dx + 1) * 3 + dy + 1) << (j & 1 ? 4 : 0);
  }
  let bin = ""; for (const v of out) bin += String.fromCharCode(v);
  return { b64: btoa(bin) };
}
{
  const { W, H, N, STEPS, OATS } = SLIME, MS = 38;
  let POS = null;
  asset('/pictures/nature-slime.json').then(d => {
    const b = atob(d.b64), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
    POS = new Int16Array(STEPS * N); for (let i = 0; i < N; i++) POS[i] = u[2 * i] | u[2 * i + 1] << 8;
    for (let s = 1, j = 0; s < STEPS; s++) for (let i = 0; i < N; i++, j++) { const c = (u[N * 2 + (j >> 1)] >> (j & 1 ? 4 : 0)) & 15; POS[s * N + i] = POS[(s - 1) * N + i] + (Math.floor(c / 3) - 1) + ((c % 3) - 1) * W; }
  });
  const HOLD = 1200, RUN = STEPS * MS, BACK = 3200, LOOP = HOLD + RUN + 1500 + BACK;
  add({ g: G, title: 'Slime mold', cols: W, rows: H, loop: LOOP, speed: 0.4,
    why: 'Seven hundred dots, each a blind cell that smells ahead, left and right, turns toward the strongest trail and leaves its own. They start as one blob on one oat. With no map and no brain, they find the other eight and wire them into a network.',
    frame(t) {
      const f = []; if (!POS) return f;
      const s = t < HOLD ? 0 : t < HOLD + RUN ? Math.floor((t - HOLD) / MS) : t < HOLD + RUN + 1500 ? STEPS - 1 : Math.floor((STEPS - 1) * (1 - easeOut(seg(t, HOLD + RUN + 1500, LOOP - 300))));
      for (const [x, y] of OATS) for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) f.push([x + dx, y + dy, 'o']);
      for (let i = 0; i < N; i++) { const k = POS[s * N + i]; f.push([k % W, Math.floor(k / W), 'i']); }
      return first(f);
    } });
}


/* 3 ─ HEARTBEAT: a monitor trace, swept left to right, each column's dot hopping to the new reading */
{
  const cols = 64, rows = 34, BASE = 22, AMP = 17, SWEEP = 2800, LOOP = SWEEP * 5, GAP = 4;
  // one beat (P, Q, R, S, T waves) as a sum of bumps; u in 0..1 of the beat
  const bump = (u, c, w, a) => a * Math.exp(-((u - c) * (u - c)) / (2 * w * w));
  const beat = u => bump(u, .16, .035, .12) + bump(u, .345, .009, -.12) + bump(u, .37, .011, 1) + bump(u, .395, .01, -.28) + bump(u, .63, .055, .27);
  // eighteen beats in the loop, a little faster on the in-breath and slower on the out (sinus arrhythmia)
  const NB = 18, rr = []; for (let k = 0; k < NB; k++) rr.push(1 + 0.11 * Math.sin(k / NB * 2 * Math.PI * 3));
  const tot = rr.reduce((a, b) => a + b), starts = [0]; for (let k = 0; k < NB; k++) starts.push(starts[k] + rr[k] / tot * LOOP);
  const sig = tm => { tm = ((tm % LOOP) + LOOP) % LOOP; let k = 0; while (starts[k + 1] <= tm) k++; return beat((tm - starts[k]) / (starts[k + 1] - starts[k])); };
  const yAt = tm => Math.round(BASE - AMP * sig(tm));
  add({ g: G, small: true, title: 'Heartbeat', cols, rows, loop: LOOP, speed: 0.3,
    why: 'The trace on a heart monitor: one dot per column, swept left to right. As the sweep passes, each dot hops to the new reading, and the gap in front of the sweep is where the old beat gets wiped.',
    frame(t) {
      const f = [], head = (t % SWEEP) / SWEEP * cols;
      let py = null;
      for (let x = 0; x < cols; x++) {
        // how far behind the sweep this column is (in columns); skip the wiped gap just ahead of it
        const back = ((head - x) % cols + cols) % cols;
        if (back > cols - GAP) { py = null; continue; }
        const y = yAt(t - back / cols * SWEEP);
        const st = back < 1.2 ? 'o' : 'i';
        if (py != null && Math.abs(y - py) > 1) line(f, x - 1, py, x, y, st === 'o' ? 'o' : 'i'); else f.push([x, y, st]);
        py = y;
      }
      return first(f.reverse());
    } });
}


/* 4 ─ FIREFLIES: a hundred and ten pulse-coupled oscillators (Mirollo & Strogatz) in a meadow at night */
{
  const cols = 72, rows = 46, N = 110, PER = 1000, DT = 20, SECS = 25, EPS = 0.008, SEE = 14, B = 1, FLASH = 160;
  const rnd = mulberry(5150);
  // where each firefly drifts: a slow loop of its own, periodic in the tile's loop
  const flies = []; for (let i = 0; i < N; i++) flies.push({ x: 4 + rnd() * (cols - 8), y: 3 + Math.pow(rnd(), 0.7) * 34, ax: 1 + rnd() * 3, ay: 0.6 + rnd() * 1.6, p: rnd() * 6.28, q: rnd() * 6.28, k: 1 + Math.floor(rnd() * 2) });
  // integrate-and-fire: every fly's clock climbs (concave, like a charging capacitor); when one fires, everyone
  // who can see it gets a kick; whoever is kicked past the top fires too, and the group locks together
  const S = Math.round(SECS * 1000 / DT), fire = Array.from({ length: N }, () => []);
  const near = flies.map((a, i) => flies.map((b, j) => j).filter(j => j !== i && Math.hypot(a.x - flies[j].x, a.y - flies[j].y) < SEE));
  { const ph = flies.map(() => rnd()), rate = flies.map(() => 1 + (rnd() - .5) * 0.04), b = B, f = u => Math.log(1 + (Math.exp(b) - 1) * u) / b, g = v => (Math.exp(b * v) - 1) / (Math.exp(b) - 1);
    for (let s = 0; s < S; s++) {
      for (let i = 0; i < N; i++) ph[i] += DT / PER * rate[i];
      let fired = []; for (let i = 0; i < N; i++) if (ph[i] >= 1) fired.push(i);
      const done = new Set();
      while (fired.length) {
        const nxt = [];
        for (const i of fired) { if (done.has(i)) continue; done.add(i); fire[i].push(s * DT); ph[i] = 0; }
        const kick = new Map(); for (const i of fired) for (const j of near[i]) if (!done.has(j)) kick.set(j, (kick.get(j) || 0) + EPS);
        for (const [j, k] of kick) { const v = Math.min(1, f(ph[j]) + k); ph[j] = g(v); if (v >= 1) nxt.push(j); }
        fired = nxt;
      }
    } }
  const LOOP = SECS * 1000;
  // the meadow: a ragged line of grass blades along the bottom
  const grass = [];
  for (let x = 0; x < cols; x += 1 + (hr(x * 1.7) > .6 ? 1 : 0)) { const h = 2 + Math.floor(Math.pow(hr(x * 3.1), 2) * 7), lean = (hr(x * 7.7) - .5) * 1.6; for (let y = 0; y < h; y++) grass.push([Math.round(x + lean * y * y / h), rows - 1 - y, 'm']); }
  add({ g: G, small: true, title: 'Fireflies', cols, rows, loop: LOOP, speed: 0.9,
    why: 'A hundred and ten fireflies, each blinking on its own clock. Seeing a neighbour flash nudges your clock forward a little. Nobody leads, but little pockets fall into step, the pockets merge, and after about fifteen seconds the whole meadow flashes as one.',
    frame(t) {
      const f = [];
      for (let i = 0; i < N; i++) {
        const fl = flies[i], a = t / LOOP * 2 * Math.PI * fl.k;
        const x = Math.round(fl.x + fl.ax * Math.sin(a + fl.p)), y = Math.round(fl.y + fl.ay * Math.sin(2 * a + fl.q));
        const lit = fire[i].some(ft => t >= ft && t < ft + FLASH);
        f.push([x, y, lit ? 'y' : 's']);
      }
      return first(grass.concat(f));
    } });
}


/* 5 ─ ANTS: foragers with a compass and a smell, and a highway that nobody plans */
// ~1s of simulation, so it was run once (node, this exact code) and baked into nature-ants.json: every ant's
// cell each tick as 4-bit steps, when each crumb was picked up / by whom / dropped / where, and the trail every 10 ticks.
// It isn't called at runtime.
const ANTS = { W: 104, H: 62, NA: 90, STEPS: 760, NEST: [14, 46], PILES: [[60, 13, 52], [90, 48, 52]] };
function simulateAnts() {
  const { W, H, NA, STEPS, NEST, PILES } = ANTS;
  const rnd = mulberry(1966);
  const food = new Float32Array(W * H);
  // crumbs: piled as discs around each pile centre, innermost first
  const crumbs = [], left = PILES.map(p => p[2]);
  PILES.forEach(([cx, cy, n], p) => { const cells = []; for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) cells.push([x, y]); cells.sort((u, v) => Math.hypot(...u) - Math.hypot(...v)); for (let k = 0; k < n; k++) crumbs.push({ p, x: cx + cells[k][0], y: cy + cells[k][1], up: 1e9, ant: -1, down: 1e9, nx: 0, ny: 0 }); });
  // the nest stash fills a ring outward from the entrance
  const stash = []; for (let y = -7; y <= 7; y++) for (let x = -7; x <= 7; x++) { const r = Math.hypot(x, y); if (r >= 1.5 && r < 7.5) stash.push([NEST[0] + x, NEST[1] + y, r + hr(x * 9 + y) * .5]); } stash.sort((u, v) => u[2] - v[2]);
  let stashed = 0;
  const ants = []; for (let i = 0; i < NA; i++) ants.push({ x: NEST[0] + .5, y: NEST[1] + .5, h: rnd() * 6.283, carry: -1, clock: 0, out: i * 4, giveUp: false });
  const AX = new Uint8Array(STEPS * NA), AY = new Uint8Array(STEPS * NA), trail = [];
  const smell = (x, y) => { x = Math.floor(x); y = Math.floor(y); return x < 0 || y < 0 || x >= W || y >= H ? 0 : food[y * W + x]; };
  const toward = (a, x, y) => Math.atan2(y - a.y, x - a.x);
  for (let s = 0; s < STEPS; s++) {
    for (let i = 0; i < NA; i++) {
      const a = ants[i]; AX[s * NA + i] = Math.floor(a.x); AY[s * NA + i] = Math.floor(a.y);
      if (s < a.out || a.done) continue;  // they leave the nest one by one
      if (s > STEPS - 170 && a.carry < 0) a.giveUp = true;  // the food is gone: everyone goes home
      const dHome = Math.hypot(a.x - NEST[0] - .5, a.y - NEST[1] - .5);
      if (a.carry >= 0 || a.giveUp) {
        // heading home: ants keep a running sum of every step they took (path integration), so they always know the way
        a.h = toward(a, NEST[0] + .5, NEST[1] + .5) + (rnd() - .5) * 0.9;
        if (dHome < 1.2) {
          if (a.carry >= 0) { const c = crumbs[a.carry], st = stash[Math.min(stash.length - 1, stashed++)]; c.down = s; c.nx = st[0]; c.ny = st[1]; a.carry = -1; }
          if (s > STEPS - 170) { a.done = true; continue; }
          a.giveUp = false; a.clock = 0; a.h = rnd() * 6.283;
        }
      } else {
        // searching: sniff ahead-left, ahead, ahead-right for the food smell; with nothing to go on, wander
        const L = smell(a.x + 3 * Math.cos(a.h - .6), a.y + 3 * Math.sin(a.h - .6)), F = smell(a.x + 3 * Math.cos(a.h), a.y + 3 * Math.sin(a.h)), R = smell(a.x + 3 * Math.cos(a.h + .6), a.y + 3 * Math.sin(a.h + .6));
        if (Math.max(L, F, R) > 0.02) a.h += F >= L && F >= R ? 0 : L > R ? -.5 : .5;
        a.h += (rnd() - .5) * 0.7;
        // close to a pile that still has food: smell it directly
        PILES.forEach(([px, py], p) => { if (left[p] && Math.hypot(a.x - px, a.y - py) < 10) { let bd = 1e9, bx = 0, by = 0; for (const C of crumbs) if (C.p === p && C.up === 1e9) { const d = Math.hypot(C.x + .5 - a.x, C.y + .5 - a.y); if (d < bd) { bd = d; bx = C.x + .5; by = C.y + .5; } } a.h = toward(a, bx, by) + (rnd() - .5) * .4; } });
        if (++a.clock > 320) a.giveUp = true;
      }
      const nx = a.x + Math.cos(a.h) * 0.9, ny = a.y + Math.sin(a.h) * 0.9;
      if (nx < 1 || ny < 1 || nx >= W - 1 || ny >= H - 1) { a.h += Math.PI * (0.6 + rnd() * .8); continue; }
      a.x = nx; a.y = ny;
      // a carrier lays the food smell, strongest near the food
      if (a.carry >= 0) { a.clock++; const k = Math.floor(a.y) * W + Math.floor(a.x); food[k] = Math.max(food[k], Math.pow(0.99, a.clock)); }
      // pick up the nearest crumb within reach
      if (a.carry < 0 && !a.giveUp) { let bc = -1, bd = 1.6; for (let c = 0; c < crumbs.length; c++) { const C = crumbs[c]; if (C.up < 1e9) continue; const d = Math.hypot(C.x + .5 - a.x, C.y + .5 - a.y); if (d < bd) { bd = d; bc = c; } } if (bc >= 0) { crumbs[bc].up = s; crumbs[bc].ant = i; left[crumbs[bc].p]--; a.carry = bc; a.clock = 0; } }
    }
    for (let k = 0; k < W * H; k++) food[k] *= 0.993;
    // the trail, every 10 ticks: cells that smell strongly of food
    if (s % 10 === 0) { const c = []; for (let k = 0; k < W * H; k++) if (food[k] > 0.3) c.push(k); trail.push(c); }
  }
  const steps = new Uint8Array(Math.ceil((STEPS - 1) * NA / 2));
  for (let s = 1, j = 0; s < STEPS; s++) for (let i = 0; i < NA; i++, j++) steps[j >> 1] |= ((AX[s * NA + i] - AX[(s - 1) * NA + i] + 1) * 3 + AY[s * NA + i] - AY[(s - 1) * NA + i] + 1) << (j & 1 ? 4 : 0);
  let bin = ''; for (const v of steps) bin += String.fromCharCode(v);
  return { steps: btoa(bin), crumbs: crumbs.map(c => [c.x, c.y, c.up, c.ant, c.down, c.nx, c.ny]), trail };
}
{
  const { W, H, NA, STEPS, NEST } = ANTS, MS = 36;
  let D = null;
  asset('/pictures/nature-ants.json').then(d => {
    const b = atob(d.steps), AX = new Uint8Array(STEPS * NA), AY = new Uint8Array(STEPS * NA);
    for (let i = 0; i < NA; i++) { AX[i] = NEST[0]; AY[i] = NEST[1]; }
    for (let s = 1, j = 0; s < STEPS; s++) for (let i = 0; i < NA; i++, j++) { const c = (b.charCodeAt(j >> 1) >> (j & 1 ? 4 : 0)) & 15; AX[s * NA + i] = AX[(s - 1) * NA + i] + Math.floor(c / 3) - 1; AY[s * NA + i] = AY[(s - 1) * NA + i] + c % 3 - 1; }
    D = { AX, AY, crumbs: d.crumbs, trail: d.trail };
  });
  const HOLD = 600, RUN = STEPS * MS, LOOP = HOLD + RUN + 3500;
  add({ g: G, title: 'Ant highway', cols: W, rows: H, loop: LOOP, speed: 0.35,
    why: 'Ninety ants. A searching ant wanders; one carrying food walks straight home and leaves a smell; a searching ant that smells it follows it out. Nobody plans a route, yet highways form, and every crumb gets carried back to the nest.',
    frame(t) {
      const f = []; if (!D) return f;
      const { AX, AY, crumbs, trail } = D, s = clamp(Math.floor((t - HOLD) / MS), 0, STEPS - 1), p = Math.max(0, s - 3);
      // an ant is a head and a body, pointing where it's going
      for (let i = 0; i < NA; i++) {
        const x = AX[s * NA + i], y = AY[s * NA + i], dx = Math.sign(x - AX[p * NA + i]), dy = Math.sign(y - AY[p * NA + i]);
        f.push([x, y, 'i']); if (dx || dy) f.push([x - dx, y - dy, 'i']);
      }
      for (const [x, y, up, ant, down, nx, ny] of crumbs) {
        if (s < up) f.push([x, y, 'o']);
        else if (s < down) { const ax = AX[s * NA + ant], ay = AY[s * NA + ant], dx = Math.sign(ax - AX[p * NA + ant]), dy = Math.sign(ay - AY[p * NA + ant]); f.push([ax + dx, ay + dy, 'o']); }
        else f.push([nx, ny, 'o']);
      }
      // the smell trail, every other cell, faint
      for (const k of trail[Math.floor(s / 10)]) if (hr(k * 0.37) < 0.3) f.push([k % W, Math.floor(k / W), 's']);
      return first(f);
    } });
}

/* 6 ─ A TREE: one rule, "a branch ends in two smaller branches", eight times over; then autumn */
{
  const cols = 72, rows = 64, X0 = 36, Y0 = rows - 4, DEPTH = 8;
  // the shape, fixed once: each branch splits in two, a bit shorter, at slightly uneven angles (seeded)
  const BR = []; // [parent, depth, length, turn, start-distance from the root]
  (function grow(par, d, len, turn, dist, id) {
    const me = BR.length; BR.push([par, d, len, turn, dist]);
    if (d === DEPTH) return;
    const j = hr(id * 1.7 + d), k = hr(id * 2.9 + d * 3);
    grow(me, d + 1, len * (0.74 + 0.1 * j), -0.32 - 0.16 * k, dist + len, id * 2 + 1);
    grow(me, d + 1, len * (0.74 + 0.1 * k), 0.32 + 0.16 * j, dist + len, id * 2 + 2);
  })(-1, 0, 14, 0, 0, 1);
  const MAXD = Math.max(...BR.map(b => b[4] + b[2]));
  // lay the tree out at a given growth (distance from the root) and wind (bend per unit of height)
  const walk = (grown, bend) => {
    const P = new Array(BR.length), segs = [], tips = [];
    BR.forEach(([par, d, len, turn, dist], i) => {
      const [x, y, h] = par < 0 ? [X0, Y0, -Math.PI / 2] : P[par];
      const hh = h + turn + bend * (d + 1) * (d + 1) * 0.02, k = clamp((grown - dist) / len, 0, 1);
      const ex = x + Math.cos(hh) * len, ey = y + Math.sin(hh) * len;
      P[i] = [ex, ey, hh];
      if (k > 0) segs.push([x, y, x + Math.cos(hh) * len * k, y + Math.sin(hh) * len * k, d]);
      if (d === DEPTH) tips.push([ex, ey]);
    });
    return { segs, tips };
  };
  const GROW = 6500, LEAVES = 6600, TURN = 10500, FALL0 = 12000, FALL1 = 19500, SHRINK0 = 20500, SHRINK1 = 23500, LOOP = 25500;
  // every leaf's fall: when, how long, how wide it swings, and the spot in the heap where it lands
  const still = walk(MAXD, 0).tips.filter((_, i) => hr(i * 1.31) < 0.6);
  const fall = still.map(([x], i) => ({ t0: FALL0 + hr(i * 3.7) * (FALL1 - FALL0 - 2500), dur: 1900 + hr(i * 5.3) * 1500, sw: 1.5 + hr(i * 2.9) * 2.5, ph: hr(i * 8.1) * 6.28, gx: Math.round(x + (hr(i * 4.4) - .5) * 12) }));
  { const heap = new Map(); fall.map((F, i) => i).sort((a, b) => fall[a].t0 + fall[a].dur - fall[b].t0 - fall[b].dur).forEach(i => { const F = fall[i]; let x = F.gx; const h = c => heap.get(c) || 0;
      // roll off a steep side, like a real heap
      for (let k = 0; k < 6; k++) { if (h(x - 1) < h(x) - 1) x--; else if (h(x + 1) < h(x) - 1) x++; else break; }
      F.lx = x; F.ly = Y0 - h(x); heap.set(x, h(x) + 1); }); }
  add({ g: G, title: 'One rule, eight times', cols, rows, loop: LOOP, speed: 0.45,
    why: 'Every branch ends in two shorter branches. That one rule, applied eight times, grows a tree. It sways, its leaves turn and fall into a heap, and it shrinks back into the ground.',
    frame(t) {
      const f = [], wind = 0.6 * Math.sin(t / 1500) + 0.2 * Math.sin(t / 530);
      const grown = t < GROW ? MAXD * easeOut(seg(t, 0, GROW)) : t < SHRINK0 ? MAXD : MAXD * (1 - seg(t, SHRINK0, SHRINK1));
      const { segs, tips } = walk(grown, wind * 0.012);
      for (const [x0, y0, x1, y1, d] of segs) { line(f, x0, y0, x1, y1, d < 4 ? 'i' : 'm'); if (d === 0) line(f, x0 + 1, y0, x1 + 1, y1, 'i'); }
      const leafs = tips.filter((_, i) => hr(i * 1.31) < 0.6), lf = [];
      leafs.forEach(([x, y, d], i) => {
        const F = fall[i], on = t > LEAVES + hr(i * 6.6) * 2000;
        if (!on) return;
        const st = t > TURN + hr(i * 7.2) * 1400 ? 'o' : 'i';
        if (t < F.t0) { lf.push([Math.round(x), Math.round(y), st]); return; }
        // falling: drift down, swinging side to side like a leaf does, then lie where it lands
        const k = seg(t, F.t0, F.t0 + F.dur), yy = lerp(y, F.ly, k), xx = lerp(x, F.lx, k) + F.sw * Math.sin(k * 9 + F.ph) * Math.sin(k * Math.PI);
        lf.push([Math.round(xx), Math.round(yy), 'o']);
      });
      // the ground
      for (let x = 2; x < cols - 2; x++) f.push([x, Y0 + 1, 'm']);
      return first(lf.concat(f));
    } });
}


/* 7 ─ MITOSIS: one cell copies its chromosomes, lines them up, pulls them apart, and pinches in two */
{
  const cols = 60, rows = 36, CX = 29.5, CY = 17.5, R = 9.6, SEP = 15, LOOP = 15000;
  // four chromosomes, each two sister chromatids: ")(" shapes, joined at the middle
  const CHR = [[-1, -2], [0, -1], [0, 0], [0, 1], [-1, 2]];
  // where each chromatin dot sits in a resting nucleus (inside radius 1, scaled later)
  const rest = []; for (let k = 0; k < 40; k++) { const a = hr(k * 3.3) * 6.283, r = Math.sqrt(hr(k * 5.9)); rest.push([Math.cos(a) * r, Math.sin(a) * r]); }
  // in prophase each chromosome condenses somewhere in the nucleus, a little tilted
  const PRO = [[-3.5, -2], [2.5, -3.5], [-2, 3], [3.5, 2.5]];
  const plate = [-7.5, -2.5, 2.5, 7.5];
  const easeIO2 = k => k < .5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k);
  // the membrane: edge cells of a two-centre metaball, so the waist pinches in on its own
  const membrane = (f, cs) => {
    const inside = (x, y) => { let F = 0; for (const [cx, cy, w] of cs) { const d2 = (x - cx) ** 2 + (y - cy) ** 2; F += w * R * R / Math.max(d2, .01); } return F >= 1; };
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (inside(x + .5, y + .5) && (!inside(x + 1.5, y + .5) || !inside(x - .5, y + .5) || !inside(x + .5, y + 1.5) || !inside(x + .5, y - .5))) f.push([x, y, 'i']);
  };
  const ring = (f, cx, cy, r, st) => { const n = Math.round(2 * Math.PI * r * 0.8); for (let k = 0; k < n; k++) { const a = k / n * 6.283; f.push([Math.round(cx + Math.cos(a) * r - .5), Math.round(cy + Math.sin(a) * r - .5), st]); } };
  add({ g: G, small: true, title: 'Mitosis', cols, rows, loop: LOOP, speed: 0.5,
    why: 'A cell divides. Its DNA bunches up into chromosomes, they line up across the middle, and fibres pull each one apart into two copies. Then the cell pinches in two, and one of the daughters grows up to do it again.',
    frame(t) {
      const f = [];
      // phases
      const pro = seg(t, 2200, 4200), meta = easeIO2(seg(t, 4200, 5800)), ana = easeIO2(seg(t, 7000, 9000)), telo = easeIO2(seg(t, 8600, 10800)), again = easeIO2(seg(t, 12000, 14600));
      const sep = SEP * (0.45 * ana + 0.55 * telo);
      // the cell bodies (left daughter slides away at the end; the right one moves to the middle and grows)
      const L = [CX - sep - again * 40, CY], Rr = [CX + sep - again * SEP, CY], wR = 1 + again;
      membrane(f, again > 0 ? [[L[0], L[1], 1], [Rr[0], Rr[1], wR]] : [[L[0], L[1], 1], [Rr[0], Rr[1], 1]]);
      // nuclear envelopes: the mother's dissolves in prophase; the daughters' re-form in telophase
      const env = 1 - seg(t, 3400, 4200), denv = seg(t, 9600, 10600);
      if (env > 0 && t < 5000) ring(f, CX, CY, 6, 'm');
      if (denv > 0) { ring(f, L[0], L[1], 4 + 2 * 0, 'm'); ring(f, Rr[0], Rr[1], 4 + 2 * again, 'm'); }
      // centrosomes: beside the nucleus, then off to the poles
      const pole = 10 + sep * 0.6, reach = SEP - 1.5;  // centrosome distance; how far chromatids travel
      const cA = [lerp(CX - 1, CX - pole, seg(t, 2400, 4600)), lerp(CY - 7.5, CY, seg(t, 2400, 4600))], cB = [lerp(CX + 1, CX + pole, seg(t, 2400, 4600)), lerp(CY - 7.5, CY, seg(t, 2400, 4600))];
      if (t > 11000) { cA[0] = L[0] - 5; cA[1] = CY - 6; cB[0] = Rr[0] - 1 - again; cB[1] = CY - 6 - 1.5 * again; }
      // chromatin and chromosomes: 40 dots, 4 chromosomes x 2 chromatids x 5
      for (let k = 0; k < 40; k++) {
        const c = k / 10 | 0, side = (k % 10) < 5 ? -1 : 1, j = k % 5, [ox, oy] = CHR[j];
        const cell = [side < 0 ? ox : 1 - ox, oy];  // the right chromatid is the mirror image
        // resting place in the mother's nucleus, gently jiggling
        const jig = [Math.sin(t / 600 + k) * .4, Math.cos(t / 700 + k * 1.3) * .4];
        let x = CX + rest[k][0] * 5 + jig[0], y = CY + rest[k][1] * 5 + jig[1];
        if (t > 2200) {
          // condense into a chromosome somewhere in the nucleus, then move onto the plate
          const px = lerp(PRO[c][0], 0, meta), py = lerp(PRO[c][1], plate[c], meta);
          const cx = CX + px + cell[0] - .5, cy = CY + py + cell[1];
          x = lerp(x, cx, pro); y = lerp(y, cy, pro);
          // anaphase: sisters pulled to opposite poles, centromere first (the arms trail behind)
          if (ana > 0) { const pull = ana * reach * side, lag = Math.abs(cell[1]) * 0.35 * Math.sin(ana * Math.PI); x += pull - lag * side; y = lerp(y, CY + plate[c] * 0.55 + cell[1] * 0.8, ana); }
          // telophase: decondense into the daughter nucleus
          if (denv > 0) { const D = side < 0 ? L : Rr; x = lerp(x, D[0] + rest[k][0] * 3.2, denv); y = lerp(y, D[1] + rest[k][1] * 3.2, denv); }
        }
        // and again: the left daughter's chromatin leaves with it; the right daughter's copies itself
        if (again > 0) {
          if (side < 0) { const tw = k + 5; const keep = again < 0.5 + hr(k * 9.1) * 0.4; if (keep) { x -= again * 40; } else { x = CX + rest[k][0] * 5 + jig[0]; y = CY + rest[k][1] * 5 + jig[1]; } }
          else { x = lerp(x, CX + rest[k][0] * 5 + jig[0], again); y = lerp(y, CY + rest[k][1] * 5 + jig[1], again); }
        }
        f.push([Math.round(x), Math.round(y), 'o']);
      }
      // spindle fibres from each pole to each centromere, metaphase through anaphase
      if (t > 4400 && t < 9400) for (let c = 0; c < 4; c++) for (const side of [-1, 1]) {
        const P = side < 0 ? cA : cB, cy = CY + lerp(plate[c], plate[c] * 0.55, ana), cx = CX + side * (0.5 + ana * reach);
        const n = 9; for (let q = 1; q < n; q++) { const u = q / n; if (q % 2) f.push([Math.round(lerp(P[0], cx, u)), Math.round(lerp(P[1], cy, u)), 's']); }
      }
      for (const C of [cA, cB]) f.push([Math.round(C[0]), Math.round(C[1]), 'i']);
      return first(clip(f, cols, rows));
    } });
}

})();
