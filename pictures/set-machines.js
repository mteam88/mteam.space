// machines and physics (Dec 9 board, round 3)
(() => {
setName('machines');
const G = 'Machines and physics';
const shape = rows; // (tiles below name their height `rows`)

/* ---------- local helpers ---------- */
function line(f, x0, y0, x1, y1, st) {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy;
  for (;;) { f.push([x0, y0, st]); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
  return f;
}
function disc(f, cx, cy, r2, st) {
  cx = Math.round(cx); cy = Math.round(cy); const r = Math.ceil(Math.sqrt(r2));
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r2) f.push([cx + x, cy + y, st]);
  return f;
}
// a circle outline, one cell thick, no doubled cells
function circ(f, cx, cy, r, st) {
  const seen = new Set(), n = Math.max(12, Math.ceil(r * 7));
  for (let k = 0; k < n; k++) { const a = k / n * 6.2832, x = Math.round(cx + r * Math.cos(a)), y = Math.round(cy + r * Math.sin(a)), key = x * 1000 + y; if (!seen.has(key)) { seen.add(key); f.push([x, y, st]); } }
  return f;
}
// two crowded things can't share a cell: a later cell that lands on a taken one steps to the nearest free cell
const RING = []; for (let r = 1; r <= 4; r++) { const ring = []; for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (Math.max(Math.abs(dx), Math.abs(dy)) === r) ring.push([dx, dy]); ring.sort((a, b) => (a[0] * a[0] + a[1] * a[1]) - (b[0] * b[0] + b[1] * b[1])); RING.push(...ring); }
function uniq(f, W, H) {
  const taken = new Set(), out = [];
  for (const c0 of f) {
    const c = [Math.round(c0[0]), Math.round(c0[1]), c0[2]];
    let x = c[0], y = c[1], k = y * 4096 + x;
    if (taken.has(k)) { for (const [dx, dy] of RING) { const nx = c[0] + dx, ny = c[1] + dy, nk = ny * 4096 + nx; if (nx >= 0 && ny >= 0 && nx < W && ny < H && !taken.has(nk)) { x = nx; y = ny; k = nk; break; } } }
    if (taken.has(k)) continue;
    taken.add(k); out.push([x, y, c[2]]);
  }
  return out;
}
const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const easeOut = k => 1 - Math.pow(1 - k, 3);
const easeIn = k => k * k;


/* ─ THE WHOLE MACHINE: a Rube Goldberg wall, top-left to bottom-right ─ */
{
  const cols = 200, rows = 118, g = 0.00012, ROLL = 5 / 7, DT = 2, TAU = 2 * Math.PI;
  // balls: the runner is 3x3, the marbles in the hopper are 5-dot plus signs
  const B3 = (f, x, y, st) => { x = Math.round(x); y = Math.round(y); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) f.push([x + a, y + b, st]); };
  const B5 = (f, x, y, st) => { x = Math.round(x); y = Math.round(y); f.push([x, y, st], [x - 1, y, st], [x + 1, y, st], [x, y - 1, st], [x, y + 1, st]); };
  // a recorded path: one [x, y] every 10 ms
  const at = (p, t) => { const k = clamp(t / 10, 0, p.length - 1), i = Math.floor(k), j = Math.min(i + 1, p.length - 1); return [lerp(p[i][0], p[j][0], k - i), lerp(p[i][1], p[j][1], k - i)]; };
  const dur = p => (p.length - 1) * 10;
  // roll a ball along a track of points {x, y, h, s} (display position, true height, arc length); its centre rides 2 rows up
  function roll(pts, v0, mu) {
    const L = pts[pts.length - 1].s, out = []; let s = 0, v = v0, i = 0, t = 0;
    const where = s => { while (i < pts.length - 2 && pts[i + 1].s < s) i++; const a = pts[i], b = pts[i + 1], k = clamp((s - a.s) / ((b.s - a.s) || 1), 0, 1); return [lerp(a.x, b.x, k), lerp(a.y, b.y, k), (b.h - a.h) / ((b.s - a.s) || 1), a.ph == null ? 1 : Math.cos(a.ph)]; };
    for (;;) { const w = where(Math.min(s, L)); if (t % 10 === 0) out.push([w[0], w[1] - 2, w[3]]); if (s >= L) break; v = Math.max(0.003, v + (ROLL * g * w[2] - mu * v) * DT); s += v * DT; t += DT; }
    return { p: out, v };
  }
  const straight = (x0, y0, x1, y1, h0) => { const L = Math.hypot(x1 - x0, y1 - y0), out = []; for (let k = 0; k <= 20; k++) out.push({ x: lerp(x0, x1, k / 20), y: lerp(y0, y1, k / 20), h: (h0 == null ? y0 : h0) + (y1 - y0) * k / 20, s: L * k / 20 }); return out; };
  const chain = (a, b) => { const s0 = a[a.length - 1].s; return a.concat(b.slice(1).map(p => ({ ...p, s: p.s + s0 }))); };

  /* 1. the spiral: two and a half turns of a helix, seen a little from above */
  const HX = 14, HR = 7, HRy = 0.7, HT = 6, HP = 10, HN = 2.5, ph0 = -HN * TAU;
  const helix = []; for (let n = 0, N = 400; n <= N; n++) { const ph = ph0 * (1 - n / N), h = HT + HP * (ph - ph0) / TAU; helix.push({ x: HX + HR * Math.sin(ph), y: h + HRy * Math.cos(ph), h, s: n / N * HN * Math.hypot(TAU * HR, HP), ph }); }
  const hEnd = helix[helix.length - 1];
  /* 2. Newton's cradle: five balls on 16-row strings */
  const CB = 25, CL = 16, CX = [44, 48, 52, 56, 60], CY = CB + CL;
  const runA = roll(chain(helix, straight(hEnd.x, hEnd.y, CX[0] - 3, CY + 2, hEnd.h)), 0.004, 0.0003);
  const T0 = 700, tHit = T0 + dur(runA.p), vHit = runA.v;
  /* 3. the books: a shelf of them, each a little taller than the last */
  const SH = 46, BK = []; { let x = 70; const hs = [10, 11, 12, 13, 12, 14, 13], ws = [2, 2, 2, 2, 2, 2, 2]; hs.forEach((h, k) => { BK.push({ x, w: ws[k], h }); x += ws[k] + Math.round(h * 0.55); }); }
  const nB = BK.length, BL = BK[nB - 1], SHE = BL.x + BL.w; // the shelf ends under the last book's right edge
  // ball five swings out on its string and hits the first book near its top
  const sw = []; let tBook = 0, vBook = 0, yBook = 0;
  { let th = 0, w = vHit / CL, hit = false; for (let t = 0; t <= 5000; t += DT) {
      if (t % 10 === 0) sw.push(th);
      w += (-(g / CL) * Math.sin(th) - 0.0003 * w) * DT; th += w * DT;
      if (!hit && CX[4] + CL * Math.sin(th) + 1.5 >= BK[0].x) { hit = true; tBook = tHit + t; vBook = w * CL; yBook = CB + CL * Math.cos(th); w = -0.25 * w; }
      if (hit && th <= 0) { th = 0; w = 0; } } }
  const swing = t => t < tHit ? 0 : sw[Math.min(sw.length - 1, Math.round((t - tHit) / 10))];
  // the chain: each book is a rod tipping about its bottom-right corner (θ'' = 3g/2h · sin θ); a fallen book leans on the next
  const piv = k => [BK[k].x + BK[k].w, SH];
  const th = new Float64Array(nB), om = new Float64Array(nB), md = new Int8Array(nB); // 0 standing, 1 falling, 2 leaning, 3 down, 4 flying
  function leanAngle(k) {
    const b = BK[k], n = BK[k + 1], [px, py] = piv(k), [qx, qy] = piv(k + 1), c = Math.cos(th[k + 1]), s = Math.sin(th[k + 1]);
    const Bx = qx - n.w * c, By = qy - n.w * s, d = a => (px + b.h * Math.sin(a) - Bx) * -c + (py - b.h * Math.cos(a) - By) * -s;
    if (d(Math.PI / 2) > 0) return null; let lo = th[k], hi = Math.PI / 2; if (d(lo) < 0) return lo;
    for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; d(m) > 0 ? lo = m : hi = m; } return lo;
  }
  const bookRec = [], fly = []; let cm = null, cv = null, flyTh = 0, flyOm = 0;
  md[0] = 1; om[0] = 0.8 * vBook / (SH - yBook);
  for (let t = 0; t <= 9000; t += DT) {
    if (t % 10 === 0) { bookRec.push(Array.from(th)); fly.push(cm ? [cm[0], cm[1], flyTh] : null); }
    for (let k = 0; k < nB; k++) {
      if (md[k] === 1) {
        om[k] += 1.5 * g / BK[k].h * Math.sin(th[k]) * DT; th[k] += om[k] * DT;
        if (k < nB - 1 && md[k + 1] === 0 && piv(k)[0] + BK[k].h * Math.sin(th[k]) >= BK[k + 1].x) { md[k + 1] = 1; om[k + 1] = 0.85 * om[k] * Math.sqrt(BK[k].h / BK[k + 1].h); md[k] = 2; }
        if (k === nB - 1 && th[k] >= 1.15) { // the last one goes over the edge of the shelf
          md[k] = 4; const b = BK[k], [px, py] = piv(k), dx = -b.w / 2, dy = -b.h / 2, c = Math.cos(th[k]), s = Math.sin(th[k]);
          cm = [px + dx * c - dy * s, py + dx * s + dy * c]; cv = [om[k] * (-dx * s - dy * c), om[k] * (dx * c - dy * s)]; flyTh = th[k]; flyOm = om[k] * 0.8;
        }
        if (md[k] === 1 && th[k] >= Math.PI / 2) { th[k] = Math.PI / 2; md[k] = 3; }
      } else if (md[k] === 4) { cv[1] += g * DT; cm[0] += cv[0] * DT; cm[1] += cv[1] * DT; flyTh += flyOm * DT; }
    }
    for (let k = nB - 2; k >= 0; k--) if (md[k] === 2) { const a = md[k + 1] === 4 ? null : leanAngle(k); if (a == null) md[k] = 1; else th[k] = a; }
  }
  const bookAt = t => bookRec[clamp(Math.round((t - tBook) / 10), 0, bookRec.length - 1)];
  /* 4. the seesaw: the falling book lands on its raised left end; the right end throws the ball */
  const Ly = SH + 17; let iLand = fly.findIndex(q => q && q[1] >= Ly); if (iLand < 0) iLand = fly.length - 1;
  const tLand = tBook + iLand * 10, [lx, , lth] = fly[iLand];
  const SL = 12, a0 = clamp(lth - Math.PI / 2, 0.32, 0.55), sb = -(SL - BL.h / 2), bo = BL.w / 2 + 0.5;
  const SP = [lx - sb * Math.cos(a0) - bo * Math.sin(a0), Ly - sb * Math.sin(a0) + bo * Math.cos(a0)];
  const ws = 0.0062, tLaunch = tLand + 2 * a0 / ws;
  const seeA = t => t < tLand ? a0 : Math.max(-a0, a0 - ws * (t - tLand));
  const ballOn = a => [SP[0] + (SL - 1.5) * Math.cos(a) + 2 * Math.sin(a), SP[1] + (SL - 1.5) * Math.sin(a) - 2 * Math.cos(a)];
  const L0 = ballOn(-a0), L1 = ballOn(-a0 + 0.01), lv = [(L0[0] - L1[0]) / 0.01 * ws, (L0[1] - L1[1]) / 0.01 * ws];
  /* 5. the funnel: the ball flies across and drops into it, then circles down, faster as it goes */
  const FR = 7, FD = 8, FRy = 56, yEntry = FRy + 0.35 * FR - 1.5;
  let tFly = 0; { const disc = lv[1] * lv[1] + 2 * g * (yEntry - L0[1]); tFly = (-lv[1] + Math.sqrt(disc)) / g; }
  const FC = L0[0] + lv[0] * tFly, tFun = tLaunch + tFly;
  const wallY = r => FRy + (FR - r) * FD / (FR - 1.2);
  const fun = []; { let r = FR, ph = Math.PI / 2; const Lz = Math.abs(lv[0]) * FR; for (let t = 0; r > 1.5; t += 10) { fun.push([FC + r * Math.cos(ph), wallY(r) - 1.5 + 0.35 * r * Math.sin(ph), Math.sin(ph)]); ph += Math.min(Lz / (r * r), 0.02) * 10; r *= Math.exp(-10 / 1300); } }
  const tSpout = tFun + dur(fun);
  /* 6. out of the spout, onto the long ramp, left to the lever under the hopper */
  const Ox = 40, Oy = 82, LP = [52, 85], LA = 10, CUP = 6; // hopper outlet; lever pivot, arm length, cup distance from the pivot
  const RL = [49, 79], RR = [FC + 4, wallY(1.5) + 5], rampY = x => lerp(RL[1], RR[1], (x - RL[0]) / (RR[0] - RL[0]));
  const dropH = rampY(FC) - 2 - (wallY(1.5) - 1.5), tDrop = Math.sqrt(2 * dropH / g);
  const runB = roll(straight(FC, rampY(FC), RL[0], RL[1]), 0.012, 0.00008);
  const tRamp = tSpout + tDrop, tOff = tRamp + dur(runB.p), tCup = tOff + 260;
  const levA = t => t < tCup ? 0 : Math.min(0.42, 0.5 * 0.000012 * (t - tCup) ** 2);
  const lev = (a, d) => [LP[0] - d * Math.cos(a), LP[1] - d * Math.sin(-a)];
  const tOpen = tCup + 120;
  /* 7. the hopper empties: the stream hits a wedge and splits into two fans that turn two pinwheels */
  const Wy = Oy + 8, WC = [[Ox - 10, Oy + 18], [Ox + 10, Oy + 18]], WRd = 8, NBL = 6, FLy = 115;
  const BIN = []; for (let r = 0; BIN.length < 40; r++) { const row = []; for (let x = Ox - 13 + (r % 2) * 2; x <= Ox + 13; x += 4) row.push([x, FLy - 3 * r]); row.sort((a, b) => Math.abs(a[0] - Ox) - Math.abs(b[0] - Ox)); BIN.push(...row); }
  const hop = []; for (let r = 0; hop.length < 20; r++) { const y = Oy - 2 - 3 * r, hw = 2 + (Oy - y) * 11 / 18 - 1.7; for (let m = -6; m <= 6; m++) { const x = Ox + 4 * m + (r % 2) * 2; if (Math.abs(x - Ox) <= hw && hop.length < 20) hop.push([x, y]); } }
  const order = hop.map((p, j) => j).sort((a, b) => ((Oy - hop[a][1]) + 0.8 * Math.abs(hop[a][0] - Ox)) - ((Oy - hop[b][1]) + 0.8 * Math.abs(hop[b][0] - Ox)));
  const NH = hop.length, P = []; // per marble: recorded positions from tOpen, every 10 ms
  let W = 0, Wv = 0; const Wrec = [];
  { const st = hop.map(() => ({ m: 0 })), rnd = mulberry(1927); let q = 0;
    order.forEach((j, n) => { st[j].t0 = n * 120 + rnd() * 40; st[j].side = n % 2 ? 1 : -1; st[j].vx = 0.018 + 0.03 * rnd(); });
    hop.forEach(() => P.push([]));
    for (let t = 0; t <= 16000; t += 4) {
      let torque = 0;
      for (let j = 0; j < NH; j++) {
        const b = st[j], [hx, hy] = hop[j];
        if (b.m === 0) { b.x = hx; b.y = hy; if (t >= b.t0) { b.m = 1; b.ts = t; } }
        else if (b.m === 1) { const k = (t - b.ts) / (60 + Math.hypot(hx - Ox, hy - Oy) * 22); if (k >= 1) { b.m = 2; b.x = Ox; b.y = Oy; b.vx = b.vx * b.side; b.vy = 0.004; b.wedge = false; } else { b.x = lerp(hx, Ox, k); b.y = lerp(hy, Oy, k * k); } }
        else if (b.m === 2) { // falling: off the wedge into a fan, then onto a blade
          b.vy += g * 4; b.y += b.vy * 4; b.x += b.wedge ? b.vx * 4 : 0;
          if (!b.wedge && b.y >= Wy - 2) { b.wedge = true; b.vy *= 0.35; }
          const wi = b.side < 0 ? 0 : 1, [cx, cy] = WC[wi], mx = (b.x - cx) * -b.side, dy = b.y - cy, r = Math.hypot(mx, dy);
          if (b.wedge && !b.done && r <= WRd && r >= 3.5) { const ps = Math.atan2(dy, mx); for (let k = 0; k < NBL; k++) { let bl = W + k * TAU / NBL - ps; bl = ((bl % TAU) + TAU) % TAU; if (bl < 0.22) { b.m = 3; b.wi = wi; b.r = r; b.k = k; break; } } }
          if (!b.done && b.wedge && b.y > WC[0][1] + 3) b.done = true;
          if (b.done) { if (b.q == null) { b.q = q++; b.sx = BIN[b.q][0]; } b.x = lerp(b.x, b.sx, 0.03); if (b.y >= BIN[b.q][1]) { b.m = 4; b.x = BIN[b.q][0]; b.y = BIN[b.q][1]; } }
        } else if (b.m === 3) { // riding a blade down; its weight turns the wheel
          const ps = W + b.k * TAU / NBL - 0.2, [cx, cy] = WC[b.wi];
          b.x = cx - b.side * b.r * Math.cos(ps); b.y = cy + b.r * Math.sin(ps); b.r = Math.min(WRd - 1, b.r + 0.004);
          const pm = ((ps % TAU) + TAU) % TAU; torque += b.r * Math.cos(ps);
          if (pm > Math.PI / 2 - 0.1 && pm < Math.PI * 1.5) { b.m = 2; b.wedge = true; b.done = true; b.vx = 0; b.vy = 0.01; }
        } else if (b.m === 4) { // on the floor: roll right and queue up against the stop
          if (b.q == null) b.q = q++; 
        }
        if (t % 10 === 0) P[j].push([b.x, b.y]);
      }
      Wv += (torque * 0.0000004 - 0.0012 * Wv) * 4; if (!torque && Wv < 0.0002) Wv = 0; W += Wv * 4;
      if (t % 10 === 0) Wrec.push(W);
    } }
  const Wend = Wrec[Wrec.length - 1];
  let iStop = Wrec.length - 1; while (iStop > 0 && Wrec[iStop - 1] >= Wend - 1e-4) iStop--;
  const Wat = t => t < tOpen ? 0 : Wrec[Math.min(Wrec.length - 1, Math.round((t - tOpen) / 10))];
  const marble = (j, t) => t < tOpen ? hop[j] : P[j][Math.min(P[j].length - 1, Math.round((t - tOpen) / 10))];
  /* 8. the gear train hauls up the flag; when it reaches the top, the sun comes up */
  const tTop = tOpen + iStop * 10, SUN = [176, 26], END = tTop + 900 + 2600;
  const REW = 3200, loop = END + REW + 900;
  const GA = [[163, 106, 7, 14], [174, 106, 4, 8], [185, 106, 7, 14]], POLE = 193, FTOP = 38, FBOT = 98;
  const flagY = t => lerp(FBOT, FTOP, Wat(t) / Wend);
  // drawing helpers
  const gear = (f, cx, cy, r, n, ang, st) => { const seen = new Set(); for (let k = 0, K = Math.ceil(r * 12); k < K; k++) { const a = k / K * TAU, rr = Math.cos(n * (a - ang)) > 0 ? r : r - 1, x = Math.round(cx + rr * Math.cos(a)), y = Math.round(cy + rr * Math.sin(a)), key = x * 1000 + y; if (!seen.has(key)) { seen.add(key); f.push([x, y, st]); } }
    for (let s = 0; s < 3; s++) { const a = ang + s * TAU / 3; for (let q = 1; q < r - 2; q++) f.push([cx + q * Math.cos(a), cy + q * Math.sin(a), 'm']); } };
  const dash = (f, x0, y0, x1, y1, ph, st) => { const L = Math.hypot(x1 - x0, y1 - y0); for (let s = 0; s <= L; s += 1) if (((s + ph) % 5 + 5) % 5 < 2) f.push([x0 + (x1 - x0) * s / L, y0 + (y1 - y0) * s / L, st]); };
  const book = (f, k, a, px, py) => { const b = BK[k], c = Math.cos(a), s = Math.sin(a), seen = new Set();
    for (let v = 0; v < b.h; v += 0.5) for (let u = 0; u < b.w; u += 0.5) { const dx = u - b.w + 0.25, dy = -v - 0.25, x = Math.round(px + dx * c - dy * s - 0.5), y = Math.round(py + dx * s + dy * c - 0.5), key = x * 1000 + y;
      if (!seen.has(key)) { seen.add(key); f.push([x, y, k % 2 ? 'h' : 'i']); } } };

  function scene(t, f) {
    // ── the spiral tower
    const back = [], front = [];
    { const seen = new Set(); for (const p of helix) { const x = Math.round(p.x), y = Math.round(p.y), k = x * 1000 + y; if (seen.has(k)) continue; seen.add(k); (Math.cos(p.ph) > 0 ? front : back).push([x, y, Math.cos(p.ph) > 0 ? 'm' : 'd']); } }
    f.push(...back);
    const ball = (x, y, st) => B3(f, x, y, st);
    let hero = null; // [x, y, style, behind?]
    if (t < T0) { hero = [helix[0].x, helix[0].y - 2, 'o', true]; }
    else if (t < tHit) { const p = at(runA.p, t - T0), q = runA.p[Math.min(runA.p.length - 1, Math.round((t - T0) / 10))]; hero = [p[0], p[1], 'o', q[2] <= 0]; }
    else hero = [CX[0] - 3, CY, 'i', false];
    if (hero[3]) ball(hero[0], hero[1], hero[2]);
    f.push(...front);
    // the start gate swings up and lets the ball go
    { const ga = -Math.PI / 2 * easeIO(seg(t, T0 - 300, T0)); for (let q = 0; q < 4; q++) f.push([helix[0].x - 2 + q * Math.cos(ga), helix[0].y - 1 + q * Math.sin(ga), 'm']); }
    line(f, hEnd.x, hEnd.y, CX[0] - 3, CY + 2, 'm');
    // ── Newton's cradle
    line(f, CX[0] - 3, CB, CX[4] + 3, CB, 'm'); f.push([CX[0] - 3, CB + 1, 'm'], [CX[4] + 3, CB + 1, 'm']);
    const a5 = swing(t);
    for (let i = 0; i < 5; i++) { const a = i === 4 ? a5 : 0, bx = CX[i] + CL * Math.sin(a), by = CB + CL * Math.cos(a); for (let q = 1; q < CL - 1; q++) f.push([CX[i] + q * Math.sin(a), CB + q * Math.cos(a), 's']); ball(bx, by, i === 4 && t > tHit && t < tBook + 150 ? 'o' : 'i'); }
    if (!hero[3]) ball(hero[0], hero[1], hero[2]);
    // ── the shelf of books
    line(f, BK[0].x - 3, SH, SHE, SH, 'm'); 
    const bt = t < tBook ? new Array(nB).fill(0) : bookAt(t);
    for (let k = 0; k < nB - 1; k++) { const [px, py] = piv(k); book(f, k, bt[k], px, py); }
    // the last book: tips over the edge, falls, and rides the seesaw down
    const iF = Math.round((t - tBook) / 10);
    if (t < tBook || !fly[Math.min(iF, fly.length - 1)]) { const [px, py] = piv(nB - 1); book(f, nB - 1, bt[nB - 1], px, py); }
    else if (t < tLand) { const [cx, cy, a] = fly[Math.min(iF, fly.length - 1)], c = Math.cos(a), s = Math.sin(a), dx = -BL.w / 2, dy = -BL.h / 2; book(f, nB - 1, a, cx - (dx * c - dy * s), cy - (dx * s + dy * c)); }
    else { const a = seeA(t), ta = lerp(lth, a + Math.PI / 2, seg(t, tLand, tLand + 90)), cc = [SP[0] + sb * Math.cos(a) + bo * Math.sin(a), SP[1] + sb * Math.sin(a) - bo * Math.cos(a)], c = Math.cos(ta), s = Math.sin(ta), dx = -BL.w / 2, dy = -BL.h / 2; book(f, nB - 1, ta, cc[0] - (dx * c - dy * s), cc[1] - (dx * s + dy * c)); }
    // ── the seesaw
    { const a = seeA(t), c = Math.cos(a), s = Math.sin(a); line(f, SP[0] - SL * c, SP[1] - SL * s, SP[0] + SL * c, SP[1] + SL * s, 'i');
      const e = [SP[0] + SL * c, SP[1] + SL * s]; f.push([e[0] + 2 * s, e[1] - 2 * c, 'i']);
      f.push([SP[0], SP[1] + 1, 'm'], [SP[0] - 1, SP[1] + 2, 'm'], [SP[0] + 1, SP[1] + 2, 'm'], [SP[0] - 2, SP[1] + 3, 'm'], [SP[0], SP[1] + 3, 'm'], [SP[0] + 2, SP[1] + 3, 'm']); }
    // ── the funnel (back of the rim, then the ball if it's behind, then the front)
    const fb = [], ff = []; for (let k = 0; k < 48; k++) { const a = k / 48 * TAU, p = [FC + (FR + 1) * Math.cos(a), FRy + 0.35 * (FR + 1) * Math.sin(a)]; (Math.sin(a) > 0 ? ff : fb).push([p[0], p[1], Math.sin(a) > 0 ? 'm' : 's']); }
    f.push(...fb);
    let runner = null; // the thrown ball, from the seesaw on
    if (t < tLaunch) runner = [...ballOn(seeA(t)), t < tLand ? 'i' : 'o', 1];
    else if (t < tFun) { const e = t - tLaunch; runner = [L0[0] + lv[0] * e, L0[1] + lv[1] * e + 0.5 * g * e * e, 'o', 1]; }
    else if (t < tSpout) { const q = fun[Math.min(fun.length - 1, Math.round((t - tFun) / 10))]; runner = [q[0], q[1], 'o', q[2]]; }
    else if (t < tRamp) { const e = t - tSpout; runner = [FC, wallY(1.5) - 1.5 + 0.5 * g * e * e, 'o', 1]; }
    else if (t < tOff) { const p = at(runB.p, t - tRamp); runner = [p[0], p[1], 'o', 1]; }
    else if (t < tCup) { const k = seg(t, tOff, tCup); runner = [lerp(RL[0], LP[0] - CUP, k), lerp(RL[1] - 2, LP[1] - 2, k * k), 'o', 1]; }
    else { const a = levA(t), p = lev(a, CUP); runner = [p[0] + 0 * a, p[1] - 2, t < tOpen + 400 ? 'o' : 'i', 1]; }
    if (runner[3] <= 0) ball(runner[0], runner[1], runner[2]);
    f.push(...ff);
    for (const sd of [-1, 1]) line(f, FC + sd * (FR + 1), FRy, FC + sd * 1.5, wallY(1.5), 'm');
    f.push([FC - 1, wallY(1.5) + 1, 'm'], [FC + 1, wallY(1.5) + 1, 'm']);
    // ── the long ramp
    line(f, RL[0], RL[1], RR[0], RR[1], 'm'); f.push([RR[0], RR[1] - 1, 'm']);
    // ── the hopper, its trapdoor and the lever
    line(f, Ox - 2, Oy, Ox - 13, Oy - 18, 'm'); line(f, Ox + 2, Oy, Ox + 13, Oy - 18, 'm');
    const la = levA(t), tip = lev(la, LA), c0 = lev(la, CUP - 2), c1 = lev(la, CUP + 2);
    line(f, tip[0], tip[1], ...lev(la, -4), 'i'); f.push([LP[0], LP[1] + 1, 'm'], [LP[0] - 1, LP[1] + 2, 'm'], [LP[0] + 1, LP[1] + 2, 'm']);
    f.push([c0[0], c0[1] - 1, 'i'], [c1[0], c1[1] - 1, 'i']);
    { const hinge = [Ox - 2, Oy + 1], da = Math.atan2(tip[1] - 1 - hinge[1], tip[0] - hinge[0]), a = Math.max(da, lerp(da, 1.5, easeIn(seg(t, tCup, tCup + 350)))); line(f, hinge[0], hinge[1], hinge[0] + 4 * Math.cos(a), hinge[1] + 4 * Math.sin(a), 'i'); }
    // the wedge, the two pinwheels and the crossed belt between them
    f.push([Ox, Wy, 'm'], [Ox - 1, Wy + 1, 'm'], [Ox + 1, Wy + 1, 'm'], [Ox - 2, Wy + 2, 'm'], [Ox + 2, Wy + 2, 'm']);
    const w = Wat(t);
    WC.forEach(([cx, cy], wi) => { const m = wi ? 1 : -1; // left wheel turns clockwise, right one counter-clockwise
      circ(f, cx, cy, 3, 'm'); for (let k = 0; k < NBL; k++) { const a = w + k * TAU / NBL; for (let r = 4; r <= WRd; r++) f.push([cx - m * r * Math.cos(a), cy + r * Math.sin(a), 'i']); } });
    { const [L, R] = WC; dash(f, L[0], L[1] - 1.5, R[0], R[1] + 1.5, w * 2, 's'); dash(f, L[0], L[1] + 1.5, R[0], R[1] - 1.5, -w * 2, 's'); }
    // the floor the marbles roll along
    line(f, Ox - 15, FLy + 2, Ox + 15, FLy + 2, 'm'); f.push([Ox - 15, FLy + 1, 'm'], [Ox + 15, FLy + 1, 'm']);
    // the long belt to the gears, the gears, the rope and the flag
    { const R = WC[1], A = GA[0]; dash(f, R[0], R[1] - 2, A[0], A[1] - 2, w * 2, 's'); dash(f, R[0], R[1] + 2, A[0], A[1] + 2, -w * 2, 's'); }
    gear(f, GA[0][0], GA[0][1], GA[0][2], 10, -w, 'i'); gear(f, GA[1][0], GA[1][1], GA[1][2], 6, w * 7 / 4 + 0.3, 'i'); gear(f, GA[2][0], GA[2][1], GA[2][2], 10, -w, 'i');
    const fy = flagY(t);
    for (let y = FTOP - 1; y <= 115; y += 2) f.push([POLE, y, 'm']); f.push([POLE - 1, 115, 'm'], [POLE + 1, 115, 'm'], [POLE - 1, FTOP - 2, 'm'], [POLE, FTOP - 2, 'm']);
    for (let c = 0; c < 6; c++) { const wv = Math.round(Math.sin(t / 160 - c * 0.9) * (c / 6)); for (let r = 0; r < 5 - (c > 3 ? c - 3 : 0); r++) f.push([POLE + 1 + c, Math.round(fy) + r + wv + (c > 3 ? (c - 3) * 0.5 : 0), 'y']); }
    // the sun comes up, ring by ring, when the flag reaches the top
    if (t > tTop) { const k = seg(t, tTop, tTop + 700); for (let y = -8; y <= 8; y++) for (let x = -8; x <= 8; x++) { const d = Math.hypot(x, y); if (d <= 6.2 && d <= k * 7) f.push([SUN[0] + x, SUN[1] + y, 'y']); }
      if (k >= 1) { const p = 0.5 + 0.5 * Math.sin((t - tTop) / 260); for (let n = 0; n < 8; n++) { const a = n / 8 * TAU + 0.39, r0 = 8.5, r1 = 9.5 + p * 1.5; for (let r = r0; r <= r1; r++) f.push([SUN[0] + r * Math.cos(a), SUN[1] + r * Math.sin(a), 'y']); } } }
    // the marbles, the thrown ball on top of everything
    for (let j = 0; j < NH; j++) { const p = marble(j, t); B5(f, p[0], p[1], 'i'); }
    if (runner[3] > 0) ball(runner[0], runner[1], runner[2]);
    return f;
  }

  def({ g: G, title: 'The whole machine', cols, rows, intro: 0, loop, speed: 0.4,
    why: 'Follow the orange. A ball spirals down a tower into a Newton\'s cradle; the far ball flies out and topples a shelf of books; the last book drops onto a seesaw that throws a second ball across into a funnel. It circles down, rolls along the ramp, and trips a trapdoor. The marbles pour out, split on a wedge into two fans, and turn two paddle wheels; a belt drives the gears that raise the flag. Then the sun comes up, and the whole thing rewinds.',
    frame(t) {
      // after the payoff the machine plays itself backwards to the start
      const tt = t < END ? t : t < END + REW ? END * (1 - easeIO(seg(t, END, END + REW))) : 0;
      return uniq(scene(tt, []).reverse(), cols, rows);
    } });
}


