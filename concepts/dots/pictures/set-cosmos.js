// space, screens and illusions (Dec 9 board, round 3)
(() => {
setName('cosmos');
const G = 'Space, screens and illusions';

/* ---------- local helpers ---------- */
// a 1-cell line (Bresenham)
function line(f, x0, y0, x1, y1, st, every) {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy, n = 0;
  for (;;) { if (!every || n++ % every === 0) f.push([x0, y0, st]); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
  return f;
}
// a filled disc; r2 is the squared radius (2 gives a 3x3, 5 a round 5-wide)
function disc(f, cx, cy, r2, st) {
  cx = Math.round(cx); cy = Math.round(cy); const r = Math.ceil(Math.sqrt(r2));
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r2) f.push([cx + x, cy + y, st]);
  return f;
}
const easeOut = k => 1 - Math.pow(1 - k, 3);
const TAU = Math.PI * 2;
// 4x4 ordered-dither thresholds: a cell is lit when its threshold is under the local density
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);
const bayer = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];
// frames that are costly to compute are cached per 1/30 s
function cached(fn, ms) { const c = new Map(); ms = ms || 33; return t => { const k = Math.floor(t / ms); let v = c.get(k); if (!v) { v = fn(k * ms); c.set(k, v); } return v.slice(); }; }


/* ─ EARTHRISE: Apollo 8, Christmas Eve 1968 ─ */
// Natural Earth 1:110m land, rasterised to 1° cells (360 x 180, row 0 = 90°N), bit-packed
let LAND = null;
asset('/pictures/cosmos-land.json').then(d => { const b = atob(d.b64), u = new Uint8Array(d.w * d.h); for (let i = 0; i < u.length; i++) u[i] = (b.charCodeAt(i >> 3) >> (7 - (i & 7))) & 1; LAND = { w: d.w, h: d.h, u }; });
const isLand = (lat, lon) => { const r = clamp(Math.floor(90 - lat), 0, 179), c = ((Math.floor(lon + 180) % 360) + 360) % 360; return LAND.u[r * 360 + c]; };
{
  const C = 96, Rw = 64, RE = 19, LOOP = 22000;
  const horizon = x => 45 + (x - 48) * (x - 48) / 520;
  // the sun is off to the left, so about half the Earth is lit, as in the photo
  const Lx = -0.97, Ly = -0.1, Lz = -0.08, tilt = 0.41;
  // craters on a 300-cell strip of lunar plain: [x, depth 0..1 (0 = horizon), radius]
  const CR = []; for (let i = 0; i < 16; i++) CR.push([i * 300 / 16 + hr(i * 7.1) * 10, 0.2 + 0.8 * hr(i * 3.7 + 1), 2.5 + Math.pow(hr(i * 5.3 + 2), 1.5) * 6]);
  const par = dep => 0.25 + dep * 1.5; // parallax: the near ground slides faster
  def({ g: G, title: 'Earthrise', cols: C, rows: Rw, intro: 0, loop: LOOP, speed: 0.55,
    why: 'Apollo 8 rounds the Moon and the Earth comes up over its horizon, half in daylight, its real continents turning. The cratered plain slides underneath as the ship orbits.',
    frame: cached(t => {
      const f = []; if (!LAND) return f;
      const rise = t < 8000 ? easeOut(seg(t, 300, 8000)) : t < 17500 ? 1 : 1 - easeIO(seg(t, 17500, 21500));
      const ex = 58, ey = lerp(45 + RE + 2, 21, rise), spin = (t / LOOP * 360 - 231) * Math.PI / 180;
      const ct = Math.cos(tilt), st = Math.sin(tilt);
      for (let y = Math.floor(ey - RE); y <= ey + RE; y++) for (let x = ex - RE; x <= ex + RE; x++) {
        if (y >= horizon(x) - 0.5 || y < 0) continue; // the Moon is in front
        const nx = (x - ex) / RE, ny = (y - ey) / RE, r2 = nx * nx + ny * ny; if (r2 > 1) continue;
        const nz = Math.sqrt(1 - r2), lit = nx * Lx + ny * Ly + nz * Lz;
        if (lit <= 0) continue;
        // soft terminator: thin the dots out where the light is grazing
        if (lit < 0.3 && bayer(x, y) > lit / 0.3) continue;
        // undo the axial tilt, then read latitude/longitude off the turning globe (it turns west to east)
        const ax = nx * ct + ny * st, ay = -nx * st + ny * ct;
        const lat = Math.asin(clamp(-ay, -1, 1)) * 180 / Math.PI, lon = (Math.atan2(ax, nz) - spin) * 180 / Math.PI;
        const land = isLand(lat, ((lon + 180) % 360 + 360) % 360 - 180);
        f.push([x, y, land || Math.abs(lat) > 68 ? 'i' : 'b']);
      }
      // the lunar plain: ground lines that spread out toward the viewer, cut by craters whose far inner wall catches the sun
      const drift = t * 0.0035, holes = new Set(), rims = [];
      for (const [cx0, dep, r] of CR) {
        const yy = 47 + dep * (Rw - 48), rx = r * (0.55 + dep * 0.8), ry = Math.max(1, rx * (0.22 + dep * 0.3));
        const cx = ((cx0 - drift * par(dep) * 10) % 300 + 300) % 300 - 60; if (cx < -14 || cx > C + 14) continue;
        for (let y = Math.floor(yy - ry); y <= yy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
          const u = (x - cx) / rx, v = (y - yy) / ry, d = u * u + v * v; if (d > 1.15) continue;
          holes.add(y * C + x); if (d > 1) { if (u < -0.2) rims.push([x, y, 's']); } else if (u > 0.3 && d > 0.4) rims.push([x, y, 'i']);
        }
      }
      for (let x = 0; x < C; x++) f.push([x, Math.round(horizon(x)), 'm']);
      for (const dy of [1, 3, 6, 10, 15]) { const dep = dy / (Rw - 46), off = Math.floor(drift * par(dep) * 10);
        for (let x = 0; x < C; x++) { const y = Math.round(horizon(x)) + dy; if (y < Rw && !holes.has(y * C + x) && (x + off) % (dy < 5 ? 2 : 1) === 0 && hr((x + off) * 3.3 + dy) > 0.12) f.push([x, y, dy < 5 ? 's' : 'm']); } }
      for (const [x, y, st] of rims) if (y > horizon(x) + 0.5 && y < Rw) f.push([x, y, st]);
      return f;
    }) });
}


