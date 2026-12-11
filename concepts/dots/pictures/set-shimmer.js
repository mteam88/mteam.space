// shimmer: neon stipple scenes that breathe (Dec 10 board, round 3; technique after the pixel artist Mazin)
(() => {
setName('shimmer');
const G = 'Shimmer';

/* ---------- local helpers ---------- */
const TAU = Math.PI * 2;
// seeded PRNG for def-time generation
const mul = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// integer hash → [0, 1)
const ih = (a, b, c) => { let h = Math.imul(a | 0, 0x27d4eb2d) ^ Math.imul((b | 0) + 0x9e3779b9, 0x165667b1) ^ Math.imul((c | 0) + 0x7f4a7c15, 0x2c1b3c6d); h = Math.imul(h ^ h >>> 15, 0x85ebca6b); h = Math.imul(h ^ h >>> 13, 0xc2b2ae35); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
// smooth 2D value noise, 0..1
function noise(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const n = (a, b) => ih(a, b, s);
  return lerp(lerp(n(xi, yi), n(xi + 1, yi), u), lerp(n(xi, yi + 1), n(xi + 1, yi + 1), u), v);
}
const fbm = (x, y, s) => (noise(x, y, s) * 4 + noise(x * 2.1, y * 2.1, s + 9) * 2 + noise(x * 4.3, y * 4.3, s + 17)) / 7;

// a scene under construction: one cell → [x, y, style, hop axis (0 any, 1 vertical, 2 horizontal), hop weight]
class Scene {
  constructor(c, r) { this.c = c; this.r = r; this.m = new Map(); }
  put(x, y, st, ax, w, keep) {
    x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= this.c || y >= this.r) return false;
    const k = y * this.c + x; if (keep && this.m.has(k)) return false;
    this.m.set(k, [x, y, st, ax || 0, w == null ? 1 : w, this.sw || 0]); return true;
  }
  // drop lone dots (no neighbour in the 8 around them): scattered single dots read as noise, not texture
  despeckle(spare) {
    for (const [k, c] of [...this.m]) { if (spare && spare(c)) continue; let n = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && this.has(c[0] + dx, c[1] + dy)) n++; if (!n) this.m.delete(k); }
  }
  has(x, y) { return this.m.has(Math.round(y) * this.c + Math.round(x)); }
  del(x, y) { this.m.delete(Math.round(y) * this.c + Math.round(x)); }
  // a short straight stroke from (x, y) heading `ang`, `len` cells long
  stroke(x, y, ang, len, st, ax, w, keep) { const dx = Math.cos(ang), dy = Math.sin(ang); for (let k = 0; k < len; k++) this.put(x + dx * k, y + dy * k, typeof st === 'function' ? st(k) : st, ax, w, keep); }
  cells() { return [...this.m.values()]; }
}

const HOP = [[[1, 0], [-1, 0], [0, 1], [0, -1]], [[0, 1], [0, -1]], [[1, 0], [-1, 0]]];
// hue rotation for datamosh blocks: a chroma glitch, every class slides to its neighbour
const CHROMA = { o: 'p', p: 'b', b: 'g', g: 'y', y: 'o', r: 'o', i: 'y', m: 'm', s: 's' };

/* animate(): the shared engine for every tile in this set.
   base   – static cells (from Scene.cells()).
   dyn(q) – moving cells at quantum q (same [x,y,st,ax,w] shape); they're slotted around the static ones.
   Shimmer: every `hop` ms a hashed fraction `frac` of dots hop one cell (into an empty one) and back.
   Mosh: every `beat` ms a block of rows slides sideways (wrapping inside the block) for ~300 ms. */
function animate(o) {
  const { cols, rows, base, dyn, frac = 0.15, hop = 100, beat = 3600, q = 50, seed = 1, noMosh } = o;
  const cache = new Map();
  // cells with a sway weight (c[5]) are pushed sideways by sway(x, y, t); everything else stays put
  const { sway } = o, still = sway ? base.filter(c => !c[5]) : base, movers = sway ? base.filter(c => c[5]) : [];
  const occBase = new Uint8Array(cols * rows); for (const c of still) occBase[c[1] * cols + c[0]] = 1;
  const occ = new Uint8Array(cols * rows);
  // put a cell at (x, y), or the nearest free cell to it, so the dot count never changes
  function place(cells, c, x, y) {
    x = Math.round(x); y = Math.round(y);
    for (let r = 0; r < 9; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (r && Math.max(Math.abs(dx), Math.abs(dy)) < r) continue;
      const nx = x + dx, ny = y + dy, k = ny * cols + nx;
      if (nx >= 0 && ny >= 0 && nx < cols && ny < rows && !occ[k]) { occ[k] = 1; cells.push([nx, ny, c[2], c[3] || 0, c[4] == null ? 1 : c[4]]); return; }
    }
  }
  function build(t) {
    occ.set(occBase); let cells = still;
    if (sway || dyn) {
      cells = still.slice();
      for (const c of movers) place(cells, c, c[0] + sway(c[0], c[1], t) * c[5], c[1]);
      if (dyn) for (const c of dyn(t)) place(cells, c, c[0], c[1]);
    }
    // shimmer
    const tick = Math.floor(t / hop), out = new Array(cells.length);
    for (let i = 0; i < cells.length; i++) {
      const c = cells[i]; let x = c[0], y = c[1];
      if (ih(i, tick, seed) < frac * c[4]) {
        const ds = HOP[c[3]], d = ds[Math.floor(ih(i, tick, seed + 7) * ds.length)], nx = x + d[0], ny = y + d[1], k = ny * cols + nx;
        if (nx >= 0 && ny >= 0 && nx < cols && ny < rows && !occ[k]) { occ[k] = 1; x = nx; y = ny; }
        // a two-letter style ('oy') shows its second colour mid-hop: the dither re-rolls
        out[i] = [x, y, c[2][1] || c[2][0]]; continue;
      }
      out[i] = [x, y, c[2][0]];
    }
    // datamosh beat
    if (!noMosh) {
      const b = Math.floor(t / beat), ph = t - b * beat, at = 400 + ih(b, 3, seed) * (beat - 1200);
      if (ph > at && ph < at + 320) {
        const sub = ph - at < 140 ? 0 : 1;
        const h = 3 + Math.floor(ih(b, 4, seed) * 9), y0 = Math.floor(ih(b, 5, seed) * (rows - h));
        const w = Math.floor(cols * (0.35 + 0.65 * ih(b, 6, seed))), x0 = Math.floor(ih(b, 7, seed) * (cols - w + 1));
        const dx = (ih(b, 8, seed) < 0.5 ? -1 : 1) * (3 + Math.floor(ih(b, 9, seed) * 6)) * (sub ? 2 : 1), tint = ih(b, 10, seed) < 0.6;
        for (const c of out) if (c[1] >= y0 && c[1] < y0 + h && c[0] >= x0 && c[0] < x0 + w) {
          c[0] = x0 + (((c[0] - x0 + dx) % w) + w) % w; if (tint) c[2] = CHROMA[c[2]] || c[2];
        }
        // a second, thinner sliver on some beats
        if (ih(b, 11, seed) < 0.5) {
          const y1 = Math.floor(ih(b, 12, seed) * (rows - 2)), dx2 = -dx * 2;
          for (const c of out) if (c[1] >= y1 && c[1] < y1 + 2) c[0] = ((c[0] + dx2) % cols + cols) % cols;
        }
      }
    }
    return out;
  }
  return t => { const k = Math.floor(t / q); let v = cache.get(k); if (!v) { if (cache.size > 600) cache.clear(); v = build(k * q); cache.set(k, v); } return v; };
}

// a small glowing orb: a ring with a highlight, plus a sparse halo that shimmers harder
function orb(S, cx, cy, rim, core, halo) {
  for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) { const r = x * x + y * y; if (r <= 10) S.put(cx + x, cy + y, r <= 2 || (x < 0 && y < 0 && r <= 5) ? core : rim, 0, 0.2); }
  S.del(cx + 1, cy + 1); S.del(cx + 2, cy); S.del(cx, cy + 2);
  const rnd = mul(cx * 31 + cy);
  for (let k = 0; k < 22; k++) { const a = rnd() * TAU, d = 5 + rnd() * 4; S.put(cx + Math.cos(a) * d, cy + Math.sin(a) * d, halo, 0, 2.5, true); }
}





