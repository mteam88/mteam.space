// fast frames & motion (Dec 9 board, round 2)
(() => {
setName('motion');
const G = 'Fast frames & motion';

/* ---------- local helpers ---------- */
// a 1-cell line (Bresenham)
function line(f, x0, y0, x1, y1, st) {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy;
  for (;;) { f.push([x0, y0, st]); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
  return f;
}
// a filled disc; r2 is the squared radius (10 gives a round 7-wide ball)
function disc(f, cx, cy, r2, st) {
  cx = Math.round(cx); cy = Math.round(cy); const r = Math.ceil(Math.sqrt(r2));
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r2) f.push([cx + x, cy + y, st]);
  return f;
}
const easeOut = k => 1 - Math.pow(1 - k, 3);
// seeded PRNG for precomputed simulations
const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };


/* 1 ─ NEWTON'S CRADLE: "momentum is provably conserved" */
def({ g: G, title: 'Momentum is provably conserved', data: 'Your Bend2 physics post, "momentum is provably conserved". Could replay whenever that post gets a new like.',
  why: 'Your Bend2 post as a desk toy. A crew member hauls the first ball back on a rope and lets go; every clack hands the momentum down the line. The swinging ball leaves a strobe-photo ghost, and the line finishes when it settles.',
  cols: 92, rows: 62, intro: 0, loop: 15000, speed: 1, linger: t => t > 2650 && t < 12600, frame(t) {
    const f = [], cx = 46, top = 8, L = 26, gy = 46, gap = 7;
    const piv = k => cx + (k - 2) * gap;
    // swing: release at 2600, quarter period q; amplitude decays a little every clack and settles by the end
    const rel = 2600, q = 470, A0 = 0.66;
    const ang = tt => { // [left angle, right angle] in radians, left negative
      if (tt < 1000) return [0, 0];
      if (tt < rel) return [-A0 * easeOut(seg(tt, 1000, 2400)), 0];
      const s = tt - rel; if (s < q) return [-A0 * Math.cos(Math.PI / 2 * s / q), 0];
      const k = Math.floor((s - q) / (2 * q)) + 1, u = ((s - q) % (2 * q)) / (2 * q);
      const A = A0 * Math.pow(0.88, k) * (1 - seg(tt, 11600, 13200)), th = A * Math.sin(Math.PI * u);
      return k % 2 ? [0, th] : [-th, 0];
    };
    const ballAt = (k, a) => [piv(k) + Math.sin(a) * L, top + Math.cos(a) * L];
    // a ball is a ring plus a highlight: a moving ring hands its dots to the next cell over, so it stays crisp
    const ball = (bx, by, st) => { bx = Math.round(bx); by = Math.round(by); for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) { const r = x * x + y * y; if (r <= 10 && r > 2) f.push([bx + x, by + y, st]); } if (st === 'i') f.push([bx - 1, by - 1, 'i']); };
    // strobe: one exposure 90ms behind, dim. With linger on, the dots it sheds stay where they fell,
    // so each swing paints a faint long-exposure arc, like an Edgerton photo
    if (t > rel) { const [a0, a1] = ang(t - 90); if (a0 || a1) { const k = a0 ? 0 : 4; const [gx, gy2] = ballAt(k, a0 || a1); ball(gx, gy2, 'd'); } }
    // the frame: a top bar on two posts, a heavy base
    for (let x = cx - 36; x <= cx + 36; x++) f.push([x, top - 1, 'm']);
    for (let y = top - 1; y < gy; y++) f.push([cx - 36, y, 'm'], [cx + 36, y, 'm']);
    for (let x = cx - 40; x <= cx + 40; x++) f.push([x, gy, 'm'], [x, gy + 1, 's']);
    // balls and strings
    const [aL, aR] = ang(t);
    for (let k = 0; k < 5; k++) {
      const a = k === 0 ? aL : k === 4 ? aR : 0, [bx, by] = ballAt(k, a);
      line(f, piv(k), top, piv(k) + Math.sin(a) * (L - 4), top + Math.cos(a) * (L - 4), 'm');
      ball(bx, by, 'i');
    }
    // the hauler: walks in under the balls, hauls the first one back on a rope, lets go, watches
    const [bx0, by0] = ballAt(0, aL);
    if (t < 1000) walker(f, t, lerp(-6, 22, seg(t, 0, 1000)), gy - 7);
    else if (t < rel) {
      const mx = Math.round(lerp(22, 12, easeOut(seg(t, 1000, 2400))));
      man(f, Math.floor(t / 200) % 2 ? 'up' : 'up2', mx, gy - 7);
      line(f, mx + 4, gy - 7, bx0, by0 + 4, 's');
    } else { man(f, t < rel + 700 ? 'up' : 'stand', 12, gy - 7); line(f, 16, gy - 5, 19, gy - 1, 's'); }
    // clack: a little flash over the contact, left pair on even swings, right pair on odd
    const s = t - rel;
    if (s > q && t < 12400) { const k = Math.floor((s - q) / (2 * q)), u = (s - q) % (2 * q); if (u < 130) { const ix = Math.round(k % 2 ? piv(3) + gap / 2 : piv(0) + gap / 2), iy = top + L - 5; for (const [ox, oy] of [[0, -1], [0, -2], [-2, 0], [2, 0], [-3, -2], [3, -2]]) f.push([ix + ox, iy + oy, 'y']); } }
    // the post, set under it after the first clack
    if (t > rel + q) {
      const p = seg(t, rel + q, rel + q + 1400), p2 = seg(t, rel + q + 900, rel + q + 2300), out = seg(t, 13400, 14400);
      const a = T('MOMENTUM IS'), b = T('PROVABLY CONSERVED');
      put(f, part(a, p * (1 - out), leftward), cx - (a.w >> 1), gy + 4, 'i');
      put(f, part(b, p2 * (1 - out), leftward), cx - (b.w >> 1), gy + 11, 'i');
    }
    return f;
  } });


