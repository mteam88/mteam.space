// waves, sound and light (Dec 10 board, round 4)
(() => {
setName('waves');
const G = 'Waves, sound and light';
const TAU = Math.PI * 2;

/* ---------- local helpers ---------- */
// every tile goes through here: t is clamped at 0, cells are kept inside the picture, one entry per cell (last style wins)
const add = d => def(Object.assign({}, d, { frame: t => {
  const m = new Map();
  for (const c of d.frame(Math.max(0, t))) { const x = c[0], y = c[1]; if (x >= 0 && y >= 0 && x < d.cols && y < d.rows) m.set(y * 4096 + x, c); }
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
// a curve y = fy(x) for every column x0..x1, joined so steep parts stay solid
function curve(f, x0, x1, fy, st) { let py = Math.round(fy(x0)); for (let x = x0; x <= x1; x++) { const y = Math.round(fy(x)); line(f, x - 1 < x0 ? x : x - 1, x - 1 < x0 ? y : py, x, y, st); py = y; } return f; }
// a circle outline
function ring(f, cx, cy, r, st) { const n = Math.max(6, Math.ceil(TAU * r * 1.3)); for (let k = 0; k < n; k++) f.push([Math.round(cx + r * Math.cos(TAU * k / n)), Math.round(cy + r * Math.sin(TAU * k / n)), st]); return f; }
function disc(f, cx, cy, r2, st) { cx = Math.round(cx); cy = Math.round(cy); const r = Math.ceil(Math.sqrt(r2)); for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r2) f.push([cx + x, cy + y, st]); return f; }
// a ball: a ring plus a highlight (a ring hands its dots to the next cell over, so it stays crisp while moving)
function ball(f, bx, by, st) { bx = Math.round(bx); by = Math.round(by); for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) { const r = x * x + y * y; if (r <= 10 && r > 2) f.push([bx + x, by + y, st]); } f.push([bx - 1, by - 1, st]); return f; }
const easeIO2 = k => k < .5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k);


/* 1 ─ THE UNIT CIRCLE UNROLLED: a point goes round, its height is the sine */
{
  const cols = 60, rows = 21, cx = 9, cy = 10, R = 7, x0 = 18, P = 3600, lam = TAU * R;
  add({ g: G, title: 'Where sine comes from', small: true, cols, rows, intro: 0, loop: 2 * P, speed: 0.35,
    why: 'A point goes round a circle; its height, carried across, is the sine wave. One trip round the circle is exactly one wavelength, because the wave is the circle unrolled.',
    frame(t) {
      const f = [], th = TAU * t / P, px = cx + R * Math.cos(th), py = cy - R * Math.sin(th);
      for (let x = cx - R - 2; x < cols; x += 2) f.push([x, cy, 'd']);
      ring(f, cx, cy, R, 's');
      line(f, cx, cy, px, py, 'm');
      // the height: from the axis up to the point
      line(f, px, cy, px, py, 'o');
      // carried across, dotted
      for (let x = Math.round(px) + 2; x < x0; x += 2) f.push([x, Math.round(py), 'm']);
      curve(f, x0, cols - 1, x => cy - R * Math.sin(th - (x - x0) * TAU / lam), 'i');
      line(f, x0, cy, x0, py, 'o');
      disc(f, px, py, 2, 'o');
      return f;
    } });
}


/* 2 ─ SQUARE WAVE FROM SINES: odd harmonics drop in one at a time; the corners never stop ringing (Gibbs) */
{
  const cols = 100, rows = 58, yT = 14, yS = 43, A = 10, per = 64, N = 7, STEP = 1500, HOLD = 2000, UNW = 1200;
  const loop = N * STEP + HOLD + UNW;
  const h = (n, x) => A * 4 / Math.PI * Math.sin(TAU * n * (x - 3) / per) / n;
  const S = (m, x) => { let s = 0; for (let j = 0; j < m; j++) s += h(2 * j + 1, x); return s; };
  add({ g: G, title: 'Square wave from sines', cols, rows, intro: 0, loop, speed: 0.35,
    why: 'Sine waves at 1, 3, 5, 7… times the pitch, each a third, a fifth, a seventh as tall, wake up on the top line and drop onto the sum one at a time. They add up to a square wave, except for the little horns at every corner, which never go away (the Gibbs phenomenon).',
    frame(t) {
      const f = [];
      // the target, dotted
      const sq = x => yS - A * Math.sign(Math.sin(TAU * (x - 3) / per));
      for (let x = 1; x < cols - 1; x += 2) f.push([x, Math.round(sq(x)), 'd']);
      for (let k = 0; k < 2; k++) { const xe = Math.round(3 + per / 2 * (2 * k + 1)); for (let y = yS - A; y <= yS + A; y += 2) f.push([xe, y, 'd']); const xs = Math.round(3 + per * (k + 1)); if (xs < cols) for (let y = yS - A; y <= yS + A; y += 2) f.push([xs, y, 'd']); }
      let m, k = 0, drop = 0, lift = 0;
      if (t < N * STEP) { const i = Math.floor(t / STEP), u = t - i * STEP; m = i; lift = easeIO2(seg(u, 0, 500)); drop = easeIO2(seg(u, 700, 1250)); k = 2 * i + 1; if (drop >= 1) { m = i + 1; k = 0; } }
      else m = N;
      const unw = 1 - easeIO2(seg(t, N * STEP + HOLD, loop));
      // the sum so far
      curve(f, 1, cols - 2, x => yS - unw * S(m, x), 'i');
      if (k) {
        // the next harmonic: wakes up on the waiting line, grows, then drops onto the sum and becomes part of it
        curve(f, 1, cols - 2, x => lerp(yT - lift * h(k, x), yS - S(m, x) - h(k, x), drop), 'o');
      } else for (let x = 1; x < cols - 1; x++) f.push([x, yT, 'd']); // the waiting line: the dots the next harmonic is made of
      return f;
    } });
}


/* 3 ─ STANDING WAVES: the first five harmonics of a string; the orange points never move */
{
  const cols = 58, x0 = 4, x1 = 53, L = x1 - x0, A = 4.5, gap = 11, P = 6000;
  const rows = 6 + gap * 4 + 6;
  add({ g: G, title: 'Harmonics', small: true, cols, rows, intro: 0, loop: P, speed: 0.3,
    why: 'One string, plucked five ways. Each harmonic fits one more half-wave between the ends and shakes that many times faster. The orange points, the nodes, never move at all.',
    frame(t) {
      const f = [];
      for (let n = 1; n <= 5; n++) {
        const cy = 6 + gap * (n - 1), c = Math.cos(TAU * n * t / P), env = x => A * Math.sin(Math.PI * n * (x - x0) / L);
        for (let x = x0 + 1; x < x1; x += 2) { const e = env(x); if (Math.abs(e) >= 1) f.push([x, Math.round(cy - e), 'd'], [x, Math.round(cy + e), 'd']); }
        for (let x = x0; x <= x1; x++) f.push([x, Math.round(cy - c * env(x)), 'i']);
        for (const x of [x0 - 1, x1 + 1]) for (let y = cy - 1; y <= cy + 1; y++) f.push([x, y, 'm']);
        for (let j = 1; j < n; j++) f.push([Math.round(x0 + L * j / n), cy, 'o']);
      }
      return f;
    } });
}


/* 4 ─ THE SOUND BARRIER: a source speeds up past the speed of its own sound */
{
  const cols = 110, rows = 52, sx = 74, sy = 26, c = 0.0165, EM = 360, LIFE = 2700;
  const E0 = 500, E1 = 12800, loop = E1 + LIFE + 700;
  // Mach number over time: dawdle, creep up to the barrier, sit on it, punch through
  const Mach = t => t < 3200 ? 0.45 : t < 6400 ? lerp(0.45, 1, easeIO2(seg(t, 3200, 6400))) : t < 7900 ? 1 : t < 10200 ? lerp(1, 1.9, easeIO2(seg(t, 7900, 10200))) : 1.9;
  // where the source is, in still air (cells), sampled every 10ms
  const DT = 10, X = new Float64Array(Math.ceil(loop / DT) + 2); for (let i = 1; i < X.length; i++) X[i] = X[i - 1] + Mach(i * DT) * c * DT;
  const Xat = t => { const i = Math.min(X.length - 2, Math.floor(t / DT)); return lerp(X[i], X[i + 1], t / DT - i); };
  add({ g: G, title: 'The sound barrier', cols, rows, intro: 0, loop, speed: 0.3,
    why: 'Something chirping as it flies right, slowly at first: the rings bunch up ahead of it, which is the Doppler effect. At the speed of sound it catches its own rings and they pile into a wall. Past it, they trail behind as a cone, and the cone is the sonic boom.',
    frame(t) {
      const cnt = new Map(), sty = new Map(), xs = Xat(t);
      for (let te = E0; te <= Math.min(t, E1); te += EM) {
        const age = t - te; if (age > LIFE) continue;
        const r = c * age, ox = sx + Xat(te) - xs, a = age / LIFE, st = a < 0.35 ? 'i' : a < 0.7 ? 's' : 'm';
        const n = Math.max(6, Math.ceil(TAU * r * 1.3)), seen = new Set();
        for (let k = 0; k < n; k++) {
          const x = Math.round(ox + r * Math.cos(TAU * k / n)), y = Math.round(sy + r * Math.sin(TAU * k / n));
          if (x < 0 || y < 0 || x >= cols || y >= rows) continue;
          const key = y * 4096 + x; if (seen.has(key)) continue; seen.add(key);
          cnt.set(key, (cnt.get(key) || 0) + 1); if (!sty.has(key)) sty.set(key, st);
        }
      }
      const f = [];
      for (const [key, n] of cnt) f.push([key % 4096, Math.floor(key / 4096), n >= 3 ? 'o' : sty.get(key)]);
      // the source
      f.push([sx, sy, 'o'], [sx - 1, sy, 'o'], [sx + 1, sy, 'o'], [sx, sy - 1, 'o'], [sx, sy + 1, 'o']);
      return f;
    } });
}


/* 5 ─ OSCILLOSCOPE: two sine waves into X and Y; whole-number ratios draw Lissajous figures */
{
  const cols = 58, rows = 60, X0 = 2, Y0 = 2, W = 53, H = 45, cx = X0 + 27, cy = Y0 + 22.5, AX = 23, AY = 19;
  const RAT = [[1, 1], [1, 2], [2, 3], [3, 4], [3, 5]], HOLD = 4000, MORPH = 900, loop = RAT.length * HOLD, SPIN = 4000;
  const knob = (f, kx, ky, ang) => { ring(f, kx, ky, 3, 'm'); line(f, kx, ky, kx + 2.4 * Math.sin(ang), ky - 2.4 * Math.cos(ang), 'i'); };
  add({ g: G, title: 'Lissajous', small: true, cols, rows, intro: 0, loop, speed: 0.3,
    why: 'An oscilloscope with one sine wave steering the beam sideways and another steering it up and down. When their pitches make a whole-number ratio, 1:2, 2:3, 3:4, the beam closes into a figure, and a slight drift makes it seem to spin.',
    frame(t) {
      const f = [], i = Math.floor(t / HOLD) % RAT.length, u = t % HOLD, a = RAT[i], b = RAT[(i + 1) % RAT.length];
      const k = easeIO2(seg(u, HOLD - MORPH, HOLD)), p = lerp(a[0], b[0], k), q = lerp(a[1], b[1], k), d = TAU * t / SPIN;
      // the screen: bezel, and the graticule's crossings
      for (let x = X0 + 1; x < X0 + W; x++) f.push([x, Y0, 'm'], [x, Y0 + H, 'm']);
      for (let y = Y0 + 1; y < Y0 + H; y++) f.push([X0, y, 'm'], [X0 + W, y, 'm']);
      for (let gx = 2; gx <= 52; gx += 5) for (let gy = 2.5; gy <= 43; gy += 5) f.push([X0 + Math.round(gx), Y0 + Math.round(gy), 'd']);
      // the trace
      let px = null, py = null; const n = 900;
      for (let j = 0; j <= n; j++) { const s = TAU * j / n, x = cx + AX * Math.sin(p * s + d), y = cy - AY * Math.sin(q * s); if (px != null) line(f, px, py, x, y, 'g'); px = x; py = y; }
      // the two frequency knobs, turning as the ratio changes
      knob(f, 14, 53, a[0] * 1.2 + (b[0] - a[0]) * 1.2 * k); knob(f, 44, 53, a[1] * 1.2 + (b[1] - a[1]) * 1.2 * k);
      return f;
    } });
}


/* 6 ─ PHASE SPACE OF A PENDULUM: a blob of pendulums straddling the separatrix smears into a filament, then un-mixes */
{
  const cols = 60, rows = 44, cx = 29.5, cy = 21.5, SX = 58 / TAU, SY = 7.6, UNIT = 380, RUN = 8400, HOLD = 1100;
  const loop = 2 * RUN + 2 * HOLD, DTF = 40, NF = RUN / DTF + 1;
  const E = (th, w) => 1 - Math.cos(th) + w * w / 2; // energy; 2 is the separatrix (just enough to go over the top)
  // a little disc of pendulums sitting across the separatrix: orange ones will swing back, ink ones go over the top
  const P0 = [], B0 = [-0.2, 1.8], BR = 0.5;
  for (let th = -BR; th <= BR; th += 0.042) for (let w = -BR; w <= BR; w += 0.042) if (th * th + w * w <= BR * BR) { const a = B0[0] + th, b = B0[1] + w; P0.push([a, b, E(a, b) < 2 ? 'o' : 'i']); }
  const n = P0.length, TH = new Float32Array(n * NF), W = new Float32Array(n * NF);
  {
    const h = DTF / UNIT / 8, d = (th, w) => [w, -Math.sin(th)];
    P0.forEach(([th, w], i) => {
      for (let fI = 0; fI < NF; fI++) {
        TH[fI * n + i] = th; W[fI * n + i] = w;
        for (let s = 0; s < 8; s++) { const k1 = d(th, w), k2 = d(th + h / 2 * k1[0], w + h / 2 * k1[1]), k3 = d(th + h / 2 * k2[0], w + h / 2 * k2[1]), k4 = d(th + h * k3[0], w + h * k3[1]); th += h / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]); w += h / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]); }
      }
    });
  }
  // the map: the separatrix (the cat's eye) and two smaller swings, dotted
  const bg = [];
  for (const [En, st, stp] of [[2, 'm', 1], [1.1, 'd', 2], [0.35, 'd', 2]]) for (let x = 0; x < cols; x += stp) { const th = (x - cx) / SX, q = 2 * (En - 1 + Math.cos(th)); if (q < 0) continue; const w = Math.sqrt(q); bg.push([x, Math.round(cy - w * SY), st], [x, Math.round(cy + w * SY), st]); }
  add({ g: G, title: 'Phase space', small: true, cols, rows, intro: 0, loop, speed: 0.35,
    why: 'Every dot is a pendulum: across is its angle, up is how fast it\'s turning. They start as one tight blob on the edge of the cat\'s eye. The orange ones swing back and forth; the ink ones have just enough to go over the top. Each takes its own time, so the blob smears into a thread. Then time runs backwards and it un-mixes.',
    frame(t) {
      const f = [...bg], s = t < HOLD ? 0 : t < HOLD + RUN ? t - HOLD : t < 2 * HOLD + RUN ? RUN : loop - t;
      const fI = Math.min(NF - 1, Math.round(s / DTF));
      for (let i = 0; i < n; i++) {
        let th = TH[fI * n + i]; th = ((th + Math.PI) % TAU + TAU) % TAU - Math.PI;
        f.push([Math.round(cx + th * SX), Math.round(cy - W[fI * n + i] * SY), P0[i][2]]);
      }
      return f;
    } });
}