/* ─ THE ARECIBO MESSAGE, 1974 ─ */
// the real 1,679 bits (73 rows x 23 columns), as published on Wikipedia "Arecibo message"
const ARECIBO = [
  '00000010101010000000000', '00101000001010000000100', '10001000100010010110010', '10101010101010100100100', '00000000000000000000000',
  '00000000000011000000000', '00000000001101000000000', '00000000001101000000000', '00000000010101000000000', '00000000011111000000000',
  '00000000000000000000000', '11000011100011000011000', '10000000000000110010000', '11010001100011000011010', '11111011111011111011111',
  '00000000000000000000000', '00010000000000000000010', '00000000000000000000000', '00001000000000000000001', '11111000000000000011111',
  '00000000000000000000000', '11000011000011100011000', '10000000100000000010000', '11010000110001110011010', '11111011111011111011111',
  '00000000000000000000000', '00010000001100000000010', '00000000001100000000000', '00001000001100000000001', '11111000001100000011111',
  '00000000001100000000000', '00100000000100000000100', '00010000001100000001000', '00001100001100000010000', '00000011000100001100000',
  '00000000001100110000000', '00000011000100001100000', '00001100001100000010000', '00010000001000000001000', '00100000001100000000100',
  '01000000001100000000100', '01000000000100000001000', '00100000001000000010000', '00010000000000001100000', '00001100000000110000000',
  '00100011101011000000000', '00100000001000000000000', '00100000111110000000000', '00100001011101001011011', '00000010011100100111111',
  '10111000011100000110111', '00000000010100000111011', '00100000010100000111111', '00100000010100000110000', '00100000110110000000000',
  '00000000000000000000000', '00111000001000000000000', '00111010100010101010101', '00111000000000101010100', '00000000000000101000000',
  '00000000111110000000000', '00000011111111100000000', '00001110000000111000000', '00011000000000001100000', '00110100000000010110000',
  '01100110000000110011000', '01000101000001010001000', '01000100100010010001000', '00000100010100010000000', '00000100001000010000000',
  '00000100000000010000000', '00000001001010000000000', '01111001111101001111000'];
{
  // the colours of the well-known colourised version, section by section
  const section = (r, c) => {
    if (r <= 3) return ['i', 0];                                   // the numbers 1 to 10
    if (r <= 9) return ['p', 1];                                   // H C N O P
    if (r <= 25) return ['g', 2];                                  // the nucleotides
    if (r <= 45 && (c === 10 || c === 11) && r <= 43) return ['i', 3]; // the genome's base-pair count
    if (r <= 29) return ['g', 2];
    if (r <= 45 && !(r === 45 && c <= 4)) return ['b', 3];         // the double helix
    if (r <= 54 && c <= 4) return ['b', 4];                        // human height
    if (r <= 54 && c >= 16) return ['i', 4];                       // world population
    if (r <= 54) return ['r', 4];                                  // the human
    if (r <= 59) return [r === 56 && c === 10 ? 'b' : 'y', 5];     // the solar system, Earth raised
    if (r <= 70) return ['p', 6];                                  // the telescope
    return ['b', 6];                                               // its diameter
  };
  const BITS = []; ARECIBO.forEach((row, r) => { for (let c = 0; c < 23; c++) if (row[c] === '1') { const [st, s] = section(r, c); BITS.push({ r, c, i: r * 23 + c, st, s }); } });
  const C = 38, X0 = 8, Y0 = 2, TX = 5600, LOOP = 17000;
  def({ g: G, title: 'Arecibo message', small: true, cols: C, rows: 77, intro: 0, loop: LOOP, speed: 0.7,
    why: 'The real 1,679 bits radioed at a star cluster in 1974. They arrive one at a time; stacked 23 wide they draw numbers, DNA, a person, the planets and the dish that sent them.',
    frame(t) {
      const f = [], sent = seg(t, 300, 300 + TX) * 1679, gone = seg(t, 15200, 16600);
      for (const b of BITS) {
        if (b.i >= sent) continue;
        if (b.r < gone * 76) continue; // leaves from the top, the way it came
        // after the transmission, each section takes its colour in turn
        const lit = t > 300 + TX + 500 + b.s * 420;
        f.push([X0 + b.c, Y0 + b.r, lit ? b.st : 'i']);
      }
      // the scanning bit
      if (sent > 0 && sent < 1679) { const i = Math.floor(sent); f.push([X0 + i % 23, Y0 + Math.floor(i / 23), 'o']); }
      return f;
    } });
}


