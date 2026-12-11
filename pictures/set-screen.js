(() => {
setName('screen');

/* Bad Apple!!, the whole thing, as moving contour lines.
   screen-badapple.bin: 6,572 frames of 80x60, 2-bit grey, run-length bytes v<<6 | (run-1), runs flowing across frames.
   Each frame we light only the edge of the white shapes; dots slide along as the silhouettes move. */
const W = 80, H = 60, FPS = 30, CELLS = W * H;
let RLE = null, START = null, FRAMES = 0;
assetBin('/pictures/screen-badapple.bin').then(buf => {
  RLE = new Uint8Array(buf);
  let total = 0; for (const b of RLE) total += (b & 63) + 1;
  FRAMES = Math.floor(total / CELLS);
  START = new Int32Array(FRAMES * 2); let pos = 0, f = 0;
  for (let i = 0; i < RLE.length && f < FRAMES; i++) {
    const run = (RLE[i] & 63) + 1;
    while (f < FRAMES && f * CELLS < pos + run) { START[f * 2] = i; START[f * 2 + 1] = f * CELLS - pos; f++; }
    pos += run;
  }
});
const px = new Uint8Array(CELLS);
function decode(f) {
  let i = START[f * 2], skip = START[f * 2 + 1], n = 0;
  while (n < CELLS) { const b = RLE[i++], v = b >> 6; let run = (b & 63) + 1 - skip; skip = 0; while (run-- > 0 && n < CELLS) px[n++] = v >= 2 ? 1 : 0; }
}
const lit = (x, y) => x < 0 || y < 0 || x >= W || y >= H ? null : px[y * W + x];
def({
  g: 'Bad Apple!!',
  title: 'Bad Apple!!, all of it',
  why: 'All 3 minutes 39 seconds, 6,572 frames, drawn as moving outlines: every dot sits on the edge between light and shadow and slides as the shapes change. The internet has played this on oscilloscopes and calculators. Now it plays on your dots.',
  cols: W, rows: H, intro: 0, speed: 0.25, loop: Math.round(6572 / FPS * 1000),
  frame(t) {
    const out = [];
    if (!FRAMES) return out;
    decode(clamp(Math.floor(t / 1000 * FPS), 0, FRAMES - 1));
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (!px[y * W + x]) continue;
      if (lit(x + 1, y) === 0 || lit(x - 1, y) === 0 || lit(x, y + 1) === 0 || lit(x, y - 1) === 0) out.push([x, y, 'i']);
    }
    return out;
  },
});

/* ---------- emergence: simple rules, all of the beauty ---------- */
let gas, dl;
asset('/pictures/screen-gas.json').then(d => {
  gas = d.f.map(h => { const cells = []; for (let b = 0; b < h.length; b += 2) { const v = parseInt(h.substr(b, 2), 16); for (let k = 0; k < 8; k++) if (v & (128 >> k)) { const n = b * 4 + k; cells.push([n % d.w, (n / d.w) | 0]); } } return cells; });
});
asset('/pictures/screen-dla.json').then(d => dl = d);

def({
  g: 'Emergence', small: true,
  title: 'Oil and water',
  why: 'A thousand dots that like being next to each other, jiggling at random. Nobody tells them to clump, and they clump anyway: little droplets merge into big ones. It’s the same physics as a vinaigrette separating.',
  cols: 72, rows: 44, intro: 0, speed: 0.6, loop: 110 * 110 + 3500,
  frame(t) { const f = gas[clamp(Math.floor(t / 110), 0, gas.length - 1)]; return f.map(([x, y]) => [x, y, 'i']); },
});

def({
  g: 'Emergence',
  title: 'Two slits',
  why: 'A wave rolls into a wall with two gaps and comes out the other side as two waves that overlap. Where crest meets crest you get a dot; where crest meets trough, nothing. That’s why the wave comes out in beams. Young, 1801.',
  cols: 96, rows: 56, intro: 0, speed: 0.5, loop: 16000,
  frame(t) {
    const wall = 20, s1 = 21, s2 = 35, k = 0.85, w = 0.0034, front = t * 0.011, out = [];
    for (let y = 0; y < 56; y++) { if (Math.abs(y - s1) > 1 && Math.abs(y - s2) > 1) out.push([wall, y, 'm']); }
    for (let y = 0; y < 56; y++) for (let x = 0; x < 96; x++) {
      if (x === wall) continue;
      if (x < wall) { if (x < front && Math.cos(k * x - w * t) > 0.93) out.push([x, y, 'i']); continue; }
      const r1 = Math.hypot(x - wall, y - s1), r2 = Math.hypot(x - wall, y - s2), reach = front - wall;
      const a = r1 < reach ? Math.cos(k * (wall + r1) - w * t) : 0, b = r2 < reach ? Math.cos(k * (wall + r2) - w * t) : 0;
      if (a + b > 1.5) out.push([x, y, 'i']);
    }
    return out;
  },
});

def({
  g: 'Emergence', small: true,
  title: 'Coral from a pile',
  why: 'Dots leave the pile, wander at random, and freeze the moment they touch the crystal. Nobody draws the branches. It’s called diffusion-limited aggregation, and frost and lightning grow the same way.',
  cols: 72, rows: 60, intro: 0, speed: 0.4, loop: 192 * 45 + 900 + 3500,
  frame(t) {
    const out = [[dl.seed[0], dl.seed[1], 'o']], D = 45, STEP = 55, n = dl.p.length;
    for (let j = 0; j < n; j++) {
      const p = dl.p[j], steps = p.length / 2, k = Math.floor((t - j * D) / STEP);
      if (k < 0) break;
      if (k >= steps - 1) out.push([p[p.length - 2], p[p.length - 1], k < steps + 6 ? 'y' : 'i']);
      else out.push([p[k * 2], p[k * 2 + 1], 'm']);
    }
    return out;
  },
});
})();
