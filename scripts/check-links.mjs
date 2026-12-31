// Fails if any page points to a page, image or file that isn't in the built site.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
const base = (process.env.BASE_PATH ?? '').replace(/\/$/, '');
const bad = new Set(); let n = 0;
for (const f of readdirSync('dist', { recursive: true }).filter((f) => /\.(html|css)$/.test(f))) {
  for (const [, raw] of readFileSync(`dist/${f}`, 'utf8').matchAll(/(?:\s(?:href|src|action)="|url\(["']?)(\/(?!\/)[^"')]*)/g)) {
    n++;
    const url = decodeURIComponent(raw.replace(/&amp;|&#38;/g, '&').split(/[?#]/)[0]);
    const p = 'dist' + (url.startsWith(base) ? url.slice(base.length) : `/OUTSIDE-BASE${url}`);
    const ok = existsSync(p) && (!statSync(p).isDirectory() || existsSync(`${p}/index.html`) || existsSync(`${p}/index.xml`));
    if (!ok) bad.add(`${raw}  (on ${f})`);
  }
}
console.log(`${n} internal links checked, ${bad.size} broken`);
for (const b of bad) console.log('  ' + b);
process.exit(bad.size || !n ? 1 : 0);