/* 2 ─ MUYBRIDGE'S PIGEONS: a flock flapping in place, the ground racing under them, ghosts on */
let PIG = null; asset('/pictures/motion-pigeon.json').then(p => { PIG = p; });
def({ g: G, title: 'Fast frames: pigeons', data: 'Public-domain Muybridge: his pigeon tracings from Animal Locomotion (1887). Twelve drawings of one bird.',
  why: 'The horse\'s sequel. One Muybridge pigeon, 12 drawings, flipped 12 times a second and copied three times, each a third of a wingbeat apart. The camera flies along with them, so the fence posts race underneath, and every wingbeat leaves a dim ghost of where the wings just were.',
  cols: 96, rows: 62, intro: 0, loop: 13000, speed: 0.6, linger: t => t > 1500 && t < 10500, frame(t) {
    const f = []; if (!PIG) return f;
    const flock = [[3, 17, 0], [33, 1, 4], [61, 20, 8]], gy = 56;
    // builds up from the pile, flies, then settles back down
    const shown = t < 1600 ? seg(t, 0, 1500) : t > 10600 ? 1 - seg(t, 10700, 12400) : 1;
    flock.forEach(([x0, y0, ph], j) => {
      const k = t < 1600 || t > 10400 ? ph : (Math.floor((t - 1600) / 80) + ph) % 12;
      const sh = rows(PIG[k]), y = y0 + Math.round(Math.sin(t / 1300 + j * 2));
      put(f, shown < 1 ? part(sh, shown, upward) : sh, x0, y);
    });
    // the ground, racing by: fence posts and a rail
    const run = t < 1600 ? 0 : t < 10400 ? (t - 1600) * 0.018 : 8800 * 0.018;
    for (let x = 0; x < 96; x++) { f.push([x, gy, 's']); const p = ((x + run) % 12 + 12) % 12; if (p < 1) for (let y = gy - 4; y < gy; y++) f.push([x, y, 'm']); }
    if (t > 1800 && t < 11000) ctext(f, 'PIGEONS IN FLIGHT, 1887', 96, gy + 3, 'm');
    return f;
  } });


