// the first ten (Dec 9 board)
setName('first');
/* ---------- the pictures ---------- */
const HORSE = asset('/pictures/horse.json');


/* 1 ─ COUNTERS */
// followers: a crane lowers the new digit in while the old one goes down to the pile
def({ g: 'Counters from your life', title: 'Followers, by crane', live: ['followers'], data: 'X followers, live (live.json, checked every 30 min). The crane re-sets the last digit from the previous count.',
  why: 'A crew is always on site. When someone follows you, the crane lifts the old last digit away and lowers the new one in while the crew guides it.',
  cols: 100, rows: 58, intro: 1800, loop: 6600, frame(t) {
    const f = [], lt = t < 1800 ? -1 : (t - 1800) % 6600, live = LIVE();
    // the real count; the swap re-enacts the last real change (or lifts and re-sets the same digit if none is known)
    const n = live.followers, s = n.toLocaleString('en-US'), prev = (live.followers_prev || n).toLocaleString('en-US');
    const x0 = 4, y0 = 16, gy = 56, head = s.slice(0, -1), hw = T(head).w * 3 + 3, dx = x0 + hw;
    const big = sh => scale(T(sh), 3);
    put(f, t < 1800 ? part(big(head), t / 1500, upward) : big(head), x0, y0);
    // crane: a braced mast, a truss jib over the digit, a counterweight
    const mx = dx + 22, jy = 4;
    for (let y = jy; y < gy; y++) { f.push([mx, y, 'm'], [mx + 3, y, 'm']); const q = (y - jy) % 6; if (q < 4) f.push([mx + (y % 12 < 6 ? q : 3 - q), y, 'm']); }
    for (let x = dx - 2; x <= mx + 12; x++) { f.push([x, jy, 'm']); if (x < mx || x > mx + 3) f.push([x, jy + 2, 'm']); if (x % 4 === 0) f.push([x, jy + 1, 'm']); }
    for (let x = mx + 8; x <= mx + 12; x++) for (let y = jy + 3; y < jy + 7; y++) f.push([x, y, 's']);
    for (let x = mx; x <= mx + 3; x++) for (let y = jy - 3; y < jy; y++) f.push([x, y, x === mx + 2 && y === jy - 2 ? 'y' : 'm']);
    // the swap: lift the old digit out, set it down by the mast, the crew re-sets its dots into the new digit, lift it back in
    const oldD = big(prev.slice(-1)), newD = big(s.slice(-1)), top = jy + 3, sx = dx + 11, gtop = gy - 16;
    let hx = dx, hy = top, hang = null, st = 'i', placed = null, ground = null;
    const L = lt;
    if (L < 0) placed = t > 1000 ? newD : null;
    else if (L < 700) { hy = lerp(top, y0 - 2, seg(L, 0, 700)); placed = oldD; }
    else if (L < 1400) { hy = lerp(y0 - 2, y0 - 8, seg(L, 700, 1400)); hang = oldD; }
    else if (L < 2100) { hy = y0 - 8; hx = lerp(dx, sx, seg(L, 1400, 2100)); hang = oldD; }
    else if (L < 2800) { hx = sx; hy = lerp(y0 - 8, gtop - 2, seg(L, 2100, 2800)); hang = oldD; }
    else if (L < 3900) { // on the ground: the old digit's dots go back to the pile as the new one's come up
      hx = sx; hy = lerp(gtop - 2, gtop - 6, seg(L, 2800, 3200)); const p = seg(L, 2900, 3800);
      ground = { cells: part(oldD, 1 - p, c => -c[1] * 1000 + c[0]).cells.map(c => [c[0], c[1], 'i']).concat(part(newD, p, upward).cells.map(c => [c[0], c[1], 'o'])) };
    }
    else if (L < 4500) { hx = sx; hy = lerp(gtop - 2, y0 - 8, seg(L, 3900, 4500)); hang = newD; st = 'o'; if (L < 4000) hy = gtop - 2; }
    else if (L < 5200) { hy = y0 - 8; hx = lerp(sx, dx, seg(L, 4500, 5200)); hang = newD; st = 'o'; }
    else if (L < 5800) { hx = dx; hy = lerp(y0 - 8, y0 - 2, seg(L, 5200, 5800)); hang = newD; st = 'o'; }
    else { hx = dx; hy = lerp(y0 - 2, top, seg(L, 6000, 6400)); placed = newD; st = L < 6200 ? 'o' : 'i'; }
    hx = Math.round(hx); hy = Math.round(hy);
    const cx = hx + 4;
    for (let y = top; y < hy; y++) f.push([cx, y, 'm']);
    f.push([cx - 1, hy, 'o'], [cx, hy, 'o'], [cx + 1, hy, 'o']);
    if (hang) put(f, hang, hx, hy + 2, st);
    if (placed) put(f, placed, dx, y0, st);
    if (ground) put(f, ground, sx, gtop);
    if (t > 700) ctext(f, 'FOLLOWERS ON X', 90, y0 + 20, 'm');
    // crew: a signaller under the load, a mason at the staging spot
    const wave = Math.floor(t / 220) % 2;
    man(f, L >= 0 && L < 3000 || L > 4400 && L < 6000 ? (wave ? 'up' : 'up2') : 'stand', L > 4400 ? dx - 2 : sx - 6, gy - 7);
    man(f, L >= 2800 && L < 3900 ? (wave ? 'up2' : 'stand') : 'stand', sx - 12, gy - 7);
    for (let x = 2; x < 98; x++) f.push([x, gy, 's']);
    return f;
  } });

