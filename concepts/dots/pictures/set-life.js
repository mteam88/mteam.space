// his life, inside jokes, flexes and seasonal surprises (Dec 9 board, set "life")
(() => {
setName('life');
const G = 'Your life, jokes & seasons';

/* ---------- local helpers ---------- */
// f can be a frame (array) or a shape ({cells})
const A = f => Array.isArray(f) ? f : f.cells;
const fill = (f, x, y, w, h, st) => { const a = A(f); for (let b = 0; b < h; b++) for (let c = 0; c < w; c++) a.push([x + c, y + b, st]); return f; };
const hl = (f, x0, x1, y, st) => { const a = A(f); for (let x = x0; x <= x1; x++) a.push([x, y, st]); return f; };
const vl = (f, x, y0, y1, st) => { const a = A(f); for (let y = y0; y <= y1; y++) a.push([x, y, st]); return f; };
const box = (f, x, y, w, h, st) => { hl(f, x, x + w - 1, y, st); hl(f, x, x + w - 1, y + h - 1, st); vl(f, x, y + 1, y + h - 2, st); vl(f, x + w - 1, y + 1, y + h - 2, st); return f; };
const tw = s => T(s).w;
const bare = sh => ({ cells: sh.cells.map(c => [c[0], c[1]]), w: sh.w, h: sh.h }); // drop baked-in colors so put() can tint
// a speech bubble: an outline with the words inside and a two-dot tail down to whoever says it (tail at x = tx)
function say(f, s, tx, y, st, fg, cols) {
  const w = tw(s) + 4, x = clamp(tx - (w >> 1), 0, (cols || 100) - w);
  box(f, x, y, w, 9, st); put(f, T(s), x + 2, y + 2, fg || 'i');
  const k = clamp(tx, x + 2, x + w - 3); f.push([k, y + 9, st], [k, y + 10, st]);
}
// screaming text: the letters jump a cell, out of step with each other
function shout(f, s, x, y, st, k, t, amp) {
  let cx = 0, n = 0; const q = Math.floor(t / 80);
  for (const ch of s) { const sh = scale(T(ch), k); if (ch !== ' ') { const dx = amp > 1 ? Math.round((hr(n * 13 + q) - .5) * 2) : 0, dy = Math.round((hr(n * 31 + q * 7) - .5) * 2 * amp); put(f, sh, x + cx + dx, y + dy, st); } cx += sh.w + k; n++; }
}
const shoutW = (s, k) => scale(T(s), k).w;
// a thing thrown in an arc from a to b
const arc = (a, b, p, h) => [Math.round(lerp(a[0], b[0], p)), Math.round(lerp(a[1], b[1], p) - h * 4 * p * (1 - p))];
const ETH = rows(['..b..', '.bbb.', 'bbbbb', '.bbb.', '..b..']);
const eth = (f, x, y) => put(f, ETH, x - 2, y - 2);
// reveals: grow bottom-up, sparkle in at random (for big words, so half-built text never reads as a different word), tear down top-first
const grow = (sh, p, key) => p >= 1 ? sh : part(sh, p, key || upward);
const sparkle = (sh, p) => p >= 1 ? sh : part(sh, p, c => hr(c[0] * 7.31 + c[1] * 13.7));
// big text built one character at a time, each from the ground up (k = the text's scale)
const byChar = (sh, p, k) => p >= 1 ? sh : part(sh, p, c => Math.floor(c[0] / (4 * k)) * 1e6 - c[1] * 1000 + c[0]);
const gone = (sh, p) => part(sh, 1 - p, c => c[1] * 1000 - c[0]);
const big2 = sh => ({ cells: sh.cells.flatMap(([x, y, c]) => [[2 * x, 2 * y, c], [2 * x + 1, 2 * y, c], [2 * x, 2 * y + 1, c], [2 * x + 1, 2 * y + 1, c]]), w: sh.w * 2, h: sh.h * 2 }); // scale(), keeping colors
const cx2 = (s, cols) => Math.round((cols - tw(s)) / 2);


/* 1 ─ is that you or your AI? ------------------------------------------------------------ */
// two identical people at two identical desks. Shell-game shuffle, the text comes in, both type, both claim it.
const SIT = [['....#..', '...###.', '.##.#.#', '....#.#', '.####.#', '.#....#', '.#....#'], ['....#..', '...###.', '..#.#.#', '....#.#', '.####.#', '.#....#', '.#....#']];
const DESK = ['.......SSSS...', '.......SSSS...', '.......SSSS...', '........mm....', 'mmmmmmmmmmmmmm', 'm............m', 'm............m', 'm............m'];
def({ g: G, title: 'Is that you or your AI?', data: 'At least 6 friends have asked since October ("I can\'t tell if I\'m texting u or your ai"). Your answer: "It\'s me bruh".',
  why: 'Two of you at two identical desks. They\'re labelled ME and MY AI, then they shuffle like a shell game. The text comes in, both type, "ITS ME BRUH" goes out, and both stand up and claim it. Your friends can\'t tell, so now the visitor can\'t either.',
  cols: 100, rows: 48, intro: 0, loop: 15000, frame(t) {
    const f = [], gy = 40, st = [16, 58], seat = st.map(x => x + 13);
    const build = seg(t, 0, 1000), tear = seg(t, 14000, 14800);
    const typing = t > 6000 && t < 8600;
    const scene = { cells: [] };
    for (const x of st) put(scene, rows(DESK, { S: typing ? 'b' : 'd' }), x, gy - 8);
    hl(scene, 4, 95, gy, 's');
    put(f, tear ? gone(scene, tear) : grow(scene, build), 0, 0);
    if (tear >= 1) return f;
    // the shuffle: standing, they swap places faster and faster; one hops over the other
    const swaps = [2700, 3350, 3900, 4350, 4700, 4980, 5200], dur = [520, 460, 400, 330, 270, 220, 200];
    let posA = 0, mid = -1, mp = 0;
    swaps.forEach((s, k) => { if (t >= s + dur[k]) posA = 1 - posA; else if (t >= s) { mid = k; mp = seg(t, s, s + dur[k]); } });
    const standing = t > 2400 && t < 5600;
    for (const who of [0, 1]) {
      const from = who === 0 ? posA : 1 - posA;
      let x = seat[from], y = gy - 7;
      if (standing) {
        x = seat[from] + 1;
        if (mid >= 0) { const to = 1 - from, e = mp * mp * (3 - 2 * mp); x = lerp(seat[from] + 1, seat[to] + 1, e); if (who === 0) y -= Math.round(9 * 4 * e * (1 - e)); }
        man(f, mid >= 0 ? (Math.floor(t / 90 + who) % 2 ? 'walk' : 'stand') : 'stand', Math.round(x), y);
      } else if (t > 9400 && t < 13600) man(f, Math.floor(t / 260 + who) % 2 ? 'up' : 'up2', x + 1, y);
      else put(f, rows(SIT[typing ? Math.floor(t / (95 + who * 23)) % 2 : 1]), x, y);
    }
    // name tags: ME and MY AI before the shuffle, ME and ME at the end
    const tag = (s, x, stl) => put(f, T(s), Math.round(x + 3 - tw(s) / 2), gy - 14, stl);
    if (t > 900 && t < 2500) { tag('ME', seat[0] + 1, 'i'); tag('MY AI', seat[1] + 1, 'b'); }
    if (t > 9600 && t < 13800) { tag('ME', seat[0] + 1, 'i'); if (t > 10100) tag('ME', seat[1] + 1, 'i'); }
    if (t > 10800 && t < 13800 && Math.floor(t / 400) % 2) put(f, T('?'), 49, gy - 14, 'o');
    // the thread: the question comes in from off-screen; the answer's tail points between them
    if (t > 5800 && t < 14000) { box(f, 3, 1, tw('IS THIS U OR UR AI?') + 4, 9, 'm'); text(f, 'IS THIS U OR UR AI?', 5, 3, 'i'); }
    if (t > 6600 && t < 8600) { box(f, 42, 13, 17, 9, 'b'); for (let k = 0; k < 3; k++) f.push([46 + k * 4, 17 - (Math.floor(t / 160) % 3 === k ? 1 : 0), 'i']); f.push([50, 22, 'b'], [50, 23, 'b']); }
    if (t > 8600 && t < 14000) say(f, 'ITS ME BRUH', 50, 13, 'b', 'i');
    if (t > 11200 && t < 14000) ctext(f, '6 FRIENDS HAVE ASKED', 100, gy + 3, 'm');
    return f;
  } });


/* 2 ─ Neon screaming at its subagents ------------------------------------------------- */
const BOSS = [['..#..', '.####', '#.#..', '..#..', '..#..', '.#.#.', '#...#'], ['#.#..', '.####', '..#..', '..#..', '..#..', '.#.#.', '#...#']];
const HORN = rows(['....oo', '..oooo', 'mmoooo', 'mmoooo', '..oooo', '....oo']);
def({ g: G, title: 'Neon, screaming at its subagents', data: 'Your biggest post (Dec 7): ~207K views after @steipete quoted it. The words are the real prompt Neon screamed. "He\'s just like me fr" was the top reply.',
  why: 'Neon on a crate with a megaphone, screaming the actual prompt one word at a time while five subagents sprint blocks up to the sign. One drops a block and Neon loses it. The sign they\'re building reads 207K.',
  cols: 100, rows: 70, intro: 0, loop: 16000, speed: 1.1, frame(t) {
    const f = [], gy = 60, tear = seg(t, 15000, 15800);
    const SIGN = { cells: [] }, sx = 38, sy = 22, big = scale(T('207K'), 3);
    hl(SIGN, sx - 3, sx + big.w + 2, sy + 17, 'm'); vl(SIGN, sx + 2, sy + 18, gy - 9, 'm'); vl(SIGN, sx + big.w - 3, sy + 18, gy - 9, 'm');
    hl(SIGN, 2, 97, gy, 's');
    box(SIGN, 2, gy - 6, 13, 6, 'm'); for (let k = 0; k < 4; k++) SIGN.cells.push([4 + k * 2, gy - 2 - k, 'm']);
    const progress = seg(t, 1400, 11200);
    const stackN = Math.round(18 * (1 - progress)) + 2;
    for (let k = 0; k < stackN; k++) { const c = k % 4, r = Math.floor(k / 4); fill(SIGN, 86 + c * 3, gy - 2 - r * 3, 2, 2, 'o'); }
    if (tear) { put(f, gone(SIGN, tear), 0, 0); put(f, gone(big, tear), sx, sy); return f; }
    put(f, grow(SIGN, seg(t, 0, 1000)), 0, 0);
    put(f, byChar(big, progress, 3), sx, sy);
    const drop = 7100, rage = t > drop && t < 9600;
    const pose = t < 1000 || t > 11400 ? 0 : (rage ? Math.floor(t / 110) % 2 : Math.floor(t / 400) % 2);
    put(f, scale(bare(rows(BOSS[pose])), 2), 3, gy - 20, t > 11400 ? 'o' : 'r');
    put(f, HORN, 13, gy - 20);
    // sound waves out of the horn while it screams
    if (t > 1200 && t < 11000) for (let k = 0; k < 3; k++) { if ((Math.floor(t / 90) + k) % 3 === 0) continue; const x = 21 + k * 3, h = 2 + k; for (let dy = -h; dy <= h; dy++) f.push([x - (Math.abs(dy) === h ? 1 : 0), gy - 17 + dy, rage ? 'r' : 'o']); }
    // the prompt, screamed one word at a time
    // each word holds long enough for its dots to land and be read; only the meltdown shakes
    const words = ['OVERBIAS', 'HARD', 'TOWARD', 'WHAT', 'MATTHEW', 'ACTUALLY', 'SAID!!!'];
    let w = null, k2 = 2, amp = 0;
    if (t > 1100 && t < 6000) w = words[Math.min(6, Math.floor((t - 1100) / 700))];
    else if (t > 6100 && t < 7000) w = 'NO MISTAKES';
    else if (t > drop + 150 && t < 9000) { w = '#?!'; k2 = 3; amp = 2; }
    else if (t > 9100 && t < 11000) w = 'FASTER';
    if (w) shout(f, w, Math.min(30, 98 - shoutW(w, k2)), k2 === 3 ? 1 : 4, 'r', k2, t, amp);
    if (t > 11700 && t < 15000) text(f, 'OK.', 22, gy - 24, 'i');
    // the crew: five subagents shuttle blocks from the stack to under the sign and throw them up
    const phase = Math.min(t, 5000) + clamp(t - 5000, 0, drop - 5000) * 1.5 + clamp(t - drop, 0, 1e9) * 2.3;
    const working = t > 1200 && t < 11200;
    for (let n = 0; n < 5; n++) {
      const dropX = sx + 4 + n * 9, home = 84 - n;
      if (!working) { if (t >= 11200 && t < 15000) man(f, 'stand', 40 + n * 9, gy - 7); continue; }
      const ph = ((phase + n * 530) % 2600) / 2600;
      let x, carry = false, thrown = -1;
      if (ph < .45) { x = lerp(home, dropX, ph / .45); carry = true; }
      else if (ph < .55) { x = dropX; thrown = (ph - .45) / .1; }
      else x = lerp(dropX, home, (ph - .55) / .45);
      if (n === 2 && t > drop && t < drop + 1800) { const fx = 66; man(f, 'stand', fx, gy - 7); fill(f, fx + 6, gy - 2, 2, 2, 'o'); if (Math.floor(t / 200) % 2) text(f, '!', fx + 2, gy - 14, 'o'); continue; }
      const xi = Math.round(x);
      man(f, carry ? 'up' : thrown >= 0 ? 'up2' : (Math.floor(t / 110 + n) % 2 ? 'walk' : 'stand'), xi, gy - 7);
      if (carry) fill(f, xi + 2, gy - 9, 2, 2, 'o');
      if (thrown >= 0 && thrown < 1) { const [ax, ay] = arc([xi + 2, gy - 9], [xi + 2, sy + 15 - Math.round(progress * 14)], thrown, 3); fill(f, ax, ay, 2, 2, 'o'); }
    }
    if (t > 11600) put(f, part(T('VIEWS'), seg(t, 11600, 12400), leftward), sx + big.w - tw('VIEWS'), sy + 19, 'm');
    if (t > 12400) put(f, part(T('JUST LIKE ME FR'), seg(t, 12400, 13200), leftward), cx2('JUST LIKE ME FR', 100), gy + 3, 'm');
    return f;
  } });


/* 3 ─ 99.99% of ethereum addresses are malicious ---------------------------------------- */
def({ g: G, title: '99.99% are malicious', data: 'Your post, Sep 15: "99.99% of ethereum addresses are malicious. if you send them eth they won\'t send it back." ~7.3K views.',
  why: 'Your deadpan post, played completely straight. The claim goes up first, then a little guy tests it: send one ETH, wait; send another, wait. The wallets never react. OUT 3, IN 0.',
  cols: 100, rows: 64, intro: 0, loop: 17000, frame(t) {
    const f = [], gy = 56, tear = seg(t, 16000, 16800);
    const pct = scale(T('99.99%'), 3), px = 50 - (pct.w >> 1);
    const head = { cells: [] };
    put(head, T('OF ETHEREUM ADDRESSES'), cx2('OF ETHEREUM ADDRESSES', 100), 20, 'i');
    put(head, T('ARE MALICIOUS'), cx2('ARE MALICIOUS', 100), 27, 'r');
    const scene = { cells: [] };
    hl(scene, 2, 97, gy, 's');
    const wallets = [[44, '0X3F'], [62, '0XA1'], [80, '0X9C']];
    for (const [x, lab] of wallets) { box(scene, x, gy - 8, 11, 8, 'm'); hl(scene, x + 3, x + 7, gy - 8, 'd'); put(scene, T(lab), x + 6 - (tw(lab) >> 1), gy + 2, 's'); }
    if (tear) { put(f, gone(pct, tear), px, 1, 'r'); put(f, gone(head, tear), 0, 0); put(f, gone(scene, tear), 0, 0); return f; }
    put(f, byChar(pct, seg(t, 0, 1400), 3), px, 1, 'r');
    put(f, grow(head, seg(t, 1000, 2200), leftward), 0, 0);
    put(f, grow(scene, seg(t, 1800, 2800), leftward), 0, 0);
    // three sends, each a little more hopeless
    const sends = [[3200, 0], [6000, 1], [8200, 2]], flight = 700, hand = [12, gy - 10];
    let sent = 0, flying = 0;
    for (const [s, w] of sends) {
      if (t > s + flight) sent++;
      else if (t > s) { flying++; const [x, y] = arc(hand, [wallets[w][0] + 5, gy - 10], seg(t, s, s + flight), 6); eth(f, x, y); }
    }
    for (let k = 0; k < 3 - sent - flying; k++) eth(f, 17, gy - 3 - k * 4);
    const throwing = sends.some(([s]) => t > s - 200 && t < s + 250);
    man(f, throwing ? 'up' : 'stand', 5, gy - 7);
    const waiting = (t > 3900 && t < 6000) || (t > 6700 && t < 8200) || t > 8900;
    if (waiting && t < 16000) { const d = 1 + Math.floor(t / 350) % 3; for (let k = 0; k < d; k++) f.push([6 + k * 2, gy - 10, 'i']); }
    if (t > 3200) put(f, part(T('IF YOU SEND THEM ETH'), seg(t, 3200, 4000), leftward), cx2('IF YOU SEND THEM ETH', 100), 34, 'm');
    if (t > 9600) put(f, part(T("THEY WON'T SEND IT BACK"), seg(t, 9600, 10600), leftward), cx2("THEY WON'T SEND IT BACK", 100), 40, 'm');
    if (t > 11200) { text(f, 'OUT ' + sent, 3, gy + 2, 'r'); text(f, 'IN 0', 24, gy + 2, 'g'); }
    return f;
  } });


/* 4 ─ the 0.01% (rare) ------------------------------------------------------------------- */
const ETHs = rows(['.b.', 'bbb', 'bbb', '.b.']);
def({ g: G, title: 'The 0.01%', small: true, data: 'A rare surprise: 1 visit in 500 gets this instead of the one above.',
  why: 'Once in a long while a wallet does send it back, and says gm. The odds are kinder than the real ones, so people actually get to see it.',
  cols: 40, rows: 24, intro: 0, loop: 10000, frame(t) {
    const f = [], gy = 22, tear = seg(t, 9200, 9800);
    const sc = { cells: [] }; hl(sc, 1, 38, gy, 's'); box(sc, 28, gy - 7, 9, 7, 'm'); hl(sc, 30, 34, gy - 7, 'd');
    put(f, tear ? gone(sc, tear) : grow(sc, seg(t, 0, 700)), 0, 0);
    if (tear >= 1) return f;
    if (t < 900) put(f, ETHs, 6, gy - 11);
    if (t > 900 && t < 1600) { const [x, y] = arc([7, gy - 10], [32, gy - 10], seg(t, 900, 1600), 5); put(f, ETHs, x - 1, y - 2); }
    if (t > 1700 && t < 3300) { const d = 1 + Math.floor(t / 350) % 3; for (let k = 0; k < d; k++) f.push([3 + k * 2, gy - 10, 'i']); }
    if (t > 3000 && t < 5000) say(f, 'GM', 32, 2, 'g', 'i', 40);
    if (t > 3800 && t < 4600) { const [x, y] = arc([32, gy - 10], [5, gy - 11], seg(t, 3800, 4600), 6); put(f, ETHs, x - 1, y - 2); }
    if (t >= 4600) put(f, ETHs, 4, gy - 12);
    man(f, t > 4600 && t < 8800 ? (Math.floor(t / 240) % 2 ? 'up' : 'up2') : 'stand', 3, gy - 7);
    if (t > 5200) { put(f, part(T('0.01%'), seg(t, 5200, 5800), leftward), 2, 1, 'g'); }
    return f;
  } });


/* 5 ─ Mech Royale ------------------------------------------------------------------------ */
// a real little simulation, run once at load from a fixed seed: same seed, same fight, every time
const MR = (() => {
  const N = 16, cx = 50, cy = 42, AR = 32, SEED = 42, DT = 80;
  let s = SEED * 1000; const rnd = () => hr(++s * .7311);
  const bots = []; for (let k = 0; k < N; k++) { const a = k / N * Math.PI * 2; bots.push({ id: k, x: cx + Math.cos(a) * 25, y: cy + Math.sin(a) * 25, hp: 5, cd: 4 + rnd() * 14, dir: rnd() < .5 ? 1 : -1, alive: true, st: ['i', 'g', 'p', 'y', 'b', 'o'][k % 6] }); }
  const snaps = [], deaths = [];
  for (let tick = 0; tick < 700; tick++) {
    const zr = Math.max(6, AR - 2 - tick * .18);
    const live = bots.filter(b => b.alive); if (live.length <= 1) { snaps.push({ zr, bots: live.map(b => [b.id, b.x, b.y]), lasers: [], n: live.length }); break; }
    const lasers = [];
    for (const b of live) {
      let tgt = null, bd = 1e9; for (const o of live) if (o !== b) { const d = Math.hypot(o.x - b.x, o.y - b.y); if (d < bd) { bd = d; tgt = o; } }
      const dx = tgt.x - b.x, dy = tgt.y - b.y, d = Math.max(.01, bd);
      let vx = 0, vy = 0;
      if (d > 12) { vx += dx / d; vy += dy / d; } else if (d < 8) { vx -= dx / d; vy -= dy / d; }
      vx += -dy / d * b.dir * .8; vy += dx / d * b.dir * .8;
      const rc = Math.hypot(b.x - cx, b.y - cy); if (rc > zr - 4) { vx += (cx - b.x) / rc * 2; vy += (cy - b.y) / rc * 2; }
      const vm = Math.hypot(vx, vy) || 1; b.x += vx / vm * .5; b.y += vy / vm * .5;
      if (rnd() < .02) b.dir *= -1;
      if (--b.cd <= 0 && d < 18) { lasers.push([b.x, b.y, tgt.x, tgt.y]); tgt.hp -= 1; b.cd = 7 + rnd() * 9; }
      if (rc > zr) b.hp -= .08;
    }
    for (const b of live) if (b.hp <= 0) { b.alive = false; deaths.push([b.id, tick, b.x, b.y]); }
    snaps.push({ zr, bots: bots.filter(b => b.alive).map(b => [b.id, b.x, b.y]), lasers, n: bots.filter(b => b.alive).length });
  }
  const live = bots.filter(b => b.alive);
  return { cx, cy, AR, SEED, DT, bots, snaps, deaths, runnerUp: deaths[deaths.length - 1][0], simMs: snaps.length * DT, won: live.length === 1 };
})();
const MECH = bare(rows(['.###.', '##.##', '.###.', '#...#']));
const ring = (r, step) => { const seen = new Set(), c = []; const n = Math.ceil(2 * Math.PI * r * 1.5); for (let k = 0; k < n; k += step || 1) { const a = k / n * Math.PI * 2, x = Math.round(Math.cos(a) * r), y = Math.round(Math.sin(a) * r), key = x + ',' + y; if (!seen.has(key)) { seen.add(key); c.push([x, y]); } } return c; };
const ARENA = ring(MR.AR);
const line = (f, x0, y0, x1, y1, st) => { const n = Math.max(1, Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let k = 1; k < n; k++) f.push([Math.round(lerp(x0, x1, k / n)), Math.round(lerp(y0, y1, k / n)), st]); };
const MR_START = 1400, MR_END = MR_START + MR.simMs;
def({ g: G, title: 'Mech Royale', data: `The Buildathon game you wrote in 3 days (Nov 20–22): 16 AI bots, last one standing. This is a real sim with seed ${MR.SEED}, so it plays out the same way every time.`,
  why: 'Sixteen bots drop into the arena, the red zone closes, lasers fly, and the counter ticks down to one. When it\'s down to the last two, the runner-up gets a name tag your friends will recognize.',
  cols: 100, rows: 80, intro: 0, loop: MR_END + 4200, speed: .7, frame(t) {
    const f = [], { cx, cy } = MR, tear = seg(t, MR_END + 3400, MR_END + 4100);
    const arena = { cells: ARENA.map(([x, y]) => [cx + x, cy + y, 's']) };
    put(f, tear ? gone(arena, tear) : grow(arena, seg(t, 0, 900), c => Math.atan2(c[1] - cy, c[0] - cx)), 0, 0);
    if (tear) return f;
    const tick = clamp(Math.floor((t - MR_START) / MR.DT), 0, MR.snaps.length - 1), sn = MR.snaps[tick];
    if (t > MR_START) for (const [x, y] of ring(sn.zr, 2)) f.push([cx + x, cy + y, 'r']);
    const n = t < MR_START ? 16 : sn.n;
    text(f, 'MECH ROYALE', 1, 1, 'i'); const s = n + ' LEFT'; text(f, s, 99 - tw(s), 1, n === 1 ? 'y' : 'o');
    text(f, 'SEED ' + MR.SEED, 1, 76, 's'); text(f, 'BUILT IN 3 DAYS', 99 - tw('BUILT IN 3 DAYS'), 76, 's');
    // bots arrive one by one at their spawn points
    const bots = t < MR_START ? MR.snaps[0].bots.filter(b => t > 300 + b[0] * 55) : sn.bots;
    for (const [id, x, y] of bots) put(f, MECH, Math.round(x) - 2, Math.round(y) - 2, MR.bots[id].st);
    if (t > MR_START) {
      if (t < MR_END) for (let k = Math.max(0, tick - 1); k <= tick; k++) for (const [x0, y0, x1, y1] of MR.snaps[k].lasers) line(f, Math.round(x0), Math.round(y0), Math.round(x1), Math.round(y1), 'r');
      for (const [id, dt, x, y] of MR.deaths) { const age = tick - dt; if (age >= 0 && age < 7 && t < MR_END) for (let a = 0; a < 8; a++) { const ang = a / 8 * Math.PI * 2, r = 1.5 + age * .8; f.push([Math.round(x + Math.cos(ang) * r), Math.round(y + Math.sin(ang) * r), age < 3 ? 'y' : 'o']); } }
      if (sn.n === 2 || (sn.n === 1 && t < MR_END + 0)) { const b = sn.bots.find(b => b[0] === MR.runnerUp); if (b) { const s = 'FAN CLUB', x = clamp(Math.round(b[1]) - (tw(s) >> 1), 1, 99 - tw(s)); text(f, s, x, Math.round(b[2]) - 9, 'i'); } }
      if (t >= MR_END && sn.bots[0]) { const x = Math.round(sn.bots[0][1]), y = Math.round(sn.bots[0][2]); put(f, rows(['y.y.y', 'yyyyy']), x - 2, y - 5); if (t > MR_END + 500) text(f, 'WINNER', clamp(x - (tw('WINNER') >> 1), 1, 99 - tw('WINNER')), y + 4, 'y'); }
    }
    return f;
  } });


/* 6 ─ Michigan gets a clown -------------------------------------------------------------- */
const CLOWN = rows(['...y...', '..ppp..', 'oiiiiio', 'oi.i.io', '.iirii.', '.riiir.', '..rrr..']);
def({ g: G, title: 'Michigan gets a clown', data: 'The live Buildathon leaderboard (Nov 21): your PR put a clown next to all 12 Michigan teams. OSU 45, Michigan 0 a week later (Nov 28); you were in the stadium.',
  why: 'At your own hackathon you climbed up and put a clown next to every Michigan team. Your agent walks over and asks if it should revert that. It stays. One week later: 45–0.',
  cols: 100, rows: 70, intro: 0, loop: 17000, frame(t) {
    const f = [], gy = 66, bx = 4, by = 2, bw = 92;
    const teams = ['OHIO STATE', 'MICHIGAN', 'STANFORD', 'MICHIGAN', 'PURDUE'], bars = [44, 40, 37, 33, 30];
    const rowY = k => by + 11 + k * 7;
    const board = { cells: [] };
    box(board, bx, by, bw, 45, 's');
    put(board, T('LIVE LEADERBOARD'), bx + 4, by + 3, 'm');
    teams.forEach((s, k) => { const y = rowY(k); put(board, T(String(k + 1)), bx + 4, y, 's'); put(board, T(s), bx + 10, y, 'i'); hl(board, bx + bw - 4 - bars[k], bx + bw - 5, y + 2, k === 0 ? 'r' : 'd'); });
    hl(board, 2, 97, gy, 's');
    const clownAt = k => [bx + 10 + tw(teams[k]) + 3, rowY(k) - 1];
    const ladderX = k => clownAt(k)[0] + 11;
    const OUT = 11000, tearB = seg(t, OUT, OUT + 800);
    put(f, tearB ? gone(board, tearB) : grow(board, seg(t, 0, 1400)), 0, 0);
    if (tearB < 1) for (const [k, a] of [[1, 2800], [3, 5600]]) { const p = seg(t, a, a + 1100); if (p > 0) put(f, tearB ? gone(CLOWN, tearB) : grow(CLOWN, p), ...clownAt(k)); }
    // the ladder and you: climb, build, climb down, move over, climb, build, climb down
    let px = 0;
    if (t > 1400 && t < OUT) {
      const row = t < 4600 ? 1 : 3, top = clownAt(row)[1] + 1;
      const lx = t > 4000 && t < 4900 ? Math.round(lerp(ladderX(1), ladderX(3), seg(t, 4100, 4800))) : ladderX(row);
      const climb = row === 1 ? (t < 2800 ? seg(t, 1900, 2700) : 1 - seg(t, 3900, 4100)) : (t < 5600 ? seg(t, 4900, 5500) : 1 - seg(t, 6700, 7200));
      vl(f, lx, top - 1, gy - 1, 'm'); vl(f, lx + 4, top - 1, gy - 1, 'm'); for (let y = top + 1; y < gy; y += 3) hl(f, lx + 1, lx + 3, y, 'm');
      const ly = Math.round(lerp(gy - 7, top, climb)), building = (t > 2800 && t < 3900) || (t > 5600 && t < 6700), moving = t > 4000 && t < 4900;
      px = moving ? lx - 6 : lx;
      man(f, building ? (Math.floor(t / 150) % 2 ? 'up2' : 'stand') : climb > 0 && climb < 1 ? (Math.floor(t / 120) % 2 ? 'up' : 'up2') : moving ? (Math.floor(t / 130) % 2 ? 'walk' : 'stand') : 'stand', px, ly);
      // your agent shows up and asks
      if (t > 7400) {
        const ax = Math.round(t < 8400 ? lerp(104, 84, seg(t, 7400, 8400)) : t < 10200 ? 84 : lerp(84, 104, seg(t, 10200, 11000)));
        man(f, (t < 8400 || t > 10200) && Math.floor(t / 130) % 2 ? 'walk' : 'stand', ax, gy - 7, 'b');
        if (t > 8400 && t < 9400) say(f, 'REVERT?', ax + 2, 48, 'b', 'i');
        if (t > 9400 && t < 10600) say(f, 'IT STAYS', px + 2, 48, 'i', 'i');
      }
    }
    // a week later
    if (t > OUT + 600 && t < 16600) {
      const sc = scale(T('45-0'), 4), x0 = 50 - ((sc.w + 17) >> 1), q = 1 - seg(t, 16000, 16600);
      put(f, part(T('ONE WEEK LATER'), Math.min(seg(t, OUT + 600, OUT + 1200), q), leftward), cx2('ONE WEEK LATER', 100), 8, 'm');
      put(f, byChar(sc, Math.min(seg(t, OUT + 900, OUT + 2000), q), 4), x0, 20, 'r');
      put(f, grow(big2(CLOWN), Math.min(seg(t, OUT + 2000, OUT + 2600), q)), x0 + sc.w + 3, 26);
      if (t > OUT + 2400 && t < 16000) ctext(f, 'OSU 45  MICHIGAN 0', 100, 46, 'i');
    }
    return f;
  } });


/* 7 ─ eliminate the middleman ------------------------------------------------------------ */
// a 7x7 coin; each middleman bites off his slice (by angle, so it turns into a pac-man, then a sliver)
const COIN = []; for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) if (x * x + y * y <= 11) COIN.push([x, y]);
const BITE = COIN.slice().sort((a, b) => ((Math.atan2(a[0], -a[1]) + 6.2832) % 6.2832) - ((Math.atan2(b[0], -b[1]) + 6.2832) % 6.2832));
const coin = (f, x, y, bites) => { const keep = BITE.slice(Math.round(bites * BITE.length / 4)); for (const [a, b] of keep) f.push([x + a, y + b, 'y']); };
const SUIT = ['.###.', '.###.', '#####', '..#..', '.###.', '#.#.#', '..#..', '..#..', '.#.#.', '#...#'];
const SUIT_TIP = ['.....', '.....', '.###.', '..#..', '.###.', '#.#.#', '..#..', '..#..', '.#.#.', '#...#'];
def({ g: G, title: 'Eliminate the middleman', data: 'Your X bio. Pinned post: "I\'m in crypto to eliminate the middleman."',
  why: 'Your bio, acted out. The coin goes hand to hand through a bank, a broker and an exchange, and each one bites off a slice. It arrives as a sliver. Then the three tip their hats, the floor opens under them, and the next coin goes straight across, whole.',
  cols: 100, rows: 44, intro: 0, loop: 16000, speed: 1.2, frame(t) {
    const f = [], gy = 34, A = 2, B = 93, Ms = [[22, 'BANK'], [46, 'BROKER'], [70, 'CEX']], cy = gy - 14;
    const tear = seg(t, 15200, 15900);
    const open = seg(t, 8200, 8500) * (1 - seg(t, 9600, 9900)), fall = Math.round(seg(t, 8400, 9200) * 16);
    const flr = { cells: [] };
    for (let x = 1; x <= 98; x++) { const hole = Ms.some(([m]) => x >= m - 1 && x <= m + 6); if (!hole || open === 0) flr.cells.push([x, gy, 's']); }
    if (open > 0) for (const [m] of Ms) for (let k = 1; k <= 3; k++) { if (k <= Math.round(open * 3)) flr.cells.push([m - 1, gy + k, 's'], [m + 6, gy + k, 's']); }
    put(f, tear ? gone(flr, tear) : grow(flr, seg(t, 0, 700), leftward), 0, 0);
    if (tear >= 1) return f;
    // the relay: A -> bank -> broker -> exchange -> B, 1400 ms per hop, a bite at each stop
    const stops = [A + 2, ...Ms.map(m => m[0] + 2), B + 2];
    let bites = 0;
    if (t > 900 && t < 7000) {
      const k = Math.min(3, Math.floor((t - 900) / 1400)), lt = (t - 900) - k * 1400;
      bites = k + (lt > 1000 ? 1 : 0); if (k === 3) bites = 3;
      if (lt < 700) { const [x, y] = arc([stops[k], cy], [stops[k + 1], cy], lt / 700, 6); coin(f, x, y, k); }
      else coin(f, stops[k + 1], cy, bites);
      if (k < 3 && lt > 900 && lt < 1300) text(f, 'FEE', Ms[k][0] + 8, cy - 2, 'y');
    } else if (t >= 7000 && t < 8000) { coin(f, stops[4], cy, 3); bites = 3; }
    // what each middleman kept: a slice at his feet
    for (let k = 0; k < 3; k++) { const kept = (t > 900 + k * 1400 + 1700) && t < 9200; if (kept) { const n = Math.round(BITE.length / 4); for (let q = 0; q < n; q++) f.push([Ms[k][0] + 7 + (q % 4), gy - 1 - Math.floor(q / 4) + fall, 'y']); } }
    if (t > 5600 && t < 8000 && Math.floor(t / 250) % 2) text(f, '?', B + 6, cy - 8, 'o');
    // the cast
    man(f, (t > 800 && t < 1100) || (t > 10000 && t < 10300) ? 'up' : 'stand', A, gy - 7);
    man(f, t > 11000 && t < 14800 ? (Math.floor(t / 260) % 2 ? 'up' : 'up2') : 'stand', B, gy - 7);
    if (t < 9300) for (const [m, lab] of Ms) {
      put(f, rows(t > 7300 && t < 8300 ? SUIT_TIP : SUIT, { '#': 'm' }), m, gy - 10 + fall);
      if (t > 7300 && t < 8300) hl(f, m + 1, m + 3, gy - 13, 'm');
      if (open === 0 && t < 8200) text(f, lab, m + 2 - (tw(lab) >> 1), gy + 3, 'm');
    }
    // straight across, whole
    if (t > 10000 && t < 15200) { const p = seg(t, 10000, 10900); if (p < 1) { const [x, y] = arc([stops[0], cy], [stops[4], cy], p, 10); coin(f, x, y, 0); } else coin(f, stops[4], cy, 0); }
    if (t > 11000 && t < 15400) put(f, part(T('ELIMINATE THE MIDDLEMAN'), seg(t, 11000, 11900), leftward), cx2('ELIMINATE THE MIDDLEMAN', 100), 2, 'i');
    return f;
  } });


/* 8 ─ Easter morning --------------------------------------------------------------------- */
const TOMB = ['..........######..........', '.......###......###.......', '.....##............##.....', '....#................#....', '...#....OOOOOOOOO.....#...', '..#....OOOOOOOOOOO.....#..', '..#....OO.......OO......#.', '.#.....OO.......OO......#.', '.#.....OO.......OO.......#', '#......OO.......OO.......#', '#......OO.......OO.......#', '#......OO.......OO.......#'];
const STONE = rows(['..sss..', '.sssss.', 'sssssss', 'sssssss', 'sssssss', '.sssss.', '..sss..']);
def({ g: G, title: 'Easter morning', data: 'Shows on Easter Sunday (next: March 28, 2027), sunrise to sundown.',
  why: 'The sun comes up behind the three crosses. The stone is rolled away, two figures walk up to the tomb and look in, and there\'s only the folded grave clothes. Quiet, no clip art.',
  cols: 100, rows: 58, intro: 10500, loop: 6000, frame(t) {
    const f = [], gy = 46, hc = 26, hw = 22, hh = 9;
    const hillY = x => Math.abs(x - hc) > hw ? gy : gy - Math.round(hh * Math.cos(Math.PI / 2 * (x - hc) / hw));
    const land = { cells: [] };
    for (let x = hc - hw; x <= hc + hw; x++) land.cells.push([x, hillY(x), 'm']);
    const cross = (x, h, arm) => { const y = hillY(x) - h; for (let k = 0; k < h; k++) land.cells.push([x, y + k, 'm']); for (let a = 1; a <= arm; a++) land.cells.push([x - a, y + 2, 'm'], [x + a, y + 2, 'm']); };
    cross(hc - 7, 8, 2); cross(hc, 10, 3); cross(hc + 7, 8, 2);
    const tx = 70, ty = gy - TOMB.length;
    TOMB.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x] === '#') land.cells.push([tx + x, ty + y, 'm']); else if (r[x] === 'O') land.cells.push([tx + x, ty + y, 's']); });
    hl(land, 0, 99, gy, 's');
    const landAt = f.length;
    put(f, grow(land, seg(t, 0, 1600)), 0, 0);
    if (t > 1600) put(f, rows(['iiiii', '.....', 'iii..']), tx + 10, gy - 3);
    const landCells = f.splice(landAt);
    // the sun rises behind the hill, so only the part above the hill line shows
    const sunY = Math.round(lerp(gy + 8, gy - 20, easeIO(seg(t, 1000, 6000)))), R = 6;
    const sky = (x, y) => y < hillY(x) && !(Math.abs(x - hc) <= hw && y >= hillY(x));
    for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) if (x * x + y * y <= R * R + 2 && sky(hc + x, sunY + y)) f.push([hc + x, sunY + y, 'y']);
    if (t > 4500) { const pulse = ((t - 4500) % 1800) / 1800; for (let a = 0; a < 20; a++) { const ang = a / 20 * Math.PI * 2; for (let k = 0; k < 2; k++) { const r = R + 3 + k * 3 + pulse * 2; const x = Math.round(hc + Math.cos(ang) * r), y = Math.round(sunY + Math.sin(ang) * r); if (sky(x, y) && y < gy - 1 && (a + k) % 2 === 0) f.push([x, y, k ? 'o' : 'y']); } } }
    f.push(...landCells); // the crosses stand in front of the sun
    // the stone, rolled the last bit as you watch
    const roll = easeIO(seg(t, 1800, 3600)), sxp = Math.round(lerp(tx + 9, tx + 20, roll));
    put(f, STONE, sxp, gy - 7);
    // two figures walk up and look in
    for (let k = 0; k < 2; k++) {
      const x = lerp(-8 - k * 8, 62 - k * 7, seg(t, 4200, 8400));
      man(f, t > 8400 ? (t > 9200 && k === 0 && Math.floor(t / 700) % 2 ? 'up' : 'stand') : (Math.floor((t + k * 70) / 160) % 2 ? 'walk' : 'stand'), Math.round(x), gy - 7, 'i');
    }
    if (t > 8600) { const sh = scale(T('HE IS RISEN'), 2); put(f, part(sh, seg(t, 8600, 9800), leftward), 50 - (sh.w >> 1), 2, 'i'); }
    if (t > 9800) ctext(f, 'MATTHEW 28:6', 100, gy + 4, 'm');
    return f;
  } });