/* ─ DONUT.C: a1k0n's spinning ASCII torus, in dots ─ */
{
  const C = 50, Rw = 46, R1 = 1, R2 = 2, K2 = 5, K1 = C * K2 * 3 / (8 * (R1 + R2)) * 0.95, LOOP = 12000;
  def({ g: G, title: 'donut.c', small: true, cols: C, rows: Rw, intro: 0, loop: LOOP, speed: 0.35,
    why: 'The torus from Andy Sloane\'s famous donut-shaped C program, same maths, same light. Brighter faces get more and whiter dots; faces turned away from the light go dark.',
    frame: cached(t => {
      const A = t / LOOP * TAU * 2 + 1, B = t / LOOP * TAU + .4;
      const cA = Math.cos(A), sA = Math.sin(A), cB = Math.cos(B), sB = Math.sin(B);
      const zb = new Float32Array(C * Rw), lum = new Float32Array(C * Rw);
      for (let th = 0; th < TAU; th += 0.05) {
        const ct = Math.cos(th), stt = Math.sin(th);
        for (let ph = 0; ph < TAU; ph += 0.018) {
          const cp = Math.cos(ph), sp = Math.sin(ph), cx = R2 + R1 * ct, cy = R1 * stt;
          const x = cx * (cB * cp + sA * sB * sp) - cy * cA * sB, y = cx * (sB * cp - sA * cB * sp) + cy * cA * cB;
          const z = K2 + cA * cx * sp + cy * sA, ooz = 1 / z;
          const xp = Math.floor(C / 2 + K1 * ooz * x), yp = Math.floor(Rw / 2 - K1 * ooz * y);
          if (xp < 0 || yp < 0 || xp >= C || yp >= Rw) continue;
          const L = cp * ct * sB - cA * ct * sp - sA * stt + cB * (cA * stt - ct * sA * sp), k = yp * C + xp;
          if (ooz > zb[k]) { zb[k] = ooz; lum[k] = L; }
        }
      }
      const f = [];
      for (let k = 0; k < C * Rw; k++) {
        if (!zb[k]) continue; const v = lum[k] / Math.SQRT2; if (v <= 0) continue;
        const x = k % C, y = (k / C) | 0;
        if (bayer(x, y) > 0.06 + Math.pow(v, 1.3)) continue;
        f.push([x, y, v > 0.58 ? 'i' : 'm']);
      }
      return f;
    }) });
}