// agents: a cutaway of a two-floor shop. Each desk is one agent session running right now.
def({ g: 'Counters from your life', title: 'The agent shop', data: 'Agent sessions running right now (12 in the last 15 min), shipped today (~300).',
  why: 'A cutaway like a Macaulay spread: one desk per agent that\'s actually running, screens flickering. Finished work is carried out to the pile. One of them is always waiting for you to type "continue".',
  cols: 100, rows: 78, intro: 2000, loop: 8000, frame(t) {
    const f = [], lt = t < 2000 ? -1 : (t - 2000) % 8000, cyc = t < 2000 ? 0 : Math.floor((t - 2000) / 8000);
    const shipped = 297 + cyc + (lt > 3800 ? 1 : 0);
    const sh = { cells: [] }, Lx = 2, Rx = 70, floors = [14, 36, 58], gy = 76;
    for (let x = Lx; x <= Rx; x++) { sh.cells.push([x, floors[0], 'm'], [x, floors[1], 'm'], [x, floors[2], 'm']); }
    for (let y = floors[0]; y <= gy; y++) sh.cells.push([Lx, y, 'm']);
    for (let y = floors[0]; y <= floors[2]; y++) sh.cells.push([Rx, y, 'm']);
    put(sh, T('12 AGENTS AT WORK'), Lx, 4, 'i');
    const levels = [floors[1], floors[2], gy];
    const desk = (x, fy, k) => {
      const waiting = k === 5, ty = Math.floor((t + k * 97) / (110 + k * 7)) % 2, scr = ['b', 'g', 'o', 'p'][k % 4];
      const on = waiting ? false : hr(Math.floor((t + k * 311) / 240) * 13 + k) > .25;
      const r = [
        '..#.......SSSS',
        '.###......SSSS',
        waiting ? '#.#.#.....SSSS' : ty ? '#.####....SSSS' : '#.##.##...SSSS',
        '..#.........m.',
        '..####..mmmmmm',
        '..#..#..m....m',
        '..#..#..m....m',
      ];
      put(sh, rows(r, { S: on ? scr : 'd' }), x, fy - 7);
      if (waiting && Math.floor(t / 600) % 2) put(sh, T('?'), x + 1, fy - 14, 'o');
    };
    for (let fl = 0; fl < 3; fl++) for (let k = 0; k < 4; k++) desk(Lx + 3 + k * 17, levels[fl], fl * 4 + k);
    // the pile of shipped work, outside
    const px = 78;
    for (let k = 0; k < Math.min(shipped - 270, 48); k++) { const r = Math.floor(k / 9), c = k % 9; sh.cells.push([px + c + (r % 2), gy - 1 - r, ['b', 'g', 'o', 'p'][(k * 7) % 4]]); }
    put(sh, T('SHIPPED'), 72, gy - 22, 'm'); put(sh, T(String(shipped)), 79, gy - 14, 'i');
    for (let x = Lx; x < 99; x++) sh.cells.push([x, gy, 's']);
    put(f, t < 2000 ? part(sh, seg(t, 0, 1900), upward) : sh, 0, 0);
    // courier: the ground-floor agent at desk 2 carries a box out, comes back
    if (lt >= 0) {
      const home = Lx + 3 + 1 * 17, out = 74; let x = null, box = false;
      if (lt > 800 && lt < 3800) { x = lerp(home, out, seg(lt, 800, 3800)); box = true; }
      else if (lt >= 3800 && lt < 6800) x = lerp(out, home, seg(lt, 3800, 6800));
      if (x != null) { const xi = Math.round(x); man(f, box ? 'up' : (Math.floor(t / 150) % 2 ? 'walk' : 'stand'), xi, gy - 7); if (box) for (let a = 0; a < 3; a++) for (let b = 0; b < 2; b++) f.push([xi + 1 + a - 0, gy - 10 + b, 'g']); }
    }
    return f;
  } });

