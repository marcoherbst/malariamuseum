// Runs after the build: makes the photo copies, then, when BASE_PATH is set (the test copy lives in a sub-folder),
// adds that folder to every address that starts at the site root.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import sharp from 'sharp';

// Smaller copies of the photos: /img/640/2014/05/18.jpg.webp is 2014/05/18.jpg, at most 640 wide.
const wanted = new Set();
for (const f of readdirSync('dist', { recursive: true }).filter((f) => f.endsWith('.html'))) {
  for (const [u] of readFileSync(`dist/${f}`, 'utf8').matchAll(/\/img\/\d+\/[^"\s]+?\.webp/g)) wanted.add(decodeURI(u));
}
await Promise.all([...wanted].map(async (u) => {
  const [, width, name] = u.match(/^\/img\/(\d+)\/(.+)\.webp$/);
  mkdirSync(dirname(`dist${u}`), { recursive: true });
  await sharp(`public/wp-content/uploads/${name}`).rotate().resize({ width: Number(width), withoutEnlargement: true }).webp({ quality: 80 }).toFile(`dist${u}`);
}));
console.log(`${wanted.size} photo copies made`);
const base = (process.env.BASE_PATH ?? '').replace(/\/$/, '');
if (base) {
  for (const f of readdirSync('dist', { recursive: true })) {
    if (!/\.(html|css)$/.test(f)) continue;
    const path = `dist/${f}`, old = readFileSync(path, 'utf8');
    const text = old
      .replace(/url\((["']?)\/(?!\/)/g, `url($1${base}/`)
      .replace(/<[a-z][^>]*>/gi, (tag) => tag.replace(/(\s(?:href|src|action|poster|value)=")\/(?!\/)/g, `$1${base}/`));
    if (text !== old) writeFileSync(path, text);
  }
  console.log(`Addresses now start with ${base}/`);
}
