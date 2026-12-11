/* reading views (option C, "Rail"): the HTML for an article and the Writing index, and the little dot
   instruments that live on them: the rail (a dot map of the whole post in the left margin), the phone
   progress bar, the month strips on the index. Each instrument can also hand over its dots as points,
   so the page's real dots can pour into exactly that shape before the canvas takes over. */
(function (G) {
'use strict';
const ZM = G.DOTS_ZOOM || 1, P = 5 * ZM, R = 1.45 * ZM, TAU = Math.PI * 2; // the lattice, at the site's zoom
const C = { ink: '#ebe6dc', muted: '#7f7b73', faint: '#3a3935', o: '#ff5a1f', b: '#4c8dff', g: '#38d98a' };
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const snap = v => Math.round(v / P) * P;
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const fmtLong = iso => { const d = new Date(iso); return `${MONTH[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`; };
const fmtMY = iso => { const d = new Date(iso); return `${MON[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };

function canvas(el) {
  const ctx = el.getContext('2d'), o = { el, ctx, w: 0, h: 0 };
  o.fit = () => {
    const r = el.getBoundingClientRect(), dpr = Math.min(2, G.devicePixelRatio || 1);
    o.w = Math.round(r.width); o.h = Math.round(r.height);
    el.width = Math.max(1, Math.round(o.w * dpr)); el.height = Math.max(1, Math.round(o.h * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); return o;
  };
  o.clear = () => ctx.clearRect(0, 0, o.w, o.h);
  return o.fit();
}
// points [x, y, color, alpha]
function draw(ctx, pts) {
  const groups = new Map();
  for (const p of pts) { const k = (p[2] || C.ink) + '|' + (p[3] == null ? 1 : p[3]); let g = groups.get(k); if (!g) groups.set(k, g = []); g.push(p); }
  for (const [k, g] of groups) {
    const [c, a] = k.split('|'); ctx.globalAlpha = +a; ctx.fillStyle = c; ctx.beginPath();
    for (const p of g) { ctx.moveTo(p[0] + R, p[1]); ctx.arc(p[0], p[1], R, 0, TAU); }
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
function loop(fn) {
  let on = false, dead = false;
  const tick = now => { if (!dead && fn(now)) requestAnimationFrame(tick); else on = false; };
  return { kick() { if (!on && !dead) { on = true; requestAnimationFrame(tick); } }, kill() { dead = true; } };
}
const toClient = (cv, pts) => { const r = cv.el.getBoundingClientRect(); return pts.map(p => [r.left + p[0], r.top + p[1]]); };

/* ---------- html ---------- */
// route links: real paths on a server (/posts/<slug>/), hashes from a file (the page sets DotsHref)
const routeA = v => `href="${window.DotsHref ? window.DotsHref(v) : v == null ? '#/' : v === 'writing' ? '#/writing' : '#/posts/' + v}" data-r="${v == null ? '' : v}"`;
const header = () => `<header class="top"><a class="name" ${routeA(null)}>Matthew Edelen</a><nav><a class="wr" ${routeA('writing')}>Writing</a></nav></header>`;
function articleHtml(p, next) {
  const body = p.html.replace(/<\/p>\s*$/, '<span class="tomb" role="img" aria-label="End"></span></p>');
  return `${header()}
<div class="bar fade"><div class="lab"></div><canvas aria-hidden="true"></canvas></div>
<div class="layout">
  <aside class="railcol fade" aria-label="Sections"><div class="rail"><canvas aria-hidden="true"></canvas><nav class="labels"></nav><div class="pct"></div></div></aside>
  <main class="col">
    <div class="head"><div class="meta"><span>${fmtLong(p.date)}</span><span>${p.mins} min read</span></div><h1>${p.title}</h1><p class="dek">${p.desc}</p></div>
    <article class="prose fade">${body}</article>
    <nav class="after fade"><a ${routeA('writing')}><small>Back to</small><span>All writing</span></a><a class="nx" ${routeA(next.slug)}><small>Next</small><span>${next.title}</span></a></nav>
  </main>
</div>`;
}
const monthsSince = iso => { const d = new Date(iso); return (d.getUTCFullYear() - 2023) * 12 + d.getUTCMonth() - 4; }; // since May 2023, the first post
function indexHtml(posts) {
  const y0 = new Date(posts[posts.length - 1].date).getUTCFullYear(), y1 = new Date(posts[0].date).getUTCFullYear();
  const rows = posts.map(p => `<a class="row" ${routeA(p.slug)}><canvas class="strip" data-m="${monthsSince(p.date)}" aria-hidden="true"></canvas><span class="t"><span>${p.title}</span><span class="d">${p.desc}</span></span><time>${fmtMY(p.date)}</time></a>`).join('');
  return `${header()}
<div class="layout ix"><main class="col">
  <div class="head"><h1>Writing</h1><p class="dek">${posts.length} posts, ${y0}–${y1}. Newest first; each row’s dots are the months since the first post.</p></div>
  <div class="scale fade"><canvas aria-hidden="true"></canvas></div>
  <div class="list fade">${rows}</div>
  <div class="end"></div>
</main></div>`;
}

/* ---------- the rail ---------- */
function mountArticle(root) {
  const art = root.querySelector('.prose'), blocks = [...art.children];
  const heads = blocks.filter(b => b.tagName === 'H2');
  const rail = root.querySelector('.rail'), railcol = root.querySelector('.railcol'), bar = root.querySelector('.bar');
  let model = null, cv = null, labels = [], marker = null;
  const COLS = 14, X0 = 15;
  // every block's line boxes, so the dots take the real shape of the text
  function measureBlocks() {
    const ar = art.getBoundingClientRect(), colL = ar.left, colW = ar.width, sy = scrollY;
    return blocks.map(el => {
      const r = el.getBoundingClientRect(), tag = el.tagName;
      const type = tag === 'H2' ? 'h' : tag === 'BLOCKQUOTE' ? 'q' : tag === 'PRE' ? 'c' : tag === 'FIGURE' ? 'i' : (tag === 'UL' || tag === 'OL') ? 'l' : 'p';
      let lines = [];
      if (type === 'i') lines = [{ l: 0, r: 1, n: Math.max(2, Math.round(r.height / 34)) }];
      else {
        const rg = document.createRange(); rg.selectNodeContents(type === 'h' ? el.querySelector('.ht') || el : el);
        const map = new Map();
        for (const q of rg.getClientRects()) {
          if (q.width < 1 || q.height < 4) continue;
          const k = Math.round((q.top + q.bottom) / 2 / 6), m = map.get(k) || { l: 1e9, r: -1e9 };
          m.l = Math.min(m.l, q.left); m.r = Math.max(m.r, q.right); map.set(k, m);
        }
        lines = [...map.values()].map(m => ({ l: (m.l - colL) / colW, r: (m.r - colL) / colW, n: 1 }));
        if (!lines.length) lines = [{ l: 0, r: 0.5, n: 1 }];
      }
      return { el, type, top: r.top + sy, bottom: r.bottom + sy, lines };
    });
  }
  // k text lines per dot row (so the whole post fits), a blank row between blocks
  function build(cols, maxRows) {
    const bs = measureBlocks();
    const nLines = bs.reduce((a, b) => a + b.lines.reduce((x, l) => x + l.n, 0), 0);
    let k = 1; while (Math.ceil(nLines / k) + bs.length > maxRows && k < 16) k++;
    const rows = [];
    bs.forEach((b, bi) => {
      const ls = []; b.lines.forEach(l => { for (let i = 0; i < l.n; i++) ls.push(l); });
      const nr = b.type === 'h' ? 1 : Math.max(1, Math.round(ls.length / k));
      for (let r = 0; r < nr; r++) {
        const chunk = ls.slice(Math.floor(r * ls.length / nr), Math.floor((r + 1) * ls.length / nr));
        if (!chunk.length) continue;
        const l = Math.min(...chunk.map(c => c.l)), rr = Math.max(...chunk.map(c => c.r));
        let c0 = Math.max(0, Math.round(l * cols)), c1 = Math.min(cols - 1, Math.round(rr * cols) - 1);
        if (b.type === 'h') { c0 = 0; c1 = Math.min(cols - 1, Math.max(2, c1)); }
        if (b.type === 'q') c0 = Math.max(c0, 2);
        const cells = [];
        for (let c = c0; c <= c1; c++) if (b.type !== 'i' || (c + r) % 2 === 0) cells.push(c);
        if (b.type === 'q') cells.unshift(0);
        rows.push({ cells, b, frac: (r + 0.5) / nr });
      }
      if (bi < bs.length - 1) rows.push(null);
    });
    return { rows, bs };
  }
  function setupRail() {
    if (getComputedStyle(railcol).display === 'none') { model = null; return; }
    cv = canvas(rail.querySelector('canvas'));
    model = build(COLS, Math.floor((cv.h - 10) / P));
    const labs = rail.querySelector('.labels'); labs.innerHTML = ''; labels = [];
    model.rows.forEach((row, i) => {
      if (!row || row.b.type !== 'h') return;
      const a = document.createElement('a'); a.href = '#' + row.b.el.id;
      a.innerHTML = '<span class="n">' + esc(row.b.el.dataset.num || '') + '</span>' + esc((row.b.el.querySelector('.ht') || row.b.el).textContent);
      // short sections sit close on the rail: keep their labels from overlapping
      const top = Math.max(5 + i * P - 7, labels.length ? labels[labels.length - 1].top + 16 : -1e9);
      a.style.top = top + 'px';
      a.addEventListener('click', e => { e.preventDefault(); row.b.el.scrollIntoView({ behavior: 'smooth' }); });
      labs.append(a); labels.push({ a, b: row.b, top });
    });
    marker = null; paint();
  }
  // the rail's dots: [x, y, color, alpha] in canvas px
  function railPoints() {
    const vt = scrollY, vb = scrollY + innerHeight, pts = [];
    model.rows.forEach((row, i) => {
      if (!row) return;
      const b = row.b, y = 5 + i * P, ry = b.top + (b.bottom - b.top) * row.frac, inView = ry >= vt && ry <= vb, read = ry < vt;
      const hue = b.type === 'q' ? C.b : b.type === 'c' ? C.g : null;
      for (const c of row.cells) {
        const x = X0 + c * P;
        if (b.type === 'q' && c === 0) { pts.push([x, y, C.b, inView ? 1 : 0.45]); continue; }
        if (inView) pts.push([x, y, hue || C.ink]);
        else if (read) pts.push([x, y, C.muted, b.type === 'h' ? 1 : 0.75]);
        else pts.push([x, y, b.type === 'h' ? C.muted : C.faint]);
      }
    });
    return pts;
  }
  function paint() {
    if (!model) return false;
    const mid = scrollY + innerHeight * 0.35, pts = railPoints();
    let curRow = 0; model.rows.forEach((row, i) => { if (row && row.b.top + (row.b.bottom - row.b.top) * row.frac <= mid) curRow = i; });
    // the marker: an orange dot left of the rail, walking down the lattice to where you are
    const ty = 5 + curRow * P;
    marker = marker == null ? ty : marker + (ty - marker) * 0.25;
    cv.clear(); draw(cv.ctx, pts); draw(cv.ctx, [[X0 - 2 * P - 3, snap(marker - 5) + 5, C.o]]);
    let cur = null; for (const l of labels) if (l.b.top <= mid + 4) cur = l;
    labels.forEach(l => l.a.classList.toggle('on', l === (cur || labels[0])));
    const pct = rail.querySelector('.pct'), a0 = model.bs[0].top, a1 = model.bs[model.bs.length - 1].bottom;
    pct.textContent = Math.round(clamp((scrollY + innerHeight * 0.65 - a0) / (a1 - a0 - innerHeight * 0.35), 0, 1) * 100) + '% read';
    return Math.abs(ty - marker) > 0.5;
  }
  // drag or click the rail to jump
  const rc = rail.querySelector('canvas');
  const jump = e => {
    if (!model) return;
    const r = rc.getBoundingClientRect(); let j = clamp(Math.round((e.clientY - r.top - 5) / P), 0, model.rows.length - 1);
    while (!model.rows[j] && j > 0) j--;
    const row = model.rows[j]; if (!row) return;
    scrollTo({ top: row.b.top + (row.b.bottom - row.b.top) * row.frac - innerHeight * 0.3, behavior: e.type === 'click' ? 'smooth' : 'auto' });
  };
  rc.addEventListener('click', jump); rc.addEventListener('pointermove', e => { if (e.buttons === 1) jump(e); });

  /* phones: a dot progress bar */
  let bcv = null, bpos = null;
  function setupBar() {
    if (getComputedStyle(bar).display === 'none') { bcv = null; return; }
    bcv = canvas(bar.querySelector('canvas'));
    const ar = art.getBoundingClientRect(), a0 = ar.top + scrollY, a1 = a0 + ar.height;
    bpos = { n: Math.floor((bcv.w - 2) / P), a0, a1, heads: heads.map(h => (h.getBoundingClientRect().top + scrollY - a0) / (a1 - a0)) };
    paintBar();
  }
  function barPoints() {
    const { n, a0, a1, heads: hs } = bpos, p = clamp((scrollY + innerHeight * 0.35 - a0) / (a1 - a0), 0, 1), on = Math.round(p * (n - 1)), pts = [];
    for (let i = 0; i < n; i++) pts.push([3 + i * P, 7, i < on ? C.ink : C.faint]);
    hs.forEach(h => { const i = Math.round(h * (n - 1)); pts.push([3 + i * P, 2, i <= on ? C.muted : C.faint]); });
    pts.push([3 + on * P, 7, C.o]);
    return pts;
  }
  function paintBar() {
    if (!bcv) return false;
    bcv.clear(); draw(bcv.ctx, barPoints());
    let cur = heads[0]; for (const h of heads) if (h.getBoundingClientRect().top < innerHeight * 0.35) cur = h;
    const lab = bar.querySelector('.lab'), t = cur ? '<b>' + esc(cur.dataset.num || '') + '</b>&nbsp;&nbsp;' + esc((cur.querySelector('.ht') || cur).textContent) : '';
    if (lab.innerHTML !== t) lab.innerHTML = t;
    return false;
  }

  const L = loop(() => paint()), M = loop(() => paintBar());
  const onScroll = () => { L.kick(); M.kick(); };
  let rt = 0; const setup = () => { setupRail(); setupBar(); };
  const later = () => { clearTimeout(rt); rt = setTimeout(setup, 150); };
  addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', later);
  art.querySelectorAll('img').forEach(im => im.addEventListener('load', later)); // images move the text when they load
  setup();
  return {
    // the instrument's dots in client px (for the page's dots to pour into)
    points() { if (model) return toClient(cv, railPoints()); if (bcv) return toClient(bcv, barPoints()); return []; },
    destroy() { L.kill(); M.kill(); clearTimeout(rt); removeEventListener('scroll', onScroll); removeEventListener('resize', later); },
  };
}

/* ---------- the index: one dot per month since the first post ---------- */
function mountIndex(root, posts) {
  const all = posts.map(p => monthsSince(p.date)), N = Math.max(...all) + 1;
  const yearStart = m => (m + 4) % 12 === 0;
  const strips = [];
  root.querySelectorAll('.strip').forEach(c => {
    c.style.width = (N * 2 * P + 2) + 'px'; c.style.height = '22px';
    const cv = canvas(c), me = +c.dataset.m, pts = [];
    for (let m = 0; m < N; m++) {
      const x = 3 + m * 2 * P;
      if (m === me) for (let k = 0; k < 4; k++) pts.push([x, 18 - k * P, C.o]);
      else pts.push([x, 18, all.includes(m) ? C.muted : '#2e2d2a']);
    }
    draw(cv.ctx, pts); strips.push({ cv, pts });
    const row = c.closest('.row');
    row.addEventListener('pointerenter', () => { cv.clear(); draw(cv.ctx, pts.map(p => [p[0], p[1], p[2] === C.o ? C.o : p[2] === C.muted ? C.ink : C.faint])); });
    row.addEventListener('pointerleave', () => { cv.clear(); draw(cv.ctx, pts); });
  });
  // the scale above: years in the dot font over their January
  const sc = root.querySelector('.scale canvas'); sc.style.width = (N * 2 * P + 4) + 'px'; sc.style.height = '30px';
  const scv = canvas(sc), spts = [];
  for (let m = 0; m < N; m++) if (yearStart(m) || m === 0) {
    const yy = String(2023 + Math.floor((m + 4) / 12)).slice(2), sh = G.Dots.textShape(yy);
    const x = Math.max(0, Math.min(3 + m * 2 * P - 2, N * 2 * P + 4 - sh.w * P - 4));
    for (const [cx, cy] of sh.cells) spts.push([x + cx * P, 2 + cy * P, C.muted]);
  }
  draw(scv.ctx, spts);
  return {
    points() { const out = toClient(scv, spts); for (const s of strips) out.push(...toClient(s.cv, s.pts)); return out.filter(p => p[1] < innerHeight - 10); },
    destroy() {},
  };
}

G.DotsViews = { articleHtml, indexHtml, mountArticle, mountIndex };
})(window);