/* 7 ─ COUPLED PENDULUMS: a weak spring between them, and the swing walks back and forth */
{
  const cols = 56, rows = 46, top = 3, L = 27, pa = 18, pb = 38, sp = 11, A = 0.33, T = 14000, NS = 15;
  // small-angle normal modes: θa = A cos(Δt) cos(ω̄t), θb = A sin(Δt) sin(ω̄t); NS odd so the loop closes
  const D = Math.PI / T, Wb = NS * D;
  add({ g: G, title: 'Coupled pendulums', small: true, cols, rows, intro: 0, loop: T, speed: 0.4,
    why: 'Two identical pendulums joined by a weak spring. Start one swinging and, swing by swing, the spring hands its energy to the other one, which takes over, and then hands it all back. The orange bars are each one\'s share.',
    frame(t) {
      const f = [], ta = A * Math.cos(D * t) * Math.cos(Wb * t), tb = A * Math.sin(D * t) * Math.sin(Wb * t);
      for (let x = 8; x <= 48; x++) f.push([x, top - 1, 'm']);
      const pts = [];
      for (const [px, th] of [[pa, ta], [pb, tb]]) {
        const bx = px + L * Math.sin(th), by = top + L * Math.cos(th);
        line(f, px, top, px + (L - 4) * Math.sin(th), top + (L - 4) * Math.cos(th), 'm');
        ball(f, bx, by, 'i'); pts.push([px + sp * Math.sin(th), top + sp * Math.cos(th)]);
      }
      // the spring: a zigzag between the rods
      const [[ax, ay], [bx, by]] = pts, nz = 7;
      let qx = ax + 1, qy = ay; for (let j = 1; j <= nz; j++) { const k = j / nz, x = lerp(ax + 1, bx - 1, k), y = lerp(ay, by, k) + (j < nz ? (j % 2 ? -1.4 : 1.4) : 0); line(f, qx, qy, x, y, 's'); qx = x; qy = y; }
      // each one's energy
      const ea = Math.cos(D * t) ** 2, eb = 1 - ea, bw = 14;
      for (const [px, e] of [[pa, ea], [pb, eb]]) { const w = Math.round(e * bw); for (let j = 0; j < bw; j += 1) if (j < w) f.push([px - (bw >> 1) + j, rows - 3, 'o']); f.push([px - (bw >> 1) - 1, rows - 3, 'd'], [px + (bw >> 1), rows - 3, 'd']); }
      return f;
    } });
}


