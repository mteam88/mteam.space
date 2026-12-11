// more counters & proof of a human (Dec 9 board, round 2)
(() => {
setName('counters');
const G = 'More counters & proof of a human';

// ---- local helpers ----
// keep the last style written to each cell, so the dot count stays honest
const uniq = f => { const m = new Map(); for (const c of f) m.set(c[0] + ',' + c[1], c); return [...m.values()]; };
const line = (f, x0, y0, x1, y1, st) => { x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1); const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy; for (;;) { f.push([x0, y0, st]); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } } return f; };
const ring = (f, cx, cy, r, st, skip) => { const n = Math.ceil(r * 8); const seen = new Set(); for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2, x = Math.round(cx + Math.cos(a) * r), y = Math.round(cy + Math.sin(a) * r), key = x + ',' + y; if (seen.has(key) || (skip && skip(x, y))) continue; seen.add(key); f.push([x, y, st]); } return f; };
const box = (f, x0, y0, x1, y1, st) => { for (let x = x0; x <= x1; x++) f.push([x, y0, st], [x, y1, st]); for (let y = y0 + 1; y < y1; y++) f.push([x0, y, st], [x1, y, st]); return f; };
const fill = (f, x0, y0, w, h, st) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) f.push([x0 + x, y0 + y, st]); return f; };
const ground = (f, x0, x1, y) => { for (let x = x0; x <= x1; x++) f.push([x, y, 's']); return f; };
const fmt = n => n.toLocaleString('en-US');
const inside = (x, y, bx, by, w, h) => x >= bx && x < bx + w && y >= by && y < by + h;
const step2 = (t, ms) => Math.floor(t / ms) % 2;

/* 1 ─ steps: a treadwheel */
def({ g: G, title: 'The treadwheel', data: 'Fitbit steps today (~10.2k) and since Oct 2024 (6.4M).',
  why: 'A medieval treadwheel crane with you walking inside it. Every step turns the wheel a notch, the shaft turns the gear, and the counter ticks. The foreman keeps the books.',
  cols: 100, rows: 56, intro: 1600, loop: 30000, frame(t) {
    const f = [], cx = 22, cy = 25, R = 19, gy = 47, build = seg(t, 0, 1400);
    const stepMs = 450, n = t < 1600 ? 0 : Math.floor((t - 1600) / stepMs), th = -n * 1.0 / R; // the floor of the wheel moves one cell per step
    const sh = [];
    // legs: an A-frame from hub to ground on each side
    line(sh, cx, cy, cx - 12, gy - 1, 's'); line(sh, cx, cy, cx + 12, gy - 1, 's');
    ring(sh, cx, cy, R, 'm');
    ring(sh, cx, cy, R - 3, 'm', (x, y) => inside(x, y, cx - 3, gy - 11, 7, 9));
    // rungs between the rims, and spokes, both turn with your steps
    for (let k = 0; k < 20; k++) { const a = th + k / 20 * Math.PI * 2; line(sh, cx + Math.cos(a) * (R - 2), cy + Math.sin(a) * (R - 2), cx + Math.cos(a) * (R - 1), cy + Math.sin(a) * (R - 1), 'i'); }
    for (let k = 0; k < 6; k++) { const a = th + k / 6 * Math.PI * 2, s = []; line(s, cx + Math.cos(a) * 2, cy + Math.sin(a) * 2, cx + Math.cos(a) * (R - 4), cy + Math.sin(a) * (R - 4), 's'); for (const c of s) if (!inside(c[0], c[1], cx - 3, gy - 11, 7, 9)) sh.push(c); }
    fill(sh, cx - 1, cy - 1, 3, 3, 'y');
    // shaft to the gearbox
    for (let x = cx + 2; x <= 47; x++) sh.push([x, cy, 'y']);
    const gx = 47, gyy = cy; ring(sh, gx, gyy, 3, 'm');
    for (let k = 0; k < 6; k++) { const a = -th * (R / 3) * 0.25 + k / 6 * Math.PI * 2; sh.push([Math.round(gx + Math.cos(a) * 4), Math.round(gyy + Math.sin(a) * 4), 'm']); }
    // counter housing on legs
    const bx0 = 52, bx1 = 98, by0 = 9, by1 = 29;
    box(sh, bx0, by0, bx1, by1, 'm');
    for (let y = by1 + 1; y < gy; y++) sh.push([bx0 + 4, y, 's'], [bx1 - 4, y, 's']);
    ground(sh, 1, 98, gy);
    put(f, t < 1600 ? part({ cells: sh }, build, upward) : { cells: sh }, 0, 0);
    // the count
    const count = 10214 + n, s = fmt(count), big = scale(T(s), 2);
    if (t > 1000) {
      const ox = bx0 + 1 + ((bx1 - bx0 - 1 - big.w) >> 1), oy = by0 + 9;
      // the last digit flashes as it turns over
      const lastW = 6, fresh = t > 1600 && ((t - 1600) % stepMs) < 140;
      for (const [x, y] of big.cells) f.push([ox + x, oy + y, fresh && x >= big.w - lastW ? 'o' : 'i']);
    }
    if (t > 1200) { const lab = T('STEPS TODAY'); put(f, lab, bx0 + 1 + ((bx1 - bx0 - 1 - lab.w) >> 1), by0 + 2, 'm'); ctext(f, '6.4M STEPS SINCE OCT 2024', 100, gy + 3, 's'); }
    // you, walking inside the wheel
    man(f, t < 1600 ? 'stand' : step2(t - 1600, stepMs) ? 'walk' : 'stand', cx - 2, gy - 11 + 1 - 0);
    // the foreman under the counter: reads it, writes it down
    const fl = t < 1600 ? 0 : ((t - 1600) % 6000);
    man(f, fl > 3000 && fl < 4200 ? (step2(t, 200) ? 'up2' : 'stand') : 'stand', 66, gy - 7);
    fill(f, 71, gy - 5, 2, 3, 'y'); // his ledger
    return uniq(f);
  } });