/* 3 ─ MURMURATION: one starling per agent session today; a hawk dives through */
// the hawk's stoop, in 40ms steps: in from the top right, through the flock, out the left
const starHawk = s => { const k = (s - 170) / 110; return k < 0 || k > 1 ? null : [lerp(104, -10, k), 1 + 34 * Math.sin(k * Math.PI)]; };
// The flock is a seeded boids simulation. It's too slow to run on page load (~600ms), so it was run once and
// baked into motion-starlings.json (210 steps of 80ms, half-cell precision, last steps blended into the first so
// the loop has no seam). This is the exact code that produced it; it isn't called at runtime.
function simulateStarlings() {
  const N = 302, S = 420, C = 50, dt = 1; // 40ms steps; C extra steps to stitch the loop
  const rnd = mulberry(73025);
  const px = new Float32Array(N), py = new Float32Array(N), vx = new Float32Array(N), vy = new Float32Array(N);
  for (let i = 0; i < N; i++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * 14; px[i] = 40 + Math.cos(a) * r * 2; py[i] = 18 + Math.sin(a) * r * 0.6; vx[i] = .6 + (rnd() - .5) * .3; vy[i] = (rnd() - .5) * .2; }
  const out = [];
  for (let s = -C; s < S + C; s++) {
    // a wandering roost point keeps the flock in frame and makes it pour back and forth
    const tx = 48 + 24 * Math.sin(s / 67) + 5 * Math.sin(s / 19), ty = 17 + 6 * Math.sin(s / 41 + 1);
    const hk = starHawk(s);
    for (let i = 0; i < N; i++) {
      let cx = 0, cy = 0, ax = 0, ay = 0, sx = 0, sy = 0, n = 0;
      for (let j = 0; j < N; j++) { if (j === i) continue; const dx = px[j] - px[i], dy = py[j] - py[i], d2 = dx * dx + dy * dy * 1.8; if (d2 < 90) { cx += dx; cy += dy; ax += vx[j]; ay += vy[j]; n++; if (d2 < 11) { sx -= dx / (d2 + .5); sy -= dy / (d2 + .5); } } }
      let fx = 0, fy = 0;
      if (n) { fx += cx / n * .003 + (ax / n - vx[i]) * .12; fy += cy / n * .003 + (ay / n - vy[i]) * .12; }
      fx += sx * .07; fy += sy * .07;
      // steer toward the roost (a heading, not a spring, so the flock isn't squeezed into a ball)
      { const dx = tx - px[i], dy = (ty - py[i]) * 1.6, d = Math.hypot(dx, dy) + 1e-3, w = Math.min(1, d / 14); fx += (dx / d * .9 * w - vx[i]) * .035; fy += (dy / d * .9 * w - vy[i]) * .035; }
      if (px[i] < 6) fx += .04; if (px[i] > 90) fx -= .04;
      if (hk) { const dx = px[i] - hk[0], dy = py[i] - hk[1], d2 = dx * dx + dy * dy; if (d2 < 300) { fx += dx / (d2 + 4) * 2.4; fy += dy / (d2 + 4) * 2.4; } }
      if (py[i] < 3) fy += .09; if (py[i] > 34) fy -= .07;
      vx[i] += fx; vy[i] += fy;
      const sp = Math.hypot(vx[i], vy[i]), mx = 1.1, mn = .5; if (sp > mx) { vx[i] *= mx / sp; vy[i] *= mx / sp; } else if (sp < mn) { vx[i] *= mn / sp; vy[i] *= mn / sp; }
    }
    for (let i = 0; i < N; i++) { px[i] += vx[i] * dt; py[i] += vy[i] * dt; }
    out.push({ x: Float32Array.from(px), y: Float32Array.from(py) });
  }
  return { N, S, C, out };
}
let STAR = null;
asset('/pictures/motion-starlings.json').then(d => { const b = atob(d.b64), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); STAR = { n: d.n, m: d.steps, ms: d.ms, u }; });
def({ g: G, title: 'Starlings over Columbus', data: 'Agent sessions you started today (~300; 225–380 a day). The flock size is the count.',
  why: 'A murmuration where every starling is one agent session you started today, about 300. It pours across the sky over a little Columbus skyline, and when a hawk dives through, the flock splits around it and folds back together.',
  cols: 96, rows: 62, intro: 0, loop: 16800, frame(t) {
    const f = []; if (!STAR) return f;
    const { n: N, m, ms, u } = STAR, s = (t / ms) % m, i0 = Math.floor(s), i1 = (i0 + 1) % m, k = s - i0;
    const at = (j, si) => [u[(si * N + j) * 2] / 2 - 20, u[(si * N + j) * 2 + 1] / 2 - 20];
    // skyline first: the LeVeque Tower in the middle, lit windows that come and go
    const gy = 58, sky = [[4, 9], [10, 6], [15, 12], [23, 8], [28, 14], [36, 7], [41, 10], [56, 13], [63, 9], [70, 15], [79, 8], [85, 11]];
    for (const [x0, h] of sky) for (let x = x0; x < x0 + (h > 11 ? 6 : 5); x++) for (let y = gy - h; y < gy; y++) {
      const win = (x - x0) % 2 === 1 && (gy - y) % 2 === 0 && y > gy - h + 1;
      f.push([x, y, win ? (hr(x * 7 + y * 13 + Math.floor(t / 2100 + x)) > .62 ? 'y' : 'd') : 'd']);
    }
    const lev = ['...m...', '...m...', '..mmm..', '..mmm..', '.mmmmm.', '.mmmmm.', '.mmmmm.', 'mmmmmmm'];
    put(f, rows(lev), 46, gy - 30 - lev.length);
    for (let y = gy - 30; y < gy; y++) for (let x = 46; x < 53; x++) f.push([x, y, (x === 48 || x === 50) && y % 3 === 0 && hr(y * 3 + x + Math.floor(t / 1700)) > .4 ? 'y' : 'm']);
    for (let x = 0; x < 96; x++) f.push([x, gy, 's']);
    const hk = starHawk(t / 40); if (hk) { const hx = Math.round(hk[0]), hy = Math.round(hk[1]) + 2; put(f, rows(['oo.....oo', '..oo.oo..', '....o....']), hx - 4, hy - 1); }
    // the flock: every bird gets its own cell (a bird that lands on a taken cell steps to the nearest free one),
    // so the count never changes and no dots commute to the pile. Where birds crowd, the flock reads brighter.
    const taken = new Set(f.map(c => c[1] * 96 + c[0])), raw = [], dens = new Map();
    for (let j = 0; j < N; j++) {
      const p = at(j, i0), q = at(j, i1), x = clamp(Math.round(lerp(p[0], q[0], k)), 0, 95), y = clamp(Math.round(lerp(p[1], q[1], k)) + 2, 0, 56);
      raw.push([x, y]); dens.set(y * 96 + x, (dens.get(y * 96 + x) || 0) + 1);
    }
    const ring = []; for (let r = 1; r <= 4; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (Math.max(Math.abs(dx), Math.abs(dy)) === r) ring.push([dx, dy]);
    for (const [x, y] of raw) {
      let cx = x, cy = y, bump = false;
      if (taken.has(cy * 96 + cx)) { bump = true; for (const [dx, dy] of ring) { const nx = x + dx, ny = y + dy; if (nx >= 0 && nx < 96 && ny >= 0 && ny < 57 && !taken.has(ny * 96 + nx)) { cx = nx; cy = ny; break; } } }
      let nb = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) nb += dens.get((y + dy) * 96 + x + dx) || 0;
      taken.add(cy * 96 + cx); f.push([cx, cy, nb > 4 ? 'i' : nb > 2 ? 'h' : 's']);
    }
    const lab = T('302 AGENT SESSIONS TODAY'); put(f, lab, 48 - (lab.w >> 1), gy + 2, 'm');
    return f;
  } });


