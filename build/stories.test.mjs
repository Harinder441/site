import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { loadStories, storyIndex, storyNext } from './stories.mjs';
import { loadTerms } from '../scripts/check-private.mjs';

const webp = (w, h) => {
  const b = Buffer.alloc(30);
  b.write('RIFF', 0); b.writeUInt32LE(22, 4); b.write('WEBP', 8); b.write('VP8 ', 12); b.writeUInt32LE(10, 16);
  b.writeUInt16LE(w, 26); b.writeUInt16LE(h, 28);
  return b;
};
const md = (project, body) => `---\nproject: ${project}\ntitle: Demo\nlede: A demo.\nstatus: private\nstarted: 2025-09\nfacts: **3** commits\nstack: Node\n---\n\n${body}\n`;
const GOOD = '### Why\n\nBecause.\n\n### How it went\n\n- 28 Sep 2025 · the start · First line.\n- Oct 2025 · Second line.\n\n![alt](a.webp "caption")';

function site(files) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'story-'));
  for (const [f, v] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(root, f)), { recursive: true });
    fs.writeFileSync(path.join(root, f), v);
  }
  return root;
}
const ids = new Set(['demo']);

test('a good story renders sections, timeline and the image', () => {
  const [s] = loadStories(site({ 'stories/demo/index.md': md('demo', GOOD), 'stories/demo/a.webp': webp(1440, 757) }), ids, []);
  assert.match(s.body, /<h3 id="h-why">Why<\/h3>/);
  assert.match(s.body, /<li class="row big"><div class="meta"><span>28 Sep 2025<\/span><span class="k">the start<\/span>/);
  assert.match(s.body, /<img src="\/story\/demo\/a.webp" width="1440" height="757" alt="alt"/);
  assert.match(s.head, /Sep 2025 to now · <b>3<\/b> commits/);
});

test('an "around" year dates a row and a lone portrait image sits narrow', () => {
  const body = '### How it went\n\n- around 2020 · notion · Before.\n- Jul 2026 · After.\n\n![phone](p.webp "Phone")';
  const [s] = loadStories(site({ 'stories/demo/index.md': md('demo', body), 'stories/demo/p.webp': webp(390, 736) }), ids, []);
  assert.match(s.body, /<span>around 2020<\/span><span class="k">notion<\/span>/);
  assert.match(s.body, /<div class="phones"><figure class="shot"><img src="\/story\/demo\/p.webp" width="390" height="736"/);
});

test('a row without a date fails', () => {
  const body = '### How it went\n\n- sometime · Before.\n\n![alt](a.webp "caption")';
  assert.throws(() => loadStories(site({ 'stories/demo/index.md': md('demo', body), 'stories/demo/a.webp': webp(10, 10) }), ids, []), /needs "date · text"/);
});

test('a missing image fails', () => {
  assert.throws(() => loadStories(site({ 'stories/demo/index.md': md('demo', GOOD) }), ids, []), /a.webp is missing/);
});

test('an image the page does not use fails', () => {
  const root = site({ 'stories/demo/index.md': md('demo', GOOD), 'stories/demo/a.webp': webp(10, 10), 'stories/demo/b.webp': webp(10, 10) });
  assert.throws(() => loadStories(root, ids, []), /not used on the page: b.webp/);
});

test('an unknown project fails', () => {
  const root = site({ 'stories/other/index.md': md('other', GOOD), 'stories/other/a.webp': webp(10, 10) });
  assert.throws(() => loadStories(root, ids, []), /project other is not in the site content/);
});

test('a private term fails', () => {
  const root = site({ 'stories/demo/index.md': md('demo', GOOD + '\n\nIt ran on blueberry.'), 'stories/demo/a.webp': webp(10, 10), 'terms.txt': 'blueberry\n' });
  assert.throws(() => loadStories(root, ids, loadTerms(path.join(root, 'terms.txt'))), /private term/);
});

test('an email address fails', () => {
  const root = site({ 'stories/demo/index.md': md('demo', GOOD + '\n\nWrite to someone' + '@' + 'example.com.'), 'stories/demo/a.webp': webp(10, 10) });
  assert.throws(() => loadStories(root, ids, []), /email address/);
});

test('a missing front-matter field fails', () => {
  const root = site({ 'stories/demo/index.md': md('demo', GOOD).replace('lede: A demo.\n', ''), 'stories/demo/a.webp': webp(10, 10) });
  assert.throws(() => loadStories(root, ids, []), /front matter lede missing/);
});

test('an image over 300 KB fails', () => {
  const big = Buffer.concat([webp(10, 10), Buffer.alloc(301 * 1024)]);
  const root = site({ 'stories/demo/index.md': md('demo', GOOD), 'stories/demo/a.webp': big });
  assert.throws(() => loadStories(root, ids, []), /over 300 KB/);
});

test('an image with EXIF fails', () => {
  const exif = Buffer.from('EXIF\x04\x00\x00\x00abcd', 'latin1');
  const root = site({ 'stories/demo/index.md': md('demo', GOOD), 'stories/demo/a.webp': Buffer.concat([webp(10, 10), exif]) });
  assert.throws(() => loadStories(root, ids, []), /EXIF metadata/);
});

test('the index lists every story and the next link wraps round', () => {
  const two = [{ id: 'a', title: 'A & B', lede: 'First **one**.' }, { id: 'b', title: 'Bee', lede: 'Second.' }];
  const idx = storyIndex(two);
  assert.match(idx, /<h3 id="h-a"><a href="\/story\/a\/">A &amp; B<\/a><\/h3><p>First <b>one<\/b>.<\/p>/);
  assert.match(idx, /<a href="\/story\/b\/">Bee<\/a>/);
  assert.match(storyNext(two, 0), /next story: <a href="\/story\/b\/">Bee<\/a> · <a href="\/story\/">all stories<\/a>/);
  assert.match(storyNext(two, 1), /next story: <a href="\/story\/a\/">A &amp; B<\/a>/);
  assert.doesNotMatch(storyNext(two.slice(0, 1), 0), /next story/);
});

test('text is escaped', () => {
  const root = site({ 'stories/demo/index.md': md('demo', GOOD + '\n\n<script>x</script>'), 'stories/demo/a.webp': webp(10, 10) });
  const [s] = loadStories(root, ids, []);
  assert.ok(!s.body.includes('<script>'));
  assert.match(s.body, /&lt;script&gt;/);
});