/* 2 ─ messages: the mailroom */
def({ g: G, title: 'The mailroom', data: 'Texts today: ~536 received, ~63 sent (77k sent all-time).',
  why: 'Letters drop down the chute about eight times faster than the one sorter can file them, so the heap keeps growing. Every so often you walk one letter over to the mailbox. That\'s your real in/out ratio today.',
  cols: 100, rows: 56, intro: 1400, loop: 8000, frame(t) {
    const f = [], gy = 52, build = seg(t, 0, 1300), L = t < 1400 ? -1 : (t - 1400) % 8000;
    const sh = [];
    // ceiling, and a chute down from it into the bin
    for (let x = 1; x <= 98; x++) sh.push([x, 20, 's']);
    const c0 = 6, c1 = 12, cBot = 36;
    for (let y = 21; y <= cBot; y++) sh.push([c0, y, 'm'], [c1, y, 'm']);
    sh.push([c0 - 1, cBot + 1, 'm'], [c1 + 1, cBot + 1, 'm']);
    // the bin
    for (let y = gy - 6; y < gy; y++) sh.push([2, y, 'm'], [17, y, 'm']);
    // pigeonholes: 7 x 3
    const hx = 34, hy = 25, pw = 6, ph = 5, NC = 7, NR = 3;
    for (let r = 0; r <= NR; r++) for (let x = hx; x <= hx + NC * pw; x++) sh.push([x, hy + r * ph, 'm']);
    for (let c = 0; c <= NC; c++) for (let y = hy; y <= hy + NR * ph; y++) sh.push([hx + c * pw, y, 'm']);
    for (let y = hy + NR * ph + 1; y < gy; y++) sh.push([hx + 1, y, 's'], [hx + NC * pw - 1, y, 's']);
    // the mailbox
    const mb = 87; put(sh, rows(['..bbbbb..', '.bbbbbbb.', 'bbbbbbbbb', 'bmmmmmmmb', 'bbbbbbbbb', 'bbbbbbbbb', 'bbbbbbbbb', 'bbbbbbbbb', '.b.....b.', '.b.....b.']), mb, gy - 10);
    ground(sh, 1, 98, gy);
    put(f, t < 1400 ? part({ cells: sh }, build, upward) : { cells: sh }, 0, 0);
    // the counts, each over its own end of the room
    if (t > 900) {
      const a = scale(T('536'), 2); put(f, a, 2, 3, 'i'); text(f, 'IN', 2 + a.w + 3, 8, 'm');
      const b = scale(T('63'), 2), ow = b.w + 3 + T('OUT').w; put(f, b, 98 - ow, 3, 'o'); text(f, 'OUT', 98 - ow + b.w + 3, 8, 'm');
      ctext(f, 'TEXTS TODAY', 100, 14, 's');
    }
    // holes: which are full. 13 start full, 8 fill during the loop
    const order = [3, 17, 9, 0, 12, 20, 6, 14], per = 1000;
    const full = new Set([1, 2, 4, 5, 7, 8, 10, 11, 13, 15, 16, 18, 19]);
    for (let k = 0; k < 8; k++) if (L >= 0 && L > k * per + 820) full.add(order[k]);
    if (t > 1200) for (const h of full) { const c = h % NC, r = Math.floor(h / NC); fill(f, hx + c * pw + 2, hy + r * ph + 2, 3, 2, 'i'); }
    // letters fall every 470ms; the sorter takes one a second, so the heap grows
    const fallMs = 470, fallDur = 380, landed = L < 0 ? 2 : 2 + Math.floor((L + fallMs - fallDur) / fallMs), taken = L < 0 ? 0 : Math.floor((L + per - 350) / per);
    if (L >= 0) { const lf = L % fallMs; if (lf < fallDur) { const y = Math.round(lerp(18, gy - 8, lf / fallDur)); if (y > 20) fill(f, c0 + 2, y, 3, 2, 'i'); } }
    const heap = clamp(landed - taken, 1, 15);
    for (let k = 0; k < heap; k++) { const r = Math.floor(k / 3), c = k % 3; fill(f, 4 + c * 4 + (r % 2), gy - 2 - r * 3, 3, 2, 'i'); }
    if (L < 0) { man(f, 'stand', 20, gy - 7); man(f, 'stand', 76, gy - 7); return uniq(f); }
    // the sorter: at the heap, letter overhead, walks to the hole, tosses it in
    const k = Math.floor(L / per), lt = L % per, h = order[k], hc = h % NC, hr_ = Math.floor(h / NC), tx = hx + hc * pw + 2, ty = hy + hr_ * ph + 2;
    const standX = clamp(tx - 3, hx - 5, hx + NC * pw - 4);
    let mx, pose, carry = null;
    if (lt < 350) { mx = 20; pose = lt < 200 ? 'stand' : 'up'; if (lt >= 200) carry = [21, gy - 10]; }
    else if (lt < 650) { mx = lerp(20, standX, seg(lt, 350, 650)); pose = 'up'; carry = [Math.round(mx) + 1, gy - 10]; }
    else if (lt < 820) { mx = standX; pose = 'up'; const p = seg(lt, 650, 820); carry = [Math.round(lerp(standX + 1, tx, p)), Math.round(lerp(gy - 10, ty, p) - Math.sin(p * Math.PI) * 4)]; }
    else { mx = lerp(standX, 20, seg(lt, 820, 1000)); pose = step2(lt, 90) ? 'walk' : 'stand'; }
    if (carry) fill(f, carry[0], carry[1], 3, 2, 'i');
    man(f, pose, Math.round(mx), gy - 7);
    // you, posting the one that goes out
    let yx = 76, yp = 'stand', out = null;
    if (L > 4000 && L < 5000) { yx = lerp(76, mb - 6, seg(L, 4000, 5000)); yp = 'up'; out = [Math.round(yx) + 1, gy - 10]; }
    else if (L >= 5000 && L < 5600) { yx = mb - 6; yp = 'up'; const p = seg(L, 5100, 5500); out = [Math.round(lerp(mb - 5, mb + 3, p)), Math.round(lerp(gy - 10, gy - 7, p) - Math.sin(p * Math.PI) * 3)]; }
    else if (L >= 5600 && L < 6800) { yx = lerp(mb - 6, 76, seg(L, 5600, 6800)); yp = step2(L, 140) ? 'walk' : 'stand'; }
    if (out && L < 5500) fill(f, out[0], out[1], 3, 2, 'o');
    man(f, yp, Math.round(yx), gy - 7);
    return uniq(f);
  } });