/* ─ THE TUSI COUPLE ─ */
{
  const C = 50, cx = 25, cy = 25, R = 21, N = 8, P = 5000, LOOP = 26000;
  def({ g: G, title: 'Straight lines only', small: true, cols: C, rows: 51, intro: 0, loop: LOOP, speed: 0.2,
    why: 'Every dot only slides back and forth along its own straight line. Add enough of them, each a little later than the last, and together they roll a circle around the inside of a circle.',
    frame(t) {
      const f = [], ph = t / P * TAU;
      // the lines and dots arrive one at a time, then leave one at a time
      const n = t < 21000 ? Math.min(N, 1 + Math.floor(Math.max(0, t - 1600) / 1600)) : Math.max(0, N - Math.floor((t - 21000) / 500));
      const ring = t > 15000 && t < 20800;
      if (ring) { // the circle they make, and the circle it rolls in
        for (let k = 0; k < 64; k++) { const a = k / 64 * TAU; if (k % 2) f.push([Math.round(cx + Math.cos(a) * (R + 2)), Math.round(cy + Math.sin(a) * (R + 2)), 'm']); }
        const ox = cx + R / 2 * Math.cos(ph), oy = cy + R / 2 * Math.sin(ph);
        for (let k = 0; k < 40; k++) { const a = k / 40 * TAU; f.push([Math.round(ox + Math.cos(a) * R / 2), Math.round(oy + Math.sin(a) * R / 2), 'o']); }
      }
      for (let k = 0; k < n; k++) { const a = k * Math.PI / N; line(f, cx - Math.cos(a) * R, cy - Math.sin(a) * R, cx + Math.cos(a) * R, cy + Math.sin(a) * R, 'd'); }
      for (let k = 0; k < n; k++) { const a = k * Math.PI / N, d = R * Math.cos(ph - a); disc(f, cx + Math.cos(a) * d, cy + Math.sin(a) * d, 2, 'i'); }
      return f;
    } });
}


/* ─ THE TESSERACT ─ */
{
  const C = 56, V = []; for (let i = 0; i < 16; i++) V.push([i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1, i & 8 ? 1 : -1]);
  const E = []; for (let i = 0; i < 16; i++) for (let b = 0; b < 4; b++) { const j = i ^ (1 << b); if (j > i) E.push([i, j, b]); }
  const LOOP = 16000;
  def({ g: G, title: 'Tesseract', small: true, cols: C, rows: 56, intro: 0, loop: LOOP, speed: 0.3,
    why: 'A four-dimensional cube turning through the fourth dimension, cast down to three and then to two. The orange edges are the ones that point into the fourth direction; watch the inner cube turn itself inside out.',
    frame(t) {
      // one full turn in the x-w plane per loop (the inside-out turn), while the camera circles slowly
      const a = t / LOOP * TAU * 2, b = t / LOOP * TAU, cA = Math.cos(a), sA = Math.sin(a), cB = Math.cos(b), sB = Math.sin(b), c2 = Math.cos(.42), s2 = Math.sin(.42);
      const P = V.map(([x, y, z, w]) => {
        const x1 = x * cA - w * sA, w1 = x * sA + w * cA, k4 = 1 / (2.2 - w1);
        const X0 = x1 * k4, Y0 = y * k4, Z0 = z * k4;
        const X = X0 * cB - Z0 * sB, Z1 = X0 * sB + Z0 * cB, Y = Y0 * c2 - Z1 * s2, Z = Y0 * s2 + Z1 * c2;
        const k3 = 1 / (4.5 - Z), s = 64;
        return [27.5 + X * k3 * s, 27.5 + Y * k3 * s, Z];
      });
      const f = [];
      E.forEach(([i, j, ax]) => { const z = (P[i][2] + P[j][2]) / 2; line(f, P[i][0], P[i][1], P[j][0], P[j][1], ax === 3 ? 'o' : z > -0.05 ? 'i' : 'm'); });
      for (const p of P) disc(f, p[0], p[1], 1, 'i');
      return f;
    } });
}