/* ─ GALTON BOARD ─ */
{
  const cols = 50, cx = 25, R = 10, yOut = 11, py0 = 14, dy = 3, floor = 63, NB = 200, hop = 105, gap = 34, T0 = 700;
  // the hopper: a funnel of balls, lowest cells first
  const hop0 = []; for (let y = 1; y <= 10; y++) for (let x = 0; x < cols; x++) if (Math.abs(x - cx) <= (11 - y) * 2.1 - 1.2) hop0.push([x, y]);
  hop0.sort((a, b) => b[1] - a[1] || Math.abs(a[0] - cx) - Math.abs(b[0] - cx));
  const balls = hop0.slice(0, NB);
  // drain order: the top centre goes first, so a crater opens and deepens toward the outlet
  balls.sort((a, b) => (a[1] + 0.9 * Math.abs(a[0] - cx)) - (b[1] + 0.9 * Math.abs(b[0] - cx)));
  // outcomes: exactly the binomial expected counts, shuffled; each ball takes a random path with that many rights
  const C = k => { let c = 1; for (let i = 0; i < k; i++) c = c * (R - i) / (i + 1); return c; };
  let ks = []; for (let k = 0; k <= R; k++) for (let n = 0; n < Math.round(NB * C(k) / 1024); n++) ks.push(k);
  while (ks.length < NB) ks.push(R / 2); ks = ks.slice(0, NB);
  const rnd = mulberry(4242); for (let i = ks.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [ks[i], ks[j]] = [ks[j], ks[i]]; }
  const binN = new Array(R + 1).fill(0);
  const B = balls.map(([hx, hy], j) => {
    const k = ks[j], steps = []; for (let i = 0; i < R; i++) steps.push(i < k ? 1 : -1);
    for (let i = R - 1; i > 0; i--) { const q = Math.floor(rnd() * (i + 1)); [steps[i], steps[q]] = [steps[q], steps[i]]; }
    const m = binN[k]++, bx = cx + (k - R / 2) * 4 + (m % 3) - 1, by = floor - 1 - Math.floor(m / 3);
    const t0 = T0 + j * gap, slide = Math.hypot(hx - cx, hy - yOut) * 22;
    return { hx, hy, steps, bx, by, t0, slide, k };
  });
  const tLand = b => b.t0 + b.slide + 160 + R * hop + Math.sqrt(2 * (b.by - (py0 + dy * R - 1)) / 0.0004);
  const landEnd = Math.max(...B.map(tLand)), TC = landEnd + 300, TR = TC + 3300, loop = TR + 2600;
  const sd = Math.sqrt(R / 4) * 4, curve = []; for (let x = cx - 23; x <= cx + 23; x++) curve.push([x, floor - 1.2 - NB * 4 * Math.exp(-((x - cx) ** 2) / (2 * sd * sd)) / (sd * 2.5066) / 3]);
  const ballAt = (b, t) => {
    const e = t - b.t0; if (e < 0) return [b.hx, b.hy];
    if (e < b.slide) { const k = e / b.slide; return [lerp(b.hx, cx, k), lerp(b.hy, yOut, k * k)]; }
    let s = e - b.slide; if (s < 160) return [cx, lerp(yOut, py0 - 1, (s / 160) ** 2)]; s -= 160;
    let x = cx; for (let r = 0; r < R; r++) { if (s < hop) { const k = s / hop, y0 = py0 + dy * r - 1; return [x + b.steps[r] * 2 * k, y0 + dy * k * k - 1.6 * Math.sin(Math.PI * k) * (1 - k)]; } s -= hop; x += b.steps[r] * 2; }
    const yb = py0 + dy * R - 1, y = yb + 0.0002 * s * s; return y >= b.by ? [b.bx, b.by] : [lerp(x, b.bx, clamp(s / 120, 0, 1)), y];
  };
  def({ g: G, title: 'Galton board', small: true, cols, rows: 64, intro: 0, loop, speed: 0.45,
    why: 'Two hundred balls, each bouncing left or right at random ten times. No single path is predictable, and together they always pile into the same bell curve.',
    frame(t) {
      const f = [];
      // hopper walls, pegs, bins
      line(f, cx - 22, 0, cx - 2, yOut - 1, 's'); line(f, cx + 22, 0, cx + 2, yOut - 1, 's');
      for (let r = 0; r < R; r++) for (let i = 0; i <= r; i++) f.push([cx + (i - r / 2) * 4, py0 + dy * r, 'm']);
      const yb = py0 + dy * R + 1;
      for (let k = 0; k <= R + 1; k++) { const x = cx + (k - R / 2) * 4 - 2; for (let y = yb; y < floor; y++) f.push([x, y, 's']); }
      for (let x = cx - 24; x <= cx + 24; x++) f.push([x, floor, 'm']);
      // the balls: in the hopper, falling, stacked; at the end they all fly home to the hopper
      const back = t > TR;
      for (const b of B) {
        let p;
        if (back) { const d = TR + (b.k % 2 ? 0 : 140) + Math.abs(b.bx - cx) * 9 + (floor - b.by) * 22, k = easeIO(seg(t, d, d + 900)); p = [lerp(b.bx, b.hx, k), lerp(b.by, b.hy, k) - Math.sin(Math.PI * k) * 6]; }
        else p = ballAt(b, t);
        f.push([Math.round(p[0]), Math.round(p[1]), 'i']);
      }
      // the bell curve the stacks were always going to make, drawn over them
      if (t > TC && t < TR + 400) { const p = seg(t, TC, TC + 900) * (1 - seg(t, TR, TR + 400)); for (let i = 0; i < curve.length - 1; i++) if (i / curve.length < p && curve[i][1] < floor - 2.2 && curve[i + 1][1] < floor - 2.2) line(f, curve[i][0], curve[i][1], curve[i + 1][0], curve[i + 1][1], 'o'); }
      return uniq(f, cols, 64);
    } });
}


