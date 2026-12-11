// builds self-contained html: dist/page.html (the site) and dist/board-*.html (4-option taste boards)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const here = new URL('.', import.meta.url).pathname;
const read = f => readFileSync(here + f, 'utf8');
const b64 = f => readFileSync(here + f).toString('base64');
mkdirSync(here + 'dist', { recursive: true });
const FONT = `@font-face{font-family:Figtree;font-weight:400;font-display:block;src:url(data:font/woff2;base64,${b64('figtree-400.woff2')}) format("woff2")}
@font-face{font-family:Figtree;font-weight:500;font-display:block;src:url(data:font/woff2;base64,${b64('figtree-500.woff2')}) format("woff2")}`;
const BASE_CSS = `
.dots-root{position:relative;overflow:hidden;background:#0e0f10;touch-action:pan-y;-webkit-tap-highlight-color:transparent}
.dots-cv{position:absolute;left:0;top:0;pointer-events:none}
.dots-hit{position:absolute;inset:0;pointer-events:none}
.dots-hit a{position:absolute;display:block;pointer-events:auto;color:transparent;font-size:1px;overflow:hidden;cursor:pointer;outline:none}
.dots-hit a:focus-visible{box-shadow:0 0 0 1px #ff5a1f;border-radius:3px}
.dots-demo-cursor{position:absolute;left:0;top:0;width:14px;height:20px;pointer-events:none;transition:opacity .3s;z-index:3;
  background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='20' viewBox='0 0 14 20'%3E%3Cpath d='M1 1v15l4-4 3 6 2.5-1-3-6H13z' fill='%23fff' stroke='%23000' stroke-width='1.2' stroke-linejoin='round'/%3E%3C/svg%3E") no-repeat}
`;
const CONTENT = read('content.js'), ENGINE = read('engine.js'), LAYOUTS = CONTENT + '\n' + read('layouts.js');
const C = new Function('window', CONTENT + '; return window.DotsContent;')({});
/* ---------- posts, embedded so an article opens without a page load ---------- */
const { loadPosts } = await import(here + 'posts.mjs');
const POSTS = loadPosts();
// on a computer the site is drawn at 90% of its natural size (like the browser zoomed out one step): the dot
// lattice, the home layout (layouts.js) and the reading pages' CSS all scale by ZOOM, breakpoints too, exactly
// as a zoom would. Phones keep full size (it's chosen once, at load, from the window's width).
const ZOOM = 0.9, ZOOM_MIN_W = 820;
const zpx = css => css.replace(/(\d*\.?\d+)px/g, (m, v) => +v <= 1 ? m : +(v * ZOOM).toFixed(2) + 'px');
const VIEWS = read('views.js'), READING = read('reading.css') + `\n@media (min-width: ${ZOOM_MIN_W}px) {\n${zpx(read('reading.css'))}\n}`;
const esc = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
/* ---------- dot pictures: a small manifest inline; each set's code and assets are fetched only when one plays ---------- */
const { buildPics } = await import(here + 'pics.mjs');
mkdirSync(here + 'dist/site', { recursive: true });
const PICS = await buildPics(here, here + 'dist/site/');
for (const p of PICS.problems) console.log('picture skipped: ' + p);
const PICLIST = PICS.manifest.map(({ key, file, v, cols, rows, need, N, bw, bh, ox, pw, alt, intro, loop, assets, half, live, months }) => ({ key, file, v, cols, rows, need, N, bw, bh, ox, pw, ...(alt.length ? { alt } : {}), intro, loop, assets, ...(half ? { half: 1 } : {}), ...(live ? { live } : {}), ...(months ? { months } : {}) }));
const SR = C.about.trim().split(/\n\s*\n/).map(p => '<p>' + esc(p.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/\s+/g, ' ')) + '</p>').join('');