/* 4 ─ FIREWORKS: the 11K milestone */
const K11 = scale(T('11K'), 3); // 216 seats: the embers of two 60-spark shells take 120, the pile sends up the rest
def({ g: G, title: 'Eleven thousand', data: 'X followers: 10.7K now. Plays once, the day you cross 11,000.',
  why: 'For the next follower milestone. A crew member lights two fuses; each rocket climbs on a tail made of its own sparks and bursts. The embers drift down and hang there, and then all 216 of them rise and take their seats in 11K.',
  cols: 96, rows: 64, intro: 0, loop: 13000, speed: 0.9, frame(t) {
    const f = [], gy = 58, g = 0.000026, n = 60; // gravity in cells per ms²
    const shells = [{ x: 22, lt: 1000, bx: 28, by: 16, col: ['p', 'o'] }, { x: 72, lt: 2400, bx: 66, by: 13, col: ['b', 'g'] }];
    const T3 = 6300, ox = 48 - (K11.w >> 1), oy = 12;
    // the crew: one man walks the line lighting fuses, then stands back to watch
    let mx; if (t < 1000) mx = lerp(-4, 16, seg(t, 0, 800)); else if (t < 2400) mx = lerp(16, 66, seg(t, 1300, 2200)); else mx = lerp(66, 45, seg(t, 2700, 4000));
    const lighting = shells.some(s => t > s.lt - 250 && t < s.lt + 80), walking = (t < 800 || (t > 1300 && t < 2200) || (t > 2700 && t < 4000));
    man(f, lighting ? 'up2' : t > T3 + 1300 && t < 11800 ? (Math.floor(t / 260) % 2 ? 'up' : 'stand') : walking && Math.floor(t / 140) % 2 ? 'walk' : 'stand', Math.round(mx), gy - 7);
    if (lighting) f.push([Math.round(mx) + 4, gy - 8, 'y']);
    const sparks = [];
    shells.forEach((s, si) => {
      for (let y = gy - 3; y < gy; y++) f.push([s.x, y, 'm'], [s.x + 2, y, 'm']); // the tube
      const rise = 1000, l0 = s.lt + 300, bt = l0 + rise;
      if (t > s.lt && t < l0 && Math.floor(t / 60) % 2) f.push([s.x + 1, gy - 4, 'o']); // fuse
      // the climb: the rocket's tail is its own 60 sparks, two abreast, stretched along the path so far
      const head = k => [lerp(s.x + 1, s.bx, k), lerp(gy - 4, s.by, k)];
      const tail = (i, tt) => { const k = easeOut(seg(tt, l0, bt)), r = Math.floor(i / 2), [hx, hy] = head(k), len = (gy - 4 - hy) / 30 * .8 + .05, [bx2] = head(Math.max(0, k - r * .012));
        return [bx2 + (i % 2) * (r < 4 ? 1 : (r % 2 ? 1 : -1)), Math.min(gy - 1, hy + 1 + r * len)]; };
      if (t > l0 && t < bt) for (let i = 0; i < n; i++) { const [x, y] = tail(i, t), r = Math.floor(i / 2); f.push([Math.round(x), Math.round(y), r < 2 ? 'i' : r < 8 ? 'y' : r < 18 ? s.col[1] : 's']); }
      if (t >= bt) {
        const e = t - bt;
        for (let i = 0; i < n; i++) {
          const a = i / n * 6.283 + hr(i + s.x) * .12, v = (i % 3 ? .024 : .013) + hr(i * 3 + s.x) * .004;
          const pos = ee => { const drag = 1 - Math.exp(-ee / 650), [tx, ty] = tail(i, bt), pull = Math.exp(-ee / 110);
            return [s.bx + Math.cos(a) * v * 650 * drag + (tx - s.bx) * pull, Math.min(gy - 2, s.by + Math.sin(a) * v * 650 * drag + g * ee * ee * .5 + (ty - s.by) * pull)]; };
          const hov = Math.min(e, 2000), [x, y] = pos(hov);
          const st = e > 1300 ? 's' : s.col[i % 3 ? 0 : 1];
          sparks.push([x, y, st]);
        }
        if (e < 140) disc(f, s.bx, s.by, 3, 'i');
      }
    });
    // the finale: every ember, from both shells, rises to a seat in the number
    if (t >= T3 && sparks.length === 2 * n) {
      const k = easeOut(seg(t, T3, T3 + 1300)), by = sparks.map((s, i) => i).sort((a, b) => sparks[a][0] - sparks[b][0]);
      const seats = K11.cells.map((c, i) => i).sort((a, b) => K11.cells[a][0] - K11.cells[b][0] || K11.cells[a][1] - K11.cells[b][1]);
      const mine = new Set(); by.forEach((si, j) => { const seat = seats[Math.floor(j * seats.length / by.length)]; mine.add(seat); const [x, y] = sparks[si], [cx, cy] = K11.cells[seat], sk = clamp(k * 1.15 - hr(si) * .15, 0, 1);
        f.push([Math.round(lerp(x, ox + cx, sk)), Math.round(lerp(y, oy + cy, sk)), sk < .35 ? 'd' : sk < 1 ? 'o' : hr(si + Math.floor(t / 160)) > .93 ? 'i' : 'y']); });
      // the empty seats are filled from the pile, a beat behind the embers
      K11.cells.forEach(([cx, cy], i) => { if (!mine.has(i) && t > T3 + 500 + hr(i * 5) * 700) f.push([ox + cx, oy + cy, hr(i + Math.floor(t / 160)) > .93 ? 'i' : 'y']); });
      if (t > T3 + 1700) { const a = T('FOLLOWERS ON X'); put(f, part(a, seg(t, T3 + 1700, T3 + 2500), leftward), 48 - (a.w >> 1), oy + 19, 'm'); }
    } else for (const [x, y, st] of sparks) f.push([Math.round(x), Math.round(y), st]);
    if (t > 11800) f.length = 0; // everything packs up for the replay
    for (let x = 2; x < 94; x++) f.push([x, gy, 's']);
    return f;
  } });