/* ---------- stipple tools: directional strokes, never flat fills ---------- */
// a limb from (x0,y0) to (x1,y1): strands that run along it, thick→thin, rim-lit on the side facing light (lx, ly)
function limb(S, x0, y0, x1, y1, w0, w1, pal, lx, ly, seed, dens) {
  const r = mul(seed), L = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / L, uy = (y1 - y0) / L, px = -uy, py = ux;
  const side = px * lx + py * ly, n = Math.max(1, Math.round(Math.max(w0, w1) * 0.8));
  for (let s = 0; s < n; s++) {
    const u = n === 1 ? 0 : (s / (n - 1)) * 2 - 1, lit = u * Math.sign(side || 1), ph = r() * 40;
    const keep = (lit > 0.5 ? 0.8 : lit < -0.5 ? 0.45 : 0.4) * (dens || 1);
    for (let k = 0; k <= L * 1.6; k++) {
      const a = k / (L * 1.6), w = lerp(w0, w1, a) / 2, wob = (noise(ph, a * L * 0.18, seed) - 0.5) * 1.6;
      if (noise(ph + 70, a * L * 0.35, seed + 3) > keep) continue;
      S.put(x0 + ux * a * L + px * (u * w + wob), y0 + uy * a * L + py * (u * w + wob), lit > 0.5 ? pal[2] : lit < -0.4 ? pal[1] : pal[0], 1, 0.9);
    }
  }
}
// a foliage clump: tiers of drooping flicks, shaded like a ball lit from (lx, ly); it hides what's behind it
function clump(S, cx, cy, rx, ry, pal, lx, ly, seed, dens, bias) {
  const r = mul(seed), cells = [];
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
    const nx = (x - cx) / rx, ny = (y - cy) / ry, d = nx * nx + ny * ny + (fbm(x * 0.15, y * 0.15, seed) - 0.5) * 0.7;
    if (d < 0.92) S.del(x, y);
    if (d < 1) cells.push([x, y, nx, ny]);
  }
  for (const [x, y, nx, ny] of cells) {
    const lum = clamp(0.36 + (bias || 0) + (nx * lx + ny * ly) * 0.45 + Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)) * 0.1, 0, 1);
    if (Math.sin((y - cy) * 0.9 + fbm(x * 0.08, y * 0.08, seed) * 6) < -0.55) continue; // a gap between tiers
    const len = 2 + Math.floor(r() * 2);
    if (r() > (0.12 + 0.42 * lum) * (dens || 1) / len * 1.8) continue;
    const a = (nx > 0 ? 0.35 : Math.PI - 0.35) + (r() - 0.5) * 0.8;
    const st = lum > 0.82 ? pal[2] : lum < 0.28 ? pal[1] : r() < 0.1 && pal[3] ? pal[3] : pal[0];
    S.stroke(x, y, a, len, kk => kk === len - 1 && lum > 0.6 && r() < 0.6 ? pal[2] : st, 0, 1.3, true);
  }
}
// grass: tufts of upward strokes
function tuft(S, x, y, h, pal, r) {
  const n = 2 + Math.floor(r() * 3);
  for (let j = 0; j < n; j++) { const len = Math.max(1, Math.round(h * (0.5 + r() * 0.6))), a = -Math.PI / 2 + (j - (n - 1) / 2) * 0.4 + (r() - 0.5) * 0.3; S.stroke(x + j - (n >> 1), y, a, len, kk => kk === len - 1 ? pal[1] : pal[0], 1, 1, true); }
}
/* 3 ─ AURORA OVER A LAKE */
{
  const C = 96, Rw = 70, S = new Scene(C, Rw), rnd = mul(41), LOOP = 14400, W = TAU / LOOP;
  const SH = 50; // the far shore
  // stars, thinning toward the horizon
  for (let k = 0; k < 46; k++) { const x = rnd() * C, y = Math.pow(rnd(), 1.4) * 38; S.put(x, y, rnd() < 0.8 ? 'i' : 'b', 0, 1.5, true); }
  // pines on the far shore: tiers of downward-slanting flicks off a strand trunk, lit blue, aurora-green on top
  // the far shore: a skyline of pine tips, drawn as its outline only, so the trees are black against the glow
  const pines = []; for (let x = -3; x < C + 3; x += 2.5 + rnd() * 4) pines.push([x, 4 + rnd() * 9 * (0.45 + fbm(x * 0.06, 0, 42))]);
  const sky = x => { let top = SH; for (const [px, h] of pines) { if (px > 63 && px < 78) continue; const d = Math.abs(x - px), y = SH - h + d * 2.6; if (y < top) top = y; } return top; };
  for (let x = 0; x < C; x++) {
    const y = Math.round(sky(x)), yn = Math.round(sky(x + 1));
    if (y < SH) S.put(x, y, SH - y > 9 ? 'gb' : 'b', 1, 0.5);
    for (let yy = Math.min(y, yn) + 1; yy < Math.max(y, yn); yy++) S.put(x + (yn < y ? 1 : 0), yy, 'b', 1, 0.5);
  }
  // the cabin with one lit window, and the window's long reflection
  const CX = 70;
  for (let x = CX - 4; x <= CX + 4; x++) { S.put(x, SH - 1, 'b', 2, 0.3); S.put(x, SH - 6 + Math.abs(x - CX) * 0.6, 'b', 2, 0.4); }
  for (let y = SH - 5; y < SH; y++) { S.put(CX - 4, y, 'b', 1, 0.3); S.put(CX + 4, y, 'b', 1, 0.3); }
  for (const [x, y] of [[CX - 1, SH - 4], [CX, SH - 4], [CX - 1, SH - 3], [CX, SH - 3]]) S.put(x, y, 'yo', 0, 0.3);
  for (let y = SH + 2; y < Rw; y += 1 + Math.floor((y - SH) / 9)) S.stroke(CX - 1 - (y - SH) * 0.04 + (rnd() - 0.5) * 2, y, 0, 1 + Math.round(rnd() * 2 + (y - SH) * 0.05), rnd() < 0.5 ? 'oy' : 'yo', 2, 2.2, true);
  // shoreline
  for (let x = 0; x < C; x++) if (ih(x, 1, 45) < 0.55) S.put(x, SH, ih(x, 2, 45) < 0.3 ? 'g' : 'b', 2, 0.8, true);
  const base = S.cells();
  // the aurora: vertical strands hung from a slowly writhing ribbon; green at the hem, blue then pink above.
  // Every strand keeps its length, so the dot count never changes; the folds slide along it.
  const strands = [];
  const hemBase = x => 27 + 7 * Math.sin(x * 0.058 - 1.2);
  for (let k = 0; k < 66; k++) {
    const x0 = 1 + k * (C - 2) / 66 + rnd() * 1.2, env = Math.pow(fbm(x0 * 0.04, 1, 46), 1.2) * 2;
    const room = Math.floor((hemBase(x0) - 6) / 0.9), p = 4 + Math.floor(rnd() * 3);
    const L = Math.min(room, Math.round(3 + env * 11 + rnd() * 4 + (34 - hemBase(x0)) * 0.3));
    strands.push({ i: k, x0, ph: x0 * 0.3 + rnd() * 0.8, p, L: 2 + Math.max(p, (L - 2) - (L - 2) % p), v: 0.6 + rnd() * 0.8 });
  }
  const hem = (x, t) => hemBase(x) + 2.5 * Math.sin(x * 0.11 - t * W * 2) + 1.5 * Math.sin(x * 0.03 + t * W);
  const colAt = (k, L, x, t) => {
    const fold = 0.5 + 0.5 * Math.sin(x * 0.16 - t * W * 4);
    if (k < 1) return fold > 0.55 ? 'ig' : 'gi';
    if (k < L * 0.55) return fold > 0.9 && k < 3 ? 'ig' : 'g';
    if (k < L * 0.8) return 'bg'; return 'pb';
  };
  const dyn = t => {
    const f = [];
    for (const s of strands) {
      const x = s.x0 + 1.6 * Math.sin(t * W * 3 + s.ph), y0 = hem(x, t);
      for (let k = 0; k < s.L; k++) {
        // reflection in the lake: the lower part of the curtain, upside down and broken into flicks
        if (k % 4 === 0 && k < s.L * 0.7) f.push([x, SH + 2 + (y0 - 20) * 0.4 + k * 0.6, colAt(k, s.L, x, t), 2, 1.5]);
        // rays: a gap runs up each strand, so the light seems to stream upward
        if (k > 1 && ((k + Math.floor(t / 130 * s.v)) % s.p) === 0) continue;
        f.push([x + Math.sin(k * 0.15 + s.ph) * 0.6, y0 - k * 0.9, colAt(k, s.L, x, t), 1, 0.7]);
      }
    }
    return f;
  };
  def({ g: G, title: 'Aurora over the lake', cols: C, rows: Rw, intro: 0, loop: LOOP, speed: 0.35,
    why: 'Curtains of light hang from a slowly writhing ribbon, green at the hem and pink at the top, broken up in the lake under one lit cabin window; every few seconds a band of the picture glitches sideways.',
    frame: animate({ cols: C, rows: Rw, base, dyn, frac: 0.1, seed: 7, q: 60 }) });
}