/* 3 ─ X posts seen: the scroll that never ends */
def({ g: G, title: 'The scroll that never ends', data: 'X posts you\'ve scrolled past since Nov 25 (~11k, about 780 a day).',
  why: 'One man up on the scaffold cranks the roll, the other just reads. Posts keep coming down and fold up on the floor, and the count ticks every time one passes his eyes.',
  cols: 100, rows: 60, intro: 1500, loop: 36000, frame(t) {
    const f = [], gy = 54, build = seg(t, 0, 1400), rx = 22, ry = 6;
    const v = t < 1500 ? 0 : (t - 1500) / 120; // cells scrolled
    const sh = [];
    // the roll on its post
    ring(sh, rx, ry, 4, 'm'); for (let x = rx - 10; x < rx - 4; x++) sh.push([x, ry, 's']);
    for (let y = ry; y < gy; y++) sh.push([rx - 10, y, 's']);
    // the scaffold for the crank man: deck, two legs, cross braces
    const s0 = rx + 12, s1 = rx + 22, deck = 16;
    for (let x = s0; x <= s1; x++) sh.push([x, deck, 'm']);
    for (let y = deck + 1; y < gy; y++) sh.push([s0 + 1, y, 's'], [s1 - 1, y, 's']);
    for (let b = 0; b < 3; b++) { const y0 = deck + 1 + b * 12, y1 = Math.min(gy - 1, y0 + 12); line(sh, s0 + 1, y0, s1 - 1, y1, 's'); line(sh, s1 - 1, y0, s0 + 1, y1, 's'); }
    ground(sh, 1, 98, gy);
    put(f, t < 1500 ? part({ cells: sh }, build, upward) : { cells: sh }, 0, 0);
    // the roll turns: marks on it
    for (let k = 0; k < 3; k++) { const a = v / 4 + k * 2.09; f.push([Math.round(rx + Math.cos(a) * 2), Math.round(ry + Math.sin(a) * 2), 'i']); }
    // the paper, from under the roll to the floor
    const px = rx - 8, pw = 17, top = ry + 4, bot = gy - 5, postH = 10;
    const postAt = (i, yy, x) => {
      if (yy === postH - 1) return x % 2 ? null : 's';
      if (yy === 0) return null;
      const av = ['b', 'o', 'p', 'g', 'y'][Math.floor(hr(i * 7.3) * 5)];
      if (yy <= 2 && x >= 1 && x <= 2) return av;
      if (yy === 1 && x >= 4 && x < 4 + 3 + Math.floor(hr(i * 3.1) * 5)) return 'i';
      const media = hr(i * 11.7) > .6;
      if (media && yy >= 3 && yy <= 7 && x >= 4 && x <= pw - 2) return yy === 3 || yy === 7 || x === 4 || x === pw - 2 ? 'm' : (hr(i + x * 5 + yy * 9) > .7 ? av : null);
      if (!media && yy >= 3 && yy <= 7 && yy % 2 === 1) { const w = 4 + Math.floor(hr(i * 5 + yy) * (pw - 7)); return x >= 4 && x < 4 + w ? 'm' : null; }
      return null;
    };
    if (t > 900) for (let y = top; y <= bot; y++) {
      const o = y - top - v, i = Math.floor(o / postH), yy = ((Math.floor(o) % postH) + postH) % postH;
      f.push([px - 1, y, 'd'], [px + pw, y, 'd']);
      for (let x = 0; x < pw; x++) { const st = postAt(i, yy, x); if (st) f.push([px + x, y, st]); }
    }
    // the folds piling up on the floor
    const folds = 1 + Math.min(4, Math.floor(v / postH / 4));
    if (t > 1300) for (let k = 0; k < folds; k++) { const y = gy - 1 - k, w = pw + 2 - (k % 2) * 2; for (let x = 0; x < w; x++) f.push([px - 1 + (k % 2) + x, y, k % 2 ? 's' : 'm']); }
    // the reader, left of the paper
    const eyeY = gy - 7; man(f, 'stand', px - 8, eyeY);
    // the crank man on the scaffold
    const ca = v / 3, hx = s0 + 6 + Math.round(Math.cos(ca) * 2), hy = ry + Math.round(Math.sin(ca) * 2);
    for (let x = rx + 5; x <= s0 + 6; x++) f.push([x, ry, 'm']);
    line(f, s0 + 6, ry, hx, hy, 'm'); f.push([hx, hy, 'o']);
    man(f, Math.sin(ca) < 0 ? 'up' : 'up2', s0 + 4, deck - 7);
    // the count: posts that have passed the reader's eyes
    const seen = 11042 + (t < 1500 ? 0 : Math.floor((eyeY - top + v) / postH) - Math.floor((eyeY - top) / postH));
    if (t > 800) {
      put(f, scale(T(fmt(seen)), 2), 53, 12, 'i');
      text(f, 'POSTS SEEN', 53, 26, 'm'); text(f, 'SINCE NOV 25', 53, 33, 's'); text(f, '780 A DAY', 53, 44, 's');
    }
    return uniq(f);
  } });

