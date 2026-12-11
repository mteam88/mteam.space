// famous pictures, in dots (Dec 9 board, round 4). Public-domain works only.
(() => {
setName('art');
const G = 'Famous pictures, in dots';

/* ---------- local helpers ---------- */
const TAU = Math.PI * 2;
// a 1-cell line (Bresenham)
function line(f, x0, y0, x1, y1, st) {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy;
  for (;;) { f.push([x0, y0, st]); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
  return f;
}
// a smooth curve through points (Catmull-Rom), plotted one cell at a time; pts is a flat [x, y, x, y...] list
function curve(f, pts, st, tx) {
  tx = tx || (p => p); const n = pts.length / 2, P = k => { k = clamp(k, 0, n - 1); return tx([pts[2 * k], pts[2 * k + 1]]); };
  for (let k = 0; k < n - 1; k++) {
    const [x0, y0] = P(k - 1), [x1, y1] = P(k), [x2, y2] = P(k + 1), [x3, y3] = P(k + 2), m = Math.ceil(Math.hypot(x2 - x1, y2 - y1) * 2) + 1;
    for (let j = 0; j < m; j++) { const u = j / m, u2 = u * u, u3 = u2 * u;
      const x = .5 * (2 * x1 + (-x0 + x2) * u + (2 * x0 - 5 * x1 + 4 * x2 - x3) * u2 + (-x0 + 3 * x1 - 3 * x2 + x3) * u3);
      const y = .5 * (2 * y1 + (-y0 + y2) * u + (2 * y0 - 5 * y1 + 4 * y2 - y3) * u2 + (-y0 + 3 * y1 - 3 * y2 + y3) * u3);
      f.push([Math.round(x), Math.round(y), st]); }
  }
  const [xe, ye] = P(n - 1); f.push([Math.round(xe), Math.round(ye), st]); return f;
}
const poly = (f, pts, st, closed) => { for (let k = 0; k + 1 < pts.length; k++) line(f, pts[k][0], pts[k][1], pts[k + 1][0], pts[k + 1][1], st); if (closed) line(f, pts[pts.length - 1][0], pts[pts.length - 1][1], pts[0][0], pts[0][1], st); return f; };
const inPoly = (pts, x, y) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
// y of a polyline [[x,y]...] (sorted by x) at x
const yAt = (pts, x) => { if (x <= pts[0][0]) return pts[0][1]; for (let k = 1; k < pts.length; k++) if (x <= pts[k][0]) return lerp(pts[k - 1][1], pts[k][1], (x - pts[k - 1][0]) / (pts[k][0] - pts[k - 1][0])); return pts[pts.length - 1][1]; };
// drop repeated cells (first style wins)
const uniq = f => { const s = new Set(), o = []; for (const c of f) { const k = c[0] * 4096 + c[1]; if (!s.has(k)) { s.add(k); o.push(c); } } return o; };
const easeOut = k => 1 - Math.pow(1 - k, 3);
// shimmer: every ~110 ms a fraction of the dots hop one cell and back, so the picture breathes
function breathe(f, t, frac, ms) { const n = Math.floor(t / (ms || 110)); for (const c of f) { const h = hr(c[0] * 31.7 + c[1] * 17.3 + n * 7.77); if (h < frac) { const d = Math.floor(h / frac * 4); c[0] += d === 0 ? 1 : d === 1 ? -1 : 0; c[1] += d === 2 ? 1 : d === 3 ? -1 : 0; } } return uniq(f); }
// datamosh: a few times a loop, a band of rows slides sideways for a beat
function mosh(f, t, loop, k, cols) { for (let e = 0; e < k; e++) { const t0 = (e + hr(e * 5.1 + loop)) / k * loop, d = 160 + hr(e * 2.3) * 200; if (t < t0 || t > t0 + d) continue; const y0 = Math.floor(hr(e * 9.7 + loop) * 60), h = 3 + Math.floor(hr(e * 3.9) * 7), dx = (hr(e * 1.3) < .5 ? -1 : 1) * (3 + Math.floor(hr(e * 4.7) * 6)); for (const c of f) if (c[1] >= y0 && c[1] < y0 + h) c[0] = clamp(c[0] + dx, 0, cols - 1); } return uniq(f); }
function cached(fn, ms) { const c = new Map(); ms = ms || 40; return t => { const k = Math.floor(t / ms); let v = c.get(k); if (!v) { v = fn(k * ms); c.set(k, v); } return v.slice(); }; }


/* ─ THE STARRY NIGHT: Van Gogh, June 1889 ─ */
// art-starry.json: evenly spaced streamlines traced through the direction of his brushstrokes (a structure tensor on
// the Google Art Project scan), each ordered the way its neighbours flow. Dashes of dots travel along them.
let SN = null;
asset('/pictures/art-starry.json').then(d => { SN = d.lines.map((r, j) => { const c = []; for (let k = 0; k < r.p.length; k += 2) c.push([r.p[k], r.p[k + 1]]); return { kind: r.k, c, col: r.c, ms: [100, 120, 150][Math.floor(hr(j * 4.3) * 3)], ph: Math.floor(hr(j * 9.1) * 12) }; }); });
{
  const C = 110, Rw = 87, LOOP = 14400;
  // traced off the painting, in cells
  const CYP = [[16, 87], [15.5, 80], [15.5, 72], [16.5, 64], [17, 56], [17, 45], [17.2, 36], [17.2, 28], [18.5, 31], [20, 33], [21, 24], [21.3, 16], [21.7, 10], [22, 6.5], [22.8, 10], [23.5, 17], [24.3, 24], [25.5, 30], [26.3, 36], [27, 41], [28, 46], [28.7, 50], [29.4, 53], [30.3, 50.6], [31.3, 53.5], [32.5, 54], [33.4, 50.6], [35, 55], [37, 59], [39.4, 62.5], [41.3, 66.3], [42.5, 69.4], [44, 73.8], [45, 78], [46.3, 83], [47.5, 87]];
  const RIDGE = [[0, 62], [5, 60.5], [10, 61.5], [16, 63], [47, 63], [52, 61], [58, 59.5], [65, 58], [72, 57], [78, 55.5], [84, 53], [90, 50], [94, 47], [98, 45], [104, 44], [108, 45.5], [110, 46]];
  const STARS = [[12, 4.5, 3.5], [26, 3.5, 2.2], [38, 4, 2.6], [45.5, 6.5, 2.2], [67, 8, 3.6], [26.5, 15.5, 3.2], [77, 21, 3.4], [36.5, 29, 2.3], [6, 39.5, 1.8], [15, 41.5, 2.6], [39, 46, 4.6]];
  const MOON = [98.5, 15.5];
  // the cypress leans like a flame: the top sways most
  const sway = (y, t) => Math.round(1.1 * Math.sin(t / LOOP * TAU * 4 + y / 9) * Math.pow(1 - y / Rw, 1.3));
  const ring = (f, cx, cy, r, n, rot, st) => { for (let k = 0; k < n; k++) { const a = k / n * TAU; if (((Math.floor((a + rot) / TAU * 6) % 2) + 2) % 2 && (k % 2)) continue; f.push([Math.floor(cx + .5 + Math.cos(a) * r), Math.floor(cy + .5 + Math.sin(a) * r), st]); } };
  def({ g: G, title: 'The Starry Night', cols: C, rows: Rw, intro: 0, loop: LOOP, speed: 0.4,
    why: 'Van Gogh\'s sky, set moving. Every line of dots follows the direction of his actual brushstrokes, read off the painting, so the wind pours into the two great swirls and the cypress flickers upward like a flame. Every dot takes the colour of the paint beneath it.',
    frame: cached(t => {
      if (!SN) return []; const f = [];
      // stars and moon: gold cores inside slowly turning broken halos
      STARS.forEach(([sx, sy, r], j) => { f.push([Math.floor(sx), Math.floor(sy), 'y']); if (r > 3) f.push([Math.floor(sx) + 1, Math.floor(sy), 'y'], [Math.floor(sx), Math.floor(sy) + 1, 'y'], [Math.floor(sx) + 1, Math.floor(sy) + 1, 'y']); ring(f, sx - .5, sy - .5, r, Math.max(8, Math.round(TAU * r)), t / LOOP * TAU * (j % 2 ? 2 : -2), 'y'); });
      for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) { const a = x * x + y * y, b = (x + 2.4) ** 2 + (y + 2.2) ** 2; if (a <= 30 && b > 21) f.push([Math.floor(MOON[0]) + x, Math.floor(MOON[1]) + y, 'y']); }
      ring(f, MOON[0] - .5, MOON[1] - .5, 9, 56, t / LOOP * TAU * 2, 'y');
      // the hills and the sleeping village: rooftops, the church spire, a few lit windows
      for (let x = 0; x < C; x++) if (!inPoly(CYP, x + .5, yAt(RIDGE, x))) f.push([x, Math.round(yAt(RIDGE, x)), 'm']);
      poly(f, [[46, 76], [49, 73], [53, 73], [55, 70], [58, 70], [60, 67], [64, 67], [66, 70], [70, 70], [72, 72], [77, 72], [79, 70], [84, 70], [86, 73], [91, 73], [93, 71], [97, 71], [99, 74], [104, 74]], 's');
      poly(f, [[60, 67], [62, 56], [64, 67]], 'm');
      for (const [x, y] of [[54, 75], [57, 72], [66, 74], [73, 75], [81, 73], [88, 76], [95, 74], [101, 77], [69, 78], [84, 79]]) f.push([x, y, 'y']);
      // the cypress outline
      poly(f, CYP.map(([x, y]) => [x + sway(y, t), y]), 'g');
      // the wind: dashes of eight travelling along every stroke line, each dot the colour of the paint beneath it
      for (const L of SN) {
        const n = Math.floor(t / L.ms) + L.ph, cyp = L.kind === 2;
        for (let k = 0; k < L.c.length; k++) { const q = (((k - n) % 12) + 12) % 12; if (q > 7) continue; const [x, y] = L.c[k]; f.push([cyp ? x + sway(y, t) : x, y, L.col[k]]); }
      }
      return mosh(breathe(uniq(f), t, 0.06), t, LOOP, 3, C);
    }) });
}

/* ─ THE GREAT WAVE OFF KANAGAWA: Hokusai, c. 1831 ─ */
{
  const C = 112, Rw = 70, base = 62, LOOP = 12000, b = Math.log(4) / TAU;
  // one breaking wave. k: 0 = a swell, 1 = fully curled. ox = where the crest stands, S = size
  const wave = (f, ox, S, rise, curl, t, spray) => {
    const h = lerp(4, 30, rise) * S, r0 = lerp(5, 17, rise) * S, cx = ox, cy = base - h, pmax = Math.PI * lerp(1.9, 2.62, curl);
    const R = p => r0 * Math.exp(-b * (p - Math.PI)), at = (p, d) => { const r = R(p) - (d || 0); return [cx + Math.cos(p) * r, cy + Math.sin(p) * r]; };
    // the back of the wave: a long slope up into the crest (cubic Bezier, vertical at the top)
    const P0 = [cx - 46 * S, base], P3 = at(Math.PI), P1 = [cx - 26 * S, base], P2 = [P3[0], cy + 0.55 * (base - cy)];
    const bez = (u, o) => { const w = 1 - u; return [w * w * w * P0[0] + 3 * w * w * u * P1[0] + 3 * w * u * u * P2[0] + u * u * u * P3[0] + o, w * w * w * P0[1] + 3 * w * w * u * P1[1] + 3 * w * u * u * P2[1] + u * u * u * P3[1]]; };
    const pts = (fn, a, z, st, n) => { for (let j = 0; j <= n; j++) { const [x, y] = fn(lerp(a, z, j / n)); f.push([Math.round(x), Math.round(y), st]); } };
    pts(u => bez(u, 0), 0, 1, 'i', 90 * S);
    pts(p => at(p), Math.PI, pmax, 'i', 120 * S);
    // Hokusai's blue bands: two lines inside the outer one, thinning toward the lip
    const th = p => clamp(1 - (p - Math.PI) / (pmax - Math.PI + 0.01), 0, 1);
    for (const [d, frac] of [[2.6, 0.82], [5.2, 0.62]]) {
      pts(u => { const [x, y] = bez(u, d * S); return [x, y]; }, 0.25, 1, 'b', 60 * S);
      pts(p => at(p, d * S * th(p)), Math.PI, Math.PI + (pmax - Math.PI) * frac, 'b', 100 * S);
    }
    // the front face: under the lip, down into the trough
    const tube = at(Math.PI * 2.5 > pmax ? pmax : Math.PI * 2.5, 0);
    pts(u => [lerp(cx + r0 * 0.15, cx + r0 * 1.1, u * u), lerp(cy + R(Math.PI) * 0.35, base, u)], 0, 1, 'i', 30 * S);
    // claws: foam fingers along the lip, each a little hook reaching forward
    for (let p = Math.PI * 1.8; p < pmax + 0.05; p += 0.3 / S) {
      const [x, y] = at(p), nx = Math.cos(p), ny = Math.sin(p), tx = -Math.sin(p), ty = Math.cos(p), L = (2.5 + 2.5 * hr(p * 31) + 3 * seg(p, Math.PI * 2.1, Math.PI * 2.6)) * S * curl;
      for (let j = 1; j <= L; j++) { const u = j / L; f.push([Math.round(x + nx * j * 0.8 + tx * u * u * L * 0.7), Math.round(y + ny * j * 0.8 + ty * u * u * L * 0.7), 'i']); }
    }
    // white flecks of foam on the blue body
    for (let p = Math.PI * 1.15, j = 0; p < Math.PI + (pmax - Math.PI) * 0.7; p += 0.12 / S, j++) if (hr(j * 3.3 + S) < 0.3) { const [x, y] = at(p, 3.9 * S * th(p)); f.push([Math.round(x), Math.round(y), 'i']); }
    return { at, pmax };
  };
  // spray: drops thrown off the lip when it breaks, then falling (precomputed, deterministic)
  const DROPS = []; for (let i = 0; i < 110; i++) DROPS.push({ p: lerp(1.95, 2.8, hr(i * 1.7)) * Math.PI, v: 0.35 + hr(i * 2.9) * 0.55, a: (hr(i * 5.3) - .5) * 1.4, d: hr(i * 8.1) * 500 });
  def({ g: G, title: 'The Great Wave', cols: C, rows: Rw, intro: 0, loop: LOOP, speed: 0.5,
    why: 'Hokusai\'s wave, set going: a swell rises, curls into his clawed lip, throws its spray over a tiny Mount Fuji, and falls. Blue only where he used his famous Prussian blue.',
    frame: cached(t => {
      const f = [];
      const rise = easeIO(seg(t, 0, 5200)) * (1 - easeIO(seg(t, 8600, 11600))), curl = easeIO(seg(t, 2600, 7400)) * (1 - seg(t, 8200, 9400));
      // Fuji: small and still, its snowcap catching the eye
      const fx = 80, fy = base - 12;
      for (let x = -14; x <= 14; x++) { const y = Math.round(fy + Math.abs(x) * 0.85 + (Math.abs(x) > 3 ? 0 : 0)); if (y <= base) f.push([fx + x, y, Math.abs(x) < 6 ? 'i' : 'm']); }
      for (let x = -5; x <= 5; x++) f.push([fx + x, Math.round(fy + Math.abs(x) * 0.85) + 1 + (((x + 6) % 3) ? 1 : 2), 'i']);
      // the sea: a ruffled line, and a little wave in front of Fuji
      for (let x = 0; x < C; x++) f.push([x, Math.round(base + 1.2 * Math.sin(x / 5 - t / 500) + 0.8 * Math.sin(x / 2.3 + t / 700)), 'm']);
      wave(f, 102, 0.42, 0.75 + 0.15 * Math.sin(t / LOOP * TAU * 2), 0.8, t);
      // a boat in the trough, riding the swell
      const by = base - 3 + Math.round(1.2 * Math.sin(t / 900)), bx = 31 + Math.round(2 * rise), tilt = 0.12 * Math.sin(t / 900 + 1);
      for (let x = 0; x < 18; x++) { const y = by + Math.round(-Math.pow((x - 9) / 9, 2) * 3 + (x - 9) * tilt); f.push([bx + x, y, 'i'], [bx + x, y - 1 + (x === 0 || x === 17 ? 0 : 0), x < 2 || x > 15 ? 'i' : 's']); }
      for (let x = 3; x < 16; x += 2) f.push([bx + x, by - 2 + Math.round((x - 9) * tilt) - (x % 4 === 1 ? 1 : 0), 'm']);
      const w = wave(f, 38, 1.18, rise, curl, t);
      // the lip breaks: spray flies out along the curl and falls like snow
      if (t > 7400 && t < 11800) for (const d of DROPS) {
        const s = (t - 7400 - d.d) / 1000; if (s < 0) continue;
        const [x0, y0] = w.at(Math.min(d.p, w.pmax)), tx = -Math.sin(d.p), ty = Math.cos(d.p);
        const x = x0 + (tx * d.v * 0.4 + 0.9 + d.a * 0.5) * 26 * s, y = y0 + (ty * d.v * 0.4 - 0.7 + d.a * 0.2) * 22 * s + 16 * s * s;
        if (y < base - 1) f.push([Math.round(x), Math.round(y), 'i']);
      }
      return mosh(breathe(uniq(f), t, 0.05), t, LOOP, 2, C);
    }) });
}

/* ─ THE CREATION OF ADAM: Michelangelo, Sistine Chapel ceiling, c. 1512 ─ */
// the two hands, traced by eye off the fresco on a 120-column grid (x, y pairs)
{
  const ADAM = [
    [0, 10.3, 5, 9.8, 10, 9.3, 15, 8, 20, 6.4, 23, 5.3, 26, 3.5, 28, 2.6, 31, 2.6, 34, 3.2, 36, 3.6, 38, 4.3, 40, 4.7, 42, 4.9, 44.5, 5.1, 46, 5.6, 47.5, 7, 49, 8.2, 52, 9, 54.5, 9.9, 56, 11.5, 57.5, 13.5, 59, 15.5, 60, 16.8, 59, 17.4, 57.5, 17.2, 56, 16.3, 54.8, 15],
    [54.6, 14.6, 55.3, 16.5, 55.8, 18.5, 56, 20.2, 55.3, 21, 54.2, 21, 53.2, 20.3, 52.3, 18.5, 51.5, 17, 50.5, 15.8, 49.5, 15],
    [49, 15, 49.5, 17, 49.5, 19.5, 48.8, 20.8, 47.5, 21.2, 46.3, 20.6, 45.2, 19.8],
    [45.2, 19.8, 44.8, 21.3, 45.6, 22.2, 46.3, 21.4],
    [44.8, 20, 43.5, 19.2, 42, 18, 40.5, 17.2, 38.5, 16.5, 36.5, 15.7, 34, 14.5, 31, 12.4, 29, 13.6, 27, 16, 25, 17.5, 22, 19, 20, 20.2, 15, 23.3, 10, 26.3, 5, 29, 1, 30.8]];
  const ADAM_IN = [[41, 11, 44, 11.3, 47, 11.5, 49.5, 12.5, 51.5, 14]];
  const GOD_IN = [[70.2, 12.6, 69.8, 14.2, 70.2, 15.7], [71.6, 20.6, 72.6, 20.4, 73.4, 21.4, 72.6, 22.4], [78.5, 19.2, 80.5, 19.8, 82.5, 20.8, 84.5, 22.6]];
  const GOD = [
    [122, 0, 115, 1.25, 110, 2.8, 105, 4.7, 100, 5.9, 95, 6.6, 90, 7.5, 85, 8.3, 82, 9.2, 80, 10.2, 78, 11, 76, 11.7, 74, 12, 72, 12.2, 70, 12.3, 68, 12.6, 66, 13.2, 64, 13.8, 62.5, 14.5, 61.5, 15.4, 62.5, 16.2, 64, 16.4, 66, 16.2, 68, 15.8, 70, 15.9, 72, 16.3, 73.5, 17, 75, 17.6],
    [75, 17.6, 74, 18.5, 72.5, 19.6, 71.3, 20.6, 71.2, 21.8, 72.2, 22.7, 73.8, 22.8],
    [73.8, 22.8, 73.6, 25, 73.6, 27.5, 74, 29.3, 74.6, 30.3, 75.5, 30.2, 75.9, 28.5, 75.9, 26, 76.2, 24.5],
    [75.9, 28, 76.2, 29.8, 77.2, 30.1, 78.2, 29.4, 78.4, 27, 78.6, 25, 79.4, 23.3],
    [80, 23.3, 80, 25.5, 80.5, 28, 81.3, 29.4, 82.6, 28.8, 83, 26.5, 83.4, 24.5, 84.2, 23.6, 86.5, 23.3, 88.5, 22.3, 90, 21.5, 91.5, 20.2, 93.5, 18.6, 97, 18.8, 102, 19, 107, 19.3, 112, 19.5, 117, 19.2, 122, 19]];
  const K = 2, X0 = 25, C = 150, Rw = 66, OY = 2, LOOP = 12000;
  const draw = (f, set, dx, st) => { for (const pl of set) curve(f, pl, st, ([x, y]) => [(x + dx - X0) * K, y * K + OY]); };
  // the fingertips in the fresco: Adam's at (60, 16.8), God's at (61.5, 15.4)
  def({ g: G, title: 'The Creation of Adam', cols: C, rows: Rw, intro: 0, loop: LOOP, speed: 0.6,
    why: 'Michelangelo\'s two hands, traced off the Sistine ceiling. They drift together until they are exactly as close as he painted them, a finger-width apart, and the gap crackles. They never touch.',
    frame(t) {
      const f = [];
      const near = easeIO(seg(t, 400, 4600)) * (1 - easeIO(seg(t, 9400, 11800)));
      const da = lerp(-9, -0.6, near), dg = lerp(12, 0.6, near);
      draw(f, ADAM, da, 'i'); draw(f, ADAM_IN, da, 'm'); draw(f, GOD, dg, 'i'); draw(f, GOD_IN, dg, 'm');
      // the spark: a tiny bolt that re-strikes a few times a second while the hands hold
      if (t > 4300 && t < 9300) {
        const ax = (60 + da - X0) * K + 2, ay = 16.8 * K + OY, gx = (61.5 + dg - X0) * K - 2, gy = 15.4 * K + OY;
        const n = Math.floor(t / 110), mx = (ax + gx) / 2, my = (ay + gy) / 2 + (hr(n) - .5) * 4;
        line(f, ax, ay, mx, my, 'o'); line(f, mx, my, gx, gy, 'o');
        for (let k = 0; k < 4; k++) { const a = hr(n * 7 + k) * TAU, r = 2 + hr(n * 3 + k) * 3; f.push([Math.round(mx + Math.cos(a) * r), Math.round(my + Math.sin(a) * r), 'o']); }
      }
      return uniq(f);
    } });
}

/* ─ SIDEREUS NUNCIUS: Galileo's nightly sketches of Jupiter, January 1610 ─ */
{
  const C = 58, Rw = 74, cx = 29, DAY = 880, STEP = 0.25, LINES = 64, TOP = 8, LOOP = LINES * STEP * DAY + 4000;
  // Io, Europa, Ganymede, Callisto: distance from Jupiter in Jupiter radii (1 cell each) and period in days
  const MOONS = [[5.9, 1.769, 0.6], [9.4, 3.551, 2.1], [15.0, 7.155, 4.4], [26.4, 16.69, 1.2]];
  const at = (m, d) => { const [a, P, ph] = MOONS[m], u = d / P * TAU + ph; return [cx + a * Math.sin(u), Math.cos(u)]; }; // x, and > 0 when on the near side
  const night = (f, d, y, big) => {
    if (big) { for (const [ox, oy] of [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1], [0, 0]]) f.push([cx + ox, y + oy, 'o']); }
    else f.push([cx, y, 'o']);
    for (let m = 0; m < 4; m++) { const [x, z] = at(m, d), X = Math.round(x); if (Math.abs(x - cx) < (big ? 1.6 : 0.6) && z < 0) continue; f.push([X, y, 'i']); }
  };
  def({ g: G, title: 'The Medicean stars', small: true, cols: C, rows: Rw, intro: 0, loop: LOOP, speed: 0.5,
    why: 'In January 1610 Galileo drew Jupiter every clear night, with little stars beside it that would not stay put. Here they move at their real speeds and every quarter night adds a line to the page; stacked up, the four moons braid into the waves of their orbits.',
    frame(t) {
      const f = [], d = Math.min(t / DAY, LINES * STEP), n = Math.floor(d / STEP);
      night(f, d, 3, true);
      // the page: a line every quarter night so far (it clears when full)
      if (t < LOOP - 1200) for (let k = 0; k <= Math.min(n, LINES - 1); k++) night(f, k * STEP, TOP + k, false);
      return uniq(f);
    } });
}

/* ─ VITRUVIAN MAN: Leonardo, c. 1490 ─ */
// Leonardo's (and Vitruvius's) proportions: arm span = height, so the square; the navel is the centre of a circle
// through the feet, radius 0.6 of the height. The man swings between the two poses he drew on top of each other.
{
  const C = 88, Rw = 87, cx = 44, cy = 43, R = 40, H = R / 0.6, foot = cy + R, top = foot - H, LOOP = 7000;
  const sh = [0.125 * H, top + 0.185 * H], hip = [0.07 * H, top + 0.5 * H], LA = 0.5 * H - 0.125 * H, LL = foot - hip[1] - 0.012 * H;
  // pose B: the angle at which the fingertips / soles meet the circle
  const solve = (px, py, L, dir) => { let lo = 0, hi = 1.2; for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2, [x, y] = dir(m), d = Math.hypot(px + x * L - cx, py + y * L - cy); if (d < R) lo = m; else hi = m; } return lo; };
  const armB = solve(cx + sh[0], sh[1], LA, a => [Math.cos(a), -Math.sin(a)]);
  const legB = solve(cx + hip[0], hip[1], LL, b => [Math.sin(b), Math.cos(b)]);
  const capsule = (ax, ay, bx, by, ra, rb) => (x, y) => { const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy, u = clamp(((x - ax) * dx + (y - ay) * dy) / l2, 0, 1), px = ax + dx * u, py = ay + dy * u, r = lerp(ra, rb, u); return (x - px) ** 2 + (y - py) ** 2 <= r * r; };
  const ell = (ex, ey, rx, ry) => (x, y) => ((x - ex) / rx) ** 2 + ((y - ey) / ry) ** 2 <= 1;
  const torso = [[-0.13, 0.18], [-0.115, 0.27], [-0.085, 0.38], [-0.08, 0.42], [-0.1, 0.5], [0, 0.535], [0.1, 0.5], [0.08, 0.42], [0.085, 0.38], [0.115, 0.27], [0.13, 0.18], [0.03, 0.16], [-0.03, 0.16]].map(([x, y]) => [cx + x * H, top + y * H]);
  const body = k => { // k: 0 = the square pose, 1 = the circle pose
    const a = armB * k, b = legB * k, parts = [(x, y) => inPoly(torso, x, y), capsule(cx, top + 0.1 * H, cx, top + 0.17 * H, 0.03 * H, 0.033 * H), ell(cx, top + 0.068 * H, 0.052 * H, 0.068 * H)];
    for (const s of [-1, 1]) {
      const sx = cx + s * sh[0], sy = sh[1], ux = s * Math.cos(a), uy = -Math.sin(a), ex = sx + ux * LA * 0.46, ey = sy + uy * LA * 0.46, wx = sx + ux * LA * 0.86, wy = sy + uy * LA * 0.86;
      parts.push(capsule(sx, sy + 0.5, ex, ey, 0.028 * H, 0.02 * H), capsule(ex, ey, wx, wy, 0.02 * H, 0.014 * H), capsule(wx, wy, sx + ux * LA * 0.97, sy + uy * LA * 0.97, 0.016 * H, 0.01 * H));
      const hx = cx + s * hip[0], hy = hip[1], vx = s * Math.sin(b), vy = Math.cos(b), kx = hx + vx * LL * 0.5, ky = hy + vy * LL * 0.5, axx = hx + vx * LL * 0.94, ay = hy + vy * LL * 0.94;
      parts.push(capsule(hx, hy, kx, ky, 0.05 * H, 0.028 * H), capsule(kx, ky, axx, ay, 0.028 * H, 0.014 * H));
      // the foot turns out as the leg opens
      const fa = s * lerp(0.15, 1.0, k); parts.push(capsule(axx, ay + 0.5, axx + Math.sin(fa) * 0.07 * H, ay + 0.5 + Math.cos(fa) * 0.02 * H, 0.014 * H, 0.008 * H));
    }
    return (x, y) => parts.some(p => p(x, y));
  };
  def({ g: G, title: 'Vitruvian Man', cols: C, rows: Rw, intro: 0, loop: LOOP, speed: 0.45,
    why: 'Leonardo drew one man in two poses at once: arms level, he fills a square as wide as he is tall; arms raised and legs apart, his hands and feet touch a circle centred on his navel. Here he swings between them.',
    frame: cached(t => {
      const f = [], u = t / LOOP, k = u < 0.15 ? 0 : u < 0.5 ? easeIO(seg(u, 0.15, 0.4)) : u < 0.65 ? 1 : 1 - easeIO(seg(u, 0.65, 0.9));
      const inside = body(k), M = new Uint8Array(C * Rw);
      for (let y = 0; y < Rw; y++) for (let x = 0; x < C; x++) if (inside(x + .5, y + .5)) M[y * C + x] = 1;
      const m = (x, y) => x >= 0 && y >= 0 && x < C && y < Rw && M[y * C + x];
      for (let y = 0; y < Rw; y++) for (let x = 0; x < C; x++) if (m(x, y) && !(m(x - 1, y) && m(x + 1, y) && m(x, y - 1) && m(x, y + 1))) f.push([x, y, 'i']);
      // hair: Leonardo's curls, bushy down both sides of the face
      for (let j = 0; j <= 22; j++) { const a = lerp(-1.25, 1.25, j / 22) * Math.PI * 0.75 - Math.PI / 2, w = 1.6 + 0.9 * (j % 2); f.push([Math.round(cx - .5 + Math.cos(a) * (0.052 * H + w)), Math.round(top + 0.068 * H + Math.sin(a) * (0.068 * H + w * 0.8)), 'm']); }
      // the square and the circle
      const s0 = Math.round(cx - H / 2), s1 = Math.round(cx + H / 2) - 1, t0 = Math.round(top), t1 = Math.round(foot);
      for (let x = s0; x <= s1; x++) f.push([x, t0, 'm'], [x, t1, 'm']);
      for (let y = t0; y <= t1; y++) f.push([s0, y, 'm'], [s1, y, 'm']);
      const n = Math.round(TAU * R * 1.1); for (let j = 0; j < n; j++) { const a = j / n * TAU; f.push([Math.round(cx - .5 + Math.cos(a) * R), Math.round(cy - .5 + Math.sin(a) * R), 'o']); }
      return uniq(f);
    }) });
}

