/* Changelog page: the journey as versions, with every project and milestone under its version. */
(function () {
  'use strict';
  var L = window.LOGLIB, $ = L.$, esc = L.esc, plural = L.plural;
  L.rail();
  // One plain line per version, written from the journey.
  var SUMMARY = {
    maths: 'Maths first. Code was a tool for maths problems, then the thing I chose.',
    python: 'One course, every day. Small programs, pushed to GitHub.',
    web: 'Paid work. React, Node, Laravel, and an app 50,000+ students used.',
    shopify: 'Shopify apps for merchants: discounts, checkout and bundles, and since mid-2026 mostly AI inside them. Work code is private, so it shows here as kinds of work only.',
    tools: 'Tools for myself: when an app annoyed me I built my own.',
    agents: 'Agents write the code. I dictate by voice, review the plan and approve it, and I built the system that makes that work.'
  };
  var eras = L.list(L.C.eras).map(function (e, i) {
    return { v: 'v' + i, era: String(e.id), name: String(e.label || e.id), span: String(e.period || '').replace(/-$/, ' to now').replace(/(\d)-(\d)/, '$1 to $2'), sum: SUMMARY[e.id] || '' };
  });
  var eraOfYear = function (y) { return y <= 2022 ? 'maths' : y === 2023 ? 'python' : y === 2024 ? 'web' : y === 2025 ? 'tools' : 'agents'; };
  var eraOf = function (x) { var e = String(x.era || '').toLowerCase(); return eras.some(function (v) { return v.era === e; }) ? e : eraOfYear(x.w.y); };
  var items = L.miles.concat(L.projs);
  eras.forEach(function (v) { v.items = items.filter(function (x) { return eraOf(x) === v.era; }); });

  var live = L.projs.filter(function (p) { return /live/.test(p.status.toLowerCase()); }).length;
  $('counts').innerHTML = '<b>' + eras.length + '</b> versions · <b>' + L.projs.length + '</b> projects · <b>' + L.miles.length + '</b> milestones · <b>' + live + '</b> still live';
  $('index').innerHTML = eras.slice().reverse().map(function (v) {
    return '<a class="v" href="#' + v.v + '"><b>' + v.v + '</b><span>' + esc(v.name) + '</span><span class="c">' + v.items.length + '</span></a>';
  }).join('');

  var newest = true;
  function foldHTML(v, rows) {
    var fold = ['v0', 'v1', 'v2'].indexOf(v.v) >= 0;
    var keep = rows.filter(function (e) { return !fold || e.kind !== 'project' || /live/.test(e.status.toLowerCase()); });
    var rest = rows.filter(function (e) { return keep.indexOf(e) < 0; });
    return '<ol class="rows">' + keep.map(function (e) { return L.rowHTML(e); }).join('') + '</ol>' +
      (rest.length ? '<details class="more"><summary class="mono">' + plural(rest.length, 'more small project', 'more small projects') + ' from this time</summary><ol class="rows">' + rest.map(function (e) { return L.rowHTML(e); }).join('') + '</ol></details>' : '');
  }
  function render() {
    var vs = newest ? eras.slice().reverse() : eras;
    $('versions').innerHTML = vs.map(function (v) {
      var rows = v.items.slice().sort(function (a, b) { return newest ? b.k - a.k : a.k - b.k; });
      var nP = rows.filter(function (x) { return x.kind === 'project'; }).length, nM = rows.length - nP;
      return '<section class="version" id="' + v.v + '" aria-labelledby="h-' + v.v + '"><div class="version-h"><span class="v">' + v.v + '</span><h2 id="h-' + v.v + '">' + esc(v.name) + '</h2>' +
        '<span class="span">' + esc(v.span) + '</span>' + (v.sum ? '<p class="sum">' + esc(v.sum) + '</p>' : '') +
        '<span class="c">' + [plural(nM, 'milestone', 'milestones'), plural(nP, 'project', 'projects')].join(' · ') + '</span></div>' +
        foldHTML(v, rows) +
        (nP ? '' : '<p class="none">' + (v.era === 'shopify' ? 'Work code at SkaiLama is private, so no projects are listed here. What I build there is on the <a href="about.html">about</a> page.' : 'No projects pushed.') + '</p>') +
        '</section>';
    }).join('');
  }
  render();
  $('order').addEventListener('click', function () {
    newest = !newest; render();
    this.textContent = newest ? 'newest first' : 'oldest first';
    $('order-note').textContent = newest ? 'from today back to the first line of code' : 'from the first line of code to today';
  });
  if (location.hash.length > 1) { var t = document.getElementById(location.hash.slice(1)); if (t) { var fd = t.closest('details'); if (fd) fd.open = true; setTimeout(function () { t.scrollIntoView(); if (t.classList.contains('row')) t.classList.add('hit'); }, 30); } }

  // Self-check: every project and journey entry in the pack is on this page. A miss throws.
  var miss = [];
  L.projs.forEach(function (p) { if (!document.getElementById(p.id)) miss.push('project ' + p.pid); });
  L.miles.forEach(function (m) { if (!document.getElementById(m.id)) miss.push('journey ' + m.id); });
  if (miss.length) throw new Error('missing from the changelog: ' + miss.slice(0, 5).join(', '));
  window.LOG = { page: 'changelog', versions: eras.length, projects: document.querySelectorAll('.row.project').length, milestones: document.querySelectorAll('.row.milestone').length };
})();