/* ─ HOURGLASS ─ */
{
  const cols = 34, cx = 17, ny = 17, top = 5, bot = 29, rows = 34;
  // half-width of the glass at distance u (0 at the neck, 1 at the cap)
  const hw = u => 0.5 + 6.7 * Math.pow(Math.sin(Math.min(1, u * 1.18) * Math.PI / 2), 1.6) - (u > 0.85 ? (u - 0.85) * 7 : 0);
  const wAt = y => hw(Math.abs(y - ny) / (ny - top));
  const inside = (x, y) => Math.abs(x - cx) <= wAt(y) - 0.5;
  // sand at the start: the bottom of the top bulb, up to a level
  const top0 = []; for (let y = 9; y < ny; y++) for (let x = 0; x < cols; x++) if (inside(x, y)) top0.push([x, y]);
  top0.sort((a, b) => a[1] - b[1] || Math.abs(a[0] - cx) - Math.abs(b[0] - cx));
  const N = top0.length;
  // drain order: the middle of the surface goes first and a crater opens down to the neck
  const drain = top0.slice().sort((a, b) => (a[1] + 0.35 * Math.abs(a[0] - cx)) - (b[1] + 0.35 * Math.abs(b[0] - cx)) || a[0] - b[0]);
  // the pile in the bottom bulb grows as a cone at the angle of repose
  const cone = []; for (let y = ny + 1; y <= bot; y++) for (let x = 0; x < cols; x++) if (inside(x, y)) cone.push([x, y]);
  cone.sort((a, b) => ((bot - a[1]) + 0.62 * Math.abs(a[0] - cx)) - ((bot - b[1]) + 0.62 * Math.abs(b[0] - cx)) || a[0] - b[0]);
  const T0 = 400, dt = 70, g = 0.00016, DR = T0 + N * dt + 700, FL = DR + 600, FE = FL + 1500, SE = FE + 700, loop = SE + 500;
  const glass = []; for (let y = top; y <= bot; y++) { const w = Math.round(wAt(y) + 0.5); glass.push([cx - w, y], [cx + w, y]); }
  const frameC = []; for (let x = cx - 9; x <= cx + 9; x++) frameC.push([x, top - 2, 'm'], [x, bot + 2, 'm']);
  for (let y = top - 1; y <= bot + 1; y++) frameC.push([cx - 9, y, 'm'], [cx + 9, y, 'm']);
  // grain j: slides from its cell to the neck, falls, lands on the cone's tip and slides to its cell
  const grain = (j, t) => {
    const [x0, y0] = drain[j], [x1, y1] = cone[j], e = t - (T0 + j * dt); if (e < 0) return [x0, y0, 0];
    const sl = Math.hypot(x0 - cx, y0 - ny) * 30; if (e < sl) { const k = e / sl; return [lerp(x0, cx, k), lerp(y0, ny, k), 1]; }
    const apex = Math.max(ny + 1, y1 - Math.abs(x1 - cx) * 0.62), s = e - sl, fall = Math.sqrt(2 * Math.max(0, apex - ny) / g);
    if (s < fall) return [cx, ny + 0.5 * g * s * s, 1];
    const k = clamp((s - fall) / (60 + Math.abs(x1 - cx) * 45), 0, 1); return [lerp(cx, x1, k), lerp(apex, y1, k), k < 1 ? 1 : 2];
  };
  def({ g: G, title: 'Hourglass', small: true, cols, rows, intro: 0, loop, speed: 0.6,
    why: 'Every grain is one dot. The middle of the top drains first, so a crater opens, and the pile below grows as a cone at the angle of repose. Then it flips.',
    frame(t) {
      const f = [];
      // the flip: everything turns about the neck; then the sand slumps from the cap down into the funnel
      const ang = Math.PI * easeIO(seg(t, FL, FE)), ca = Math.cos(ang), sa = Math.sin(ang);
      const rot = (x, y) => [cx + (x - cx) * ca - (y - ny) * sa, ny + (x - cx) * sa + (y - ny) * ca];
      for (const [x, y, s] of frameC) { const p = rot(x, y); f.push([Math.round(p[0]), Math.round(p[1]), s]); }
      for (const [x, y] of glass) { const p = rot(x, y); f.push([Math.round(p[0]), Math.round(p[1]), 's']); }
      for (let j = 0; j < N; j++) {
        let p;
        if (t < FE) { const q = grain(j, t); p = rot(q[0], q[1]); }
        else { // slump: the pile, now upside down against the cap, falls back into the funnel shape it started in
          const [x1, y1] = cone[j], rx = 2 * cx - x1, ry = 2 * ny - y1, [x0, y0] = top0[j];
          const k = easeIn(seg(t, FE + (ny - ry) * 18, SE + (ny - ry) * 18 - 300)); p = [lerp(rx, x0, k), lerp(ry, y0, k)];
        }
        f.push([Math.round(p[0]), Math.round(p[1]), 'y']);
      }
      return uniq(f, cols, rows);
    } });
}