/* ─ M87*: the first picture of a black hole, Event Horizon Telescope, April 2019 ─ */
{
  const C = 52, Rw = 52, cx = 25.5, cy = 25.5, LOOP = 24000, N = 720;
  // gas on near-circular orbits; inner gas laps faster (Kepler, w ~ r^-1.5), each orbit a whole number of turns per loop
  const G0 = []; for (let i = 0; i < N; i++) { const r = 15 + 3.6 * (hr(i * 1.3) + hr(i * 2.7) + hr(i * 4.1) - 1.5), turns = Math.max(1, Math.round(3 * Math.pow(15.5 / r, 1.5) + (hr(i * 6.6) - .5))); G0.push({ r, a0: hr(i * 9.9) * TAU, w: turns * TAU / LOOP, k: hr(i * 3.3) }); }
  def({ g: G, title: 'M87*', small: true, cols: C, rows: Rw, intro: 0, loop: LOOP, speed: 0.5,
    why: 'The first photograph of a black hole, 55 million light years away: a ring of hot gas around a shadow. The gas orbits clockwise, and the side swinging toward us is beamed brighter, so the ring is lopsided, as in the real image.',
    frame(t) {
      const f = [];
      for (const g of G0) {
        const a = g.a0 + g.w * t, x = Math.cos(a), y = Math.sin(a);
        // Doppler beaming: brightest at the bottom, where the clockwise gas comes toward us; faint at the top
        const lum = 0.5 + 0.5 * (0.85 * y - 0.25 * x);
        if (g.k > 0.2 + 0.8 * lum * lum) continue;
        const rr = g.r * (1 + 0.04 * Math.sin(a * 3 + t / 900));
        f.push([Math.floor(cx + x * rr), Math.floor(cy + y * rr), lum > 0.72 && Math.abs(g.r - 15) < 2 ? 'y' : lum > 0.3 ? 'o' : 'r']);
      }
      return uniq(f);
    } });
}


