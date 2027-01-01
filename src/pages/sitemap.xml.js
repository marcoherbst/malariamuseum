import { posts, pages } from '../lib/content.js';
import { SITE } from '../lib/site.js';
export function GET() {
  const urls = ['/', '/collection/', '/stories/', ...pages.map((p) => `/${p.slug}/`), ...posts.map((p) => p.url)];
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `<url><loc>${SITE}${u}</loc></url>`).join('\n')}
</urlset>
`);
}