/* 4 ─ "continue": the tally wall */
const TALLY = 223;
def({ g: G, title: 'Continue, 223 times', data: 'Times you\'ve typed "continue" to an agent (223, all-time).',
  why: 'Scratched into the wall like a prisoner counting days: every mark is a time an agent stopped and you had to type "continue". He scratches today\'s, steps back, and looks at the wall.',
  cols: 100, rows: 60, intro: 3000, loop: 9000, frame(t) {
    const f = [], gy = 54, x0 = 5, y0 = 15, gw = 10, rh = 7, perRow = 9;
    const L = t < 3000 ? -1 : (t - 3000) % 9000;
    const mark = (m, st, p) => {
      const g = Math.floor(m / 5), j = m % 5, gx = x0 + (g % perRow) * gw, gyy = y0 + Math.floor(g / perRow) * rh, c = [];
      if (j < 4) for (let y = 0; y < 5; y++) c.push([gx + 1 + j * 2, gyy + y]);
      else line(c, gx, gyy + 4, gx + 8, gyy, null);
      const n = p == null ? c.length : Math.ceil(c.length * p);
      for (let k = 0; k < n; k++) f.push([c[k][0], c[k][1], st]);
    };
    // the intro: two years of marks go up fast
    const done = L < 0 ? Math.floor(seg(t, 200, 2800) * (TALLY - 1)) : TALLY - 1;
    for (let m = 0; m < done; m++) mark(m, 'm');
    const g = Math.floor((TALLY - 1) / 5), gx = x0 + (g % perRow) * gw + 1 + ((TALLY - 1) % 5) * 2;
    // a barred window high on the wall, and a cot
    put(f, rows(['mmmmmmmmm', 'm.m.m.m.m', 'm.m.m.m.m', 'm.m.m.m.m', 'mmmmmmmmm']), 86, 2);
    for (let x = 4; x <= 20; x++) f.push([x, gy - 3, 'm']); for (let x = 5; x <= 8; x++) f.push([x, gy - 4, 'i']);
    f.push([5, gy - 2, 's'], [5, gy - 1, 's'], [19, gy - 2, 's'], [19, gy - 1, 's']);
    if (L >= 0) {
      if (L > 1800) mark(TALLY - 1, L < 6200 ? 'o' : 'm', seg(L, 1800, 3600));
      // he gets up, walks to the wall, scratches (arm up), steps back, looks, goes back to the cot
      let mx, pose;
      if (L < 1800) { mx = lerp(22, gx - 2, seg(L, 300, 1800)); pose = L < 300 ? 'stand' : step2(L, 150) ? 'walk' : 'stand'; }
      else if (L < 3700) { mx = gx - 2; pose = step2(L, 110) ? 'up2' : 'stand'; }
      else if (L < 4300) { mx = lerp(gx - 2, gx - 12, seg(L, 3700, 4300)); pose = step2(L, 150) ? 'walk' : 'stand'; }
      else if (L < 7200) { mx = gx - 12; pose = 'stand'; }
      else { mx = lerp(gx - 12, 22, seg(L, 7200, 8800)); pose = step2(L, 150) ? 'walk' : 'stand'; }
      man(f, pose, Math.round(mx), gy - 7);
    } else man(f, 'stand', 22, gy - 7);
    ground(f, 1, 98, gy);
    // count
    const shown = L < 0 ? done : TALLY - 1 + (L > 3600 ? 1 : 0), hot = L > 3600 && L < 6200;
    if (t > 400) { const big = scale(T(String(shown)), 2); put(f, big, x0, 1, hot ? 'o' : 'i'); text(f, '\'CONTINUE\'', x0 + big.w + 4, 1, 'm'); text(f, 'TYPED, ALL-TIME', x0 + big.w + 4, 7, 's'); }
    return uniq(f);
  } });

