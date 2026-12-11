// Dot pictures on the site. The pictures live in pictures/ (core.js + set-*.js, the same files the /pictures board
// runs); Matthew's 👍 in pictures/feedback.json decides which ones the site plays. For each set file with a liked
// picture this writes one lazy bundle, dist/site/pics/<set>.js = core.js + that set in its own scope, and copies
// only the assets those liked pictures need. Nothing here loads with the page: the page gets a small manifest
// (size, crew, pile, which bundle and assets), and fetches a bundle and its assets only once it picks a picture.
//
// To know a picture's crew and its assets without a browser, every set runs here in a Node VM: once with no assets,
// once per asset, once with all. A picture depends on an asset if its frames change when that asset is there.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync, copyFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import vm from 'node:vm';

const VERSION = 7; // bump to invalidate the probe cache
const HALF_FROM = 400; // pictures with at least this many dots also get a half-size version (the engine's BIG)
const sha = s => createHash('sha1').update(s).digest('hex');

export async function buildPics(here, siteDir) {
  const PIC = here + 'pictures/', OUT = siteDir + 'pics/';
  mkdirSync(OUT, { recursive: true });
  const core = readFileSync(PIC + 'core.js', 'utf8').replace(/^'use strict';\s*/, '');
  const engine = readFileSync(here + 'engine.js', 'utf8');
  const fb = JSON.parse(readFileSync(PIC + 'feedback.json', 'utf8'));
  const liked = new Set(Object.keys(fb).filter(k => fb[k] && fb[k].vote === 1));
  // new pictures on trial play until they get a vote (a 👎 still wins)
  try { for (const k of JSON.parse(readFileSync(PIC + 'trial.json', 'utf8')).keys) if (!(fb[k] && fb[k].vote === -1)) liked.add(k); } catch {}
  const files = readdirSync(PIC).filter(f => /^set-.*\.js$/.test(f)).sort();
  const cacheF = here + 'dist/.pics-cache.json';
  let cache = {}; try { cache = JSON.parse(readFileSync(cacheF, 'utf8')); } catch {}
  const nextCache = {}, manifest = [], problems = [], found = new Set();
  const assetStamp = f => { try { const s = statSync(PIC + f); return s.size + ':' + s.mtimeMs; } catch { return 'missing'; } };
  const coreHash = sha(core + engine + readFileSync(new URL(import.meta.url), 'utf8')).slice(0, 10);
  for (const file of files) {
    const src = readFileSync(PIC + file, 'utf8');
    const sets = [...src.matchAll(/setName\(\s*['"]([^'"]+)['"]\s*\)/g)].map(m => m[1]);
    const mine = [...liked].filter(k => sets.includes(k.slice(0, k.indexOf(':'))));
    if (!mine.length) continue;
    const id = file.replace(/\.js$/, '');
    // every file the set mentions (the probe reads the real list off the registry)
    const refs = [...new Set([...src.matchAll(/['"](\/pictures\/[^'"]+\.(?:json|bin))['"]/g)].map(m => m[1]))];
    const key = sha(JSON.stringify([VERSION, coreHash, src, mine.sort(), refs.map(u => u + '@' + assetStamp(u.slice(10)))]));
    let res = cache[key];
    if (!res) { const t0 = Date.now(); res = await probe(id, core, engine, src, PIC, mine); res.ms = Date.now() - t0; }
    nextCache[key] = res;
    const bundle = bundleSrc(id, core, src), v = sha(bundle).slice(0, 8);
    writeFileSync(OUT + id + '.js', bundle);
    for (const p of res.pics) {
      found.add(p.key);
      if (p.error) { problems.push(`${p.key}: ${p.error}`); continue; }
      for (const u of p.assets) { const f = u.slice(10); if (!existsSync(OUT + f) || statSync(OUT + f).size !== statSync(PIC + f).size) copyFileSync(PIC + f, OUT + f); }
      manifest.push(Object.assign({ file: id, v }, p));
    }
  }
  for (const k of liked) if (!found.has(k)) problems.push(`${k}: liked, but no picture by that name (cut, renamed or removed)`);
  writeFileSync(cacheF, JSON.stringify(nextCache));
  return { manifest, problems };
}

// one set, in its own scope, with core's helpers; it registers itself on window.__dotsPics[id]
function bundleSrc(id, core, src) {
  return `/* dot pictures: pictures/core.js + pictures/${id}.js, built by pics.mjs */\n(() => {\n${core.replace('const P = 5,', 'const P = window.DOTS_P || 5,')}\nassetRoot.to = window.DOTS_PICS_ROOT || '/pics/';\n${src}\n;(window.__dotsPics || (window.__dotsPics = {}))[${JSON.stringify(id)}] = { DEFS, COL, Player, crewNeed, crewSize, pileSpare, pileOf, clockAt, loadAssets, LAZY, CURATION, half };\n})();\n`;
}