/* 2 ─ AN OAK IN THE WIND */
{
  const C = 88, Rw = 66, S = new Scene(C, Rw), rnd = mul(5), LOOP = 14400;
  const MX = 74, MY = 9, LX = 0.62, LY = -0.78, BX = 38, BY = 51;
  const crest = x => 51 + Math.pow((x - 36) / 46, 2) * 12 + (fbm(x * 0.07, 1, 4) - 0.5) * 2.5;
  // stars
  for (let k = 0; k < 30; k++) { const x = rnd() * C, y = rnd() * 44; if (y < crest(x) - 6) S.put(x, y, rnd() < 0.75 ? 'i' : 'b', 0, 1.5, true); }
  // the hill: a bright crest of grass tufts, thinning down the slope into the dark; the blades bend in the wind
  for (let x = 0; x < C; x++) {
    const cy = crest(x);
    for (let y = Math.floor(cy); y < Rw; y++) {
      const d = y - cy, p = d < 2 ? 0.42 : 0.2 * Math.exp(-d / 5) + 0.01;
      const lit = (x - 24) / 64 - d / 12;
      S.sw = d < 3 ? 0.7 : 0.35;
      if (ih(x, y, 12) < p) tuft(S, x, y, d < 2 ? 2.8 : 1.5 + rnd() * 1.5, lit > 0.45 ? ['gy', 'y'] : lit < -0.15 ? ['bg', 'g'] : ['g', 'gy'], rnd);
    }
  }
  S.sw = 0;
  // the tree: a recursive skeleton; limbs drawn as strands, foliage clumps at the tips
  const tips = [];
  function branch(x, y, ang, len, w, depth) {
    const x1 = x + Math.cos(ang) * len, y1 = y + Math.sin(ang) * len;
    S.sw = depth < 2 ? 0.5 : 0;
    limb(S, x, y, x1, y1, w, w * 0.68, ['oy', 'r', 'y'], LX, LY, Math.floor(x * 13 + y * 7), 1.15);
    if (depth === 0) { tips.push([x1, y1, w]); return; }
    const k = depth > 2 ? 2 : 2 + (rnd() < 0.45 ? 1 : 0);
    for (let j = 0; j < k; j++) {
      const spread = (j - (k - 1) / 2) * (0.8 + rnd() * 0.25) + (rnd() - 0.5) * 0.3;
      branch(x1, y1, ang + spread + (ang < -Math.PI / 2 ? -0.06 : 0.06), len * (0.7 + rnd() * 0.12), w * 0.68, depth - 1);
    }
  }
  for (const [a, l] of [[0.3, 8], [2.8, 9], [0.85, 5], [2.3, 5]]) limb(S, BX, BY - 1, BX + Math.cos(a) * l, BY - 1 + Math.sin(a) * l * 0.5, 3, 1, ['oy', 'r', 'y'], LX, LY, Math.floor(a * 100), 1.2);
  branch(BX, BY + 1, -Math.PI / 2 - 0.04, 12, 8, 4);
  // foliage: back clumps first, then front ones over them; the whole crown sways, the outer clumps most
  tips.sort((a, b) => a[1] - b[1]);
  const TX = tips.reduce((a, t) => a + t[0], 0) / tips.length, TY = tips.reduce((a, t) => a + t[1], 0) / tips.length;
  tips.forEach(([x, y], i) => { S.sw = 0.7 + Math.abs(x - TX) / 40; clump(S, x + (rnd() - 0.5) * 3, y, 8.5 + rnd() * 3.5, 5.5 + rnd() * 2, ['p', 'rp', 'ip', 'y'], LX, LY, 100 + i, 2.1, ((x - TX) / 30 * LX + (y - TY) / 14 * LY) * 0.4); });
  S.sw = 0;
  S.despeckle(c => c[2] === 'i' || c[2] === 'b');
  orb(S, MX, MY, 'b', 'i', 'b');
  const base = S.cells();
  // wind: gusts roll across from the left, three a loop, pushing leaves and blades a cell or two downwind and letting go
  const gust = (x, y, t) => { const u = ((t / (LOOP / 3) - x / 260) % 1 + 1) % 1; return Math.pow(Math.sin(Math.PI * clamp(u * 2.2, 0, 1)), 2) * (1.6 + 0.5 * Math.sin(y * 0.7)) + 0.45 * Math.sin(t * TAU / 1800 + y * 0.3 + x * 0.05); };
  def({ g: G, title: 'An oak in the wind', cols: C, rows: Rw, intro: 0, loop: LOOP, speed: 0.4,
    why: 'Bark in strands, leaves in flicks, grass in upward strokes, all lit from the moon; gusts roll across and push every leaf and blade a cell downwind.',
    frame: animate({ cols: C, rows: Rw, base, frac: 0.1, seed: 3, sway: gust }) });
}

