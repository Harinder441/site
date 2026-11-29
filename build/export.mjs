import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GENERIC, loadTerms, scanText } from '../scripts/check-private.mjs';
import { loadStories, storyIndex, storyNext } from './stories.mjs';
import { prerender } from './prerender.mjs';
import { execFileSync } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const STATICS = [
  'index.html', 'changelog.html', 'about.html', '404.html', 'styles.css', 'nojs.css', 'lib.js', 'app.js', 'changelog.js', 'about.js',
  'og.png', 'favicon-32.png', 'apple-touch-icon.png',
  'fonts/site-serif-regular.woff2', 'fonts/site-serif-italic.woff2', 'fonts/jetbrains-mono.woff2',
];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const TYPES = ['learned', 'built', 'fixed', 'happy'];
const AVATAR_TYPES = { 'image/webp': 'webp', 'image/png': 'png', 'image/jpeg': 'jpg' };
const KEEP = {
  oneLiners: ['id', 'n', 'date', 'type', 'line'],
  journey: ['id', 'date', 'end', 'era', 'title', 'line'],
  projects: ['id', 'name', 'year', 'date', 'era', 'what', 'stack', 'link', 'repo', 'status', 'released'],
  now: ['id', 'kind', 'line'],
};

function fail(msg) {
  console.error(`build failed: ${msg}`);
  process.exit(1);
}