/* ─ BRACHISTOCHRONE ─ */
{
  const cols = 60, rows = 38, Ax = 4, Ay = 4, W = 42, H = 21, g = 0.000046; // cells per ms²
  // cycloid through A and B: solve (θ - sin θ) / (1 - cos θ) = W / H
  let lo = 0.1, hi = 6.2; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; ((m - Math.sin(m)) / (1 - Math.cos(m)) < W / H) ? lo = m : hi = m; }
  const thB = lo, rc = H / (1 - Math.cos(thB)), Rc = (W * W + H * H) / (2 * W);
  const tracks = [
    { st: 'm', p: s => [Ax + W * s, Ay + H * s] }, // straight
    { st: 'i', p: s => { const a = Math.PI + s * (Math.atan2(H, W - Rc) - Math.PI); return [Ax + Rc + Rc * Math.cos(a), Ay + Rc * Math.sin(a)]; } }, // circle
    { st: 'o', p: s => { const th = s * thB; return [Ax + rc * (th - Math.sin(th)), Ay + rc * (1 - Math.cos(th))]; } }, // cycloid
  ];
  // time each ball along its curve: v = sqrt(2 g depth)
  for (const tr of tracks) {
    const n = 2000, pts = []; for (let i = 0; i <= n; i++) pts.push(tr.p(i / n));
    let t = 0; const ts = [0];
    for (let i = 1; i <= n; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]), ym = (pts[i][1] + pts[i - 1][1]) / 2 - Ay; t += d / Math.sqrt(2 * g * Math.max(ym, 1e-3)); ts.push(t); }
    tr.pts = pts; tr.ts = ts; tr.T = t;
    tr.at = tt => { if (tt <= 0) return pts[0]; if (tt >= t) return pts[n]; let a = 0, b = n; while (b - a > 1) { const m = (a + b) >> 1; ts[m] < tt ? a = m : b = m; } const k = (tt - ts[a]) / (ts[b] - ts[a]); return [lerp(pts[a][0], pts[b][0], k), lerp(pts[a][1], pts[b][1], k)]; };
    tr.cells = []; const seen = new Set(); for (const [x, y] of pts) { const k = Math.round(x) * 100 + Math.round(y); if (!seen.has(k)) { seen.add(k); tr.cells.push([Math.round(x), Math.round(y)]); } }
  }
  const order = tracks.map((tr, i) => i).sort((a, b) => tracks[a].T - tracks[b].T); // cycloid, circle, line
  const S = 600, strobe = 110, v = Math.sqrt(2 * g * H), Bx = Ax + W, By = Ay + H;
  const last = S + Math.max(...tracks.map(tr => tr.T)) + 900, BACK = last + 1600, loop = BACK + 1400;
  const ball = (f, x, y, st) => { x = Math.round(x); y = Math.round(y) - 1; f.push([x, y, st], [x - 1, y, st], [x + 1, y, st], [x, y - 1, st], [x, y + 1, st]); };
  // past B, a short run-out where they line up in the order they finished
  const runout = (i, e) => { const rank = order.indexOf(i), stop = 9 - rank * 4, d = Math.min(stop, v * e - 0.5 * (v * v / (2 * stop)) * e * e); return [Bx + Math.max(0, e > v / (v * v / (2 * stop)) ? stop : d), By]; };
  def({ g: G, title: 'Brachistochrone', small: true, cols, rows, intro: 0, loop, speed: 0.4,
    why: 'Three balls race from the same start to the same finish: a straight ramp, a circular arc, and a cycloid. The cycloid dips lower than the finish and still wins. The dim marks are where each ball was, every tenth of a second.',
    frame(t) {
      const f = [];
      tracks.forEach(tr => { for (const [x, y] of tr.cells) f.push([x, y + 1, 's']); });
      for (let x = Bx; x <= Bx + 11; x++) f.push([x, By + 1, 's']);
      f.push([Bx + 11, By, 'm'], [Bx + 11, By - 1, 'm']);
      const back = seg(t, last + 300, BACK);
      tracks.forEach((tr, i) => {
        const e = t - S;
        // strobe ghosts
        if (back === 0) for (let s = strobe; s < Math.min(e, tr.T); s += strobe) { const [x, y] = tr.at(s); f.push([Math.round(x), Math.round(y) - 1, tr.st]); }
        let p = e <= tr.T ? tr.at(e) : runout(i, e - tr.T);
        if (back > 0) { const k = easeIO(seg(back, i * .12, .64 + i * .12)), q = runout(i, 1e9); p = [lerp(q[0], Ax, k), lerp(q[1], Ay, k) - Math.sin(Math.PI * k) * 8]; }
        ball(f, p[0], p[1], tr.st);
      });
      // a flag for the winner, the moment it arrives
      const tw = S + tracks[order[0]].T; if (t > tw && t < BACK) { const k = seg(t, tw, tw + 250); for (let y = 2; y < 2 + Math.round(k * 6); y++) f.push([Bx + 11, By - y, 'm']); if (k >= 1) f.push([Bx + 12, By - 7, 'o'], [Bx + 13, By - 7, 'o'], [Bx + 12, By - 6, 'o']); }
      return uniq(f, cols, rows);
    } });
}