/* 8 ─ METRONOMES: started at random, on a board that can roll, they fall into step */
{
  const cols = 108, rows = 44, N = 9, gap = 11, x0 = 10, base = 34, Pm = 1150, A = 0.5;
  const rnd = mulberry(7);
  const om = [], start = [], order = [...Array(N).keys()];
  for (let i = 0; i < N; i++) om.push(TAU / Pm * (1 + 0.05 * (rnd() - 0.5)));
  for (let i = N - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  order.forEach((m, k) => start[m] = 400 + k * 330 + rnd() * 200);
  const RUN = 16500, STOP = RUN, loop = STOP + N * 140 + 900, DT = 10, K = 0.0001;
  // Kuramoto: each started metronome is nudged toward the others through the board
  const NF = Math.ceil(loop / DT) + 1, PH = new Float32Array(NF * N);
  { const ph = new Float64Array(N); for (let s = 0; s < NF; s++) { const t = s * DT; for (let i = 0; i < N; i++) PH[s * N + i] = ph[i]; const d = new Float64Array(N); for (let i = 0; i < N; i++) { if (t < start[i]) continue; let c = 0, m = 0; for (let j = 0; j < N; j++) if (j !== i && t >= start[j]) { c += Math.sin(ph[j] - ph[i]); m++; } d[i] = om[i] + (m ? K * c / m * N / 2 : 0); } for (let i = 0; i < N; i++) ph[i] += d[i] * DT; } }
  const ang = (i, t) => { if (t < start[i]) return 0; const s = Math.min(NF - 1, Math.floor(t / DT)), stop = STOP + i * 140, amp = A * (1 - seg(t, stop, stop + 260)) * seg(t, start[i], start[i] + 120); return amp * Math.sin(PH[s * N + i]); };
  add({ g: G, title: 'Metronomes', cols, rows, intro: 0, loop, speed: 0.4,
    why: 'Nine metronomes started at random on a board resting on two cans. Each swing shoves the board a little, and the board shoves back on every metronome, so within seconds they are all ticking together. Watch the board start to sway as they line up.',
    frame(t) {
      const f = [];
      let sum = 0, on = 0; for (let i = 0; i < N; i++) if (t >= start[i]) { sum += Math.sin(ang(i, t) / A * Math.PI / 2); on++; }
      const bx = Math.round(-2.2 * sum / N);
      // the table, the cans (they roll half as far as the board slides), the board
      for (let x = 0; x < cols; x++) f.push([x, rows - 1, 's']);
      for (const cx of [26, 82]) { const ox = cx + Math.round(bx / 2); for (let y = base + 3; y < rows - 1; y++) f.push([ox - 3, y, 'm'], [ox + 3, y, 'm']); for (let x = ox - 2; x <= ox + 2; x++) f.push([x, base + 3, 'm'], [x, rows - 2, 'm']); }
      for (let x = 3; x <= cols - 4; x++) f.push([x + bx, base + 1, 'i'], [x + bx, base + 2, 'm']);
      for (let i = 0; i < N; i++) {
        const mx = x0 + i * gap + bx, th = ang(i, t);
        // the body: a tall trapezoid
        for (let y = 0; y < 13; y++) { const w = 3.5 - y * 0.16; f.push([Math.round(mx - w), base - y, 'm'], [Math.round(mx + w), base - y, 'm']); }
        for (let x = mx - 3; x <= mx + 3; x++) f.push([x, base, 'm']);
        f.push([mx, base - 13, 'm']);
        // the arm pivots low in the body, with its sliding weight
        const py = base - 2, Lr = 15, tx = mx + Lr * Math.sin(th), ty = py - Lr * Math.cos(th);
        line(f, mx, py, tx, ty, 'i');
        const wx = mx + 9 * Math.sin(th), wy = py - 9 * Math.cos(th);
        f.push([Math.round(wx), Math.round(wy), 'o'], [Math.round(wx) + 1, Math.round(wy), 'o'], [Math.round(wx), Math.round(wy) + 1, 'o'], [Math.round(wx) + 1, Math.round(wy) + 1, 'o']);
      }
      return f;
    } });
}


/* 9 ─ PRISM: white light in, a spectrum out (Snell's law, with the glass's spread turned up so it fits in the picture) */
{
  const cols = 104, rows = 54, ccx = 42, ccy = 28, side = 38, SW = 9000;
  const hgt = side * Math.sqrt(3) / 2;
  const Ap = [ccx, ccy - hgt * 2 / 3], Bp = [ccx - side / 2, ccy + hgt / 3], Cp = [ccx + side / 2, ccy + hgt / 3];
  // red bends least, violet most; the band each refractive index lands in
  const BANDS = ['r', 'o', 'y', 'g', 'b', 'p'], N0 = 1.47, N1 = 1.69, NS = 48;
  const hit = (p, d, a, b) => { const ex = b[0] - a[0], ey = b[1] - a[1], den = d[0] * ey - d[1] * ex; if (Math.abs(den) < 1e-9) return null; const s = ((a[0] - p[0]) * ey - (a[1] - p[1]) * ex) / den, u = ((a[0] - p[0]) * d[1] - (a[1] - p[1]) * d[0]) / den; return s > 1e-6 && u >= 0 && u <= 1 ? [p[0] + d[0] * s, p[1] + d[1] * s, s] : null; };
  // Snell's law in vector form: unit direction d through a surface with normal nrm, index ratio r = n1/n2
  const refr = (d, nrm, r) => { let c = -(d[0] * nrm[0] + d[1] * nrm[1]), n = nrm; if (c < 0) { n = [-nrm[0], -nrm[1]]; c = -c; } const k = 1 - r * r * (1 - c * c); if (k < 0) return null; const m = r * c - Math.sqrt(k); return [r * d[0] + m * n[0], r * d[1] + m * n[1]]; };
  const norm = (a, b) => { const ex = b[0] - a[0], ey = b[1] - a[1], l = Math.hypot(ex, ey); return [ey / l, -ex / l]; };
  const nL = norm(Bp, Ap), nR = norm(Ap, Cp);
  const outline = []; for (const [a, b] of [[Ap, Bp], [Bp, Cp], [Cp, Ap]]) line(outline, a[0], a[1], b[0], b[1], 'i');
  const ray = (f, p, d, len, st) => { for (let s = 0; s <= len; s += 0.5) f.push([Math.round(p[0] + d[0] * s), Math.round(p[1] + d[1] * s), st]); };
  add({ g: G, title: 'Prism', cols, rows, intro: 0, loop: SW, speed: 0.4,
    why: 'White light bends going into glass and again coming out, and violet bends more than red, so colours that were mixed together come apart. Real Snell\'s law, with the glass\'s spread turned up about ten times so the fan fits in the picture. The beam rocks slowly so you can watch the fan follow.',
    frame(t) {
      const f = [], tilt = 0.3 + 0.05 * Math.sin(TAU * t / SW);
      const d0 = [Math.cos(tilt), -Math.sin(tilt)], aim = [lerp(Bp[0], Ap[0], 0.48), lerp(Bp[1], Ap[1], 0.48)], src = [aim[0] - d0[0] * 90, aim[1] - d0[1] * 90];
      const h0 = hit(src, d0, Bp, Ap);
      if (h0) {
        ray(f, src, d0, h0[2], 'i');
        for (let k = 0; k < NS; k++) {
          const n = lerp(N0, N1, (k + 0.5) / NS), st = BANDS[Math.floor(k * BANDS.length / NS)];
          const d1 = refr(d0, nL, 1 / n); if (!d1) continue; const h1 = hit([h0[0], h0[1]], d1, Ap, Cp); if (!h1) continue;
          const d2 = refr(d1, nR, n); if (!d2) continue;
          if (k % 8 === 0) ray(f, [h0[0], h0[1]], d1, h1[2], 's');
          ray(f, [h1[0], h1[1]], d2, 140, st);
        }
      }
      for (const c of outline) f.push(c);
      return f;
    } });
}


})();