// words typed: an odometer that rolls, digit by digit, as you type
def({ g: 'Counters from your life', title: 'Words typed today', live: ['words'], data: 'Mac keystrokes ÷ 5 today, live (live.json, every 15 min). Messages sent today under it.',
  why: 'An odometer. It replays the last couple dozen words typed today, in bursts like real typing, and stops on today\'s real count.',
  cols: 100, rows: 36, intro: 1200, loop: 12000, frame(t) {
    const f = [], L = LIVE(), goal = L.words;
    // bursts of typing: the last 24 words arrive in clumps, then it stops on the real count
    let words = Math.max(0, goal - 24), tt = t - 1200; if (tt > 0) for (let s = 0; s < tt && words < goal; s += 230) { const ph = (s % 4000) / 4000; if (ph < .6 && hr(s) > .35) words++; }
    const roll = tt > 0 && words < goal ? (tt % 230) / 230 : 1;
    const s = String(words).padStart(5, '0'), prevS = String(Math.max(0, words - 1)).padStart(5, '0');
    const k = 2, gw = 3 * k, gh = 5 * k, pitch = gw + 4, W = s.length * pitch + 2, x0 = 50 - (W >> 1), y0 = 6;
    // window: dim card behind each digit
    const winP = seg(t, 0, 1000);
    for (let d = 0; d < s.length; d++) {
      const wx = x0 + d * pitch;
      const win = { cells: [] }; for (let y = -1; y < gh + 1; y++) for (let x = -1; x < gw + 1; x++) win.cells.push([x, y]);
      const changed = s[d] !== prevS[d] && tt > 0;
      const off = changed ? Math.round((1 - Math.min(1, roll * 2.2)) * (gh + 2)) : 0;
      const lit = new Set();
      const a = scale(T(s[d]), k), b = scale(T(prevS[d]), k);
      for (const [x, y] of a.cells) { const yy = y + off; if (yy >= -1 && yy <= gh) lit.add(x + ',' + yy); }
      if (changed) for (const [x, y] of b.cells) { const yy = y + off - (gh + 2); if (yy >= -1 && yy <= gh) lit.add(x + ',' + yy); }
      const shown = t < 1000 ? part(win, winP, upward) : win;
      for (const [x, y] of shown.cells) f.push([wx + x, y0 + y, t > 1000 && lit.has(x + ',' + y) ? 'i' : 'd']);
    }
    if (t > 600) ctext(f, 'WORDS TYPED TODAY', 100, y0 + gh + 5, 'm');
    if (t > 900 && L.sent != null) ctext(f, 'AND ' + L.sent.toLocaleString('en-US') + ' MESSAGES SENT', 100, y0 + gh + 13, 's');
    return f;
  } });

