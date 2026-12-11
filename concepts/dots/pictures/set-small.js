// small spot illustrations: little figures for the margins of the site
(() => {
setName('small');
const G = 'Small things';

/* ---------- helpers ---------- */
const pose = (f, r, x, y, st) => put(f, rows(r, { '#': st || 'i' }), Math.round(x), Math.round(y));
const POSE = {
  stand: MAN.stand, walk: MAN.walk, up: MAN.up,
  fist:  ['....#', '..#.#', '.###.', '#.#..', '..#..', '.#.#.', '#...#'],   // right fist (or lantern) raised
  reach: ['..#..', '.####', '#.#..', '..#..', '..#..', '.#.#.', '#...#'],   // right arm out
  fold:  ['..#..', '.###.', '.###.', '..#..', '..#..', '.#.#.', '#...#'],   // arms folded
  tap:   ['..#..', '.###.', '.###.', '..#..', '..#..', '.#.##', '#....'],   // arms folded, toe up
  slump: ['.....', '.....', '..#..', '.###.', '#.#.#', '..#..', '..###'],   // sat on the floor
  sitA:  ['....#', '...###', '.##.#.', '....#.', '.####.', '.#....', '.#....'], // at a desk, facing left, typing
  sitB:  ['....#', '...###', '..#.#.', '....#.', '.####.', '.#....', '.#....'],
};
const stroll = (t, ms) => Math.floor(t / (ms || 140)) % 2 ? POSE.walk : POSE.stand;
const R = Math.round;
// thrown things: a parabola from (x0,y0) to (x1,y1) that rises h cells above the straight line
const arc = (p, x0, y0, x1, y1, h) => [R(lerp(x0, x1, p)), R(lerp(y0, y1, p) - h * 4 * p * (1 - p))];
const fall = (p, y0, y1) => R(lerp(y0, y1, p * p));
// Columbus local time (America/New_York), cached for 20 s
const NY = (() => {
  let k = -1, v = null;
  const fmt = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' });
  return () => {
    const n = Math.floor(Date.now() / 20000);
    if (n !== k) { k = n; const p = {}; for (const { type, value } of fmt.formatToParts(new Date())) p[type] = +value; v = { y: p.year, mo: p.month, d: p.day, h: p.hour % 24, mi: p.minute }; }
    return v;
  };
})();
const hour12 = h => (h % 12 || 12) + (h < 12 ? ' AM' : ' PM');

/* 1 ─ the hand of God knocks a dot off */
const CURSOR = ['#...', '##..', '###.', '####', '.##.', '..##'];
def({ g: G, small: true, title: 'Who knocked that off?', data: 'No data: it\'s about the cursor. On the site, the real cursor plays this part.',
  why: 'A dot falls off your name and the little caretaker pops it back in. Then a gold cursor (the hand of God) pokes the T and knocks another one off. He shakes his fist at the sky, shrugs, and fixes it anyway.',
  cols: 40, rows: 24, intro: 0, loop: 14000, frame(t) {
    const f = [], gy = 24, wx = 1, wy = 6, y = gy - 7, fl = gy - 1;
    const A = [wx + 37, wy + 9], B = [wx + 8, wy];
    // where each loose dot is right now (null: back in its letter)
    let a = null, b = null;
    if (t >= 800 && t < 4100) {
      if (t < 1200) a = [A[0], fall(seg(t, 800, 1200), A[1], fl)];
      else if (t < 1450) a = arc(seg(t, 1200, 1450), 38, fl, 36, fl, 3);
      else if (t < 3300) a = [36, fl];
      else if (t < 3500) a = [34, y + 1];
      else if (t < 3800) a = [R(lerp(34, 38, seg(t, 3500, 3800))), y + 1];
      else a = [38, y - 1];
    }
    if (t >= 7650 && t < 12250) {
      if (t < 8050) b = [B[0] - 1, fall(seg(t, 7650, 8050), B[1], fl)];
      else if (t < 8300) b = arc(seg(t, 8050, 8300), 8, fl, 11, fl, 3);
      else if (t < 11300) b = [11, fl];
      else if (t < 11600) b = [9, y + 1];
      else if (t < 11800) b = [9, y];
      else { const p = seg(t, 11800, 12200); b = [9, R(lerp(y, B[1], 1 - (1 - p) * (1 - p)))]; }
    }
    for (const [x, yy] of scale(T('MTEAM'), 2).cells) {
      const cx = wx + x, cy = wy + yy;
      if ((a && cx === A[0] && cy === A[1]) || (b && cx === B[0] && cy === B[1])) continue;
      f.push([cx, cy, 'i']);
    }
    if (a) f.push([a[0], a[1], 'i']);
    if (b) f.push([b[0], b[1], 'i']);
    // the caretaker
    let x = 16, p = POSE.stand;
    if (t < 1500) x = 16;
    else if (t < 3100) { x = lerp(16, 30, seg(t, 1500, 3100)); p = stroll(t); }
    else if (t < 3500) x = 30;
    else if (t < 3800) { x = lerp(30, 34, seg(t, 3500, 3800)); p = stroll(t); }
    else if (t < 4300) { x = 34; p = POSE.up; }
    else if (t < 4700) x = 34;
    else if (t < 5700) { x = lerp(34, 16, seg(t, 4700, 5700)); p = stroll(t); }
    else if (t < 7700) x = 16;
    else if (t < 10000) { x = 16; p = Math.floor(t / 200) % 2 ? POSE.fist : POSE.stand; }
    else if (t < 10600) { x = 16; p = POSE.up; }
    else if (t < 11300) { x = lerp(16, 5, seg(t, 10600, 11300)); p = stroll(t); }
    else if (t < 11600) x = 5;
    else if (t < 12300) { x = 5; p = POSE.up; }
    else if (t < 12600) x = 5;
    else if (t < 13600) { x = lerp(5, 16, seg(t, 12600, 13600)); p = stroll(t); }
    pose(f, p, x, y);
    if (t > 6700 && t < 7650) text(f, '?', R(x) + 6, y, 'm');
    if (t > 7900 && t < 10000) text(f, 'HEY!', R(x) + 6, y, 'r');
    // the cursor
    let c = null;
    // it hovers over the T, wiggles, jabs the corner, and backs off
    if (t > 5600 && t < 6900) { const k = easeIO(seg(t, 5600, 6900)); c = [lerp(44, 9, k), lerp(-8, 0, k)]; }
    else if (t >= 6900 && t < 7350) c = [9 + (Math.floor(t / 150) % 2), 0];
    else if (t >= 7400 && t < 7650) c = [9, 6];
    else if (t >= 7350 && t < 7400) c = [9, 3];
    else if (t >= 7650 && t < 9300) c = [11, 0];
    else if (t >= 9300 && t < 10600) { const k = easeIO(seg(t, 9300, 10600)); c = [lerp(11, 46, k), lerp(0, -9, k)]; }
    if (c) pose(f, CURSOR, c[0], c[1], 'y');
    return f;
  } });

/* 2 ─ CONTINUE? */
def({ g: G, small: true, title: 'Continue?', data: 'You\'ve typed "continue" 223 times. Ticks up each time you do.',
  why: 'An agent finishes, asks CONTINUE?, and waits: foot tapping, arms up, then asleep on the floor. When you finally type it, he jumps up and sprints back to his desk, and the count goes up by one.',
  cols: 40, rows: 24, intro: 0, loop: 13000, frame(t) {
    const f = [], fy = 17, y = fy - 7;
    for (let x = 1; x <= 38; x++) f.push([x, fy, 's']);
    // desk, monitor, chair
    for (let x = 2; x <= 10; x++) f.push([x, 13, 'm']);
    for (let yy = 14; yy < fy; yy++) f.push([2, yy, 'm'], [10, yy, 'm']);
    const busy = t < 1800 || t > 10400, ms = t > 10400 && t < 12600 ? 60 : 150, fr = Math.floor(t / ms);
    for (let x = 4; x <= 7; x++) for (let yy = 9; yy <= 11; yy++) f.push([x, yy, busy && hr(fr * 7 + x * 3 + yy * 11) > .35 ? 'bgop'[(x + yy * 3 + fr) % 4] : 'd']);
    f.push([5, 12, 'm'], [6, 12, 'm']);
    for (let yy = y + 2; yy < fy; yy++) f.push([16, yy, 'm']);
    // the agent
    const typing = (t < 1800 || t >= 10500) ? (Math.floor(t / (t >= 10500 && t < 12600 ? 70 : 120)) % 2 ? POSE.sitA : POSE.sitB) : POSE.sitA;
    if (t < 2400 || t >= 10500) pose(f, typing, 10, y);
    else if (t < 3200) pose(f, stroll(t, 110), lerp(11, 24, seg(t, 2400, 3200)), y);
    else if (t < 6200) pose(f, t > 4900 && t < 5500 ? POSE.up : Math.floor(t / 260) % 2 ? POSE.tap : POSE.fold, 24, y);
    else if (t < 9900) {
      pose(f, POSE.slump, 24, y);
      if (t > 6700) { const z = (t - 6700) % 1400; text(f, 'Z', 29, 6, z < 700 ? 'i' : 'm'); if (z > 700) text(f, 'Z', 33, 2 + 6, 'm'); }
    }
    else if (t < 10100) { pose(f, POSE.up, 24, y - 1); text(f, '!', 30, 4 + 2, 'o'); }
    else pose(f, stroll(t, 60), lerp(24, 10, seg(t, 10100, 10500)), y);
    // the prompt, then your reply typed over it
    const W = 'CONTINUE', x0 = 2;
    if (t >= 1800 && t < 9000) {
      const q = 'CONTINUE?', sh = T(q);
      if (t < 2400) put(f, part(sh, seg(t, 1800, 2400), leftward), x0, 1, 'o');
      else { text(f, W, x0, 1, 'o'); text(f, '?', x0 + 32, 1, t > 3200 && t % 1000 > 600 ? 's' : 'o'); }
    } else if (t >= 9000 && t < 12400) {
      const n = clamp(Math.floor((t - 9100) / 95), 0, 8);
      if (t < 11400) {
        for (let k = 0; k < 8; k++) text(f, W[k], x0 + 4 * k, 1, k < n ? 'i' : 'o');
        if (t < 9900 || t % 600 < 300) for (let yy = 0; yy < 5; yy++) f.push([x0 + 4 * n - 1, 1 + yy, 'i']);
      } else put(f, part(T(W), 1 - seg(t, 11400, 12300), leftward), x0, 1, 'i');
    }
    const fresh = t >= 9900 && t < 11400;
    text(f, (t >= 9900 ? 224 : 223) + ' TIMES', 4, 19, fresh ? 'o' : 's');
    return f;
  } });

/* 3 ─ eliminate the middleman */
def({ g: G, small: true, title: 'Eliminate the middleman', data: 'Your X bio.',
  why: 'Your bio, acted out. A coin goes hand to hand, and the guy in the middle takes a bite out of it every time and piles up his cut. Then he dissolves back into the pile, and the coin goes straight across, whole.',
  cols: 40, rows: 20, intro: 0, loop: 12000, frame(t) {
    const f = [], gy = 19, y = gy - 7, XA = 2, XM = 17, XB = 33;
    for (let x = 0; x < 40; x++) f.push([x, gy, 's']);
    // a round coin; the bite is the last three cells
    const COIN = [[1, 0], [0, 1], [1, 1], [0, 2], [1, 2], [2, 2], [1, 3], [2, 3], [3, 2], [2, 0], [2, 1], [3, 1]];
    const coin = (c, n) => { for (const [a, b] of COIN.slice(0, n)) f.push([c[0] - 1 + a, c[1] - 2 + b, 'y']); };
    const hA = [XA + 2, y - 2], hM = [XM + 2, y - 2], hB = [XB + 2, y - 2];
    let pA = POSE.stand, pM = POSE.stand, pB = POSE.stand, cut = 0, bank = 0, fee = false;
    // two trips through the middleman
    for (let k = 0; k < 2; k++) {
      const u = t - 300 - k * 2800;
      if (u < 0) continue;
      if (u < 400) { pA = POSE.up; coin(hA, 12); }
      else if (u < 1000) coin(arc(seg(u, 400, 1000), hA[0], hA[1], hM[0], hM[1], 6), 12);
      else if (u < 1700) {
        pM = POSE.up; coin(hM, u < 1250 ? 12 : 9); fee = u > 1200;
        if (u >= 1250 && u < 1550) { const q = seg(u, 1250, 1550); for (let j = 0; j < 3; j++) f.push([R(lerp(hM[0] + 2, XM - 3 + j, q)), fall(q, hM[1] - 1, gy - 1), 'y']); }
      }
      else if (u < 2300) coin(arc(seg(u, 1700, 2300), hM[0], hM[1], hB[0], hB[1], 6), 9);
      else if (u < 2600) { pB = POSE.up; coin(hB, 9); }
      if (u >= 1550) cut += 3;
      if (u >= 2600) bank += 9;
    }
    // then he goes back to the pile, and the coin goes straight across
    const u = t - 7300;
    if (u >= 0) {
      if (u < 400) { pA = POSE.up; coin(hA, 12); }
      else if (u < 1500) coin(arc(seg(u, 400, 1500), hA[0], hA[1], hB[0], hB[1], 8), 12);
      else if (u < 1900) { pB = POSE.up; coin(hB, 12); }
      else bank += 12;
    }
    pose(f, pA, XA, y); pose(f, pB, XB, y);
    for (let i = 0; i < bank; i++) f.push([26 + i % 6, gy - 1 - Math.floor(i / 6), 'y']);
    const mid = { cells: rows(pM).cells.map(c => [XM + c[0], y + c[1]]) };
    for (let i = 0; i < cut; i++) mid.cells.push([XM - 3 + i % 3, gy - 1 - Math.floor(i / 3), 'y']);
    const gone = seg(t, 6000, 7000);
    if (gone < 1) put(f, gone > 0 ? part(mid, 1 - gone, upward) : mid, 0, 0);
    if (fee) text(f, 'FEE', XM - 3, 2, 'm');
    if (t > 9600) put(f, part(T('P2P'), seg(t, 9600, 10000), leftward), 15, 2, 'g');
    return f;
  } });

/* 4 ─ the night watchman */
def({ g: G, small: true, title: 'The night watchman', data: 'Columbus local time. Only walks between 10 PM and 6 AM, and calls the real hour.',
  why: 'After dark, a watchman walks along the bottom of the page with a lantern, and the hairline lights up under it. Halfway across he holds it up and calls the actual hour in Columbus.',
  cols: 40, rows: 22, intro: 0, loop: 16000, frame(t) {
    const f = [], gy = 20, y = gy - 7, now = NY();
    put(f, rows(['.ii', 'i..', 'i..', 'i..', '.ii']), 35, 1);
    for (const [sx, sy] of [[2, 3], [7, 1], [12, 4], [18, 0], [23, 3], [29, 1], [32, 4], [38, 9], [1, 11]]) f.push([sx, sy, hr(sx * 9 + sy + Math.floor(t / 600)) > .3 ? 'i' : 's']);
    let x = 17, p = POSE.stand, raised = false;
    if (t < 6000) { x = lerp(-6, 17, seg(t, 0, 6000)); p = stroll(t, 260); }
    else if (t < 6400) x = 17;
    else if (t < 10400) { p = POSE.fist; raised = true; }
    else if (t < 10800) x = 17;
    else { x = lerp(17, 44, seg(t, 10800, 16000)); p = stroll(t, 260); }
    x = R(x);
    pose(f, p, x, y);
    // lantern: hung from the hand, or held up high
    const lx = x + 5, ly = raised ? y + 1 : y + 4;
    if (!raised) f.push([lx, ly - 1, 'm']);
    f.push([lx, ly, 'y'], [lx, ly + 1, 'y']);
    // the pool of light on the hairline, wider when he holds it up
    const r1 = raised ? 3 : 2, r2 = raised ? 6 : 4;
    for (let gx = 0; gx < 40; gx++) { const d = Math.abs(gx - lx); f.push([gx, gy, d <= r1 ? 'y' : d <= r2 ? 'o' : 's']); }
    if (t > 6600 && t < 8600) ctext(f, hour12(now.h), 40, 7, 'i');
    else if (t >= 8600 && t < 10600) ctext(f, 'ALL\'S WELL', 40, 7, 'i');
    return f;
  } });

/* 5 ─ /ai anvil gun */
const ANVIL = ['#########', '..#######', '....###..', '...#####.'];
def({ g: G, small: true, title: '/ai anvil gun', data: 'The /ai command you built for the family Minecraft server.',
  why: 'Someone types /ai ANVIL GUN on the family Minecraft server and the gun is coded on the spot. Then it does exactly what it says, three times, and he admires the stack.',
  cols: 40, rows: 24, intro: 0, loop: 10000, frame(t) {
    const f = [], gy = 23, y = gy - 7;
    for (let x = 0; x < 40; x++) f.push([x, gy, 's']);
    // typing the command
    if (t > 300 && t < 2700) {
      text(f, '/AI', 1, 1, 'g');
      const s = 'ANVIL GUN', n = clamp(Math.floor((t - 700) / 110), 0, s.length);
      if (n) text(f, s.slice(0, n), 1, 8, 'i');
      if (t < 1800 && t % 500 < 250) for (let yy = 0; yy < 5; yy++) f.push([1 + 4 * n, 8 + yy, 'i']);
    }
    // three shots
    const shots = [3300, 4500, 5700], LX = 28;
    let recoil = 0, landed = 0;
    shots.forEach((s, k) => {
      const u = t - s, top = gy - 4 * (k + 1);
      if (u >= 0 && u < 150) recoil = 1;
      if (u >= 0 && u < 800) { const [ax, ay] = arc(seg(u, 0, 800), 17, 15, LX, top, 14); put(f, rows(ANVIL, { '#': 'm' }), ax, ay); }
      if (u >= 0 && u < 120) f.push([17, 18, 'y'], [18, 17, 'o'], [18, 19, 'o'], [18, 18, 'y']);
      if (u >= 800) { landed++; if (u < 1000) f.push([LX + 1, top + 3, 's'], [LX + 9, top + 3, 's'], [LX, top + 2, 's'], [LX + 10, top + 2, 's']); }
    });
    for (let k = 0; k < landed; k++) put(f, rows(ANVIL, { '#': 'm' }), LX, gy - 4 * (k + 1));
    const hold = t >= 2700 && t < 7400, x = 3 - recoil;
    pose(f, t > 7600 && t < 8800 ? POSE.up : POSE.stand, x, y);
    if (hold) put(f, rows(['.bbbbbbbb', 'bbbbbbbbb', 'bb.......'], { b: 'b' }), x + 5, y + 1);
    return f;
  } });

/* 6 ─ home for Christmas */
const HOUSE = [
  '..........mm.',
  '......i...mm.',
  '.....iii..mm.',
  '....iiiii.mm.',
  '...iiiiiiimm.',
  '..iiiiiiiiii.',
  '.iiiiiiiiiiii',
  'iiiiiiiiiiiii',
  '.m.........m.',
  '.m.WWW.....m.',
  '.m.WWW..oo.m.',
  '.m.WWW..oo.m.',
  '.m......oo.m.',
  '.mmmmmmmmmmm.',
];
def({ g: G, small: true, title: 'Home for Christmas', data: 'Days until Dec 15 (6 today, Dec 9). One fence post per day left.',
  why: 'You with a suitcase in the snow, and the house with the light on and the tree in the window. There\'s one fence post for every day until you\'re home on the 15th, so he gets a post closer every morning.',
  cols: 40, rows: 24, intro: 3200, loop: 6000, frame(t) {
    const f = [], gy = 23, y = gy - 7, now = NY();
    const days = now.mo === 12 && now.d <= 15 ? 15 - now.d : 0;
    const hx = 26, hy = gy - HOUSE.length, door = hx + 8;
    for (let x = 0; x < 40; x++) f.push([x, gy, 's']);
    // the house, window glowing with a tree in it
    const tw = Math.floor(t / 500);
    put(f, rows(HOUSE, { W: 'y' }), hx, hy);
    const win = [[1, 0, 'g'], [0, 1, 'g'], [1, 1, 'g'], [2, 1, 'g'], [1, 2, 'm']];
    for (const [a, b, s] of win) f.push([hx + 3 + a, hy + 9 + b, a === 1 && b === 1 && tw % 2 ? 'r' : s]);
    // smoke
    for (let k = 0; k < 4; k++) { const ph = ((t / 2600) + k / 4) % 1, sx = R(hx + 11 + ph * 4 + Math.sin(ph * 6 + k) * .8), sy = R(hy - 1 - ph * 9); f.push([sx, sy, ph > .6 ? 's' : 'm']); }
    // one post per day left
    for (let k = 1; k <= Math.min(days, 7); k++) { const px = door - 4 - 3 * k; f.push([px, gy - 1, 'm'], [px, gy - 2, 'm']); }
    const stop = days ? door - 4 - 3 * Math.min(days, 7) - 7 : door - 1;
    let x = stop, walking = t < 3000;
    if (walking) x = lerp(-6, stop, seg(t, 0, 3000));
    x = R(x);
    pose(f, walking ? stroll(t, 150) : POSE.stand, x, y);
    // suitcase: carried, then set down beside him
    const cx = walking ? x + 4 : x + 5, cy = walking ? y + 3 : gy - 2;
    for (let a = 0; a < 3; a++) for (let b = 0; b < 2; b++) f.push([cx + a, cy + b, 'o']);
    if (walking) f.push([x + 4, y + 2, 'i']);
    text(f, days ? days + (days === 1 ? ' DAY' : ' DAYS') : 'HOME', 1, 1, 'y');
    // snow, drifting down; each flake falls the whole height in ~6 s
    for (let k = 0; k < 9; k++) {
      const ph = (t / (5200 + k * 400) + hr(k + 3)) % 1, sx = R(2 + hr(k * 7 + 1) * 36 + Math.sin(ph * 9 + k) * 1.2), sy = R(ph * (gy - 1));
      if (sy > 6 || sx > 25) f.push([sx, sy, 'h']);
    }
    return f;
  } });

/* 7 ─ the mailroom */
def({ g: G, small: true, title: 'The mailroom', data: 'Messages that reach you today (~536/day across texts, Slack, Telegram, email).',
  why: 'Every message that comes in drops down the chute, and a clerk carries it over and tosses it up into its pigeonhole, one colour per app. The number is how many have come in today.',
  cols: 40, rows: 24, intro: 0, loop: 12500, frame(t) {
    const f = [], gy = 23, y = gy - 7, X0 = 16, Y0 = 7;
    for (let x = 0; x < 40; x++) f.push([x, gy, 's']);
    const HUE = ['g', 'b', 'p', 'r', 'y', 'o', 'i', 'h'];
    const fill = [1, 0, 2, 1, 0, 1, 2, 0];
    // the chute, top left
    for (let yy = 6; yy < 13; yy++) f.push([0, yy, 'm'], [4, yy, 'm']);
    // deliveries: drop, carry, toss
    const jobs = [0, 5, 2, 7, 4], D = 2400;
    let x = 0, p = POSE.stand, env = null;
    jobs.forEach((c, k) => {
      const u = t - 300 - k * D, col = c % 4, row = c >> 2, tx = X0 + 5 * col, hx = tx + 1, top = Y0 + 3 + 4 * row - Math.min(fill[c], 2), hue = HUE[c];
      if (u < 0) return;
      if (u >= 1500) fill[c]++;
      if (u < 500) { env = [1, R(lerp(4, y - 2, seg(u, 0, 500) ** 2))]; p = u > 380 ? POSE.up : POSE.stand; }
      else if (u < 1100) { x = lerp(0, tx, seg(u, 500, 1100)); p = POSE.up; env = [R(x) + 1, y - 2]; }
      else if (u < 1250) { x = tx; p = POSE.up; env = [hx, y - 2]; }
      else if (u < 1500) { x = tx; p = POSE.up; env = arc(seg(u, 1250, 1500), hx, y - 2, hx + (row ? 0 : 0), top - 1, 3); }
      else if (u < 1700) x = tx;
      else if (u < 2300) { x = lerp(tx, 0, seg(u, 1700, 2300)); p = stroll(t, 100); }
      if (u < 1500) env.push(hue);
    });
    // cabinet: 4 x 2 pigeonholes, mounted on the wall
    for (let k = 0; k <= 4; k++) for (let yy = Y0; yy <= Y0 + 8; yy++) f.push([X0 + 5 * k, yy, 'm']);
    for (let r = 0; r <= 2; r++) for (let xx = X0; xx <= X0 + 20; xx++) f.push([xx, Y0 + 4 * r, 'm']);
    fill.forEach((n, c) => { const col = c % 4, row = c >> 2; for (let q = 0; q < Math.min(n, 3); q++) for (let a = 0; a < 4; a++) f.push([X0 + 1 + 5 * col + a, Y0 + 3 + 4 * row - q, HUE[c]]); });
    for (let yy = Y0 + 9; yy < gy; yy++) f.push([X0 + 1, yy, 's'], [X0 + 19, yy, 's']);
    pose(f, p, x, y);
    if (env) for (let a = 0; a < 3; a++) for (let b = 0; b < 2; b++) f.push([env[0] + a, env[1] + b, env[2]]);
    const n = 524 + fill.reduce((a, b) => a + b, 0);
    text(f, String(n), 6, 0, 'i'); text(f, 'TODAY', 20, 0, 's');
    return f;
  } });

/* 8 ─ the mason's mark */
def({ g: G, small: true, title: 'Mason\'s mark', data: 'Bach signed his scores SDG: Soli Deo Gloria.',
  why: 'Medieval masons cut a private mark into their stones. Yours is a mason tapping SDG into a block, one dot per blow, standing right in front of it, so you only see it when he steps back.',
  cols: 40, rows: 22, intro: 0, loop: 11000, frame(t) {
    const f = [], gy = 21, y = gy - 7, bx = 12, by = 9, bw = 24, bh = gy - by;
    for (let x = 0; x < 40; x++) f.push([x, gy, 's']);
    for (let x = bx; x < bx + bw; x++) f.push([x, by, 'm']);
    for (let yy = by; yy < gy; yy++) f.push([bx, yy, 'm'], [bx + bw - 1, yy, 'm']);
    for (const [a, b] of [[4, 3], [2, 9], [19, 2], [21, 10], [13, 11], [22, 5]]) f.push([bx + a, by + b, 's']);
    const lx = 18, ly = 14, cells = T('SDG').cells.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const t0 = 900, dt = 180, n = clamp(Math.floor((t - t0) / dt), 0, cells.length);
    for (let k = 0; k < n; k++) f.push([lx + cells[k][0], ly + cells[k][1], 'y']);
    const cur = cells[Math.min(n, cells.length - 1)], carving = t >= t0 && n < cells.length;
    // he stands just left of the dot he's cutting
    let x = 6, p = POSE.stand;
    if (t < t0) { x = lerp(-6, lx - 5, seg(t, 0, t0)); p = stroll(t); }
    else if (carving) { x = lx + cur[0] - 5; p = Math.floor((t - t0) / (dt / 2)) % 2 ? POSE.reach : POSE.stand; }
    else if (t < t0 + cells.length * dt + 900) { const s = t0 + cells.length * dt + 200; x = lerp(lx + 5, 3, seg(t, s, s + 700)); p = t < s ? POSE.stand : stroll(t); x = t < s ? lx + 5 : x; }
    else { x = 3; const u = t - (t0 + cells.length * dt + 900); if (u > 1200 && u < 2400) p = Math.floor(u / 300) % 2 ? POSE.fold : POSE.stand; }
    pose(f, p, x, y);
    if (carving && Math.floor((t - t0) / (dt / 2)) % 2) f.push([lx + cur[0] + 1, ly + cur[1] - 1, 'o']);
    return f;
  } });
/* 9 ─ the full stop */
const BALL = ['.###.', '#####', '#####', '#####', '.###.'];
const RIM = [[1, 0], [2, 0], [3, 0], [4, 1], [4, 2], [4, 3], [3, 4], [2, 4], [1, 4], [0, 3], [0, 2], [0, 1]];
def({ g: G, small: true, title: 'Full stop', data: 'For the bottom of every blog post.',
  why: 'At the end of each post, a worker rolls in a period as tall as the letters, parks it after THE END, climbs on top and stomps on it to check it\'s really finished, then walks off.',
  cols: 40, rows: 16, intro: 0, loop: 9000, frame(t) {
    const f = [], gy = 15, ty = gy - 5, home = 28;
    for (let x = 0; x < 40; x++) f.push([x, gy, 's']);
    text(f, 'THE END', 1, ty, 'i');
    // where the ball is: rolled in from the right, parked, rolled back out
    let bx = home, rolling = 0;
    if (t < 2600) { bx = lerp(44, home, 1 - (1 - seg(t, 0, 2600)) ** 2); rolling = -1; }
    bx = R(bx);
    // the shine spins one way going in, the other going out
    const spin = Math.floor(bx * 1.2) % RIM.length, sh = RIM[(spin + RIM.length) % RIM.length];
    const ball = { cells: rows(BALL).cells.map(([a, b]) => [bx + a, ty + b, rolling && a === sh[0] && b === sh[1] ? 'm' : 'i']) };
    put(f, t > 8200 ? part(ball, 1 - seg(t, 8200, 8900), upward) : ball, 0, 0);
    // the worker: pushes from the right, climbs up, stands on top, checks, climbs down, pushes it out from the left
    let mx, my = gy - 7, p = POSE.stand;
    if (t < 2600) { mx = bx + 5; p = Math.floor(t / 160) % 2 ? POSE.reach.map(r => r.split('').reverse().join('')) : POSE.walk; }
    else if (t < 3000) mx = home + 5;
    else if (t < 3500) { mx = home + 4; my = R(lerp(gy - 7, ty - 7, seg(t, 3000, 3500))); p = POSE.up; }
    else if (t < 6200) {
      mx = home; my = ty - 7;
      if (t > 3900 && t < 5000) p = Math.floor(t / 250) % 2 ? POSE.up : POSE.stand;   // a little stomp
      else if (t >= 5000 && t < 6000) p = POSE.fold;
    }
    else if (t < 6700) { mx = R(lerp(home, home + 6, seg(t, 6200, 6700))); my = R(lerp(ty - 7, gy - 7, seg(t, 6200, 6700) ** 2)); }
    else if (t < 7000) mx = home + 6;
    else { mx = R(lerp(home + 6, 44, seg(t, 7000, 8400))); p = stroll(t); }
    pose(f, p, mx, my);
    return f;
  } });
})();