/* ---------- the page ---------- */
const pageHtml = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Matthew Edelen</title>
<style>${FONT}
html,body{margin:0;background:#0e0f10;color:#ebe6dc;font-family:Figtree,system-ui,sans-serif}
${BASE_CSS}
#stage{width:100%;height:100vh}
html,body{overscroll-behavior:none}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
${READING}
</style></head><body>
<main id="stage"><div class="sr"><h1>Matthew Edelen</h1>${SR}</div></main>
<div id="post" hidden></div>
<script>window.POSTS = ${JSON.stringify(POSTS).replace(/</g, '\\u003c')};</script>
<script>window.DOTS_PICS = ${JSON.stringify(PICLIST).replace(/</g, '\\u003c')};</script>
<script>window.DOTS_ZOOM = matchMedia('(min-width: ${ZOOM_MIN_W}px)').matches ? ${ZOOM} : 1; window.DOTS_P = 5 * window.DOTS_ZOOM; // the pictures' lattice too</script>
<script>${ENGINE}</script>
<script>${LAYOUTS}</script>
<script>${VIEWS}</script>
<script>
// hovering any link pops a small dot arrow by the cursor: ↗ leaves the site, → opens here
(() => {
  const G = { out: ['.XXXX', '...XX', '..X.X', '.X..X', 'X....'], in: ['..X..', '...X.', 'XXXXX', '...X.', '..X..'] };
  const svg = g => '<svg width="18" height="18" viewBox="0 0 18 18">' + g.flatMap((r, y) => [...r].map((c, x) => c === 'X' ? '<circle cx="' + (1.8 + x * 3.6) + '" cy="' + (1.8 + y * 3.6) + '" r="1.4" fill="#ff5a1f"/>' : '')).join('') + '</svg>';
  const tip = document.createElement('div');
  tip.style.cssText = 'position:fixed;left:0;top:0;z-index:50;pointer-events:none;opacity:0;transform:scale(.4);transform-origin:0 100%;transition:opacity .12s,transform .18s cubic-bezier(.3,1.6,.5,1)';
  document.body.appendChild(tip);
  let cur = null, kind = '';
  const ext = a => a.target === '_blank' || (a.host && a.host !== location.host);
  addEventListener('pointerover', e => {
    if (e.pointerType !== 'mouse') return;
    const a = e.target.closest && e.target.closest('a[href]');
    if (a === cur) return;
    cur = a;
    if (!a) { tip.style.opacity = 0; tip.style.transform = 'scale(.4)'; return; }
    const k = ext(a) ? 'out' : 'in';
    if (k !== kind) { tip.innerHTML = svg(G[k]); kind = k; }
    tip.style.translate = (e.clientX + 12) + 'px ' + (e.clientY - 22) + 'px';
    tip.style.opacity = 1; tip.style.transform = 'scale(1)';
  });
  addEventListener('pointermove', e => { if (cur) tip.style.translate = (e.clientX + 12) + 'px ' + (e.clientY - 22) + 'px'; }, { passive: true });
  addEventListener('blur', () => { cur = null; tip.style.opacity = 0; });
})();
</script>
<script>
(async () => {
  await Promise.all([document.fonts.load('500 100px Figtree'), document.fonts.load('400 15px Figtree')]);
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  const q = new URLSearchParams(location.search);
  const variant = {};
  for (const k of ['resolve', 'press', 'bubble', 'colored', 'trail', 'reserve']) if (q.get(k)) variant[k] = q.get(k);
  const stage = document.getElementById('stage'), post = document.getElementById('post');
  // ?scene=<id> plays only that scene, starting right away (for working on one)
  const only = q.get('scene'), SCN = only ? [only] : null;
  const BY = Object.fromEntries(POSTS.map((p, i) => [p.slug, i]));
  // views: null = home, 'writing' = the index, or a post's slug. On a server the URL is a real path
  // (/, /posts/, /posts/<slug>/); opened as a file it falls back to hashes (#/posts/<slug>).
  const PATHS = location.protocol !== 'file:';
  const urlOf = v => PATHS ? (v == null ? '/' : v === 'writing' ? '/posts/' : '/posts/' + v + '/') : (v == null ? '#/' : v === 'writing' ? '#/writing' : '#/posts/' + v);
  window.DotsHref = urlOf;
  // a path's view: null = home, undefined = not one of ours
  const routeOfPath = p => { p = p.replace(/index\\.html$/, ''); if (p === '/') return null; if (/^\\/posts\\/?$/.test(p)) return 'writing';
    const m = p.match(/^\\/posts\\/([^/]+)\\/?$/); return m && decodeURIComponent(m[1]) in BY ? decodeURIComponent(m[1]) : undefined; };
  const route = () => {
    if (PATHS) { const r = routeOfPath(location.pathname); return r === undefined ? null : r; }
    const h = location.hash; if (!h || h === '#' || h === '#/') return null; if (h === '#/writing') return 'writing';
    const m = h.match(/^#\\/posts\\/([^?#]+)/); if (m && decodeURIComponent(m[1]) in BY) return decodeURIComponent(m[1]); return h.startsWith('#/') ? null : undefined; };
  let view = null, melt = false, ghost = false, inst = null;
  // home: one screen, no scroll; the layout fits itself above the depot. A reading page: the stage is just
  // the first screen (header + what's in view), the page scrolls on over it.
  const size = () => {
    const w = stage.getBoundingClientRect().width;
    if (view) { stage.style.height = innerHeight + 'px'; geom(w); return; }
    DotsLayouts.page(w, innerHeight, 5); stage.style.height = (DotsLayouts.page.fits ? innerHeight : DotsLayouts.page.bottom + DotsLayouts.page.depotH) + 'px';
  };
  // reading pages share the home page's margin and top, so the name lands where it was
  const geom = w => {
    const Z = DotsLayouts.Z, narrow = w < 820 * Z, pad = narrow ? 22 * Z : Math.round(Math.max(48 * Z, w * 0.055));
    post.style.setProperty('--pad', pad + 'px'); post.style.setProperty('--top', (Math.min(pad, Math.round(innerHeight * 0.06)) + 10 * Z) + 'px');
    // the name is dots, so it needs some size to read as its typeface rather than a pixel font
    post.style.setProperty('--ns', Math.round((w <= 720 * Z ? 66 : 96) * Z) + 'px');
  };
  const $ = s => post.querySelector(s), $$ = s => [...post.querySelectorAll(s)];
  // what the dots draw: the header always; while "melting", everything in the first screen too
  const reading = DotsLayouts.dom(stage, () => {
    const els = [{ el: $('.top .name'), big: true, color: '#ebe6dc', tag: 'name' }, { el: $('.top .wr'), color: '#7f7b73', tag: 'nav', label: 'ALL →' }];
    for (const el of $$('.head > *')) els.push({ el, tag: 'head', color: el.matches('h1') ? '#ebe6dc' : el.matches('.dek') ? (view === 'writing' ? '#7f7b73' : '#c9c3b8') : '#7f7b73' });
    if (melt) {
      const m = { tag: 'melt', ghost, ownColor: true, maxY: innerHeight - 16 };
      if (inst) els.push(Object.assign({ pts: inst.points }, m));
      for (const el of $$('.rail .labels a, .rail .pct, .bar .lab')) els.push(Object.assign({ el }, m));
      if (view === 'writing') for (const el of $$('.row .t, .row time')) els.push(Object.assign({ el }, m));
      else for (const el of $$('.prose > *')) els.push(Object.assign({ el }, m));
    }
    return els;
  });
  // reading pages have no depot; the colored dots keep to the header band
  const READ = () => ({ noDepot: true, quiet: true, band: Math.round(post.querySelector('.top').getBoundingClientRect().bottom - stage.getBoundingClientRect().top + 8) });
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const until = async (fn, max) => { const t0 = performance.now(); while (!fn() && performance.now() - t0 < max) await wait(50); };
  const fades = on => $$('.fade').forEach(e => e.classList.toggle('on', on));
  const isMelt = r => r.tag === 'melt';
  function mount(v) {
    if (inst) inst.destroy();
    if (v === 'writing') { post.innerHTML = DotsViews.indexHtml(POSTS); document.title = 'Writing · Matthew Edelen'; }
    else { const k = BY[v]; post.innerHTML = DotsViews.articleHtml(POSTS[k], POSTS[(k + 1) % POSTS.length]); document.title = POSTS[k].title.replace(/<[^>]+>/g, '') + ' · Matthew Edelen'; }
    post.hidden = false; scrollTo(0, 0); size();
    inst = v === 'writing' ? DotsViews.mountIndex(post, POSTS) : DotsViews.mountArticle(post);
  }
  // into a reading page: the dots pour into the header, the opening lines and the rail; then the real
  // page fades in over them as their type fades out, and those dots let go. The header stays dots.
  async function open(v) {
    if (view) await toDots();
    view = v; mount(v); melt = true; ghost = false;
    await sim.warm(reading); // sample the page's words over a few frames first, so the switch itself is quick
    sim.setLayout(reading, READ());
    await wait(700);
    await reveal();
  }
  // once the dots are there, the real page fades in over them as their type fades out; they stay under it
  async function reveal() {
    await until(() => sim.progress(isMelt) > 0.98, 3200);
    fades(true); sim.fade(isMelt, 1);
    await wait(480);
    melt = false; sim.setLayout(reading, Object.assign({ vanish: true }, READ()));
  }
  // leaving: what's on screen turns back into dots where it stands (the parked dots come back)
  async function toDots() {
    if (scrollY > 2) { scrollTo({ top: 0, behavior: 'smooth' }); await until(() => scrollY < 2, 1200); }
    melt = true; ghost = true; sim.setLayout(reading, READ()); ghost = false;
    await until(() => sim.progress(isMelt) > 0.85, 900);
    fades(false); sim.fade(isMelt, 0);
    await wait(420);
  }
  async function close() {
    await toDots();
    view = null; melt = false; if (inst) inst.destroy(); inst = null; post.hidden = true; post.innerHTML = ''; size(); document.title = 'Matthew Edelen';
    sim.setLayout(DotsLayouts.page, { scenes: SCN });
  }
  // one transition at a time; the newest request wins
  let busy = false, want = null;
  async function go() {
    const r = route(); if (r === undefined) return; want = r; if (busy) return; busy = true;
    while (want !== view) { const t = want; if (t) await open(t); else await close(); }
    busy = false;
  }
  const nav = v => { const u = urlOf(v); if (!PATHS) { location.hash = u; return; } if (location.pathname !== u) history.pushState(null, '', u); go(); };
  addEventListener(PATHS ? 'popstate' : 'hashchange', go);
  // route links open in place (a modified click still opens a new tab); in-page anchors (#section) scroll
  post.addEventListener('click', e => {
    const r = e.target.closest('a[data-r]');
    if (r) { if (!PATHS || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; e.preventDefault(); nav(r.dataset.r || null); return; }
    const a = e.target.closest('a[href^="#"]'); if (!a || a.getAttribute('href').startsWith('#/')) return; e.preventDefault(); const t = document.getElementById(a.getAttribute('href').slice(1)); if (t) t.scrollIntoView({ behavior: 'smooth' }); });
  // the dots' own links: posts and the archive open in place, the name goes home
  const onLink = (run, e) => {
    if (e && (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)) return; // let it open a new tab
    if (!run.href) return;
    if (run.href.startsWith('#/')) { location.hash = run.href; return true; }
    // our own pages (a local path, or a full mteam.space link) open in place
    const u = new URL(run.href, location.href);
    if (u.origin !== location.origin && u.hostname !== 'mteam.space') return;
    const r = routeOfPath(u.pathname); if (r === undefined) return;
    nav(r); return true;
  };
  geom(stage.getBoundingClientRect().width);
  size(); addEventListener('resize', size);
  const W = stage.getBoundingClientRect().width;
  // a link straight to a reading page boots right into it, with only the dots that page needs
  const r0 = route();
  if (r0) { view = r0; mount(r0); melt = true; }
  // dot pictures (pics.mjs): a set's code and assets load only once the engine picks one of its pictures.
  // ?pic=<set:title, or enough of it> plays that one right away.
  const picSets = {};
  const loadPicSet = e => picSets[e.file] || (picSets[e.file] = new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = '/pics/' + e.file + '.js?v=' + e.v; s.async = true;
    s.onload = () => { const B = window.__dotsPics && window.__dotsPics[e.file]; if (B) res(B); else { delete picSets[e.file]; rej(new Error(e.file + ' did not register')); } };
    s.onerror = () => { delete picSets[e.file]; s.remove(); rej(new Error('could not load ' + s.src)); };
    document.head.appendChild(s);
  }));
  const pics = PATHS && window.DOTS_PICS && window.DOTS_PICS.length ? { list: window.DOTS_PICS, load: loadPicSet } : null;
  // a big screen keeps a bigger depot, so the bigger pictures have the dots to play
  const H0 = innerHeight, cap = Math.round(Math.min(1800, Math.max(380, W * H0 / 900)));
  const Z = DotsLayouts.Z;
  const sim = window.__dots = Dots.create(stage, Object.assign({ layout: r0 ? reading : DotsLayouts.page, variant, reserveCap: cap, P: 5 * Z, r: 1.45 * Z, pressR: 42 * Z, knockR: 30 * Z, heapX: 0.5, scenes: SCN, onLink, pics, picForce: q.get('pic'), picEnd: q.get('end') }, r0 ? READ() : {}));
  if (r0) { busy = true; await reveal(); busy = false; }
  go();
  if (only && !r0) { const k = sim.sceneIndex(only); if (k < 0) console.warn('no scene called ' + only); else setTimeout(() => sim.scene(k), 600); }
  window.__nav = { open: s => nav(s), writing: () => nav('writing'), home: () => nav(null), get view() { return view; }, get busy() { return busy; } };
})();
</script></body></html>`;
writeFileSync(here + 'dist/page.html', pageHtml);
// the deployable site: the same page at every route, so /posts/<slug>/ loads straight into that post
{
  const esc = t => t.replace(/<[^>]+>/g, '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  const at = (dir, title, desc) => {
    mkdirSync(here + 'dist/site/' + dir, { recursive: true });
    const head = `<title>${esc(title)}</title>` + (desc ? `<meta name="description" content="${esc(desc)}">` : '');
    writeFileSync(here + 'dist/site/' + dir + 'index.html', pageHtml.replace('<title>Matthew Edelen</title>', head));
  };
  at('', 'Matthew Edelen', '');
  at('posts/', 'Writing · Matthew Edelen', 'Everything Matthew Edelen has written, newest first.');
  for (const p of POSTS) at(`posts/${p.slug}/`, p.title + ' · Matthew Edelen', p.desc);
  // GitHub Pages serves this for any unknown path; the page treats an unknown path as home
  writeFileSync(here + 'dist/site/404.html', pageHtml);
}

/* ---------- boards ---------- */
const BOARDS = {
  resolve: { title: 'How words come into focus', note: 'When dots arrive at a word, what do you read?', opts: [
    ['dots', 'Pure dots', 'Your name stays a dot matrix. Small text sharpens into the font as its dots arrive.'],
    ['melt', 'Melt', 'Settled dots melt into solid letters. Disturb them and they turn back into dots.'],
    ['ink', 'Ink in', 'The real typeface fades in over the dots, which stay faintly visible inside the letters.'],
    ['glow', 'Glow', 'The typeface sharpens while the settled dots soften into a blurred glow behind it.'],
  ] },
  press: { title: 'The hand: slow movement', note: 'Slow hover. Fast movement breaks things the same way in all four.', opts: [
    ['sink', 'Sink', 'Pin-art press: dots under the hand dim as if pushed in, then recover.'],
    ['part', 'Part', 'Dots slide aside around the hand like sand, then close behind it.'],
    ['dent', 'Dent', 'Both: the middle dims, and the dots squeeze out into a lip around the edge.'],
    ['lift', 'Lift', 'The opposite: dots under the hand rise toward you and brighten.'],
  ] },
  bubble: { title: 'When they get mad', note: 'Knocked-loose dots stop working and form a speech bubble.', opts: [
    ['box', 'Dot bubble', 'The angry dots build a bubble outline with a tail, and the word inside.'],
    ['glyph', 'Just the word', 'They form only the word ("OW", "#?!") floating above the mess.'],
    ['shout', 'Shout marks', 'The word plus comic emphasis ticks around it.'],
    ['crisp', 'Real bubble', 'A tiny crisp UI speech bubble (the one non-dot thing on the page).'],
  ] },
  colored: { title: 'Colored dots pointing at things', note: 'They wander, then underline a link and the dots spell a callout.', opts: [
    ['one', 'One accent', 'Every colored dot is orange. A dotted underline and a callout like READ →.'],
    ['multi', 'Each its own hue', 'Each colored dot has its own color, and its crew takes that color.'],
    ['bracket', 'Brackets', 'They frame the link in [ ] corners instead of underlining it.'],
    ['marker', 'Highlighter', 'Its crew fills a highlighter band behind the text.'],
  ] },
  trail: { title: 'Dots on the move', note: 'How a working dot looks while it travels.', opts: [
    ['ant', 'Ant lines', 'Plain dots, sent one after another, so they form trails across the page.'],
    ['streak', 'Streaks', 'Moving dots stretch into short rounded dashes along their path (like 6).'],
    ['after', 'Afterimage', 'Moving dots leave a short fading trail of themselves.'],
    ['comet', 'Comet', 'A long faint tail behind each moving dot.'],
  ] },
  reserve: { title: 'The reserve', note: 'Where spare dots wait. It also hides the extras below the fold.', opts: [
    ['heap', 'Heap', 'A low mound in a corner. Dots get taken from the top and land back on it.'],
    ['tray', 'Tray', 'Neat stacked rows in the bottom corner.'],
    ['line', 'Queue', 'One long line of dots across the bottom edge.'],
    ['off', 'Below the fold', 'No visible pile. Dots rise from, and sink into, the bottom edge.'],
  ] },
};
for (const [key, b] of Object.entries(BOARDS)) {
  const cells = b.opts.map(([v, name, desc], k) => `<figure class="opt"><div class="stg" data-v="${v}"></div><figcaption><b>${'ABCD'[k]} · ${name}</b><span>${desc}</span></figcaption></figure>`).join('');
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${b.title}</title><style>${FONT}${BASE_CSS}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.opt{margin:0}
.stg{height:236px;border-radius:var(--radius,10px)}
figcaption{padding:8px 2px 4px;font:13px/1.4 var(--font-sans,system-ui);color:var(--muted-foreground,#888)}
figcaption b{display:block;color:var(--foreground,#ddd);font-weight:600}
.note{font:13px/1.4 var(--font-sans,system-ui);color:var(--muted-foreground,#888);margin:0 0 10px}
@media (max-width:560px){.grid{grid-template-columns:1fr}}
</style></head><body>
<p class="note">${b.note} Move your mouse over any panel; when you're not touching it, a scripted hand does a slow pass, rests on a link, then swipes fast.</p>
<div class="grid">${cells}</div>
<script>${ENGINE}</script><script>${LAYOUTS}</script>
<script>
(async () => {
  await Promise.all([document.fonts.load('500 86px Figtree'), document.fonts.load('400 13px Figtree')]);
  window.__sims = [...document.querySelectorAll('.stg')].map(el => Dots.create(el, {
    layout: DotsLayouts.mini, demo: DotsLayouts.miniDemo,
    variant: { ${JSON.stringify(key)}: el.dataset.v },
    minBuilds: 1, maxBuilds: 2, colored: ${key === 'colored' ? 2 : 1}, shiftRate: 3, reserveCap: 110, heapX: 0.84,
  }));
})();
</script></body></html>`;
  writeFileSync(here + `dist/board-${key}.html`, html);
}
console.log('built', Object.keys(BOARDS).length, 'boards + page,', PICLIST.length, 'pictures');