// binary crates: Macaulay's pumpkins. Workers drop a dot in each crate that's "on".
def({ g: 'Counters from your life', title: 'Prompts, in crates', live: ['prompts'], data: 'Prompts to agents today, live (live.json, every 15 min).',
  why: 'Straight out of The New Way Things Work\'s digital section, minus the pumpkins: eight crates marked 128 to 1, and the crew carries a load into every crate that\'s on.',
  cols: 112, rows: 46, intro: 0, loop: 11000, frame(t) {
    // eight crates, more on a busy day (256, 512...), narrower so they still fit
    const val = LIVE().prompts, nb = Math.max(8, Math.floor(val).toString(2).length), bits = []; for (let k = nb - 1; k >= 0; k--) bits.push(2 ** k);
    const f = [], cw = Math.min(11, Math.floor(108 / nb) - 2), x0 = 56 - (bits.length * (cw + 2)) / 2 | 0, gy = 34;
    bits.forEach((b, k) => {
      const x = x0 + k * (cw + 2);
      for (let y = gy - 6; y <= gy; y++) { f.push([x, y, 'm'], [x + cw - 1, y, 'm']); }
      for (let xx = x; xx < x + cw; xx++) f.push([xx, gy, 'm']);
      const lab = T(String(b)); put(f, lab, x + ((cw - lab.w) >> 1), gy + 3, 's');
      const on = (val & b) !== 0, when = 900 + k * (7200 / nb);
      // worker walks from the left with a load, tips it in, walks back
      if (on) {
        const arrive = when + 600;
        if (t > when && t < arrive) { const wx = lerp(x - 14, x - 6, seg(t, when, arrive)); man(f, 'up', Math.round(wx), gy - 7); for (let q = 0; q < 3; q++) f.push([Math.round(wx) + 1 + q, gy - 9, 'o'], [Math.round(wx) + 1 + q, gy - 10, 'o']); }
        if (t >= arrive) { for (let yy = 0; yy < 3; yy++) for (let xx = 1; xx < cw - 1; xx++) if (t > arrive + (2 - yy) * 120) f.push([x + xx, gy - 1 - yy, 'o']); }
        if (t >= arrive && t < arrive + 700) man(f, 'up2', x - 6, gy - 7);
      }
    });
    if (t > 8200) { const sh = scale(T(String(val)), 2); put(f, part(sh, seg(t, 8200, 9000), upward), 56 - (sh.w >> 1), 3, 'i'); }
    if (t > 8800) ctext(f, 'PROMPTS TODAY', 112, 16, 'm');
    for (let x = 2; x < 110; x++) f.push([x, gy + 10, 's']);
    return f;
  } });

/* 2 ─ WHEN YOU POST */
def({ g: 'When you post on X', title: 'The town crier', data: 'Your newest post (from X). Shows for an hour after you post.',
  why: 'A runner sprints in with a scroll, unrolls it into a sign, and your post marches across it. Then he rolls it up and leaves.',
  cols: 100, rows: 32, intro: 0, loop: 13000, frame(t) {
    const f = [], msg = '99.99% OF ETHEREUM ADDRESSES ARE MALICIOUS. IF YOU SEND THEM ETH THEY WON\'T SEND IT BACK', y = 9, W = 84, H = 9, xL = 8;
    // runner in
    const runIn = seg(t, 0, 1200), unroll = seg(t, 1300, 2100), roll = seg(t, 11200, 11900), out = seg(t, 12000, 13000);
    let mx = t < 1200 ? lerp(-4, xL - 5, runIn) : t < 12000 ? xL - 5 : lerp(xL - 5, 104, out);
    const pose = t < 1200 || t > 12000 ? (Math.floor(t / 90) % 2 ? 'walk' : 'stand') : (t < 11900 ? 'up' : 'stand');
    man(f, pose, Math.round(mx), y + H + 4);
    // sign: rolls out to the right, back in at the end
    const open = t < 11200 ? unroll : 1 - roll, ww = Math.round(W * open);
    if (t > 1300 && t < 12000) {
      for (let x = 0; x < ww; x++) for (let yy = 0; yy < H; yy++) f.push([xL + x, y + yy, 'd']);
      // rolled end
      for (let yy = -1; yy <= H; yy++) f.push([xL + ww, y + yy, 'm']);
      for (let yy = -1; yy <= H; yy++) f.push([xL - 1, y + yy, 'm']);
      // marquee
      if (t > 2100 && t < 11200) {
        const sh = T(msg), off = Math.floor((t - 2100) / 42);
        for (const [cx, cy] of sh.cells) { const x = cx - off + W; if (x >= 0 && x < ww) f.push([xL + x, y + 2 + cy, 'i']); }
      }
      // pole the crier holds
      for (let yy = y + H + 1; yy < y + H + 6; yy++) f.push([xL - 1, yy, 'm']);
    }
    if (t > 2100 && t < 11600) text(f, 'JUST POSTED', xL, y - 7, 'b');
    for (let x = 0; x < 100; x++) f.push([x, y + H + 11, 's']);
    return f;
  } });