/* ─ PENDULUM WAVE ─ */
{
  // seen from straight above: the beam runs left to right, each bob swings up and down the picture
  const cols = 58, rows = 46, n = 15, T = 30000, n0 = 20, cy = 22, Z = 18;
  const P = []; for (let k = 0; k < n; k++) P.push({ x: Math.round(4 + k * 3.55), N: n0 + k });
  const z = (p, t) => Z * Math.cos(2 * Math.PI * p.N * t / T);
  def({ g: G, title: 'Pendulum wave', small: true, cols, rows, intro: 0, loop: T, speed: 0.35,
    why: 'Fifteen pendulums seen from above, each a little shorter than the last: the longest swings 20 times in 30 seconds, the shortest 34. They drift through snakes, braids and two interleaved rows, then fall back into one line.',
    frame(t) {
      const f = [], sync = Math.min(t, T - t) < 450;
      for (let x = 1; x < cols - 1; x++) f.push([x, cy, 'm']);
      for (const p of P) { const y = Math.round(cy + z(p, t)); for (let q = Math.min(cy, y) + 1; q < Math.max(cy, y); q++) f.push([p.x, q, 'd']); }
      for (const p of P) {
        // a short smear behind each bob shows which way it's going
        for (const [dt, st] of [[150, 'd'], [90, 's']]) { const y = Math.round(cy + z(p, t - dt)); f.push([p.x, y, st], [p.x + 1, y, st]); }
      }
      for (const p of P) { const y = Math.round(cy + z(p, t)), st = sync ? 'y' : 'i'; f.push([p.x, y - 1, st], [p.x + 1, y - 1, st], [p.x - 1, y, st], [p.x, y, st], [p.x + 1, y, st], [p.x + 2, y, st], [p.x, y + 1, st], [p.x + 1, y + 1, st]); }
      return uniq(f.reverse(), cols, rows);
    } });
}