function context(engine, PIC, seed) {
  const g = {
    console: { log() {}, warn() {}, error() {}, info() {} }, atob, btoa, TextDecoder, TextEncoder, URL, setTimeout, clearTimeout, queueMicrotask, structuredClone,
    performance: { now: () => 0 }, devicePixelRatio: 1,
    document: { createElement: () => ({ getContext: () => new Proxy({}, { get: (o, k) => k === 'measureText' ? () => ({ width: 0 }) : () => {} }) }) },
    fetch: async url => {
      const buf = readFileSync(PIC + String(url).replace(/^.*\/pics\//, '').replace(/^\/pictures\//, ''));
      return { ok: true, status: 200, json: async () => JSON.parse(buf.toString('utf8')), arrayBuffer: async () => buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) };
    },
  };
  g.window = g; g.self = g;
  vm.createContext(g);
  vm.runInContext(`Math.random = (a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; })(${seed});`, g);
  vm.runInContext(engine, g);
  return g;
}
const tick = () => new Promise(r => setImmediate(r));

async function probe(id, core, engine, src, PIC, mine) {
  // a fresh copy of the set, with the given assets loaded
  const boot = async (load) => {
    const g = context(engine, PIC, 1234567);
    vm.runInContext(bundleSrc(id, core, src), g, { filename: id + '.js' });
    const B = g.__dotsPics[id];
    if (load) { await B.loadAssets(load); for (let k = 0; k < 4; k++) await tick(); }
    return B;
  };
  const keyOf = d => d.set + ':' + d.title;
  const span = d => (d.intro || 0) + (d.loop || 0);
  const sig = d => { const out = []; for (let k = 0; k < 14; k++) { const t = Math.round(span(d) * (k / 14) + 37); try { out.push(sha(JSON.stringify(d.frame(t)))); } catch (e) { out.push('ERR'); } } return out.join(','); };
  const sigs = B => { const m = {}; for (const d of B.DEFS) if (mine.includes(keyOf(d))) m[keyOf(d)] = sig(d); return m; };
  const bare = await boot(null), urls = [...bare.LAZY.keys()];
  const none = sigs(bare);
  const all = await boot(urls);
  const full = sigs(all);
  const per = {}; for (const u of urls) per[u] = sigs(await boot([u]));
  const pics = [];
  for (const k of mine) {
    const d = all.DEFS.find(d => keyOf(d) === k);
    if (!d) { pics.push({ key: k, error: 'not defined when its set loads (defined inside an asset callback?)' }); continue; }
    if (all.CURATION.CUT.has(k) || all.CURATION.CUT_SETS.has(d.set)) { pics.push({ key: k, error: 'cut from the board (CURATION)' }); continue; }
    if (!(k in none)) { pics.push({ key: k, error: 'only exists once an asset loads' }); continue; }
    let assets = urls.filter(u => per[u][k] !== none[k]);
    // a picture that needs two assets together shows no change with either alone: check, and fall back to all
    if (full[k] !== none[k] && (!assets.length || sigs(await boot(assets))[k] !== full[k])) assets = urls.slice();
    let bytes = 0; for (const u of assets) bytes += statSync(PIC + u.slice(10)).size;
    const measure = d => {
      const need = all.crewNeed(d), N = all.crewSize(d, need);
      if (!need) throw new Error('draws nothing');
      if (d.pile === false) throw new Error('a screen picture (pile: false) has no pile to gather');
      // on the site the pile is a mound about as wide as it needs to be low (the board stacks it under the picture)
      const pw = Math.max(d.cols, Math.ceil(2 * Math.sqrt(N + all.pileSpare(N))) + 8), { rowsN, slots } = all.pileOf(d, N, pw);
      const bw = pw, ox = Math.round((bw - d.cols) / 2);
      for (const [x, y] of slots) if (x + ox < 0 || x + ox >= bw || y >= rowsN) throw new Error('pile slot outside its box');
      // flatter piles for tall pictures on short screens: [pile width, box height], only when they save real rows
      const alt = [];
      for (const f of [1.5, 2, 2.6]) {
        const w = Math.round(pw * f), r = all.pileOf(d, N, w);
        if (r.rowsN <= (alt.length ? alt[alt.length - 1][1] : rowsN) - 3) {
          const o2 = Math.round((w - d.cols) / 2);
          for (const [x, y] of r.slots) if (x + o2 < 0 || x + o2 >= w || y >= r.rowsN) throw new Error('wide pile slot outside its box');
          alt.push([w, r.rowsN]);
        }
      }
      return { key: k, cols: d.cols, rows: d.rows, need, N, bw, bh: rowsN, ox, pw, alt, intro: d.intro || 0, loop: Math.round(d.loop), assets, bytes, ...(d.live ? { live: d.live } : {}), ...(d.months ? { months: d.months } : {}) };
    };
    try {
      const m = measure(d); pics.push(m);
      // a big one also comes at half size (same key: it's the same picture), unless that turns it to mush
      if (m.N >= HALF_FROM && !all.CURATION.NO_HALF.has(k)) pics.push(Object.assign(measure(all.half(d)), { half: true }));
    } catch (e) { pics.push({ key: k, error: 'frame failed: ' + (e && e.message) }); }
  }
  return { pics };
}