/* ─ PULSAR CP1919: the Unknown Pleasures data, at its real beat ─ */
let PULSE = null; asset('/pictures/cosmos-pulsar.json').then(d => { PULSE = d.rows; });
{
  const C = 64, Rw = 68, W = 60, SP = 3, PER = 1337, AMP = 0.32;
  def({ g: G, title: 'Unknown pleasures', cols: C, rows: Rw, intro: 0, loop: PER * 80, speed: 0.6,
    why: 'Successive radio pulses from the first pulsar ever found, stacked front to back: the data on the Joy Division cover. A new pulse arrives every 1.337 seconds, the star\'s real spin.',
    frame(t) {
      const f = []; if (!PULSE) return f;
      const n = Math.floor(t / PER), fr = easeIO(seg(t % PER, 0, 520)), hor = new Float32Array(W).fill(1e9);
      const x0 = (C - W) >> 1;
      // front to back: each pulse hides whatever is behind and below its curve
      for (let j = 0; j < 32; j++) {
        const base = Rw - 3 - (j - 1 + fr) * SP; if (base < 16) break;
        const d = PULSE[(((n - j) % 80) + 80) % 80];
        const ys = d.map(v => base - Math.max(0, v) * AMP);
        for (let x = 0; x < W; x++) {
          const y = Math.round(ys[x]), yn = x < W - 1 ? Math.round(ys[x + 1]) : y;
          // the curve, with the steep sides filled in so it reads as one line
          for (let yy = Math.min(y, yn); yy <= Math.max(y, yn - (yn > y ? 1 : 0)); yy++) {
            if (yy < hor[x] && yy < Rw - 1 && yy >= 0) f.push([x0 + x, yy, j === 0 ? 'o' : 'i']);
          }
        }
        for (let x = 0; x < W; x++) hor[x] = Math.min(hor[x], Math.round(ys[x]), x < W - 1 ? Math.round(ys[x + 1]) : 1e9);
      }
      return f;
    } });
}


/* ─ KEPLER'S SECOND LAW ─ */
{
  const C = 96, Rw = 62, cx = 44, cy = 30, a = 40, e = 0.72, b = a * Math.sqrt(1 - e * e), sx = cx + a * e, P = 8000, K = 12;
  const kepE = M => { let E = M; for (let i = 0; i < 12; i++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E)); return E; };
  const nu = M => { const E = kepE(M); return (Math.atan2(b * Math.sin(E), a * Math.cos(E) - a * e) + TAU) % TAU; };
  const at = M => { const E = kepE(M); return [cx + a * Math.cos(E), cy - b * Math.sin(E)]; };
  const NU = []; for (let k = 0; k <= K; k++) NU.push(k === K ? TAU : nu(k / K * TAU));
  // every cell inside the orbit: which equal-time wedge it is in, and its angle from the sun
  const CELLS = [];
  for (let y = 0; y < Rw; y++) for (let x = 0; x < C; x++) {
    const X = x - cx, Y = cy - y; if ((X / a) ** 2 + (Y / b) ** 2 > 1) continue;
    const th = (Math.atan2(Y, X - a * e) + TAU) % TAU; let k = 0; while (k < K - 1 && th >= NU[k + 1]) k++;
    if (k % 2 === 0 && (x % 2 === 0 && y % 2 === 0)) CELLS.push([x, y, th, k]);
  }
  def({ g: G, title: 'Equal areas, equal times', cols: C, rows: Rw, intro: 0, loop: 2 * P, speed: 0.4,
    why: 'Kepler\'s second law. A planet on a real elliptical orbit sweeps out a wedge every two-thirds of a second. Near the sun the wedges are short and fat, far out long and thin, but every one has the same area.',
    frame(t) {
      const f = [], u = (t % P) / P, M = u * TAU, th = nu(M), second = t >= P;
      for (const [x, y, ct, k] of CELLS) {
        const done = ct <= th || u * K >= k + 1;
        if (second ? !done : done) f.push([x, y, 'o']);
      }
      // the orbit, dotted
      for (let k = 0; k < 140; k++) { const E = k / 140 * TAU; if (k % 2 === 0) f.push([Math.round(cx + a * Math.cos(E)), Math.round(cy - b * Math.sin(E)), 'm']); }
      // the spokes between wedges, drawn once the planet has passed them
      for (let k = 0; k < K; k++) { if (!second && u * K < k) continue; if (second && u * K >= k + 0.999 && k > 0) continue; const [px, py] = at(k / K * TAU); line(f, sx, cy, px, py, 's', 2); }
      const [px, py] = at(M); line(f, sx, cy, px, py, 'i', 2);
      disc(f, sx, cy, 5, 'y');
      disc(f, px, py, 2, 'b');
      return f;
    } });
}


