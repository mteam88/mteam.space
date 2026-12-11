/* ---------- mount ---------- */
const FEEDBACK = fetch('/pictures/feedback').then(r => r.json()).catch(() => ({}));
Promise.allSettled([loadAssets(), FEEDBACK]).then(async () => {
const fb = await FEEDBACK;
const root = document.getElementById('groups'); let lastG = null, grid = null, num = 0;
const ONLY = new URLSearchParams(location.search).get('set'), SHOW_ALL = new URLSearchParams(location.search).has('all');
const { CUT, CUT_SETS } = CURATION;
const NEW = new Set(['tiny', 'screen', 'chaos', 'algo', 'machines', 'cosmos', 'fluid', 'waves', 'compute', 'nature', 'art', 'shimmer', 'ai', 'solids', 'scenes', 'encore']);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let dividerDone = false;

// votes and notes are saved to pictures/feedback.json on the dev server, keyed by set:title
function save(key, patch, el) {
  const st = el.querySelector('.saved'); st.textContent = 'saving…';
  fetch('/pictures/feedback', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ key, ...patch }) })
    .then(r => { if (!r.ok) throw 0; st.textContent = 'saved'; setTimeout(() => { if (st.textContent === 'saved') st.textContent = ''; }, 1500); })
    .catch(() => { st.textContent = 'not saved, try again'; });
  updateCounts();
}
function feedbackRow(el, key) {
  const cur = fb[key] || {};
  el.dataset.vote = cur.vote || 0;
  el.insertAdjacentHTML('beforeend', `<div class="fb"><button class="up" title="I like this">👍</button><button class="down" title="Not for me">👎</button><button class="note-btn">${cur.note ? 'edit note' : 'note'}</button><span class="saved"></span></div><textarea class="note" placeholder="Quick note, e.g. slower, bigger, more orange…" ${cur.note ? '' : 'hidden'}>${esc(cur.note || '')}</textarea>`);
  const ta = el.querySelector('.note'), nb = el.querySelector('.note-btn');
  const vote = v => { const nv = +el.dataset.vote === v ? 0 : v; el.dataset.vote = nv; save(key, { vote: nv }, el); };
  el.querySelector('.up').onclick = () => vote(1);
  el.querySelector('.down').onclick = () => vote(-1);
  nb.onclick = () => { ta.hidden = false; ta.focus(); };
  let timer; ta.oninput = () => { clearTimeout(timer); timer = setTimeout(() => save(key, { note: ta.value }, el), 700); };
  ta.onblur = () => { clearTimeout(timer); save(key, { note: ta.value }, el); if (!ta.value.trim()) ta.hidden = true; nb.textContent = ta.value.trim() ? 'edit note' : 'note'; };
  ta.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ta.blur(); } };
}

for (const d of DEFS) {
  if (CUT.has(d.set + ':' + d.title) || (CUT_SETS.has(d.set) && ONLY !== d.set)) continue;
  // Matthew's 👎 = removed from the board (still in the files; ?all=1 shows them so a vote can be undone)
  if (!SHOW_ALL && fb[d.set + ':' + d.title] && fb[d.set + ':' + d.title].vote === -1) continue;
  if (ONLY && d.set !== ONLY) { num++; continue; }
  if (!NEW.has(d.set) && !dividerDone && !ONLY) { dividerDone = true; const h = document.createElement('div'); h.className = 'era'; h.textContent = 'Earlier rounds (counters and life, kept the good ones)'; root.appendChild(h); }
  if (d.g !== lastG) { const h = document.createElement('h2'); h.textContent = d.g; root.appendChild(h); grid = document.createElement('div'); grid.className = 'grid'; root.appendChild(grid); lastG = d.g; }
  const el = document.createElement('div'); el.className = 'tile'; num++;
  let tl; try { tl = Tile(d); } catch (e) { console.error('tile failed:', d.title, e); continue; }
  el.appendChild(tl.cv);
  el.style.width = Math.max(d.cols * P, d.small ? 170 : 300) + 'px';
  el.insertAdjacentHTML('beforeend', `<div class="cap"><span class="n">${num}</span><h3>${d.title}</h3>${d.small ? '<span class="small">small</span>' : ''}</div><p>${d.why}</p>${d.data ? `<p class="data">Data: ${d.data}</p>` : ''}`);
  feedbackRow(el, d.set + ':' + d.title);
  grid.appendChild(el);
  new IntersectionObserver(es => { for (const e of es) tl.visible = e.isIntersecting; }).observe(tl.cv);
}

// filter bar: all / liked / not voted yet / hide disliked
const bar = document.getElementById('filter');
function updateCounts() {
  if (!bar) return; const els = [...document.querySelectorAll('.tile')];
  const n = v => els.filter(e => +e.dataset.vote === v).length;
  bar.querySelector('[data-f="up"] i').textContent = n(1); bar.querySelector('[data-f="todo"] i').textContent = n(0); bar.querySelector('[data-f="down"] i').textContent = n(-1);
}
if (bar) {
  bar.onclick = e => { const b = e.target.closest('button'); if (!b) return; document.body.dataset.filter = b.dataset.f; for (const x of bar.querySelectorAll('button')) x.classList.toggle('on', x === b); };
  updateCounts();
}
function loop(now) { for (const t of tiles) if (t.visible && !t.dead) { try { t.tick(now); } catch (e) { t.dead = true; console.error('tile crashed:', t.def.title, e); } } requestAnimationFrame(loop); }
requestAnimationFrame(loop);
window.__tiles = tiles;
});
