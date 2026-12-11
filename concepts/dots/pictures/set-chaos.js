// chaos, after 2swap: pendulums, three bodies, strange attractors (Dec 9 board, round 3)
(() => {
setName('chaos');
const G = 'Chaos, after 2swap';

/* ---------- local helpers ---------- */
// a 1-cell line (Bresenham)
function line(f, x0, y0, x1, y1, st) {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy;
  for (;;) { f.push([x0, y0, st]); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
  return f;
}
// a filled disc; r2 is the squared radius (2 gives a plus-ish 3x3, 5 a round 5-wide)
function disc(f, cx, cy, r2, st) {
  cx = Math.round(cx); cy = Math.round(cy); const r = Math.ceil(Math.sqrt(r2));
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r2) f.push([cx + x, cy + y, st]);
  return f;
}
// drop repeated cells, keeping the last style (the engine sizes the pile by the raw count, so stacks would bloat it)
function uniq(f) { const m = new Map(); for (const c of f) m.set(c[1] * 4096 + c[0], c); return [...m.values()]; }

/* ---------- the double pendulum: two equal unit masses on unit rods, g = 9.81, RK4 ---------- */
const GRAV = 9.81;
function dpDeriv(a, b, w1, w2, o) {
  const sa = Math.sin(a), ca = Math.cos(a), sb = Math.sin(b), cb = Math.cos(b);
  const sd = sa * cb - ca * sb, cd = ca * cb + sa * sb, den = 4 - 2 * cd * cd; // = 3 - cos 2(a-b)
  o[0] = w1; o[1] = w2;
  o[2] = (-3 * GRAV * sa - GRAV * (sd * cb - cd * sb) - 2 * sd * (w2 * w2 + w1 * w1 * cd)) / den;
  o[3] = (2 * sd * (2 * w1 * w1 + 2 * GRAV * ca + w2 * w2 * cd)) / den;
}
const K1 = [0, 0, 0, 0], K2 = [0, 0, 0, 0], K3 = [0, 0, 0, 0], K4 = [0, 0, 0, 0];
function dpStep(s, h) { // s = [θ1, θ2, ω1, ω2], angles from straight down
  dpDeriv(s[0], s[1], s[2], s[3], K1);
  dpDeriv(s[0] + h / 2 * K1[0], s[1] + h / 2 * K1[1], s[2] + h / 2 * K1[2], s[3] + h / 2 * K1[3], K2);
  dpDeriv(s[0] + h / 2 * K2[0], s[1] + h / 2 * K2[1], s[2] + h / 2 * K2[2], s[3] + h / 2 * K2[3], K3);
  dpDeriv(s[0] + h * K3[0], s[1] + h * K3[1], s[2] + h * K3[2], s[3] + h * K3[3], K4);
  for (let i = 0; i < 4; i++) s[i] += h / 6 * (K1[i] + 2 * K2[i] + 2 * K3[i] + K4[i]);
}
// run one pendulum for `secs`, keeping both angles every 1/rate s
function dpRun(a0, b0, secs, rate, sub) {
  const n = Math.ceil(secs * rate) + 1, A = new Float32Array(n), B = new Float32Array(n), s = [a0, b0, 0, 0], h = 1 / (rate * sub);
  for (let k = 0; k < n; k++) { A[k] = s[0]; B[k] = s[1]; for (let j = 0; j < sub; j++) dpStep(s, h); }
  return { A, B, n, rate };
}
// pendulum drawing: pivot (px,py), rod length L cells; returns joint and tip
const dpPts = (px, py, L, a, b) => { const jx = px + L * Math.sin(a), jy = py + L * Math.cos(a); return [jx, jy, jx + L * Math.sin(b), jy + L * Math.cos(b)]; };


/* 1 ─ A HAIR APART: two double pendulums, one a millionth of a radian off the other */
{
  const RATE = 120, SECS = 22, HOLD = 900, a0 = 2.0, b0 = 2.4;
  const P1 = dpRun(a0, b0, SECS, RATE, 5), P2 = dpRun(a0 + 1e-6, b0, SECS, RATE, 5);
  const cx = 42, cy = 41, L = 19, TRAIL = 1.1; // seconds of tip trail
  const simAt = t => Math.max(0, (t - HOLD) / 1000);
  def({ g: G, title: 'A hair apart', cols: 84, rows: 83, intro: 0, loop: 21000, speed: 0.25,
    why: 'Two double pendulums, released a millionth of a radian apart. For eight seconds they are one pendulum. Then they disagree about everything.',
    frame(t) {
      const f = [], s = simAt(t), k = Math.min(P1.n - 1, Math.floor(s * RATE));
      // the tip's recent path: fresh part in the pendulum's own tone, older part dark
      const trail = (P, fresh) => {
        // a dotted strobe of where the tip has been: one dot per 1/60 s, so fast swings open the dots up
        const m = Math.round(TRAIL * RATE);
        for (let j = Math.max(0, k - m); j < k - 2; j += 2) {
          const [, , x, y] = dpPts(cx, cy, L, P.A[j], P.B[j]), age = (k - j) / m;
          f.push([Math.round(x), Math.round(y), age < 0.3 ? fresh : age < 0.6 ? 's' : 'd']);
        }
      };
      const bob = (P, rod, st) => {
        const [jx, jy, tx, ty] = dpPts(cx, cy, L, P.A[k], P.B[k]);
        line(f, cx, cy, jx, jy, rod); line(f, jx, jy, tx, ty, rod);
        disc(f, jx, jy, 1, st); disc(f, tx, ty, 2, st);
      };
      if (s > 0) { trail(P2, 'o'); trail(P1, 'm'); }
      bob(P2, 'o', 'o'); bob(P1, 'i', 'i');
      disc(f, cx, cy, 1, 'i');
      return f;
    } });
}


/* 2 ─ THE BUTTERFLY: 400 pendulums a hair apart, only their tips drawn */
// 400 pendulums x 11s of RK4 is ~300ms of trig, too slow for page load, so it was run once (node, this exact code)
// and baked into chaos-butterfly.json: every 80ms, each tip (and pendulum #200's elbow, as index 400) at half-cell
// precision. It isn't called at runtime.
function simulateButterfly() {
  const N = 400, RATE = 12.5, SUB = 12, SECS = 11, a0 = 2.3, b0 = 1.6, SPREAD = 2e-2, cx = 28, cy = 28, L = 13;
  const n = Math.ceil(SECS * RATE) + 1, out = new Int8Array(n * (N + 1) * 2);
  for (let i = 0; i < N; i++) {
    const s = [a0 + (i / (N - 1) - 0.5) * SPREAD, b0, 0, 0], h = 1 / (RATE * SUB);
    for (let k = 0; k < n; k++) {
      const [jx, jy, x, y] = dpPts(cx, cy, L, s[0], s[1]), o = (k * (N + 1) + i) * 2;
      out[o] = Math.round(x * 2); out[o + 1] = Math.round(y * 2);
      if (i === N >> 1) { const e = (k * (N + 1) + N) * 2; out[e] = Math.round(jx * 2); out[e + 1] = Math.round(jy * 2); }
      for (let j = 0; j < SUB; j++) dpStep(s, h);
    }
  }
  return { N, n, ms: 1000 / RATE, b64: btoa(String.fromCharCode(...new Uint8Array(out.buffer))) };
}
{
  let B = null; asset('/pictures/chaos-butterfly.json').then(d => { const b = atob(d.b64), u = new Int8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = (b.charCodeAt(i) << 24) >> 24; B = { N: d.N, n: d.n, ms: d.ms, u, band: bands(d.N, u) }; });
  // colour bands split the thread into equal lengths at the moment it is longest and still whole (sim 6.4s), so
  // every colour gets its share of the thread instead of red hogging the part that stretches first
  const bands = (N, u) => { const k = 80, o = k * (N + 1) * 2, cum = [0]; for (let i = 1; i < N; i++) cum.push(cum[i - 1] + Math.hypot(u[o + 2 * i] - u[o + 2 * i - 2], u[o + 2 * i + 1] - u[o + 2 * i - 1]));
    return cum.map(c => HUE[Math.min(HUE.length - 1, Math.floor(c / cum[N - 1] * HUE.length))]); };
  const cx = 28, cy = 28, HOLD = 600, HUE = ['r', 'o', 'y', 'g', 'b', 'p'];
  def({ g: G, title: 'Butterfly', small: true, cols: 56, rows: 56, intro: 0, loop: 11400, speed: 0.3,
    why: 'Four hundred double pendulums, fanned out across about one degree, and only their tips drawn. One dot stretches into a rainbow thread, which folds and folds until it is a cloud.',
    frame(t) {
      const f = []; if (!B) return f;
      const { N, n, ms, u, band } = B, q = clamp((t - HOLD) / ms, 0, n - 1.001), k = Math.floor(q), w = q - k;
      const at = i => { const a = (k * (N + 1) + i) * 2, b = a + (N + 1) * 2; return [Math.round((u[a] + (u[b] - u[a]) * w) / 2), Math.round((u[a + 1] + (u[b + 1] - u[a + 1]) * w) / 2)]; };
      // the middle pendulum's rods, faint, so you can tell what the dots are hanging from
      const rod = q < 75 ? 's' : 'd', [jx, jy] = at(N), [mx, my] = at(N >> 1);
      line(f, cx, cy, jx, jy, rod); line(f, jx, jy, mx, my, rod);
      // neighbours that are still close are joined, so the family reads as one thread while it holds together
      let px = 0, py = 0;
      for (let i = 0; i < N; i++) {
        const st = band[i], [x, y] = at(i);
        if (i && Math.abs(px - x) + Math.abs(py - y) <= 5) line(f, px, py, x, y, st);
        f.push([x, y, st]); px = x; py = y;
      }
      disc(f, cx, cy, 0, 'm');
      return uniq(f);
    } });
}


/* 3 ─ LOCKSTEP: a wall of twenty pendulums, each started a little less exactly than the last */
{
  const NX = 5, NY = 4, N = NX * NY, BOX = 22, L = 5, RATE = 50, SUB = 8, SECS = 15, HOLD = 1000, a0 = 2.0, b0 = 2.4;
  // pendulum k is off by 10^-(2.5 + 7.5k/19) radians: the first breaks ranks early, the last holds out longest
  const runs = []; for (let k = 0; k < N; k++) runs.push(dpRun(a0 + Math.pow(10, -(2.5 + 7.5 * k / (N - 1))), b0, SECS, RATE, SUB));
  const ref = dpRun(a0, b0, SECS, RATE, SUB);
  // the moment each one leaves the pack for good (its tip more than a fifth of a rod from the exact pendulum)
  const gone = runs.map(P => { for (let j = 0; j < P.n; j++) { const a = dpPts(0, 0, 1, P.A[j], P.B[j]), b = dpPts(0, 0, 1, ref.A[j], ref.B[j]); if (Math.hypot(a[2] - b[2], a[3] - b[3]) > 0.2) return j; } return 1e9; });
  def({ g: G, title: 'Lockstep', cols: NX * BOX, rows: NY * BOX, intro: 0, loop: HOLD + SECS * 1000 + 600, speed: 0.4,
    why: 'Twenty identical pendulums, each released a little more exactly than the one before it. They swing as one, then break ranks one at a time, in order.',
    frame(t) {
      const f = [], j = clamp(Math.floor((t - HOLD) * RATE / 1000), 0, runs[0].n - 1);
      for (let k = 0; k < N; k++) {
        const P = runs[k], px = (k % NX) * BOX + BOX / 2, py = Math.floor(k / NX) * BOX + BOX / 2, out = j >= gone[k];
        const [jx, jy, x, y] = dpPts(px, py, L, P.A[j], P.B[j]);
        line(f, px, py, jx, jy, 'm'); line(f, jx, jy, x, y, 'm');
        disc(f, x, y, 1, out ? 'o' : 'i');
      }
      return f;
    } });
}


/* 4 ─ FIGURE EIGHT: three equal stars chasing each other round one orbit (Moore 1993; Chenciner & Montgomery 2000) */
{
  const T8 = 6.32591398, SAMP = 600, HOLD = 0;
  const M3 = [0, 0, 0, 0, 0, 0], V3 = [0, 0, 0, 0, 0, 0];
  const p = [0.97000436, -0.24308753, -0.97000436, 0.24308753, 0, 0], vz = [-0.93240737, -0.86473146];
  const v = [-vz[0] / 2, -vz[1] / 2, -vz[0] / 2, -vz[1] / 2, vz[0], vz[1]];
  const acc3 = (q, a, m) => { a.fill(0); for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) { const dx = q[2 * j] - q[2 * i], dy = q[2 * j + 1] - q[2 * i + 1], r2 = dx * dx + dy * dy, k = 1 / (r2 * Math.sqrt(r2)); a[2 * i] += m[j] * dx * k; a[2 * i + 1] += m[j] * dy * k; a[2 * j] -= m[i] * dx * k; a[2 * j + 1] -= m[i] * dy * k; } };
  // body 0's path over one period; the other two run the same path T/3 and 2T/3 behind
  const PX = new Float32Array(SAMP), PY = new Float32Array(SAMP), a = new Array(6).fill(0), SUBS = 40, h = T8 / SAMP / SUBS;
  for (let s = 0; s < SAMP; s++) { PX[s] = p[0]; PY[s] = p[1]; for (let r = 0; r < SUBS; r++) { acc3(p, a, [1, 1, 1]); for (let i = 0; i < 6; i++) { v[i] += h / 2 * a[i]; } for (let i = 0; i < 6; i++) p[i] += h * v[i]; acc3(p, a, [1, 1, 1]); for (let i = 0; i < 6; i++) v[i] += h / 2 * a[i]; } }
  const W = 60, H = 24, S = 26.5, LOOP = 6000, TR = 0.3; // trail: a third of the orbit
  const at = (u, ox) => { const s = ((Math.floor(u * SAMP) % SAMP) + SAMP) % SAMP; return [W / 2 + PX[s] * S, H / 2 - PY[s] * S]; };
  def({ g: G, title: 'Figure eight', small: true, cols: W, rows: H, intro: 0, loop: LOOP, speed: 0.4,
    why: 'Three equal stars, no sun. Started just so, they chase each other round one figure eight forever: a real solution to the three-body problem, found in 1993.',
    frame(t) {
      const f = [], u = t / LOOP;
      for (let b = 0; b < 3; b++) {
        const ub = u + b / 3;
        for (let k = 34; k >= 1; k--) { const [x, y] = at(ub - k * TR / 34); f.push([Math.round(x), Math.round(y), k < 12 ? 'm' : k < 24 ? 's' : 'd']); }
      }
      for (let b = 0; b < 3; b++) { const [x, y] = at(u + b / 3); disc(f, x, y, 2, 'i'); }
      return f;
    } });
}


/* 5 ─ THE PYTHAGOREAN PROBLEM: masses 3, 4, 5 at rest on a 3-4-5 triangle (Burrau, 1913) */
{
  const M = [3, 4, 5], END = 72, FPS = 25, PLAY = 3.6; // sim units per second of playback
  const n = Math.ceil(END / PLAY * FPS) + 1, X = new Float32Array(n * 6);
  {
    let p = Float64Array.from([1, 3, -2, -1, 1, -1]), v = new Float64Array(6), t = 0, next = 0, fr = 0;
    const a1 = new Float64Array(6), a2 = new Float64Array(6), a3 = new Float64Array(6), a4 = new Float64Array(6), q = new Float64Array(6), v2 = new Float64Array(6), v3 = new Float64Array(6), v4 = new Float64Array(6);
    const acc = (p, a) => { a.fill(0); for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) { const dx = p[2 * j] - p[2 * i], dy = p[2 * j + 1] - p[2 * i + 1], r2 = dx * dx + dy * dy, k = 1 / (r2 * Math.sqrt(r2)); a[2 * i] += M[j] * dx * k; a[2 * i + 1] += M[j] * dy * k; a[2 * j] -= M[i] * dx * k; a[2 * j + 1] -= M[i] * dy * k; } };
    while (fr < n) {
      while (fr < n && next <= t) { X.set(p, fr * 6); fr++; next = fr * PLAY / FPS; }
      // RK4, with a step that shrinks as the closest pair gets closer (h ∝ r^1.5, a fixed slice of the orbit)
      let rmin = 1e9; for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) { const dx = p[2 * j] - p[2 * i], dy = p[2 * j + 1] - p[2 * i + 1]; rmin = Math.min(rmin, dx * dx + dy * dy); }
      const h = 0.001 * Math.pow(rmin, 0.75); // rmin is squared here
      acc(p, a1);
      for (let k = 0; k < 6; k++) { q[k] = p[k] + h / 2 * v[k]; v2[k] = v[k] + h / 2 * a1[k]; } acc(q, a2);
      for (let k = 0; k < 6; k++) { q[k] = p[k] + h / 2 * v2[k]; v3[k] = v[k] + h / 2 * a2[k]; } acc(q, a3);
      for (let k = 0; k < 6; k++) { q[k] = p[k] + h * v3[k]; v4[k] = v[k] + h * a3[k]; } acc(q, a4);
      for (let k = 0; k < 6; k++) { p[k] += h / 6 * (v[k] + 2 * v2[k] + 2 * v3[k] + v4[k]); v[k] += h / 6 * (a1[k] + 2 * a2[k] + 2 * a3[k] + a4[k]); }
      t += h;
    }
  }
  const W = 70, H = 74, S = 8.5, OX = 35, OY = 30, HOLD = 1400, TAIL = 22; // tail in frames
  const sx = x => OX + x * S, sy = y => OY - y * S;
  const R2 = [2, 4, 5], ST = ['o', 'i', 'i'], TR = [['o', 'r', 'd'], ['m', 's', 'd'], ['m', 's', 'd']];
  def({ g: G, title: 'Three, four, five', cols: W, rows: H, intro: 0, loop: HOLD + n * 40 + 300, speed: 0.3,
    why: 'Stars of mass 3, 4 and 5 let go from rest at the corners of a 3-4-5 triangle. They tangle for a long time, then the two heaviest pair off and the lightest is flung out.',
    frame(t) {
      const f = [], k = clamp(Math.floor((t - HOLD) / 40), 0, n - 1);
      if (t < HOLD) { line(f, sx(1), sy(3), sx(-2), sy(-1), 'd'); line(f, sx(-2), sy(-1), sx(1), sy(-1), 'd'); line(f, sx(1), sy(-1), sx(1), sy(3), 'd'); }
      for (let b = 0; b < 3; b++) for (let j = Math.max(0, k - TAIL); j < k; j++) {
        const age = (k - j) / TAIL, tr = TR[b];
        f.push([Math.round(sx(X[j * 6 + 2 * b])), Math.round(sy(X[j * 6 + 2 * b + 1])), age < 0.3 ? tr[0] : age < 0.6 ? tr[1] : tr[2]]);
      }
      for (let b = 0; b < 3; b++) disc(f, sx(X[k * 6 + 2 * b]), sy(X[k * 6 + 2 * b + 1]), R2[b], ST[b]);
      return f;
    } });
}


