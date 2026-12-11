/* dots — every mark on the page is one dot of one size. Dots are never created or destroyed:
   they move between the words and little things they build in empty space. Spare dots rest in piles
   wherever their last job ended; every open spot recruits the nearest free dot, so all traffic runs
   between real places. The only "creation" is the boot, where everything rises from below the fold. */
(function (G) {
'use strict';
const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const rand = (a, b) => a + Math.random() * (b - a);
const pick = a => a[(Math.random() * a.length) | 0];
const easeIO = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/* ---------- 3x5 dot font (for things the dots spell themselves) ---------- */
const PF = {
  A:'010101111101101', B:'110101110101110', C:'011100100100011', D:'110101101101110', E:'111100110100111',
  F:'111100110100100', G:'011100101101011', H:'101101111101101', I:'111010010010111', J:'001001001101010',
  K:'101101110101101', L:'100100100100111', M:'101111111101101', N:'110101101101101', O:'010101101101010',
  P:'110101110100100', Q:'010101101110011', R:'110101110101101', S:'011100010001110', T:'111010010010010',
  U:'101101101101111', V:'101101101010010', W:'101101111111101', X:'101101010101101', Y:'101101010010010',
  Z:'111001010100111',
  0:'111101101101111', 1:'010110010010111', 2:'110001010100111', 3:'110001010001110', 4:'101101111001001',
  5:'111100110001110', 6:'011100111101111', 7:'111001010010010', 8:'111101111101111', 9:'111101111001110',
  '!':'010010010000010', '?':'110001010000010', '#':'101111101111101', '@':'010101111100011', '%':'101001010100101',
  '&':'010101010101011', '*':'000101010101000', '-':'000000111000000', ':':'000010000010000', '.':'000000000000010',
  '>':'100010001010100', '<':'001010100010001', '/':'001001010100100', '+':'000010111010000', "'":'010010000000000',
  '(':'010100100100010', ')':'010001001001010',
};
const PFW = {
  // pointers: a solid head and a full-length shaft read at dot size
  '→': ['00100', '00110', '11111', '00110', '00100'],
  '←': ['00100', '01100', '11111', '01100', '00100'],
  '↓': ['00100', '00100', '11111', '01110', '00100'],
  '↑': ['00100', '01110', '11111', '00100', '00100'],
  '%': ['11001', '11010', '00100', '01011', '10011'],
  '♥': ['01010', '11111', '11111', '01110', '00100'],
  ' ': ['00', '00', '00', '00', '00'],
};
function glyphRows(ch) {
  if (PFW[ch]) return PFW[ch];
  const s = PF[ch] || PF['?'];
  return [s.slice(0, 3), s.slice(3, 6), s.slice(6, 9), s.slice(9, 12), s.slice(12, 15)];
}
function textShape(str) {
  const cells = []; let cx = 0;
  for (const ch of str.toUpperCase()) {
    const rows = glyphRows(ch), w = rows[0].length;
    rows.forEach((r, y) => { for (let x = 0; x < w; x++) if (r[x] === '1') cells.push([cx + x, y]); });
    cx += w + 1;
  }
  return { cells, w: Math.max(1, cx - 1), h: 5 };
}
function iconShape(rows) {
  const cells = [];
  rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x] === '#') cells.push([x, y]); });
  return { cells, w: rows[0].length, h: rows.length };
}
/* ---------- little scenes the dots put on ----------
   Each scene is a list of frames F(shape, ms, {click, near, end}). Dots build a frame, hold it, then the crew
   shuffles into the next one. Shapes are made from T('TEXT') and I(['.#.', '###']) and combined with
   comp/under/beside/pad/scale2/stamp. Width/height in lattice cells. Empty for now. */
const ICONS = {};
const I = rows => iconShape(rows), T = s => textShape(s);
function comp(parts, minW) {
  const cells = []; let w = minW || 0, h = 0;
  for (const [s, dx, dy] of parts) { for (const [x, y] of s.cells) cells.push([x + dx, y + dy]); w = Math.max(w, dx + s.w); h = Math.max(h, dy + s.h); }
  return { cells, w, h };
}
const under = (a, b, gap) => { const w = Math.max(a.w, b.w); return comp([[a, (w - a.w) >> 1, 0], [b, (w - b.w) >> 1, a.h + (gap == null ? 2 : gap)]]); };
const beside = (a, b, gap) => { const h = Math.max(a.h, b.h); return comp([[a, 0, (h - a.h) >> 1], [b, a.w + (gap == null ? 2 : gap), (h - b.h) >> 1]]); };
const scale2 = a => ({ cells: a.cells.flatMap(([x, y]) => [[x * 2, y * 2], [x * 2 + 1, y * 2], [x * 2, y * 2 + 1], [x * 2 + 1, y * 2 + 1]]), w: a.w * 2, h: a.h * 2 });
function stamp(str) { const t = T(str), w = t.w + 4, h = t.h + 4, cells = t.cells.map(([x, y]) => [x + 2, y + 2]);
  for (let x = 0; x < w; x++) cells.push([x, 0], [x, h - 1]); for (let y = 1; y < h - 1; y++) cells.push([0, y], [w - 1, y]); return { cells, w, h }; }
const pad = (a, w) => comp([[a, (w - a.w) >> 1, 0]], w);
const F = (s, t, more) => Object.assign({ s, t }, more || {});
const SCENES = [];
const GRIPES = ['OW', 'HEY', 'OI', 'RUDE', '?!', 'BRUH', 'OOP'];
const RAGE = ['#?!', '@#%!', 'STOP', 'WHY', 'BRUH!'];

/* ---------- defaults ---------- */
const DEF = {
  P: 5, r: 1.45,
  ink: '#ebe6dc', mute: '#7f7b73', bg: '#0e0f10',
  hues: ['#ff5a1f', '#4c8dff', '#38d98a', '#ff5fae'],
  variant: { resolve: 'dots', press: 'lift', bubble: 'glyph', colored: 'multi', trail: 'ant', reserve: 'heap' },
  minBuilds: 2, maxBuilds: 3, colored: 3, shiftRate: 7, reserveCap: 360, demo: false,
  bigThr: 0.4, smallThr: 0.16, speed: 0.2,
  pressR: 42, fastSpeed: 1.15, smallFast: 2.1, knockR: 30, chainV: 0.3,
};

/* ---------- text sampling ---------- */
const mc = document.createElement('canvas');
const mx = mc.getContext('2d', { willReadFrequently: true });
// sampling is the slow part of a layout, and page changes re-lay the same words: cache by word and by
// where it sits relative to the lattice
const SCACHE = new Map();
function sampleRun(run, P, thr) {
  const fx = ((run.x % P) + P) % P, fy = ((run.base % P) + P) % P, key = run.font + '|' + (run.ls || '') + '|' + thr + '|' + fx.toFixed(2) + '|' + fy.toFixed(2) + '|' + run.text;
  const hit = SCACHE.get(key);
  const ox = run.x - fx, oy = run.base - fy;
  if (hit) {
    SCACHE.delete(key); SCACHE.set(key, hit); // most recently used last
    run.w = hit.w; run.asc = hit.asc; run.desc = hit.desc;
    const q = hit.q, out = new Float32Array(q.length); for (let k = 0; k < q.length; k += 2) { out[k] = ox + q[k]; out[k + 1] = oy + q[k + 1]; } return out;
  }
  const out = sampleRun0(run, P, thr);
  // points kept flat and small (offsets from the run's lattice origin), oldest words dropped first
  const q = new Int16Array(out.length); for (let k = 0; k < out.length; k += 2) { q[k] = Math.round(out[k] - ox); q[k + 1] = Math.round(out[k + 1] - oy); }
  while (SCACHE.size > 12000) SCACHE.delete(SCACHE.keys().next().value);
  SCACHE.set(key, { w: run.w, asc: run.asc, desc: run.desc, q });
  return out;
}
function sampleRun0(run, P, thr) {
  mx.font = run.font; mx.letterSpacing = run.ls || '0px';
  const m = mx.measureText(run.text);
  const asc = Math.ceil(m.actualBoundingBoxAscent) + 2, desc = Math.ceil(m.actualBoundingBoxDescent) + 2;
  const w = Math.ceil(m.width) + 6, h = asc + desc, S = 3;
  mc.width = w * S; mc.height = h * S;
  mx.setTransform(S, 0, 0, S, 0, 0); mx.clearRect(0, 0, w, h);
  mx.font = run.font; mx.letterSpacing = run.ls || '0px'; mx.fillStyle = '#fff'; mx.fillText(run.text, 3, asc);
  const data = mx.getImageData(0, 0, mc.width, mc.height).data;
  const ox = run.x - 3, oy = run.base - asc, out = [];
  const half = P / 2;
  for (let gy = Math.ceil(oy / P) * P; gy <= oy + h; gy += P) {
    for (let gx = Math.ceil(ox / P) * P; gx <= ox + w; gx += P) {
      let sum = 0, n = 0;
      for (let sy = -half; sy < half; sy += 1) for (let sx = -half; sx < half; sx += 1) {
        const px = Math.round((gx + sx - ox) * S), py = Math.round((gy + sy - oy) * S);
        if (px >= 0 && py >= 0 && px < mc.width && py < mc.height) sum += data[(py * mc.width + px) * 4 + 3];
        n++;
      }
      if (sum / (n * 255) > thr) out.push(gx, gy);
    }
  }
  run.w = m.width; run.asc = m.actualBoundingBoxAscent; run.desc = m.actualBoundingBoxDescent;
  return Float32Array.from(out);
}

