// recognizable pictures and scenes (Dec 10 board, round 4). Public-domain works and public records only.
(() => {
setName('scenes');
const G = 'Recognizable pictures and scenes';

/* ---------- local helpers ---------- */
const TAU = Math.PI * 2;
function line(f, x0, y0, x1, y1, st) {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy;
  for (;;) { f.push([x0, y0, st]); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
  return f;
}
const inPoly = (pts, x, y) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
const uniq = f => { const s = new Set(), o = []; for (const c of f) { const k = c[0] * 4096 + c[1]; if (!s.has(k)) { s.add(k); o.push(c); } } return o; };
const easeOut = k => 1 - Math.pow(1 - k, 3);
// shimmer: every ~110 ms a fraction of the dots hop one cell and back, so the picture breathes
function breathe(f, t, frac, ms) { const n = Math.floor(t / (ms || 110)); for (const c of f) { const h = hr(c[0] * 31.7 + c[1] * 17.3 + n * 7.77); if (h < frac) { const d = Math.floor(h / frac * 4); c[0] += d === 0 ? 1 : d === 1 ? -1 : 0; c[1] += d === 2 ? 1 : d === 3 ? -1 : 0; } } return uniq(f); }
function cached(fn, ms) { const c = new Map(); ms = ms || 40; return t => { const k = Math.floor(t / ms); let v = c.get(k); if (!v) { v = fn(k * ms); c.set(k, v); } return v.slice(); }; }
// the cells inside a polygon (cell centres)
function fill(pts) { const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), o = []; for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) for (let x = Math.floor(Math.min(...xs)); x <= Math.ceil(Math.max(...xs)); x++) if (inPoly(pts, x + .5, y + .5)) o.push([x, y]); return o; }
// the cells on the edge of a set of cells
function edge(cells) { const s = new Set(cells.map(([x, y]) => x * 4096 + y)); return cells.filter(([x, y]) => !(s.has((x + 1) * 4096 + y) && s.has((x - 1) * 4096 + y) && s.has(x * 4096 + y + 1) && s.has(x * 4096 + y - 1))); }
// flow-line assets: {lines: [{k, p: [x, y, ...], c: 'classes'}]} -> dashes travel along each line
const flowAsset = url => { const o = { L: null }; asset(url).then(d => { o.L = d.lines.map((r, j) => { const c = []; for (let k = 0; k < r.p.length; k += 2) c.push([r.p[k], r.p[k + 1]]); return { k: r.k, c, col: r.c, ms: [100, 125, 155][Math.floor(hr(j * 4.3) * 3)], ph: Math.floor(hr(j * 9.1) * 12) }; }); }); return o; };
function dashes(f, L, t, msk, map, lit) { lit = lit || 8; const n = Math.floor(t / (L.ms * (msk || 1))) + L.ph; for (let k = 0; k < L.c.length; k++) { const q = (((k - n) % 12) + 12) % 12; if (q >= lit) continue; const [x, y] = L.c[k]; if (map) { const m = map(x, y, L); if (m) f.push([m[0], m[1], L.col[k]]); } else f.push([x, y, L.col[k]]); } }


/* ─ THE SCREAM: Munch, 1893 ─ */
// scenes-scream.json: streamlines along Munch's strokes (structure tensor on the National Gallery scan), coloured by
// the paint under each cell; the figure, the bridge rail and the two walkers are traced by hand on the same grid.
const SCR = flowAsset('/pictures/scenes-scream.json');
{
  const C = 76, Rw = 99, LOOP = 12000, MOUTH = [42.4, 61.3];
  const HEAD = [[40.5, 50], [42, 49.8], [43.5, 50.2], [45, 51.4], [46.2, 53], [47.4, 54.3], [48.3, 56], [48.4, 59], [48.1, 62], [47.9, 65], [47.7, 68], [46.8, 69.8], [46, 68], [45.6, 65.5], [44.5, 66.4], [43.5, 68], [42.5, 69], [41.5, 68.5], [40.5, 67.2], [39.5, 66.2], [38.6, 66.2], [38.3, 68.5], [37.6, 70], [36.9, 69], [36.5, 66], [36.1, 62], [35.5, 58], [35.5, 55], [36.6, 53.4], [37.8, 52.1], [39, 50.7]];
  const BODY = [[37.6, 70], [36, 71.2], [34.3, 73], [33, 76], [32.2, 81.5], [32, 86], [32, 90], [32.4, 95], [32.6, 99.5], [46.3, 99.5], [46.3, 94], [46.5, 90], [48, 86], [49.7, 81.5], [50.2, 77], [50, 73], [48.6, 70.6], [47.7, 69.4], [46.8, 69.8], [43.5, 69.5], [40, 69.6]];
  const MEN = [[[5.2, 35], [6.6, 34.6], [7.6, 36], [7.8, 41], [7.2, 46], [6.8, 51], [6, 52.5], [5.2, 50], [4.8, 45], [4.8, 40]], [[1.4, 35.5], [2.6, 35.2], [3.4, 37], [3.5, 41], [3.2, 46], [2.6, 47], [1.6, 46], [1.2, 41]]];
  // the face (a skull narrowing to the chin) and the two hands clamped to it, a cell of shadow between
  const FACE = [[40.5, 50.2], [43.5, 50.3], [45, 51.4], [45.9, 53.5], [46, 56], [45.6, 59], [45.2, 62], [44.5, 65.5], [43.5, 68], [42.4, 69], [41.4, 68.4], [40.6, 66.5], [39.8, 63.5], [39.1, 60.5], [38.4, 57.5], [37.9, 54.6], [38.4, 52.4], [39.3, 50.8]];
  const HANDS = [[[36.4, 53.2], [37.7, 52.2], [37.5, 55], [37.9, 58], [38.7, 61.5], [39.3, 64.5], [38.9, 66.4], [38.4, 68.6], [37.6, 70.2], [36.8, 69], [36.4, 66], [36, 62], [35.4, 58], [35.4, 55]],
    [[46.3, 52.3], [47.4, 54.2], [48.3, 56], [48.4, 59], [48.1, 62], [47.9, 65], [47.8, 68], [46.9, 70], [46, 68.2], [45.4, 65.6], [45.8, 62], [46.3, 59], [46.6, 56]]];
  const faceC = fill(FACE), faceS = new Set(faceC.map(([x, y]) => x * 4096 + y));
  const near = (x, y) => { return faceS.has((x + 1) * 4096 + y) || faceS.has((x - 1) * 4096 + y); };
  const handC = HANDS.flatMap(h => fill(h)).filter(([x, y]) => !near(x, y));
  const bodyC = fill(BODY), bodyE = edge(bodyC), menE = MEN.map(m => edge(fill(m)));
  // eyes, nostrils and the open mouth are holes in the face
  const HOLES = new Set([[39, 55], [40, 55], [39, 56], [40, 56], [43, 55], [44, 55], [43, 56], [44, 56], [41, 58], [43, 58]].map(([x, y]) => x * 4096 + y));
  const inFig = (x, y) => inPoly(HEAD, x + .5, y + .5) || inPoly(BODY, x + .5, y + .5);
    // the scream: a ring that leaves the mouth every few seconds and shoves every dot it passes outward by a cell
  const PULSES = [1200, 5200, 9200];
  const shove = (x, y, t) => { for (const p0 of PULSES) { const r = (t - p0) * 0.03; if (r < 0 || r > 110) continue; const dx = x + .5 - MOUTH[0], dy = y + .5 - MOUTH[1], d = Math.hypot(dx, dy); if (Math.abs(d - r) < 1.6) return [x + Math.round(dx / d * 1.4), y + Math.round(dy / d * 1.4)]; } return [x, y]; };
  def({ g: G, title: 'The Scream', cols: C, rows: Rw, intro: 0, loop: LOOP, speed: 0.4,
    why: 'Munch\'s sky, set flowing: every line of dots runs along his actual brushstrokes, coloured by the paint beneath it. Every few seconds the scream leaves the mouth and shoves the whole landscape outward as it passes.',
    frame: cached(t => {
      if (!SCR.L) return []; const f = [];
      for (const L of SCR.L) dashes(f, L, t, L.k === 1 ? 0.8 : 1.1, (x, y) => { const m = shove(x, y, t); return inFig(m[0], m[1]) ? null : m; }, L.k === 2 ? 7 : 6);
      // the rail: two beams running into the distance, broken by the figure
      for (let x = 9; x < C; x++) for (const [dy, st] of [[0, 'o'], [2.2, 'o']]) { const y = Math.round(35.5 + (x - 9) * 0.745 + dy); if (!inFig(x, y)) f.push([x, y, st]); }
      // the two men walking away
      for (const e of menE) for (const [x, y] of e) f.push([x, y, 'm']);
      // the figure: a pale skull with the hands clamped to it, the dark coat only an outline
      const open = PULSES.some(p => t > p - 300 && t < p + 500);
      for (const [x, y] of faceC) if (!HOLES.has(x * 4096 + y) && !(Math.abs(x + .5 - MOUTH[0]) <= (open ? 1.6 : 1.1) && Math.abs(y + .5 - MOUTH[1]) <= (open ? 2.6 : 1.9))) f.push([x, y, 'y']);
      for (const [x, y] of handC) f.push([x, y, 'y']);
      for (const [x, y] of bodyE) if (!inPoly(HEAD, x + .5, y + .5)) f.push([x, y, 's']);
      return breathe(uniq(f), t, 0.03);
    }) });
}


/* ─ MONA LISA: Leonardo, c. 1503–19 ─ */
// scenes-mona.json: the C2RMF scan, error-diffused onto the grid: skin in gold and ink, the hazy landscape in grey,
// her dark hair and dress left empty so the figure is a silhouette. Four dithers with different noise; the dots
// drift between them, which is about as close as dots get to sfumato ("smoked").
let MONA = null;
asset('/pictures/scenes-mona.json').then(d => { MONA = d.v.map(s => { const o = []; for (let k = 0; k + 2 < s.length + 1; k += 3) o.push([s.charCodeAt(k) - 48, s.charCodeAt(k + 1) - 48, s[k + 2]]); return o; }); });
def({ g: G, title: 'Mona Lisa', small: true, cols: 56, rows: 78, intro: 0, loop: 12800, speed: 0.9,
  why: 'Leonardo\'s portrait as a stipple of about 1,300 dots, read straight off the Louvre\'s scan: gold where the light falls on her face, grey for the hazy hills behind her. The dots never quite settle, the way her smile never does.',
  frame: cached(t => { if (!MONA) return []; return breathe(MONA[Math.floor(t / 1600) % 4].map(c => c.slice()), t, 0.025, 140); }, 40) });


/* ─ WANDERER ABOVE THE SEA OF FOG: Friedrich, c. 1818 ─ */
// scenes-wanderer.json: streamlines along Friedrich's strokes through the sky and the fog (split where the paint is
// dark rock), and the wanderer and his crag traced by hand on the same 60 x 77 grid.
let WAN = null; const WANL = flowAsset('/pictures/scenes-wanderer.json');
asset('/pictures/scenes-wanderer.json').then(d => { WAN = d; });
{
  const C = 60, Rw = 77, LOOP = 14000;
  let manE = null, rockE = null, inMan = null;
  const prep = () => { const m = fill(WAN.MAN), r = fill(WAN.ROCK), ms = new Set(m.map(([x, y]) => x * 4096 + y)); manE = m; rockE = edge(r).filter(([x, y]) => y < Rw - 1 && x > 0 && x < C - 1 && !ms.has(x * 4096 + y)); };
  def({ g: G, title: 'Wanderer above the sea of fog', small: true, cols: C, rows: Rw, intro: 0, loop: LOOP, speed: 0.45,
    why: 'Friedrich\'s man on the crag, with the fog rolling past below him the way the brushstrokes run. Only his hair moves.',
    frame: cached(t => {
      if (!WANL.L || !WAN) return []; if (!manE) prep(); const f = [];
      for (const L of WANL.L) dashes(f, L, t, L.c[0][1] > 33 ? 1.4 : 2.6, null, 9);
      for (const [x, y] of rockE) f.push([x, y, 's']);
      // his hair, blowing about in the wind
      const n = Math.floor(t / 150);
      for (let x = 27; x <= 32; x++) for (let y = 25; y <= 28; y++) { const d = Math.abs(x - 29.8) * 0.8 + Math.abs(y - 26.4) * 1.1; if (d < 1.9 + hr(x * 7 + y * 13 + n) * 1.0) f.unshift([x - (hr(n * 3 + y) < 0.35 ? 1 : 0), y, 'y']); }
      for (const [x, y] of manE) f.push([x, y, 'i']);
      return breathe(uniq(f), t, 0.02);
    }) });
}


/* ─ THE BOOSTER COMES HOME: a first stage landing on a ship at sea ─ */
// a generic reusable booster (no markings): it falls engine-first, lights one engine for a "hoverslam" (constant
// deceleration timed to reach zero speed exactly at the deck), straightens up from a lean, and drops its legs.
{
  const C = 44, Rw = 92, LOOP = 13000, DECK = 80, HB = 52, W2 = 2, cx0 = 22;
  const T_IGN = 1500, T_LAND = 6600, V0 = 0.024; // cells per ms when the burn starts
  // the burn: constant deceleration, v = V0 at T_IGN to 0 at T_LAND; before that a steady fall
  const A = V0 / (T_LAND - T_IGN), H_BURN = V0 * (T_LAND - T_IGN) / 2;
  const height = t => { if (t >= T_LAND) return 0; if (t >= T_IGN) { const u = T_LAND - t; return 0.5 * A * u * u; } return H_BURN + V0 * (T_IGN - t); };
  // leaning in, sliding sideways, then straight over the deck
  const lean = t => t >= T_LAND ? 0 : 0.16 * Math.pow(1 - seg(t, 1200, T_LAND - 500), 2) * Math.sin(t / 900 + 1);
  const drift = t => -7 * Math.pow(1 - seg(t, 0, T_LAND - 300), 2);
  const legOpen = t => easeOut(seg(t, T_LAND - 1700, T_LAND - 600));
  const STEAM = []; for (let i = 0; i < 60; i++) STEAM.push({ dir: hr(i * 2.7) < .5 ? -1 : 1, v: 4 + hr(i * 3.9) * 10, up: 1 + hr(i * 6.1) * 5, t0: T_LAND - 900 + hr(i * 1.3) * 2200, life: 1600 + hr(i * 8.3) * 1600 });
  def({ g: G, title: 'The booster comes home', small: true, cols: C, rows: Rw, intro: 0, loop: LOOP, speed: 0.3,
    why: 'A rocket\'s first stage falls back from the edge of space and lands upright on a ship. It lights one engine and brakes so hard that it reaches zero speed at the exact instant it touches the deck. Legs out at the last second.',
    frame(t) {
      const f = [];
      // the sea and the ship's deck
      for (let x = 0; x < C; x++) { f.push([x, DECK + 2 + Math.round(Math.sin(x / 3 + t / 500) * 0.6 + 0.4), 'b']); if (x > 3 && x < C - 4) f.push([x, DECK, 'm']); if (x % 5 === 0 && x > 3 && x < C - 4) f.push([x, DECK + 1, 's']); }
      f.push([4, DECK - 1, 'm'], [C - 5, DECK - 1, 'm'], [4, DECK - 2, 'r'], [C - 5, DECK - 2, 'r']);
      const h = height(t), th = lean(t), bx = cx0 + drift(t), by = DECK - 1 - h; // base of the booster
      const at = (u, v) => [bx + Math.sin(th) * u + Math.cos(th) * v, by - Math.cos(th) * u + Math.sin(th) * v]; // u up the body, v across
      const P = (u, v, st) => { const [x, y] = at(u, v); f.push([Math.round(x), Math.round(y), st]); };
      // the body: sooty below, clean above, a dark interstage band, grid fins near the top
      for (let u = 0; u <= HB; u += 0.5) { const st = u < HB * 0.55 ? (hr(Math.round(u) * 3.1) < 0.5 ? 'm' : 's') : u > HB - 4 ? 'm' : 'i'; P(u, -W2, st); P(u, W2, st); if (u > HB - 4) for (let v = -W2 + 1; v < W2; v++) P(u, v, 'm'); }
      for (let v = -W2; v <= W2; v++) { P(HB, v, 'i'); P(0, v, 'm'); }
      // soot: the lower body comes back scorched
      for (let u = 1; u < HB * 0.5; u++) for (let v = -W2 + 1; v < W2; v++) if (hr(u * 5.3 + v * 1.7) < 0.55 - u / HB * 0.6) P(u, v, 's');
      for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { P(HB - 6, s * (W2 + 1 + k * 0.6), 'm'); P(HB - 7.5, s * (W2 + 1 + k * 0.6), 'm'); }
      // the legs: hinged at the base, folded flat against the body, swinging down and out
      const lo = legOpen(t);
      for (const s of [-1, 1]) { const a = lerp(0, Math.acos(-5 / 12), lo), L = 12; for (let k = 0; k <= L; k++) P(5 + Math.cos(a) * k, s * (W2 + Math.sin(a) * k), 'i'); if (lo > 0.6) P(0, s * (W2 + Math.sin(a) * L + 1), 'i'); }
      // the flame: one engine, long and ragged in the burn, splashing across the deck at the end
      if (t > T_IGN && t < T_LAND + 250) {
        const len = 4 + Math.min(14, (T_LAND - t) / 140), n = Math.floor(t / 50);
        for (let k = 1; k <= len; k++) { const w = Math.min(1 + k * 0.18, 2.4); for (let v = -Math.round(w); v <= Math.round(w); v++) { if (hr(n * 3.3 + k * 7.1 + v) < 0.25) continue; const [x, y] = at(-k, v + (hr(n + k) - .5) * 0.8); if (y < DECK) f.push([Math.round(x), Math.round(y), k < len * 0.45 && Math.abs(v) < 1 ? 'y' : 'o']); } }
        if (h < 8) for (let k = 0; k < 18 * (1 - h / 8); k++) { const x = Math.round(bx + (k % 2 ? 1 : -1) * (2 + k * 0.9 + hr(n + k))); f.push([x, DECK - 1 - (hr(n * 2 + k) < 0.3 ? 1 : 0), 'o']); }
      }
      // steam rolling off the deck after touchdown
      for (const p of STEAM) { const u = (t - p.t0) / p.life; if (u < 0 || u > 1) continue; const e = easeOut(u); const x = bx + p.dir * (3 + p.v * e * 1.6), y = DECK - 1 - p.up * e * 2.5; for (let ox = -1; ox <= 1; ox++) if (u < 0.6 || ox === 0) f.push([Math.round(x) + ox, Math.round(y), u < 0.5 ? 'i' : 'm']); }
      return uniq(f).filter(c => c[1] >= 0);
    } });
}

/* ─ TOTALITY: a total solar eclipse ─ */
// the Moon slides over the Sun; for a few seconds the corona shows (long streamers near the Sun's equator, short
// brushes at the poles, the shape of a sun near solar minimum), with pink prominences at the limb; then the
// diamond ring as the first sliver of Sun returns.
{
  const C = 60, Rw = 60, cx = 29.5, cy = 29.5, RS = 10.2, LOOP = 15000, T1 = 4500, T2 = 9500;
  const moonX = t => cx + lerp(-24, 24, t < T1 ? 0.5 * easeOut(seg(t, 0, T1)) : t < T2 ? 0.5 + 0.012 * (t - T1) / (T2 - T1) : lerp(0.512, 1, easeIO(seg(t, T2, LOOP - 600))));
  const SUN = fill(Array.from({ length: 48 }, (_, k) => [cx + 0.5 + Math.cos(k / 48 * TAU) * RS, cy + 0.5 + Math.sin(k / 48 * TAU) * RS]));
  // streamers: angle, length, curl
  const ST = []; for (let i = 0; i < 64; i++) { const a = i / 64 * TAU + (hr(i * 3.1) - .5) * 0.06, eq = Math.pow(Math.abs(Math.cos(a)), 3); ST.push({ a, len: 3 + eq * (12 + 9 * hr(i * 5.7)) + hr(i * 1.9) * 3, bend: (hr(i * 7.3) - .5) * 0.5 * eq, ph: hr(i * 2.2) * 8, sp: 90 + hr(i * 4.4) * 70 }); }
  const PROM = [[2.6, 2.2], [0.5, 1.6], [4.4, 2.6], [5.6, 1.4]];
  def({ g: G, title: 'Totality', small: true, cols: C, rows: Rw, intro: 0, loop: LOOP, speed: 0.4,
    why: 'The Moon covers the Sun exactly, by coincidence of size and distance, and for a few minutes you can see the Sun\'s corona: pearly streamers reaching out along its equator and pink prominences on the edge. Then a single bead of sunlight comes back: the diamond ring.',
    frame(t) {
      const f = [], mx = moonX(t), my = cy + 1.2 * (seg(t, 0, LOOP) - 0.5), cover = (x, y) => Math.hypot(x + .5 - mx - .5, y + .5 - my - .5) < RS + 0.35;
      const tot = t > T1 - 150 && t < T2 + 250, cor = tot ? Math.min(1, seg(t, T1 - 300, T1 + 500), 1 - seg(t, T2, T2 + 600)) : 0;
      if (cor > 0) {
        for (const s of ST) { const n = Math.floor(t / s.sp + s.ph); const L = s.len * (0.4 + 0.6 * cor);
          for (let r = 0; r <= L; r += 0.7) { const q = (Math.floor(r / 0.7) - n) % 5; if (((q + 5) % 5) > 2) continue; const a = s.a + s.bend * (r / 20) * (r / 20); f.push([Math.floor(cx + .5 + Math.cos(a) * (RS + 1 + r)), Math.floor(cy + .5 + Math.sin(a) * (RS + 1 + r)), r < 4 ? 'i' : 'm']); } }
        for (const [a, sz] of PROM) for (let k = 0; k < 9; k++) { const aa = a + (k - 4) * 0.045, rr = RS + 0.6 + sz * 1.2 * Math.sin(k / 8 * Math.PI) * (0.8 + 0.2 * Math.sin(t / 300 + a)); f.push([Math.floor(cx + .5 + Math.cos(aa) * rr), Math.floor(cy + .5 + Math.sin(aa) * rr), 'p']); }
      }
      // what is left of the Sun
      for (const [x, y] of SUN) if (!cover(x, y)) f.push([x, y, 'y']);
      // the diamond ring: a burst on the limb where the Sun returns
      if (t > T2 - 200 && t < T2 + 1600) { const k = Math.max(0, 1 - Math.abs(t - T2 - 300) / 1300), bx = Math.round(cx - RS - 0.5), by = Math.round(cy + 1), ring = [];
        for (let j = 0; j < 16; j++) { const a = j / 16 * TAU + t / 2000, L = Math.round((j % 2 ? 2.5 : j % 4 ? 5 : 8) * k); for (let r = 0; r <= L; r++) ring.push([bx + Math.round(Math.cos(a) * r), by + Math.round(Math.sin(a) * r), r < 2 ? 'y' : 'i']); }
        for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) ring.push([bx + x, by + y, 'y']);
        f.unshift(...ring); }
      return uniq(f);
    } });
}


