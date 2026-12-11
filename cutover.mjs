// After `node build.mjs`: turn dist/site into a drop-in replacement for the live mteam.space.
// Adds the old site's static files, share/feed metadata, rss + sitemap, and Cloudflare Pages
// redirects for every old URL the dots site doesn't have, then checks no live URL would 404.
// live-urls.txt is the old Astro sitemap (Dec 2026): every URL in it must keep working.
//   node cutover.mjs            (expects dist/site from build.mjs)
import { readFileSync, writeFileSync, cpSync, existsSync, readdirSync, statSync } from 'node:fs';
import { loadPosts } from './posts.mjs';

const here = new URL('.', import.meta.url).pathname;
const SITE = (process.argv[2] ? process.argv[2].replace(/\/?$/, '/') : here + 'dist/site/'), PUBLIC = here + 'public/';
const ORIGIN = 'https://mteam.space';
const NAME = 'Matthew Edelen';
const GA = 'G-8JZDDB21MM';
const HOME_DESC = 'Matthew Edelen: cofounder of Spire Labs, experimenting with agents, hanging out at Ohio State. Writing on MEV, markets and agents.';
if (!existsSync(SITE + 'index.html')) { console.error('run node build.mjs first'); process.exit(1); }
const POSTS = loadPosts();
const esc = s => String(s).replace(/<[^>]+>/g, '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const unesc = s => s.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

// 1. static files the posts and crawlers point at
cpSync(PUBLIC + 'assets', SITE + 'assets', { recursive: true });
cpSync(PUBLIC + 'fur-orange.jpg', SITE + 'fur-orange.jpg');
cpSync(here + 'favicon.svg', SITE + 'favicon.svg'); // dot 'm'; the old one was a 1.5MB traced svg
const OG = existsSync(here + 'og.png') ? (cpSync(here + 'og.png', SITE + 'og.png'), '/og.png') : '/fur-orange.jpg';

// 2. share + feed metadata on every page
const htmlFiles = dir => readdirSync(dir).flatMap(f => {
  const p = dir + f;
  return statSync(p).isDirectory() ? htmlFiles(p + '/') : f.endsWith('.html') ? [p] : [];
});
const bySlug = new Map(POSTS.map(p => [p.slug, p]));
for (const file of htmlFiles(SITE)) {
  let html = readFileSync(file, 'utf8');
  if (html.includes('property="og:title"')) continue; // already done (re-run)
  const rel = file.slice(SITE.length).replace(/index\.html$/, '');
  const is404 = rel === '404.html';
  const path = is404 ? null : '/' + rel;
  const post = path && bySlug.get(path.split('/')[2]);
  const title = unesc((html.match(/<title>([^<]*)<\/title>/) || [, NAME])[1]);
  const desc = unesc((html.match(/<meta name="description" content="([^"]*)">/) || [, ''])[1]) || HOME_DESC;
  const tags = [
    // visits: the same GA4 property the Astro site used (history-change page views are on by default
    // in GA4, so in-page route changes count too). Only on the real domain, never dev or previews.
    `<script async src="https://www.googletagmanager.com/gtag/js?id=${GA}"></script>`,
    `<script>if(location.hostname==='mteam.space'){window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${GA}')}</script>`,
    `<link rel="icon" href="/favicon.svg" type="image/svg+xml">`,
    `<link rel="alternate" type="application/rss+xml" title="${NAME}" href="/rss.xml">`,
    path && `<link rel="canonical" href="${ORIGIN}${path}">`,
    !html.includes('name="description"') && `<meta name="description" content="${esc(desc)}">`,
    `<meta property="og:site_name" content="${NAME}">`,
    `<meta property="og:title" content="${esc(post ? post.title : title)}">`,
    `<meta property="og:description" content="${esc(desc)}">`,
    `<meta property="og:type" content="${post ? 'article' : 'website'}">`,
    path && `<meta property="og:url" content="${ORIGIN}${path}">`,
    `<meta property="og:image" content="${ORIGIN}${OG}">`,
    post && `<meta property="article:published_time" content="${post.date}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:site" content="@mteamisloading">`,
    `<meta name="theme-color" content="#0e0f10">`,
  ].filter(Boolean).join('');
  html = html.replace(/(<\/title>(?:<meta name="description"[^>]*>)?)/, `$1${tags}`);
  writeFileSync(file, html);
}

// 3. feed + sitemap (same URLs the Astro site published)
const rssItems = POSTS.map(p => `<item><title>${esc(p.title)}</title><link>${ORIGIN}/posts/${p.slug}/</link><guid>${ORIGIN}/posts/${p.slug}/</guid><description>${esc(p.desc)}</description><pubDate>${new Date(p.date).toUTCString()}</pubDate></item>`).join('');
writeFileSync(SITE + 'rss.xml', `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${NAME}</title><description>${esc(HOME_DESC)}</description><link>${ORIGIN}/</link>${rssItems}</channel></rss>`);
const urls = ['/', '/posts/', ...POSTS.map(p => `/posts/${p.slug}/`)];
writeFileSync(SITE + 'sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map(u => `<url><loc>${ORIGIN}${u}</loc></url>`).join('')}</urlset>`);
writeFileSync(SITE + 'robots.txt', `User-agent: *\nAllow: /\nSitemap: ${ORIGIN}/sitemap.xml\n`);

// 4. Cloudflare Pages redirects: old Astro routes -> nearest dots route
const REDIRECTS = [
  ['/about', '/'], ['/about/', '/'],
  ['/search', '/posts/'], ['/search/', '/posts/'],
  ['/tags', '/posts/'], ['/tags/', '/posts/'], ['/tags/*', '/posts/'],
  ['/posts/1', '/posts/'], ['/posts/1/', '/posts/'],
  ['/rss.xml/', '/rss.xml'],
  ['/sitemap-index.xml', '/sitemap.xml'], ['/sitemap-0.xml', '/sitemap.xml'],
  ['/admin', '/'], ['/admin/*', '/'],
];
writeFileSync(SITE + '_redirects', REDIRECTS.map(([a, b]) => `${a} ${b} 301`).join('\n') + '\n');
writeFileSync(SITE + '_headers', `/assets/*\n  Cache-Control: public, max-age=604800\n/pictures/*\n  Cache-Control: public, max-age=86400\n`);

// 5. parity: every URL the live sitemap lists must resolve here
const live = existsSync(here + 'live-urls.txt') ? readFileSync(here + 'live-urls.txt', 'utf8').split('\n').filter(Boolean) : [];
const redirected = u => REDIRECTS.some(([a]) => a === u || (a.endsWith('*') && u.startsWith(a.slice(0, -1))));
const served = u => existsSync(SITE + u.slice(1) + (u.endsWith('/') ? 'index.html' : '')) || existsSync(SITE + u.slice(1) + '/index.html');
const missing = live.filter(u => !served(u) && !redirected(u));
// and every /assets/... the posts reference must exist
const refs = [...new Set(POSTS.flatMap(p => [...p.html.matchAll(/mteam\.space(\/assets\/[^"' )]+)/g)].map(m => decodeURI(m[1]))))];
const badRefs = refs.filter(r => !existsSync(SITE + r.slice(1)));
console.log(`cutover: ${htmlFiles(SITE).length} pages tagged, ${POSTS.length} posts in rss/sitemap, ${REDIRECTS.length} redirects, ${refs.length} post assets`);
if (!live.length) console.log('  (no live-urls.txt, skipped live-URL parity)');
if (missing.length) console.log('  LIVE URLS THAT WOULD 404:\n   ' + missing.join('\n   '));
if (badRefs.length) console.log('  MISSING POST ASSETS:\n   ' + badRefs.join('\n   '));
if (missing.length || badRefs.length) process.exit(1);
console.log(`  all ${live.length} live URLs resolve`);