/* 5 ─ small: phone unlocks */
def({ g: G, title: 'Unlocks', small: true, data: 'Phone unlocks today (~110 a day).',
  why: 'A man and a door shaped like a phone. He opens it, peeks in, shuts it, walks off, and comes right back to open it again. Over a hundred times today.',
  cols: 40, rows: 24, intro: 0, loop: 7000, frame(t) {
    const f = [], gy = 22, dx = 30, dy = 8, dw = 9;
    const open = (t > 800 && t < 2200) || (t > 4300 && t < 5400);
    // the phone-door: a hinge on the left, a lit screen when it's open
    for (let x = dx + 1; x < dx + dw; x++) f.push([x, dy, 'm']);
    for (let y = dy + 1; y < gy; y++) f.push([dx + dw, y, 'm'], [dx, y, open ? 's' : 'm']);
    if (open) { for (let y = dy + 2; y < gy - 1; y++) for (let x = dx + 2; x < dx + dw - 1; x++) if ((x + y) % 2 === 0) f.push([x, y, y < dy + 4 ? 'i' : 'b']); }
    else for (let x = dx + 3; x < dx + dw - 2; x++) f.push([x, gy - 2, 's']);
    let mx = 21, pose = 'stand';
    if (t < 800) { mx = lerp(13, 22, seg(t, 0, 700)); pose = step2(t, 140) ? 'walk' : 'stand'; }
    else if (t < 2200) { mx = 22; pose = 'up2'; }
    else if (t < 3200) { mx = lerp(22, 14, seg(t, 2300, 3100)); pose = step2(t, 140) ? 'walk' : 'stand'; }
    else if (t < 4200) { mx = lerp(14, 22, seg(t, 3400, 4200)); pose = step2(t, 140) ? 'walk' : 'stand'; }
    else if (t < 5400) { mx = 22; pose = 'up2'; }
    else { mx = lerp(22, 13, seg(t, 5500, 6800)); pose = step2(t, 140) ? 'walk' : 'stand'; }
    man(f, pose, Math.round(mx), gy - 7);
    for (let x = 10; x < 40; x += 2) f.push([x, gy, 's']);
    const n = 102 + (t > 800 ? 1 : 0) + (t > 4300 ? 1 : 0), hot = (t > 800 && t < 1400) || (t > 4300 && t < 4900);
    text(f, String(n), 1, 1, hot ? 'o' : 'i'); text(f, 'UNLOCKS', 1, 7, 'm');
    return uniq(f);
  } });

