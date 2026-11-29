import vm from 'node:vm';

const noop = () => {};
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const SKIP = new Set(['act-years']);

class El {
  constructor(hidden) { this.hidden = hidden; this.attrs = {}; this.set = null; this.value = ''; }
  set innerHTML(v) { this.set = 'html'; this.value = String(v); }
  get innerHTML() { return this.set === 'html' ? this.value : ''; }
  set textContent(v) { this.set = 'text'; this.value = String(v); }
  get textContent() { return this.set === 'text' ? this.value : ''; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return this.attrs[k] ?? null; }
  addEventListener() {}
  querySelectorAll() { return []; }
  querySelector() { return null; }
  get style() { return { setProperty: noop }; }
  get classList() { return { add: noop, remove: noop, contains: () => false }; }
  get children() { return []; }
}

export function prerender(html, scripts, content) {
  const tags = new Map([...html.matchAll(/<([a-z0-9]+)\b([^>]*)\bid="([^"]+)"[^>]*>/g)].map((m) => [m[3], /\shidden\b/.test(m[0])]));
  const els = new Map();
  const getElementById = (id) => {
    if (tags.has(id)) { if (!els.has(id)) els.set(id, new El(tags.get(id))); return els.get(id); }
    return [...els.values()].some((e) => e.innerHTML.includes(`id="${id}"`)) ? new El(false) : null;
  };
  const document = {
    getElementById, querySelectorAll: () => [], querySelector: () => null, addEventListener: noop,
    documentElement: { style: { setProperty: noop } },
  };
  const ctx = {
    CONTENT: JSON.parse(JSON.stringify(content)), document, navigator: {},
    location: { hash: '', origin: '', pathname: '/' }, history: { replaceState: noop },
    getComputedStyle: () => ({ position: '' }), matchMedia: () => ({ matches: true, addEventListener: noop }),
    addEventListener: noop, setTimeout: noop, clearTimeout: noop,
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  for (const s of scripts) vm.runInContext(s, ctx);
  for (const [id, el] of els) {
    if (SKIP.has(id)) continue;
    const re = new RegExp(`(<([a-z0-9]+)\\b[^>]*\\bid="${id}"[^>]*>)(</\\2>)`);
    html = html.replace(re, (all, open, tag, close) => {
      let o = open;
      if (el.hidden && !/\shidden\b/.test(o)) o = o.replace(/>$/, ' hidden>');
      if (!el.hidden) o = o.replace(/\shidden\b/, '');
      return o + (el.set === 'html' ? el.value : el.set === 'text' ? esc(el.value) : '') + close;
    });
  }
  return html;
}
