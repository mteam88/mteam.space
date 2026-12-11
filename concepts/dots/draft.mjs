// builds dist/draft.html (a writing pad for the about text with a live dots preview) and dist/draft_server.py
// run on the Mac:  python3 draft_server.py  ->  http://127.0.0.1:8788  (drafts land in ./drafts/about.md)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const here = new URL('.', import.meta.url).pathname;
const read = f => readFileSync(here + f, 'utf8');
const b64 = f => readFileSync(here + f).toString('base64');
mkdirSync(here + 'dist', { recursive: true });
const C = new Function('window', read('content.js') + '; return window.DotsContent;')({});

const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Draft · about</title>
<style>
@font-face{font-family:Figtree;font-weight:400;font-display:block;src:url(data:font/woff2;base64,${b64('figtree-400.woff2')}) format("woff2")}
@font-face{font-family:Figtree;font-weight:500;font-display:block;src:url(data:font/woff2;base64,${b64('figtree-500.woff2')}) format("woff2")}
:root{--bg:#0e0f10;--ink:#ebe6dc;--mute:#7f7b73;--line:#1f2022;--hot:#ff5a1f}
html,body{margin:0;background:var(--bg);color:var(--ink);font-family:Figtree,system-ui,sans-serif}
.pad{max-width:760px;margin:0 auto;padding:56px 24px 28px}
.k{font-size:13px;color:var(--mute);letter-spacing:.02em;display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap}
textarea{display:block;width:100%;box-sizing:border-box;margin:18px 0 14px;min-height:42vh;background:transparent;color:var(--ink);border:0;outline:0;resize:none;
  font:400 21px/1.6 Figtree,system-ui,sans-serif;caret-color:var(--hot)}
textarea::placeholder{color:#4a4844}
.hint{font-size:13px;color:var(--mute);line-height:1.6}
.hint code{font-family:ui-monospace,Menlo,monospace;font-size:12px;color:#b9b3a8}
#st.dirty{color:var(--hot)}
.bar{border-top:1px solid var(--line);margin-top:28px;padding:10px 24px;font-size:12px;color:var(--mute);display:flex;justify-content:space-between}
.bar button{background:none;border:0;color:var(--mute);font:inherit;cursor:pointer;padding:0}
.bar button:hover{color:var(--ink)}
.dots-root{position:relative;overflow:hidden;background:#0e0f10;touch-action:pan-y}
.dots-cv{position:absolute;left:0;top:0;pointer-events:none}
.dots-hit{position:absolute;inset:0;pointer-events:none}
.dots-hit a{position:absolute;display:block;pointer-events:auto;color:transparent;font-size:1px;overflow:hidden;cursor:pointer}
</style></head><body>
<div class="pad">
  <div class="k"><span>About you · this goes under “Now”</span><span id="st">fresh draft</span></div>
  <textarea id="t" spellcheck="true" autofocus placeholder="${C.about.trim().replace(/"/g, '&quot;')}"></textarea>
  <div class="hint">Links: <code>[Spire Labs](https://spire.dev "VISIT →")</code>; the quoted bit is what the dots spell next to it.
  New line = new line, blank line = new paragraph. Saves as you type. Preview below redraws when you pause.</div>
</div>
<div class="bar"><span>preview · the real page with your words</span><span><button id="hist">history</button></span></div>
<div id="wrap"></div>
<script>${read('engine.js')}</script>
<script>${read('content.js')}</script>
<script>${read('layouts.js')}</script>
<script>
(async () => {
  await Promise.all([document.fonts.load('500 100px Figtree'), document.fonts.load('400 15px Figtree')]);
  const t = document.getElementById('t'), st = document.getElementById('st'), wrap = document.getElementById('wrap');
  const FALLBACK = DotsContent.about;
  const server = location.protocol.startsWith('http');
  const fit = () => { t.style.height = 'auto'; t.style.height = Math.max(t.scrollHeight, innerHeight * 0.42) + 'px'; };
  // load the latest draft (server file first, this browser's copy as a backup)
  let start = '';
  try { if (server) { const r = await fetch('/draft'); if (r.ok) start = await r.text(); } } catch (e) {}
  if (!start) { try { start = localStorage.getItem('about-draft') || ''; } catch (e) {} }
  t.value = start; fit();
  const words = () => (t.value.replace(/\\[([^\\]]+)\\]\\([^)]*\\)/g, '$1').match(/\\S+/g) || []).length;
  let sim = null, pv = 0, sv = 0;
  function preview() {
    DotsContent.about = t.value.trim() ? t.value : FALLBACK;
    if (sim) sim.stop();
    wrap.innerHTML = ''; const stage = document.createElement('div'); wrap.appendChild(stage);
    const W = wrap.getBoundingClientRect().width;
    DotsLayouts.page(W, 0, 5);
    stage.style.height = Math.max(innerHeight * 0.8, DotsLayouts.page.bottom + 110) + 'px';
    sim = Dots.create(stage, { layout: DotsLayouts.page, reserveCap: W < 820 ? 380 : 760, heapX: 0.5 });
  }
  async function save() {
    const v = t.value;
    try { localStorage.setItem('about-draft', v); } catch (e) {}
    let ok = !server;
    if (server) { try { ok = (await fetch('/save', { method: 'POST', body: v })).ok; } catch (e) { ok = false; } }
    const time = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    st.textContent = (ok ? (server ? 'saved ' : 'saved in this browser ') : 'NOT saved to disk (server down) ') + time + ' · ' + words() + ' words';
    st.className = ok ? '' : 'dirty';
  }
  t.addEventListener('input', () => {
    fit(); st.textContent = 'typing… · ' + words() + ' words'; st.className = 'dirty';
    clearTimeout(sv); sv = setTimeout(save, 700);
    clearTimeout(pv); pv = setTimeout(preview, 1200);
  });
  addEventListener('beforeunload', () => { try { localStorage.setItem('about-draft', t.value); } catch (e) {} });
  document.getElementById('hist').onclick = () => { if (server) open('/history', '_blank'); };
  if (start) st.textContent = 'draft loaded · ' + words() + ' words';
  preview();
  t.focus(); t.setSelectionRange(t.value.length, t.value.length);
})();
</script></body></html>`;
writeFileSync(here + 'dist/draft.html', html);

// tiny local server: serves the pad, keeps drafts/about.md current and a timestamped copy at most every 5 minutes
const py = `import http.server, os, time, html
ROOT = os.path.dirname(os.path.abspath(__file__)); D = os.path.join(ROOT, 'drafts'); os.makedirs(D, exist_ok=True)
CUR = os.path.join(D, 'about.md'); last = [0]
class H(http.server.BaseHTTPRequestHandler):
    def _send(self, code, body, ctype='text/plain; charset=utf-8'):
        b = body.encode() if isinstance(body, str) else body
        self.send_response(code); self.send_header('Content-Type', ctype); self.send_header('Cache-Control', 'no-store'); self.send_header('Content-Length', str(len(b))); self.end_headers(); self.wfile.write(b)
    def do_GET(self):
        if self.path in ('/', '/index.html'):
            return self._send(200, open(os.path.join(ROOT, 'draft.html'), 'rb').read(), 'text/html; charset=utf-8')
        if self.path == '/draft':
            return self._send(200, open(CUR, encoding='utf-8').read() if os.path.exists(CUR) else '')
        if self.path == '/history':
            fs = sorted((f for f in os.listdir(D) if f != 'about.md'), reverse=True)
            body = ''.join('<h3>%s</h3><pre>%s</pre>' % (f, html.escape(open(os.path.join(D, f), encoding='utf-8').read())) for f in fs) or 'no snapshots yet'
            return self._send(200, '<body style="background:#0e0f10;color:#ebe6dc;font:15px/1.5 system-ui;max-width:760px;margin:40px auto;white-space:pre-wrap">' + body, 'text/html; charset=utf-8')
        self._send(404, 'not found')
    def do_POST(self):
        if self.path != '/save': return self._send(404, 'not found')
        text = self.rfile.read(int(self.headers.get('Content-Length', 0))).decode('utf-8')
        with open(CUR + '.tmp', 'w', encoding='utf-8') as f: f.write(text)
        os.replace(CUR + '.tmp', CUR)
        if text.strip() and time.time() - last[0] > 300:
            last[0] = time.time()
            with open(os.path.join(D, time.strftime('about-%Y-%m-%d-%H%M.md')), 'w', encoding='utf-8') as f: f.write(text)
        self._send(200, 'ok')
    def log_message(self, *a): pass
http.server.ThreadingHTTPServer(('127.0.0.1', 8788), H).serve_forever()
`;
writeFileSync(here + 'dist/draft_server.py', py);
console.log('built draft.html + draft_server.py');