/* ─ STRANDBEEST ─ */
{
  // Theo Jansen's "holy numbers", in his units; the crank turns on (0,0), the frame pivot sits at (∓38, -7.8)
  const [a, b, c, d, e, f, g, h, i, j, k, m] = [38, 41.5, 39.3, 40.1, 55.8, 39.4, 36.7, 65.7, 49, 50, 61.9, 15], l = 7.8;
  const X = (p, r0, q, r1, s) => { const dx = q[0] - p[0], dy = q[1] - p[1], D = Math.hypot(dx, dy), A = (r0 * r0 - r1 * r1 + D * D) / (2 * D), H = Math.sqrt(Math.max(0, r0 * r0 - A * A)), mx = p[0] + A * dx / D, my = p[1] + A * dy / D; return s ? [mx + H * dy / D, my - H * dx / D] : [mx - H * dy / D, my + H * dx / D]; };
  // one left-facing leg at crank angle th: every joint, y up
  const leg = th => { const M = [m * Math.cos(th), m * Math.sin(th)], Y = [-a, -l], W = X(M, j, Y, b, 1), V = X(M, k, Y, c, 0), U = X(Y, d, W, e, 0), T = X(U, f, V, g, 1), S = X(T, h, V, i, 1); return { M, Y, W, V, U, T, S }; };
  const LINKS = [['M', 'W'], ['M', 'V'], ['Y', 'W'], ['Y', 'V'], ['Y', 'U'], ['W', 'U'], ['U', 'T'], ['V', 'T'], ['T', 'S'], ['V', 'S']];
  const Pd = 3000, loop = Pd * 4;
  // fit the whole linkage, over a full turn, into the picture
  let jx = 0, jy0 = -1e9, jy1 = 1e9; for (let n = 0; n < 72; n++) { const J = leg(n / 72 * 6.2832); for (const q in J) { jx = Math.max(jx, Math.abs(J[q][0])); jy0 = Math.max(jy0, J[q][1]); jy1 = Math.min(jy1, J[q][1]); } }
  const sc = 0.4, cols = Math.ceil(2 * jx * sc) + 8, cx = cols >> 1, cy = Math.ceil(jy0 * sc) + 3, rows = cy + Math.ceil(-jy1 * sc) + 6;
  // the foot's lowest point and its speed there set how fast the beach slides by
  let minY = 1e9, thLow = 0; for (let n = 0; n < 720; n++) { const th = n / 720 * 6.2832, y = leg(th).S[1]; if (y < minY) { minY = y; thLow = th; } }
  const dth = 0.01, v = (leg(thLow + dth).S[0] - leg(thLow - dth).S[0]) / (2 * dth) * sc * (6.2832 / Pd); // cells per ms, at the ground
  const gy = cy + Math.round(-minY * sc) + 1, Lg = Math.abs(v) * loop;
  // the foot's whole path, for the front leg
  const locus = []; { const seen = new Set(); for (let n = 0; n < 240; n++) { const S = leg(n / 240 * 6.2832).S, x = Math.round(cx + S[0] * sc), y = Math.round(cy - S[1] * sc), key = x * 100 + y; if (!seen.has(key)) { seen.add(key); locus.push([x, y]); } } }
  def({ g: G, title: 'Strandbeest', cols, rows, intro: 0, loop, speed: 0.25,
    why: 'Theo Jansen\'s beach animal, with his "holy numbers": eleven rod lengths that turn a spinning crank into a foot that glides flat along the sand and lifts clear on the way back. The two legs share one crank and take turns standing; the faint loops are the paths their feet trace.',
    frame(t) {
      const fr = [], th0 = -6.2832 * t / Pd, layers = [[0, 'i']];
      // the beach, sliding under it
      const sh = (Math.sign(v) * t * Math.abs(v)) % Lg;
      for (let x = 0; x < cols; x++) fr.push([x, gy, 's']);
      for (let n = 0; n < 34; n++) { const gx = ((hr(n * 7.1) * Lg + sh) % Lg + Lg) % Lg; const x = Math.round(gx * cols / Lg * (Lg > cols ? Lg / cols : 1)); if (x >= 0 && x < cols) fr.push([x, gy + 1 + Math.floor(hr(n * 3.3) * 3), 'd']); }
      // the faint path the front foot walks
      for (const [x, y] of locus) fr.push([x, y, 'd'], [2 * cx - x, y, 'd']);
      for (const [ph, st] of layers) for (const side of [1, -1]) {
        // the right leg is the left one mirrored, run off the same crank (so at the mirrored angle)
        const J = leg(side > 0 ? th0 + ph : Math.PI - (th0 + ph)), P = n => [cx + side * J[n][0] * sc, cy - J[n][1] * sc];
        for (const [p, q] of LINKS) { const A = P(p), B = P(q); line(fr, A[0], A[1], B[0], B[1], st); }
        if (st === 'i') { const F = P('S'); fr.push([Math.round(F[0]), Math.round(F[1]), 'o']); }
      }
      // the crank and the frame
      for (const side of [1, -1]) line(fr, cx, cy, cx + side * a * sc, cy + l * sc, 'i');
      circ(fr, cx, cy, m * sc, 'm'); line(fr, cx, cy, cx + m * sc * Math.cos(th0), cy - m * sc * Math.sin(th0), 'o');
      
      return uniq(fr.reverse(), cols, rows);
    } });
}