/* 5 ─ TODAY IN TWO SECONDS: Bad Apple-style big flips */
def({ g: G, title: 'Today, in two seconds', live: ['steps', 'words', 'prompts'], data: 'Today so far, live (live.json, every 15 min): Fitbit steps, phone taps and unlocks, messages sent and received, prompts, words typed, agent sessions, last night\'s sleep.',
  why: 'Your whole day as a flip-book. Big numbers slam in faster and faster, and each one leaves a dim ghost under the next, so by the end the card is a smear of a real person\'s day. Then it clears and says so.',
  cols: 96, rows: 40, intro: 0, loop: 12000, speed: 0.7, linger: t => t > 600 && t < 8200, frame(t) {
    const f = [], L = LIVE(), num = n => n.toLocaleString('en-US');
    const cards = [['steps', 'STEPS'], ['taps', 'TAPS'], ['unlocks', 'UNLOCKS'], ['sent', 'MESSAGES SENT'], ['received', 'MESSAGES IN'], ['prompts', 'PROMPTS'], ['words', 'WORDS TYPED'], ['sessions', 'AGENT SESSIONS'], ['sleep_h', 'HOURS ASLEEP']]
      .filter(([k]) => typeof L[k] === 'number').map(([k, lab]) => [num(L[k]), lab]).concat([['1', 'HUMAN']]);
    // each card holds for less time than the last
    let at = 700, k = -1; const dur = []; for (let i = 0; i < cards.length - 1; i++) dur.push(Math.max(170, 900 * Math.pow(.74, i)));
    for (let i = 0; i < cards.length - 1; i++) { if (t >= at) k = i; at += dur[i]; }
    const end = at + 700; // the gap before "1 HUMAN"
    if (t < 700) { ctext(f, 'TODAY', 96, 16, 'm', 2); return f; }
    if (t < end) {
      if (k < 0) return f;
      const [n, lab] = cards[k], sh = scale(T(n), 3); put(f, sh, 48 - (sh.w >> 1), 6, 'i');
      ctext(f, lab, 96, 26, k % 2 ? 'o' : 'b');
      return f;
    }
    if (t < 8200) return f; // a beat of nothing; the ghosts hang there
    const p = seg(t, 8300, 9100), sh = scale(T('1'), 3), lab = T('HUMAN, STILL HERE');
    put(f, part(sh, p, upward), 48 - (sh.w >> 1), 6, 'i');
    if (t > 9000) put(f, part(lab, seg(t, 9000, 9800), leftward), 48 - (lab.w >> 1), 26, 'g');
    if (t > 11400) f.length = 0;
    return f;
  } });


