/* page content + layout. Everything here becomes dots; positions are in CSS px. */
(function (G) {
'use strict';
const mc = document.createElement('canvas').getContext('2d');
const meas = (font, t) => { mc.font = font; return mc.measureText(t).width; };
const slug = s => s.toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, '').replace(/ /g, '-');
const C = G.DotsContent;
const POSTS = C.posts.map(([t, d, label, real]) => ({ t, d, label, href: 'https://mteam.space/posts/' + slug(real || t) }));
const LINKS = C.links;
// about text -> lines of words; a link [words](url "CALLOUT") stays together as one unbreakable piece
function tokens(par) {
  const out = []; let m; const re = /\[([^\]]+)\]\((\S+?)(?:\s+"([^"]*)")?\)|(\S+)|(\s+)/g; let sp = false;
  while ((m = re.exec(par))) {
    if (m[5]) { sp = true; continue; }
    out.push(m[1] ? { t: m[1], href: m[2], label: m[3] || 'OPEN →', sp } : { t: m[4], sp }); sp = false;
  }
  return out;
}
// -> [{ segs, dx, mark, gap }]: one entry per drawn line. Lines starting with ~ - * or • are list items:
// the marker hangs in the margin and wrapped lines stay indented. gap = extra space above, in line-heights
function aboutLines(font, maxW, indent) {
  const out = [];
  C.about.trim().split(/\n\s*\n/).forEach((par, pi) => {
    par.split('\n').forEach((row, ri) => {
      row = row.replace(/(^|\s)--(\s|$)/g, '$1—$2');
      const m = row.match(/^\s*([~*•-])\s+(.*)$/), mark = m ? (m[1] === '*' ? '•' : m[1]) : null, dx = m ? indent : 0;
      let segs = [], txt = '', first = true;
      const push = () => { out.push({ segs, dx, mark: first ? mark : null, gap: first ? (ri === 0 ? (pi ? 0.6 : 0) : (mark ? 0.3 : 0)) : 0 }); first = false; segs = []; txt = ''; };
      for (const tk of tokens(m ? m[2] : row)) {
        const pre = tk.sp && txt ? ' ' : '';
        if (txt && meas(font, txt + pre + tk.t) > maxW - dx) push();
        const p2 = txt ? pre : '';
        const last = segs[segs.length - 1];
        if (!tk.href && last && !last[1]) last[0] += p2 + tk.t; else segs.push([p2 + tk.t, tk.href, tk.label]);
        txt += p2 + tk.t;
      }
      if (segs.length) push();
    });
  });
  return out;
}
const FAM = 'Figtree, "Inter", system-ui, sans-serif';

// one line made of segments; each segment is its own run so links can be pointed at
function line(runs, segs, x, base, font, mute) {
  let pre = '';
  for (const [t, href, label] of segs) {
    const lead = t.length - t.trimStart().length;
    const text = t.trim();
    if (text) runs.push({ text, font, x: x + meas(font, pre + t.slice(0, lead)), base, href, label, mute: !!mute && !href });
    pre += t;
  }
}
function wrap(font, text, maxW) {
  const out = []; let cur = '';
  for (const w of text.split(' ')) { const t = cur ? cur + ' ' + w : w; if (cur && meas(font, t) > maxW) { out.push(cur); cur = w; } else cur = t; }
  if (cur) out.push(cur); return out;
}

