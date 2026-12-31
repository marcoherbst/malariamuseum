import { posts } from '../../lib/content.js';
import { SITE, NAME, TAGLINE, AUTHOR } from '../../lib/site.js';
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export function GET() {
  const items = posts.slice(0, 10).map((p) => `<item>
<title>${esc(p.title)}</title>
<link>${SITE}${p.url}</link>
<dc:creator>${esc(AUTHOR)}</dc:creator>
<pubDate>${new Date(p.iso + 'Z').toUTCString()}</pubDate>
${p.categories.map((c) => `<category>${esc(c.name)}</category>`).join('')}
<guid isPermaLink="false">${p.wpId ? `http://malariamuseum.com/?p=${p.wpId}` : SITE + p.url}</guid>
<description>${esc(p.description)}</description>
</item>`).join('\n');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>${NAME}</title>
<atom:link href="${SITE}/feed/" rel="self" type="application/rss+xml" />
<link>${SITE}</link>
<description>${esc(TAGLINE)}</description>
<language>en</language>
${items}
</channel>
</rss>
`, { headers: { 'Content-Type': 'application/rss+xml' } });
}
