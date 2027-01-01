// Turns the text of a post or page into tidy blocks: words, photos and videos.
// The old WordPress posts carry sizes and colours of their own; this drops them,
// uses the largest copy of each photo, and lays long runs of photos out as a grid.
import { parse } from 'node-html-parser';
import { PHOTOS } from './photos.js';

const norm = (s) => s.replace(/&nbsp;|\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
const plain = (s) => norm(s).toLowerCase().replace(/&[#\w]+;|[^a-z0-9]/g, '');
const isBlock = (n) => /^(p|div|h\d|ul|ol|blockquote|figure|hr|table)$/i.test(n.rawTagName ?? '');
const trimBr = (s) => s.replace(/^(\s|&nbsp;|<br\s*\/?>)+|(\s|&nbsp;|<br\s*\/?>)+$/gi, '');

/** The largest copy of a photo: "name-300x200.jpg" is a small copy of "name.jpg". */
export function photo(src, alt = '', href) {
  const names = [src?.replace(/-\d+x\d+(?=\.\w+$)/, ''), src];
  const stem = (s) => s.split('/').pop().replace(/(-\d+x\d+)?\.\w+$/, '');
  if (href && src && stem(href).length > 4 && (stem(src).startsWith(stem(href)) || stem(href).startsWith(stem(src)))) names.push(href);
  const best = names.filter((n) => PHOTOS[n]).sort((a, b) => PHOTOS[b].width - PHOTOS[a].width)[0];
  return best ? { src: best, alt: norm(alt), ...PHOTOS[best] } : null;
}

function tidy(node) {
  for (const el of node.querySelectorAll('*')) {
    for (const a of ['style', 'class', 'align', 'width', 'height', 'dir', 'data-term', 'id']) {
      if (!(/^(img)$/i.test(el.rawTagName) && /width|height/.test(a))) el.removeAttribute(a);
    }
    if (/^(span|wbr)$/i.test(el.rawTagName)) el.replaceWith(...el.childNodes);
  }
}

export function blocks(html, title = '') {
  const root = parse(html), out = [];
  const text = (h, tag = 'p') => {
    const inner = trimBr(h);
    if (norm(inner.replace(/<[^>]+>/g, ''))) out.push({ type: 'text', tag, html: `<${tag}>${inner}</${tag}>` });
    else if (tag === 'p') out.push({ type: 'gap' });
  };
  const media = (node) => {
    for (const box of node.querySelectorAll('.wp-caption')) { takePhotos(box, norm(box.querySelector('.wp-caption-text')?.text ?? '')); box.remove(); }
    takePhotos(node);
    for (const f of node.querySelectorAll('iframe')) {
      out.push({ type: 'video', src: f.getAttribute('src'), title: f.getAttribute('title') ?? 'Video' }); f.remove();
    }
    const sounds = node.querySelectorAll('audio');
    for (const a of sounds) {
      const src = a.getAttribute('src') ?? a.querySelector('source')?.getAttribute('src');
      if (!out.some((b) => b.type === 'audio' && b.src === src)) out.push({ type: 'audio', src });
      a.remove();
    }
  };
  const takePhotos = (node, caption = '') => {
    for (const img of node.querySelectorAll('img')) {
      const link = img.closest('a');
      const p = photo(img.getAttribute('src'), img.getAttribute('alt'), link?.getAttribute('href'));
      if (!p || p.width <= 64) continue; // small icons stay in the text
      if (caption && plain(caption) !== plain(title)) p.caption = caption;
      const last = out.at(-1);
      if (last?.type === 'photos') last.photos.push(p); else out.push({ type: 'photos', photos: [p] });
      img.remove();
      if (link && !norm(link.text) && !link.querySelector('img')) link.remove();
    }
  };
  const walk = (parent) => {
    let run = '';
    const flush = () => { if (norm(run.replace(/<br\s*\/?>/gi, ''))) { const n = parse(run); media(n); tidy(n); if (norm(n.text)) text(n.toString()); } run = ''; };
    for (const n of parent.childNodes) {
      if (!isBlock(n)) { if (n.nodeType !== 8) run += n.toString(); continue; }
      flush();
      const tag = n.rawTagName.toLowerCase();
      if (n.classNames?.includes?.('wp-caption')) { const w = parse(n.toString()); media(w); }
      else if (n.classNames?.includes?.('media-gone')) out.push({ type: 'text', tag: 'p', html: `<p class="media-gone">${n.innerHTML}</p>` });
      else if (/^(div|p|figure)$/.test(tag) && n.childNodes.some(isBlock)) walk(n);
      else if (/^(ul|ol|blockquote|table|hr)$/.test(tag)) { tidy(n); out.push({ type: 'text', tag, html: n.toString() }); }
      else {
        const before = out.length; media(n); tidy(n);
        if (out.length === before || norm(n.text)) text(n.innerHTML, /^h\d$/.test(tag) ? 'h2' : 'p');
      }
    }
    flush();
  };
  walk(root);
  return out;
}

const join = (list) => {
  // Photos with nothing between them but blank lines belong to the same grid.
  const out = [];
  for (const b of list) {
    if (b.type === 'gap') continue;
    const last = out.at(-1);
    if (b.type === 'photos' && last?.type === 'photos') last.photos.push(...b.photos);
    else out.push(b.type === 'photos' ? { ...b, photos: [...b.photos] } : b);
  }
  return out;
};

/** How to show a post: its main picture, its blocks, or a set of captioned pictures. */
export function layout(html, title, pickLead = true) {
  const raw = blocks(html, title);
  const groups = raw.filter((b) => b.type === 'photos').length;
  const words = raw.filter((b) => b.type === 'text').length;
  if (groups >= 8 && words >= groups * 0.8) {
    // A poster set: the words before each picture are its caption.
    const intro = [], set = []; let words = [], first = true;
    for (const b of raw) {
      if (b.type === 'gap') { if (first && words.length) { intro.push(...words); words = []; first = false; } }
      else if (b.type === 'text') {
        if (first && /thanks to/i.test(b.html)) { intro.push(b); continue; }
        words.push(b);
      } else if (b.type === 'photos') { set.push({ photos: b.photos, words }); words = []; first = false; }
    }
    return { intro, set, after: words, blocks: [], lead: null };
  }
  const list = join(raw);
  let lead = null;
  const i = list.findIndex((b) => b.type === 'photos');
  const total = list.reduce((n, b) => n + (b.photos?.length ?? 0), 0);
  if (pickLead && i >= 0 && total < 8 && !list.some((b) => b.type === 'video')) {
    lead = list[i].photos[0];
    const rest = list[i].photos.slice(1);
    if (rest.length) list[i] = { ...list[i], photos: rest }; else list.splice(i, 1);
  }
  return { intro: [], set: null, after: [], blocks: list, lead };
}