/* 4 ─ MOON PATH ON A NIGHT SEA */
{
  const C = 96, Rw = 64, S = new Scene(C, Rw), rnd = mul(61), LOOP = 14400;
  const HZ = 26, MX = 64, MY = 10;
  const depth = y => clamp((y - HZ) / (Rw - HZ), 0, 1);
  const pathW = y => 0.8 + Math.pow(depth(y), 1.2) * 13;
  // a far headland on the horizon, and three wet boulders in the foreground, rim-lit by the moon
  const landTop = x => HZ - 1 - Math.max(0, 1 - x / 38) * 8 - (fbm(x * 0.1, 5, 62) - 0.5) * 3;
  // a small sailboat sitting in the moon path: a hole in the glitter, edged in moonlight
  const BX = MX, BY = 51;
  const inBoat = (x, y) => (y >= BY - 12 && y < BY && x <= BX + 0.5 && x >= BX + 0.5 - (y - (BY - 12)) * 0.62) // the mainsail
    || (y >= BY - 9 && y < BY && x >= BX + 1.5 && x <= BX + 1.5 + (y - (BY - 9)) * 0.45) // the jib
    || (y >= BY && y <= BY + 2 && Math.abs(x - BX + 0.5) <= 7.5 - (y - BY) * 1.6); // the hull
  const inCliff = (x, y) => (y >= landTop(x) && y <= HZ && x < 38) || inBoat(x, y) || inBoat(x - 1, y) || inBoat(x + 1, y);
  // stars
  for (let k = 0; k < 40; k++) { const x = rnd() * C, y = Math.pow(rnd(), 1.3) * (HZ - 2); if (!inCliff(x, y) && Math.hypot(x - MX, y - MY) > 9) S.put(x, y, rnd() < 0.8 ? 'i' : 'b', 0, 1.5, true); }
  // the sea: wave crests as horizontal flicks, longer and further apart toward us; brighter near the moon path
  S.sw = 1;
  for (let y = HZ + 1; y < Rw; y++) {
    const dp = depth(y), ph = rnd() * 9;
    for (let x = 0; x < C; x++) {
      if (inCliff(x, y) || Math.abs(x - MX) < pathW(y)) continue;
      const crest = Math.sin(x * (0.5 - dp * 0.3) + ph + fbm(x * 0.05, y * 0.2, 64) * 6);
      const p = crest > 0.5 ? 0.26 + 0.12 * (1 - dp) : 0.02;
      if (ih(x, y, 65) < p) { const len = 1 + Math.round(rnd() * (1 + dp * 4)); S.stroke(x, y, 0, len, Math.abs(x - MX) < pathW(y) * 2.2 && rnd() < 0.5 ? 'ib' : 'bi', 2, 1.2, true); }
    }
  }
  S.sw = 0;
  // the horizon: a thin bright line, broken
  for (let x = 0; x < C; x++) if (!inCliff(x, HZ) && ih(x, 0, 66) < 0.5) S.put(x, HZ, Math.abs(x - MX) < 8 ? 'y' : 'b', 2, 0.6);
  for (let x = 0; x < 40; x++) { const t = landTop(x); if (t < HZ - 0.5 && ih(x, 3, 75) < 0.8) S.put(x, t, 'p', 2, 0.6); if (ih(x, 4, 75) < 0.3 && t + 1 < HZ) S.put(x, t + 1 + Math.floor(ih(x, 5, 75) * (HZ - t - 1)), 'r', 2, 0.5, true); }
  for (let y = BY - 13; y <= BY + 4; y++) for (let x = BX - 12; x <= BX + 12; x++) {
    if (inBoat(x, y)) continue;
    if (inBoat(x + 1, y) || inBoat(x - 1, y) || inBoat(x, y + 1)) S.put(x, y, 'i', 0, 0);
  }
  orb(S, MX, MY, 'y', 'i', 'y');
  const base = S.cells();
  // the moon path: glints re-thrown every 150 ms within the path, each on its own row, so the path sparkles;
  // a small boat sits in it as a hole in the light
  const glints = []; for (let k = 0; k < 130; k++) { const y = HZ + 1 + Math.floor(Math.pow(rnd(), 0.8) * (Rw - HZ - 1)); glints.push({ y, len: 1 + Math.floor(rnd() * (1 + depth(y) * 3)) }); }
  const dyn = t => {
    const f = [], tick = Math.floor(t / 150);
    glints.forEach((g, j) => {
      const w = pathW(g.y); let x = MX + (ih(j, tick, 71) - 0.5) * 2 * w * (0.4 + 0.6 * ih(j, tick, 72));
      const hit = x => [-2, -1, 0, 1, 2, g.len + 1].some(o => inBoat(x + o, g.y));
      for (let k = 0; k < 6 && hit(x); k++) x = MX + (ih(j, tick, 80 + k) - 0.5) * 2 * w;
      if (hit(x)) x = ih(j, tick, 90) < 0.5 ? BX - 13 - ih(j, tick, 91) * 3 : BX + 11 + ih(j, tick, 91) * 3;
      for (let k = 0; k < g.len; k++) f.push([x + k, g.y, ih(j, tick, 73) < 0.35 ? 'i' : 'y', 2, 0.5]);
    });
    return f;
  };
  def({ g: G, title: 'Moon path, with a boat', cols: C, rows: Rw, intro: 0, loop: LOOP, speed: 0.3,
    why: 'Wave crests in flat flicks that rock with the swell, and a moon path of 130 glints re-thrown every 150 ms, so it sparkles like water; the little boat is drawn only by the light it blocks.',
    frame: animate({ cols: C, rows: Rw, base, dyn, frac: 0.1, seed: 9, q: 50, sway: (x, y, t) => Math.sin(t * TAU / 2400 + y * 0.9) * (0.5 + depth(y) * 1.3) }) });
}