// lays the page out for one set of knobs; returns { runs, bottom }
function compose(W, H, k) {
  const narrow = W < 820, runs = [];
  const pad = narrow ? 22 : Math.round(Math.max(48, W * 0.055));
  const top = Math.min(pad, Math.round(H * 0.06)) + 10;
  const hs = k.hs, big = `500 ${hs}px ${FAM}`;
  const b1 = top + hs * 0.72, b2 = b1 + hs * 0.94;
  runs.push({ text: 'Matthew', font: big, x: pad - hs * 0.04, base: b1, big: true });
  runs.push({ text: 'Edelen', font: big, x: pad - hs * 0.04, base: b2, big: true });
  const fs = k.fs, lh = Math.round(fs * k.lhK), F = `400 ${fs}px ${FAM}`;
  const labW = narrow ? 0 : 96, sec = narrow ? Math.round(lh * 0.9) : lh; // space between sections
  const colA = pad, colB = narrow ? pad : Math.round(W * 0.5), right = W - pad;
  const contA = colA + labW, contB = colB + labW;
  let y = b2 + Math.round(narrow ? hs * 0.42 : hs * 0.38);
  const label = (t, x) => { line(runs, [[t]], x, y, F, true); if (narrow) y += lh; };
  // Now: keep the about text to a readable measure (~30em) so it never crowds the Writing column
  label('Now', colA);
  const aboutW = narrow ? right - contA : Math.min(colB - 64 - contA, fs * 30);
  aboutLines(F, aboutW, Math.round(fs * 1.25)).forEach((ln, n) => {
    if (n) y += lh * (1 + ln.gap);
    if (ln.mark) runs.push({ text: ln.mark, font: F, x: contA, base: y, mute: true });
    line(runs, ln.segs, contA + ln.dx, y, F);
  });
  y += lh;
  const elsewhere = (x0, cx) => {
    y += sec; label('Elsewhere', x0);
    if (k.compactElse) {
      // one wrapped row of names; the handles are what you see after you click anyway
      let x = cx;
      for (const [name, , href, lbl] of LINKS) {
        const w = meas(F, name);
        if (x > cx && x + w > right) { x = cx; y += lh; }
        runs.push({ text: name, font: F, x, base: y, href, label: lbl }); x += w + meas(F, '   ');
      }
      y += lh;
    } else for (const [name, handle, href, lbl] of LINKS) {
      runs.push({ text: name, font: F, x: cx, base: y, href, label: lbl });
      runs.push({ text: handle, font: F, x: cx + meas(F, name + '  '), base: y, mute: true });
      y += lh;
    }
  };
  // Writing (+ Elsewhere under it on wide screens, so the two columns come out about even)
  const writing = (x0, cx) => {
    label('Writing', x0);
    const posts = POSTS.slice(0, k.maxPosts);
    for (const p of posts) {
      const dw = k.dates ? meas(F, p.d) : 0;
      const lines = wrap(F, p.t, right - cx - (dw ? dw + 28 : 0));
      lines.forEach((t, n) => {
        runs.push({ text: t, font: F, x: cx, base: y, href: p.href, label: p.label, noHl: n < lines.length - 1 });
        if (n === 0 && dw) runs.push({ text: p.d, font: F, x: right - dw, base: y, mute: true });
        y += lh;
      });
    }
    if (C.allWriting) { // the home page only lists a few; the rest live on the archive
      const [t, href, lbl] = C.allWriting; runs.push({ text: t, font: F, x: cx, base: y, href, label: lbl, mute: false }); y += lh;
    }
  };
  if (narrow) { y += sec; writing(colA, contA); elsewhere(colA, contA); }
  else { const endA = y; y = b2 + Math.round(hs * 0.38); writing(colB, contB); elsewhere(colB, contB); y = Math.max(y, endA); }
  return { runs, bottom: y - lh + Math.round(fs * 0.4) };
}

// the whole page has to fit on one screen with room for the depot under it: try the roomiest
// arrangement first and give things up (name size, dates, handles, type size) until it fits
function page(W, H, P) {
  const narrow = W < 820;
  const pad = narrow ? 22 : Math.round(Math.max(48, W * 0.055));
  const nameW = (W - 2 * pad) * (narrow ? 0.98 : 0.6);
  const hsMax = Math.round(Math.min(narrow ? 130 : 220, 100 * nameW / meas(`500 100px ${FAM}`, 'Matthew')));
  const depotH = page.depotH = narrow ? (H < 720 ? 90 : 104) : (H < 760 ? 116 : 132);
  const fs0 = narrow ? 15 : W >= 1200 ? 16 : 15;
  const steps = narrow
    ? [{ dates: true }, { dates: false }, { dates: false, compactElse: true }, { dates: false, compactElse: true, fs: 14, lhK: 1.55 }, { dates: false, compactElse: true, fs: 14, lhK: 1.5, maxPosts: 3 }, { dates: false, compactElse: true, fs: 13, lhK: 1.45, maxPosts: 2 }]
    : [{}, { compactElse: true }, { compactElse: true, fs: 15, lhK: 1.55 }, { compactElse: true, fs: 14, lhK: 1.5 }];
  let best = null;
  for (const st of steps) {
    for (let f = 1; f >= 0.6; f -= 0.05) {
      const k = Object.assign({ hs: Math.round(hsMax * f), fs: fs0, lhK: 1.65, dates: true, compactElse: false, maxPosts: POSTS.length }, st);
      const r = compose(W, H, k);
      best = r;
      if (r.bottom <= H - depotH) { page.bottom = r.bottom; page.fits = true; return r.runs; }
      if (f <= 0.75 + 1e-9 && st !== steps[steps.length - 1]) break; // don't shrink the name past 75% before trying the next step
    }
  }
  page.bottom = best.bottom; page.fits = false;
  return best.runs;
}