/* ─ SATURN V: Apollo 11, Launch Complex 39A, 16 July 1969 ─ */
{
  const C = 46, Rw = 112, cx = 23, pad = 96, LOOP = 15000, IGN = 1500, LIFT = 6200;
  // the stack, bottom to top, as [height, half-width, style of the band] in cells (110.6 m tall, 10.1 m wide)
  const STACK = [[4, 4, 'i'], [10, 4, 'm'], [6, 4, 'i'], [6, 4, 'm'], [2, 4, 'i'], [15, 4, 'i'], [2, 4, 'm'], [3, 3, 'i'], [8, 3, 'i'], [3, 3, 'm'], [4, 2.6, 'i'], [5, 1.2, 'i'], [7, 0.1, 'm']];
  const H = STACK.reduce((a, s) => a + s[0], 0);
  // smoke: puffs pushed sideways out of the flame trench, then drifting up and out (precomputed, deterministic)
  const PUFF = []; for (let i = 0; i < 160; i++) PUFF.push({ t0: IGN + hr(i * 1.9) * 7000, dir: hr(i * 3.1) < .5 ? -1 : 1, v: 5 + hr(i * 4.4) * 9, up: 1.5 + hr(i * 7.2) * 4, life: 2200 + hr(i * 5.5) * 2500 });
  def({ g: G, title: 'Saturn V', small: true, cols: C, rows: Rw, intro: 0, loop: LOOP, speed: 0.35,
    why: 'Apollo 11 lifting off, 110 metres of rocket in its black-and-white roll pattern. The engines light, smoke rolls out of the flame trench, and for the first few seconds it barely seems to move; then it is gone.',
    frame(t) {
      const f = [];
      // the rocket's height: held down until the engines are at thrust, then ~1.2 g of acceleration (and a little more as it gets lighter)
      const s = Math.max(0, (t - LIFT) / 1000), rise = 1.6 * s * s + 0.25 * s * s * s;
      const bottom = Math.round(pad - 2 - rise);
      // the launch tower beside it: a lattice, with swing arms that pull back at ignition
      const tx = cx - 13;
      for (let y = pad - 86; y < pad; y++) { f.push([tx - 2, y, 'm'], [tx + 2, y, 'm']); if (y % 4 === 0) f.push([tx - 1, y, 's'], [tx, y, 's'], [tx + 1, y, 's']); }
      for (let x = tx - 4; x <= tx + 4; x++) f.push([x, pad - 87, 'm']);
      const arm = seg(t, IGN - 600, IGN + 900); for (const ay of [pad - 76, pad - 58, pad - 40, pad - 20]) for (let x = tx + 3; x < tx + 3 + Math.round(6 * (1 - arm)); x++) f.push([x, ay, 'm']);
      for (let x = 2; x < C - 2; x++) f.push([x, pad, 'm']);
      // the rocket, band by band, with its four fins
      let y = bottom;
      for (const [h, w, st] of STACK) { for (let k = 0; k < h; k++, y--) { const hw = Math.round(w); if (hw <= 0) { f.push([cx, y, st]); continue; } f.push([cx - hw, y, st === 'm' ? 'm' : 'i'], [cx + hw, y, st === 'm' ? 'm' : 'i']); if (st === 'm') for (let x = -hw + 1; x < hw; x++) if ((x + k) % 2 === 0) f.push([cx + x, y, 'm']); } }
      for (const sx of [-1, 1]) { f.push([cx + sx * 5, bottom, 'i'], [cx + sx * 5, bottom - 1, 'i'], [cx + sx * 6, bottom, 'i'], [cx + sx * 5, bottom - 2, 'i']); }
      for (let x = -4; x <= 4; x++) f.push([cx + x, bottom, 'i']);
      // flame: five F-1s, a column of fire that lengthens as the rocket climbs
      if (t > IGN && bottom > -40) {
        const len = 6 + Math.min(26, rise * 0.8 + seg(t, IGN, IGN + 2500) * 6);
        for (let k = 1; k <= len; k++) { const w = Math.round(2.5 + Math.min(k, 8) * 0.35 - Math.max(0, k - len * 0.7) * 0.5); const j = Math.round((hr(Math.floor(t / 60) + k) - .5) * 2); for (let x = -w; x <= w; x++) { const yy = bottom + k; if (yy > pad + 8) continue; if ((x + k) % 2 && Math.abs(x) < w) continue; f.push([cx + x + (Math.abs(x) === w ? j : 0), yy, Math.abs(x) < w * 0.45 && k < len * 0.6 ? 'y' : 'o']); } }
      }
      // smoke
      for (const p of PUFF) { const u = (t - p.t0) / p.life; if (u < 0 || u > 1 || t < IGN) continue; const e = easeOut(u); const x = cx + p.dir * (6 + p.v * e * 2.2), yy = pad - 1 - p.up * e * 3 - (hr(p.v) * 3); const r = 1 + e * 1.6; for (let oy = -1; oy <= 1; oy++) for (let ox = -2; ox <= 2; ox++) if (ox * ox / (r * r * 1.6) + oy * oy / (r * r * 0.5) <= 1) f.push([Math.round(x) + ox, Math.round(yy) + oy, u < 0.45 ? 'i' : 'm']); }
      return uniq(f);
    } });
}