/* ─ WHEATFIELD WITH CROWS: Van Gogh, July 1890 ─ */
// scenes-wheat.json: streamlines along Van Gogh's strokes (structure tensor on the Van Gogh Museum scan), kept inside
// sky / wheat / earth-path / grass zones and coloured by the paint under each cell; crows = [x, y, wingspan] of the
// painted crows, found as the darkest blobs in the sky and the top of the wheat.
const WHL = flowAsset('/pictures/scenes-wheat.json'); let CROWS = null;
asset('/pictures/scenes-wheat.json').then(d => { CROWS = d.crows.filter(c => c[2] >= 1.8).map((c, j) => ({ x: c[0], y: c[1], w: c[2], ph: hr(j * 5.3) * TAU, fp: 380 + Math.floor(hr(j * 2.9) * 260) })); });
{
  const C = 104, Rw = 50, LOOP = 16000;
  // one crow: a body and two wings that beat; wide crows get longer wings
  // one crow, seen head-on: wings raised (an M) or pressed down (a W) on alternate beats; wide crows get longer wings
  const crow = (cx, cy, w, beat) => { const o = [[cx, cy]], up = beat ? -1 : 1;
    for (const d of [-1, 1]) { o.push([cx + d, cy + up]); if (w >= 2.6) o.push([cx + 2 * d, cy + (up < 0 ? 0 : up)], [cx + 3 * d, cy + (up < 0 ? 1 : up)]); }
    return o; };
  def({ g: G, title: 'Wheatfield with crows', cols: C, rows: Rw, intro: 0, loop: LOOP, speed: 0.45,
    why: 'Van Gogh\'s last summer: a churning blue sky over yellow wheat, three earth roads going nowhere, and a flock of crows beating up out of the field. Every dot runs along one of his brushstrokes.',
    frame: cached(t => {
      if (!WHL.L || !CROWS) return []; const f = [], w = t / LOOP * TAU, birds = [], halo = new Set();
      for (const c of CROWS) {
        const x = Math.round(c.x + 2.2 * Math.sin(w + c.ph)), y = Math.round(c.y - 1.2 * Math.sin(w * 2 + c.ph) - 0.6), beat = Math.floor(t / c.fp + c.ph * 3) % 2;
        for (const [bx, by] of crow(x, y, c.w, beat)) { birds.push([bx, by, 'i']); for (let ex = -1; ex <= 1; ex++) for (let ey = -1; ey <= 1; ey++) halo.add((bx + ex) * 4096 + by + ey); }
      }
      const clear = (x, y) => halo.has(x * 4096 + y) ? null : [x, y];
      for (const L of WHL.L) dashes(f, L, t, L.k === 1 ? 1.5 : 2.2, clear, L.k === 1 ? 8 : 7);
      return breathe(uniq(f), t, 0.02).concat(uniq(birds));
    }) });
}

})();