/* ---------- the sim ---------- */
function create(root, user) {
  const o = Object.assign({}, DEF, user || {});
  o.variant = Object.assign({}, DEF.variant, (user && user.variant) || {});
  const V = o.variant, P = o.P, R = o.r;
  const doc = root.ownerDocument;

  root.classList.add('dots-root');
  const hitLayer = doc.createElement('div'); hitLayer.className = 'dots-hit'; root.appendChild(hitLayer);
  if (V.resolve === 'melt' && !doc.getElementById('dots-goo')) {
    const s = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('width', '0'); s.setAttribute('height', '0'); s.style.position = 'absolute';
    s.innerHTML = '<filter id="dots-goo" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="2"/><feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -3.6"/></filter>';
    doc.body.appendChild(s);
  }
  let demoEl = null;
  if (o.demo) { demoEl = doc.createElement('div'); demoEl.className = 'dots-demo-cursor'; root.appendChild(demoEl); }

  let slowDPR = 2; // a machine that can't keep up draws at 1x (it drops once, for good)
  let W = 0, H = 0, DPR = 1, STRETCH = 1; // STRETCH: how much the page is stretched to fit a height it wasn't laid out for
  let runs = [], units = [];
  // text slots
  let SX, SY, SU, SOWN, SIN, NS = 0;
  // free dots rest on lattice cells in whitespace; FOCC[cell] = dot resting there, FC[dot] = its cell
  let FOCC, RESTBLK, GH, OCCSAT, FBASE = new Int32Array(0), FDEP = new Int32Array(0), FENV = new Int32Array(0), FTOP = 0, FHT = 10, ANC = [];
  const reliefs = [];
  // dots
  let N = 0, N0 = 0, CAP = 0;
  let X, Y, VX, VY, SXo, SYo, TX, TY, T0, DUR, MODE, TK, HOME, FC, JOB, JSL, HUE, NT, WAIT, HDX, HDY, SOX, SOY, PRESS, PDX, PDY, KT, LX, LY, STRAY, STT, SLOTAT, TXTM, SPD, PTS, PCUM, DIRECT, FREEAT, LAND, HIDE, MRG;
  const SET = 0, TRV = 1, KNK = 2, PIC = 3; // PIC: one of a picture's crew while it plays (the picture moves it)
  const ANY = -9; // a job any free dot may answer, whatever its colour
  const TK_TEXT = 0, TK_RES = 1, TK_JOB = 2, TK_PARK = 3; // parked: off stage, hidden, not thinking

  let occ, OCW = 0, OCH = 0;
  const jobs = new Map(); let jobId = 1;
  const colored = [];
  const knockLog = [];
  let bubbleCool = 0, bubbleHist = [];
  let now = performance.now(), last = now, frameN = 0, running = true, visible = true;
  const ptr = { x: -1e4, y: -1e4, px: null, py: null, in: false, speed: 0, last: 0, demo: false };
  let hoverRun = null, demoBusyUntil = 0;
  let nextTidy = 0, nextRelief = 0, nextIdle = 0, nextPileRoute = 0, nextBuildCheck = 0, nextColoredCheck = 0, nextRepair = 0;
  const stats = { tidies: 0, steals: 0, routes: 0, routeMs: 0, knocks: 0, chain: 0, repairs: 0, bubbles: 0, builds: 0, highlights: 0, swaps: 0, forced: 0, relLog: [] };

  /* ----- layout + allocation ----- */
  // everything that depends on the page size: layout, text slots, whitespace grids, routes, the depot
  function sizeCanvas() {
    const rect = root.getBoundingClientRect();
    W = Math.round(rect.width); H = Math.round(rect.height);
    DPR = Math.min(slowDPR, G.devicePixelRatio || 1);
    for (const L of [LS, LT, LM]) layerFit(L);
    stretchTo(H);
  }
  // a browser bar that comes and goes (Chrome's debugging bar, a phone's address bar) only changes the height a
  // little: the whole page just stretches to fit, nothing moves or gets laid out again
  function stretchTo(h) {
    STRETCH = h / H;
    for (const L of [LS, LT, LM]) { L.box.style.transformOrigin = '0 0'; L.box.style.transform = STRETCH === 1 ? '' : 'scaleY(' + STRETCH + ')'; }
    hitLayer.style.transformOrigin = '0 0'; hitLayer.style.transform = STRETCH === 1 ? '' : 'scaleY(' + STRETCH + ')';
  }
  function geometry() {
    sizeCanvas(); reliefs.length = 0;
    jobs.clear(); colored.length = 0; knockLog.length = 0;
    hitLayer.innerHTML = '';
    runs = o.layout(W, H, P);
    units = [];
    const tX = [], tY = [], tU = []; // text slots, flat
    runs.forEach((run, ri) => {
      run.idx = ri;
      // a run is text (sampled from the font) or a ready-made dot shape (pts); shapes behave like big runs
      let pts;
      if (run.pts) {
        pts = new Float32Array(run.pts.length * 2); run.pts.forEach(([x, y], k) => { pts[2 * k] = Math.round(x / P) * P; pts[2 * k + 1] = Math.round(y / P) * P; });
        let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let k = 0; k < pts.length; k += 2) { const x = pts[k], y = pts[k + 1]; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
        if (!pts.length) x0 = x1 = y0 = y1 = 0;
        Object.assign(run, { big: true, text: run.text || '', x: x0, base: y1, w: x1 - x0, asc: y1 - y0, desc: 0 });
      } else pts = sampleRun(run, P, thrOf(run));
      // units: letters for big runs, words for small runs
      mx.font = run.font || '10px sans-serif'; mx.letterSpacing = run.ls || '0px';
      const bounds = [];
      if (run.pts) bounds.push([run.x - 1, run.x + run.w + 1]);
      else if (run.big) {
        for (let k = 0; k < run.text.length; k++) {
          if (run.text[k] === ' ') continue;
          const a = mx.measureText(run.text.slice(0, k)).width, b = mx.measureText(run.text.slice(0, k + 1)).width;
          bounds.push([run.x + a, run.x + b]);
        }
      } else {
        const sp = mx.measureText(' ').width;
        let k = 0;
        for (const wd of run.text.split(' ')) {
          if (wd) {
            const a = mx.measureText(run.text.slice(0, k)).width, b = mx.measureText(run.text.slice(0, k + wd.length)).width;
            bounds.push([run.x + a - sp / 2, run.x + b + sp / 2]);
          }
          k += wd.length + 1;
        }
      }
      run.units = bounds.map(([x0, x1]) => {
        const u = { run, x0, x1, slots: [], ready: 0, alpha: 0, gone: run.ghost ? 1 : 0, goneT: run.ghost ? 1 : 0, idx: units.length };
        units.push(u); return u;
      });
      for (let k = 0; k < pts.length; k += 2) {
        const x = pts[k], y = pts[k + 1];
        let best = run.units[0], bd = 1e9;
        for (const u of run.units) { const c = (u.x0 + u.x1) / 2, d = x < u.x0 ? u.x0 - x : x > u.x1 ? x - u.x1 : 0; const dd = d * 1000 + Math.abs(x - c); if (dd < bd) { bd = dd; best = u; } }
        tX.push(x); tY.push(y); tU.push(best.idx);
      }
      if (run.href) {
        const a = doc.createElement('a');
        a.href = run.href; a.textContent = run.text; if (!run.internal) { a.target = '_blank'; a.rel = 'noopener'; }
        a.addEventListener('click', e => { if (o.onLink && o.onLink(run, e) === true) e.preventDefault(); });
        a.style.cssText = `left:${run.x - 4}px;top:${run.base - run.asc - 5}px;width:${run.w + 8}px;height:${run.asc + run.desc + 10}px;`;
        a.addEventListener('pointerenter', () => { hoverRun = run; requestHighlight(run, true); });
        a.addEventListener('pointerleave', () => { if (hoverRun === run) hoverRun = null; });
        a.addEventListener('focus', () => requestHighlight(run, true));
        hitLayer.appendChild(a);
      }
    });
    NS = tX.length;
    SX = new Float32Array(NS); SY = new Float32Array(NS); SU = new Int32Array(NS); SOWN = new Int32Array(NS).fill(-1); SIN = new Int32Array(NS).fill(-1);
    for (let i = 0; i < NS; i++) { SX[i] = tX[i]; SY[i] = tY[i]; SU[i] = tU[i]; units[tU[i]].slots.push(i); }
    grids();
  }
  // the whitespace grids, routes and the floor, for the words as they are and the page's current size
  function grids() {
    // occupancy grid for finding whitespace
    OCW = Math.ceil(W / P) + 1; OCH = Math.ceil(H / P) + 1;
    occ = new Uint8Array(OCW * OCH);
    SLOTAT = new Int32Array(OCW * OCH).fill(-1); TXTM = new Uint8Array(OCW * OCH);
    runs.forEach(run => { if (run.big) return; for (let r = Math.floor((run.base - run.asc - 2) / P); r <= Math.ceil((run.base + run.desc + 2) / P); r++) for (let c = Math.floor(run.x / P); c <= Math.ceil((run.x + run.w) / P); c++) if (r >= 0 && c >= 0 && r < OCH && c < OCW) TXTM[r * OCW + c] = 1; });
    for (let k = 0; k < NS; k++) { const c = Math.round(SX[k] / P), r = Math.round(SY[k] / P); if (c >= 0 && r >= 0 && c < OCW && r < OCH) SLOTAT[r * OCW + c] = k; }
    const block = (x0, y0, x1, y1) => {
      const c0 = clamp(Math.floor(x0 / P), 0, OCW - 1), c1 = clamp(Math.ceil(x1 / P), 0, OCW - 1);
      const r0 = clamp(Math.floor(y0 / P), 0, OCH - 1), r1 = clamp(Math.ceil(y1 / P), 0, OCH - 1);
      for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) occ[r * OCW + c] = 1;
    };
    const m = 3 * P;
    block(0, 0, W, m); block(0, H - m, W, H); block(0, 0, m, H); block(W - m, 0, W, H);
    runs.forEach(run => block(run.x - 2 * P, run.base - run.asc - 2 * P, run.x + run.w + 2 * P, run.base + run.desc + 2 * P));
    (o.reserved || []).forEach(b => block(b.x, b.y, b.x + b.w, b.y + b.h));

    FOCC = new Int32Array(OCW * OCH).fill(-1); GH = new Int32Array(OCW * OCH); wAt = -1e9;
    // piles keep a little extra distance from the words
    RESTBLK = new Uint8Array(OCW * OCH);
    for (let r = 0; r < OCH; r++) for (let c = 0; c < OCW; c++) if (occ[r * OCW + c]) for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const rr = r + dy, cc = c + dx; if (rr >= 0 && cc >= 0 && rr < OCH && cc < OCW) RESTBLK[rr * OCW + cc] = 1; }
    buildRouteGrid();
    // summed-area table of occ, so "is this box clear of words?" is four lookups
    OCCSAT = new Int32Array((OCW + 1) * (OCH + 1));
    for (let r = 0; r < OCH; r++) { let row = 0; for (let c = 0; c < OCW; c++) { row += occ[r * OCW + c]; OCCSAT[(r + 1) * (OCW + 1) + c + 1] = OCCSAT[r * (OCW + 1) + c + 1] + row; } }
    // the floor: spare dots lie in sand piles along the bottom of the page, wherever no words come down to it.
    // FBASE[c] = the lowest row a dot can lie on in column c (-1: words reach the bottom there), FDEP[c] = how
    // many clear rows stand above it
    FBASE = new Int32Array(OCW).fill(-1); FDEP = new Int32Array(OCW); FENV = new Int32Array(OCW);
    for (let c = 0; c < OCW; c++) {
      let r = OCH - 1; while (r >= 0 && RESTBLK[r * OCW + c]) r--;
      if (r < OCH - 9) continue;
      FBASE[c] = r; let n = 0; while (r >= 0 && !RESTBLK[r * OCW + c]) { r--; n++; } FDEP[c] = n;
    }
    planFloor(true); // a resize keeps the mounds where they are, if the floor under them is still clear
  }
  // how much of a lattice cell the type must cover to get a dot. A big name that is only a dozen or so
  // rows tall (a reading page's header) takes a looser cut, so its strokes come out two dots thick and it
  // reads as its typeface instead of a pixel font
  function thrOf(run) {
    if (!run.big) return o.smallThr;
    const px = parseFloat((/([\d.]+)px/.exec(run.font || '') || [])[1]) || 999;
    return px < 24 * P ? Math.min(o.bigThr, 0.22) : o.bigThr;
  }
  function setup() {
    geometry();
    N = NS + (o.noDepot ? 0 : o.reserveCap); hadDepot = !o.noDepot;
    N0 = N; CAP = N + 1024;
    const f32 = () => new Float32Array(CAP), i32 = (v) => new Int32Array(CAP).fill(v);
    X = f32(); Y = f32(); VX = f32(); VY = f32(); SXo = f32(); SYo = f32(); TX = f32(); TY = f32();
    T0 = new Float64Array(CAP); DUR = f32(); MODE = new Uint8Array(CAP); TK = new Uint8Array(CAP);
    HOME = i32(-1); FC = i32(-1); JOB = i32(-1); JSL = i32(-1); HUE = new Int8Array(CAP).fill(-1); NT = new Float64Array(CAP); WAIT = f32(); HDX = f32(); HDY = f32(); SOX = f32(); SOY = f32();
    PRESS = f32(); PDX = f32(); PDY = f32(); KT = new Float64Array(CAP); LX = f32(); LY = f32();
    STRAY = new Uint8Array(CAP); STT = new Float64Array(CAP); SPD = f32(); PTS = new Array(CAP).fill(null); PCUM = new Array(CAP).fill(null); DIRECT = new Uint8Array(CAP); FREEAT = new Float64Array(CAP); LAND = new Uint8Array(CAP); HIDE = new Uint8Array(CAP); MRG = i32(-1);

    // boot (the one time dots are "created"): everything rises from below the fold, the words left to
    // right and the spares into one pile
    let d = 0;
    for (let s = 0; s < NS; s++, d++) {
      HOME[d] = s; SOWN[s] = d; TK[d] = TK_TEXT;
      X[d] = SX[s]; Y[d] = H + rand(10, 90);
      const big = runs[units[SU[s]].run.idx].big;
      startTravel(d, SX[s], SY[s], (SX[s] / W) * 900 + rand(0, 420) + (big ? 0 : 500), 2, true);
    }
    // every spare dot keeps one colour for life: most are ink, a few small teams wear the accent hues
    { const ts = o.teamSize || Math.round(o.reserveCap * 0.14), ids = []; for (let k = NS; k < N; k++) ids.push(k);
      for (let k = ids.length - 1; k > 0; k--) { const m = (Math.random() * (k + 1)) | 0; [ids[k], ids[m]] = [ids[m], ids[k]]; }
      for (let t = 0; t < o.colored; t++) for (let k = 0; k < ts; k++) { const id = ids[t * ts + k]; if (id != null) HUE[id] = t; } }
    for (let k = 0; d < N; k++, d++) {
      TK[d] = TK_RES; const c0 = dropCol(rand(0, W)), c = fall(c0, colTop(c0)); if (c < 0) { X[d] = W / 2; Y[d] = H + 40; MODE[d] = SET; continue; }
      setRest(d, c); X[d] = (c % OCW) * P; Y[d] = H + rand(10, 60); NT[d] = 4000 + rand(0, 3000);
      startTravel(d, (c % OCW) * P, ((c / OCW) | 0) * P, 200 + k * 2 + rand(0, 300), 2, true);
    }
    LX.set(X); LY.set(Y);

    for (let k = 0; k < o.colored; k++) {
      colored.push({ k, x: rand(W * 0.2, W * 0.8), y: rand(H * 0.3, H * 0.8), vx: 0, vy: 0, tx: 0, ty: 0, hue: V.colored === 'multi' ? o.hues[k % o.hues.length] : o.hues[0], state: 'wander', until: 0, job: -1, lx: 0, ly: 0, knockV: [0, 0] });
      colored[k].tx = colored[k].x; colored[k].ty = colored[k].y; colored[k].lx = colored[k].x; colored[k].ly = colored[k].y;
    }
    nextBuildCheck = performance.now() + 1800; nextColoredCheck = performance.now() + 2600;
  }

  // the window changed size, or the page changed: lay it out again and move the dots there; nothing is
  // rebuilt. The dots never lie: one only appears or disappears where nobody could tell.
  //  - a word's dots fly to the same word's new spot; uncovered slots take the nearest free dot
  //  - past that, a new dot splits off a dot that is leaving anyway, and they set off together
  //  - dots with nowhere to be go to the depot; on a page without one they ride along with the crowd and
  //    merge into a letter's dot exactly as it lands
  //  - text that resolves into real type keeps its dots under it, and dissolves back into the same dots
  //  - a page with a depot remembers its crowd, so coming back the heap is as big as you left it
  let homePop = 0, hadDepot = true, SPAWNED = 0;
  function visibleCount() { let n = 0; for (let i = 0; i < N; i++) if (!HIDE[i]) n++; return n; }
  // nearest-item search on a coarse grid (typed arrays, linked lists per cell), with a cap on how often
  // one item may be picked
  function picker(items, xOf, yOf, cap) {
    const BG = 40, bw = Math.ceil((W + 400) / BG) + 1, bh = Math.ceil((H + 400) / BG) + 1, n = items.length;
    const IX = new Float32Array(n), IY = new Float32Array(n), cnt = new Uint16Array(n), next = new Int32Array(n), cellOfK = new Int32Array(n);
    const head = new Int32Array(bw * bh).fill(-1), live = new Int32Array(bw * bh);
    const cOf = x => clamp(Math.floor((x + 200) / BG), 0, bw - 1), rOf = y => clamp(Math.floor((y + 200) / BG), 0, bh - 1);
    for (let k = 0; k < n; k++) { const it = items[k]; IX[k] = xOf(it); IY[k] = yOf(it); const c = rOf(IY[k]) * bw + cOf(IX[k]); cellOfK[k] = c; next[k] = head[c]; head[c] = k; live[c]++; }
    let left = n;
    return (x, y) => {
      if (!left) return null;
      const c0 = cOf(x), r0 = rOf(y), R = Math.max(bw, bh); let bi = -1, bd = 1e18;
      const scan = c => { if (!live[c]) return; for (let k = head[c]; k >= 0; k = next[k]) { if (cnt[k] >= cap) continue; const d = Math.abs(IX[k] - x) + Math.abs(IY[k] - y); if (d < bd) { bd = d; bi = k; } } };
      for (let rad = 0; rad < R; rad++) {
        if (bi >= 0 && (rad - 1) * BG > bd) break;
        const ra = r0 - rad, rb = r0 + rad, ca = c0 - rad, cb = c0 + rad;
        for (let c = Math.max(0, ca); c <= Math.min(bw - 1, cb); c++) { if (ra >= 0) scan(ra * bw + c); if (rad && rb < bh) scan(rb * bw + c); }
        for (let r = Math.max(0, ra + 1); r <= Math.min(bh - 1, rb - 1); r++) { if (ca >= 0) scan(r * bw + ca); if (rad && cb < bw) scan(r * bw + cb); }
      }
      if (bi < 0) return null;
      if (++cnt[bi] >= cap) { live[cellOfK[bi]]--; left--; }
      return items[bi];
    };
  }
  function relayout(vanish, fast) {
    picsDrop(); slowFrom = performance.now() + 5000;
    if (hadDepot) homePop = visibleCount();
    hadDepot = !o.noDepot;
    const oldSlots = new Map(); // run index -> its dots in slot order
    for (let s = 0; s < NS; s++) {
      const d = SOWN[s] >= 0 ? SOWN[s] : SIN[s] >= 0 ? SIN[s] : -1; if (d < 0) continue;
      const ri = units[SU[s]].run.idx; if (!oldSlots.has(ri)) oldSlots.set(ri, []); oldSlots.get(ri).push(d);
    }
    const oldRuns = runs, oldTexts = runs.map(r => r.text);
    for (const j of jobs.values()) for (const sl of j.slots) if (sl.dot >= 0 && JOB[sl.dot] === j.id) { JOB[sl.dot] = -1; JSL[sl.dot] = -1; }
    jobs.clear(); colored.forEach(c => { c.state = 'wander'; c.job = -1; c.until = 0; c.x = clamp(c.x, 20, W - 20); c.y = clamp(c.y, 20, H - 20); });
    geometry();
    for (let i = 0; i < N; i++) { FC[i] = -1; HOME[i] = -1; JOB[i] = -1; JSL[i] = -1; MRG[i] = -1; if (LAND[i] === 1 || LAND[i] === 2) LAND[i] = 0; }
    // match runs by text when the layout kept them (it usually does); otherwise by order
    const used = new Set(), pool = [], ghostPool = [];
    const byText = new Map(); oldTexts.forEach((t, ri) => { if (!byText.has(t)) byText.set(t, []); byText.get(t).push(ri); });
    const taken = new Set();
    // a page change is one big move: straight flights, everyone off within ~0.6s
    let t = 0; const dt = fast ? Math.min(0.6, 600 / Math.max(1, NS)) : 0.6;
    runs.forEach((run, ri) => {
      const cand = (byText.get(run.text) || []).find(r => !taken.has(r)) ?? (oldRuns.length === runs.length && !taken.has(ri) ? ri : -1);
      const ds = cand >= 0 && oldSlots.has(cand) ? oldSlots.get(cand) : []; if (cand >= 0) taken.add(cand);
      // a word that didn't move keeps its crisp type instead of fading out and back in
      const or = cand >= 0 ? oldRuns[cand] : null;
      if (or && or.text === run.text && or.font === run.font && Math.abs(or.x - run.x) < 0.5 && Math.abs(or.base - run.base) < 0.5 && or.units.length === run.units.length) run.units.forEach((u, k) => { u.alpha = or.units[k].alpha; if (!run.ghost) u.gone = u.goneT = or.units[k].goneT; });
      const ss = []; for (let s = 0; s < NS; s++) if (units[SU[s]].run === run) ss.push(s);
      ss.forEach((s, k) => {
        const d = ds.length ? ds[Math.floor(k * ds.length / ss.length)] : -1;
        if (d >= 0 && !used.has(d) && !HIDE[d]) { used.add(d); place(d, s, t); t += dt; } else (run.ghost ? ghostPool : pool).push(s);
      });
    });
    // vanish: words that left the layout resolved into the real text on the page; their dots stay under it.
    // One still on its way finishes the trip and goes under when it lands.
    if (vanish) oldSlots.forEach((ds, ri) => {
      if (taken.has(ri)) return;
      for (const d of ds) {
        if (used.has(d) || HIDE[d] || MODE[d] === KNK) continue;
        used.add(d);
        if (MODE[d] === TRV) { TK[d] = TK_PARK; LAND[d] = 2; } else park(d);
      }
    });
    const spare = [], hidden = [];
    for (let i = 0; i < N; i++) if (!used.has(i) && MODE[i] !== KNK) (HIDE[i] ? hidden : spare).push(i);
    spare.sort((a, b) => Y[b] - Y[a]);
    // a "new" dot reuses a hidden one when there is one (it is hidden, so it can be anywhere)
    const born = (x, y, hue) => {
      let i = hidden.pop();
      if (i == null) { if (N >= CAP) grow(); i = N++; HUE[i] = hue; }
      X[i] = LX[i] = TX[i] = x; Y[i] = LY[i] = TY[i] = y; VX[i] = VY[i] = 0; MODE[i] = SET; HIDE[i] = 0; PRESS[i] = 0; STRAY[i] = 0; PTS[i] = null;
      FC[i] = -1; JOB[i] = -1; JSL[i] = -1; HOME[i] = -1; MRG[i] = -1; LAND[i] = 0; WAIT[i] = 0; FREEAT[i] = 0; SPD[i] = 1; DIRECT[i] = 0; NT[i] = now + rand(1200, 2600);
      return i;
    };
    // text dissolving back into dots: the dots come out of the type itself, right where it is
    for (const s of ghostPool) place(born(SX[s], SY[s], -1), s, 0);
    // uncovered slots take the nearest free dot
    const near = picker(spare.slice(), i => X[i], i => Y[i], 1), need = [];
    const free = new Set(spare);
    for (const s of pool) { const i = near(SX[s], SY[s]); if (i == null) { need.push(s); continue; } free.delete(i); place(i, s, t); t += dt; }
    // dots with nowhere to be
    const rest = spare.filter(i => free.has(i));
    if (!o.noDepot) rest.forEach((i, k) => { TK[i] = TK_RES; if (fast) goHome(i, rand(0, 700), true); else goHome(i, k * 1.2 + rand(0, 120)); });
    else if (NS) {
      const slots = []; for (let s = 0; s < NS; s++) if (SOWN[s] >= 0) slots.push(s);
      const into = picker(slots, s => SX[s], s => SY[s], Math.ceil(rest.length / Math.max(1, slots.length)) + 1);
      for (const i of rest) { const s = into(X[i], Y[i]); if (s == null) { park(i); continue; } mergeInto(i, s, rand(0, 160 + Math.min(t, 320))); }
    } else rest.forEach(park);
    // still short (more slots than dots, or a depot to restock): new dots split off dots already on the move
    const restock = o.noDepot ? 0 : Math.max(0, Math.max(homePop, NS + o.reserveCap) - visibleCount() - need.length);
    if (need.length || restock) {
      let src = []; for (let i = 0; i < N; i++) if (!HIDE[i] && MODE[i] === TRV) src.push(i);
      if (!src.length) for (let i = 0; i < N; i++) if (!HIDE[i] && MODE[i] !== KNK) src.push(i);
      if (src.length) {
        const from = picker(src, i => X[i], i => Y[i], Math.ceil((need.length + restock) / src.length) + 1);
        const split = (x, y) => { const k = from(x, y) ?? src[(Math.random() * src.length) | 0]; const i = born(X[k], Y[k], HUE[k]); return [i, MODE[k] === TRV ? Math.max(0, T0[k] - now) : rand(0, 300)]; };
        for (const s of need) { const [i, d] = split(SX[s], SY[s]); place(i, s, d); }
        for (let k = 0; k < restock; k++) { const [i, d] = split(rand(0, W), H); TK[i] = TK_RES; goHome(i, d, fast); }
      }
    }
    // whatever is still hidden stays put, out of sight
    for (const i of hidden) TK[i] = TK_PARK;
    if (!o.noDepot) SPAWNED = Math.max(0, visibleCount() - NS - o.reserveCap);
    nextBuildCheck = now + 2500; nextColoredCheck = now + 3000;
    function place(d, s, delay) {
      HOME[d] = s; SOWN[s] = d; SIN[s] = -1; TK[d] = TK_TEXT; HIDE[d] = 0; LAND[d] = 0; MRG[d] = -1;
      if (MODE[d] === KNK) KT[d] = Math.min(KT[d], now + 100);
      else if (MODE[d] === SET && Math.abs(X[d] - SX[s]) < 0.5 && Math.abs(Y[d] - SY[s]) < 0.5) { X[d] = TX[d] = SX[s]; Y[d] = TY[d] = SY[s]; }
      else startTravel(d, SX[s], SY[s], delay, fast ? 2.6 : 1.5, fast);
    }
    function park(d) { MODE[d] = SET; TX[d] = X[d]; TY[d] = Y[d]; PTS[d] = null; HIDE[d] = 1; TK[d] = TK_PARK; LAND[d] = 0; HOME[d] = -1; }
  }
  // swap the whole page for another layout (an article, back home): the same dots move over
  function setLayout(fn, opts) {
    opts = opts || {};
    o.layout = fn; o.noDepot = !!opts.noDepot; o.quiet = !!opts.quiet; o.band = opts.band || 0;
    if (opts.scenes) o.scenes = opts.scenes;
    relayout(!!opts.vanish, true);
  }
  /* ----- motion primitives ----- */
  function startTravel(i, tx, ty, delay, spd, direct) {
    SXo[i] = X[i]; SYo[i] = Y[i]; TX[i] = tx; TY[i] = ty;
    T0[i] = now + (delay || 0); DUR[i] = 1e9; SPD[i] = spd || 1; PTS[i] = null; DIRECT[i] = direct ? 1 : 0;
    MODE[i] = TRV; STRAY[i] = 0; LAND[i] = 0; SOX[i] = SOY[i] = 0;
  }
  // the route is planned when the dot actually sets off, so a single-file crew all take the same lanes
  function planPath(i) {
    const sx = X[i], sy = Y[i], tx = TX[i], ty = TY[i];
    const pts = DIRECT[i] ? [sx, sy, tx, ty] : pathPoints(sx, sy, tx, ty, route(regionOf(sx, sy), cellOf(tx, ty)));
    const cum = [0]; let L = 0;
    for (let k = 2; k < pts.length; k += 2) { L += Math.abs(pts[k] - pts[k - 2]) + Math.abs(pts[k + 1] - pts[k - 1]); cum.push(L); }
    PTS[i] = pts; PCUM[i] = cum; T0[i] = now;
    const Le = L < 260 ? L : 260 + (L - 260) * 0.5; // long hauls hustle
    DUR[i] = (160 + Le / (o.speed * SPD[i])) * rand(0.97, 1.03);
  }

  /* ----- routing: dots walk the grid (only horizontal or vertical) and go around words and builds ----- */
  const GC = 4 * P, TURN = 4, C_TEXT = 40, C_JOB = 12, C_BOX = 2, C_PILE = 9;
  let RW = 0, RH = 0, RTXT = null, RJOB = null, RPILE = null, rG = null, rStamp = null, rCame = null, rId = 0, routeVer = 0, jobMaskVer = -1;
  const routeCache = new Map(), heapK = [], heapV = [], DXS = [1, -1, 0, 0], DYS = [0, 0, 1, -1];
  // dots setting off from the same neighbourhood share one route, so a crew walks one line
  function regionOf(x, y) { const c = clamp(Math.floor(x / GC), 0, RW - 1), r = clamp(Math.floor(y / GC), 0, RH - 1); return clamp(Math.floor(r / 3) * 3 + 1, 0, RH - 1) * RW + clamp(Math.floor(c / 3) * 3 + 1, 0, RW - 1); }
  function cellOf(x, y) { return clamp(Math.floor(y / GC), 0, RH - 1) * RW + clamp(Math.floor(x / GC), 0, RW - 1); }
  function buildRouteGrid() {
    RW = Math.ceil(W / GC) + 1; RH = Math.ceil(H / GC) + 1;
    RTXT = new Uint8Array(RW * RH); RJOB = new Uint8Array(RW * RH); RPILE = new Uint16Array(RW * RH);
    const n = RW * RH * 4; rG = new Float32Array(n); rStamp = new Int32Array(n); rCame = new Int32Array(n);
    const mark = (x, y) => { const c = Math.floor(x / GC), r = Math.floor(y / GC); if (c >= 0 && r >= 0 && c < RW && r < RH) RTXT[r * RW + c] = 1; };
    for (let k = 0; k < NS; k++) mark(SX[k], SY[k]);
    // small text blocks as a whole line (spaces included); the big name only where its letters are
    runs.forEach(run => { if (run.big) return; for (let y = run.base - run.asc; y <= run.base + run.desc + 2; y += GC / 2) for (let x = run.x; x <= run.x + run.w + GC / 2; x += GC / 2) mark(x, y); });
    routeCache.clear(); jobMaskVer = -1;
  }
  function refreshJobMask() {
    if (jobMaskVer === routeVer) return;
    jobMaskVer = routeVer; RJOB.fill(0); routeCache.clear();
    for (const j of jobs.values()) {
      const b = j.box; if (!b) continue;
      // a scene's empty space is cheap to cross; only its actual dots are in the way. Otherwise a scene in
      // the one open gap walls it off and every dot detours around the whole page
      for (let r = Math.floor(b.y / GC); r <= Math.floor((b.y + b.h) / GC); r++) for (let c = Math.floor(b.x / GC); c <= Math.floor((b.x + b.w) / GC); c++) if (c >= 0 && r >= 0 && c < RW && r < RH) RJOB[r * RW + c] = 1;
      for (const sl of j.slots) { const c = Math.floor(sl.x / GC), r = Math.floor(sl.y / GC); if (c >= 0 && r >= 0 && c < RW && r < RH) RJOB[r * RW + c] = 2; }
      // a picture's dots move all over its box, so walkers go around the whole thing
      if (j.pic) for (let r = Math.floor(b.y / GC); r <= Math.floor((b.y + b.h) / GC); r++) for (let c = Math.floor(b.x / GC); c <= Math.floor((b.x + b.w) / GC); c++) if (c >= 0 && r >= 0 && c < RW && r < RH) RJOB[r * RW + c] = 2;
    }
  }
  function hPush(k, v) { let i = heapK.length; heapK.push(k); heapV.push(v); while (i > 0) { const q = (i - 1) >> 1; if (heapK[q] <= k) break; heapK[i] = heapK[q]; heapV[i] = heapV[q]; i = q; } heapK[i] = k; heapV[i] = v; }
  function hPop() {
    const top = heapV[0], k = heapK.pop(), v = heapV.pop(), n = heapK.length;
    if (n) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && heapK[c + 1] < heapK[c]) c++; if (heapK[c] >= k) break; heapK[i] = heapK[c]; heapV[i] = heapV[c]; i = c; } heapK[i] = k; heapV[i] = v; }
    return top;
  }
  // A* over grid cells with a turn penalty, so paths are a few long straight runs. The distance guess is
  // weighted (x2): it heads for the goal instead of searching the whole page for the very cheapest way, which
  // is a fraction of the work and still steers well clear of words
  const HW = 2;
  let routeFrame = 0; // ms spent routing this frame: past a budget, dots wait a frame to set off
  function route(c0, c1) {
    refreshJobMask();
    if (c0 === c1) return [];
    const key = c0 * RW * RH + c1, hit = routeCache.get(key); if (hit) return hit;
    const t0 = performance.now();
    rId++; heapK.length = 0; heapV.length = 0;
    const gx = c1 % RW, gy = (c1 / RW) | 0, sx = c0 % RW, sy = (c0 / RW) | 0;
    for (let d = 0; d < 4; d++) { const st = c0 * 4 + d; rStamp[st] = rId; rG[st] = 0; rCame[st] = -1; hPush(HW * (Math.abs(sx - gx) + Math.abs(sy - gy)), st); }
    let goal = -1, iter = 0;
    while (heapK.length && iter++ < 12000) {
      const st = hPop(), cell = st >> 2, d = st & 3;
      if (cell === c1) { goal = st; break; }
      const g = rG[st], cx = cell % RW, cy = (cell / RW) | 0;
      for (let nd = 0; nd < 4; nd++) {
        if ((nd ^ 1) === d) continue;
        const nx = cx + DXS[nd], ny = cy + DYS[nd];
        if (nx < 0 || ny < 0 || nx >= RW || ny >= RH) continue;
        const nc = ny * RW + nx;
        const ng = g + 1 + (nd !== d ? TURN : 0) + (nc === c1 ? 0 : (RTXT[nc] ? C_TEXT : 0) + (RJOB[nc] === 2 ? C_JOB : RJOB[nc] ? C_BOX : 0) + (RPILE[nc] ? C_PILE : 0));
        const ns = nc * 4 + nd;
        if (rStamp[ns] === rId && rG[ns] <= ng) continue;
        rStamp[ns] = rId; rG[ns] = ng; rCame[ns] = st;
        hPush(ng + HW * (Math.abs(nx - gx) + Math.abs(ny - gy)), ns);
      }
    }
    const segs = [];
    if (goal >= 0) {
      const chain = []; for (let st = goal; st >= 0; st = rCame[st]) chain.push(st);
      chain.reverse();
      let cur = -1;
      for (let k = 1; k < chain.length; k++) {
        const d = chain[k] & 3;
        if (d !== cur) { const from = chain[k - 1] >> 2, h = d < 2; segs.push({ h, lane: h ? (((from / RW) | 0) + 0.5) * GC : ((from % RW) + 0.5) * GC }); cur = d; }
      }
    }
    if (routeCache.size > 6000) routeCache.clear();
    routeCache.set(key, segs);
    const ms = performance.now() - t0; stats.routes++; stats.routeMs += ms; routeFrame += ms;
    return segs;
  }
  function pathPoints(sx, sy, tx, ty, segs) {
    const pts = [sx, sy], m = segs.length;
    if (m === 0) { if (Math.abs(sx - tx) > 0.5 && Math.abs(sy - ty) > 0.5) pts.push(tx, sy); pts.push(tx, ty); return pts; }
    // step onto the shared lane first, so every dot from this area walks the same line. Lanes are two-way
    // with traffic keeping right, half a cell off the lattice, so walkers never meet head-on and never
    // walk through dots sitting on the grid.
    const L0 = segs.map(sg => sg.lane), L = L0.slice();
    for (let k = 0; k < m; k++) {
      const a = k === 0 ? (segs[k].h ? sx : sy) : L0[k - 1], b = k === m - 1 ? (segs[k].h ? tx : ty) : L0[k + 1];
      const fwd = b >= a;
      L[k] = L0[k] + (segs[k].h ? (fwd ? P / 2 : -P / 2) : (fwd ? -P / 2 : P / 2));
    }
    if (segs[0].h) pts.push(sx, L[0]); else pts.push(L[0], sy);
    for (let k = 0; k < m - 1; k++) { if (segs[k].h) pts.push(L[k + 1], L[k]); else pts.push(L[k], L[k + 1]); }
    if (segs[m - 1].h) pts.push(tx, L[m - 1]); else pts.push(L[m - 1], ty);
    pts.push(tx, ty);
    return pts;
  }

  /* ----- free dots: piles, recruiting ----- */
  // lattice offsets ordered by a squashed distance, so dots that rest around one anchor form a low mound
  const ROFF = (() => { const a = []; for (let dy = -40; dy <= 40; dy++) for (let dx = -80; dx <= 80; dx++) a.push([dx, dy, dx * dx + 3.2 * dy * dy + (dy < 0 ? 0.6 * -dy : 0)]); a.sort((p, q) => p[2] - q[2]); return a; })();
  // nothing gets built on the depot; it is where the spare dots live
  function inDepot(x, y, w, h) {
    const c0 = clamp(Math.floor(x / P) - 2, 0, OCW - 1), c1 = clamp(Math.ceil((x + w) / P) + 2, 0, OCW - 1), rb = (y + h) / P;
    if (rb < FTOP - 6) return false;
    for (let c = c0; c <= c1; c++) if (FBASE[c] >= 0 && rb > FBASE[c] - FENV[c] - 4) return true;
    return false;
  }
  function inJobBox(x, y, m) { for (const j of jobs.values()) { const b = j.box; if (b && x >= b.x - m && x <= b.x + b.w + m && y >= b.y - m && y <= b.y + b.h + m) return true; } return false; }
  function restCell(ax, ay) {
    const c0 = Math.round(ax / P), r0 = Math.round(ay / P);
    for (const [dx, dy] of ROFF) {
      const c = c0 + dx, r = r0 + dy;
      if (c < 3 || r < 3 || c >= OCW - 3 || r >= OCH - 3) continue;
      const k = r * OCW + c;
      if (RESTBLK[k] || FOCC[k] >= 0 || inJobBox(c * P, r * P, 2 * P)) continue;
      return k;
    }
    return -1;
  }
  let pileDirty = false;
  function pileCell(c) { return cellOf((c % OCW) * P, ((c / OCW) | 0) * P); }
  function setRest(i, c) { FOCC[c] = i; FC[i] = c; RPILE[pileCell(c)]++; pileDirty = true; }
  function unrest(i) { if (LEAVE.size) { LEAVE.delete(i); DCOL.delete(i); } if (FC[i] >= 0) { if (FOCC[FC[i]] === i) { FOCC[FC[i]] = -1; RPILE[pileCell(FC[i])]--; pileDirty = true; } FC[i] = -1; } }
  // a free dot goes and lies down near (ax, ay): on its own pile, or a new one
  function toRest(i, ax, ay, delay, cell) {
    // no depot on this page (an article): a dot with nowhere to be merges into the type, it never loiters
    if (o.noDepot) { const s = nearestSlot(X[i], Y[i]); if (s >= 0) { mergeInto(i, s, delay || 0); return; } }
    unrest(i); unInc(i);
    TK[i] = TK_RES; JOB[i] = -1; JSL[i] = -1;
    const c = cell != null && cell >= 0 ? cell : restCell(ax == null ? X[i] : ax, ay == null ? Y[i] : ay);
    if (c < 0) { MODE[i] = SET; TX[i] = X[i]; TY[i] = Y[i]; return; }
    setRest(i, c); STT[i] = now + (delay || 0); NT[i] = Math.max(NT[i], now + (delay || 0) + rand(300, 900));
    startTravel(i, (c % OCW) * P, ((c / OCW) | 0) * P, delay);
  }
  // the depot is a sand pile: a dot coming home lands on top near the middle and slides down
  function inDepotCell(c) { const cc = c % OCW, r = (c / OCW) | 0; return FBASE[cc] >= 0 && r >= FTOP && r > FBASE[cc] - FDEP[cc]; }
  // where the mounds stand: a few spread along the clear stretches of the bottom, as many as the crowd needs,
  // each no taller than FHT rows (so the dots read as piles of sand, not one volcano)
  function planFloor(keep) {
    const U = []; let deep = [];
    for (let c = 0; c < OCW; c++) if (FBASE[c] >= 0) { U.push(c); deep.push(FDEP[c]); }
    if (!U.length) { ANC = []; FTOP = OCH; return; }
    deep.sort((a, b) => a - b);
    FHT = clamp(Math.round(Math.min(OCH * 0.1, deep[deep.length >> 1] - 6)), 6, 22);
    const crowd = (o.reserveCap || 0) + SPAWNED * 0.8;
    const K = clamp(Math.round(crowd * 1.1 / (2.5 * FHT * FHT)), 1, Math.max(1, Math.floor(U.length / (FHT * 3.2))));
    let cs = keep ? ANC.map(a => a.c).filter(c => c < OCW && FBASE[c] >= 0) : [];
    if (!cs.length) {
      if (K === 1 && o.heapX) { const want = Math.round(W * o.heapX / P); cs.push(U.reduce((b, c) => Math.abs(c - want) < Math.abs(b - want) ? c : b, U[0])); }
      else for (let k = 0; k < K; k++) cs.push(U[clamp(Math.round(U.length * (k + 0.5 + rand(-0.22, 0.22)) / K), 0, U.length - 1)]);
    }
    // a bigger crowd: another mound, on the stretch of floor farthest from the others
    while (cs.length < K) { let b = U[0], bd = -1; for (const c of U) { const d = Math.min(...cs.map(a => Math.abs(a - c))); if (d > bd) { bd = d; b = c; } } cs.push(b); }
    ANC = cs.map(c => ({ c, ht: clamp(Math.min(FHT, FDEP[c] - 4), 3, FHT), inc: 0 })); INC.clear();
    FTOP = Math.max(0, Math.min(...ANC.map(a => FBASE[a.c])) - Math.round(FHT * 1.6) - 4);
    refreshEnv();
  }
  // how high each column's pile may get: the mound profiles, or the pile itself where it's already taller
  function refreshEnv() {
    for (let c = 0; c < OCW; c++) {
      if (FBASE[c] < 0) { FENV[c] = 0; continue; }
      let e = 0; for (const a of ANC) e = Math.max(e, Math.round(a.ht * 0.7 - Math.abs(c - a.c) / 2.5));
      FENV[c] = Math.max(e, FBASE[c] - surfaceRow(c) + 2);
    }
  }
  function colTop(c) { return Math.max(FTOP, FBASE[c] - FDEP[c] + 1); }
  // a dot coming home doesn't book a spot when it sets off (it would hold up dots above a hole for the
  // whole trip). It flies to just above the pile and only on arrival drops onto whatever is really there.
  // a dot heading home picks a mound: nearer ones, and ones with room left, are likelier
  const INC = new Map(); // dot -> the mound it is flying to
  function dropCol(x, i) {
    if (!ANC.length) return clamp(Math.round(x / P), 0, OCW - 1);
    let tot = 0; const ws = ANC.map(a => { const room = Math.max(0.03, 1 - (FBASE[a.c] - surfaceRow(a.c) + (a.inc || 0) / (5 * a.ht)) / a.ht); const w = room * room * Math.exp(-Math.abs(x - a.c * P) / (W * 0.28)) * (underBox(a) ? 0.03 : 1); tot += w; return w; });
    let a = ANC[0], r = Math.random() * tot; for (let k = 0; k < ANC.length; k++) if ((r -= ws[k]) <= 0) { a = ANC[k]; break; }
    if (i != null) { unInc(i); a.inc = (a.inc || 0) + 1; INC.set(i, a); }
    for (let t = 0; t < 6; t++) { const c = a.c + Math.round((Math.random() + Math.random() + Math.random() - 1.5) * a.ht * 0.8); if (c >= 0 && c < OCW && FBASE[c] >= 0) return c; }
    return a.c;
  }
  // a mound with a picture or build sitting over it stops growing until that's gone
  function underBox(a) { for (const j of jobs.values()) { const b = j.box; if (b && a.c * P > b.x - (a.ht * 2.5 + 4) * P && a.c * P < b.x + b.w + (a.ht * 2.5 + 4) * P && b.y + b.h > (FBASE[a.c] - a.ht - 6) * P) return true; } return false; }
  function unInc(i) { const a = INC.get(i); if (a) { a.inc--; INC.delete(i); } }
  function surfaceRow(c) { if (FBASE[c] < 0) return FTOP; let r = colTop(c); while (r < OCH - 1) { const k = (r + 1) * OCW + c; if (RESTBLK[k] || (FOCC[k] >= 0 && MODE[FOCC[k]] === SET)) break; r++; } return r; }
  // pages without a depot (articles): a dot with nowhere to be flies into a letter and merges with that
  // letter's dot the instant it lands exactly on top of it (if it gets there first, the two swap roles)
  function mergeInto(i, s, delay) {
    FREEAT[i] = 0; unrest(i); TK[i] = TK_PARK; JOB[i] = -1; JSL[i] = -1; HOME[i] = -1;
    startTravel(i, SX[s], SY[s], delay, 2.6, true); LAND[i] = 2; MRG[i] = s;
  }
  function nearestSlot(x, y) { let b = -1, bd = 1e18; for (let s = 0; s < NS; s++) { if (SOWN[s] < 0) continue; const d = Math.abs(SX[s] - x) + Math.abs(SY[s] - y); if (d < bd) { bd = d; b = s; } } return b; }
  function goHome(i, delay, fly) {
    if (o.noDepot) { const s = nearestSlot(X[i], Y[i]); if (s >= 0) mergeInto(i, s, delay || 0); else { MODE[i] = SET; TK[i] = TK_PARK; } return; }
    FREEAT[i] = 0; unrest(i); TK[i] = TK_RES; JOB[i] = -1; JSL[i] = -1;
    const c = dropCol(X[i], i), r = Math.max(colTop(c), surfaceRow(c) - 3);
    STT[i] = now + (delay || 0); NT[i] = Math.max(NT[i], now + (delay || 0) + rand(300, 900));
    if (fly) startTravel(i, c * P, r * P, delay, 2.2, true); else startTravel(i, c * P, r * P, delay); LAND[i] = 1;
  }
  function land(i) {
    LAND[i] = 0; unInc(i);
    let c = clamp(Math.round(X[i] / P), 0, OCW - 1);
    let r = clamp(Math.round(Y[i] / P), 0, OCH - 1);
    const k = fall(c, r);
    if (k < 0) { goHome(i, 200); return; }
    setRest(i, k); c = k % OCW; r = (k / OCW) | 0;
    if (Math.abs(r * P - Y[i]) > 0.5 || Math.abs(c * P - X[i]) > 0.5) startTravel(i, c * P, r * P, 0, 1.1, true);
  }
  // fall from (c, r), and roll off whatever it hits like a grain of sand, so even a flood of arrivals keeps a pile shape
  const SLIDE = 0.75;
  function fall(c, r) {
    while (r > 0 && (FOCC[r * OCW + c] >= 0 || RESTBLK[r * OCW + c])) r--;
    const free = (cc, rr) => rr < OCH && cc >= 0 && cc < OCW && !RESTBLK[rr * OCW + cc] && FOCC[rr * OCW + cc] < 0;
    if (!free(c, r)) return -1;
    let went = 0; // once it starts rolling sideways it keeps that way (no dithering on a peak)
    for (let n = 0; n < 400; n++) {
      if (free(c, r + 1)) { r++; continue; }
      const sd = went || (Math.random() < 0.5 ? 1 : -1);
      if (free(c + sd, r + 1) && free(c + sd, r)) { c += sd; r++; continue; }
      if (!went && free(c - sd, r + 1) && free(c - sd, r)) { c -= sd; r++; continue; }
      // gentler than 45°: on a ledge, roll on while the ground two over is lower still (most of the time,
      // so slopes come out around 1 in 2 to 1 in 3, a little uneven, like real sand)
      if (Math.random() < SLIDE) {
        if (free(c + sd, r) && free(c + 2 * sd, r) && free(c + 2 * sd, r + 1)) { c += sd; went = sd; continue; }
        if (!went && free(c - sd, r) && free(c - 2 * sd, r) && free(c - 2 * sd, r + 1)) { c -= sd; went = -sd; continue; }
      }
      break;
    }
    return r * OCW + c;
  }
  function settleDepot() {
    const ds = [];
    for (let r = OCH - 1; r >= FTOP; r--) for (let c = 0; c < OCW; c++) { if (FBASE[c] < 0) continue; const i = FOCC[r * OCW + c]; if (i >= 0 && MODE[i] === SET && TK[i] === TK_RES) ds.push(i); }
    for (const i of ds) {
      const c = FC[i] % OCW, r = (FC[i] / OCW) | 0, side = Math.random() < 0.5 ? 1 : -1;
      for (const dc of [0, side, -side]) {
        const cc = c + dc, rr = r + 1; if (cc < 0 || cc >= OCW || rr >= OCH) continue;
        const k = rr * OCW + cc; if (RESTBLK[k] || FOCC[k] >= 0) continue;
        if (dc && FOCC[r * OCW + cc] >= 0) continue; // can't slide diagonally through a neighbour
        toRest(i, 0, 0, 0, k); SPD[i] = 1.6; DIRECT[i] = 1; break;
      }
      // a grain on top of a ledge slides one over if the ground beyond that is lower (the gentle slope)
      if (FC[i] === r * OCW + c && r > 0 && FOCC[(r - 1) * OCW + c] < 0 && Math.random() < SLIDE * 0.25) {
        const ok = (cc, rr) => cc >= 0 && cc < OCW && rr < OCH && !RESTBLK[rr * OCW + cc] && FOCC[rr * OCW + cc] < 0;
        if (ok(c + side, r) && !ok(c + side, r + 1) && ok(c + 2 * side, r) && ok(c + 2 * side, r + 1)) { toRest(i, 0, 0, 0, r * OCW + c + side); SPD[i] = 1.2; DIRECT[i] = 1; }
      }
    }
  }
  function exposed(i) { const c = FC[i]; return c < OCW || FOCC[c - OCW] < 0; }
  // free dots (resting, or still walking to rest) — rebuilt once per frame, claims remove from it
  let freeList = [], freeStamp = -1;
  function frees() {
    if (freeStamp !== frameN) { freeStamp = frameN; freeList = []; for (let i = 0; i < N; i++) if (TK[i] === TK_RES && MODE[i] !== KNK && !(LEAVE.size && LEAVE.has(i))) freeList.push(i); }
    return freeList;
  }
  // when nothing is free, urgent jobs borrow from less important ones (the lender is left with a hole)
  function steal(job, x, y) {
    let best = -1, bd = 1e18, bj = null, bs = null;
    for (const j of jobs.values()) {
      if (j === job || j.pic || (j.prio || 0) >= (job.prio || 0)) continue;
      for (const sl of j.slots) { const i = sl.dot; if (i < 0 || JOB[i] !== j.id || MODE[i] === KNK || HUE[i] !== job.team) continue; const d = Math.abs(X[i] - x) + Math.abs(Y[i] - y); if (d < bd) { bd = d; best = i; bj = j; bs = sl; } }
    }
    if (best < 0) return -1;
    bs.dot = -1; bs.arrived = false; stats.steals++;
    return best;
  }
  // dots lying inside a new job's box shuffle out of its way (unless the job just recruited them)
  function evict(box) {
    const c0 = Math.floor((box.x - 2 * P) / P), c1 = Math.ceil((box.x + box.w + 2 * P) / P), r0 = Math.floor((box.y - 2 * P) / P), r1 = Math.ceil((box.y + box.h + 2 * P) / P);
    let t = 0;
    for (let r = Math.max(0, r0); r <= Math.min(OCH - 1, r1); r++) for (let c = Math.max(0, c0); c <= Math.min(OCW - 1, c1); c++) {
      const i = FOCC[r * OCW + c]; if (i < 0) continue;
      if (inDepotCell(FOCC[r * OCW + c] >= 0 ? r * OCW + c : 0)) goHome(i, t); else toRest(i, X[i], Y[i], t); t += 25;
    }
  }
  function piles() {
    const seen = new Uint8Array(N), out = [];
    for (let i = 0; i < N; i++) {
      if (seen[i] || TK[i] !== TK_RES || FC[i] < 0 || MODE[i] !== SET) continue;
      const q = [i], dots = []; seen[i] = 1; let sx = 0, sy = 0;
      while (q.length) {
        const a = q.pop(); dots.push(a); sx += X[a]; sy += Y[a];
        const c = FC[a] % OCW, r = (FC[a] / OCW) | 0;
        for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
          const cc = c + dx, rr = r + dy; if (cc < 0 || rr < 0 || cc >= OCW || rr >= OCH) continue;
          const b = FOCC[rr * OCW + cc]; if (b >= 0 && !seen[b] && MODE[b] === SET && TK[b] === TK_RES) { seen[b] = 1; q.push(b); }
        }
      }
      out.push({ dots, x: sx / dots.length, y: sy / dots.length });
    }
    return out;
  }
  function promised(team) { let n = 0; for (const j of jobs.values()) if (j.team === team) for (const sl of j.slots) if (sl.dot < 0) n++; return n; }
  function freeCount(team) { let n = 0; for (let i = 0; i < N; i++) if (TK[i] === TK_RES && (team === undefined || HUE[i] === team)) n++; return n; }

  /* ----- dot minds ----- */
  // jobs don't hand out work. A job just says which spot it wants filled next and how fast it can take
  // workers; each free dot, on its own clock, looks around and decides whether to go.
  function openSlot(j) {
    if (j._of === frameN) return j._os;
    j._of = frameN; j._os = null;
    if (j.released || now < j.nextClaim) return null;
    let out = 0, first = null;
    for (const s of j.slots) { if (s.dot < 0) { if (!first) first = s; } else if (!s.arrived) out++; }
    if (out < j.window) j._os = first;
    return j._os;
  }
  function assign(j, s, i) {
    unInc(i);
    unrest(i); FREEAT[i] = 0;
    s.dot = i; s.arrived = false; JOB[i] = j.id; JSL[i] = j.slots.indexOf(s); TK[i] = TK_JOB;
    if (MODE[i] === KNK) KT[i] = Math.min(KT[i], now + 150); else startTravel(i, s.x, s.y, 0, j.speed);
    j.nextClaim = now + j.gap; j.lastClaim = now; j._of = -1;
  }
  function think(i) {
    NT[i] = now + rand(220, 620);
    if (MODE[i] === KNK) return;
    const lv = LEAVE.get(i);
    if (lv != null) { if (MODE[i] !== SET || now < lv) return; LEAVE.delete(i); DCOL.delete(i); goHome(i); return; }
    const resting = MODE[i] === SET && FC[i] >= 0;
    // buried in a pile: usually stuck, but a dot that's wanted can wriggle out (the sand above falls in)
    const buried = resting && !exposed(i);
    if (buried && Math.random() < 0.6) return;
    // 1) is anything nearby asking for a dot like me? Closer dots answer sooner; a job that has waited a
    //    while is heard from further away.
    // Of everything it hears, the dot picks one at random, weighted by how appealing each is
    // (so no job starves just because it asked later).
    let bj = null, bs = null, tot = 0, bp = 0;
    for (const j of jobs.values()) {
      if (j.team !== HUE[i] && !(j.team === ANY && picTeamOk(HUE[i]))) continue;
      const s = openSlot(j); if (!s) continue;
      const d = Math.abs(X[i] - s.x) + Math.abs(Y[i] - s.y);
      // each job keeps a rolling sense of how close its nearest candidates are; a dot judges itself
      // against that, so when everyone is far the nearest of them still goes, and a near dot always does
      if (now > (j.dRoll || 0)) { j.dNear = j.dMin < 1e8 ? j.dMin : d; j.dMin = 1e9; j.dRoll = now + 500; }
      if (d < j.dMin) j.dMin = d;
      const p = Math.exp(-Math.max(0, d - j.dNear) / (j.reach + (now - j.lastClaim) * 0.25));
      const sc = p * (1 + j.prio);
      tot += sc; if (Math.random() * tot < sc) { bj = j; bs = s; bp = p; }
    }
    if (bj && Math.random() < Math.max(bp, 0.05)) { assign(bj, bs, i); return; }
    // 2) ink dots on the depot sometimes go and take a turn in the big name, just for fun
    if (HUE[i] < 0 && resting && reliefs.length && inDepotCell(FC[i]) && Math.random() < 0.3) {
      const sl = reliefs.shift();
      if (SIN[sl] === -2) { unrest(i); HOME[i] = sl; SIN[sl] = i; TK[i] = TK_TEXT; startTravel(i, SX[sl], SY[sl], 0, 1.1); return; }
    }
    // 3) a pile left where something ended drifts home, one dot at a time
    //    loose dots don't pile up: they mill about in little hops, drifting toward home, then go home
    if (resting && !inDepotCell(FC[i])) {
      if (!FREEAT[i]) FREEAT[i] = now;
      if (now - FREEAT[i] > 500 + (i % 9) * 140) { FREEAT[i] = 0; goHome(i); }
      else if (Math.random() < 0.2) hop(i);
    } else if (MODE[i] === SET && FC[i] < 0) goHome(i);
  }
  function hop(i) {
    const c0 = FC[i] % OCW, r0 = (FC[i] / OCW) | 0, bx = Math.sign(dropCol(c0 * P) - c0), by = Math.sign(OCH - 6 - r0);
    for (let t = 0; t < 6; t++) {
      const c = c0 + Math.round(rand(-4, 4)) + bx * 2, r = r0 + Math.round(rand(-3, 3)) + by;
      if (c < 3 || r < 3 || c >= OCW - 3 || r >= OCH - 3) continue;
      const k = r * OCW + c;
      if (RESTBLK[k] || FOCC[k] >= 0 || inDepotCell(k) || inJobBox(c * P, r * P, 2 * P)) continue;
      const f = FREEAT[i]; toRest(i, 0, 0, rand(0, 150), k); FREEAT[i] = f; SPD[i] = 0.55; return;
    }
  }
  function retarget(i, delay, ax, ay) {
    // where does this dot belong right now?
    const j = JOB[i] >= 0 ? jobs.get(JOB[i]) : null;
    if (j && !j.released) { const s = j.slots[JSL[i]]; TK[i] = TK_JOB; startTravel(i, s.x, s.y, delay, j.speed); return; }
    JOB[i] = -1; JSL[i] = -1;
    if (HOME[i] >= 0) { TK[i] = TK_TEXT; startTravel(i, SX[HOME[i]], SY[HOME[i]], delay); return; }
    toRest(i, ax, ay, delay);
  }
  function arrive(i) {
    MODE[i] = SET; X[i] = TX[i]; Y[i] = TY[i];
    if (LAND[i] === 2) {
      LAND[i] = 0; const s = MRG[i]; MRG[i] = -1;
      if (s >= 0 && s < NS && SX[s] === X[i] && SY[s] === Y[i]) {
        const d = SOWN[s];
        const take = () => { HOME[i] = s; SOWN[s] = i; SIN[s] = -1; TK[i] = TK_TEXT; };
        if (d < 0) { take(); return; }
        // the letter's own dot is still on its way: this one takes its place, and that one merges when it lands
        if (d !== i && MODE[d] === TRV && HOME[d] === s && TX[d] === SX[s] && TY[d] === SY[s]) { take(); HOME[d] = -1; TK[d] = TK_PARK; LAND[d] = 2; MRG[d] = s; return; }
      }
      HIDE[i] = 1; TK[i] = TK_PARK; return;
    }
    if (LAND[i] && TK[i] === TK_RES) { land(i); return; }
    if (TK[i] === TK_TEXT) {
      const s = HOME[i];
      if (s >= 0 && SIN[s] === i) {
        const old = SOWN[s]; SOWN[s] = i; SIN[s] = -1; stats.swaps++;
        if (old >= 0 && old !== i) { HOME[old] = -1; if (MODE[old] === SET && TK[old] === TK_TEXT) goHome(old, rand(60, 260)); }
      }
    } else if (TK[i] === TK_JOB) {
      const j = jobs.get(JOB[i]); if (j) j.slots[JSL[i]].arrived = true;
    }
  }

  /* ----- jobs: builds, highlights, bubbles ----- */
  // where should the next thing go? Blur the page: words, builds, pictures and piles all have weight, and
  // the next one goes where the page is lightest, so the page stays balanced. Spots used lately weigh a
  // little extra, so things move around instead of always taking the same hole.
  const recentSpots = [];
  let wMap = null, wAt = -1e9;
  function weightMap() {
    if (wMap && now - wAt < 400) return wMap;
    const g = 2 * P, cw = Math.ceil(W / g) + 1, ch = Math.ceil(H / g) + 1, M = new Float32Array(cw * ch);
    const add = (x, y, w, h, v) => { const c0 = clamp(Math.floor(x / g), 0, cw - 1), c1 = clamp(Math.ceil((x + w) / g), 0, cw - 1), r0 = clamp(Math.floor(y / g), 0, ch - 1), r1 = clamp(Math.ceil((y + h) / g), 0, ch - 1); for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) M[r * cw + c] += v; };
    for (const run of runs) add(run.x, run.base - run.asc, run.w, run.asc + run.desc, run.big ? 1 : 0.8);
    for (const j of jobs.values()) if (j.box) add(j.box.x, j.box.y, j.box.w, j.box.h, 1);
    for (let i = 0; i < N; i++) if (!HIDE[i] && TK[i] === TK_RES) { const c = clamp((X[i] / g) | 0, 0, cw - 1), r = clamp((Y[i] / g) | 0, 0, ch - 1); M[r * cw + c] += 0.22; }
    for (let k = 0; k < cw * ch; k++) M[k] = Math.min(M[k], 1.2);
    // three box blurs ~ a gaussian; off the page counts as a little weight, so things don't hug the edges
    const R = Math.max(2, Math.round(Math.min(W, H) * 0.07 / g)), EDGE = 0.3, T = new Float32Array(cw * ch);
    const blur = (src, dst, n, stride, lines, lstride) => { for (let l = 0; l < lines; l++) { const b0 = l * lstride; let acc = EDGE * R; for (let k = 0; k <= R; k++) acc += k < n ? src[b0 + k * stride] : EDGE; for (let k = 0; k < n; k++) { dst[b0 + k * stride] = acc / (2 * R + 1); const out = k - R, inn = k + R + 1; acc += (inn < n ? src[b0 + inn * stride] : EDGE) - (out >= 0 ? src[b0 + out * stride] : EDGE); } } };
    for (let pass = 0; pass < 3; pass++) { blur(M, T, cw, 1, ch, cw); blur(T, M, ch, cw, cw, 1); }
    const S = new Float64Array((cw + 1) * (ch + 1));
    for (let r = 0; r < ch; r++) { let row = 0; for (let c = 0; c < cw; c++) { row += M[r * cw + c]; S[(r + 1) * (cw + 1) + c + 1] = S[r * (cw + 1) + c + 1] + row; } }
    wAt = now; return (wMap = { g, cw, ch, S });
  }
  function boxWeight(m, x, y, w, h) {
    const c0 = clamp(Math.floor(x / m.g), 0, m.cw), c1 = clamp(Math.ceil((x + w) / m.g), c0 + 1, m.cw), r0 = clamp(Math.floor(y / m.g), 0, m.ch), r1 = clamp(Math.ceil((y + h) / m.g), r0 + 1, m.ch), K = m.cw + 1;
    return (m.S[r1 * K + c1] - m.S[r0 * K + c1] - m.S[r1 * K + c0] + m.S[r0 * K + c0]) / ((c1 - c0) * (r1 - r0));
  }
  function openSpot(wPx, hPx) {
    // a big box doesn't need trying at every other cell: the step grows with it (a tenth of its short side)
    const m = weightMap(), step = Math.max(2, Math.round(Math.min(wPx, hPx) / P / 10)) * P, sig = Math.min(W, H) * 0.3, cand = [];
    for (let y = 3 * P; y + hPx < H - 3 * P; y += step) for (let x = 3 * P; x + wPx < W - 3 * P; x += step) {
      if (!fits(x, y, wPx, hPx, 2)) continue;
      const cx = x + wPx / 2, cy = y + hPx / 2;
      let sc = boxWeight(m, x, y, wPx, hPx);
      recentSpots.forEach(([rx, ry], k) => { sc += 0.18 * (k + 1) / recentSpots.length * Math.exp(-((cx - rx) ** 2 + (cy - ry) ** 2) / (2 * sig * sig)); });
      cand.push([x, y, sc]);
    }
    if (!cand.length) return null;
    cand.sort((a, b) => a[2] - b[2]);
    // among the lightest few, any will do
    const best = cand[0][2], ok = cand.filter(c => c[2] <= best + 0.025).slice(0, 40);
    const c = pick(ok); return [Math.round(c[0] / P) * P, Math.round(c[1] / P) * P];
  }
  function noteSpot(b) { recentSpots.push([b.x + b.w / 2, b.y + b.h / 2]); if (recentSpots.length > 4) recentSpots.shift(); wAt = -1e9; }
  // reading pages: the colored dots keep to open space in the header band (they never sit on the prose)
  function bandSpot() {
    for (let k = 0; k < 40; k++) {
      const x = rand(40, W - 40), y = rand(14, o.band - 10), c = Math.round(x / P), r = Math.round(y / P);
      if (c >= 0 && r >= 0 && c < OCW && r < OCH && !RESTBLK[r * OCW + c]) return [x, y];
    }
    return null;
  }
  function findSpace(wPx, hPx, tries) {
    const pad = 2;
    for (let t = 0; t < (tries || 70); t++) {
      const x = Math.round(rand(3 * P, W - wPx - 3 * P) / P) * P, y = Math.round(rand(3 * P, H - hPx - 4 * P) / P) * P;
      if (fits(x, y, wPx, hPx, pad)) return [x, y];
    }
    return null;
  }
  function fits(x, y, wPx, hPx, pad) {
    const c0 = Math.floor(x / P) - pad, c1 = Math.ceil((x + wPx) / P) + pad, r0 = Math.floor(y / P) - pad, r1 = Math.ceil((y + hPx) / P) + pad;
    if (c0 < 0 || r0 < 0 || c1 >= OCW || r1 >= OCH) return false;
    const K = OCW + 1; if (OCCSAT[(r1 + 1) * K + c1 + 1] - OCCSAT[r0 * K + c1 + 1] - OCCSAT[(r1 + 1) * K + c0] + OCCSAT[r0 * K + c0]) return false;
    for (const j of jobs.values()) {
      const b = j.box; if (!b) continue;
      const m = 3 * P;
      if (x < b.x + b.w + m && x + wPx > b.x - m && y < b.y + b.h + m && y + hPx > b.y - m) return false;
    }
    if (BOOK) { const b = BOOK.box, m = 3 * P; if (x < b.x + b.w + m && x + wPx > b.x - m && y < b.y + b.h + m && y + hPx > b.y - m) return false; }
    // a picture that just ended still lies there, its dots leaving one by one: nothing new goes on top of it
    for (let k = LINGER.length - 1; k >= 0; k--) { const b = LINGER[k]; if (now > b.until) { LINGER.splice(k, 1); continue; } if (x < b.x + b.w + 2 * P && x + wPx > b.x - 2 * P && y < b.y + b.h + 2 * P && y + hPx > b.y - 2 * P) return false; }
    for (const c of colored) if (c.state === 'lead' && Math.abs(c.x - x - wPx / 2) < wPx && Math.abs(c.y - y - hPx / 2) < hPx) return false;
    if (inDepot(x, y, wPx, hPx)) return false;
    return true;
  }
  function shapeSlots(shape, x, y, order) {
    const s = shape.cells.map(([cx, cy]) => ({ x: x + cx * P, y: y + cy * P, dot: -1, arrived: false }));
    if (order === 'up') s.sort((a, b) => (b.y - a.y) * 10 + (a.x - b.x));
    else if (order === 'ltr') s.sort((a, b) => (a.x - b.x) * 10 + (a.y - b.y));
    return s;
  }
  function staff(job, slots, sources, stagger) {
    let t = 0;
    for (let k = 0; k < slots.length; k++) {
      const s = slots[k]; if (s.dot >= 0) continue;
      let i = -1;
      while (sources && sources.length && i < 0) { const c = sources.shift(); if (JOB[c] < 0 || JOB[c] === job.id) i = c; }
      if (i < 0) break;
      const idx = job.slots.indexOf(s);
      unrest(i); s.dot = i; JOB[i] = job.id; JSL[i] = idx; TK[i] = TK_JOB;
      if (MODE[i] === KNK) { KT[i] = Math.min(KT[i], now + 120 + t * 0.4); }
      else startTravel(i, s.x, s.y, t, job.speed);
      t += stagger;
    }
  }
  function release(job, order) {
    job.released = true;
    stats.relLog.push({ kind: job.kind, fill: +jobFill(job).toFixed(2), age: Math.round(now - job.t0), unstaffed: job.slots.filter(s => s.dot < 0).length, doneAt: job.doneAt, n: job.slots.length });
    if (stats.relLog.length > 200) stats.relLog.shift();
    const sl = job.slots.slice();
    if (order === 'down') sl.sort((a, b) => (b.y - a.y) * 10 + (a.x - b.x));
    jobs.delete(job.id); routeVer++;
    // the thing slumps into a pile right where it stood (bottom rows lie down first)
    const b = job.box, ax = b ? b.x + b.w / 2 : null, ay = b ? b.y + b.h - P : null;
    let t = 0;
    for (const s of sl) {
      const i = s.dot; if (i < 0 || JOB[i] !== job.id) continue;
      JOB[i] = -1; JSL[i] = -1;
      if (MODE[i] === KNK) continue; // will retarget when it settles
      retarget(i, t, ax == null ? null : ax + rand(-b.w / 2 - 2 * P, b.w / 2 + 2 * P), ay == null ? null : ay + rand(-P, 3 * P)); t += job.relStagger || 10;
    }
  }
  function morph(job, shape) {
    // keep dots that can move to a new cell, send extras home, recruit the shortfall
    const ns = shapeSlots(shape, job.box.x + (job.frames ? frameOff(job, shape) : 0), job.box.y, 'up');
    const old = job.slots.filter(s => s.dot >= 0 && JOB[s.dot] === job.id);
    const used = new Set();
    ns.forEach((n, k) => {
      let best = -1, bd = 1e9;
      old.forEach((s, m) => { if (used.has(m)) return; const d = Math.abs(s.x - n.x) + Math.abs(s.y - n.y); if (d < bd) { bd = d; best = m; } });
      if (best >= 0) { used.add(best); n.dot = old[best].dot; }
    });
    job.slots = ns;
    ns.forEach((n, k) => { if (n.dot >= 0) { JSL[n.dot] = k; n.arrived = false; if (MODE[n.dot] !== KNK) startTravel(n.dot, n.x, n.y, rand(0, 260)); } });
    old.forEach((s, m) => { if (!used.has(m)) { const i = s.dot; JOB[i] = -1; JSL[i] = -1; if (MODE[i] !== KNK) retarget(i, rand(0, 300), job.box.x + job.box.w + 3 * P, job.box.y + job.box.h); } });
    job.box.w = Math.max(job.box.w, shape.w * P); job.box.h = Math.max(job.box.h, shape.h * P); routeVer++;
    job._of = -1; evict(job.box);
  }
  function newJob(kind, extra) { routeVer++; const j = Object.assign({ id: jobId++, kind, slots: [], t0: now, released: false, team: -1, prio: 0, window: 6, gap: 150, reach: 220, nextClaim: now + 120, lastClaim: now, _of: -1, shown: 0, restaff: now + 900 }, extra); jobs.set(j.id, j); if (j.box) evict(j.box); return j; }
  function jobFill(j) { let a = 0; for (const s of j.slots) if (s.dot >= 0 && s.arrived && MODE[s.dot] === SET) a++; return j.slots.length ? a / j.slots.length : 1; }

  const ALL = SCENES;
  const recentScenes = [];
  function pickScene(idle) {
    const c = ALL.map((sc, k) => ({ sc, k, w: (o.scenes && !o.scenes.includes(sc.id) ? 0 : 1) * (idle && sc.idle ? sc.idle : sc.w) * (recentScenes.includes(k) ? 0.1 : 1) })).filter(c => c.w > 0);
    if (!c.length) return null;
    let r = Math.random() * c.reduce((a, b) => a + b.w, 0);
    for (const x of c) if ((r -= x.w) <= 0) return x;
    return c[c.length - 1];
  }
  function startBuild(leader, forceK) {
    const idle = !ptr.in || now - ptr.last > 15000;
    const pk = forceK != null ? { sc: ALL[forceK], k: forceK } : pickScene(idle); if (!pk) return null;
    const { sc, k } = pk, frames = sc.f(); if (!frames.length) return null;
    const w = Math.max(...frames.map(f => f.s.w)) * P, h = Math.max(...frames.map(f => f.s.h)) * P;
    if (w > W - 8 * P) return null;
    const need = Math.max(...frames.map(f => f.s.cells.length));
    let team = leader ? leader.k : -1;
    if (!leader && sc.hue != null && freeCount(sc.hue) - promised(sc.hue) >= need + 8) team = sc.hue;
    // plan with what's actually free: dots already promised to unfinished jobs don't count, and the depot keeps a cushion
    if (freeCount(team) - promised(team) < need + (team < 0 ? o.reserveCap * 0.3 : 4)) return null;
    const at = openSpot(w, h) || findSpace(w, h);
    if (!at) return null;
    recentScenes.push(k); if (recentScenes.length > 4) recentScenes.shift(); noteSpot({ x: at[0], y: at[1], w, h });
    const j = newJob('build', { scene: sc.id, box: { x: at[0], y: at[1], w, h }, frames, fi: 0, team, prio: 0, window: 40, gap: rand(22, 38), reach: 320, maxAge: 25000 + 9000 * frames.length, relStagger: 40 });
    if (leader) { j.leader = leader; leader.state = 'lead'; leader.job = j.id; leader.tx = at[0] + w / 2; leader.ty = at[1] - 2 * P; }
    j.slots = shapeSlots(frames[0].s, at[0] + frameOff(j, frames[0].s), at[1], 'up');
    stats.builds++;
    return j;
  }
  // each frame sits centred in the scene's box, top-aligned
  function frameOff(j, shape) { return Math.round((j.box.w - shape.w * P) / 2 / P) * P; }
  function toFrame(j, k) { j.fi = k; j.shown = 0; j.lastClaim = now; morph(j, j.frames[k].s); }
  function ptrIn(b, x, y, m) { return x > b.x - m && x < b.x + b.w + m && y > b.y - m && y < b.y + b.h + m; }
  function ptrNear(b, m) { return ptr.in && now - ptr.last < 700 && ptr.x > b.x - m && ptr.x < b.x + b.w + m && ptr.y > b.y - m && ptr.y < b.y + b.h + m; }
  function labelFor(run) { return run.label || (run.href ? 'READ →' : 'NEW!'); }
  function requestHighlight(run, urgent) {
    for (const j of jobs.values()) if (j.kind === 'hl' && j.run === run) { j.life = Math.max(j.life, j.shown + 2600); return; }
    let c = null, bd = 1e9;
    for (const k of colored) {
      if (!urgent && k.state !== 'wander') continue;
      const d = Math.hypot(k.x - run.x, k.y - run.base) + (k.state === 'wander' ? 0 : 600);
      if (d < bd) { bd = d; c = k; }
    }
    if (!c) return;
    // the pen moves on, but whatever it started keeps building and finishes on its own
    if (c.job >= 0 && jobs.get(c.job)) { const oj = jobs.get(c.job); if (oj.leader === c) oj.leader = null; }
    c.job = -1;
    // label position: right of the text, else above-right, else left, else below; if nothing fits, drop the arrow, then the label
    let lineEnd = run.x + run.w;
    for (const r of runs) if (!r.big && Math.abs(r.base - run.base) < 2 && r.x >= run.x && r.x - lineEnd < 40) lineEnd = Math.max(lineEnd, r.x + r.w);
    let lab = null, at = null, lw = 0, lh = 0;
    // the arrow points back at the link from wherever the label ends up; if nothing fits, drop the arrow
    const word = labelFor(run).replace(/\s*[→←↑↓]\s*/g, '').trim();
    for (const withArrow of [true, false]) {
      const opts = [['right', '← '], ['end', '← '], ['above', ' ↓'], ['left', ' →'], ['below', '↑ ']];
      for (const [where, ar] of opts) {
        const txt = withArrow ? (ar[0] === ' ' ? word + ar : ar + word) : word;
        const sh = textShape(txt), w = sh.w * P, h = sh.h * P;
        const midY = run.base - run.asc / 2 - h / 2;
        const x = where === 'right' ? run.x + run.w + 3 * P : where === 'end' ? lineEnd + 3 * P : where === 'above' ? run.x + run.w - w : where === 'left' ? run.x - w - 3 * P : run.x;
        const y = where === 'above' ? run.base - run.asc - h - 3 * P : where === 'below' ? run.base + run.desc + 3 * P : midY;
        const xx = Math.round(x / P) * P, yy = Math.round(y / P) * P;
        if (xx > 2 * P && xx + w < W - 2 * P && yy > 2 * P && yy + h < H - 3 * P && labelFree(xx, yy, w, h, run)) { at = [xx, yy]; lab = sh; lw = w; lh = h; break; }
      }
      if (at) break;
    }
    // a pen only asks for as many dots as its team has free: drop the label first, then thin the line
    const ulN = Math.floor((run.x + run.w - Math.ceil(run.x / P) * P) / P) + 1, avail = freeCount(c.k);
    if (lab && ulN + lab.cells.length > avail) { lab = null; at = null; }
    const sparse = ulN > avail;
    const j = newJob('hl', { run, colored: c, team: c.k, window: urgent ? 50 : 30, gap: urgent ? 18 : 36, reach: urgent ? 900 : 420, prio: urgent ? 2 : 1, life: urgent ? 2600 : 3200, maxAge: 22000, speed: urgent ? 2.2 : 1.3, box: at ? { x: at[0], y: at[1], w: lw, h: lh } : { x: run.x, y: run.base, w: run.w, h: P }, relStagger: 30 });
    const slots = [];
    const ulY = Math.round((run.base + Math.max(4, run.desc + 2)) / P) * P;
    const x0 = Math.ceil(run.x / P) * P, x1 = run.x + run.w;
    if (V.colored === 'bracket') {
      const top = Math.floor((run.base - run.asc - 4) / P) * P, bot = ulY, l = x0 - 2 * P, r = Math.ceil(x1 / P) * P + P;
      for (let y = top; y <= bot; y += P) { slots.push({ x: l, y }); slots.push({ x: r, y }); }
      [[l + P, top], [l + P, bot], [r - P, top], [r - P, bot]].forEach(([x, y]) => slots.push({ x, y }));
    } else if (V.colored === 'marker') {
      const top = Math.round((run.base - run.asc * 0.75) / P) * P;
      for (let y = top; y <= run.base + P * 0.5; y += P) for (let x = x0 - P; x <= x1 + P / 2; x += P) slots.push({ x: x + P / 2, y: y - P / 2, band: 1 });
    } else {
      for (let x = x0; x <= x1; x += sparse ? 2 * P : P) slots.push({ x, y: ulY });
    }
    slots.sort((a, b) => a.x - b.x);
    if (lab) shapeSlots(lab, at[0], at[1], 'ltr').forEach(s => slots.push(s));
    j.slots = slots.map(s => ({ x: s.x, y: s.y, dot: -1, arrived: false, band: s.band }));
    c.state = 'hl'; c.job = j.id; c.sweep = { x0: x0 - P, x1: x1 + P, y: ulY, t0: now + 200, dur: Math.max(700, run.w * 3.2) };
    stats.highlights++;
  }
  function labelFree(x, y, w, h, run) {
    for (const r of runs) { if (r === run) continue; if (x < r.x + r.w + 2 * P && x + w > r.x - 2 * P && y < r.base + r.desc + 2 * P && y + h > r.base - r.asc - 2 * P) return false; }
    for (const j of jobs.values()) { const b = j.box; if (b && x < b.x + b.w + 2 * P && x + w > b.x - 2 * P && y < b.y + b.h + 2 * P && y + h > b.y - 2 * P) return false; }
    if (inDepot(x, y, w, h)) return false;
    return true;
  }

  function startBubble(cx, cy, pool, angry) {
    const word = angry ? pick(RAGE) : pick(GRIPES);
    if (V.bubble === 'crisp') { newJob('crispbubble', { word, x: cx, y: cy - 30, until: now + 1700, slots: [] }); return; }
    // the word is drawn at 2x (each letter-cell is a 2x2 block of the same dots) so it reads at a glance
    const t0 = textShape(word), t = { cells: [], w: t0.w * 2, h: 10 };
    t0.cells.forEach(([x, y]) => { t.cells.push([x * 2, y * 2], [x * 2 + 1, y * 2], [x * 2, y * 2 + 1], [x * 2 + 1, y * 2 + 1]); });
    let cells; const w = t.w + 4, h = t.h + 4;
    if (V.bubble === 'box') {
      cells = t.cells.map(([x, y]) => [x + 2, y + 2]);
      for (let x = 1; x < w - 1; x++) { cells.push([x, 0]); if (x !== 3 && x !== 4) cells.push([x, h - 1]); }
      for (let y = 1; y < h - 1; y++) { cells.push([0, y]); cells.push([w - 1, y]); }
      cells.push([3, h], [2, h + 1], [1, h + 2]);
    } else if (V.bubble === 'shout') {
      cells = t.cells.map(([x, y]) => [x + 2, y + 2]);
      [[0, 0], [-1, -1], [w - 1, 0], [w, -1], [0, h - 1], [-1, h], [w - 1, h - 1], [w, h], [Math.floor(w / 2), -1], [Math.floor(w / 2), -2], [-2, Math.floor(h / 2)], [w + 1, Math.floor(h / 2)]].forEach(c => cells.push(c));
    } else cells = t.cells.map(([x, y]) => [x + 2, y + 2]);
    const shape = { cells, w: w + 2, h: h + 3 };
    const bw = shape.w * P, bh = shape.h * P;
    let x = Math.round(clamp(cx - P * 2, 2 * P, W - bw - 2 * P) / P) * P, y = Math.round(clamp(cy - bh - 4 * P, 2 * P, H - bh - 3 * P) / P) * P;
    // only in empty space near the fuss, so the gripe is readable and never sits on anything
    let ok = false;
    for (let t = 0; t < 60; t++) {
      const r = 40 + t * 6, a = rand(0, TAU);
      const xx = Math.round(clamp(cx + Math.cos(a) * r - bw / 2, 2 * P, W - bw - 2 * P) / P) * P, yy = Math.round(clamp(cy + Math.sin(a) * r * 0.7 - bh / 2, 2 * P, H - bh - 3 * P) / P) * P;
      if (fits(xx, yy, bw, bh, 1)) { x = xx; y = yy; ok = true; break; }
    }
    if (!ok) return;
    stats.bubbles++;
    const j = newJob('bubble', { box: { x, y, w: bw, h: bh }, prio: 2, window: 60, gap: 6, reach: 260, life: 1500, maxAge: 9000, relStagger: 4, speed: 2.4 });
    j.slots = shapeSlots(shape, x, y, null);
    // the gripe is made by the dots that just got hurt, plus any loose ones lying around nearby
    const ps = new Set(pool);
    for (let i = 0; i < N && ps.size < j.slots.length * 1.2; i++) if (STRAY[i] && JOB[i] < 0 && Math.abs(X[i] - x) < 320 && Math.abs(Y[i] - y) < 240) ps.add(i);
    const src = [...ps].filter(i => JOB[i] < 0 && HUE[i] < 0).sort((a, b) => Math.hypot(X[a] - x, Y[a] - y) - Math.hypot(X[b] - x, Y[b] - y));
    staff(j, j.slots, src, 3);
  }

  /* ----- pointer ----- */
  function local(e) { const r = root.getBoundingClientRect(); return [e.clientX - r.left, (e.clientY - r.top) / STRETCH]; }
  root.addEventListener('pointermove', e => { const [x, y] = local(e); ptr.x = x; ptr.y = y; ptr.in = true; ptr.last = now; ptr.demo = false; demoBusyUntil = now + 5000; });
  root.addEventListener('pointerleave', () => { ptr.in = false; ptr.px = null; });
  // clicking empty space makes dots (the one place they are ever created); holding pours them
  const pour = { on: false, t: 0 };
  root.addEventListener('pointerdown', e => {
    const [x, y] = local(e); ptr.x = x; ptr.y = y; ptr.in = true;
    if (e.target && e.target.closest && e.target.closest('a')) return;
    // a click on a scene that's waiting for you answers it instead of making dots
    for (const j of jobs.values()) if (j.frames && j.frames[j.fi].click != null && ptrIn(j.box, x, y, 3 * P)) { toFrame(j, j.frames[j.fi].click); return; }
    if (o.noDepot) return;
    spawn(x, y, 22, 1); pour.on = true; pour.t = now + 260;
  });
  root.addEventListener('pointerup', () => { pour.on = false; });
  root.addEventListener('pointerleave', () => { pour.on = false; });
  // there's no cap on dots: when the arrays fill up they double
  function grow() {
    const nc = CAP * 2, g = (a, fill) => { const b = new a.constructor(nc); if (fill != null) b.fill(fill); b.set(a); return b; };
    X = g(X); Y = g(Y); VX = g(VX); VY = g(VY); SXo = g(SXo); SYo = g(SYo); TX = g(TX); TY = g(TY); T0 = g(T0); DUR = g(DUR); MODE = g(MODE); TK = g(TK);
    HOME = g(HOME, -1); FC = g(FC, -1); JOB = g(JOB, -1); JSL = g(JSL, -1); HUE = g(HUE, -1); NT = g(NT); WAIT = g(WAIT); HDX = g(HDX); HDY = g(HDY); SOX = g(SOX); SOY = g(SOY); PRESS = g(PRESS); PDX = g(PDX); PDY = g(PDY);
    KT = g(KT); LX = g(LX); LY = g(LY); STRAY = g(STRAY); STT = g(STT); SPD = g(SPD); DIRECT = g(DIRECT); FREEAT = g(FREEAT); LAND = g(LAND); HIDE = g(HIDE); MRG = g(MRG, -1);
    for (let k = CAP; k < nc; k++) { PTS.push(null); PCUM.push(null); }
    CAP = nc;
  }
  function spawn(x, y, n, burst) {
    for (let k = 0; k < n; k++) {
      if (N >= CAP) grow();
      const i = N++, a = rand(0, TAU), sp = burst * rand(0.12, 0.42);
      X[i] = LX[i] = x + rand(-2, 2); Y[i] = LY[i] = y + rand(-2, 2); VX[i] = Math.cos(a) * sp; VY[i] = Math.sin(a) * sp - burst * 0.08;
      MODE[i] = KNK; KT[i] = now + rand(450, 1000); TK[i] = TK_RES; HOME[i] = -1; FC[i] = -1; JOB[i] = -1; JSL[i] = -1;
      HUE[i] = Math.random() < 0.22 ? (Math.random() * o.colored) | 0 : -1; NT[i] = now + rand(1200, 2600); WAIT[i] = 0;
      PRESS[i] = 0; STRAY[i] = 0; PTS[i] = null; DIRECT[i] = 0; SPD[i] = 1; FREEAT[i] = 0;
    }
    SPAWNED += n; stats.spawned = SPAWNED;
    // a bigger crowd gets another mound
    if (!o.noDepot) planFloor(true);
  }

  function applyHand(dt) {
    if (!ptr.in) { ptr.px = null; ptr.speed *= 0.8; return; }
    const x0 = ptr.px == null ? ptr.x : ptr.px, y0 = ptr.py == null ? ptr.y : ptr.py, x1 = ptr.x, y1 = ptr.y;
    const segL = Math.hypot(x1 - x0, y1 - y0);
    const inst = segL / Math.max(dt, 8);
    ptr.speed += (inst - ptr.speed) * 0.5;
    ptr.px = x1; ptr.py = y1;
    const Rp = o.pressR, Rk = o.knockR, fast = ptr.speed > o.fastSpeed && segL > 2;
    const mvx = segL ? (x1 - x0) / segL : 0, mvy = segL ? (y1 - y0) / segL : 0;
    const RR = Math.max(Rp, Rk * 1.6), minX = Math.min(x0, x1) - RR - 2, maxX = Math.max(x0, x1) + RR + 2, minY = Math.min(y0, y1) - RR - 2, maxY = Math.max(y0, y1) + RR + 2;
    const knocked = [], eK = clamp((ptr.speed - o.fastSpeed) / 2.6, 0.15, 1);
    for (let i = 0; i < N; i++) {
      const x = X[i], y = Y[i];
      if (x < minX || x > maxX || y < minY || y > maxY || HIDE[i] || MODE[i] === PIC) continue;
      let t = 0; if (segL > 0) t = clamp(((x - x0) * mvx + (y - y0) * mvy) / segL, 0, 1);
      const nx = x0 + (x1 - x0) * t, ny = y0 + (y1 - y0) * t, dx = x - nx, dy = y - ny, d = Math.hypot(dx, dy);
      if (d >= RR) continue;
      const k = Math.max(0, 1 - d / Rp), f = k * k * (3 - 2 * k);
      if (f > PRESS[i]) { PRESS[i] = f; const dd = d || 1; PDX[i] = dx / dd; PDY[i] = dy / dd; }
      // small text holds together unless the swipe is really fast and right on it
      const small = TK[i] === TK_TEXT && HOME[i] >= 0 && !units[SU[HOME[i]]].run.big;
      if (small && (ptr.speed < o.smallFast || d > Rk * 0.75 || Math.random() < 0.45)) continue;
      if (fast && d < Rk * (1 + 0.6 * eK) && MODE[i] !== KNK) {
        if (TK[i] === TK_RES) unrest(i);
        const e = eK;
        const sp = (0.18 + 0.55 * e * e + 0.2 * e) * rand(0.5, 1);
        const rad = 0.35 * sp;
        VX[i] = mvx * sp + (dx / (d || 1)) * rad + rand(-0.05, 0.05);
        VY[i] = mvy * sp + (dy / (d || 1)) * rad + rand(-0.05, 0.05);
        MODE[i] = KNK; STRAY[i] = 0; KT[i] = now + rand(700, 1500);
        knocked.push(i); stats.knocks++;
      }
    }
    for (const c of colored) {
      const d = Math.hypot(c.x - x1, c.y - y1);
      if (fast && d < Rk * 1.2) { c.vx += mvx * 0.5; c.vy += mvy * 0.5; }
    }
    if (knocked.length) {
      for (const i of knocked) knockLog.push([now, i]);
    }
    while (knockLog.length && now - knockLog[0][0] > 420) knockLog.shift();
    // (reading pages: knocked dots just drift back, they never spell anything)
    if (knockLog.length >= 12 && now > bubbleCool && V.bubble !== 'none' && !o.quiet &&[...jobs.values()].filter(j => j.kind === 'bubble').length < 2) {
      let sx = 0, sy = 0; const pool = [];
      for (const [, i] of knockLog) { sx += X[i]; sy += Y[i]; pool.push(i); }
      bubbleHist = bubbleHist.filter(t => now - t < 5000); bubbleHist.push(now);
      startBubble(sx / knockLog.length, sy / knockLog.length, pool, bubbleHist.length >= 3);
      knockLog.length = 0;
      bubbleCool = now + 1000;
    }
  }

  /* ----- demo hand (option boards only) ----- */
  let demoT0 = 0, demoPath = null;
  function demoStep() {
    if (!o.demo) return;
    const showing = now >= demoBusyUntil;
    demoEl.style.opacity = showing ? 1 : 0;
    if (!showing) return;
    if (!demoPath || now - demoT0 > demoPath.total) { demoPath = o.demo(W, H, runs); demoT0 = now; }
    const t = now - demoT0; let acc = 0, pt = null;
    for (const s of demoPath.segs) {
      if (t <= acc + s.d) { const u = s.ease === false ? (t - acc) / s.d : easeIO((t - acc) / s.d); pt = [s.a[0] + (s.b[0] - s.a[0]) * u, s.a[1] + (s.b[1] - s.a[1]) * u]; break; }
      acc += s.d;
    }
    if (!pt) pt = demoPath.segs[demoPath.segs.length - 1].b;
    ptr.x = pt[0]; ptr.y = pt[1]; ptr.in = true; ptr.demo = true;
    demoEl.style.transform = `translate(${pt[0]}px,${pt[1]}px)`;
    let over = null;
    for (const r of runs) if (r.href && pt[0] > r.x && pt[0] < r.x + r.w && pt[1] > r.base - r.asc - 4 && pt[1] < r.base + r.desc + 4) over = r;
    if (over && over !== hoverRun) requestHighlight(over, true);
    hoverRun = over;
  }

  /* ----- scheduler ----- */
  function schedule(dt) {
    if (now > nextRepair) {
      nextRepair = now + rand(200, 480);
      const groups = new Map();
      for (let i = 0; i < N; i++) if (STRAY[i] && MODE[i] === SET && now > STT[i] && HOME[i] >= 0) {
        const u = SU[HOME[i]]; if (!groups.has(u)) groups.set(u, []); groups.get(u).push(i);
      }
      const scored = [];
      for (const [u, g] of groups) {
        let on = 0; for (const i of g) { const c = Math.round(X[i] / P), r = Math.round(Y[i] / P); if (c >= 0 && r >= 0 && c < OCW && r < OCH && TXTM[r * OCW + c]) on++; }
        scored.push([u, g, (units[u].run.big ? 0 : 1e7) + (on ? 5e6 : 0) - Math.min(...g.map(i => STT[i])) + g.length * 40]);
      }
      scored.sort((a, b) => b[2] - a[2]);
      let bigDone = 0;
      for (const [u, g] of scored.slice(0, 4)) {
        const uu = units[u];
        if (uu.run.big && bigDone++) continue;
        let cx = 0, cy = 0; for (const s of uu.slots) { cx += SX[s]; cy += SY[s]; } cx /= uu.slots.length || 1; cy /= uu.slots.length || 1;
        g.sort((a, b) => Math.hypot(X[a] - cx, Y[a] - cy) - Math.hypot(X[b] - cx, Y[b] - cy));
        const gap = Math.min(70, 1600 / g.length);
        g.forEach((i, k) => { STRAY[i] = 0; startTravel(i, SX[HOME[i]], SY[HOME[i]], k * gap, 1.4); });
        stats.repairs++;
      }
    }
    if (pour.on && !o.noDepot && now > pour.t && ptr.in) { pour.t = now + 33; spawn(ptr.x, ptr.y, 1, 0.6); }
    // every free dot thinks on its own clock
    let pt = performance.now();
    for (let i = 0; i < N; i++) if (TK[i] === TK_RES && now >= NT[i]) think(i);
    pt = subT('think', pt);
    // the depot settles like sand
    if (now > nextTidy) { nextTidy = now + 110; settleDepot(); if (frameN % 4 === 0) refreshEnv(); }
    pt = subT('depot', pt);
    // the big name always has a few dots coming and going: a letter cell asks for relief, a dot from
    // the depot walks up and takes over, and the one it relieves walks home
    if (now > nextRelief && NS && !o.noDepot) {
      nextRelief = now + rand(260, 520) / ((o.reliefRate || 1) * (1 + SPAWNED / 400));
      let pending = 0; for (const sl of reliefs) if (SIN[sl] === -2) pending++;
      if (pending < 10) {
        const big = units.filter(u => u.run.big && u.slots.length), u = pick(big);
        if (u) {
          const ok = c => { const ow = SOWN[c]; return SIN[c] === -1 && ow >= 0 && MODE[ow] === SET && TK[ow] === TK_TEXT && !STRAY[ow] && PRESS[ow] < 0.05; };
          const seed = pick(u.slots);
          if (seed != null && ok(seed)) {
            const near = u.slots.filter(ok).sort((a, b) => Math.abs(SX[a] - SX[seed]) + Math.abs(SY[a] - SY[seed]) - Math.abs(SX[b] - SX[seed]) - Math.abs(SY[b] - SY[seed])).slice(0, (Math.random() * 4 | 0) + 1);
            for (const c of near) { const ow = SOWN[c]; SOWN[c] = -1; HOME[ow] = -1; goHome(ow, rand(0, 160)); SIN[c] = -2; reliefs.push(c); }
          }
        }
      }
    }
    // a reading page has no spare dots to swap in, so the name keeps itself alive on its own: now and then
    // two letters trade a dot (each ambles over to the other's spot), or a few dots step out of a letter for
    // a moment and wander back
    if (o.noDepot && NS && now > nextIdle) { nextIdle = now + rand(1600, 4000); idleName(); }
    if (pileDirty && now > nextPileRoute) { nextPileRoute = now + 1500; pileDirty = false; routeCache.clear(); }
    pt = subT('misc', pt); picTick(); pt = subT('picTick', pt);
    // builds: keep at least minBuilds going
    if (now > nextBuildCheck && !o.quiet) {
      nextBuildCheck = now + rand(500, 1300);
      const nb = [...jobs.values()].filter(j => j.kind === 'build').length;
      const extra = SPAWNED / 120;
      if (nb < o.minBuilds + Math.floor(extra * 0.7) || (nb < o.maxBuilds + Math.floor(extra) && Math.random() < 0.25)) {
        const free = colored.filter(c => c.state === 'wander');
        const anyLed = [...jobs.values()].some(j => j.kind === 'build' && j.leader);
        const lead = free.length && !anyLed && Math.random() < 0.3 ? pick(free) : null;
        startBuild(lead);
      }
    }
    // colored dots go point at things
    if (now > nextColoredCheck && !o.quiet) {
      nextColoredCheck = now + rand(2200, 4200);
      const free = colored.filter(c => c.state === 'wander');
      const linkRuns = runs.filter(r => r.href && !r.big && !r.noHl);
      const busy = new Set([...jobs.values()].filter(j => j.kind === 'hl').map(j => j.run));
      const cands = linkRuns.filter(r => !busy.has(r));
      if (free.length && cands.length && [...jobs.values()].filter(j => j.kind === 'hl').length < 2 + Math.floor(SPAWNED / 300)) requestHighlight(pick(cands), false);
    }
    // job lifecycles. A job's clock (j.shown) only runs while it is fully built, so a slow
    // ant line, a knock, or a morph never makes it give up half-done. maxAge is a pure safety valve.
    for (const j of [...jobs.values()]) {
      if (j.kind === 'crispbubble') { if (now > j.until) { jobs.delete(j.id); routeVer++; } continue; }
      if (j.pic) { const t = performance.now(); picStep(j); subT('picStep', t); continue; }
      const f = jobFill(j), staffed = j.slots.reduce((a, sl) => a + (sl.dot >= 0 ? 1 : 0), 0) / (j.slots.length || 1), done = f > 0.97 || (staffed - f < 0.02 && staffed > 0.8 && now - j.lastClaim > 2500);
      if (done && j.doneAt == null) j.doneAt = Math.round(now - j.t0);
      if (j.prio >= 2 && now - j.lastClaim > 700) { const sl = openSlot(j); if (sl) { const i = steal(j, sl.x, sl.y); if (i >= 0) assign(j, sl, i); } }
      if (now - j.t0 > j.maxAge) { stats.forced++; endJob(j); continue; }
      if (j.kind === 'build') {
        const fr = j.frames[j.fi];
        if (fr.near != null && done && ptrNear(j.box, 60)) { toFrame(j, fr.near); continue; }
        if (done) j.shown += dt;
        if (j.shown > fr.t) { if (fr.end || j.fi + 1 >= j.frames.length) endJob(j); else toFrame(j, j.fi + 1); }
      } else {
        if (j.kind === 'hl' && hoverRun === j.run) j.life = Math.max(j.life, j.shown + 900);
        if (done) j.shown += dt;
        if (j.shown > j.life) endJob(j);
      }
    }
  }
  function idleName() {
    const big = units.filter(u => u.run.big && !u.run.pts && u.slots.length > 6 && u.gone < 0.5);
    if (!big.length) return;
    const ok = s => { const d = SOWN[s]; return d >= 0 && SIN[s] === -1 && MODE[d] === SET && TK[d] === TK_TEXT && HOME[d] === s && !STRAY[d] && PRESS[d] < 0.05; };
    const mid = u => { let x = 0, y = 0; for (const s of u.slots) { x += SX[s]; y += SY[s]; } return [x / u.slots.length, y / u.slots.length]; };
    const a = pick(big), [ax, ay] = mid(a);
    if (big.length > 1 && Math.random() < 0.55) {
      // trade with a neighbouring letter
      const b = pick(big.filter(u => u !== a).map(u => [u, mid(u)]).sort((p, q) => Math.hypot(p[1][0] - ax, p[1][1] - ay) - Math.hypot(q[1][0] - ax, q[1][1] - ay)).slice(0, 2))[0];
      const s1 = pick(a.slots), s2 = pick(b.slots); if (!ok(s1) || !ok(s2)) return;
      const d1 = SOWN[s1], d2 = SOWN[s2];
      HOME[d1] = s2; SOWN[s2] = d1; HOME[d2] = s1; SOWN[s1] = d2;
      startTravel(d1, SX[s2], SY[s2], 0, 0.5); startTravel(d2, SX[s1], SY[s1], rand(200, 700), 0.5);
      return;
    }
    // step out of the letter, away from its middle, and drift back after a look around
    const seed = pick(a.slots); if (!ok(seed)) return;
    const ang = Math.atan2(SY[seed] - ay, SX[seed] - ax) + rand(-0.7, 0.7), dist = rand(2, 5) * P, hold = rand(1200, 3200);
    const grp = a.slots.filter(ok).sort((p, q) => Math.abs(SX[p] - SX[seed]) + Math.abs(SY[p] - SY[seed]) - Math.abs(SX[q] - SX[seed]) - Math.abs(SY[q] - SY[seed])).slice(0, 1 + ((Math.random() * 3) | 0));
    grp.forEach((s, k) => {
      const tx = Math.round((SX[s] + Math.cos(ang) * dist) / P) * P, ty = Math.round((SY[s] + Math.sin(ang) * dist) / P) * P, c = Math.round(tx / P), r = Math.round(ty / P);
      if (c < 2 || r < 2 || c >= OCW - 2 || r >= OCH - 2 || SLOTAT[r * OCW + c] >= 0) return;
      const d = SOWN[s]; startTravel(d, tx, ty, k * rand(80, 260), 0.45); STRAY[d] = 1; STT[d] = now + hold + k * 300;
    });
  }
  function endJob(j) {
    if (j.kind === 'build') { if (j.leader) { j.leader.state = 'wander'; j.leader.job = -1; } release(j, 'down'); }
    else if (j.kind === 'hl') { if (j.colored.job === j.id) { j.colored.state = 'wander'; j.colored.job = -1; j.colored.until = now + rand(800, 2000); } release(j); }
    else release(j);
  }

  /* ----- pictures: now and then the dots act out one of Matthew's favourite dot pictures -----
     The pictures are the /pictures board's own code (pictures/core.js + set-*.js), fetched only once one is picked.
     A picture is a job like a build: it takes open space, and free dots walk over on the usual trails to make its
     pile, a small heap right under that space. Once the pile is all there the picture plays live: those exact dots
     are moved by the picture's player (the board's own assignment and easing) and wear its colours. When it's over
     the frame goes empty, every dot walks back onto the pile, the job lets go, and the pile slumps and walks home
     like any other. o.pics = { list: manifest from pics.mjs, load(entry) -> Promise<bundle> } */
  const PICS = o.pics && o.pics.list && o.pics.list.length ? o.pics : null;
  const picQ = { busy: false, next: now + 2800, gen: 0, force: o.picForce || null, forceT0: now, last: '', seen: [] };
  if (picQ.force) picQ.next = now + 3200; // after the boot has landed
  const SEEN = 'dots-pics-seen'; // a returning visitor gets ones they haven't seen yet
  try { const s = JSON.parse(G.localStorage.getItem(SEEN) || '[]'); if (Array.isArray(s)) picQ.seen = s.filter(k => typeof k === 'string'); } catch (e) {}
  function seenAdd(k) { picQ.seen = picQ.seen.filter(x => x !== k); picQ.seen.push(k); try { G.localStorage.setItem(SEEN, JSON.stringify(picQ.seen.slice(-300))); } catch (e) {} }
  // a picture takes ink dots first; a colour team only lends dots while it has plenty left for its own pointing
  let teamAt = -1; const teamFree = [];
  function picTeamOk(h) {
    if (h < 0) return true;
    if (teamAt !== frameN) { teamAt = frameN; teamFree.length = 0; for (let t = 0; t < o.colored; t++) teamFree.push(0); for (const i of frees()) if (HUE[i] >= 0 && HUE[i] < o.colored) teamFree[HUE[i]]++; }
    return teamFree[h] > 30 && Math.random() < 0.5;
  }
  // dots free to take on a picture: resting or walking home, minus every open slot some job is still waiting on
  function picFree() { let n = 0; for (let i = 0; i < N; i++) if (TK[i] === TK_RES && !HIDE[i]) n++; for (const j of jobs.values()) for (const sl of j.slots) if (sl.dot < 0) n--; return n; }
  // the depot always keeps a cushion (a forced one, for QA, only keeps a little)
  const picCushion = forced => forced ? 0 : 40;
  // a picture's box: its usual narrow pile first, then flatter, wider piles for short screens
  const picShapes = e => [{ pw: e.pw, bw: e.bw, bh: e.bh, ox: e.ox }, ...(e.alt || []).map(([pw, bh]) => ({ pw, bw: pw, bh, ox: Math.round((pw - e.cols) / 2) }))];
  const shapeFits = s => s.bw * P <= W - 8 * P && s.bh * P <= H - 8 * P;
  const picFitsScreen = e => picShapes(e).some(shapeFits);
  function picSpot(e) {
    for (const s of picShapes(e)) if (shapeFits(s)) { const at = openSpot(s.bw * P, s.bh * P) || findSpace(s.bw * P, s.bh * P, 40); if (at) return { s, at }; }
    return null;
  }
  const norm = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '');
  // ?pic= takes the exact set:title, or just enough of it ("donut", "badapple", "screen:bad")
  function picFind(key) {
    if (!PICS) return null; const n = norm(key), L = PICS.list;
    return L.find(e => e.key === key) || L.find(e => norm(e.key) === n) || L.find(e => norm(e.key.slice(e.key.indexOf(':') + 1)) === n) || L.find(e => norm(e.key).includes(n)) || null;
  }
  /* Which pictures, and when. Left to "start whatever fits right now", the small ones win every time: dots come
     free a few at a time, a tiny picture takes them, and a big one never gets enough together. And left to "biggest
     first", the same few play over and over. So:
     - variety first: next is the picture this visitor has gone longest without seeing (unseen ones first), whatever
       its size; none of the last dozen comes back while anything else can play;
     - a big picture comes full size about once every FULL_EVERY (most pages have room that big in only a place or
       two, and it takes the next one that opens); otherwise at half size, which fits in many more places;
     - it's planned the way a shared cluster schedules jobs (reservation + backfill): the next picture is booked
       ahead of time, its open space (nothing else may go there) and its dots (free dots are kept for it) until it
       has enough to start; meanwhile a smaller one may start only with dots the booking doesn't need, elsewhere;
     - tiny ones only fill holes: a spot too small for anything bigger, between words or at an edge;
     - and only a few at once, by screen size, so the page is never busy. */
  const BIG = 400, TINY = 120, FULL_EVERY = 45000;
  let lastFull = -1e9; // when a full-size big one last started (so the first one comes full size)
  const picCap = () => Math.max(3, Math.min(6, Math.round(W * H / 280000)));
  // the pictures by key: a big one has two entries, full size and half
  const picVariants = new Map();
  if (PICS) for (const e of PICS.list) { const v = picVariants.get(e.key); if (v) v.push(e); else picVariants.set(e.key, [e]); }
  // Live numbers (worker.js /live.json, today's totals from Yosef on yosef-hub, refreshed slowly). A picture that
  // shows them (e.live: the keys it needs) only plays once they're here, so a counter never shows a made-up number.
  // Once set, DOTS_LIVE is only ever replaced by a newer real reading, never cleared, so a playing counter keeps its number.
  if (PICS && PICS.list.some(e => e.live) && /^https?:/.test(location.protocol)) {
    const getLive = () => fetch('/live.json').then(r => r.ok ? r.json() : null).then(j => {
      if (j && j.at && Date.now() / 1000 - j.at < 3 * 3600) window.DOTS_LIVE = j;
    }).catch(() => {});
    getLive(); setInterval(getLive, 15 * 60e3);
  }
  const liveOk = e => !e.live || e.live.every(k => window.DOTS_LIVE && window.DOTS_LIVE[k] != null);
  // seasonal pictures (e.months, 1-12) only play in their months, by the visitor's clock
  const inSeason = e => !e.months || e.months.includes(new Date().getMonth() + 1);
  // keys in the order they should come next: unseen first (any order), then seen longest ago (with a little give).
  // Never one on screen or booked, nor one of the last dozen seen
  function picOrder() {
    const seen = picQ.seen, at = new Map(seen.map((k, i) => [k, i]));
    const skip = new Set(seen.slice(-Math.min(12, Math.floor(picVariants.size / 3))));
    for (const j of jobs.values()) if (j.pic) skip.add(j.pic.e.key);
    if (BOOK) skip.add(BOOK.e.key);
    return [...picVariants.keys()].filter(k => !skip.has(k) && picVariants.get(k).every(e => liveOk(e) && inSeason(e))).map(k => [at.has(k) ? at.get(k) + rand(0, 8) : rand(-1000, -900), k]).sort((a, b) => a[0] - b[0]).map(a => a[1]);
  }
  // every dot a picture could draw on: free now, plus the ones pictures hold (they come back)
  function picSupply() { let n = picFree(); for (const j of jobs.values()) if (j.pic) n += j.slots.length; return n; }
  // a hole: the box fits, and one twice its size around it doesn't
  function holeSpot(wPx, hPx) {
    const c = [], st = 3 * P;
    for (let y = 3 * P; y + hPx < H - 3 * P; y += st) for (let x = 3 * P; x + wPx < W - 3 * P; x += st)
      if (fits(x, y, wPx, hPx, 2) && !fits(x - wPx / 2, y - hPx / 2, 2 * wPx, 2 * hPx, 2)) c.push([x, y]);
    return c.length ? c[Math.floor(Math.random() * c.length)] : null;
  }
  function backSpot(e) {
    if (e.N >= TINY) return picSpot(e);
    for (const s of picShapes(e)) if (shapeFits(s)) { const at = holeSpot(s.bw * P, s.bh * P); if (at) return { s, at }; }
    return null;
  }
  // book the next picture (not a tiny one). When a full-size one is due, only a full-size one: it takes the next
  // room that big to open (picTick books before anything else starts), and half-size ones go on elsewhere
  // meanwhile. Otherwise a half-size or mid-size one
  function picBook() {
    const supply = picSupply() - picCushion(false), look = looker(), fullDue = now - lastFull > FULL_EVERY;
    for (const k of picOrder()) {
      const V = picVariants.get(k).filter(e => e.N >= TINY && e.N <= supply * 0.85 && picFitsScreen(e));
      for (const e of V.filter(e => fullDue ? !e.half && e.N >= BIG : e.half || e.N < BIG)) {
        const sp = look(e, picSpot); if (sp === false) return null;
        if (sp) { BOOK = { e, sp, t0: now, box: { x: sp.at[0], y: sp.at[1], w: sp.s.bw * P, h: sp.s.bh * P } }; noteSpot(BOOK.box); return BOOK; }
      }
    }
    return null;
  }
  // looking for room is the costly part, so each tick looks for at most ~3ms (the rest waits for the next
  // tick), and a picture at least as wide and tall as one that just found no room isn't tried at all
  function looker() {
    const t0 = performance.now(), failed = [];
    return (e, spotFn) => {
      if (performance.now() - t0 > 3) { picQ.next = now + 200; return false; }
      if (failed.some(f => e.bw >= f[0] && e.bh >= f[1])) return null;
      const sp = spotFn(e); if (!sp) failed.push([e.bw, e.bh]); return sp;
    };
  }
  // meanwhile, a smaller one (a big one at half size), with what the booking doesn't need
  function choosePic(spare) {
    const look = looker(); let any = false;
    for (const k of picOrder()) for (const e of picVariants.get(k)) {
      if ((!e.half && e.N >= BIG) || e.N > spare || !picFitsScreen(e)) continue;
      any = true; const sp = look(e, backSpot); if (sp === false) return null; if (sp) return { e, sp };
    }
    picQ.last = any ? 'no open space right now' : 'nothing fits (' + Math.max(0, spare) + ' dots to spare)'; return null;
  }
  // is the booked space still open (to anything but the booking itself)?
  function bookFits() { const b = BOOK; BOOK = null; const f = fits(b.box.x, b.box.y, b.box.w, b.box.h, 2); BOOK = b; return f; }
  function picTick() {
    if (!PICS || o.noDepot || o.quiet || picQ.busy || now < picQ.next) return;
    const forced = picQ.force != null;
    picQ.next = now + 900;
    let free = picFree() - picCushion(forced);
    let e, sp = null;
    if (!forced) {
      // the booking lapses if its dots never come (other work kept them) or its space was lost (a resize)
      if (BOOK && (now - BOOK.t0 > 45000 || !bookFits())) { picQ.last = 'booking lapsed: ' + BOOK.e.key; BOOK = null; }
      if (!BOOK) picBook();
      let n = 0; for (const j of jobs.values()) if (j.pic) n++;
      if (BOOK && free >= BOOK.e.N && n < picCap()) { e = BOOK.e; sp = BOOK.sp; BOOK = null; }
      else if (n >= picCap()) { picQ.last = BOOK ? `${n} on, ${BOOK.e.key} booked` : `${n} on`; return; }
      else { const c = choosePic(free - (BOOK ? BOOK.e.N : 0)); if (c) ({ e, sp } = c); }
    }
    if (forced) {
      e = picFind(picQ.force);
      const give = why => { picQ.last = why; console.warn('dots: ' + why); picQ.force = null; };
      if (!e) return give('no liked picture matches "' + picQ.force + '"');
      if (!picFitsScreen(e)) return give(`${e.key} needs at least ${e.bw}x${Math.min(...picShapes(e).map(s => s.bh))} cells; this screen has ${Math.floor(W / P)}x${Math.floor(H / P)}`);
      if (e.N > free) { picQ.last = `${e.key} waits for dots: needs ${e.N}, ${Math.max(0, free)} to spare`; if (now - picQ.forceT0 > 20000) give(picQ.last); return; }
      if (!picSpot(e)) { picQ.last = `${e.key} waits for open space`; if (now - picQ.forceT0 > 20000) give(`no open space for ${e.key} (${e.bw}x${e.bh} cells)`); return; }
    }
    if (!e) return;
    picQ.busy = true; const gen = picQ.gen;
    picQ.last = 'loading ' + e.key;
    Promise.resolve().then(() => PICS.load(e)).then(B => {
      if (gen !== picQ.gen) return;
      picQ.busy = false;
      if (o.noDepot || o.quiet) return;
      let def = B.DEFS.find(d => d.set + ':' + d.title === e.key);
      if (!def) throw new Error('its bundle has no ' + e.key);
      if (e.half) def = B.half(def);
      if (startPic(e, B, def, sp)) { if (forced) picQ.force = null; picQ.next = now + 300; }
      else if (!forced) picQ.next = now + 900;
    }).catch(err => {
      if (gen === picQ.gen) picQ.busy = false;
      picQ.last = 'could not load ' + e.key + ': ' + (err && err.message); console.warn('dots: ' + picQ.last);
      if (forced) picQ.force = null; picQ.next = now + 8000;
    });
  }
  // the spot it was chosen for, if that's still open (the bundle took a moment to load), else wherever has room
  function startPic(e, B, def, want) {
    const sp = want && fits(want.at[0], want.at[1], want.s.bw * P, want.s.bh * P, 2) ? want : picSpot(e);
    if (!sp) { picQ.last = 'no open space for ' + e.key; return null; }
    const { s, at } = sp, { slots, rowsN } = B.pileOf(def, e.N, s.pw);
    const ox = at[0] + s.ox * P, oy = at[1]; // the picture's top-left cell (the pile can be wider than the picture)
    const j = newJob('pic', { box: { x: at[0], y: at[1], w: s.bw * P, h: s.bh * P }, team: ANY, prio: 1, window: 240, gap: 8, reach: 420, speed: 1.5, maxAge: 1e12,
      pic: { e, B, def, slots, rowsN, ox, oy, ending: null, phase: 'gather', ready: false, failed: false, crew: null, pl: null } });
    j.slots = slots.slice(0, e.N).map(([cx, cy]) => ({ x: ox + cx * P, y: oy + cy * P, dot: -1, arrived: false }));
    // its assets come while the dots walk over
    B.loadAssets(e.assets).then(rs => { const bad = rs.find(r => r.status !== 'fulfilled'); if (bad) { j.pic.failed = true; picQ.last = 'asset failed: ' + (bad.reason && bad.reason.message); } else j.pic.ready = true; });
    if (!e.half && e.N >= BIG) lastFull = now;
    noteSpot(j.box); seenAdd(e.key); stats.pics = (stats.pics || 0) + 1; picQ.last = 'gathering ' + e.key;
    return j;
  }
  function picStep(j) {
    const q = j.pic;
    if (q.phase === 'gather') {
      if (q.ready) { if (!q.plan) planInit(q); planMore(q, 1.5); }
      let here = 0; for (const s of j.slots) if (s.dot >= 0 && s.arrived && MODE[s.dot] === SET && JOB[s.dot] === j.id) here++;
      const age = now - j.t0;
      // the pile is all there, or holds every dot the busiest frame needs and nobody else is coming: play
      const n = j.slots.length, quiet = now - j.lastClaim;
      if (q.ready && (here === n || (here >= q.e.need && quiet > (age > 25000 ? 1500 : 2000)))) { picPlay(j); return; }
      if (q.failed || age > 60000) { picQ.last = (q.failed ? 'gave up, an asset failed: ' : 'gave up, the pile never filled: ') + q.e.key; release(j); picQ.next = now + 3000; }
      return;
    }
    if (q.phase === 'play') {
      if (now - q.t0 < q.dur) { q.pl.step(now, q.B.clockAt(q.def, q.start + now - q.t0)); return; }
      if (q.ending === 'freeze') { q.phase = 'hold'; q.tb = now; picQ.last = 'holding ' + q.e.key; return; }
      q.phase = 'back'; q.tb = now; picQ.last = 'returning ' + q.e.key;
    }
    // freeze: the last frame stays a moment, dims, and then its dots are just dots lying there, each leaving
    // in its own time
    if (q.phase === 'hold') {
      const t = now - q.tb; q.fade = 1 - 0.5 * sstep(1000, 1900, t);
      if (t > 1900) picLetGo(j, true);
      return;
    }
    // back: the frame goes empty, everyone walks back onto the picture's own pile, and then the pile empties
    q.pl.step(now, null);
    if (q.pl.settled(now) || now - q.tb > 6000) picLetGo(j, false);
  }
  function picPlay(j) {
    const q = j.pic, crew = [], at = [];
    j.slots.forEach((s, k) => {
      const i = s.dot; if (i < 0) return;
      if (s.arrived && MODE[i] === SET && JOB[i] === j.id) { crew.push(i); at.push(k); }
      else if (JOB[i] === j.id) { s.dot = -1; JOB[i] = -1; JSL[i] = -1; if (MODE[i] !== KNK) retarget(i, 0); } // too late: it goes and rests
    });
    q.crew = crew; q.kOf = new Int32Array(j.slots.length).fill(-1); at.forEach((s, k) => { q.kOf[s] = k; });
    q.pl = q.B.Player(q.def, q.slots, at, q.rowsN);
    for (const i of crew) { MODE[i] = PIC; PRESS[i] = 0; X[i] = TX[i]; Y[i] = TY[i]; }
    j.window = 0; j._of = -1; // it takes nobody else
    // how long: once through; short loops go round until ~10s, long ones stop at 25s, and a very long one
    // (Bad Apple) plays a 20-30s stretch from somewhere in the middle
    if (!q.plan) planInit(q);
    planMore(q, Infinity); // normally already done while the dots walked over
    const e = q.e;
    q.phase = 'play'; q.t0 = now; picQ.last = 'playing ' + e.key;
    q.pl.step(now, q.B.clockAt(q.def, q.start));
  }
  // how it ends. Where the run's end looks like a real picture (not a blank, not a loop wrapping round to its
  // start) it stops on its fullest moment near the end and freezes there; otherwise its dots go back to its pile
  // Finding that moment means drawing up to ~66 of its frames, so it's done a little each frame while the dots
  // gather (from when its assets are in), never all at once.
  function planInit(q) {
    const e = q.e, span = e.intro + e.loop;
    q.start = 0; q.dur = span;
    if (span < 10000) q.dur = span * Math.ceil(10000 / span);
    else if (span > 60000) { q.dur = rand(20000, 30000); q.start = e.intro + rand(0, Math.max(0, e.loop - q.dur)); }
    else if (span > 26000) q.dur = 25000;
    const end = q.start + q.dur;
    q.plan = { t: end - 1, stop: end - Math.min(e.loop || 4000, 4000, q.dur * 0.4), lit: [], done: false };
  }
  function planMore(q, budget) {
    const pl = q.plan; if (pl.done) return;
    const t0 = performance.now();
    while (pl.t > pl.stop) {
      let n = 0; try { n = q.def.frame(q.B.clockAt(q.def, pl.t)).length; } catch (err) {} pl.lit.push([pl.t, n]); pl.t -= 60;
      if (performance.now() - t0 > budget) return;
    }
    pl.done = true; planEnd(q, pl.lit);
  }
  function planEnd(q, lit) {
    const e = q.e;
    const hi = Math.max(0, ...lit.map(l => l[1])), at = lit.find(l => l[1] >= hi * 0.92);
    const force = o.picEnd === 'pile' ? 'pile' : o.picEnd === 'freeze' || o.picEnd === 'dissolve' ? 'freeze' : null;
    q.ending = force || (PILE_END.has(e.key) ? 'pile' : FREEZE_END.has(e.key) || hi >= e.need * 0.55 ? 'freeze' : 'pile');
    if (q.ending === 'freeze' && at) q.dur = Math.max(1000, at[0] - q.start);
  }
  // overrides, from looking at every liked picture's ending frame by frame
  const FREEZE_END = new Set([]), PILE_END = new Set([]);
  // the picture is over: its dots lie where they are, as ordinary free dots. A frozen frame keeps its colours
  // (dimmed) until each dot leaves; a pile empties from the top. Every dot then walks home on its own route.
  let TRACK = [];
  const LINGER = [];
  let BOOK = null; // the next headliner: { e, sp, t0, box }, its space kept clear and its dots kept for it
  const DCOL = new Map(), LEAVE = new Map(); // dot -> picture colour it still wears; dot -> when it sets off
  function picLetGo(j, frozen) {
    const q = j.pic;
    jobs.delete(j.id); routeVer++;
    stats.relLog.push({ kind: 'pic', key: q.e.key, crew: q.crew.length, age: Math.round(now - j.t0), end: frozen ? 'freeze' : 'pile' }); if (stats.relLog.length > 200) stats.relLog.shift();
    const mine = [];
    for (let k = 0; k < q.crew.length; k++) {
      const i = q.crew[k]; if (MODE[i] !== PIC || JOB[i] !== j.id) continue;
      const p = q.pl.pos(k, now), c = Math.round((q.ox + p[0]) / P), r = Math.round((q.oy + p[1]) / P);
      JOB[i] = -1; JSL[i] = -1; TK[i] = TK_RES; HOME[i] = -1; MODE[i] = SET; PRESS[i] = 0; FC[i] = -1;
      X[i] = TX[i] = c * P; Y[i] = TY[i] = r * P;
      const cell = r * OCW + c;
      if (c < 0 || r < 0 || c >= OCW || r >= OCH || RESTBLK[cell] || FOCC[cell] >= 0) { goHome(i, rand(0, 400)); continue; }
      setRest(i, cell); FREEAT[i] = 0; NT[i] = now + rand(80, 300);
      if (frozen && q.pl.SLOT[k] < 0) DCOL.set(i, q.B.COL[q.pl.ST[k]] || o.ink);
      mine.push(i);
    }
    // frozen: anyone may go first, over a few seconds; a pile: top first, as if it were being carried off
    TRACK = mine.slice();
    // frozen: it wears away from the outside in (with some give), so each dot that sets off has open ground
    // to walk over rather than having to wait on the ones still lying there
    if (frozen) { const b = j.box, edge = i => Math.min(X[i] - b.x, b.x + b.w - X[i], Y[i] - b.y, b.y + b.h - Y[i]) + rand(0, 3 * P);
      mine.map(i => [edge(i), i]).sort((a, c) => a[0] - c[0]).forEach(([, i], k) => LEAVE.set(i, now + 4200 * k / Math.max(1, mine.length) + rand(0, 300))); }
    else mine.sort((a, b) => Y[a] - Y[b]).forEach((i, k) => LEAVE.set(i, now + 300 + k * 3200 / Math.max(1, mine.length) + rand(0, 250)));
    let until = now; for (const i of mine) until = Math.max(until, LEAVE.get(i) || 0);
    LINGER.push(Object.assign({ until: until + 600 }, j.box));
    q.pl = null; picQ.next = Math.min(picQ.next, now + 300); picQ.last = (frozen ? 'froze: ' : 'done: ') + q.e.key;
  }
  // the page changes or resizes: a playing picture stops where it is and its dots are ordinary dots again
  function picsDrop() {
    picQ.gen++; picQ.busy = false; picQ.next = Math.max(picQ.next, now + 2500); BOOK = null;
    for (const j of jobs.values()) {
      const q = j.pic; if (!q || !q.pl) continue;
      for (let k = 0; k < q.crew.length; k++) { const i = q.crew[k]; if (MODE[i] !== PIC) continue; const p = q.pl.pos(k, now); X[i] = TX[i] = q.ox + p[0]; Y[i] = TY[i] = q.oy + p[1]; MODE[i] = SET; }
      q.pl = null;
    }
  }

  /* ----- integrate ----- */
  let GN = new Int32Array(0);
  // is another dot right in front of i (heading ux, uy)? Moving dots always count; resting ones only mid-route
  // is anyone in the way of this step? The look-ahead covers the whole step plus a dot's width, since a fast
  // walker can cover more than a cell in one frame and would otherwise hop straight onto the dot in front
  let BLK = -1; const BLKBY = new Map();
  // the nearest dot in the way of this step: in front of it, within the step plus a dot's width (a fast walker
  // covers more than a cell a frame), and close enough to its line to touch. -1 if the way is clear.
  // Dots lying still only count out on the open road (mid): leaving its pile and stepping into its spot, a dot
  // brushes past its neighbours.
  let AHA = 0, AHP = 0;
  function ahead(i, ux, uy, step, mid) {
    const x = X[i], y = Y[i], reach = step + P * 1.05, h = reach / 2, cc = Math.round((x + ux * h) / P), rc = Math.round((y + uy * h) / P), n = Math.ceil(h / P) + 1;
    let best = -1, bA = 1e9, bP = 0;
    for (let r = rc - n; r <= rc + n; r++) for (let c = cc - n; c <= cc + n; c++) {
      if (c < 0 || r < 0 || c >= OCW || r >= OCH) continue;
      for (let j = GH[r * OCW + c]; j >= 0; j = GN[j]) {
        if (j === i) continue;
        const rx = X[j] - x, ry = Y[j] - y, along = rx * ux + ry * uy, perp = rx * uy - ry * ux;
        if (along < P * 0.15 || along > reach || Math.abs(perp) > P * 0.45 || along >= bA) continue;
        const still = MODE[j] === SET || (MODE[j] === TRV && now < T0[j]);
        if (still && !mid) continue;
        // inside a pile a dot digs through, like a grain of sand, rather than walking round each grain
        if (still && MODE[j] === SET && FC[j] >= 0 && inDepotCell(FC[j])) continue;
        best = j; bA = along; bP = perp;
      }
    }
    AHA = bA; AHP = bP; BLK = best; return best;
  }
  // a dot lying loose in a walker's lane gets up and steps one cell aside (to whichever side is free), so the
  // walker never has to stop for it
  function stepAside(j, ux, uy) {
    if (o.noDepot || MODE[j] !== SET || TK[j] !== TK_RES || FC[j] < 0 || LEAVE.has(j)) return false;
    const c = FC[j] % OCW, r = (FC[j] / OCW) | 0, sx = Math.round(-uy), sy = Math.round(ux);
    for (const k of Math.random() < 0.5 ? [1, -1] : [-1, 1]) {
      const cc = c + sx * k, rr = r + sy * k; if (cc < 0 || rr < 0 || cc >= OCW || rr >= OCH) continue;
      const cell = rr * OCW + cc; if (RESTBLK[cell] || FOCC[cell] >= 0 || SLOTAT[cell] >= 0) continue;
      toRest(j, 0, 0, 0, cell); SPD[j] = 1.6; DIRECT[j] = 1; return true;
    }
    return false;
  }
  function integrate(dt) {
    const pdec = Math.exp(-dt / 520);
    // where every dot is, by lattice cell (a list per cell), so a walker can see who's in front of it
    GH.fill(-1); if (GN.length < N) GN = new Int32Array(CAP);
    for (let i = 0; i < N; i++) { if (HIDE[i]) continue; const c = Math.round(X[i] / P), r = Math.round(Y[i] / P); if (c >= 0 && r >= 0 && c < OCW && r < OCH) { const k = r * OCW + c; GN[i] = GH[k]; GH[k] = i; } }
    for (let i = 0; i < N; i++) {
      LX[i] = X[i]; LY[i] = Y[i];
      const m = MODE[i];
      if (m === TRV) {
        if (now < T0[i]) continue;
        if (!PTS[i]) { if (routeFrame > 3) continue; planPath(i); }
        const u = (now - T0[i]) / DUR[i];
        if (u >= 1) { arrive(i); PTS[i] = null; continue; }
        const pts = PTS[i], cum = PCUM[i], dd = (0.8 * u + 0.2 * easeIO(u)) * cum[cum.length - 1];
        let k = 1; while (k < cum.length - 1 && cum[k] < dd) k++;
        const seg = cum[k] - cum[k - 1], f = seg > 0 ? (dd - cum[k - 1]) / seg : 1;
        const nx = pts[2 * k - 2] + (pts[2 * k] - pts[2 * k - 2]) * f, ny = pts[2 * k - 1] + (pts[2 * k + 1] - pts[2 * k - 1]) * f;
        // a walker never stops and never walks into another dot. Whatever is in its way makes room: a loose dot
        // lying in the lane steps aside; a walker going the same way is followed at its pace; one coming the other
        // way, or anything that can't move, is passed by stepping half a cell to the side (each keeps right, so
        // two meeting head-on pass like people in a corridor); at a crossing the younger dot eases off.
        let go = 1, side = 0;
        if (!DIRECT[i]) {
          const ddx = nx - (X[i] - SOX[i]), ddy = ny - (Y[i] - SOY[i]), dl = Math.hypot(ddx, ddy);
          if (dl > 0.001) {
            const ux = ddx / dl, uy = ddy / dl; HDX[i] = ux; HDY[i] = uy;
            const L = cum[cum.length - 1], mid = dd > 2.5 * P && L - dd > 2.5 * P;
            const j = ahead(i, ux, uy, dl, mid);
            if (j >= 0) {
              const moving = MODE[j] === TRV && now >= T0[j] && !DIRECT[j], hd = HDX[j] * ux + HDY[j] * uy;
              if (!moving && stepAside(j, ux, uy)) go = AHA < P * 0.8 ? 0.3 : 1;
              else if (moving && hd > 0.5 && (X[j] - X[i]) * HDX[j] + (Y[j] - Y[i]) * HDY[j] > 0) {
                // behind one going the same way: keep its pace (never closer than about a dot)
                const vj = (X[j] - LX[j]) * ux + (Y[j] - LY[j]) * uy;
                go = AHA < P * 0.6 ? 0 : AHA < P * 0.9 ? 0.15 : clamp(vj / dl, 0.15, 1);
              }
              else if (moving && hd > -0.5) go = i > j ? 0.2 : 1; // crossing (or side by side): the older one goes first
              else { side = AHP < -P * 0.1 ? -1 : 1; go = Math.abs(SOX[i] * uy - SOY[i] * ux) > P * 0.4 ? 1 : 0.35; }
            }
            const tgt = side * P * 0.7, k = Math.min(1, dt / (side ? 90 : 260));
            SOX[i] += (-uy * tgt - SOX[i]) * k; SOY[i] += (ux * tgt - SOY[i]) * k;
          }
        }
        if (go < 1) {
          T0[i] += dt * (1 - go); WAIT[i] += dt * (1 - go); if (G.__dotsProbe) BLKBY.set(i, BLK);
          const u2 = (now - T0[i]) / DUR[i], dd2 = (0.8 * u2 + 0.2 * easeIO(u2)) * cum[cum.length - 1];
          let k2 = 1; while (k2 < cum.length - 1 && cum[k2] < dd2) k2++;
          const seg2 = cum[k2] - cum[k2 - 1], f2 = seg2 > 0 ? (dd2 - cum[k2 - 1]) / seg2 : 1;
          X[i] = pts[2 * k2 - 2] + (pts[2 * k2] - pts[2 * k2 - 2]) * f2 + SOX[i]; Y[i] = pts[2 * k2 - 1] + (pts[2 * k2 + 1] - pts[2 * k2 - 1]) * f2 + SOY[i];
        } else {
          if (WAIT[i] > 0) WAIT[i] = Math.max(0, WAIT[i] - dt * 0.5);
          X[i] = nx + SOX[i]; Y[i] = ny + SOY[i];
        }
      } else if (m === KNK) {
        X[i] += VX[i] * dt; Y[i] += VY[i] * dt;
        const f = Math.exp(-dt / 170); VX[i] *= f; VY[i] *= f;
        { const m = 6 * P, fe = Math.exp(-dt / 45);
          if ((X[i] < m && VX[i] < 0) || (X[i] > W - m && VX[i] > 0)) VX[i] *= fe;
          if ((Y[i] < m && VY[i] < 0) || (Y[i] > H - m && VY[i] > 0)) VY[i] *= fe; }
        if (X[i] < P) { X[i] = P; VX[i] = 0; } if (X[i] > W - P) { X[i] = W - P; VX[i] = 0; }
        if (Y[i] < P) { Y[i] = P; VY[i] = 0; } if (Y[i] > H - P) { Y[i] = H - P; VY[i] = 0; }
        const v = Math.hypot(VX[i], VY[i]);
        if (v > o.chainV) {
          const c = Math.round(X[i] / P), r = Math.round(Y[i] / P);
          const s = c >= 0 && r >= 0 && c < OCW && r < OCH ? SLOTAT[r * OCW + c] : -1;
          const j = s >= 0 ? SOWN[s] : -1;
          if (j >= 0 && j !== i && MODE[j] === SET && TK[j] === TK_TEXT && !STRAY[j] && Math.abs(X[j] - X[i]) < P * 0.8 && Math.abs(Y[j] - Y[i]) < P * 0.8 && (units[SU[s]].run.big || (v > o.chainV * 2 && Math.random() < 0.35))) {
            const a = rand(-0.5, 0.5), ca = Math.cos(a), sa = Math.sin(a);
            VX[j] = (VX[i] * ca - VY[i] * sa) * 0.6; VY[j] = (VX[i] * sa + VY[i] * ca) * 0.6;
            VX[i] *= 0.7; VY[i] *= 0.7;
            MODE[j] = KNK; KT[j] = now + rand(700, 1500); stats.knocks++; stats.chain++;
          }
        }
        if (now > KT[i]) {
          // text dots that got knocked loose sit where they landed until they decide to go fix their letter
          if (TK[i] === TK_TEXT && HOME[i] >= 0) {
            MODE[i] = SET; TX[i] = X[i]; TY[i] = Y[i]; STRAY[i] = 1;
            const big = units[SU[HOME[i]]].run.big;
            const c = Math.round(X[i] / P), r = Math.round(Y[i] / P), onText = c >= 0 && r >= 0 && c < OCW && r < OCH && TXTM[r * OCW + c];
            STT[i] = now + (onText ? rand(80, 400) : big ? rand(250, 2400) : rand(120, 700));
          } else retarget(i, 0);
        }
      }
      if (PRESS[i] > 0.002) PRESS[i] *= pdec; else PRESS[i] = 0;
    }
    // a playing picture's crew is wherever its player says
    for (const j of jobs.values()) {
      const q = j.pic; if (!q || !q.pl) continue;
      for (let k = 0; k < q.crew.length; k++) { const i = q.crew[k]; if (MODE[i] !== PIC) continue; const p = q.pl.pos(k, now); X[i] = q.ox + p[0]; Y[i] = q.oy + p[1]; }
    }
    // colored dots
    for (const c of colored) {
      c.lx = c.x; c.ly = c.y;
      if (c.state === 'wander') {
        if (Math.hypot(c.tx - c.x, c.ty - c.y) < 12 || now > c.until) {
          const sp = o.band ? bandSpot() || [c.tx, c.ty] : findSpace(P, P, 20) || [rand(40, W - 40), rand(60, H - 80)];
          c.tx = sp[0]; c.ty = sp[1]; c.until = now + rand(4000, 9000);
        }
      } else if (c.state === 'hl') {
        const s = c.sweep, u = clamp((now - s.t0) / s.dur, 0, 1);
        if (now < s.t0) { c.tx = s.x0; c.ty = s.y; }
        else { c.tx = s.x0 + (s.x1 - s.x0) * easeIO(u); c.ty = s.y; }
        if (u >= 1) { const j = jobs.get(c.job); if (j) { c.tx = j.box.x + j.box.w + 2 * P; c.ty = j.box.y + j.box.h / 2; } }
      } else if (c.state === 'lead') {
        const j = jobs.get(c.job);
        if (!j) { c.state = 'wander'; c.job = -1; }
        else { const t = now * 0.0013 + c.k; c.tx = j.box.x + j.box.w / 2 + Math.cos(t) * (j.box.w / 2 + 3 * P); c.ty = j.box.y + j.box.h / 2 + Math.sin(t) * (j.box.h / 2 + 3 * P); }
      }
      const dx = c.tx - c.x, dy = c.ty - c.y, d = Math.hypot(dx, dy) || 1;
      const sweeping = c.state === 'hl' && now >= c.sweep.t0 && now < c.sweep.t0 + c.sweep.dur;
      const vmax = sweeping ? 0.9 : c.state === 'wander' ? 0.13 : 0.32;
      const want = Math.min(vmax, d / 260 + 0.01);
      const k = 1 - Math.exp(-dt / (sweeping ? 40 : 180));
      c.vx += ((dx / d) * want - c.vx) * k; c.vy += ((dy / d) * want - c.vy) * k;
      c.x += c.vx * dt; c.y += c.vy * dt;
    }
  }

  // SE[s]: how "broken" each text slot is (0 = its dot is home and calm, 1 = missing). Crisp type is erased
  // locally wherever slots are broken, so the letter dissolves into dots exactly where it is disturbed.
  let SE = new Float32Array(0);
  function updateUnits(dt) {
    if (SE.length !== NS) SE = new Float32Array(NS);
    const k = 1 - Math.exp(-dt / 140);
    for (const u of units) {
      let ok = 0; const big = u.run.big;
      for (const s of u.slots) {
        const i = SOWN[s];
        const home = i >= 0 && MODE[i] === SET && TK[i] === TK_TEXT && HOME[i] === s && !STRAY[i];
        const e = home ? (big ? Math.min(1, PRESS[i] * 1.8) : 0) : 1;
        SE[s] += (e - SE[s]) * (e > SE[s] ? 0.6 : k);
        ok += 1 - SE[s];
      }
      u.ready = u.slots.length ? ok / u.slots.length : 1;
      const tgt = sstep(0.55, 0.85, u.ready);
      u.alpha += (tgt - u.alpha) * k;
      if (u.gone !== u.goneT) { u.gone += (u.goneT - u.gone) * (1 - Math.exp(-dt / 130)); if (Math.abs(u.gone - u.goneT) < 0.004) u.gone = u.goneT; }
    }
  }
  const eraser = document.createElement('canvas');
  { const r = 16; eraser.width = eraser.height = r * 2; const g = eraser.getContext('2d'); const gr = g.createRadialGradient(r, r, 0, r, r, r); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.72, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, r * 2, r * 2); }

  /* ----- render -----
     Only what changed is drawn again, and only where. Each layer (settled dots, crisp type, moving dots) is a
     grid of small canvases ("chunks", 512 device pixels square), and each chunk a grid of 64px tiles. A dot that
     moved, came, went or changed shade marks the tiles under where it was drawn and where it is now (a letter or
     an eraser mark does the same); only those tiles are cleared and drawn again, clipped to them, and only the
     chunks they're in are touched at all, so the browser only ships and composites those few small canvases.
     Tiles and chunks sit on whole device pixels, so their seams never show. A still page draws nothing. */
  const BUCKETS = 10, TD = 64, CT = 8, CD = TD * CT;
  let TS = 32; // a tile in CSS px (TD / DPR)
  function hexA(hex, a) { return hex + Math.round(clamp(a, 0, 1) * 255).toString(16).padStart(2, '0'); }
  const mkTiles = () => ({ cw: 0, ch: 0, m: new Uint8Array(0), any: false, all: true });
  const tS = mkTiles(), tT = mkTiles(), tM = mkTiles();
  function mkLayer(cls, t) { const box = doc.createElement('div'); box.className = 'dots-cv ' + cls; box.setAttribute('aria-hidden', 'true'); root.insertBefore(box, hitLayer); return { box, t, ch: [], cols: 0, rows: 0, dw: 0, dh: 0, dpr: 0 }; }
  const LS = mkLayer('dots-settled', tS), LT = mkLayer('dots-text', tT), LM = mkLayer('dots-move', tM);
  /* WebGL dots. ~7,000 dots is a small particle system: on a GPU a whole layer is one draw call (each dot a
     point, its circle cut out in the shader), where a 2D canvas makes the browser build and fill thousands of
     little paths every frame. The settled layer is only drawn again when something in it changed. With no real
     GPU (none, or a software one) the tiled 2D canvases do the drawing instead, as they do for the old trail
     looks. ?gl=0 forces the 2D canvases (QA). */
  const noGL = /[?&]gl=0/.test((G.location && G.location.search) || '') || ['streak', 'comet', 'after'].includes(V.trail) || V.bubble === 'crisp';
  function mkGL(L) {
    if (noGL) return null;
    const cv = doc.createElement('canvas'); cv.style.cssText = 'position:absolute;left:0;top:0';
    let gl = null;
    try { gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, failIfMajorPerformanceCaveat: true }); } catch (e) {}
    if (!gl) return null;
    const sh = (t, src) => { const x = gl.createShader(t); gl.shaderSource(x, src); gl.compileShader(x); return x; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 p; attribute vec4 c; uniform vec2 s; uniform float z; varying vec4 v; void main() { gl_Position = vec4(p.x * s.x - 1.0, 1.0 - p.y * s.y, 0.0, 1.0); gl_PointSize = z; v = c; }'));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, 'precision mediump float; varying vec4 v; uniform float zf; uniform float r; void main() { float d = length(gl_PointCoord - 0.5) * zf; float a = clamp(r - d + 0.5, 0.0, 1.0) * v.a; gl_FragColor = vec4(v.rgb * a, a); }'));
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS) || gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE)[1] < 16) return null;
    gl.useProgram(pr);
    const bP = gl.createBuffer(), bC = gl.createBuffer(), aP = gl.getAttribLocation(pr, 'p'), aC = gl.getAttribLocation(pr, 'c');
    gl.bindBuffer(gl.ARRAY_BUFFER, bP); gl.enableVertexAttribArray(aP); gl.vertexAttribPointer(aP, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, bC); gl.enableVertexAttribArray(aC); gl.vertexAttribPointer(aC, 4, gl.UNSIGNED_BYTE, true, 0, 0);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0);
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); glOff(); });
    return { cv, gl, bP, bC, s: gl.getUniformLocation(pr, 's'), z: gl.getUniformLocation(pr, 'z'), zf: gl.getUniformLocation(pr, 'zf'), r: gl.getUniformLocation(pr, 'r'), pos: new Float32Array(0), col: new Uint32Array(0), w: 0, h: 0 };
  }
  // the GPU is gone (lost context): the 2D canvases take over from the next frame
  function glOff() { for (const L of [LS, LM]) { if (L.glx) L.glx.cv.remove(); L.glx = null; L.dw = 0; } dirtyAll(); }
  LS.glx = mkGL(LS); LM.glx = LS.glx && mkGL(LM);
  if (!LM.glx && LS.glx) { LS.glx = null; } // both or neither
  // a dot's look as 4 bytes (r, g, b, a; straight alpha) for the GPU
  const rgbaK = new Map(), baseRGB = new Map(), probe1 = doc.createElement('canvas').getContext('2d', { willReadFrequently: true });
  function rgbOf(css) {
    let v = baseRGB.get(css); if (v) return v;
    probe1.canvas.width = probe1.canvas.height = 1; probe1.clearRect(0, 0, 1, 1); probe1.fillStyle = '#000'; probe1.fillStyle = css; probe1.fillRect(0, 0, 1, 1);
    const d = probe1.getImageData(0, 0, 1, 1).data; baseRGB.set(css, v = [d[0], d[1], d[2], d[3] / 255]); return v;
  }
  function keyRGBA(k) {
    let v = rgbaK.get(k); if (v != null) return v;
    let css, a;
    if (k < 16) { css = o.ink; a = Math.min(1, (k / BUCKETS) * 1.5); }
    else if (k < 4096) { const kk = k - 16, hue = ((kk / 9) | 0) - 1; css = hue >= 0 ? o.hues[hue] : o.ink; a = (kk % 9) / 8; }
    else { const kk = k - 4096; css = PCOLS[(kk / 16) | 0]; a = (kk % 16) / 10; }
    const c = rgbOf(css), A = Math.round(clamp(a * c[3], 0, 1) * 255);
    v = (c[0] | (c[1] << 8) | (c[2] << 16) | (A << 24)) >>> 0; rgbaK.set(k, v); return v;
  }
  function glDraw(L, K, XX, YY) {
    const x = L.glx, gl = x.gl;
    if (x.pos.length < 2 * N) { x.pos = new Float32Array(2 * CAP); x.col = new Uint32Array(CAP); }
    let n = 0; const pos = x.pos, col = x.col;
    for (let i = 0; i < N; i++) { const k = K[i]; if (k < 0) continue; pos[2 * n] = XX[i]; pos[2 * n + 1] = YY[i]; col[n] = keyRGBA(k); n++; }
    gl.viewport(0, 0, x.w, x.h); gl.clear(gl.COLOR_BUFFER_BIT); PERF.chunks++;
    if (!n) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, x.bP); gl.bufferData(gl.ARRAY_BUFFER, pos.subarray(0, 2 * n), gl.STREAM_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, x.bC); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(col.buffer, 0, 4 * n), gl.STREAM_DRAW);
    gl.uniform2f(x.s, 2 * DPR / x.w, 2 * DPR / x.h); const z = Math.ceil(2 * R * DPR + 3); gl.uniform1f(x.z, z); gl.uniform1f(x.zf, z); gl.uniform1f(x.r, R * DPR);
    gl.drawArrays(gl.POINTS, 0, n);
  }
  if (V.resolve === 'melt') LS.box.style.filter = 'url(#dots-goo)';
  if (V.resolve === 'glow') LS.box.style.filter = 'blur(2.4px)';
  function dirtyAll() { tS.all = tT.all = tM.all = true; }
  function layerFit(L) {
    const dw = Math.ceil(W * DPR), dh = Math.ceil(H * DPR), t = L.t;
    TS = TD / DPR;
    const cw = Math.ceil(dw / TD) + 1, chh = Math.ceil(dh / TD) + 1;
    if (cw !== t.cw || chh !== t.ch) { t.cw = cw; t.ch = chh; t.m = new Uint8Array(cw * chh); t.all = true; }
    if (L.dw === dw && L.dh === dh && L.dpr === DPR) return;
    L.box.textContent = ''; L.ch = []; L.dw = dw; L.dh = dh; L.dpr = DPR; t.all = true;
    L.box.style.width = dw / DPR + 'px'; L.box.style.height = dh / DPR + 'px';
    if (L.glx) { const x = L.glx; x.cv.width = x.w = dw; x.cv.height = x.h = dh; x.cv.style.width = dw / DPR + 'px'; x.cv.style.height = dh / DPR + 'px'; L.box.appendChild(x.cv); L.cols = L.rows = 0; return; }
    L.cols = Math.ceil(dw / CD); L.rows = Math.ceil(dh / CD);
    L.box.style.width = dw / DPR + 'px'; L.box.style.height = dh / DPR + 'px';
    for (let r = 0; r < L.rows; r++) for (let c = 0; c < L.cols; c++) {
      const dx = c * CD, dy = r * CD, w = Math.min(CD, dw - dx), h = Math.min(CD, dh - dy);
      const cv = doc.createElement('canvas'); cv.width = w; cv.height = h;
      cv.style.cssText = `position:absolute;left:${dx / DPR}px;top:${dy / DPR}px;width:${w / DPR}px;height:${h / DPR}px`;
      L.box.appendChild(cv);
      L.ch.push({ dx, dy, w, h, c0: c * CT, r0: r * CT, x0: dx / DPR, y0: dy / DPR, x1: (dx + w) / DPR, y1: (dy + h) / DPR, cv, g: cv.getContext('2d'), on: false, gr: new Map() });
    }
  }
  const tc = x => Math.floor(x / TS);
  function mark(t, x0, y0, x1, y1) {
    if (t.all) return;
    const c0 = Math.max(0, tc(x0)), c1 = Math.min(t.cw - 1, tc(x1)), r0 = Math.max(0, tc(y0)), r1 = Math.min(t.ch - 1, tc(y1));
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) { t.m[r * t.cw + c] = 1; t.any = true; }
  }
  function dirty(t, x0, y0, x1, y1) {
    if (t.all) return true; if (!t.any) return false;
    const c0 = Math.max(0, tc(x0)), c1 = Math.min(t.cw - 1, tc(x1)), r0 = Math.max(0, tc(y0)), r1 = Math.min(t.ch - 1, tc(y1));
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) if (t.m[r * t.cw + c]) return true;
    return false;
  }
  // which chunks have anything to draw; each of those is cleared (its dirty tiles) and clipped to them
  function beginAll(L) {
    const t = L.t; let n = 0;
    for (const ch of L.ch) {
      ch.on = false;
      if (!t.all) { if (!t.any) continue;
        let hit = false;
        for (let r = ch.r0; r < ch.r0 + CT && r < t.ch && !hit; r++) for (let c = ch.c0; c < ch.c0 + CT && c < t.cw; c++) if (t.m[r * t.cw + c]) { hit = true; break; }
        if (!hit) continue; }
      ch.on = true; n++; PERF.chunks++;
      const g = ch.g;
      if (t.all) { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, ch.w, ch.h); g.setTransform(DPR, 0, 0, DPR, -ch.dx, -ch.dy); continue; }
      g.setTransform(DPR, 0, 0, DPR, -ch.dx, -ch.dy); g.save(); g.beginPath();
      for (let r = ch.r0; r < ch.r0 + CT && r < t.ch; r++) for (let c = ch.c0; c < ch.c0 + CT && c < t.cw;) {
        if (!t.m[r * t.cw + c]) { c++; continue; }
        let c1 = c; while (c1 < ch.c0 + CT && c1 < t.cw && t.m[r * t.cw + c1]) c1++;
        g.rect(c * TS, r * TS, (c1 - c) * TS, TS); g.clearRect(c * TS, r * TS, (c1 - c) * TS, TS); c = c1;
      }
      g.clip();
    }
    return n;
  }
  function endAll(L) { const t = L.t; for (const ch of L.ch) if (ch.on && !t.all) ch.g.restore(); t.m.fill(0); t.any = false; t.all = false; }
  // a dot's look is one small number: ink shade (0..10), colour x alpha step (16..), or a picture colour (4096..)
  const PCOLI = new Map(), PCOLS = [], styleOf = new Map();
  const kInk = b => b, kHue = (hue, ab) => 16 + (hue + 1) * 9 + ab;
  function kPic(col, a) { let c = PCOLI.get(col); if (c == null) { PCOLI.set(col, c = PCOLS.length); PCOLS.push(col); } return 4096 + c * 16 + Math.round(a * 10); }
  function styleFor(k) {
    let s = styleOf.get(k); if (s) return s;
    if (k < 16) s = [hexA(o.ink, Math.min(1, (k / BUCKETS) * 1.5)), 1];
    else if (k < 4096) { const kk = k - 16, hue = ((kk / 9) | 0) - 1; s = [hexA(hue >= 0 ? o.hues[hue] : o.ink, (kk % 9) / 8), 1]; }
    else { const kk = k - 4096; s = [PCOLS[(kk / 16) | 0], (kk % 16) / 10]; }
    styleOf.set(k, s); return s;
  }
  // a dot goes into the path for its look in every lit chunk it overlaps
  function addDot(L, k, x, y, e) {
    const c0 = Math.max(0, Math.floor((x - e) * DPR / CD)), c1 = Math.min(L.cols - 1, Math.floor((x + e) * DPR / CD));
    const r0 = Math.max(0, Math.floor((y - e) * DPR / CD)), r1 = Math.min(L.rows - 1, Math.floor((y + e) * DPR / CD));
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
      const ch = L.ch[r * L.cols + c]; if (!ch.on) continue;
      let p = ch.gr.get(k); if (!p) ch.gr.set(k, p = new Path2D()); p.moveTo(x + R, y); p.arc(x, y, R, 0, TAU);
    }
  }
  function fillAll(L) {
    for (const ch of L.ch) { if (!ch.on || !ch.gr.size) continue; const g = ch.g;
      // always in the same order, so where two dots overlap a partial redraw blends them as a full one would
      for (const k of [...ch.gr.keys()].sort((a, b) => a - b)) { const s = styleFor(k); g.globalAlpha = s[1]; g.fillStyle = s[0]; g.fill(ch.gr.get(k)); }
      g.globalAlpha = 1; ch.gr.clear(); }
  }
  // what each dot was last drawn as, per layer: where, and its look (-1: not drawn there)
  let DSX = new Float32Array(0), DSY = DSX, DSK = new Int32Array(0), DMX = DSX, DMY = DSX, DMK = DSK, drawnN = 0;
  let SEQ = new Uint8Array(0);
  let probeA = new Float32Array(0);
  function render() {
    if (DSK.length < CAP) { DSX = new Float32Array(CAP); DSY = new Float32Array(CAP); DSK = new Int32Array(CAP).fill(-1); DMX = new Float32Array(CAP); DMY = new Float32Array(CAP); DMK = new Int32Array(CAP).fill(-1); dirtyAll(); }
    if (N !== drawnN) { for (let i = N; i < drawnN; i++) DSK[i] = DMK[i] = -1; drawnN = N; dirtyAll(); }
    layerFit(LS); layerFit(LT); layerFit(LM);
    const trail = V.trail, lines = trail === 'streak' || trail === 'comet' || trail === 'after';
    let crisp = false; for (const j of jobs.values()) if (j.kind === 'crispbubble') { crisp = true; break; }
    if (lines || crisp) tM.all = true; // the old trail looks and crisp bubbles: the move layer is drawn whole
    const bigDim = V.resolve === 'ink' ? 0.72 : V.resolve === 'glow' ? 0.35 : 0;
    const smallDim = V.resolve === 'melt' || o.quiet ? 1 : V.resolve === 'glow' ? 0.55 : 0.9;
    const pressDim = V.press === 'sink' ? 0.82 : V.press === 'dent' ? 0.72 : V.press === 'lift' ? -0.5 : 0;
    const pressMove = V.press === 'part' ? 7 : V.press === 'dent' ? 3.2 : V.press === 'lift' ? -2.5 : 0;
    const picIds = []; for (const j of jobs.values()) if (j.pic) picIds.push(j.id);
    // QA probe (off unless asked for): how visible each dot is this frame, as a dot or as the type it resolved into
    const PA = G.__dotsProbe ? (probeA.length < N ? (probeA = new Float32Array(CAP)) : probeA.fill(0, 0, N)) : null;
    const lineG = lines ? new Map() : null, er0 = R + 1;
    // pass 1: what each dot looks like now, and which tiles that changes
    for (let i = 0; i < N; i++) {
      let x = X[i], y = Y[i], k = -1, move = false;
      look: {
        if (y > H + 4 || HIDE[i]) break look;
        const pr = PRESS[i];
        if (pr > 0.01 && MODE[i] === SET) {
          x += PDX[i] * pr * pressMove; y += PDY[i] * pr * pressMove;
          if (V.press === 'lift') { x -= pr * 1.5; y -= pr * 2.5; }
        }
        let a = 1;
        if (pr > 0.01 && MODE[i] === SET) a *= 1 - pr * pressDim;
        if (MODE[i] === SET && TK[i] === TK_TEXT && HOME[i] >= 0) {
          const u = units[SU[HOME[i]]];
          a *= 1 - u.alpha * (u.run.big ? bigDim : smallDim) * (1 - SE[HOME[i]]);
          if (u.run.mute) a *= 0.62;
          a *= 1 - u.gone;
          if (PA) PA[i] = u.run.big || u.run.pts ? a : Math.max(a, u.alpha * (1 - u.gone));
          if (a <= 0.01) break look;
          k = kInk(Math.round(clamp(a, 0, 1.5) / 1.5 * BUCKETS)); break look;
        }
        if (MODE[i] === PIC) {
          move = true;
          const j = jobs.get(JOB[i]), q = j && j.pic, kk = q && q.kOf ? q.kOf[JSL[i]] : -1;
          if (kk >= 0 && q.pl.SLOT[kk] < 0) { k = kPic(q.B.COL[q.pl.ST[kk]] || o.ink, q.fade == null ? 1 : q.fade); if (PA) PA[i] = 1; break look; }
          if (PA) PA[i] = 0.5;
          k = kHue(HUE[i] >= 0 ? HUE[i] % o.hues.length : -1, 4); break look;
        }
        // a picture's dots keep its colours (dimmed) while they lie there after it ends
        if (DCOL.size) { const dc = DCOL.get(i); if (dc) { move = MODE[i] !== SET; k = kPic(dc, move ? 1 : 0.5); if (PA) PA[i] = 0.5; break look; } }
        move = MODE[i] !== SET && !(MODE[i] === TRV && now < T0[i]);
        // a crew wears its colour while working; once it heads home it is an ordinary dot again
        const hue = HUE[i] >= 0 ? HUE[i] % o.hues.length : -1;
        let alpha = TK[i] === TK_RES && MODE[i] === SET ? 0.5 : 1;
        // a picture's pile, while it gathers, looks like the pile it is
        if (MODE[i] === SET && picIds.length && picIds.includes(JOB[i])) alpha = 0.5;
        if (MODE[i] === SET && JOB[i] >= 0) { const jj = jobs.get(JOB[i]); if (jj && jj.slots[JSL[i]] && jj.slots[JSL[i]].band) alpha = 0.38; }
        alpha *= a;
        if (PA) PA[i] = alpha;
        const ab = Math.round(clamp(alpha, 0, 1) * 8);
        if (move && lineG && trail !== 'after') {
          const vx = X[i] - LX[i], vy = Y[i] - LY[i], sp = Math.hypot(vx, vy);
          if (sp > 0.6) {
            const L = Math.min(trail === 'comet' ? 26 : 9, sp * (trail === 'comet' ? 6 : 2.4)), lk = kHue(hue, ab);
            let pl = lineG.get(lk); if (!pl) lineG.set(lk, pl = new Path2D());
            pl.moveTo(x - (vx / sp) * L, y - (vy / sp) * L); pl.lineTo(x, y);
            if (trail === 'streak') { k = -1; break look; }
          }
        }
        k = kHue(hue, ab);
      }
      const ks = move ? -1 : k, km = move ? k : -1;
      if (DSK[i] !== ks || (ks >= 0 && (DSX[i] !== x || DSY[i] !== y))) {
        if (DSK[i] >= 0) mark(tS, DSX[i] - er0, DSY[i] - er0, DSX[i] + er0, DSY[i] + er0);
        if (ks >= 0) mark(tS, x - er0, y - er0, x + er0, y + er0);
        DSK[i] = ks; DSX[i] = x; DSY[i] = y;
      }
      if (DMK[i] !== km || (km >= 0 && (DMX[i] !== x || DMY[i] !== y))) {
        if (DMK[i] >= 0) mark(tM, DMX[i] - er0, DMY[i] - er0, DMX[i] + er0, DMY[i] + er0);
        if (km >= 0) mark(tM, x - er0, y - er0, x + er0, y + er0);
        DMK[i] = km; DMX[i] = x; DMY[i] = y;
      }
    }
    // pass 2: draw the dots under dirty tiles, chunk by chunk
    for (const L of [LS, LM]) {
      const t = L.t, K = L === LM ? DMK : DSK, XX = L === LM ? DMX : DSX, YY = L === LM ? DMY : DSY;
      if (L.glx) { if (t.all || t.any) glDraw(L, K, XX, YY); t.m.fill(0); t.any = false; t.all = false; continue; }
      if (L === LM && trail === 'after') { // the afterglow fades the whole layer every frame
        for (const ch of L.ch) { ch.on = true; const g = ch.g; g.setTransform(DPR, 0, 0, DPR, -ch.dx, -ch.dy); g.globalCompositeOperation = 'destination-out'; g.fillStyle = 'rgba(0,0,0,0.42)'; g.fillRect(ch.x0, ch.y0, ch.x1 - ch.x0, ch.y1 - ch.y0); g.globalCompositeOperation = 'source-over'; }
        for (let i = 0; i < N; i++) if (K[i] >= 0) addDot(L, K[i], XX[i], YY[i], er0);
        fillAll(L); t.m.fill(0); t.any = false; t.all = false; continue;
      }
      if (!beginAll(L)) { endAll(L); continue; }
      for (let i = 0; i < N; i++) if (K[i] >= 0 && dirty(t, XX[i] - er0, YY[i] - er0, XX[i] + er0, YY[i] + er0)) addDot(L, K[i], XX[i], YY[i], er0);
      fillAll(L);
      if (L === LM && (lineG || crisp)) for (const ch of L.ch) {
        const g = ch.g;
        if (lineG) { g.lineCap = 'round'; g.lineWidth = R * 2; for (const [k, p] of lineG) { const kk = k - 16, hue = ((kk / 9) | 0) - 1; g.strokeStyle = hexA(hue >= 0 ? o.hues[hue] : o.ink, (kk % 9) / 8 * (trail === 'comet' ? 0.35 : 1)); g.stroke(p); } }
        if (crisp) for (const j of jobs.values()) if (j.kind === 'crispbubble') {
          const a = clamp(Math.min((now - j.t0) / 150, (j.until - now) / 250), 0, 1);
          g.save(); g.globalAlpha = a; g.font = '600 11px ui-monospace, Menlo, monospace';
          const w = g.measureText(j.word).width + 12, x = clamp(j.x - w / 2, 6, W - w - 6), y = clamp(j.y - 10, 6, H - 30);
          g.fillStyle = o.ink; g.beginPath(); g.roundRect(x, y, w, 18, 9); g.fill();
          g.beginPath(); g.moveTo(x + 10, y + 17); g.lineTo(x + 8, y + 23); g.lineTo(x + 16, y + 17); g.fill();
          g.fillStyle = o.bg; g.fillText(j.word, x + 6, y + 13); g.restore();
        }
      }
      endAll(L);
    }

    // crisp type, per letter / word, erased locally where its dots are disturbed or missing: only letters whose
    // shade changed, and eraser marks that changed, are drawn again
    if (SEQ.length !== NS) { SEQ = new Uint8Array(NS); tT.all = true; }
    const er = P * 0.9, uy0 = run => run.base - run.asc - 6, uy1 = run => run.base + run.desc + 6;
    const crispRun = run => !(run.big && (V.resolve === 'dots' || V.resolve === 'melt')) && !run.pts;
    for (const run of runs) {
      if (!crispRun(run)) continue;
      for (const u of run.units) {
        const q = u.alpha < 0.01 || u.gone > 0.99 ? 0 : 1 + Math.round(u.alpha * (1 - u.gone) * 200);
        if (q !== u._q) { u._q = q; mark(tT, u.x0, uy0(run), u.x1, uy1(run)); }
      }
    }
    for (let s = 0; s < NS; s++) {
      const u = units[SU[s]], e = SE[s];
      const q = e < 0.04 || u.alpha < 0.01 || !crispRun(u.run) ? 0 : 1 + Math.round(Math.min(1, e * 1.15) * 60);
      if (q !== SEQ[s]) { SEQ[s] = q; mark(tT, SX[s] - er, SY[s] - er, SX[s] + er, SY[s] + er); }
    }
    if (beginAll(LT)) for (const ch of LT.ch) {
      if (!ch.on) continue; const g = ch.g;
      const meets = (x0, y0, x1, y1) => x1 > ch.x0 && x0 < ch.x1 && y1 > ch.y0 && y0 < ch.y1 && dirty(tT, x0, y0, x1, y1);
      for (const run of runs) {
        if (!crispRun(run)) continue;
        let set = false;
        for (const u of run.units) {
          if (!u._q || !meets(u.x0, uy0(run), u.x1, uy1(run))) continue;
          if (!set) { g.font = run.font; g.letterSpacing = run.ls || '0px'; g.fillStyle = run.color || (run.mute ? o.mute : o.ink); set = true; }
          g.save(); g.globalAlpha = u.alpha * (1 - u.gone);
          g.beginPath(); g.rect(u.x0, uy0(run), u.x1 - u.x0, run.asc + run.desc + 12); g.clip();
          g.fillText(run.text, run.x, run.base);
          g.restore();
        }
      }
      g.globalCompositeOperation = 'destination-out';
      for (let s = 0; s < NS; s++) {
        if (!SEQ[s] || !meets(SX[s] - er, SY[s] - er, SX[s] + er, SY[s] + er)) continue;
        g.globalAlpha = (SEQ[s] - 1) / 60;
        g.drawImage(eraser, SX[s] - er, SY[s] - er, er * 2, er * 2);
      }
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    }
    endAll(LT);
  }

  /* ----- loop ----- */
  let fpsT = performance.now(), fpsN = 0, fps = 60, slowT = 0, slowFrom = performance.now() + 8000;
  function loop(t) {
    if (!running) return;
    requestAnimationFrame(loop);
    if (!visible) { last = t; return; }
    // 60 steps a second is plenty for dots: a 120Hz screen draws every other frame
    if (t - last < 12) return;
    // the dots run on their own clock: a slow frame (the page busy laying out) pauses them, never makes them jump
    const dt = Math.min(48, Math.max(1, t - last)); last = t; frameN++;
    // a machine that can't hold ~40fps for a few seconds draws at 1x from then on (a quarter of the pixels).
    // Not while the page is laying itself out (boot, a resize), when slow frames are normal
    if (t > slowFrom) { slowT = dt > 25 ? slowT + dt : Math.max(0, slowT - dt * 2); if (slowT > 4000 && DPR > 1) { slowDPR = 1; slowT = 0; sizeCanvas(); } }
    now += dt;
    fpsN++; if (t - fpsT > 1000) { fps = fpsN * 1000 / (t - fpsT); fpsN = 0; fpsT = t; }
    const t0 = performance.now();
    demoStep(); applyHand(dt);
    routeFrame = 0; schedule(dt); const t1 = performance.now();
    integrate(dt); const t2 = performance.now();
    updateUnits(dt); render(); const t3 = performance.now();
    PERF.n++; PERF.sched += t1 - t0; PERF.integ += t2 - t1; PERF.render += t3 - t2;
    if (t3 - t0 > PERF.worst) { PERF.worst = t3 - t0; PERF.worstAt = [+(t1 - t0).toFixed(1), +(t2 - t1).toFixed(1), +(t3 - t2).toFixed(1), stats.routes - PERF.r0]; }
    PERF.r0 = stats.routes;
  }
  function subT(k, t) { const n = performance.now(), d = n - t; if (d > (PERF.sub[k] || 0)) PERF.sub[k] = +d.toFixed(1); return n; }
  const PERF = { sub: {}, n: 0, sched: 0, integ: 0, render: 0, chunks: 0, worst: 0, worstAt: null, r0: 0, routes0: 0, routeMs0: 0, t0: 0 };

  if (G.IntersectionObserver) new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(root);
  let rsT = 0;
  // a new width lays the page out again (reading pages: quick straight moves, nothing crawls across the prose);
  // a small change in height only stretches the page; a big one lays it out again
  G.addEventListener('resize', () => {
    const r = root.getBoundingClientRect(), wide = Math.abs(r.width - W) > 2, h = Math.round(r.height);
    clearTimeout(rsT);
    if (!wide && Math.abs(h - H) <= Math.max(90, H * 0.1)) { stretchTo(h); return; }
    rsT = setTimeout(() => relayout(false, o.noDepot), 150);
  });
  setup();
  requestAnimationFrame(t => { last = t; loop(t); });

  return {
    get N() { return N; },
    // QA: draw everything again from scratch (the tile renderer must match it exactly)
    redrawAll() { dirtyAll(); render(); },
    canvases() { return [LS, LT, LM].flatMap(L => L.ch.map(c => c.cv)); },
    get gl() { return !!LS.glx; },
    get dpr() { return DPR; },
    perf(reset) { const r = { frames: PERF.n, sched: +(PERF.sched / PERF.n).toFixed(2), integ: +(PERF.integ / PERF.n).toFixed(2), render: +(PERF.render / PERF.n).toFixed(2), chunks: +(PERF.chunks / PERF.n).toFixed(1), of: LS.ch.length * 3, worst: +PERF.worst.toFixed(1), worstAt: PERF.worstAt, sub: PERF.sub, routesPerS: +((stats.routes - PERF.routes0) / ((now - PERF.t0) / 1000)).toFixed(1), routeMsPerS: +((stats.routeMs - PERF.routeMs0) / ((now - PERF.t0) / 1000)).toFixed(1) }; if (reset) { PERF.sub = {}; PERF.n = PERF.sched = PERF.integ = PERF.render = PERF.chunks = PERF.worst = 0; PERF.routes0 = stats.routes; PERF.routeMs0 = stats.routeMs; PERF.t0 = now; } return r; },
    stats() {
      let set = 0, trv = 0, knk = 0, picN = 0, txt = 0, res = 0, job = 0, owners = 0;
      for (let i = 0; i < N; i++) { if (MODE[i] === SET) set++; else if (MODE[i] === TRV) trv++; else if (MODE[i] === KNK) knk++; else picN++; if (TK[i] === TK_TEXT) txt++; else if (TK[i] === TK_RES) res++; else job++; }
      const seen = new Set(); let dup = 0;
      for (let s = 0; s < NS; s++) { const i = SOWN[s]; if (i >= 0) { owners++; if (seen.has(i)) dup++; seen.add(i); } }
      const hlJobs = [...jobs.values()].filter(j => j.kind === 'hl').length, builds = [...jobs.values()].filter(j => j.kind === 'build').length;
      let strays = 0; for (let i = 0; i < N; i++) strays += STRAY[i];
      return Object.assign({ N, slots: NS, strays, settled: set, travelling: trv, knocked: knk, playing: picN, textBound: txt, freeDots: res, piles: piles().map(q => q.dots.length).sort((a, b) => b - a).join(','), jobBound: job, owners, dupOwners: dup, builds, highlights: hlJobs, fps: Math.round(fps), ready: +(units.reduce((a, u) => a + u.ready, 0) / Math.max(1, units.length)).toFixed(3), colored: colored.map(c => c.state).join(',') }, stats);
    },
    setLayout,
    // how far along the words of the runs matching fn are (0..1)
    progress(fn) { let a = 0, n = 0; for (const u of units) if (fn(u.run)) { a += u.ready; n++; } return n ? a / n : 1; },
    // fade the words of matching runs out (1) or back in (0); their dots stay put
    fade(fn, to) { for (const u of units) if (fn(u.run)) u.goneT = to; },
    // sample a coming layout's words a few per frame ahead of time, so switching to it doesn't stall
    warm(fn) {
      const todo = fn(W, H, P).filter(r => !r.pts && r.text);
      return new Promise(res => {
        let k = 0;
        const step = () => { const t0 = performance.now(); while (k < todo.length && performance.now() - t0 < 6) { const r = todo[k++]; sampleRun(Object.assign({}, r), P, thrOf(r)); } if (k < todo.length) requestAnimationFrame(step); else res(); };
        step();
      });
    },
    probe() { return { N, W, H, X, Y, PA: probeA }; },
    // QA: for dots slowed a long time, follow who-is-in-front-of-whom to the front of the line and say what it is
    chains() { const heads = {}, ex = []; let cycles = 0;
      for (let i = 0; i < N; i++) { if (MODE[i] !== TRV || WAIT[i] < 1500) continue; let q = i, seen = new Set();
        while (BLKBY.has(q) && MODE[q] === TRV && WAIT[q] > 300 && !seen.has(q)) { seen.add(q); q = BLKBY.get(q); }
        if (seen.has(q)) { cycles++; continue; }
        const d = q, k = MODE[d] === SET ? 'set' + (TK[d] === TK_TEXT ? 'T' : TK[d] === TK_RES ? (FC[d] >= 0 ? 'R' : 'R?') : 'J') : MODE[d] === TRV ? (now < T0[d] ? 'notyet' : DIRECT[d] ? 'direct' : 'trv' + Math.round(WAIT[d])) : MODE[d] === KNK ? 'knk' : 'pic';
        heads[k] = (heads[k] || 0) + 1; if (ex.length < 3) ex.push({ i, head: d, k, x: +(X[d] / P).toFixed(1), y: +(Y[d] / P).toFixed(1), hx: +(X[i] / P).toFixed(1), hy: +(Y[i] / P).toFixed(1), len: seen.size }); }
      return { heads, cycles, ex }; },
    leaving() { let trvW = 0, trv = 0; for (const i of TRACK) { if (MODE[i] === TRV) { trv++; if (WAIT[i] > 300) trvW++; } } let home = 0; for (const i of TRACK) if (MODE[i] === SET && LEAVE.get(i) == null) home++; const by = {}; for (const i of TRACK) if (MODE[i] === TRV && WAIT[i] > 300) { const j = BLKBY.get(i); const k = j == null ? '?' : (MODE[j] === TRV ? (now < T0[j] ? 'notyet' : WAIT[j] > 300 ? 'trvWaiting' : 'trvMoving') : MODE[j] === SET ? (LEAVE.has(j) ? 'lingering' : TK[j] === TK_TEXT ? 'text' : TK[j] === TK_RES ? 'rest' : 'job') : 'other') + (TRACK.includes(j) ? '*' : ''); by[k] = (by[k] || 0) + 1; }
      return { leave: LEAVE.size, tracked: TRACK.length, trv, trvW, settledAfter: home, by }; },
    // QA: dots sitting on top of each other (outside pictures), split by what they're doing, and who is stuck waiting
    crowd() { const m = new Map(), o = { trvTrv: 0, trvSet: 0, setSet: 0, waiting: 0, maxWait: 0, trv: 0 }, cell = 2 * P;
      for (let i = 0; i < N; i++) { if (HIDE[i] || MODE[i] === PIC || MODE[i] === KNK) continue; if (MODE[i] === TRV) { o.trv++; if (WAIT[i] > 300) o.waiting++; o.maxWait = Math.max(o.maxWait, Math.round(WAIT[i])); }
        const k = Math.floor(X[i] / cell) * 100003 + Math.floor(Y[i] / cell); (m.get(k) || m.set(k, []).get(k)).push(i); }
      for (const [k, l] of m) { const cx = Math.floor(k / 100003), cy = k - cx * 100003;
        for (let dx = 0; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) { if (dx === 0 && dy < 0) continue; const l2 = dx || dy ? m.get((cx + dx) * 100003 + cy + dy) : l; if (!l2) continue;
          for (let a = 0; a < l.length; a++) for (let b = (l2 === l ? a + 1 : 0); b < l2.length; b++) { const i = l[a], j = l2[b];
            if (Math.hypot(X[i] - X[j], Y[i] - Y[j]) < 0.45 * P) { const t = (MODE[i] === TRV) + (MODE[j] === TRV); if (t === 2) o.trvTrv++; else if (t === 1) o.trvSet++; else o.setSet++;
              const why = d => MODE[d] !== TRV ? 'set' + (TK[d] === TK_TEXT ? 'T' : TK[d] === TK_RES ? 'R' : 'J') : now < T0[d] ? 'wait0' : DIRECT[d] ? 'direct' : WAIT[d] >= 600 ? 'slowed' : (PTS[d] && PCUM[d] && PCUM[d][PCUM[d].length - 1] - 0 < 2.5 * P) ? 'short' : 'lane';
              const key = [why(i), why(j)].sort().join('+'); (o.kinds || (o.kinds = {}))[key] = (o.kinds[key] || 0) + 1; if (key === 'patient+patient' && (o.ex || (o.ex = [])).length < 4) { const d = q => ({ q, x: +(X[q] / P).toFixed(2), y: +(Y[q] / P).toFixed(2), hd: [+HDX[q].toFixed(2), +HDY[q].toFixed(2)], w: Math.round(WAIT[q]), blk: BLKBY.get(q), job: JOB[q], tk: TK[q], tx: Math.round(TX[q] / P), ty: Math.round(TY[q] / P) }); o.ex.push([d(i), d(j)]); } } } } }
      return o; },
    dbg(i) { return { tk: TK[i], mode: MODE[i], hide: HIDE[i], land: LAND[i], mrg: MRG[i], home: HOME[i], sown: HOME[i] >= 0 ? SOWN[HOME[i]] : null, x: X[i], y: Y[i] }; },
    hidden() { let n = 0; for (let i = 0; i < N; i++) n += HIDE[i]; return n; },
    highlight(i) { const r = runs.filter(r => r.href)[i]; if (r) requestHighlight(r, true); },
    build() { return !!startBuild(null); },
    runs() { return runs.map(r => ({ text: r.text, x: r.x, base: r.base, w: r.w, asc: r.asc, href: r.href || null, big: !!r.big })); },
    stop() { running = false; },
    diag() { const out = []; for (let i = 0; i < N; i++) if (MODE[i] === TRV && now >= T0[i] && Math.abs(X[i] - LX[i]) > 0.2 && Math.abs(Y[i] - LY[i]) > 0.2) out.push({ i, tk: TK[i], job: JOB[i] >= 0 ? (jobs.get(JOB[i]) || {}).kind : null, direct: DIRECT[i], pts: PTS[i] && PTS[i].map(v => Math.round(v)) }); return out.slice(0, 6); },
    pool(team) { const o = { res: 0, depotExposed: 0, depotBuried: 0, loose: 0, trv: 0, knk: 0, other: 0, reliefs: reliefs.length, N };
      for (let i = 0; i < N; i++) { if (TK[i] !== TK_RES || HUE[i] !== team) continue; o.res++;
        if (MODE[i] === TRV) o.trv++; else if (MODE[i] === KNK) o.knk++; else if (FC[i] >= 0 && inDepotCell(FC[i])) { if (exposed(i)) o.depotExposed++; else o.depotBuried++; } else if (FC[i] >= 0) o.loose++; else o.other++; }
      return o; },
    travIdx() { const o = []; for (let i = 0; i < N; i++) if (MODE[i] === TRV && now >= T0[i] && !DIRECT[i]) o.push(i); return o; },
    trav() { const o = []; for (let i = 0; i < N; i++) if (MODE[i] === TRV) o.push([Math.round(X[i]), Math.round(Y[i]), TK[i], Math.round(TX[i]), Math.round(TY[i]), HUE[i], +(SPD[i] || 0).toFixed(2)]); return o; },
    holes() { let h = 0, fl = 0; for (let c = 0; c < OCW; c++) { if (FBASE[c] < 0) continue; let above = false; for (let r = FTOP; r < OCH; r++) { const k = r * OCW + c; if (RESTBLK[k]) break; const i = FOCC[k]; const solid = i >= 0 && MODE[i] === SET; if (solid) above = true; else if (above) { h++; if (i >= 0) fl++; } } } return { holes: h, bookedNotThere: fl }; },
    scene(k) { const j = startBuild(null, k); return j ? j.id : -1; },
    floor() { return { mounds: ANC.map(a => ({ x: a.c * P, ht: a.ht, h: FBASE[a.c] - surfaceRow(a.c) })), top: FTOP * P, spots: recentSpots.slice() }; },
    // pictures: force one now (?pic= does this at load), and what they're up to
    pic(key) { if (!PICS) return null; const e = picFind(key); picQ.force = key; picQ.forceT0 = now; picQ.next = now; return e ? e.key : null; },
    pics() {
      return { list: PICS ? PICS.list.length : 0, next: Math.round(picQ.next - now), busy: picQ.busy, last: picQ.last, free: picFree(), seen: picQ.seen.length, cap: picCap(), book: BOOK && { key: BOOK.e.key, N: BOOK.e.N, wait: Math.round(now - BOOK.t0) },
        active: [...jobs.values()].filter(j => j.pic).map(j => { const q = j.pic; let here = 0; for (const s of j.slots) if (s.dot >= 0 && s.arrived) here++;
          return { key: q.e.key, half: !!q.e.half, N: q.e.N, phase: q.phase, ending: q.ending, need: q.e.need, slots: j.slots.length, here, staffed: j.slots.filter(s => s.dot >= 0).length, ready: q.ready, crew: q.crew ? q.crew.length : 0, age: Math.round(now - j.t0), t: q.t0 ? Math.round(now - q.t0) : 0, dur: Math.round(q.dur || 0), start: Math.round(q.start || 0), box: j.box }; }) };
    },
    // QA: which pictures this screen could place right now (open space ignores dots on hand)
    // QA: how many places a box of w x h cells fits right now (words, jobs and margins counted)
    space(w, h) { let n = 0; for (let y = 3 * P; y + h * P < H - 3 * P; y += P) for (let x = 3 * P; x + w * P < W - 3 * P; x += P) if (fits(x, y, w * P, h * P, 2) && !inDepot(x, y, w * P, h * P)) n++; return n; },
    picList() { return PICS ? PICS.list.map(e => ({ key: e.key, file: e.file, v: e.v, assets: e.assets, half: !!e.half, intro: e.intro, loop: e.loop, N: e.N, need: e.need, cols: e.cols, rows: e.rows, bw: e.bw, bh: e.bh, alt: e.alt, live: e.live })) : []; },
    picsFit() { return PICS ? PICS.list.filter(e => picFitsScreen(e) && picSpot(e)).map(e => e.key) : []; },
    sceneIndex(id) { return ALL.findIndex(sc => sc.id === id); },
    job(id) { const j = jobs.get(id); return j ? { fi: j.fi, n: j.frames.length, f: +jobFill(j).toFixed(2), age: Math.round(now - j.t0) } : null; },
    debug() { return [...jobs.values()].map(j => ({ kind: j.kind, team: j.team, n: j.slots.length, filled: +jobFill(j).toFixed(2), run: j.run && j.run.text, tints: [...new Set(j.slots.map(s => s.dot >= 0 ? HUE[s.dot] : 'x'))].join('/'), age: Math.round(now - j.t0), shown: Math.round(j.shown), unst: j.slots.filter(s => s.dot < 0).length, trv: j.slots.filter(s => s.dot >= 0 && MODE[s.dot] === TRV).length, knk: j.slots.filter(s => s.dot >= 0 && MODE[s.dot] === KNK).length, setNotArr: j.slots.filter(s => s.dot >= 0 && MODE[s.dot] === SET && !s.arrived).length, wrongJob: j.slots.filter(s => s.dot >= 0 && (JOB[s.dot] !== j.id || TK[s.dot] !== TK_JOB)).length, maxLeft: Math.round(Math.max(0, ...j.slots.filter(s => s.dot >= 0 && MODE[s.dot] === TRV).map(s => T0[s.dot] + DUR[s.dot] - now))) })); },
  };
}

G.Dots = { create, textShape, iconShape };
})(window);