/* 6 ─ PENDULUM WAVE (small): twelve agents, twelve clocks */
def({ g: G, title: 'Twelve clocks', small: true, data: 'Agent sessions running right now (~12).',
  why: 'A pendulum wave seen side-on: one bob per agent running right now, all hung from one pin, each a little shorter and faster than the last. They fan into snakes and braids, and every 24 seconds all twelve swing back into one line, in gold.',
  cols: 40, rows: 24, intro: 0, loop: 24000, speed: 0.5, frame(t) {
    const f = [], n = 12, T0 = 24000, A = 0.62, px = 20, py = 0;
    const lined = Math.min(t, T0 - t) < 700; // the moment they all agree
    f.push([px - 1, py, 'm'], [px, py, 'm'], [px + 1, py, 'm']);
    for (let k = 0; k < n; k++) {
      const r = 23 - k * 1.45, th = A * Math.cos(2 * Math.PI * (6 + k) * t / T0);
      // the path each bob swings along, faint
      for (let a = -A; a <= A + 1e-6; a += 2 * A / 8) f.push([Math.round(px + r * Math.sin(a)), Math.round(py + r * Math.cos(a)), 'd']);
      const x = Math.round(px + r * Math.sin(th)), y = Math.round(py + r * Math.cos(th));
      f.push([x, y, lined ? 'y' : 'i'], [x + 1, y, lined ? 'y' : k % 4 ? 'i' : 'h']);
    }
    return f;
  } });


