// encore: more of what Matthew liked in round 3 (Dec 10 board)
(() => {
setName('encore');
const G = 'More of what you liked';
// the first animation frame can land a hair before the tile's clock starts (t < 0): treat that as t = 0
const add = d => def(Object.assign({}, d, { frame: t => d.frame(Math.max(0, t)) }));

/* ---------- local helpers ---------- */
// a 1-cell line (Bresenham)
function line(f, x0, y0, x1, y1, st) {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy;
  for (;;) { f.push([x0, y0, st]); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
  return f;
}
const clip = (f, cols, rows) => f.filter(c => c[0] >= 0 && c[1] >= 0 && c[0] < cols && c[1] < rows);
// one entry per cell, the last style wins (the engine sizes its crew from the list length)
const uniq = f => { const m = new Map(); for (const c of f) m.set(c[1] * 4096 + c[0], c); return [...m.values()]; };
const TAU = Math.PI * 2;


/* 1-4 ─ FOURIER EPICYCLES, MORE SUBJECTS
   Each outline was resampled evenly by arc length (1024 points) and run through an FFT in Python
   (pictures/encore-epi.json keeps the biggest terms, in tile cells). Same drawing as the treble clef:
   the circles spin, the last one's tip leaves the trail, then the whole thing winds back up. */
{
  let EPI = null; asset('/pictures/encore-epi.json').then(d => { EPI = d; });
  const DRAW = 9500, HOLD = 12500, BACK = 15800, LOOP = 16300, NS = 1000;
  const made = {};
  function build(name) {
    const e = EPI[name], [dx, dy] = e.dc, T = e.terms.map(([fr, re, im]) => ({ fr, re, im, r: Math.hypot(re, im) }));
    const chain = u => { let x = dx, y = dy; const pts = [[x, y]]; for (const c of T) { const a = TAU * c.fr * u, co = Math.cos(a), si = Math.sin(a); x += c.re * co - c.im * si; y += c.re * si + c.im * co; pts.push([x, y]); } return pts; };
    const tip = []; for (let j = 0; j <= NS; j++) { const p = chain(j / NS); tip.push(p[p.length - 1]); }
    return made[name] = { T, chain, tip, cols: e.cols, rows: e.rows };
  }
  const epi = (name, title, why, cols, rows) => add({ g: G, small: true, title, why, cols, rows, loop: LOOP, speed: 0.3,
    frame(t) {
      if (!EPI) return [];
      const E = made[name] || build(name), f = [];
      let u, circles = true, st = 'o';
      if (t < DRAW) u = t / DRAW;
      else if (t < HOLD) { u = 1; circles = t < DRAW + 250; st = 'i'; }
      else u = 1 - seg(t, HOLD, BACK);
      const n1 = Math.floor(u * NS);
      for (let j = 0; j < n1; j++) line(f, E.tip[j][0], E.tip[j][1], E.tip[j + 1][0], E.tip[j + 1][1], st);
      if (circles && t < BACK) {
        const pts = E.chain(u);
        E.T.forEach((c, k) => {
          const [x, y] = pts[k], [x2, y2] = pts[k + 1];
          if (c.r >= 2.4 && k < 9) { const nn = Math.ceil(c.r * 7); for (let j = 0; j < nn; j++) f.push([Math.round(x + c.r * Math.cos(j / nn * TAU)), Math.round(y + c.r * Math.sin(j / nn * TAU)), 'd']); }
          if (k < 24) line(f, x, y, x2, y2, 'm');
        });
        const p = pts[pts.length - 1]; f.push([Math.round(p[0]), Math.round(p[1]), 'i']);
      }
      return uniq(clip(f, cols, rows));
    } });
  epi('ohio', 'Circles draw Ohio', 'Seventy circles, each spinning at a whole-number speed, stacked end to end. Together they trace the border of Ohio: the ruler-straight survey lines, the Lake Erie shore, and the long wiggle of the Ohio River.', 48, 50);
  epi('pi', 'Circles draw pi', 'Sixty spinning circles trace the outline of a serif π, found with the same Fourier transform that turns a sound into its notes.', 50, 46);
  epi('horse', 'Circles draw a horse', 'A hundred and sixty spinning circles redraw one frame of Muybridge\'s 1878 galloping horse, rider and all.', 60, 44);
  epi('saturn', 'Circles draw a rocket', 'Ninety spinning circles trace the Saturn V to scale, from the F-1 engine bells and fins up to the escape tower.', 30, 76);
}


/* the tune shared by the music box and the player piano: the first eight bars of a public-domain melody, an
   octave up, with a bass note on beats one and three. Notes are diatonic steps from middle C (0 = C4). */
const TUNE = (() => {
  const mel = [[2, 1], [2, 1], [3, 1], [4, 1], [4, 1], [3, 1], [2, 1], [1, 1], [0, 1], [0, 1], [1, 1], [2, 1], [2, 1.5], [1, .5], [1, 2],
    [2, 1], [2, 1], [3, 1], [4, 1], [4, 1], [3, 1], [2, 1], [1, 1], [0, 1], [0, 1], [1, 1], [2, 1], [1, 1.5], [0, .5], [0, 2]];
  const out = []; let b = 0;
  for (const [k, d] of mel) { out.push({ b, k: k + 7, d: Math.min(d, 1.9) }); b += d; }
  const chords = ['C', 'G', 'C', 'G', 'C', 'G', 'C', 'GC'];
  chords.forEach((c, bar) => {
    const lo = c[0] === 'C' ? [0, 2] : [-3, -1];
    out.push({ b: bar * 4, k: lo[0], d: 1.8 });
    out.push({ b: bar * 4 + 2, k: c === 'GC' ? 0 : lo[1], d: 1.8 });
  });
  return out.sort((a, b) => a.b - b.b);
})();
const BARS = 32;   // beats in the tune


/* 5 ─ TURNTABLE: the arm cues, drops into the lead-in, tracks in to the run-out, and goes home */
{
  const cols = 48, rows = 36, cx = 19, cy = 18, RR = 14.4, PV = [41, 5], L = 21, REV = 1800, LOOP = 14000;
  const D = Math.hypot(PV[0] - cx, PV[1] - cy), ex = (PV[0] - cx) / D, ey = (PV[1] - cy) / D;
  // where the stylus sits when it's at radius rho on the record: the two circles' crossing on the near side
  const stylus = rho => { const a = (rho * rho - L * L + D * D) / (2 * D), h = Math.sqrt(Math.max(0, rho * rho - a * a)); const s1 = [cx + a * ex - h * ey, cy + a * ey + h * ex], s2 = [cx + a * ex + h * ey, cy + a * ey - h * ex]; return s1[1] > s2[1] ? s1 : s2; };
  const angOf = p => Math.atan2(p[1] - PV[1], p[0] - PV[0]);
  const REST = Math.PI / 2 + 0.06, IN = angOf(stylus(13.6)), OUT = angOf(stylus(5.6));
  // the record: vinyl, two quiet gaps between tracks, the run-out, and a still glint where the light catches the grooves
  const disc = [];
  for (let y = -15; y <= 15; y++) for (let x = -15; x <= 15; x++) {
    const r = Math.hypot(x, y); if (r > RR) continue;
    const a = Math.atan2(y, x), glint = r > 5.6 && (Math.abs(Math.sin(a + Math.PI / 4)) < 0.11);
    disc.push([cx + x, cy + y, r, a, r <= 3.3 ? 'L' : glint ? 's' : (Math.abs(r - 8.4) < 0.5 || Math.abs(r - 11.2) < 0.5) ? 'm' : 'd']);
  }
  const strobe = []; for (let y = -17; y <= 17; y++) for (let x = -17; x <= 17; x++) { const r = Math.hypot(x, y); if (r > 15.3 && r <= 16.3) strobe.push([cx + x, cy + y, Math.atan2(y, x)]); }
  add({ g: G, small: true, title: 'Lead-in to run-out', cols, rows, loop: LOOP, speed: 0.6,
    why: 'A turntable at thirty-three and a third. The tonearm swings out, drops into the lead-in groove and gets pulled slowly toward the label, the strobe dots on the platter rim crawling round as it spins.',
    frame(t) {
      const f = [], rot = TAU * t / REV;
      // plinth
      for (let x = 0; x < cols; x++) f.push([x, 0, 'm'], [x, rows - 1, 'm']);
      for (let y = 1; y < rows - 1; y++) f.push([0, y, 'm'], [cols - 1, y, 'm']);
      // platter rim with strobe dots (they turn with the platter), and the strobe lamp
      for (const [x, y, a] of strobe) { const u = (((a - rot) % (TAU / 18)) + TAU / 18) % (TAU / 18); f.push([x, y, u < TAU / 54 ? 'i' : 's']); }
      f.push([3, rows - 4, 'r']);
      // the record and its spinning two-tone label
      for (const [x, y, r, a, st] of disc) {
        if (st !== 'L') { f.push([x, y, st]); continue; }
        const u = (((a - rot) % TAU) + TAU) % TAU; f.push([x, y, r < 0.6 ? 'i' : u < Math.PI ? 'o' : 'y']);
      }
      // the arm: rest -> cue over the lead-in -> track in -> lift at the run-out -> home
      let ang;
      if (t < 1200) ang = REST;
      else if (t < 2600) ang = lerp(REST, IN, easeIO(seg(t, 1200, 2600)));
      else if (t < 11400) ang = angOf(stylus(lerp(13.6, 5.6, seg(t, 2900, 11400))));
      else if (t < 12200) ang = OUT + 0.012 * Math.sin(TAU * (t - 11400) / REV);   // the locked run-out groove nudges it
      else ang = lerp(OUT, REST, easeIO(seg(t, 12200, 13600)));
      const sx = PV[0] + L * Math.cos(ang), sy = PV[1] + L * Math.sin(ang);
      line(f, PV[0], PV[1], sx, sy, 'i');
      // headshell, angled off the arm; counterweight behind the pivot
      const hx = Math.cos(ang + 0.55), hy = Math.sin(ang + 0.55);
      line(f, sx, sy, sx - 2.4 * hx, sy - 2.4 * hy, 'i'); line(f, sx + 0.8 * Math.cos(ang - 1.2), sy + 0.8 * Math.sin(ang - 1.2), sx - 1.6 * hx + 0.8 * Math.cos(ang - 1.2), sy - 1.6 * hy + 0.8 * Math.sin(ang - 1.2), 'i');
      for (let k = 2; k <= 4; k++) for (const o of [-0.7, 0.7]) f.push([Math.round(PV[0] - k * Math.cos(ang) - o * Math.sin(ang)), Math.round(PV[1] - k * Math.sin(ang) + o * Math.cos(ang)), 'm']);
      for (let k = 0; k < 10; k++) f.push([Math.round(PV[0] + 1.7 * Math.cos(k / 10 * TAU)), Math.round(PV[1] + 1.7 * Math.sin(k / 10 * TAU)), 's']);
      f.push([PV[0], PV[1], 'i']);
      // the arm rest
      f.push([Math.round(PV[0] + (L - 4) * Math.cos(REST)) + 2, Math.round(PV[1] + (L - 4) * Math.sin(REST)), 's']);
      return uniq(clip(f, cols, rows));
    } });
}


/* 6 ─ CASSETTE: tape at constant speed, so the small reel spins fast and the big one slow, until they trade */
{
  const cols = 48, rows = 32, A = [15, 15], B = [32, 15], RH = 2.6, RM = 8.6, GL = [5, 27], GR = [42, 27];
  const PLAY = 9000, H1 = 600, REW = 1700, LOOP = PLAY + H1 + REW + 700;
  // tape length on the reels goes as pack area; each hub turns by (tape moved) / (pack radius)
  const area = RM * RM - RH * RH, LEN = 175, STEP = 10, n = Math.ceil(LOOP / STEP) + 1;
  const pAt = t => t < PLAY ? t / PLAY : t < PLAY + H1 ? 1 : t < PLAY + H1 + REW ? 1 - easeIO(seg(t, PLAY + H1, PLAY + H1 + REW)) : 0;
  const rL = p => Math.sqrt(RH * RH + (1 - p) * area), rR = p => Math.sqrt(RH * RH + p * area);
  const thL = new Float32Array(n), thR = new Float32Array(n);
  for (let k = 1; k < n; k++) { const p0 = pAt((k - 1) * STEP), p1 = pAt(k * STEP), ds = (p1 - p0) * LEN, pm = (p0 + p1) / 2; thL[k] = thL[k - 1] - ds / rL(pm); thR[k] = thR[k - 1] - ds / rR(pm); }
  // the tape leaves each pack on its outer side, tangent, heading for the guide pin in that bottom corner
  const tangent = (C, r, Gp, side) => { const a = Math.atan2(Gp[1] - C[1], Gp[0] - C[0]), d = Math.hypot(Gp[0] - C[0], Gp[1] - C[1]), b = a + side * Math.acos(Math.min(1, r / d)); return [C[0] + r * Math.cos(b), C[1] + r * Math.sin(b)]; };
  function reel(f, C, r, th) {
    const R = Math.ceil(r);
    for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { const d = Math.hypot(x, y); if (d <= r && d > RH + 0.5) f.push([C[0] + x, C[1] + y, 'o']); }
    for (let k = 0; k < 16; k++) f.push([Math.round(C[0] + RH * Math.cos(k / 16 * TAU)), Math.round(C[1] + RH * Math.sin(k / 16 * TAU)), 'i']);
    for (let k = 0; k < 3; k++) { const a = th + k * TAU / 3; f.push([Math.round(C[0] + 1.45 * Math.cos(a)), Math.round(C[1] + 1.45 * Math.sin(a)), 'i']); }
  }
  add({ g: G, small: true, title: 'Side A', cols, rows, loop: LOOP, speed: 0.5,
    why: 'A clear cassette playing one side. The tape runs past the head at a constant speed, so the nearly empty reel has to spin fast while the full one barely turns, until they trade places. Then it rewinds.',
    frame(t) {
      const f = [], k = Math.min(n - 1, Math.round(t / STEP)), p = pAt(t), a = rL(p), b = rR(p);
      // shell, with rounded corners, the head opening along the bottom, five screws, and a label stripe
      for (let x = 2; x < cols - 2; x++) f.push([x, 0, 'm'], [x, rows - 1, 'm']);
      for (let y = 2; y < rows - 2; y++) f.push([0, y, 'm'], [cols - 1, y, 'm']);
      f.push([1, 1, 'm'], [cols - 2, 1, 'm'], [1, rows - 2, 'm'], [cols - 2, rows - 2, 'm']);
      line(f, 12, rows - 1, 14, rows - 3, 'm'); line(f, 14, rows - 3, 33, rows - 3, 'm'); line(f, 33, rows - 3, 35, rows - 1, 'm');
      for (const [x, y] of [[3, 2], [44, 2], [3, 29], [44, 29], [23, 24]]) f.push([x, y, 's']);
      for (let x = 8; x <= 39; x++) f.push([x, 3, 'y']);
      // the tape: off the left pack, round the guide, along the bottom past the head, up onto the right pack
      const tL = tangent(A, a, GL, 1), tR = tangent(B, b, GR, -1);
      line(f, tL[0], tL[1], GL[0], GL[1], 'o'); line(f, GL[0], GL[1], GR[0], GR[1], 'o'); line(f, GR[0], GR[1], tR[0], tR[1], 'o');
      f.push([GL[0], GL[1], 'i'], [GR[0], GR[1], 'i']);
      reel(f, A, a, thL[k]); reel(f, B, b, thR[k]);
      return uniq(clip(f, cols, rows));
    } });
}


/* 7 ─ MUSIC BOX: a pinned drum turns, and every pin flicks a tooth of the steel comb */
{
  const cols = 42, rows = 32, NT = 15, X0 = 6, cy = 11, R = 8, TIP = 20, BEAT = 330, LOOP = BARS * BEAT;
  const TC = Math.PI / 2 - 0.25;   // where on the drum the comb tips sit
  const tx = j => X0 + 2 * j;      // tooth j plays diatonic note j - 3 (G3 .. F5)
  const len = j => 3 + Math.round((NT - 1 - j) * 0.36);
  const pins = TUNE.map(n => ({ b: n.b, j: n.k + 3 }));
  add({ g: G, small: true, title: 'Pins and comb', cols, rows, loop: LOOP, speed: 0.5,
    why: 'A music box seen from above. Every pin on the brass drum is one note; as the drum turns, each pin bends a tooth of the steel comb and lets it go, short teeth high, long teeth low. A little fan on the end keeps the speed even.',
    frame(t) {
      const f = [], nb = t / BEAT;
      // the drum: its ends and far edge in brass; the near edge is hidden by the comb
      for (let x = X0 - 2; x <= tx(NT - 1) + 2; x++) f.push([x, cy - R - 1, 'y']);
      for (let y = cy - R; y <= cy + R; y++) f.push([X0 - 2, y, 'y'], [tx(NT - 1) + 2, y, 'y']);
      // ribs around the drum, turning with it (they crowd together at the edges, as on a cylinder)
      for (let r = 0; r < 10; r++) { let th = ((TC + TAU * (r / 10 + nb / BARS)) % TAU + TAU) % TAU; if (th > Math.PI) th -= TAU; if (th > -Math.PI / 2 && th < Math.PI / 2) { const y = Math.round(cy + R * Math.sin(th)); for (let x = X0 - 1; x <= tx(NT - 1) + 1; x++) f.push([x, y, 'd']); } }
      // pins on the visible half of the drum; foreshortening bunches them up at the top and bottom
      const plucked = new Map();
      for (const p of pins) {
        let d = ((p.b - nb) % BARS + BARS) % BARS; if (d > BARS / 2) d -= BARS;
        const th = TC - TAU * d / BARS;
        if (th > -Math.PI / 2 && th < Math.PI / 2) f.push([tx(p.j), Math.round(cy + R * Math.sin(th)), d > -0.4 && d < 0.6 ? 'y' : 'i']);
        const since = -d * BEAT; if (since >= 0 && since < 420) plucked.set(p.j, since);
      }
      // the comb: teeth graded long (bass, left) to short (treble, right), on a stepped base plate
      for (let j = 0; j < NT; j++) {
        const x = tx(j), base = TIP + len(j), s = plucked.get(j), ring = s != null;
        const wob = ring && s < 260 ? (Math.floor(s / 45) % 2 ? 1 : -1) : 0;
        for (let y = TIP; y < base; y++) f.push([x + (y < TIP + 2 ? wob : 0), y, ring ? 'y' : 'i']);
        for (let y = base; y < rows; y++) for (const xx of [x, x + 1]) if (xx <= tx(NT - 1) + 1) f.push([xx, y, 'm']);
      }
      for (let y = TIP + len(0); y < rows; y++) f.push([X0 - 1, y, 'm']);
      // the air-brake fan on the end of the drive, spinning fast
      const fa = t / 38; f.push([cols - 4, cy, 'm'], [cols - 5, cy, 's']);
      for (const c of [-2, -1, 1, 2]) f.push([Math.round(cols - 3 + c * Math.cos(fa)), Math.round(cy + c * Math.sin(fa) * 0.9), 'i']);
      return uniq(clip(f, cols, rows));
    } });
}


/* 8 ─ PLAYER PIANO: a paper roll slides down over the tracker bar, and every hole that crosses it plays a key */
{
  const NK = 15, cols = 3 * NK + 1, PT = 4, PB = 17, TR = 18, KT = 24, KH = 8, rows = KT + KH + 2, RPB = 3, BEAT = 330, LOOP = BARS * BEAT;
  const kx = j => 1 + 3 * j;   // key j is diatonic note j - 3 (G3 .. F5)
  const black = j => [0, 1, 3, 4, 5].includes(((j - 3) % 7 + 7) % 7) && j < NK - 1;
  add({ g: G, small: true, title: 'Player piano', cols, rows, loop: LOOP, speed: 0.45,
    why: 'A paper roll slides down over a brass tracker bar. Wherever a punched slot passes over the bar, air rushes through and that key goes down, held for as long as the slot is long.',
    frame(t) {
      const f = [], nb = t / BEAT;
      // the paper: full where it isn't punched (holes are truly empty)
      const holes = new Set();
      for (const n of TUNE) for (const m of [-1, 0, 1]) {
        const s = n.b + m * BARS, top = TR - (s + n.d - nb) * RPB + 1, bot = TR - (s - nb) * RPB;
        for (let y = Math.ceil(top); y <= Math.floor(bot); y++) if (y >= PT && y <= PB) { holes.add(y * 4096 + kx(n.k + 3)); holes.add(y * 4096 + kx(n.k + 3) + 1); }
      }
      for (let y = PT; y <= PB; y++) for (let x = 0; x < cols; x++) if (!holes.has(y * 4096 + x)) f.push([x, y, 's']);
      // supply spool on top, take-up spool under the tracker bar; a seam on each turns as the paper moves
      const seam = (nb * RPB / 6) % 1;
      for (const [y0, dir] of [[1, 1], [TR + 2, -1]]) {
        for (let x = 1; x < cols - 1; x++) for (let y = y0; y < y0 + 2; y++) f.push([x, y, 'm']);
        const sy = y0 + Math.floor(((dir > 0 ? seam : 1 - seam) * 2) % 2);
        for (let x = 1; x < cols - 1; x++) f.push([x, sy, 's']);
        for (let y = y0 - 1; y <= y0 + 2; y++) f.push([0, y, 'y'], [cols - 1, y, 'y']);
      }
      // tracker bar, one port per key
      for (let x = 0; x < cols; x++) if ((x - 1) % 3 === 2 || x === 0) f.push([x, TR, 'y']); else f.push([x, TR, 'm']);
      // keys: a key is down while its slot is over the bar
      const down = new Set(); for (const n of TUNE) for (const m of [-1, 0, 1]) { const s = n.b + m * BARS; if (nb >= s && nb < s + n.d - 0.12) down.add(n.k + 3); }
      for (let j = 0; j < NK; j++) { const d = down.has(j), y0 = KT + (d ? 1 : 0); for (let y = y0; y < y0 + KH; y++) f.push([kx(j), y, d ? 'o' : 'i'], [kx(j) + 1, y, d ? 'o' : 'i']); }
      for (let j = 0; j < NK; j++) if (black(j)) for (let y = KT; y < KT + 4; y++) f.push([kx(j) + 2, y, 'm'], [kx(j) + 3, y, 'm']);
      return uniq(clip(f, cols, rows));
    } });
}


/* 9 ─ DAM BREAK, COLOURED BY SPEED: Sebastian Lague-style SPH, then a ball of water dropped into the pool
   1157 particles, 2D SPH as in Lague's "Coding Adventure: Simulating Fluids": density and near-density from
   spiky kernels at predicted positions, symmetric pressure and near-pressure, viscosity; 30 substeps per 40ms
   frame. Too slow for page load, so it was run once in Python (numpy + a k-d tree) and baked into
   encore-splash.bin: u16 W,H,F,N,gateFrame,dropFrame, then per frame a W*H bitmap of the cells the particles
   own (a particle that rounds onto a taken cell takes the nearest free one) and a 4-bit speed class per lit cell. */
{
  let SPL = null;
  assetBin('/pictures/encore-splash.bin').then(buf => {
    const dv = new DataView(buf), W = dv.getUint16(0, true), H = dv.getUint16(2, true), F = dv.getUint16(4, true), GF = dv.getUint16(8, true);
    const u = new Uint8Array(buf), BM = Math.ceil(W * H / 8), offs = []; let o = 12;
    for (let k = 0; k < F; k++) { offs.push(o); let c = 0; for (let i = 0; i < BM; i++) { let v = u[o + i]; while (v) { c += v & 1; v >>= 1; } } o += BM + Math.ceil(c / 2); }
    SPL = { W, H, F, GF, u, BM, offs, cache: new Array(F) };
  });
  const CLS = 'bgyor';
  function cells(k) {
    const S = SPL; if (S.cache[k]) return S.cache[k];
    const out = [], o = S.offs[k], u = S.u; let n = 0;
    for (let i = 0; i < S.W * S.H; i++) if (u[o + (i >> 3)] & (128 >> (i & 7))) { const c = u[o + S.BM + (n >> 1)]; out.push([i % S.W + 1, Math.floor(i / S.W), CLS[n & 1 ? c & 15 : c >> 4]]); n++; }
    return S.cache[k] = out;
  }
  const W = 84, H = 56, cols = W + 2, rows = H + 1, FMS = 40, F = 237, HOLD = 1300, PLAY = F * FMS, AFTER = 700, REW = 4;
  const LOOP = HOLD + PLAY + AFTER + PLAY / REW + 300, GX = 32;
  add({ g: G, title: 'Dam break, by speed', cols, rows, loop: LOOP, speed: 0.35,
    why: 'Eleven hundred particles of water, each pushing on its neighbours, coloured by how fast they move: blue at rest, then green, gold, orange, red. The dam lets go and slams the far wall; then a ball of water drops into the sloshing pool. Then it all rewinds.',
    frame(t) {
      const f = []; if (!SPL) return f;
      let k, gate = 0;
      if (t < HOLD) { k = 0; gate = 1; }
      else if (t < HOLD + PLAY) { k = Math.floor((t - HOLD) / FMS); gate = k < SPL.GF ? 1 - seg(k, 0, SPL.GF) : 0; }
      else if (t < HOLD + PLAY + AFTER) k = F - 1;
      else { const e = t - HOLD - PLAY - AFTER; k = Math.max(0, F - 1 - Math.floor(e * REW / FMS)); gate = seg(e, PLAY / REW - 100, PLAY / REW + 300); }
      k = Math.min(SPL.F - 1, k);
      for (const c of cells(k)) f.push(c);
      // the tank, and the gate that lifts out of it
      for (let y = 6; y < H; y++) f.push([0, y, 'm'], [cols - 1, y, 'm']);
      for (let x = 0; x < cols; x++) f.push([x, H, 'm']);
      if (gate > 0) { const lift = Math.round((1 - gate) * 30); for (let y = 18; y < H; y++) if (y - lift >= 0) f.push([GX, y - lift, 'm']); }
      return uniq(f);
    } });
}
})();