const readJson = (f) => JSON.parse(fs.readFileSync(path.join(root, f), 'utf8'));
const isStr = (v) => typeof v === 'string' && v.trim() !== '';
const isDate = (v) => typeof v === 'string' && /^\d{4}(-\d{2}(-\d{2})?)?$/.test(v);
const isUrl = (v) => v == null || (typeof v === 'string' && /^https:\/\/[^\s"'<>]+$/.test(v));
const pickKeys = (o, keys) => Object.fromEntries(keys.filter((k) => o[k] !== undefined).map((k) => [k, o[k]]));

async function load() {
  const url = process.env.SITE_EXPORT_URL;
  const token = process.env.SITE_EXPORT_TOKEN;
  if (!url && !token) {
    if (process.env.VERCEL_ENV === 'production') fail('production build without SITE_EXPORT_URL and SITE_EXPORT_TOKEN');
    return { pack: readJson('content.sample.json'), source: 'sample' };
  }
  if (!url || !token) fail('SITE_EXPORT_URL and SITE_EXPORT_TOKEN must be set together');
  if (!/^https:\/\//.test(url)) fail('SITE_EXPORT_URL must be https');
  const headers = { 'x-site-token': token, accept: 'application/json' };
  if (process.env.SITE_EXPORT_APIKEY) headers.apikey = process.env.SITE_EXPORT_APIKEY;
  let res;
  try {
    res = await fetch(url, { headers, signal: AbortSignal.timeout(20000) });
  } catch (e) {
    fail(`export request failed (${e.name})`);
  }
  if (!res.ok) fail(`export returned HTTP ${res.status}`);
  try {
    return { pack: await res.json(), source: 'export' };
  } catch {
    fail('export is not JSON');
  }
}

function validate(pack) {
  if (!pack || typeof pack !== 'object') fail('content is not an object');
  for (const k of Object.keys(KEEP)) if (!Array.isArray(pack[k])) fail(`${k} is not a list`);
  if (!pack.oneLiners.length) fail('0 one-liners');
  const ids = new Set(), ns = new Set();
  const uniq = (id, what) => { if (!isStr(id) || ids.has(id)) fail(`${what}: missing or duplicate id`); ids.add(id); };
  pack.oneLiners.forEach((o, i) => {
    uniq(o.id, `one-liner ${i}`);
    if (!Number.isInteger(o.n) || o.n < 1 || ns.has(o.n)) fail(`one-liner ${o.id}: bad or duplicate n`);
    ns.add(o.n);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(o.date || '')) fail(`one-liner ${o.id}: bad date`);
    if (!TYPES.includes(o.type)) fail(`one-liner ${o.id}: bad type`);
    if (!isStr(o.line) || o.line.length > 400) fail(`one-liner ${o.id}: bad line`);
  });
  pack.journey.forEach((o, i) => {
    uniq(o.id, `milestone ${i}`);
    if (!isDate(o.date) || (o.end != null && !isDate(o.end)) || !isStr(o.title) || !isStr(o.line)) fail(`milestone ${o.id}: bad fields`);
  });
  pack.projects.forEach((o, i) => {
    uniq(o.id, `project ${i}`);
    if (!isStr(o.name) || !isUrl(o.link) || !isUrl(o.repo) || (o.stack != null && !Array.isArray(o.stack))) fail(`project ${o.id}: bad fields`);
  });
  pack.now.forEach((o, i) => { uniq(o.id, `now ${i}`); if (!isStr(o.line)) fail(`now ${o.id}: bad line`); });
  const p = pack.profile || {};
  if (!isStr(p.headline) || !isStr(p.role)) fail('profile headline or role missing');
  const links = pack.links || {};
  for (const k of ['github', 'linkedin', 'hos']) if (!isUrl(links[k])) fail(`link ${k} is not https`);
  return ids;
}

function avatar(pack) {
  const a = pack.avatar;
  if (a == null) return { ext: 'webp', bytes: fs.readFileSync(path.join(root, 'assets/avatar.sample.webp')), from: 'sample' };
  const ext = AVATAR_TYPES[a.mime];
  if (!ext || typeof a.data !== 'string') fail('avatar has a bad type or no data');
  const bytes = Buffer.from(a.data, 'base64');
  if (!bytes.length || bytes.length > 200 * 1024) fail('avatar is empty or over 200 KB');
  return { ext, bytes, from: 'export' };
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const { pack, source } = await load();
const ids = validate(pack);
const profile = readJson('profile.json');
const av = avatar(pack);
const preview = source !== 'export';
const terms = loadTerms(process.env.SITE_PRIVATE_TERMS_FILE) || [];
let stories;
try {
  stories = loadStories(root, new Set(pack.projects.map((p) => p.id)), terms);
} catch (e) {
  fail(e.message);
}
const storyOf = new Map(stories.map((s) => [s.id, `/story/${s.id}/`]));

const learn = (profile.learn || []).map((l) => ({ id: l.id, line: l.line, backedBy: (l.backedBy || []).filter((r) => ids.has(r)) }));
const content = {
  meta: { version: 3, built: new Date().toISOString().slice(0, 10), source },
  profile: {
    name: profile.name, handle: profile.handle, role: pack.profile.role, headline: pack.profile.headline,
    intro: profile.intro, location: profile.location, since: profile.since,
  },
  links: pickKeys(pack.links || {}, ['github', 'linkedin', 'hos']),
  now: pack.now.map((o) => pickKeys(o, KEEP.now)),
  journey: pack.journey.map((o) => pickKeys(o, KEEP.journey)),
  projects: pack.projects.map((o) => ({ ...pickKeys(o, KEEP.projects), ...(storyOf.has(o.id) && { story: storyOf.get(o.id) }) })),
  oneLiners: pack.oneLiners.map((o) => pickKeys(o, KEEP.oneLiners)),
  learn,
  eras: profile.eras,
};
const js = 'window.CONTENT = ' + JSON.stringify(content, null, 1) + ';\n';

const hits = scanText(js, terms);
if (hits.length) fail(`content matches ${hits.map((h) => h.what).join(', ')}`);

if (!/^https:\/\/[^\s"'<>]+$/.test(profile.url || '') || !/^https:\/\/[^\s"'<>]+$/.test(profile.repo || '')) fail('profile.json url or repo is not https');
const newest = content.oneLiners.map((o) => o.date).sort().pop();
const [ny, nm, nd] = newest.split('-').map(Number);
const linkHTML = [['github', 'github', ' rel="me"'], ['linkedin', 'linkedin', ' rel="me"'], ['hos', 'hos docs', '']]
  .filter(([k]) => content.links[k]).map(([k, label, rel]) => `<a href="${esc(content.links[k])}"${rel}>${label}</a>`).join('');
const avatarPath = `assets/avatar.${av.ext}`;
const verify = profile.googleSiteVerification || '';
if (verify && !/^[A-Za-z0-9_-]{10,100}$/.test(verify)) fail('profile.json googleSiteVerification has a bad shape');
const person = { '@context': 'https://schema.org', '@type': 'Person', name: profile.name, url: profile.url.replace(/\/$/, '') + '/', jobTitle: profile.jobTitle, sameAs: [content.links.github, content.links.linkedin].filter(Boolean) };
const fill = {
  __PERSON__: `<script type="application/ld+json">${JSON.stringify(person).replace(/</g, '\\u003c')}</script>`,
  __VERIFY__: verify && `<meta name="google-site-verification" content="${esc(verify)}">`,
  __SITE_URL__: esc(profile.url.replace(/\/$/, '')),
  __REPO_URL__: esc(profile.repo),
  __UPDATED__: `${nd} ${MONTHS[nm - 1]} ${ny}`,
  __NAME__: esc(profile.name),
  __HEADLINE__: esc(content.profile.headline),
  __ROLE__: esc(content.profile.role),
  __LINKS__: linkHTML,
  __INTRO__: (profile.intro || []).map((s) => `<p>${esc(s)}</p>`).join(''),
  __AVATAR_ALT__: esc(profile.avatar?.alt || profile.name),
};

fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(path.join(dist, 'assets'), { recursive: true });
fs.mkdirSync(path.join(dist, 'fonts'), { recursive: true });
const SCRIPT_OF = { 'index.html': 'app.js', 'changelog.html': 'changelog.js', 'about.html': 'about.js' };
const readSrc = (f) => fs.readFileSync(path.join(root, f), 'utf8');
function writePage(f, s, out, extra = {}) {
  for (const [k, v] of Object.entries({ ...extra, ...fill })) s = s.replaceAll(k, v);
  s = s.replaceAll('assets/avatar.webp', avatarPath);
  if (preview) s = s.replace('<title>', '<title>preview · ');
  const left = s.match(/__[A-Z_]+__/);
  if (left) { fs.rmSync(dist, { recursive: true, force: true }); fail(`${f} has an unfilled placeholder ${left[0]}`); }
  if (SCRIPT_OF[f]) {
    try {
      s = prerender(s, [readSrc('lib.js'), readSrc(SCRIPT_OF[f])], content);
    } catch (e) {
      fs.rmSync(dist, { recursive: true, force: true });
      fail(`${f} prerender: ${e.message}`);
    }
  }
  fs.writeFileSync(out, s);
}
for (const f of STATICS) {
  if (!f.endsWith('.html')) { fs.copyFileSync(path.join(root, f), path.join(dist, f)); continue; }
  writePage(f, readSrc(f), path.join(dist, f));
}
const storyTemplate = fs.readFileSync(path.join(root, 'story.html'), 'utf8');
stories.forEach((st, i) => {
  const dir = path.join(dist, 'story', st.id);
  fs.mkdirSync(dir, { recursive: true });
  const page = storyTemplate.replace('__STORY_HEAD__', () => st.head).replace('__STORY_BODY__', () => st.body).replace('__STORY_NEXT__', () => storyNext(stories, i));
  writePage(`story ${st.id}`, page, path.join(dir, 'index.html'), { __STORY_TITLE__: esc(st.title), __STORY_LEDE__: esc(st.lede), __STORY_ID__: st.id });
  for (const [f, bytes] of st.images) fs.writeFileSync(path.join(dir, f), bytes);
});
if (stories.length) {
  const page = fs.readFileSync(path.join(root, 'story-index.html'), 'utf8').replace('__STORY_LIST__', () => storyIndex(stories));
  writePage('story index', page, path.join(dist, 'story', 'index.html'));
}
const site = profile.url.replace(/\/$/, '');
function committed(p) {
  try {
    const d = execFileSync('git', ['log', '-1', '--format=%cs', '--', p], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    return /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : content.meta.built;
  } catch {
    return content.meta.built;
  }
}
const storyDates = stories.map((s) => committed(`stories/${s.id}`));
const pages = [['/', newest], ['/changelog', newest], ['/about', newest],
  ...(stories.length ? [['/story/', storyDates.slice().sort().pop()]] : []), ...stories.map((s, i) => [`/story/${s.id}/`, storyDates[i]])];
fs.writeFileSync(path.join(dist, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  pages.map(([p, d]) => `<url><loc>${esc(site + p)}</loc><lastmod>${d}</lastmod></url>\n`).join('') + '</urlset>\n');
fs.writeFileSync(path.join(dist, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${site}/sitemap.xml\n`);
fs.writeFileSync(path.join(dist, 'content.js'), js);
fs.writeFileSync(path.join(dist, avatarPath), av.bytes);
console.log(`built dist/ from ${source}: ${content.oneLiners.length} lines, ${content.journey.length} milestones, ${content.projects.length} projects, ${content.now.length} now, ${stories.length} stories, ${pages.length} sitemap urls, avatar from ${av.from}, ${GENERIC.length} generic patterns and ${terms.length} private terms checked${preview ? ', preview title' : ''}`);
