/* About page: the intro, now, what you can take from the log (with links into it), how the log works, links. */
(function () {
  'use strict';
  var L = window.LOGLIB, $ = L.$, esc = L.esc;
  L.rail();
  var p = L.profile;
  $('me-intro').innerHTML = L.list(L.pick(p, ['intro', 'summary', 'bio'])).map(function (s) { return '<p>' + esc(s) + '</p>'; }).join('');
  var since = p.since || {};
  $('me-facts').innerHTML = [p.location ? esc(p.location) : '', since.coding ? 'writing code since ' + esc(since.coding) : ''].filter(Boolean).join('<br>');

  var now = L.list(L.C.now);
  $('now-list').innerHTML = now.map(function (n) { return '<li>' + esc(L.text(n)) + '</li>'; }).join('');

  // backedBy ids -> one-liners link into the log, projects and milestones into the changelog
  function backing(refs) {
    return L.list(refs).map(function (r) {
      var l = L.lines.filter(function (x) { return x.pid === r; })[0];
      if (l) return '<a href="index.html#' + l.id + '">line (' + l.n + ')</a>';
      var pr = L.projs.filter(function (x) { return x.pid === r; })[0];
      if (pr) return '<a href="changelog.html#' + pr.id + '">' + esc(pr.name) + '</a>';
      var m = L.miles.filter(function (x) { return x.pid === r; })[0];
      if (m) return '<a href="changelog.html#' + m.id + '">' + esc(m.title || m.id) + '</a>';
      unresolved.push(r);
      return esc(r);
    }).join(', ');
  }
  var unresolved = [];
  var learn = L.list(L.C.learn);
  $('learn-list').innerHTML = learn.map(function (o) {
    var b = backing(L.pick(o, ['backedBy', 'backing', 'evidence', 'refs']));
    return '<li><span>' + esc(L.text(o)) + (b ? '<span class="backed">from ' + b + '</span>' : '') + '</span></li>';
  }).join('');
  $('learn-sub').textContent = learn.length + ' items';
  if (unresolved.length) throw new Error('learn refs not found: ' + unresolved.join(', '));
  window.LOG = { page: 'about', now: now.length, learn: learn.length, links: document.querySelectorAll('.backed a').length };
})();