/* 3 ─ PROOF OF HUMAN */
def({ g: 'Proof there\'s a human here', title: 'Day shift, night shift', data: 'Your Mac/phone activity + local time (Columbus). Steps from Fitbit.',
  why: 'A little cutaway of your room, live. Typing: you\'re at the desk, lamp on. Gone quiet: you walk to bed, the lamp\'s light walks back to the pile, the moon comes up, Z\'s float out.',
  cols: 84, rows: 48, intro: 0, loop: 17000, frame(t) {
    const f = [], gy = 40, night = t > 8000 && t < 16000;
    // room shell
    for (let x = 4; x <= 78; x++) f.push([x, gy, 's']);
    for (let y = 11; y < gy; y++) { f.push([4, y, 's'], [78, y, 's']); }
    for (let x = 4; x <= 78; x++) f.push([x, 11, 's']);
    // window, with sun or moon
    const wx = 33, wy = 15, ww = 15, wh = 11;
    for (let x = wx; x <= wx + ww; x++) f.push([x, wy, 'm'], [x, wy + wh, 'm'], [x, wy + (wh >> 1), 'm']);
    for (let y = wy; y <= wy + wh; y++) f.push([wx, y, 'm'], [wx + ww, y, 'm'], [wx + (ww >> 1), y, 'm']);
    if (!night) put(f, rows(['.yyy.', 'yyyyy', 'yyyyy', 'yyyyy', '.yyy.']), wx + 2, wy + 1);
    else { put(f, rows(['.ii', 'i..', 'i..', 'i..', '.ii']), wx + 11, wy + 7); for (const [a, b] of [[3, 2], [6, 4], [12, 2], [3, 10], [14, 11]]) if (hr(a * 9 + b + Math.floor(t / 700)) > .3) f.push([wx + a, wy + b, 'i']); }
    // desk, monitor, lamp
    const dx = 8;
    put(f, rows([
      '..#####.......',
      '.#.....#......',
      '.#............',
      '.#.....SSSS...',
      '.#.....SSSS...',
      '.#.....SSSS...',
      '###.....mm....',
      'mmmmmmmmmmmmmm',
      'm............m',
      'm............m',
      'm............m',
    ], { S: night ? 'd' : 'b', '#': 'm' }), dx, gy - 11);
    // lamp light: a sparse cone under the lamp head, only while you're up
    if (!night) for (let y = 0; y < 6; y++) for (let x = -y; x <= y; x++) if ((x + y) % 2 === 0 && x < 3 && dx + 4 + x > dx + 1) f.push([dx + 4 + x, gy - 9 + y, 'y']);
    // bed: blanket flat when you're up, a bump and a head on the pillow when you're asleep
    put(f, rows(night ? [
      '..................m',
      '.......bbbbbbb..iim',
      'mbbbbbbbbbbbbbbbiim',
      'mmmmmmmmmmmmmmmmmmm',
      'm.................m',
    ] : [
      '..................m',
      '................iim',
      'mbbbbbbbbbbbbbbbiim',
      'mmmmmmmmmmmmmmmmmmm',
      'm.................m',
    ]), 57, gy - 5);
    // you, at the desk (facing the screen), walking, or in bed
    const sit = Math.floor(t / 120) % 2;
    if (t < 6400) put(f, rows(['....#..', '...###.', sit ? '.##.#.#' : '..#.#.#', '....#.#', '.####.#', '.#....#', '.#....#']), dx + 13, gy - 7);
    else if (t < 8000) man(f, Math.floor(t / 150) % 2 ? 'walk' : 'stand', Math.round(lerp(dx + 16, 66, seg(t, 6400, 8000))), gy - 7);
    else if (t < 16000) {
      for (let k = 0; k < 3; k++) { const ph = ((t - 8000) / 2600 + k / 3) % 1, zx = Math.round(70 - ph * 12 - k), zy = Math.round(gy - 10 - ph * 16); if (t > 8600 + k * 500) put(f, T('Z'), zx, zy, ph > .7 ? 's' : 'i'); }
    } else man(f, Math.floor(t / 150) % 2 ? 'walk' : 'stand', Math.round(lerp(66, dx + 16, seg(t, 16000, 17000))), gy - 7);
    put(f, T(night ? 'ASLEEP' : 'AWAKE'), 4, 1, 'i');
    put(f, T(night ? '2:14 AM' : 'TYPING'), night ? 32 : 30, 1, 'm');
    put(f, T('10,214 STEPS TODAY'), 4, gy + 5, 's');
    return f;
  } });

