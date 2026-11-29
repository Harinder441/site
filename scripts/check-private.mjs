import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const GENERIC = [
  ['email address', /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/],
  ['10-digit number', /(?<!\d)\d{10}(?!\d)/],
  ['hosted database host', /supabase\.co(?![A-Za-z0-9])/i],
  ['JWT', /\beyJ[A-Za-z0-9_-]{8,}/],
  ['service role', /service_role/i],
  ['secret key', /sb_(secret|publishable)_/i],
  ['private key', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ['long token', /(?<![A-Za-z0-9_\-/.])(?=[A-Za-z0-9_-]*\d)(?=[A-Za-z0-9_-]*[A-Za-z])[A-Za-z0-9_-]{32,}(?![A-Za-z0-9_-])/],
];

export function loadTerms(file) {
  if (!file || !fs.existsSync(file)) return null;
  return fs.readFileSync(file, 'utf8').split('\n')
    .map((t, i) => ({ term: t.trim(), line: i + 1 }))
    .filter((t) => t.term && !t.term.startsWith('#'))
    .map((t) => ({ line: t.line, re: new RegExp('(?<![A-Za-z0-9_])' + t.term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![A-Za-z0-9_])', 'i') }));
}

export function scanText(text, terms, { generic = true } = {}) {
  const hits = [];
  text.split('\n').forEach((row, i) => {
    const publicCode = /^\s*"googleSiteVerification": "[A-Za-z0-9_-]{10,100}",?$/.test(row);
    if (generic) for (const [label, re] of GENERIC) if (re.test(row) && !(publicCode && label === 'long token')) hits.push({ line: i + 1, what: label });
    for (const t of terms || []) if (t.re.test(row)) hits.push({ line: i + 1, what: `private term (line ${t.line} of the term file)` });
  });
  return hits;
}

function repoFiles(root) {
  const out = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: root, encoding: 'utf8' });
  return [...new Set(out.split('\0').filter(Boolean))].filter((f) => fs.existsSync(path.join(root, f)));
}

function dirFiles(dir) {
  return fs.readdirSync(dir, { recursive: true }).map(String).filter((f) => fs.statSync(path.join(dir, f)).isFile());
}

export function scanFiles(root, files, terms) {
  const self = path.resolve(fileURLToPath(import.meta.url));
  const hits = [];
  for (const f of files) {
    const abs = path.resolve(root, f);
    const buf = fs.readFileSync(abs);
    if (buf.includes(0)) continue;
    for (const h of scanText(buf.toString('utf8'), terms, { generic: abs !== self })) hits.push({ file: f, ...h });
  }
  return hits;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const args = process.argv.slice(2);
  const dirAt = args.indexOf('--dir');
  const root = dirAt >= 0 ? path.resolve(args[dirAt + 1]) : path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  let terms = [];
  if (!args.includes('--no-private-terms')) {
    terms = loadTerms(process.env.SITE_PRIVATE_TERMS_FILE);
    if (!terms) {
      console.error(`check-private: ${process.env.SITE_PRIVATE_TERMS_FILE ? 'the file in SITE_PRIVATE_TERMS_FILE was not found' : 'SITE_PRIVATE_TERMS_FILE is not set'}. Point it at the private term list, or pass --no-private-terms to run the generic patterns only.`);
      process.exit(1);
    }
  }
  const files = dirAt >= 0 ? dirFiles(root) : repoFiles(root);
  const hits = scanFiles(root, files, terms);
  for (const h of hits) console.error(`${h.file}:${h.line}  ${h.what}`);
  console.log(`check-private: ${files.length} files, ${GENERIC.length} generic patterns, ${terms.length} private terms, ${hits.length} hits`);
  process.exit(hits.length ? 1 : 0);
}