// small scene for the option boards: one big word, two lines, one link
function mini(W, H, P) {
  const runs = [];
  const hs = 86, big = `500 ${hs}px ${FAM}`, F = `400 13px ${FAM}`;
  runs.push({ text: 'Edelen', font: big, x: 14, base: 22 + hs * 0.72, big: true });
  let y = 22 + hs * 0.72 + 40;
  line(runs, [['Cofounder of '], ['Spire Labs', 'https://spire.dev', 'VISIT →'], ['.']], 18, y, F); y += 22;
  runs.push({ text: 'My Workflow for Agentic Engineering', font: F, x: 18, base: y, href: 'https://mteam.space/posts/my-workflow-for-agentic-engineering-in-crypto', label: 'READ →' }); y += 22;
  runs.push({ text: 'X', font: F, x: 18, base: y, href: 'https://x.com/mteamisloading', label: 'FOLLOW →' });
  runs.push({ text: '@mteamisloading', font: F, x: 18 + meas(F, 'X  '), base: y, mute: true });
  return runs;
}
// scripted hand for the boards: slow pass, rest on a link, a fast swipe, then watch
function miniDemo(W, H, runs) {
  const name = runs[0], link = runs.find(r => r.href && /Workflow/.test(r.text));
  const ny = name.base - name.asc * 0.45;
  const lk = [link.x + link.w * 0.4, link.base - 4];
  const off = [W + 30, H * 0.45];
  const segs = [
    { a: off, b: [name.x - 10, ny], d: 700 },
    { a: [name.x - 10, ny], b: [name.x + name.w + 10, ny + 6], d: 2600, ease: false },
    { a: [name.x + name.w + 10, ny + 6], b: lk, d: 900 },
    { a: lk, b: [lk[0] + 30, lk[1]], d: 1700, ease: false },
    { a: [lk[0] + 30, lk[1]], b: [name.x - 30, ny - 10], d: 700 },
    { a: [name.x - 30, ny - 10], b: [name.x + name.w * 0.75, ny + 12], d: 200, ease: false },
    { a: [name.x + name.w * 0.75, ny + 12], b: off, d: 900 },
    { a: off, b: off, d: 3800 },
  ];
  return { segs, total: segs.reduce((a, s) => a + s.d, 0) };
}
// a layout read off real HTML: every line of text in the given elements becomes a run at exactly the
// spot the browser drew it, so dots (and the crisp type they resolve into) sit right on the real text.
// pick() -> [{ el, big, mute, tag, maxY }]; links inside become link runs.
function dom(stage, pick) {
  return (W, H) => {
    const sr = stage.getBoundingClientRect(), runs = [];
    for (const spec of pick()) {
      if (spec.pts) { // a dot instrument (the rail, a strip): its own dots, as given
        const pts = spec.pts().map(([x, y]) => [x - sr.left, y - sr.top]).filter(p => p[1] < (spec.maxY ?? H) - 4 && p[1] > 0);
        if (pts.length) runs.push({ text: spec.tag + ':' + runs.length, pts, tag: spec.tag, ghost: !!spec.ghost });
        continue;
      }
      if (!spec.el) continue;
      // only what's on the stage: an element that starts below it is skipped without reading a word
      const lim = (spec.maxY ?? H) - 4 + sr.top;
      if (spec.el.getBoundingClientRect().top > lim) continue;
      const tw = document.createTreeWalker(spec.el, NodeFilter.SHOW_TEXT, { acceptNode: n => n.parentElement.closest('pre,script,style,img') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
      for (let n; (n = tw.nextNode());) {
        const cs = getComputedStyle(n.parentElement), ls = cs.letterSpacing === 'normal' ? '' : cs.letterSpacing, font = `${cs.fontStyle === 'normal' ? '' : cs.fontStyle + ' '}${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
        const a = n.parentElement.closest('a'), asc = (mc.font = font, mc.measureText('Hg').fontBoundingBoxAscent);
        if (cs.visibility === 'hidden' || cs.display === 'none') continue;
        const re = /\S+/g, rg = document.createRange(); let m, line = null;
        const flush = () => {
          if (!line) return;
          const text = n.data.slice(line.s, line.e).replace(/\s+/g, ' ');
          if (line.top + asc - sr.top < (spec.maxY ?? H) - 4) {
            const r = { text, font, ls, x: line.x - sr.left, base: line.top - sr.top + asc, big: !!spec.big, mute: !!spec.mute, tag: spec.tag, ghost: !!spec.ghost,
              color: spec.color || (spec.ownColor ? cs.color : undefined) };
            const href = a && a.getAttribute('href');
            if (href) { const internal = href[0] === '#' || (href[0] === '/' && href[1] !== '/'); Object.assign(r, { href, label: spec.label || (internal ? 'HOME →' : 'OPEN →'), internal }); }
            runs.push(r);
          }
          line = null;
        };
        let past = false;
        while ((m = re.exec(n.data))) {
          rg.setStart(n, m.index); rg.setEnd(n, m.index + m[0].length);
          const rc = rg.getClientRects()[0]; if (!rc) continue;
          if (rc.top > lim) { past = true; break; }
          if (line && Math.abs(rc.top - line.top) > 2) flush();
          if (!line) line = { s: m.index, x: rc.left, top: rc.top };
          line.e = m.index + m[0].length;
        }
        flush();
        if (past) break;
      }
    }
    return runs;
  };
}
// the site is drawn a little smaller than its natural size (DOTS_ZOOM, 0.9 = like the browser at 90%):
// lay the page out for a screen 1/Z as big, then shrink every position and type size by Z
const Z = G.DOTS_ZOOM || 1;
function zoomed(fn) {
  if (Z === 1) return fn;
  const f = (W, H, P) => {
    const runs = fn(W / Z, H / Z, P / Z);
    for (const r of runs) { r.x *= Z; r.base *= Z; r.font = r.font.replace(/([\d.]+)px/, (m, v) => +(v * Z).toFixed(2) + 'px'); }
    f.bottom = fn.bottom * Z; f.depotH = fn.depotH * Z; f.fits = fn.fits;
    return runs;
  };
  return f;
}
G.DotsLayouts = { page: zoomed(page), mini, miniDemo, dom, Z };
})(window);