// the gallop: a fast-frame "Bad Apple" slot
let HF = null; HORSE.then(h => { HF = h; });
def({ g: 'Proof there\'s a human here', title: 'Fast frames: the horse', data: 'Public-domain Muybridge, 1878. Could be any clip, e.g. you, rotoscoped from your own video.',
  why: 'The Bad Apple slot: about 950 dots hop to the next frame 12 times a second. It\'s the first movie ever made, and it was made to settle a bet.',
  cols: 100, rows: 66, intro: 0, loop: 13000, linger: t => t > 1500 && t < 10500, frame(t) {
    const f = []; if (!HF) return f;
    const x0 = 10, y0 = 4, n = HF.length;
    let k = 0, shown = 1;
    if (t < 1600) shown = seg(t, 0, 1500);
    else if (t < 10200) k = Math.floor((t - 1600) / 84) % n;
    else { k = 0; shown = 1 - seg(t, 10600, 12400); }
    const sh = rows(HF[k]);
    put(f, shown < 1 ? part(sh, shown, upward) : sh, x0, y0);
    if (t > 1800 && t < 11000) ctext(f, 'SALLIE GARDNER, 1878', 100, y0 + 55, 'm');
    return f;
  } });

/* 4 ─ JUST FOR FUN / YOUR LIFE */
def({ g: 'Your life, and just for fun', title: 'O-H  I-O', data: 'Shows on Ohio State game days. Final score after.',
  why: 'A stadium card stunt. The dots hold up cards: dark side, then scarlet. "O-H" ripples across, then the other side answers "I-O". Then: 45-0.',
  cols: 100, rows: 36, intro: 0, loop: 12000, frame(t) {
    const f = [], W = 84, H = 21, x0 = 8, y0 = 4;
    const build = seg(t, 0, 1600);
    const msgs = [[2200, 'O-H', 1], [4600, 'I-O', -1], [7000, '45-0', 1]];
    const mask = (s) => { const sh = scale(T(s), 3), m = new Set(); const ox = (W - sh.w) >> 1, oy = (H - sh.h) >> 1; for (const [x, y] of sh.cells) m.add((x + ox) + ',' + (y + oy)); return m; };
    const masks = msgs.map(m => mask(m[1]));
    for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) {
      if (t < 1600 && (x / W) > build) continue;
      if (t > 10400 && (x / W) < seg(t, 10400, 11600)) continue;
      // which card is this seat holding? each message ripples across the section
      let st = 'd';
      msgs.forEach(([at, s, dir], k) => { const col = dir > 0 ? x : W - 1 - x, ft = at + col * 9 + y * 4; const end = msgs[k + 1] ? msgs[k + 1][0] + (msgs[k + 1][2] > 0 ? x : W - 1 - x) * 9 : 9800 + x * 6; if (t > ft && t < end) st = masks[k].has(x + ',' + y) ? 'r' : 'd'; });
      f.push([x0 + x, y0 + y, st]);
    }
    if (t > 1600 && t < 10400) ctext(f, 'SECTION 11, ROW 4', 100, y0 + H + 4, 's');
    return f;
  } });

