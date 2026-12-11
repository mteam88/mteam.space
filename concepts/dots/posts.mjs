// Build-time: the blog's markdown -> the posts the dots site embeds (newest first).
// Needs `marked`: run `npm install` in concepts/dots once.
import { readFileSync, readdirSync } from 'node:fs';
import { marked } from 'marked';
const BLOG = new URL('../../src/content/blog/', import.meta.url).pathname;
// assets live on the real site until this ships inside it
const SITE = 'https://mteam.space';

// same slug as the Astro site (github-slugger on the title), so old links keep working
export const slugOf = t => t.toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, '').replace(/ /g, '-');

function front(src) {
  const m = src.match(/^---\n([\s\S]*?)\n---\n?/);
  const fm = {}; let key = null;
  for (const line of m[1].split('\n')) {
    const kv = line.match(/^(\w+):\s*(.*)$/);
    if (kv) { key = kv[1]; fm[key] = kv[2].replace(/^["']|["']$/g, '').trim(); if (fm[key] === '>-') fm[key] = ''; }
    else if (key && /^\s+\S/.test(line) && !/^\s+-/.test(line)) fm[key] = (fm[key] + ' ' + line.trim()).trim();
  }
  return { fm, body: src.slice(m[0].length) };
}
// smart quotes / dashes in text only (never inside tags, code or pre)
function smarten(html) {
  return html.split(/(<pre[\s\S]*?<\/pre>|<code[\s\S]*?<\/code>|<[^>]+>)/g).map((s, i) => {
    if (i % 2) return s;
    return s
      .replace(/&quot;/g, '"').replace(/&#39;/g, "'")
      .replace(/(^|[\s(\[—–-])"/g, '$1“').replace(/"/g, '”')
      .replace(/(\w)'(\w)/g, '$1’$2').replace(/(^|[\s(\[])'/g, '$1‘').replace(/'/g, '’')
      .replace(/ -- /g, ' — ').replace(/(\d)-(\d)/g, '$1–$2');
  }).join('');
}
function postHtml(md) {
  let html = marked.parse(md, { gfm: true, breaks: false });
  // section headings: "I. Introduction" -> numeral + text (the rail labels sections by these)
  let n = 0;
  html = html.replace(/<h2>(.*?)<\/h2>/g, (_, t) => {
    const m = t.match(/^([IVX]+)\.\s+(.*)$/);
    const text = m ? m[2] : t, num = m ? m[1] : String(++n);
    const id = text.toLowerCase().replace(/&amp;/g, 'and').replace(/<[^>]+>/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    return `<h2 id="${id}" data-num="${num}"><span class="num">${m ? num : ''}</span><span class="ht">${text}</span></h2>`;
  });
  html = html.replace(/<p>\s*-- ?(<a [^>]+>[^<]+<\/a>)<\/p>/g, '<p class="cite">— $1</p>');
  html = html.replace(/<p>- ([\s\S]*?)<\/p>/g, (_, inner) =>
    '<ul class="qlist">' + inner.split(/<br>\s*- ?/).map(s => `<li>${s.trim()}</li>`).join('') + '</ul>');
  html = html.replace(/<p>(<img [^>]+>)<\/p>/g, '<figure>$1</figure>');
  html = html.replace(/<img src="\/(?!\/)/g, `<img loading="lazy" decoding="async" src="${SITE}/`).replace(/<img src="http/g, '<img loading="lazy" decoding="async" src="http');
  html = html.replace(/<video src="\/(?!\/)/g, `<video preload="metadata" src="${SITE}/`).replace(/<p>\s*(<video [\s\S]*?<\/video>)\s*<\/p>/g, '<figure>$1</figure>');
  html = html.replace(/<pre><code class="language-(\w+)">/g, '<pre data-lang="$1"><code>');
  html = html.replace(/<a href="\/(?!\/)/g, `<a href="${SITE}/`).replace(/<a href="http/g, '<a target="_blank" rel="noopener" href="http');
  return smarten(html);
}
function plain(md) {
  return md.replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[*_`>#]/g, '').replace(/\s+/g, ' ').trim();
}
// most posts have no frontmatter description: use one of the post's own opening sentences
const pickSentence = {
  'based-l3s': /Spire has been thinking[^.]*?network extensions/,
  'builder-censorship': /Ethereum now faces[^.]*\./,
  'read-believe': /Something that has been on my mind[^.]*\./,
  'smart-contract-marketplace': null,
};
export function loadPosts() {
  return readdirSync(BLOG).filter(f => f.endsWith('.md')).map(f => {
    const file = f.replace(/\.md$/, '');
    const { fm, body } = front(readFileSync(BLOG + f, 'utf8'));
    if (fm.draft === 'true') return null;
    let desc = fm.description || '';
    if (!desc) {
      const txt = plain(body), re = pickSentence[file], hit = re && txt.match(re);
      desc = hit ? hit[0] : (txt.match(/[^.!?]{40,}?[.!?](?=\s|$)/) || [txt.slice(0, 160)])[0];
    }
    desc = smarten(desc.replace(/\.$/, '').trim() + '.');
    const date = new Date(fm.pubDatetime.replace(/T(\d):/, 'T0$1:'));
    return {
      slug: slugOf(fm.postSlug || fm.title), title: smarten(fm.title.replace(/\s+/g, ' ')), date: date.toISOString(), desc,
      mins: Math.max(1, Math.round(plain(body).split(' ').length / 230)), html: postHtml(body),
    };
  }).filter(Boolean).sort((a, b) => b.date.localeCompare(a.date));
}
