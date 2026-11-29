/* Shared by every page: reads window.CONTENT, normalises it, fills the left rail, renders rows. */
(function () {
  'use strict';
  var C = window.CONTENT || {};
  var $ = function (id) { return document.getElementById(id); };
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var MON = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
  var TYPES = ['learned', 'built', 'fixed', 'happy'];

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function pick(o, keys) { for (var i = 0; i < keys.length; i++) if (o && o[keys[i]] != null && o[keys[i]] !== '') return o[keys[i]]; return ''; }
  function slug(s) { return String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
  function list(v) { return Array.isArray(v) ? v : v ? [v] : []; }
  function text(v) { return typeof v === 'string' ? v : pick(v, ['text', 'line', 'title', 'what']); }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }

  // "2023-07-14", "2023-07", "2023", "Jul 2023" -> {y, m, d}
  function when(s) {
    s = String(s || '');
    var a = /(\d{4})(?:-(\d{1,2}))?(?:-(\d{1,2}))?/.exec(s);
    var b = /\b([A-Za-z]{3})[a-z]*\.?\s+(\d{4})/.exec(s);
    if (b && MON[b[1].toLowerCase()] && (!a || b.index <= a.index)) return { y: +b[2], m: MON[b[1].toLowerCase()], d: 0 };
    if (a) return { y: +a[1], m: +(a[2] || 0), d: +(a[3] || 0) };
    return { y: 0, m: 0, d: 0 };
  }
  function key(w) { return w.y * 10000 + w.m * 100 + w.d; }
  function short(w) { return w.d ? w.d + ' ' + MONTHS[w.m - 1].slice(0, 3) : w.m ? MONTHS[w.m - 1].slice(0, 3) + ' ' + w.y : String(w.y); }
  function full(w) { return w.d ? w.d + ' ' + MONTHS[w.m - 1].slice(0, 3) + ' ' + w.y : short(w); }

  var profile = C.profile || {};
  var links = C.links || profile.links || {};

  // One-liners carry a publish-order number n from the pack; it never changes when an older line is backfilled.
  var raw = list(C.oneLiners);
  var maxN = raw.reduce(function (m, o) { return o.n ? Math.max(m, +o.n) : m; }, 0);
  var lines = raw.map(function (o) {
    var w = when(o.date);
    var t = String(o.type || '').toLowerCase();
    return { kind: 'line', w: w, k: key(w), type: TYPES.indexOf(t) >= 0 ? t : 'learned', text: text(o), date: o.date, pid: o.id, n: o.n ? +o.n : 0 };
  }).sort(function (a, b) { return a.k - b.k || a.n - b.n; });
  lines.forEach(function (l) { if (!l.n) l.n = ++maxN; l.id = 'l' + l.n; });
  var firstLine = lines[0], lastLine = lines[lines.length - 1];

  var miles = list(C.journey).map(function (o, i) {
    var w = when(pick(o, ['date', 'period', 'when', 'start']));
    return { kind: 'milestone', w: w, k: key(w) - 0.5, title: o.title || '', text: o.line || o.text || '', end: o.end ? when(o.end) : null, id: o.id || 'j' + (i + 1), pid: o.id, era: o.era };
  });
  var projs = list(C.projects).map(function (o) {
    var w = when(pick(o, ['date', 'year', 'when', 'period']));
    return {
      kind: 'project', w: w, k: key(w) - 0.25, id: 'p-' + slug(o.id || o.name), pid: o.id, name: o.name, era: o.era,
      what: pick(o, ['what', 'line', 'description', 'oneLine']), stack: list(o.stack).join(' · '),
      link: pick(o, ['link', 'url', 'href']), repo: pick(o, ['repo']), status: String(o.status || ''),
      story: /^\/story\/[a-z0-9-]+\/$/.test(o.story || '') ? o.story : ''
    };
  });

  // ---------- left rail, same on every page ----------
  function linkHTML() {
    var out = [];
    var ok = function (u) { return /^https:\/\//.test(u || ''); };
    if (ok(links.github)) out.push('<a href="' + esc(links.github) + '" rel="me">github</a>');
    if (ok(links.linkedin)) out.push('<a href="' + esc(links.linkedin) + '" rel="me">linkedin</a>');
    if (ok(links.hos)) out.push('<a href="' + esc(links.hos) + '">hos docs</a>');
    return out.join('');
  }
  function rail() {
    $('name').textContent = profile.name || 'Harinder';
    $('headline').textContent = pick(profile, ['headline', 'tagline', 'line']);
    $('role').textContent = pick(profile, ['role']);
    $('stats').innerHTML = '<b>' + lines.length + '</b> lines · <b>' + projs.length + '</b> projects' +
      (lastLine ? '<br>last line ' + esc(full(lastLine.w)) : '');
    if ($('updated') && lastLine) $('updated').textContent = full(lastLine.w);
    Array.prototype.forEach.call(document.querySelectorAll('[data-links]'), function (n) { n.innerHTML = linkHTML(); });
  }
  // Runs on escaped text: bare addresses become links, a trailing sentence mark stays outside.
  var URL_RE = /\bhttps:\/\/(?:[^\s<>"'`&]|&amp;)+|\b(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+(?:app|com|dev|io|org|net|ai)\b(?:\/(?:[^\s<>"'`&]|&amp;)*)?/gi;
  function linkify(s) {
    return s.replace(URL_RE, function (m) {
      var tail = /[.,;:!?)]+$/.exec(m), u = tail ? m.slice(0, -tail[0].length) : m;
      return '<a href="' + (/^https:\/\//i.test(u) ? u : 'https://' + u) + '" rel="noopener">' + u + '</a>' + (tail ? tail[0] : '');
    });
  }
  function code(s) { return linkify(s).replace(/`([^`]+)`/g, '<code>$1</code>'); }

  // ---------- rows on the line of time (log and changelog) ----------
  function rowHTML(e, href) {
    href = href || function (id) { return '#' + id; };
    if (e.kind === 'line') {
      return '<li class="row t-' + e.type + '" id="' + e.id + '"><div class="meta"><time datetime="' + esc(e.date) + '">' + esc(short(e.w)) + '</time><span class="k">' + e.type + '</span></div>' +
        '<p class="txt">' + code(esc(e.text)) + '</p><a class="n" href="' + href(e.id) + '" title="Copy the link to this line" aria-label="Link to line ' + e.n + '">(' + e.n + ')</a></li>';
    }
    if (e.kind === 'milestone') {
      var dl = (e.w.m || e.w.d ? short(e.w) : String(e.w.y)) + (e.end && e.end.y !== e.w.y ? ' to ' + e.end.y : '');
      return '<li class="row milestone" id="' + e.id + '"><div class="meta"><span>' + esc(dl) + '</span><span class="k">milestone</span></div>' +
        '<div class="txt">' + (e.title ? '<p class="ttl">' + esc(e.title) + '</p>' : '') + '<p class="sub">' + esc(e.text) + '</p></div><span class="n"></span></li>';
    }
    var st = e.status.toLowerCase();
    var cls = /live/.test(st) ? 'live' : /dead/.test(st) ? 'dead' : '';
    var hrefs = e.story ? ['<a class="lk story-link" href="' + esc(e.story) + '">the story</a>'] : [];
    var bare = function (u) { return u.replace(/^https?:\/\//, '').replace(/\/$/, ''); };
    if (e.link && cls !== 'dead') hrefs.push('<a class="lk" href="' + esc(e.link) + '">' + esc(bare(e.link)) + '</a>');
    if (e.link && cls === 'dead') hrefs.push('<span class="lk gone">' + esc(bare(e.link)) + ' (no longer responds)</span>');
    if (e.repo && e.repo !== e.link) hrefs.push('<a class="lk" href="' + esc(e.repo) + '">' + esc(e.repo.replace(/^https?:\/\/github\.com\//, 'github/')) + '</a>');
    return '<li class="row project' + (e.major ? ' major' : '') + '" id="' + e.id + '"><div class="meta"><span>' + esc(e.w.m ? short(e.w) : String(e.w.y)) + '</span><span class="k">' + (e.major ? 'milestone' : 'project') + '</span></div>' +
      '<div class="proj"><div class="top"><span class="nm">' + esc(e.name) + '</span>' + (st ? '<span class="st ' + cls + '">' + esc(st) + '</span>' : '') + '</div>' +
      (e.what ? '<p class="what">' + esc(e.what) + '</p>' : '') +
      (e.stack || hrefs.length ? '<p class="stack">' + esc(e.stack) + (e.stack && hrefs.length ? '<span class="sep"> -- </span>' : '') + hrefs.join(' ') + '</p>' : '') +
      '</div><span class="n"></span></li>';
  }

  window.LOGLIB = {
    C: C, $: $, MONTHS: MONTHS, TYPES: TYPES, esc: esc, pick: pick, slug: slug, list: list, text: text, plural: plural,
    when: when, key: key, short: short, full: full, profile: profile, links: links,
    lines: lines, miles: miles, projs: projs, firstLine: firstLine, lastLine: lastLine,
    linkHTML: linkHTML, rail: rail, rowHTML: rowHTML, code: code
  };
})();