/* ─ THE PALE BLUE DOT ─ */
{
  const C = 40, Rw = 64;
  // sunlight scattered in Voyager's camera: a few slanted streaks, each five lanes wide, bright down the middle
  const BEAMS = [[5, 0.07], [16, 0.07], [29, 0.07]], LANES = [[-3, .14, 'd'], [-2, .3, 'd'], [-1, .42, 's'], [0, .6, 'y'], [1, .42, 's'], [2, .3, 'd'], [3, .14, 'd']];
  const ex = 31, ey = 36;
  def({ g: G, title: 'Pale blue dot', small: true, cols: C, rows: Rw, intro: 0, loop: 16000, speed: 0.6,
    why: 'Voyager 1, six billion kilometres out, 1990, looking back: stray sunlight streaking across its camera, and in one streak, a single blue dot. That\'s here. That\'s home.',
    frame(t) {
      const f = [];
      BEAMS.forEach(([x0, sl], j) => { for (const [o, d, st] of LANES) {
        const v = 0.0035 + j * 0.0004; // the streaks drift slowly down their own length
        for (let y = 0; y < Rw; y++) { const x = Math.round(x0 + o + y * sl); if (Math.abs(x - ex) <= 1 && Math.abs(y - ey) <= 1) continue;
          if (hr(j * 131 + o * 17 + Math.floor(y - t * v) * 3.7) < d) f.push([x, y, st]); }
      } });
      f.push([ex, ey, 'b']);
      if (t > 6000 && t < 12500) { const k = easeOut(seg(t, 6000, 7400)) * (1 - seg(t, 11600, 12500)); const r = 4.5; if (k > 0.05) for (let i = 0; i < 16; i++) { if (i / 16 > k) break; const a = i / 16 * TAU - Math.PI / 2; f.push([Math.round(ex + Math.cos(a) * r), Math.round(ey + Math.sin(a) * r), 'm']); } }
      return f;
    } });
}


/* ─ THE CORNER ─ */
{
  const C = 58, Rw = 40, LW = 13, LH = 8, A = 40, B = 24, STEP = 62, HOLD = 1800, RUN = 120 * STEP, LOOP = 2 * (HOLD + RUN);
  const LOGO = ['.###########.', '#############', '#############', '.###########.', '.............', '...#######...', '.###########.', '...#######...'];
  const COLS = ['o', 'b', 'g', 'p', 'y', 'r'];
  const X0 = 3, Y0 = 3;
  const tri = (s, m) => { const q = ((s % (2 * m)) + 2 * m) % (2 * m); return q <= m ? q : 2 * m - q; };
  // walls hit so far, for the colour: x walls every A steps, y walls every B
  const hits = s => Math.floor(s / A) + Math.floor(s / B);
  def({ g: G, title: 'The corner', small: true, cols: C, rows: Rw, intro: 0, loop: LOOP, speed: 0.5,
    why: 'The screensaver everyone has watched too long, waiting for it. It changes colour at every wall, nearly gets there twice, and then it does.',
    frame(t) {
      const f = [];
      // the screen
      const R = X0 + A + LW, Bt = Y0 + B + LH;
      for (let x = X0 - 1; x <= R; x++) f.push([x, Y0 - 1, 'd'], [x, Bt, 'd']);
      for (let y = Y0; y < Bt; y++) f.push([X0 - 1, y, 'd'], [R, y, 'd']);
      // there and back: a corner-to-corner path retraces itself exactly
      const ph = t % (HOLD + RUN), back = t >= HOLD + RUN;
      let s, party = false; if (ph < HOLD) { s = back ? 120 : 0; party = true; } else { const q = (ph - HOLD) / STEP; s = back ? 120 + q : q; }
      const x = Math.round(tri(s, A)), y = Math.round(tri(s, B));
      const n = hits(Math.max(0, Math.floor(s))), col = party ? COLS[Math.floor(ph / 110) % COLS.length] : COLS[n % COLS.length];
      put(f, rows(LOGO, { '#': col }), X0 + x, Y0 + y);
      if (party) { // sparks out of the corner it just hit
        const atBR = back ? 1 : 0, kx = atBR ? R : X0 - 1, ky = atBR ? Bt : Y0 - 1, sx = atBR ? -1 : 1, k = easeOut(seg(ph, 0, 900));
        for (let i = 0; i < 7; i++) { const a = (i + .5) / 7 * Math.PI / 2, r = 3 + k * 16 + (i % 2) * 3; if (ph < 1400) f.push([Math.round(kx + sx * Math.cos(a) * r), Math.round(ky + sx * Math.sin(a) * r), i % 2 ? 'y' : 'i']); }
      }
      return f;
    } });
}

})();
