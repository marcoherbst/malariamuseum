// Runs after the build. When BASE_PATH is set (the test copy lives in a sub-folder),
// adds that folder to every address that starts at the site root.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
const base = (process.env.BASE_PATH ?? '').replace(/\/$/, '');
if (base) {
  for (const f of readdirSync('dist', { recursive: true })) {
    if (!/\.(html|css)$/.test(f)) continue;
    const path = `dist/${f}`, old = readFileSync(path, 'utf8');
    const text = f.endsWith('.css')
      ? old.replace(/url\((["']?)\/(?!\/)/g, `url($1${base}/`)
      : old.replace(/<[a-z][^>]*>/gi, (tag) => tag.replace(/(\s(?:href|src|action|poster|value)=")\/(?!\/)/g, `$1${base}/`));
    if (text !== old) writeFileSync(path, text);
  }
  console.log(`Addresses now start with ${base}/`);
}