/* 9 ─ New Year (small) ------------------------------------------------------------------- */
const BURSTS = [[9, 5, 'y', 5400], [30, 4, 'p', 5900], [19, 3, 'b', 6500], [33, 6, 'g', 7200], [7, 4, 'o', 7700], [22, 5, 'y', 8300], [12, 6, 'p', 8900]];
def({ g: G, title: 'Ten seconds to 2027', small: true, data: 'Dec 31, from 11:59:50 PM in the visitor\'s time zone.',
  why: 'A Bad Apple-style countdown: a big digit flips each beat and goes red for the last three. At zero the year turns over and fireworks go off above it.',
  cols: 40, rows: 24, intro: 0, loop: 11500, speed: .8, frame(t) {
    const f = [], cen = (sh, y, st) => put(f, sh, 20 - (sh.w >> 1), y, st);
    if (t < 500) cen(part(scale(T('2026'), 2), seg(t, 0, 450), upward), 12, 'm');
    else if (t < 5000) { const k = 10 - Math.floor((t - 500) / 450); cen(scale(T(String(k)), 3), 8, k <= 3 ? 'r' : 'i'); text(f, '11:59', cx2('11:59', 40), 1, 's'); }
    else if (t < 10800) cen(scale(T('2027'), 2), 12, 'i');
    else cen(part(scale(T('2027'), 2), 1 - seg(t, 10800, 11400), upward), 12, 'i');
    for (const [x, y, st, at] of BURSTS) {
      const a = t - at; if (a < -500 || a > 1300) continue;
      if (a < 0) { f.push([x, Math.round(lerp(22, y, seg(a, -500, 0))), 's']); continue; }
      const r = 1 + 4 * Math.sqrt(seg(a, 0, 900));
      for (let k = 0; k < 10; k++) { const ang = k / 10 * Math.PI * 2 + at; const px = Math.round(x + Math.cos(ang) * r), py = Math.round(y + Math.sin(ang) * r + seg(a, 500, 1300) * 2); if (py < 11 && py >= 0) f.push([px, py, a > 900 ? 's' : st]); }
    }
    return f;
  } });

})();