/* 2 ─ WATERFALL */
{
  const C = 92, Rw = 84, S = new Scene(C, Rw), rnd = mul(23);
  const LIP = 22, POOL = 64, WX = 46;
  const wHalf = y => 9;
  const topAt = x => { const d = Math.abs(x - WX); return LIP - 1 - Math.max(0, d - 9) * 0.22 - fbm(x * 0.09, 3, 31) * 8 * clamp((d - 8) / 10, 0, 1); };
  // sky: stars and the moon
  for (let k = 0; k < 26; k++) { const x = rnd() * C, y = rnd() * 18; if (y < topAt(x) - 3 && Math.hypot(x - 53, y - 8) > 10) S.put(x, y, rnd() < 0.8 ? 'i' : 'b', 0, 1.5, true); }
  // the cliff face: rock drawn as strata lines (contours of a stretched noise field), lit on their upper faces
  const hgt = (x, y) => fbm(x * 0.045, y * 0.11, 31) + fbm(x * 0.12, y * 0.2, 41) * 0.25;
  for (let y = 0; y < POOL + 1; y++) for (let x = 0; x < C; x++) {
    if (y < topAt(x)) continue; const dw = Math.abs(x - WX) - wHalf(y); if (dw < 1) continue;
    const h = hgt(x, y) * 7, fr = h - Math.floor(h);
    const near = Math.max(clamp(1 - dw / 22, 0, 1), clamp(1 - (y - topAt(x)) / 18, 0, 1));
    if (fr > 0.1 || ih(x, y, 45) > 0.15 + 0.25 * near) continue;
    // a short stroke along the stratum (perpendicular to the slope of the field)
    const gx = hgt(x + 1, y) - hgt(x - 1, y), gy = hgt(x, y + 1) - hgt(x, y - 1), a = Math.atan2(gx, -gy);
    const up = -gy; // > 0: this face looks up at the moon
    const st = dw < 3 ? 'bi' : up > 0.01 ? (ih(x, y, 44) < 0.4 ? 'yo' : 'o') : up < -0.02 ? 'r' : 'or';
    S.stroke(x, y, a, 2 + Math.floor(ih(x, y, 46) * 3), st, 2, 0.7, true);
  }
  // the gorge walls either side of the fall: columns of rock in vertical strands, wet and bright nearest the water
  for (const sd of [-1, 1]) for (let k = 0; k < 6; k++) {
    const ph = rnd() * 50, keep = [0.62, 0.52, 0.5, 0.42, 0.36, 0.3][k];
    for (let y = LIP; y < POOL + 1; y++) {
      const x = WX + sd * (wHalf(y) + 1.5 + k * 1.3 + (y - LIP) * 0.05 * k) + (noise(ph, y * 0.12, 47) - 0.5) * 1.6;
      if (noise(ph + 20, y * 0.3, 48) > keep) continue;
      S.put(x, y, k === 0 ? 'yi' : k < 3 ? (sd < 0 ? 'yo' : 'o') : 'r', 1, 0.7);
    }
  }
  // foliage overhanging the top of the cliff, and vines hanging down it
  for (let x = 0; x < C; x++) {
    const top = topAt(x), dx = Math.abs(x - WX);
    // the clifftop edge, lit by the moon, running right up to the lip of the fall
    if (dx > 9 && ih(x, 4, 36) < 0.8) S.put(x, top, dx < 13 ? 'i' : 'yo', 2, 0.8);
    if (dx < 11) continue;
    if (ih(x, 1, 36) < 0.75) { const len = 2 + Math.floor(rnd() * 3), a = -Math.PI / 2 + (rnd() - 0.5) * 1.6; S.stroke(x, top - 1, a, len, kk => kk === len - 1 ? 'y' : 'g', 0, 1.2); }
    if (ih(x, 2, 36) < 0.45) S.stroke(x, top - 2 - rnd() * 2, rnd() < 0.5 ? 0.3 : Math.PI - 0.3, 2, 'gy', 0, 1.2, true);
    if (ih(x, 3, 36) < 0.12) { const len = 4 + Math.floor(rnd() * 12); for (let k = 0; k < len; k++) if (ih(x, k, 37) < 0.8) S.put(x + Math.sin(k * 0.4) * 0.6, top + k, k > len - 3 ? 'y' : 'g', 1, 0.8); }
  }
  // the pool: ripples as horizontal flicks, lit on the far bank
  for (let y = POOL + 1; y < Rw; y++) for (let x = 0; x < C; x++) {
    const d = Math.abs(x - WX) / (C * 0.55), rr = (y - POOL) / (Rw - POOL);
    if (ih(x, y, 38) < 0.055 * (1 - d * 0.5) * (1.2 - rr * 0.5)) { const len = 2 + Math.floor(rnd() * 3); S.stroke(x, y, 0, len, Math.abs(x - WX) < 10 + rr * 10 && rnd() < 0.4 ? 'ib' : 'bi', 2, 1.5, true); }
  }
  for (let k = 0; k < 55; k++) { const a = rnd() * Math.PI, d = Math.pow(rnd(), 0.7); S.put(WX + Math.cos(a) * d * 14, POOL + 1 + Math.sin(a) * d * 3, d < 0.5 ? 'i' : 'ib', 2, 1.6, true); }
  S.despeckle(c => c[1] < 20 && (c[2] === 'i' || c[2] === 'b'));
  orb(S, 53, 8, 'y', 'i', 'y');
  const base = S.cells();
  // the falling water: strands of dashes that really fall, each column at its own speed; the pattern
  // in each column repeats so every frame has the same number of dots
  const cols = [];
  for (let x = Math.ceil(WX - wHalf(LIP)) + 1; x < WX + wHalf(LIP); x++) {
    const gap = 2 + Math.floor(rnd() * 2), dash = 3 + Math.floor(rnd() * 4), v = 1 + (rnd() < 0.6 ? 1 : 0), ph = Math.floor(rnd() * 20);
    if (ih(x, 0, 51) < 0.25) continue;
    cols.push({ x, p: gap + dash, dash, v, ph, edge: Math.abs(x - WX) > wHalf(LIP) - 2.5 });
  }
  const H = POOL - LIP + 1;
  // mist: drops thrown up and out of the plunge, each on its own loop
  const mist = []; for (let k = 0; k < 28; k++) mist.push({ a: (rnd() - 0.5) * 2.6, s: 6 + rnd() * 12, per: 900 + rnd() * 900, o: rnd() });
  const dyn = t => {
    const f = [], s = Math.floor(t / 50);
    for (const c of cols) {
      const top = LIP + Math.pow(Math.abs(c.x - WX) / 8, 2) * 1.5; // the lip curves
      const n = Math.ceil((POOL + 1 - top) / c.p) * c.p;
      for (let k = 0; k < n; k++) {
        const ph = ((k - s * c.v - c.ph) % c.p + c.p) % c.p;
        if (ph < c.dash) f.push([c.x, Math.round(top + k), ph === c.dash - 1 ? 'i' : c.edge ? 'b' : (c.x % 3 ? 'b' : 'i'), 1, 0.25]);
      }
    }
    for (const c of cols) f.push([c.x, Math.round(LIP - 1 + Math.pow(Math.abs(c.x - WX) / 8, 2) * 1.5), 'i', 2, 0.3]);
    for (const m of mist) {
      const u = ((t / m.per + m.o) % 1), x = WX + Math.sin(m.a) * m.s * u * 1.4, y = POOL - Math.sin(Math.PI * u) * m.s * 0.4;
      f.push([x, y, u < 0.5 ? 'i' : 'b', 0, 1]);
    }
    return f;
  };
  def({ g: G, title: 'Waterfall at night', cols: C, rows: Rw, intro: 0, loop: 14400, speed: 0.3,
    why: 'Every strand of the fall is a column of dashes really falling a cell at a time, between gorge walls of rock drawn in vertical strands.',
    frame: animate({ cols: C, rows: Rw, base, dyn, frac: 0.1, seed: 5, q: 50 }) });
}

})();