def({ g: 'Your life, and just for fun', title: 'Raising the tree', months: [12], data: 'December only (the site plays it Dec 1–31).',
  why: 'Not a clip-art tree: the crew builds it, tier by tier, then someone climbs the ladder with the star. Then the lights come on, then the words.',
  cols: 100, rows: 62, intro: 9000, loop: 4000, frame(t) {
    const f = [], cx = 50, top = 8, gy = 50;
    // tree: three tiers
    const tree = { cells: [] };
    const tier = (y0, h, w0) => { for (let y = 0; y < h; y++) { const w = Math.round(lerp(3, w0, y / (h - 1))); for (let x = -(w >> 1); x <= w >> 1; x++) tree.cells.push([cx + x, y0 + y]); } };
    tier(top + 4, 11, 17); tier(top + 12, 13, 27); tier(top + 22, 14, 37);
    for (let y = top + 36; y < gy; y++) for (let x = -2; x <= 2; x++) tree.cells.push([cx + x, y, 's']);
    const bt = seg(t, 400, 5200);
    const built = part(tree, bt, upward);
    // lights twinkle once it's lit
    const lit = t > 7400;
    for (const c of built.cells) { let st = c[2] || 'g'; if (lit && !c[2] && hr(c[0] * 31 + c[1] * 17) > .86) st = ['y', 'r', 'b', 'p', 'i'][Math.floor(hr(c[0] * 7 + c[1] + Math.floor(t / 420)) * 5)]; f.push([c[0], c[1], st]); }
    // ladder on the right
    const lx = cx + 21;
    for (let y = top + 2; y < gy; y++) { f.push([lx, y, 'm'], [lx + 3, y, 'm']); if (y % 3 === 0) f.push([lx + 1, y, 'm'], [lx + 2, y, 'm']); }
    // the star: carried up the ladder, then set on top
    const star = rows(['..y..', 'yyyyy', '.yyy.', '.y.y.'], { y: 'y' });
    if (t > 5200 && t < 7000) {
      const climb = seg(t, 5200, 6600), my = Math.round(lerp(gy - 7, top + 2, climb));
      man(f, Math.floor(t / 160) % 2 ? 'up' : 'up2', lx, my);
      put(f, star, lx - 1, my - 5);
    }
    if (t >= 7000) { put(f, star, cx - 2, top); man(f, t < 8200 ? 'up' : 'stand', lx, top + 2); }
    // ground crew passing dots to the tree while it builds
    if (t < 5200) { for (let k = 0; k < 3; k++) man(f, Math.floor((t + k * 140) / 280) % 2 ? 'up' : 'stand', cx - 30 + k * 7, gy - 7); }
    for (let x = 6; x < 94; x++) f.push([x, gy, 's']);
    if (t > 8000) { const p = seg(t, 8000, 9000); put(f, part(T('MERRY CHRISTMAS'), p, leftward), cx - (T('MERRY CHRISTMAS').w >> 1), gy + 4, 'i'); }
    return f;
  } });