/* 6 ─ LORENZ: the strange attractor, turning slowly, traced by one point */
{
  const SG = 10, RH = 28, BT = 8 / 3, DT = 0.004;
  const lz = (x, y, z, o) => { o[0] = SG * (y - x); o[1] = x * (RH - z) - y; o[2] = x * y - BT * z; };
  const NS = 60000, LX = new Float32Array(NS), LY = new Float32Array(NS), LZ = new Float32Array(NS);
  { let x = 1, y = 1, z = 1; const k1 = [0, 0, 0], k2 = [0, 0, 0], k3 = [0, 0, 0], k4 = [0, 0, 0];
    for (let i = -2000; i < NS; i++) {
      lz(x, y, z, k1); lz(x + DT / 2 * k1[0], y + DT / 2 * k1[1], z + DT / 2 * k1[2], k2); lz(x + DT / 2 * k2[0], y + DT / 2 * k2[1], z + DT / 2 * k2[2], k3); lz(x + DT * k3[0], y + DT * k3[1], z + DT * k3[2], k4);
      x += DT / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]); y += DT / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]); z += DT / 6 * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]);
      if (i >= 0) { LX[i] = x; LY[i] = y; LZ[i] = z; }
    } }
  // find a stretch that ends almost where it began, so the loop has no visible seam
  const SPAN = 24 / DT * 0.75, TAILN = 1500; // ~18 time units per loop, tail ~3.6 units
  let best = 1e9, i0 = TAILN; for (let i = TAILN; i + SPAN * 1.15 < NS; i += 25) for (let D = SPAN * 0.85; D < SPAN * 1.15; D += 25) { const j = i + Math.round(D), d = (LX[i] - LX[j]) ** 2 + (LY[i] - LY[j]) ** 2 + (LZ[i] - LZ[j]) ** 2; if (d < best) { best = d; i0 = i; } }
  let i1 = i0, bd = 1e9; for (let D = SPAN * 0.85; D < SPAN * 1.15; D++) { const j = i0 + Math.round(D), d = (LX[i0] - LX[j]) ** 2 + (LY[i0] - LY[j]) ** 2 + (LZ[i0] - LZ[j]) ** 2; if (d < bd) { bd = d; i1 = j; } }
  const LOOP = 24000, W = 58, H = 52;
  def({ g: G, title: 'Strange attractor', small: true, cols: W, rows: H, intro: 0, loop: LOOP, speed: 0.4,
    why: 'Three simple equations Edward Lorenz wrote for weather in 1963. One point traces them forever and never repeats, but it never leaves the butterfly.',
    frame(t) {
      const f = [], u = t / LOOP, cur = Math.round(i0 + u * (i1 - i0)), ang = u * Math.PI * 2, ca = Math.cos(ang), sa = Math.sin(ang);
      const proj = i => [W / 2 + (LX[i] * ca + LY[i] * sa) * 1.05, H - 3 - LZ[i] * 0.98, -LX[i] * sa + LY[i] * ca];
      for (let q = TAILN; q > 0; q -= 8) {
        const [x, y, d] = proj(cur - q), age = q / TAILN;
        f.push([Math.round(x), Math.round(y), age < 0.2 ? 'i' : age < 0.45 ? (d > 0 ? 'm' : 's') : age < 0.75 ? (d > 0 ? 's' : 'd') : 'd']);
      }
      const [x, y] = proj(cur); disc(f, x, y, 1, 'o');
      return f;
    } });
}


