// Dev server: serves dist/site/ at real paths, rebuilds on every save, and reloads open tabs.
// Run: node dev.mjs  (PORT env to change the port; default 4777)
import { createServer } from 'node:http';
import { readFile, stat, writeFile, rename } from 'node:fs/promises';
import { watch } from 'node:fs';
import { spawn } from 'node:child_process';
import { join, extname, normalize } from 'node:path';

const here = new URL('.', import.meta.url).pathname;
const SITE = join(here, 'dist/site');
const BLOG = join(here, '../../src/content/blog');
const PORT = +process.env.PORT || 4777;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.mp4': 'video/mp4', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.bin': 'application/octet-stream' };

// ---- rebuild on save ----
const clients = new Set();
const send = (ev, data = '') => { for (const c of clients) c.write(`event: ${ev}\ndata: ${JSON.stringify(data)}\n\n`); };
let building = false, again = false, lastError = null, pending = new Set();
function build() {
  if (building) { again = true; return; }
  building = true; const t0 = Date.now(); let out = ''; const files = [...pending]; pending = new Set();
  const p = spawn(process.execPath, [join(here, 'build.mjs')], { cwd: here });
  p.stdout.on('data', d => out += d); p.stderr.on('data', d => out += d);
  p.on('close', code => {
    building = false;
    if (code === 0) { lastError = null; console.log(`built in ${Date.now() - t0}ms`); send('reload', files); }
    else { lastError = out.trim(); console.log('build failed:\n' + lastError); send('error', lastError); }
    if (again) { again = false; build(); }
  });
}
let timer = null;
const changed = (dir) => (_, f) => {
  if (!f || f.startsWith('dist') || f.startsWith('node_modules') || f.startsWith('qa') || f.startsWith('pictures') || f === 'dev.mjs' || f.startsWith('package') || f.includes('.tmp') || !/\.(js|mjs|css|md|woff2|json)$/.test(f)) return;
  if (dir === PICDIR && !/^(set-.*\.js|core\.js|feedback\.json)$/.test(f)) return;
  console.log('changed', dir === here ? f : (dir === BLOG ? 'blog/' : 'pictures/') + f); pending.add(f);
  clearTimeout(timer); timer = setTimeout(build, 120);
};
watch(here, changed(here)); // top level only: everything the build reads lives here (recursive watching loses files replaced by rename)
watch(BLOG, changed(BLOG));
// the site plays the pictures Matthew liked: a new vote or an edited set rebuilds it (the board itself is served live)
const PICDIR = join(here, 'pictures');
watch(PICDIR, changed(PICDIR));

// ---- serve ----
// a tiny client: reload on a good build, show the error over the page on a bad one
const CLIENT = `<script>(()=>{const es=new EventSource('/__dev');let box;
const show=t=>{box=box||document.documentElement.appendChild(Object.assign(document.createElement('pre'),{style:'position:fixed;inset:auto 12px 12px 12px;max-height:50vh;overflow:auto;z-index:99;background:#2a0f0f;color:#ffb4a8;font:12px/1.4 ui-monospace,monospace;padding:12px;border-radius:6px;white-space:pre-wrap'}));box.textContent+=(box.textContent?'\\n\\n':'')+t;};
es.addEventListener('reload',()=>location.reload());
es.addEventListener('error',e=>{if(e.data)show('build failed\\n\\n'+JSON.parse(e.data));});
addEventListener('error',e=>show('page error: '+e.message+' (line '+e.lineno+')'));
addEventListener('unhandledrejection',e=>show('page error: '+(e.reason&&e.reason.stack||e.reason)));})();</script>`;

createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname === '/__dev') {
    res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store', connection: 'keep-alive' });
    res.write(': hi\n\n'); clients.add(res); if (lastError) res.write(`event: error\ndata: ${JSON.stringify(lastError)}\n\n`);
    req.on('close', () => clients.delete(res)); return;
  }
  if (url.pathname === '/favicon.ico') { res.writeHead(204); return res.end(); }
  // design boards for what the dots draw (not part of the site)
  if (url.pathname === '/pictures' || url.pathname === '/pictures/') url.pathname = '/pictures/index.html';
  // Matthew's votes and notes on the board: GET returns all, POST {key, vote, note} merges one tile
  if (url.pathname === '/pictures/feedback') {
    const FB = join(here, 'pictures', 'feedback.json');
    let all = {}; try { all = JSON.parse(await readFile(FB, 'utf8')); } catch {}
    if (req.method === 'POST') {
      let body = ''; for await (const c of req) body += c;
      try {
        const { key, vote, note } = JSON.parse(body);
        if (typeof key !== 'string' || key.length > 200) throw 0;
        const cur = all[key] || {};
        if (vote !== undefined) cur.vote = vote === 1 || vote === -1 ? vote : 0;
        if (note !== undefined) cur.note = String(note).slice(0, 2000);
        cur.at = new Date().toISOString(); all[key] = cur;
        await writeFile(FB + '.tmp', JSON.stringify(all, null, 1)); await rename(FB + '.tmp', FB);
      } catch { res.writeHead(400); return res.end('bad'); }
    }
    res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' }); return res.end(JSON.stringify(all));
  }
  if (url.pathname.startsWith('/pictures/')) {
    const f = url.pathname === '/pictures/engine.js' ? join(here, 'engine.js') : join(here, 'pictures', normalize(url.pathname.slice(10)).replace(/^(\.\.[/\\])+/, ''));
    // read first: a missing file must 404, not throw after the 200 header went out (that crashed the server)
    try { const body = await readFile(f); res.writeHead(200, { 'content-type': TYPES[extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); return res.end(body); }
    catch { res.writeHead(404); return res.end('not found'); }
  }
  let p = normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[/\\])+/, '');
  let file = join(SITE, p), status = 200;
  try { if ((await stat(file)).isDirectory()) file = join(file, 'index.html'); await stat(file); }
  catch {
    // /posts/<slug> without the slash, else the 404 page (the site treats unknown paths as home)
    try { await stat(join(SITE, p, 'index.html')); res.writeHead(301, { location: p.replace(/\/?$/, '/') + url.search }); return res.end(); }
    catch { file = join(SITE, '404.html'); status = 404; }
  }
  // site assets (/assets/...) come from the Astro site's public/ folder, like they will in production
  if (status === 404 && p.startsWith('/assets/')) { try { const pub = join(here, '../../public', p); await stat(pub); file = pub; status = 200; } catch {} }
  let body = await readFile(file);
  const type = TYPES[extname(file)] || 'application/octet-stream';
  if (type.startsWith('text/html')) body = body.toString().replace('<head>', '<head>' + CLIENT);
  res.writeHead(status, { 'content-type': type, 'cache-control': 'no-store' }); res.end(body);
}).listen(PORT, '0.0.0.0', () => console.log(`dots dev server: http://localhost:${PORT}  (tailnet: http://powerspec-g728:${PORT})`));
build();
