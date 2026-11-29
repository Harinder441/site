import fs from 'node:fs';
import path from 'node:path';
import { scanText } from '../scripts/check-private.mjs';

const FIELDS = ['project', 'title', 'lede', 'status', 'started', 'facts', 'stack'];
const MAX_IMAGE = 300 * 1024;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DATE = /^(around )?((\d{1,2} )?(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) )?\d{4}$/;

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const inline = (s) => esc(s)
  .replace(/`([^`]+)`/g, '<code>$1</code>')
  .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
  .replace(/\*([^*]+)\*/g, '<em>$1</em>');
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export function webpSize(buf) {
  if (buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WEBP') return null;
  const kind = buf.toString('ascii', 12, 16);
  if (kind === 'VP8 ') return { width: buf.readUInt16LE(26) & 0x3fff, height: buf.readUInt16LE(28) & 0x3fff };
  if (kind === 'VP8L') {
    const b = buf.readUInt32LE(21);
    return { width: (b & 0x3fff) + 1, height: ((b >> 14) & 0x3fff) + 1 };
  }
  if (kind === 'VP8X') return { width: buf.readUIntLE(24, 3) + 1, height: buf.readUIntLE(27, 3) + 1 };
  return null;
}

function webpMeta(buf) {
  for (let at = 12; at + 8 <= buf.length;) {
    const id = buf.toString('ascii', at, at + 4);
    if (id === 'EXIF' || id === 'XMP ' || id === 'ICCP') return id.trim();
    at += 8 + buf.readUInt32LE(at + 4) + (buf.readUInt32LE(at + 4) & 1);
  }
  return null;
}

export function parseStory(src) {
  const m = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(src.replace(/\r\n/g, '\n'));
  if (!m) throw new Error('no front matter');
  const meta = {};
  for (const row of m[1].split('\n')) {
    const kv = /^([a-z]+):\s*(.*)$/.exec(row);
    if (kv) meta[kv[1]] = kv[2].trim();
  }
  for (const f of FIELDS) if (!meta[f]) throw new Error(`front matter ${f} missing`);
  if (!/^\d{4}-\d{2}$/.test(meta.started)) throw new Error('started is not YYYY-MM');
  return { meta, body: m[2] };
}

function figure(img, base, images) {
  const m = /^!\[([^\]]+)\]\(([a-z0-9-]+\.webp) "([^"]+)"\)$/.exec(img);
  if (!m) throw new Error(`bad image line: ${img}`);
  const bytes = images.get(m[2]);
  if (!bytes) throw new Error(`image ${m[2]} is missing`);
  images.used.add(m[2]);
  const { width, height } = webpSize(bytes);
  return `<figure class="shot"><img src="${base}${m[2]}" width="${width}" height="${height}" alt="${esc(m[1])}" loading="lazy"><figcaption>${inline(m[3])}</figcaption></figure>`;
}

function list(items) {
  if (items.every((t) => /^\*\*[^*]+\*\* /.test(t))) {
    return '<ul class="today">' + items.map((t) => {
      const m = /^\*\*([^*]+)\*\* (.+)$/.exec(t);
      return `<li><b>${esc(m[1])}</b><span>${inline(m[2])}</span></li>`;
    }).join('') + '</ul>';
  }
  return '<ol class="rows">' + items.map((t) => {
    const parts = t.split(' · ');
    if (parts.length < 2 || !DATE.test(parts[0])) throw new Error(`timeline row needs "date · text": ${t}`);
    const tag = parts.length > 2 ? parts[1] : '';
    const text = parts.slice(tag ? 2 : 1).join(' · ');
    return `<li class="row${tag ? ' big' : ''}"><div class="meta"><span>${esc(parts[0])}</span>${tag ? `<span class="k">${esc(tag)}</span>` : ''}</div><p class="txt">${inline(text)}</p></li>`;
  }).join('') + '</ol>';
}

export function renderStory(story, id, images) {
  const base = `/story/${id}/`;
  const out = [];
  let open = false;
  for (const block of story.body.split(/\n{2,}/).map((b) => b.trim()).filter(Boolean)) {
    const rows = block.split('\n');
    if (block.startsWith('### ')) {
      if (rows.length > 1) throw new Error(`heading needs a blank line after it: ${rows[0]}`);
      const h = block.slice(4).trim();
      if (open) out.push('</section>');
      out.push(`<section aria-labelledby="h-${slug(h)}"><h3 id="h-${slug(h)}">${esc(h)}</h3>`);
      open = true;
    } else if (rows.every((r) => r.startsWith('![')) && rows.length > 1) {
      out.push('<div class="phones">' + rows.map((r) => figure(r, base, images)).join('') + '</div>');
    } else if (rows[0].startsWith('![')) {
      const fig = figure(block, base, images);
      const [, w, h] = /width="(\d+)" height="(\d+)"/.exec(fig);
      out.push(+h > +w ? `<div class="phones">${fig}</div>` : fig);
    } else if (rows.every((r) => r.startsWith('- '))) {
      out.push(list(rows.map((r) => r.slice(2).trim())));
    } else if (/^\*[^*].*\*$/.test(block)) {
      out.push(`<p class="aside">${inline(block.slice(1, -1).replace(/\n/g, ' '))}</p>`);
    } else {
      out.push(`<p>${inline(block.replace(/\n/g, ' '))}</p>`);
    }
  }
  if (open) out.push('</section>');
  const { meta } = story;
  const [y, mo] = meta.started.split('-').map(Number);
  return {
    title: meta.title,
    lede: meta.lede,
    head: `<div class="page-h"><h2>${esc(meta.title)} <span class="st">${esc(meta.status)}</span></h2>` +
      `<p class="lede">${inline(meta.lede)}</p>` +
      `<p class="counts mono">${MONTHS[mo - 1]} ${y} to now · ${inline(meta.facts)}</p>` +
      `<p class="stackline">${esc(meta.stack)}</p></div>`,
    body: out.join('\n'),
  };
}

export function storyIndex(stories) {
  return stories.map((s) => `<section aria-labelledby="h-${s.id}"><h3 id="h-${s.id}"><a href="/story/${s.id}/">${esc(s.title)}</a></h3><p>${inline(s.lede)}</p></section>`).join('\n');
}

export function storyNext(stories, i) {
  const next = stories.length > 1 ? stories[(i + 1) % stories.length] : null;
  return `<nav class="crumb mono next" aria-label="More stories">${next ? `next story: <a href="/story/${next.id}/">${esc(next.title)}</a> · ` : ''}<a href="/story/">all stories</a></nav>`;
}

export function loadStories(root, projectIds, terms) {
  const dir = path.join(root, 'stories');
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((d) => fs.statSync(path.join(dir, d)).isDirectory()).sort().map((id) => {
    const where = `story ${id}`;
    try {
      if (!/^[a-z0-9-]+$/.test(id)) throw new Error('folder name must be a-z, 0-9 or -');
      const folder = path.join(dir, id);
      const story = parseStory(fs.readFileSync(path.join(folder, 'index.md'), 'utf8'));
      if (story.meta.project !== id) throw new Error(`project ${story.meta.project} does not match the folder`);
      if (!projectIds.has(id)) throw new Error(`project ${id} is not in the site content`);
      const images = new Map();
      images.used = new Set();
      for (const f of fs.readdirSync(folder).filter((f) => f !== 'index.md' && f !== '.DS_Store')) {
        if (!/^[a-z0-9-]+\.webp$/.test(f)) throw new Error(`${f}: only lower-case .webp images may sit beside index.md`);
        const bytes = fs.readFileSync(path.join(folder, f));
        if (bytes.length > MAX_IMAGE) throw new Error(`${f} is over 300 KB`);
        if (!webpSize(bytes)) throw new Error(`${f} is not a WebP image`);
        const meta = webpMeta(bytes);
        if (meta) throw new Error(`${f} carries ${meta} metadata`);
        images.set(f, bytes);
      }
      const page = renderStory(story, id, images);
      const unused = [...images.keys()].filter((f) => !images.used.has(f));
      if (unused.length) throw new Error(`images not used on the page: ${unused.join(', ')}`);
      const hits = scanText(page.head + '\n' + page.body, terms);
      if (hits.length) throw new Error(`text matches ${hits.map((h) => h.what).join(', ')}`);
      return { id, ...page, images };
    } catch (e) {
      throw new Error(`${where}: ${e.message}`);
    }
  });
}
