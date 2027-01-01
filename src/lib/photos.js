// The size of every picture in public/wp-content/uploads, and the addresses of the
// smaller copies that scripts/finish.mjs makes after the build.
import { readdirSync } from 'node:fs';
import sharp from 'sharp';
const root = 'public', dir = '/wp-content/uploads';
export const PHOTOS = {};
await Promise.all(readdirSync(root + dir, { recursive: true }).filter((f) => /\.(jpe?g|png|gif|webp)$/i.test(f)).map(async (f) => {
  try {
    const m = await sharp(`${root}${dir}/${f}`).metadata();
    const turned = m.orientation >= 5;
    PHOTOS[`${dir}/${f}`] = { width: turned ? m.height : m.width, height: turned ? m.width : m.height };
  } catch { /* not a picture that can be read */ }
}));
export const sized = (src, width) => (import.meta.env.DEV ? src : `/img/${width}${src.replace(dir, '')}.webp`);