/* 6 ─ small: the clock in Columbus */
const NOW = (() => { try { const p = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: 'numeric', minute: '2-digit', second: '2-digit', hour12: false }).formatToParts(new Date()); const g = k => +((p.find(x => x.type === k) || {}).value); return { h: g('hour') % 24, m: g('minute'), s: g('second') }; } catch (e) { return { h: 23, m: 4, s: 0 }; } })();
def({ g: G, title: 'Local time, Columbus', small: true, data: 'Your local time (Columbus, Ohio), live to the second.',
  why: 'The second hand is a little guy walking the line: one crossing a minute. When he reaches the end, the minute flips and he turns around.',
  cols: 40, rows: 24, intro: 0, loop: 600000, frame(t) {
    const f = [], gy = 20;
    const S = NOW.h * 3600 + NOW.m * 60 + NOW.s + t / 1000, sec = S % 60, mins = Math.floor(S / 60) % 60, hrs = Math.floor(S / 3600) % 24;
    const flip = sec < 0.7; // the minute just turned over
    const hh = String(hrs % 12 || 12), mm = String(mins).padStart(2, '0'), hsh = scale(T(hh + ':'), 2), msh = scale(T(mm), 2), w = hsh.w + 2 + msh.w, x0 = (40 - w) >> 1;
    put(f, hsh, x0, 0, 'i'); put(f, msh, x0 + hsh.w + 2, 0, flip ? 'o' : 'i');
    // the line he walks: a tick every ten seconds
    for (let k = 0; k <= 6; k++) f.push([1 + Math.round(k * 37 / 6), gy, 'm']);
    const p = sec / 60, dir = mins % 2 === 0 ? 1 : -1, mx = dir > 0 ? lerp(-1, 36, p) : lerp(36, -1, p);
    man(f, flip ? 'up' : step2(t, 420) ? 'walk' : 'stand', Math.round(mx), gy - 7);
    text(f, hrs < 12 ? 'AM' : 'PM', x0 + w - 7, 12, 's');
    return uniq(f);
  } });