/* 7 ─ THREE MAGNETS: a pendulum over three magnets; every dot is one release point, coloured by where it lands */
{
  const MX = [0, 1, 2].map(k => Math.cos(Math.PI / 2 + k * 2 * Math.PI / 3)), MY = [0, 1, 2].map(k => Math.sin(Math.PI / 2 + k * 2 * Math.PI / 3));
  const KS = 0.5, FR = 0.3, HT2 = 0.35 * 0.35, DT = 0.025, SIMT = 24, EVERY = 4; // a frame every 0.1 time units
  const NG = 25, W = 50, H = 50, SP = 2, R = 2.4, S = (NG - 1) * SP / 2 / R; // a 25x25 grid of release points, every other cell
  const N = NG * NG, nf = Math.round(SIMT / DT / EVERY) + 1, FX = new Int8Array(nf * N), FY = new Int8Array(nf * N), END = new Uint8Array(N);
  for (let g = 0; g < N; g++) {
    let x = ((g % NG) - (NG - 1) / 2) * SP / S + 1e-3, y = -(Math.floor(g / NG) - (NG - 1) / 2) * SP / S, vx = 0, vy = 0; // nudged off the dead-centre balance point
    for (let s = 0, fr = 0; fr < nf; s++) {
      if (s % EVERY === 0) { FX[fr * N + g] = Math.round(W / 2 + x * S); FY[fr * N + g] = Math.round(H / 2 - y * S); fr++; }
      let ax = -KS * x - FR * vx, ay = -KS * y - FR * vy;
      for (let m = 0; m < 3; m++) { const dx = MX[m] - x, dy = MY[m] - y, r2 = dx * dx + dy * dy + HT2, k = 1 / (r2 * Math.sqrt(r2)); ax += dx * k; ay += dy * k; }
      vx += ax * DT; vy += ay * DT; x += vx * DT; y += vy * DT; // semi-implicit Euler
    }
    let bm = 0, bd = 1e9; for (let m = 0; m < 3; m++) { const d = (MX[m] - x) ** 2 + (MY[m] - y) ** 2; if (d < bd) { bd = d; bm = m; } } END[g] = bm;
  }
  const C = ['o', 'b', 'g'], HOLD = 2200, PLAY = 7000, REST = 1200, BACK = 1600;
  def({ g: G, title: 'Three magnets', small: true, cols: W, rows: H, intro: 0, loop: HOLD + PLAY + REST + BACK, speed: 0.35,
    why: 'A pendulum swinging over three magnets. Each dot is one place to let it go, coloured by the magnet it will end up on. Let go, and every dot swings home to its colour.',
    frame(t) {
      // hold the map, play it out, rest on the magnets, then rewind
      const u = t < HOLD ? 0 : t < HOLD + PLAY ? (t - HOLD) / PLAY : t < HOLD + PLAY + REST ? 1 : 1 - easeIO(seg(t, HOLD + PLAY + REST, HOLD + PLAY + REST + BACK));
      const k = Math.round(Math.pow(u, 2.2) * (nf - 1)) * N, f = [];
      for (let m = 0; m < 3; m++) disc(f, W / 2 + MX[m] * S, H / 2 - MY[m] * S, 2, C[m]);
      for (let g = 0; g < N; g++) f.push([FX[k + g], FY[k + g], C[END[g]]]);
      return f;
    } });
}

})();
