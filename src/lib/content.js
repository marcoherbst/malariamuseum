// Reads everything in src/content. Each file starts with settings between --- lines,
// followed by the text: HTML for .html files, Markdown for .md files.
import * as yaml from 'js-yaml';
import { marked } from 'marked';
import taxonomy from '../data/taxonomy.json';
import { PER_PAGE } from './site.js';
import { layout, photo } from './body.js';

// Where a post appears: the collection, or the stories.
export const COLLECTION = [['posters', 'Posters and signs'], ['objects', 'Objects'], ['papers', 'Books and papers'], ['film', 'Film and audio']];
export const STORIES = [['articles', 'Articles'], ['field', 'In the field'], ['news', 'News and events']];
const SECTIONS = Object.fromEntries([...COLLECTION, ...STORIES]);
const short = (s, n = 150) => { const t = (s ?? '').replace(/\s*…$/, ''); return t.length <= n && t === s ? t : `${t.slice(0, n).replace(/\s+\S*$/, '').replace(/[\s,.;:–-]+$/, '')}…`; };

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function parse(file, raw) {
  const m = raw.replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) throw new Error(`${file}: missing the settings block between --- lines`);
  const data = yaml.load(m[1]);
  if (!data.title || !data.slug) throw new Error(`${file}: needs a title and a slug`);
  return { ...data, body: file.endsWith('.md') ? marked.parse(m[2]) : m[2] };
}

const slugify = (s) => s.toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_]+/g, '-');
const terms = (names, kind) => (names ?? []).map((name) => {
  const slug = taxonomy[kind][name] ?? slugify(name);
  return { name, slug, url: `/blog/${kind === 'tags' ? 'tag' : 'category'}/${slug}/` };
});

export const posts = Object.entries(import.meta.glob('../content/posts/*.{html,md}', { query: '?raw', import: 'default', eager: true }))
  .map(([file, raw]) => {
    const p = parse(file, raw);
    if (!p.date) throw new Error(`${file}: needs a date`);
    const iso = p.date instanceof Date ? p.date.toISOString().slice(0, 19) : String(p.date);
    const [year, month, day] = iso.slice(0, 10).split('-');
    const section = p.section ?? 'news';
    if (!SECTIONS[section]) throw new Error(`${file}: section must be one of ${Object.keys(SECTIONS).join(', ')}`);
    const view = layout(p.body, p.title);
    // The picture on its card: the largest copy of the main photo.
    const own = p.image && photo(p.image.src, p.image.alt);
    const first = view.lead ?? view.set?.[0].photos[0] ?? view.blocks.find((b) => b.photos)?.photos[0];
    const cover = [own, first].filter(Boolean).sort((a, b) => b.width - a.width)[0] ?? null;
    return {
      ...p, iso, section, view, cover,
      sectionName: SECTIONS[section],
      inCollection: COLLECTION.some(([k]) => k === section),
      blurb: p.summary ?? (p.description ? short(p.description) : ''),
      monthYear: `${MONTHS[month - 1]} ${year}`, year, month, day,
      monthShort: MONTHS[month - 1].slice(0, 3),
      url: `/blog/${year}/${month}/${day}/${p.slug}/`,
      categories: terms(p.categories?.length ? p.categories : ['Uncategorized'], 'categories'),
      tags: terms(p.tags, 'tags'),
      countryUrl: p.country && `/country/${slugify(p.country)}/`,
    };
  })
  .sort((a, b) => (a.iso < b.iso ? 1 : a.iso > b.iso ? -1 : (b.wpId ?? 0) - (a.wpId ?? 0)));

export const pages = Object.entries(import.meta.glob('../content/pages/*.{html,md}', { query: '?raw', import: 'default', eager: true }))
  .map(([file, raw]) => { const p = parse(file, raw); return { ...p, view: layout(p.body, p.title, p.slug === 'about') }; })
  .sort((a, b) => (a.menuOrder ?? 99) - (b.menuOrder ?? 99));

const groupBy = (list, keyOf) => {
  const out = new Map();
  for (const item of list) for (const k of keyOf(item)) out.set(k, [...(out.get(k) ?? []), item]);
  return out;
};

export const months = [...groupBy(posts, (p) => [`${p.year}/${p.month}`])].map(([key, list]) => ({
  url: `/blog/${key}/`, name: `${MONTHS[key.slice(5) - 1]} ${key.slice(0, 4)}`, posts: list,
}));

const byName = (a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' });
export const countries = [...groupBy(posts, (p) => (p.country ? [p.countryUrl] : []))]
  .map(([url, list]) => ({ url, name: list[0].country, posts: list, label: 'Country', bodyClass: 'archive' })).sort(byName);
export const categories = [...groupBy(posts, (p) => p.categories.map((c) => c.url))]
  .map(([url, list]) => ({ url, name: list[0].categories.find((c) => c.url === url).name, posts: list })).sort(byName);

// Every blog listing except the home page: months, years, categories, tags and author.
export const archives = [
  ...months.map((m) => ({ ...m, label: 'Monthly Archives', bodyClass: 'archive date' })),
  ...[...groupBy(posts, (p) => [p.year])].map(([y, list]) => ({ url: `/blog/${y}/`, name: y, posts: list, label: 'Yearly Archives', bodyClass: 'archive date' })),
  ...['categories', 'tags'].flatMap((kind) =>
    [...groupBy(posts, (p) => p[kind].map((t) => t.url))].map(([url, list]) => ({
      url, name: list[0][kind].find((t) => t.url === url).name, posts: list,
      label: kind === 'tags' ? 'Tag Archives' : 'Category Archives',
      bodyClass: `archive ${kind === 'tags' ? 'tag' : 'category'}`,
    }))),
  { url: '/blog/author/admin/', name: 'Marco Herbst', posts, label: 'Author Archives', bodyClass: 'archive author' },
];

export function paginate(url, list) {
  const total = Math.max(1, Math.ceil(list.length / PER_PAGE));
  const link = (n) => (n === 1 ? url : `${url}page/${n}/`);
  return Array.from({ length: total }, (_, i) => ({
    number: i + 1,
    url: link(i + 1),
    posts: list.slice(i * PER_PAGE, (i + 1) * PER_PAGE),
    older: i + 1 < total ? link(i + 2) : null,
    newer: i > 0 ? link(i) : null,
  }));
}