/* ─ CHLADNI PLATE ─ */
{
  const cols = 58, rows = 60, S0 = 2, SZ = 54, NG = 520, step = 60, settle = 46, hold = 50;
  const modes = [[1, 3, 1], [1, 4, -1], [2, 5, 1], [3, 4, 1], [3, 5, -1]];
  const F = (m, u, v) => { const [a, b, s] = m, pi = Math.PI; u -= .5; v -= .5; return (Math.cos(a * pi * u) * Math.cos(b * pi * v) + s * Math.cos(b * pi * u) * Math.cos(a * pi * v)) / 2; };
  const rnd = mulberry(1787); // Chladni's year
  const gx = new Float32Array(NG), gy = new Float32Array(NG); for (let i = 0; i < NG; i++) { gx[i] = rnd(); gy[i] = rnd(); }
  const frames = [];
  const sim = (m, steps, rec) => {
    for (let s = 0; s < steps; s++) {
      for (let i = 0; i < NG; i++) {
        const a = Math.abs(F(m, gx[i], gy[i])), e = 0.004, dfx = (F(m, gx[i] + e, gy[i]) ** 2 - F(m, gx[i] - e, gy[i]) ** 2) / (2 * e), dfy = (F(m, gx[i], gy[i] + e) ** 2 - F(m, gx[i], gy[i] - e) ** 2) / (2 * e);
        const th = rnd() * 6.2832, r = a * (0.07 + 0.08 * rnd());
        gx[i] += Math.cos(th) * r - dfx * 0.0004; gy[i] += Math.sin(th) * r - dfy * 0.0004;
        if (gx[i] < 0) gx[i] = -gx[i]; if (gx[i] > 1) gx[i] = 2 - gx[i]; if (gy[i] < 0) gy[i] = -gy[i]; if (gy[i] > 1) gy[i] = 2 - gy[i];
      }
      if (rec) { const c = []; for (let i = 0; i < NG; i++) c.push([S0 + Math.round(gx[i] * (SZ - 1)), S0 + Math.round(gy[i] * (SZ - 1)), 'i']); frames.push(uniq(c, cols, rows)); }
    }
  };
  // a warm-up lap (not shown) so the loop starts on a settled pattern
  sim(modes[modes.length - 1], settle, false);
  for (const m of modes) { sim(m, settle, true); for (let h = 0; h < hold; h++) frames.push(frames[frames.length - 1]); }
  const per = (settle + hold) * step, loop = frames.length * step;
  def({ g: G, title: 'Chladni plate', small: true, cols, rows, intro: 0, loop, speed: 0.6,
    why: 'Sand on a vibrating metal plate. Wherever the plate shakes, the grains get kicked; along the lines that stay still, they rest. Each time the pitch changes, the sand leaves the old lines and finds the new ones.',
    frame(t) {
      const f = [], i = Math.floor(t / step) % frames.length, phase = (t % per) / per, ringing = phase < settle / (settle + hold);
      for (let k = 0; k < SZ + 2; k++) f.push([S0 - 1 + k, S0 - 1, 'm'], [S0 - 1 + k, S0 + SZ, 'm'], [S0 - 1, S0 + k - 1, 'm'], [S0 + SZ, S0 + k - 1, 'm']);
      for (const c of frames[i]) f.push(c);
      // the driver under the middle of the plate: orange while it's singing
      const mid = S0 + (SZ >> 1); f.push([mid - 1, S0 + SZ + 1, ringing ? 'o' : 'm'], [mid, S0 + SZ + 1, ringing ? 'o' : 'm'], [mid, S0 + SZ + 2, 'm'], [mid - 1, S0 + SZ + 2, 'm']);
      return uniq(f, cols, rows);
    } });
}

})();