/* 7 ─ small: now playing */
def({ g: G, title: 'Now playing', small: true, live: ['track'], data: 'Your current track (Spotify / phone media session). Yosef has no now-playing feed yet, so the site never plays this (live.json has no track).',
  why: 'A hand-cranked gramophone. A man winds it, the record turns, and whoever you\'re listening to scrolls out under it.',
  cols: 40, rows: 24, intro: 0, loop: 9000, frame(t) {
    const f = [], gy = 17;
    // cabinet and platter
    box(f, 8, gy - 4, 17, gy - 1, 's');
    for (let x = 7; x <= 18; x++) f.push([x, gy - 5, 'm']);
    const a = t / 200; f.push([Math.round(12.5 + Math.cos(a) * 5), gy - 5, 'i'], [12, gy - 5, 'o'], [13, gy - 5, 'o']);
    // the brass horn: a bell on a 45-degree neck, rising from the tonearm
    const T0 = [15, gy - 6], u = [Math.SQRT1_2, -Math.SQRT1_2], v = [Math.SQRT1_2, Math.SQRT1_2], M = [T0[0] + 8.5 * u[0], T0[1] + 8.5 * u[1]], mr = 4.6;
    line(f, T0[0], T0[1], M[0] + v[0] * mr, M[1] + v[1] * mr, 'y'); line(f, T0[0], T0[1], M[0] - v[0] * mr, M[1] - v[1] * mr, 'y');
    for (let k = 0; k < 22; k++) { const q = k / 22 * Math.PI * 2, c = Math.cos(q) * mr, d = Math.sin(q) * 1.3; f.push([Math.round(M[0] + v[0] * c + u[0] * d), Math.round(M[1] + v[1] * c + u[1] * d), 'y']); }
    // the crank on the side, and the man winding it
    const ca = t / 260, kx = 5 + Math.round(Math.cos(ca) * 1.4), ky = gy - 3 + Math.round(Math.sin(ca) * 1.4);
    f.push([7, gy - 3, 'm'], [6, gy - 3, 'm'], [kx, ky, 'o']);
    man(f, Math.sin(ca) < 0 ? 'up2' : 'stand', 0, gy - 7);
    // notes out of the horn
    { const p = (t / 1800) % 1, nx = 29 + Math.round(p * 6), ny = Math.round(7 - p * 7); put(f, rows(['..##', '..#.', '..#.', '###.', '##..']), nx, ny, p > .7 ? 's' : 'i'); }
    // the name scrolls along the floor
    const sh = T(String(LIVE().track || 'CAGE THE ELEPHANT').toUpperCase()), off = Math.floor(t / 75) % (sh.w + 40);
    for (const [x, y] of sh.cells) { const xx = 40 - off + x; if (xx >= 0 && xx < 40) f.push([xx, gy + 2 + y, 'i']); }
    for (let x = 0; x < 40; x += 2) f.push([x, gy, 's']);
    return uniq(f);
  } });
})();
