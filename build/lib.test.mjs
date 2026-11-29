import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const src = fs.readFileSync(new URL('../lib.js', import.meta.url), 'utf8');

function row(line) {
  const window = { CONTENT: { oneLiners: [{ id: 'o1', n: 1, date: '2026-11-29', type: 'built', line }] } };
  vm.runInNewContext(src, { window, document: {} });
  const L = window.LOGLIB;
  return L.rowHTML(L.lines[0]).match(/<p class="txt">(.*?)<\/p>/)[1];
}

test('a bare address becomes a link with its text unchanged', () => {
  assert.equal(row('Made a clock: sahaj-apps.vercel.app'), 'Made a clock: <a href="https://sahaj-apps.vercel.app" rel="noopener">sahaj-apps.vercel.app</a>');
});

test('an https address keeps its path and query', () => {
  assert.equal(row('See https://example.com/a?b=1&c=2 now'), 'See <a href="https://example.com/a?b=1&amp;c=2" rel="noopener">https://example.com/a?b=1&amp;c=2</a> now');
});

test('a sentence-ending dot stays outside the link', () => {
  assert.equal(row('It is live at sahaj-apps.vercel.app.'), 'It is live at <a href="https://sahaj-apps.vercel.app" rel="noopener">sahaj-apps.vercel.app</a>.');
});

test('the rest of the line is still escaped', () => {
  const html = row('<b>x</b> & "y" at a.dev');
  assert.equal(html, '&lt;b&gt;x&lt;/b&gt; &amp; &quot;y&quot; at <a href="https://a.dev" rel="noopener">a.dev</a>');
  assert.equal(row('<script>alert(1)</script>'), '&lt;script&gt;alert(1)&lt;/script&gt;');
});

test('versions, mime types and file names are not linked', () => {
  for (const s of ['Shopify CLI 3.84 broke deploys.', 'served as text/plain', 'edited lib.js and PROGRESS.md', 'run `npm test`']) {
    assert.doesNotMatch(row(s), /<a /, s);
  }
});