def({ g: 'Your life, and just for fun', title: 'The cathedral', data: 'Builds a little more every visit; the same cathedral for everyone, finished over a season.',
  why: 'Macaulay\'s Cathedral took 86 years. This one takes a season of visits: every time someone comes by, the crew sets a few more stones. When it\'s done, the rose window lights up.',
  cols: 100, rows: 72, intro: 14000, loop: 5000, frame(t) {
    const f = [], gy = 62, cx = 50;
    const fac = rows([
      '.....#.......................#.....',
      '....###.....................###....',
      '....###.........#...........###....',
      '...#####.......###.........#####...',
      '...#####......#####........#####...',
      '...##.##.....#######.......##.##...',
      '...##.##....#########......##.##...',
      '...#####...###########.....#####...',
      '...#####..#############....#####...',
      '...##.##.###############...##.##...',
      '...##.##.######...######...##.##...',
      '...#####.####..ooo..####...#####...',
      '...#####.###.obbbbbo.###...#####...',
      '...##.##.###.obpbpbo.###...##.##...',
      '...##.##.##.obbyyybbo.##...##.##...',
      '...#####.##.obpyyypbo.##...#####...',
      '...#####.##.obbyyybbo.##...#####...',
      '...##.##.###.obpbpbo.###...##.##...',
      '...##.##.###.obbbbbo.###...##.##...',
      '...#####.####..ooo..####...#####...',
      '...#####.###############...#####...',
      '...##.##.###############...##.##...',
      '...##.##.######...######...##.##...',
      '...#####.#####.....#####...#####...',
      '...#####.####.......####...#####...',
      '...##.##.####.......####...##.##...',
      '...##.##.####.......####...##.##...',
      '...#####.####.......####...#####...',
      '#################################..',
    ].map(r => r.slice(0, 33)));
    const x0 = cx - 16, y0 = gy - fac.h;
    const glass = c => 'obpy'.includes(c[2]);
    // stones go up bottom to top; the window glass stays dark until the end
    const order = fac.cells.slice().sort((a, b) => b[1] - a[1] || hr(a[0] * 13 + a[1]) - hr(b[0] * 13 + b[1]));
    const p = seg(t, 600, 11000), n = Math.ceil(order.length * p), litP = seg(t, 11400, 13200);
    for (let k = 0; k < n; k++) { const c = order[k]; f.push([x0 + c[0], y0 + c[1], glass(c) ? (hr(c[0] * 3 + c[1] * 5) < litP ? c[2] : 'd') : 'i']); }
    // scaffold + crane while it's going up
    if (t < 11400) {
      const level = order[Math.max(0, n - 1)] ? y0 + order[Math.max(0, n - 1)][1] : gy;
      for (let y = level - 4; y < gy; y++) { f.push([x0 - 3, y, 'm'], [x0 + 35, y, 'm']); }
      for (let y = Math.max(6, level - 14); y < gy; y++) f.push([x0 + 42, y, 'm']);
      for (let x = x0 + 18; x <= x0 + 46; x++) f.push([x, Math.max(6, level - 14), 'm']);
      const hx = Math.round(x0 + 18 + 12 * (0.5 + 0.5 * Math.sin(t / 700))), hy = Math.max(6, level - 14);
      for (let y = hy + 1; y < level - 3; y++) f.push([hx, y, 'm']);
      f.push([hx - 1, level - 3, 'o'], [hx, level - 3, 'o'], [hx + 1, level - 3, 'o']);
      for (let k = 0; k < 3; k++) man(f, Math.floor((t + k * 200) / 300) % 2 ? 'up' : 'stand', x0 - 2 + k * 14 + 4, level - 8);
      man(f, 'stand', x0 - 8, gy - 7); walker(f, t, x0 + 40 + 6 * Math.sin(t / 900), gy - 7);
    }
    for (let x = 4; x < 96; x++) f.push([x, gy, 's']);
    if (t > 13200) { const s = 'SOLI DEO GLORIA'; put(f, part(T(s), seg(t, 13200, 14000), leftward), cx - (T(s).w >> 1), gy + 4, 'm'); }
    if (t < 11400) put(f, T('VISIT 41,206'), 4, 2, 's');
    return f;
  } });

