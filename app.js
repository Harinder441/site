/* The log, the homepage: one-liners plus the projects and milestones of the logged period. */
(function () {
  'use strict';
  var L = window.LOGLIB, $ = L.$, esc = L.esc, MONTHS = L.MONTHS, TYPES = L.TYPES, plural = L.plural;
  var lines = L.lines, firstLine = L.firstLine, lastLine = L.lastLine;
  L.rail();

  // The stream holds only the logged period (from the month of the first line); everything older lives on the changelog.
  var firstK = firstLine ? firstLine.w.y * 100 + firstLine.w.m : Infinity;
  function inLog(e) { return e.w.m && e.w.y * 100 + e.w.m >= firstK; }
  var projs = L.projs.filter(inLog).map(function (p) { return Object.assign({}, p); });
  // A milestone that only repeats a project (same name, same year) folds into that project's row.
  var miles = L.miles.filter(inLog).filter(function (m) {
    var p = projs.filter(function (x) { return x.name && m.title && x.name.toLowerCase() === m.title.toLowerCase() && x.w.y === m.w.y; })[0];
    if (!p) return true;
    p.major = true; p.alsoIds = (p.alsoIds || []).concat(m.pid ? [m.pid] : []);
    return false;
  });
  var all = lines.concat(miles, projs);
  var olderP = L.projs.length - projs.length, olderM = L.miles.filter(function (m) { return !inLog(m); }).length;

  // ---------- now ----------
  var now = L.list(L.C.now);
  $('now-list').innerHTML = now.map(function (n) { return '<li>' + esc(L.text(n)) + '</li>'; }).join('');
  $('now-sub').textContent = lastLine ? MONTHS[lastLine.w.m - 1].slice(0, 3).toLowerCase() + ' ' + lastLine.w.y : '';
  var wide = window.matchMedia('(min-width: 1181px)');
  function syncOpen() { $('now').open = wide.matches; }
  syncOpen();
  if (wide.addEventListener) wide.addEventListener('change', syncOpen);

  // ---------- how often: counts + one strip per year, a cell per day, lit days link to their line ----------
  function renderActivity() {
    if (!lines.length) { $('activity').hidden = true; return; }
    var perDay = {};
    lines.forEach(function (l) { var d = String(l.date).slice(0, 10); (perDay[d] = perDay[d] || []).push(l); });
    var days = Object.keys(perDay).length;
    $('act-counts').innerHTML = '<b>' + lines.length + '</b> lines · <b>' + days + '</b> days with a line · first <b>' + esc(L.full(firstLine.w)) + '</b>';
    var DAY = 86400000;
    var iso = function (t) { return new Date(t).toISOString().slice(0, 10); };
    var start = Date.UTC(firstLine.w.y, firstLine.w.m - 1, firstLine.w.d || 1);
    var today = new Date(); var endAll = Math.max(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()), Date.UTC(lastLine.w.y, lastLine.w.m - 1, lastLine.w.d || 1));
    var years = [];
    for (var y = lastLine.w.y; y >= firstLine.w.y; y--) years.push(y);
    $('act-years').innerHTML = years.map(function (y) {
      var a = Math.max(start, Date.UTC(y, 0, 1)), b = Math.min(endAll, Date.UTC(y, 11, 31));
      a -= new Date(a).getUTCDay() * DAY; // start the grid on a Sunday so rows are weekdays
      var cells = [], months = [], col = 0, lastM = -1;
      for (var t = a; t <= b; t += DAY) {
        var dt = new Date(t), d = iso(t), i = Math.round((t - a) / DAY);
        col = Math.floor(i / 7);
        if (dt.getUTCDay() === 0 && dt.getUTCMonth() !== lastM) {
          // a label per month at its first full week; a label closer than 3 columns to the last one replaces it
          if (months.length && col - months[months.length - 1].col < 3) months.pop();
          months.push({ col: col, m: dt.getUTCMonth() }); lastM = dt.getUTCMonth();
        }
        var ls = perDay[d], before = t < start || dt.getUTCFullYear() !== y;
        if (ls) cells.push('<a tabindex="-1" class="on t-' + ls[0].type + (ls.length > 1 ? ' two' : '') + '" href="#' + ls[0].id + '" title="' + d + ': ' + plural(ls.length, 'line', 'lines') + ', first is (' + ls[0].n + ')" aria-label="' + d + ', ' + plural(ls.length, 'line', 'lines') + '"></a>');
        else cells.push('<i' + (before ? ' class="pre"' : '') + ' title="' + d + '"></i>');
      }
      var n = lines.filter(function (l) { return l.w.y === y; }).length;
      return '<div class="act-y" role="img" aria-label="' + y + ': ' + plural(n, 'line', 'lines') + '"><span class="yl mono">' + y + '<br><span class="c">' + n + '</span></span><div class="act-wrap"><div class="act-m mono" data-cols="' + (col + 1) + '">' + months.map(function (o) { return '<span data-col="' + o.col + '">' + MONTHS[o.m].slice(0, 3).toLowerCase() + '</span>'; }).join('') + '</div><div class="act-grid">' + cells.join('') + '</div></div></div>';
    }).join('');
    Array.prototype.forEach.call($('act-years').querySelectorAll('[data-cols]'), function (m) { m.style.setProperty('--cols', m.getAttribute('data-cols')); });
    Array.prototype.forEach.call($('act-years').querySelectorAll('[data-col]'), function (s) { s.style.setProperty('--col', s.getAttribute('data-col')); });
    fitStrip();
  }
  function fitStrip() {
    var W = $('act-years').clientWidth - 50;
    Array.prototype.forEach.call(document.querySelectorAll('.act-wrap'), function (w) {
      var cols = +w.querySelector('.act-m').getAttribute('data-cols');
      var cell = Math.max(8, Math.min(12, Math.floor((W + 3) / cols) - 3));
      w.style.setProperty('--cell', cell + 'px');
      w.scrollLeft = cell === 8 ? w.scrollWidth : 0;
    });
  }

  // ---------- filters ----------
  var state = { f: 'all', q: '', newest: true };
  var counts = { all: all.length, journey: miles.length + projs.length };
  TYPES.forEach(function (t) { counts[t] = lines.filter(function (l) { return l.type === t; }).length; });
  var FILTERS = [['all', 'all'], ['learned', 'learned'], ['built', 'built'], ['fixed', 'fixed'], ['happy', 'happy'], ['journey', 'projects + milestones']];
  $('filters').innerHTML = FILTERS.map(function (f) {
    return '<button type="button" data-f="' + f[0] + '" aria-pressed="' + (f[0] === 'all') + '">' + f[1] + '<span class="c">' + counts[f[0]] + '</span></button>';
  }).join('');

  function visible(e) {
    if (state.f === 'journey' && e.kind === 'line') return false;
    if (TYPES.indexOf(state.f) >= 0 && (e.kind !== 'line' || e.type !== state.f)) return false;
    if (state.q) {
      var hay = (e.text || '') + ' ' + (e.title || '') + ' ' + (e.name || '') + ' ' + (e.what || '') + ' ' + (e.stack || '') + ' ' + (e.date || '');
      if (hay.toLowerCase().indexOf(state.q) < 0) return false;
    }
    return true;
  }

  // Rows keep true date order; the newest line is featured above the stream instead.
  function sortKey(e) { return e.k; }
  function groupOf(e) {
    var w = e.w;
    return { gk: w.y * 100 + w.m, label: MONTHS[w.m - 1] + ' ' + w.y, y: w.y };
  }
  function groupsOf(vis) {
    var groups = [], g = null;
    vis.forEach(function (e) {
      var o = groupOf(e);
      if (!g || g.gk !== o.gk) { g = { gk: o.gk, label: o.label, y: o.y, items: [] }; groups.push(g); }
      g.items.push(e);
    });
    return groups;
  }
  function countText(items) {
    var nL = items.filter(function (e) { return e.kind === 'line'; }).length;
    var nP = items.filter(function (e) { return e.kind === 'project'; }).length;
    var nM = items.length - nL - nP;
    return [nL ? plural(nL, 'line', 'lines') : '', nP ? plural(nP, 'project', 'projects') : '', nM ? plural(nM, 'milestone', 'milestones') : ''].filter(Boolean).join(' · ');
  }
  function beforeHTML() {
    var start = firstLine ? esc(MONTHS[firstLine.w.m - 1] + ' ' + firstLine.w.y) : '';
    return '<div class="divider" id="before-the-log"><span class="mono">before the log</span><p>The one-liners start in ' + start + '. Everything before that, from the maths degree and the first Python repo to agents, is in the <a href="changelog.html">changelog</a>: ' +
      plural(olderP, 'project', 'projects') + ' and ' + plural(olderM, 'milestone', 'milestones') + ', as versions.</p></div>';
  }

  function render() {
    var vis = all.filter(visible).sort(function (a, b) { return state.newest ? sortKey(b) - sortKey(a) : sortKey(a) - sortKey(b); });
    var html = groupsOf(vis).map(function (gr) {
      return '<section class="month" id="m-' + gr.gk + '" aria-label="' + esc(gr.label) + '"><h2 class="month-h">' + esc(gr.label) + '<span class="c">' + countText(gr.items) + '</span></h2><ol class="rows">' + gr.items.map(function (e) { return L.rowHTML(e); }).join('') + '</ol></section>';
    }).join('');
    var plain = state.f === 'all' && !state.q;
    if (plain) html = state.newest ? html + beforeHTML() : beforeHTML() + html;
    $('stream').innerHTML = html;
    $('empty').hidden = vis.length > 0;
    var vl = vis.filter(function (e) { return e.kind === 'line'; }).length;
    $('shown').textContent = plain
      ? ''
      : 'showing ' + vis.length + ' of ' + all.length + (vl ? ' (' + vl + ' lines)' : '');
  }

  // ---------- month index: the logged months only ----------
  function renderIndex() {
    var keys = [], byK = {};
    all.forEach(function (e) { var k = e.w.y * 100 + e.w.m; if (!byK[k]) { byK[k] = 0; keys.push(k); } if (e.kind === 'line') byK[k]++; });
    keys.sort(function (a, b) { return b - a; });
    var html = '', strip = [], lastY = null;
    keys.forEach(function (k) {
      var y = Math.floor(k / 100), m = k % 100;
      if (y !== lastY) {
        var n = lines.filter(function (l) { return l.w.y === y; }).length;
        html += '<a class="y" href="#m-' + k + '"><span>' + y + '</span><span class="c">' + plural(n, 'line', 'lines') + '</span></a>';
        strip.push('<a href="#m-' + k + '">' + y + '</a>');
        lastY = y;
      }
      html += '<a class="m" data-m="' + k + '" href="#m-' + k + '"><span>' + MONTHS[m - 1].slice(0, 3).toLowerCase() + '</span><span class="c">' + (byK[k] || '·') + '</span></a>';
    });
    $('index').innerHTML = html;
    strip.push('<a href="changelog.html">before the log</a>');
    $('years').innerHTML = strip.join('');
    $('years').hidden = strip.length < 3;
  }

  // ---------- interaction ----------
  function measure() { var st = getComputedStyle($('tools')).position === 'sticky'; document.documentElement.style.setProperty('--tools-h', (st ? $('tools').offsetHeight : 0) + 'px'); }
  function jump(id, push) {
    var el = document.getElementById(id);
    if (!el) {
      if (state.f !== 'all' || state.q) { state.f = 'all'; state.q = ''; $('q').value = ''; syncFilters(); render(); el = document.getElementById(id); }
      if (!el) return;
    }
    el.scrollIntoView({ block: 'start' });
    if (el.classList.contains('row')) { el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); }
    if (push) history.replaceState(null, '', '#' + id);
  }
  function syncFilters() {
    Array.prototype.forEach.call($('filters').children, function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-f') === state.f)); });
  }
  $('filters').addEventListener('click', function (ev) {
    var b = ev.target.closest('button'); if (!b) return;
    state.f = b.getAttribute('data-f');
    syncFilters(); render();
  });
  var t;
  $('q').addEventListener('input', function () { clearTimeout(t); t = setTimeout(function () { state.q = $('q').value.trim().toLowerCase(); render(); }, 80); });
  $('order').addEventListener('click', function () { state.newest = !state.newest; this.textContent = state.newest ? 'newest first' : 'oldest first'; render(); });
  $('random').addEventListener('click', function () {
    var vis = lines.filter(visible); if (!vis.length) return;
    jump(vis[Math.floor(Math.random() * vis.length)].id, true);
  });
  document.addEventListener('click', function (ev) {
    var a = ev.target.closest('a[href^="#"]'); if (!a) return;
    var id = a.getAttribute('href').slice(1);
    if (!id || id === 'log' || id === 'top' || id === 'tools') return;
    ev.preventDefault();
    jump(id, true);
    if (a.classList.contains('n') && navigator.clipboard) copyLink(a, id);
  });
  function copyLink(a, id) {
    navigator.clipboard.writeText(location.origin + location.pathname + '#' + id).then(function () {
      a.setAttribute('data-copied', '');
      $('copied-live').textContent = 'Link to line ' + id.slice(1) + ' copied';
      setTimeout(function () { a.removeAttribute('data-copied'); $('copied-live').textContent = ''; }, 2000);
    }, function () {});
  }
  window.addEventListener('resize', measure);
  window.addEventListener('resize', fitStrip);

  if (lastLine) {
    $('latest').innerHTML = '<p class="lt-meta mono">latest · ' + esc(L.short(lastLine.w)) + ' · ' + lastLine.type + ' · <a href="#' + lastLine.id + '">(' + lastLine.n + ')</a></p><p class="txt">' + L.code(esc(lastLine.text)) + '</p>';
    $('latest').setAttribute('data-n', lastLine.n);
  }
  renderActivity();
  render();
  renderIndex();
  measure();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
  if (location.hash.length > 1) setTimeout(function () { jump(location.hash.slice(1), false); }, 30);

  // Self-check: every one-liner and every logged-period project and milestone is on the page; the featured line is the newest line. A miss throws.
  (function () {
    var miss = [];
    lines.forEach(function (l) { if (!document.getElementById(l.id)) miss.push('line ' + l.pid); });
    projs.forEach(function (p) { if (!document.getElementById(p.id)) miss.push('project ' + p.pid); });
    L.miles.filter(inLog).forEach(function (m) { if (!document.getElementById(m.id) && !projs.some(function (p) { return p.alsoIds && p.alsoIds.indexOf(m.pid) >= 0; })) miss.push('journey ' + m.id); });
    if (lastLine && $('latest').getAttribute('data-n') !== String(lastLine.n)) miss.push('latest is not line ' + lastLine.n);
    if (miss.length) throw new Error('missing from the page: ' + miss.slice(0, 5).join(', ') + (miss.length > 5 ? ' and ' + (miss.length - 5) + ' more' : ''));
  })();
  window.LOG = { page: 'log', lines: lines.length, projects: projs.length, milestones: miles.length, folded: L.miles.filter(inLog).length - miles.length, now: now.length, firstRow: (document.querySelector('#stream .row') || {}).id };
})();