/* ─ THE FIRST FLIGHT: Kitty Hawk, 10:35 a.m., 17 December 1903 ─ */
// traced off John Daniels' photograph (coordinates in pixels of a 900-wide print). The flight lasted 12 seconds.
{
  const C = 120, Rw = 46, K = 0.17, LOOP = 19000, ROLL0 = 1600, LIFT = 4200, LAND = LIFT + 12000;
  const upLE = x => 212, upTE = x => 218;
  const loLE = x => 290, loTE = x => 296;
  const STRUTS = [263, 287, 325, 348, 381, 405, 475, 515, 537, 572, 590, 640, 657, 720, 735];
  const segs = [];
  const L = (a, b, c, d, st) => segs.push([a, b, c, d, st || 'i']);
  L(257, upLE(257) + 3, 738, upLE(738) + 3); L(262, loLE(262) + 3, 741, loLE(741) + 3);
  for (const x of STRUTS) L(x, upTE(x) + 3, x, loLE(x) - 3, 'm');
  // the twin rudder uprights, the elevator out front, the engine and pilot, the skids
  L(427, 212, 427, 298); L(444, 210, 444, 298);
  L(470, 252, 585, 245); L(470, 262, 585, 256); L(470, 252, 470, 262); L(585, 245, 585, 256); L(450, 255, 470, 257, 'm'); L(560, 252, 545, 240, 'm');
  L(470, 274, 522, 272, 'm');
  L(440, 305, 550, 301, 'm'); L(455, 290, 445, 305, 'm'); L(500, 290, 500, 304, 'm'); L(545, 289, 548, 302, 'm');
  const PROPS = [[402, 254], [548, 246]];
  // where the Flyer is: on the rail, lifting at the moment of the photograph, then 12 erratic seconds to the sand
  const pose = t => {
    if (t < ROLL0) return [-20, 5];
    if (t < LIFT) { const u = seg(t, ROLL0, LIFT); return [lerp(-20, 0, u * u), lerp(5, 0.6, u * u)]; }
    if (t < LAND) { const u = (t - LIFT) / 12000; return [lerp(0, 26, u), 0.6 - 6 * Math.sin(Math.PI * u) * (1 - 0.3 * u) + 1.6 * Math.sin(u * 19) * Math.sin(Math.PI * u) + 4.4 * u * u]; }
    return [26, 5];
  };
  const tx = (px, py, dx, dy) => [(px - 236) * K + dx, (py - 152) * K + dy];
  // Wilbur: runs beside the wingtip, lets go, stands and watches
  const wil = (f, x, y, run, t) => {
    x = Math.round(x); y = Math.round(y);
    f.push([x, y - 11, 'i'], [x - 1, y - 11, 'i'], [x + 1, y - 11, 'i'], [x, y - 12, 'i'], [x - 1, y - 12, 'i'], [x, y - 10, 'i'], [x + 1, y - 10, 'i']);
    for (let k = 0; k < 4; k++) f.push([x, y - 9 + k, 'i'], [x + 1, y - 9 + k, 'i'], [x - 1, y - 8 + k, 'i']);
    const ph = run ? Math.sin(t / 110) : 0;
    line(f, x, y - 5, x - 1 + Math.round(2 * ph), y, 'i'); line(f, x + 1, y - 5, x + 1 - Math.round(2 * ph), y, 'i');
    line(f, x - 1, y - 8, x - 2 - Math.round(ph), y - 5, 'i'); line(f, x + 1, y - 8, x + 2 + Math.round(ph), y - 5, 'i');
  };
  def({ g: G, title: 'First flight', cols: C, rows: Rw, intro: 0, loop: LOOP, speed: 0.45,
    why: 'The Wright Flyer, traced from the photograph taken the instant it left the rail at Kitty Hawk in 1903. Orville flies it for twelve seconds, the length of the real flight, while Wilbur runs alongside and then stops to watch.',
    frame: cached(t => {
      const f = [], [dx, dy] = pose(t);
      // the horizon, the launching rail, the bench from the photo
      { const [a, b] = tx(0, 392, 0, 0), [c, d] = tx(540, 335, 0, 0); line(f, a, b, c, d, 'm'); }
      { const [a, b] = tx(446, 378, 0, 0), [c, d] = tx(484, 414, 0, 0); for (let y = Math.round(b); y <= d; y++) f.push([Math.round(a), y, 'm'], [Math.round(c), y, 'm']); line(f, a, b, c, b, 'm'); }
      for (const [a, b, c, d, st] of segs) { const [x0, y0] = tx(a, b, dx, dy), [x1, y1] = tx(c, d, dx, dy); line(f, x0, y0, x1, y1, st); }
      // the two pusher propellers, turning
      if (t > 400 && t < LAND + 600) PROPS.forEach(([px, py], j) => { const [x, y] = tx(px, py, dx, dy), a = t / 45 * (j ? 1 : -1); line(f, x - Math.cos(a) * 1.6, y - Math.sin(a) * 4.2, x + Math.cos(a) * 1.6, y + Math.sin(a) * 4.2, 'o'); });
      const gy = Math.round(tx(0, 342, 0, 0)[1]);
      if (t < ROLL0) wil(f, tx(742, 0, dx, 0)[0] + 2, gy - 1, false, t);
      else if (t < LIFT + 900) { const u = seg(t, ROLL0, LIFT + 900); wil(f, lerp(tx(742, 0, -20, 0)[0] + 2, tx(818, 0, 0, 0)[0], u), lerp(gy - 1, gy, u), true, t); }
      else wil(f, tx(818, 0, 0, 0)[0], gy, false, t);
      return uniq(f);
    }) });
}

})();