/* 7 ─ COLUMBUS WEATHER (small) */
// the skyline as a roofline: heights per column (row of the roof), the LeVeque Tower at 16–20
const SKY = (() => { const r = new Int8Array(40).fill(24), b = [[0, 3, 17], [4, 8, 13], [9, 13, 18], [14, 15, 12], [16, 16, 9], [17, 19, 5], [20, 20, 9], [21, 22, 14], [23, 34, 16], [35, 39, 19]]; for (const [a, z, h] of b) for (let x = a; x <= z; x++) r[x] = h; return r; })();
def({ g: G, title: 'Weather over Columbus', small: true, data: 'Open-Meteo, live for Columbus. Right now it\'s 38°F and mostly clear, so the site would show the starry version; rain and snow shown here as a preview.',
  why: 'A tiny downtown with the LeVeque Tower, under whatever the sky over Columbus is actually doing. When it snows, it piles up on the roofs and someone climbs up to shovel.',
  cols: 40, rows: 24, intro: 0, loop: 19000, frame(t) {
    const f = [], mode = t < 6000 ? 'clear' : t < 11000 ? 'rain' : 'snow', roof = SKY;
    // roofline, with the steps between buildings filled in
    // roofline, plus a wall down to the street wherever one building steps up to the next
    for (let x = 0; x < 40; x++) { f.push([x, roof[x], 'm']); if (x && roof[x] !== roof[x - 1]) { const hx = roof[x] < roof[x - 1] ? x : x - 1; for (let y = Math.min(roof[x], roof[x - 1]) + 1; y < 24; y++) f.push([hx, y, 'm']); } }
    f.push([18, 2, 'm'], [18, 3, 'm'], [18, 4, 'm']); // the LeVeque's spire
    // lit windows, a few at a time
    for (let x = 1; x < 40; x += 2) for (let y = roof[x] + 2; y < 24; y += 3) if (hr(x * 3 + y * 7 + Math.floor(t / 2300 + x * .3)) > .72) f.push([x, y, 'y']);
    if (mode === 'clear') {
      for (const [x, y] of [[3, 9], [9, 6], [13, 2], [25, 4], [29, 9], [36, 10], [23, 11], [7, 12]]) if (hr(x * 5 + y + Math.floor(t / 400 + x)) > .25) f.push([x, y, 'i']);
      put(f, rows(['.ii', 'i..', 'i..', '.ii']), 33, 1);
      text(f, '38', 1, 1, 'm'); f.push([9, 1, 'm']); text(f, 'F', 11, 1, 'm');
    } else if (mode === 'rain') {
      const e = t - 6000;
      for (let i = 0; i < 26; i++) {
        const sp = .022 + hr(i * 3) * .008, ph = hr(i * 7) * 28, y = ((e * sp + ph) % 28) - 3, x = Math.round(hr(i) * 46 - y * .25);
        if (x < 0 || x > 39) continue;
        for (let q = 0; q < 2; q++) { const yy = Math.round(y) + q; if (yy >= 0 && yy < roof[x]) f.push([x, yy, 'b']); }
        if (y >= roof[x] - 1.5 && y < roof[x]) f.push([x - 1, roof[x] - 1, 'b'], [x + 1, roof[x] - 1, 'b']);
      }
      text(f, 'RAIN', 1, 1, 'm');
    } else {
      const e = t - 11000, depth = seg(e, 300, 4500);
      // the shoveler: climbs onto the wide roof and clears it, left to right
      const mx = e < 4000 ? -1 : Math.round(lerp(23, 30, seg(e, 4500, 7600)));
      for (let x = 0; x < 40; x++) if (hr(x * 31) < depth * 1.3 && !(mx >= 0 && x >= 23 && x <= 34 && x < mx + 1)) f.push([x, roof[x] - 1, 'i']);
      // the cleared snow, thrown onto a heap at the roof's edge
      if (mx >= 0) { const heap = Math.min(4, Math.floor((mx - 22) / 2)); for (let k = 0; k < heap; k++) f.push([34 - (k & 1), roof[34] - 2 - (k >> 1), 'i']); man(f, Math.floor(e / 260) % 2 ? 'up2' : 'stand', mx, roof[23] - 7); }
      for (let i = 0; i < 28; i++) {
        const sp = .004 + hr(i * 3) * .003, ph = hr(i * 7) * 24, y = ((e * sp + ph) % 24) - 1, x = Math.round(hr(i) * 40 + 1.5 * Math.sin(e / 800 + i));
        if (x < 0 || x > 39 || y < 0 || Math.round(y) >= roof[x] - 1) continue;
        f.push([x, Math.round(y), 'i']);
      }
      text(f, 'SNOW', 1, 1, 'm');
    }
    return f;
  } });

})();
