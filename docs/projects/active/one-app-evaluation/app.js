(function () {
  'use strict';
  var KEY = 'one-app-evaluation-v1';
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  /* ---------- Tabs (one section visible at a time) ---------- */
  var tabs = $all('nav.tabs button[data-tab]');
  function showTab(name, push) {
    var found = false;
    tabs.forEach(function (b) { if (b.getAttribute('data-tab') === name) found = true; });
    if (!found) name = tabs[0].getAttribute('data-tab');
    tabs.forEach(function (b) {
      var on = b.getAttribute('data-tab') === name;
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    $all('section.pane').forEach(function (p) { p.hidden = p.id !== 'tab-' + name; });
    if (push) { try { history.replaceState(null, '', '#' + name); } catch (e) { location.hash = name; } }
    window.scrollTo(0, 0);
    if (name === 'calls') buildSummary();
  }
  tabs.forEach(function (b) {
    b.addEventListener('click', function () { showTab(b.getAttribute('data-tab'), true); });
  });
  function fromHash() { showTab((location.hash || '').replace('#', '') || tabs[0].getAttribute('data-tab'), false); }
  window.addEventListener('hashchange', fromHash);

  /* ---------- Sub-sections inside a tab (stations, drawings) ---------- */
  $all('.subnav').forEach(function (nav) {
    var group = nav.getAttribute('data-group');
    var btns = $all('button[data-sub]', nav);
    function show(sub) {
      btns.forEach(function (b) { b.setAttribute('aria-selected', b.getAttribute('data-sub') === sub ? 'true' : 'false'); });
      $all('.sub[data-group="' + group + '"]').forEach(function (p) { p.hidden = p.getAttribute('data-sub') !== sub; });
    }
    btns.forEach(function (b) { b.addEventListener('click', function () { show(b.getAttribute('data-sub')); }); });
    if (btns.length) show(btns[0].getAttribute('data-sub'));
  });

  /* ---------- Everything / Show only what differs ---------- */
  // A drawing's own option switch: sets data-opt on the frame it names. It shows a picture; it records no answer.
  $all('.optrow').forEach(function (row) {
    var target = document.getElementById(row.getAttribute('data-opt-for'));
    $all('button[data-opt]', row).forEach(function (b) {
      b.addEventListener('click', function () {
        var v = b.getAttribute('data-opt');
        if (target) target.setAttribute('data-opt', v);
        $all('button[data-opt]', row).forEach(function (o) { o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); });
      });
    });
  });
  $all('.track button[data-view]').forEach(function (b) {
    b.addEventListener('click', function () {
      var v = b.getAttribute('data-view');
      document.body.setAttribute('data-view', v);
      $all('.track button[data-view]').forEach(function (o) { o.setAttribute('aria-pressed', o.getAttribute('data-view') === v ? 'true' : 'false'); });
    });
  });

  /* ---------- Numbered markers on the drawings ---------- */
  $all('.mk[data-note]').forEach(function (m) {
    m.addEventListener('click', function () {
      var li = document.getElementById(m.getAttribute('data-note'));
      if (!li) return;
      $all('.notes li.hit').forEach(function (o) { o.classList.remove('hit'); });
      li.classList.add('hit');
      li.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    });
  });

  /* ---------- Enlarge a capture to its true size ---------- */
  var lb = document.getElementById('lb');
  var lbImg = document.getElementById('lb-img');
  var lbCap = document.getElementById('lb-cap');
  function closeLb() { lb.hidden = true; lbImg.removeAttribute('src'); }
  $all('.shot button').forEach(function (b) {
    b.addEventListener('click', function () {
      var img = b.querySelector('img');
      var cap = b.parentNode.querySelector('.cap');
      lbImg.src = img.getAttribute('src');
      lbImg.alt = img.alt;
      lbCap.textContent = (cap ? cap.textContent : img.alt) + '  (true size: 412 wide)';
      lb.hidden = false;
    });
  });
  lb.addEventListener('click', function (e) { if (e.target === lb || e.target.id === 'lb-close') closeLb(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !lb.hidden) closeLb(); });

  /* ---------- Questions: one tick per question, kept in this browser ---------- */
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } }
  function save() {
    var s = { c: {}, n: {} };
    $all('.q input[type=checkbox]').forEach(function (i) { if (i.checked) s.c[i.id] = 1; });
    $all('.q textarea').forEach(function (t) { if (t.value) s.n[t.id] = t.value; });
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* storage may be unavailable */ }
  }
  $all('.q').forEach(function (q) {
    var boxes = $all('input[type=checkbox]', q);
    boxes.forEach(function (i) {
      i.addEventListener('change', function () {
        if (i.checked) boxes.forEach(function (o) { if (o !== i) o.checked = false; });
        save();
        buildSummary();
      });
    });
    $all('textarea', q).forEach(function (t) { t.addEventListener('input', function () { save(); }); });
  });
  (function restore() {
    var s = load();
    Object.keys(s.c || {}).forEach(function (id) { var i = document.getElementById(id); if (i) i.checked = true; });
    Object.keys(s.n || {}).forEach(function (id) { var t = document.getElementById(id); if (t) t.value = s.n[id]; });
  })();

  /* ---------- Copy summary ---------- */
  function buildSummary() {
    var box = document.getElementById('sumbox');
    if (!box) return;
    var qs = $all('.q');
    var answered = 0;
    var lines = [];
    var lastGroup = '';
    qs.forEach(function (q) {
      var group = q.getAttribute('data-group') || '';
      if (group !== lastGroup) { lines.push(''); lines.push('== ' + group + ' =='); lastGroup = group; }
      var picked = $all('input[type=checkbox]', q).filter(function (i) { return i.checked; })[0];
      var rec = q.getAttribute('data-rec') || '';
      var note = (q.querySelector('textarea') || {}).value || '';
      var ans = picked ? picked.value : '(not answered)';
      if (picked) answered += 1;
      var mark = picked && rec ? (picked.value === rec ? ' [as recommended]' : ' [differs from recommended: ' + rec + ']') : '';
      lines.push(q.getAttribute('data-q') + ': ' + ans + mark);
      if (note) lines.push('   note: ' + note.replace(/\s+/g, ' ').trim());
    });
    var head = 'One app evaluation - owner calls (' + answered + ' of ' + qs.length + ' answered)';
    box.value = head + '\n' + lines.join('\n') + '\n';
    var count = document.getElementById('sumcount');
    if (count) count.textContent = answered + ' of ' + qs.length + ' answered';
  }
  var copyBtn = document.getElementById('copysum');
  if (copyBtn) {
    copyBtn.addEventListener('click', function () {
      buildSummary();
      var box = document.getElementById('sumbox');
      var done = document.getElementById('copied');
      function ok() { done.textContent = 'Copied. Paste it into the chat.'; }
      function manual() { box.focus(); box.select(); done.textContent = 'Select all is on: press Ctrl+C (or Copy) and paste it into the chat.'; }
      try {
        navigator.clipboard.writeText(box.value).then(ok, manual);
      } catch (e) { manual(); }
    });
  }
  var recBtn = document.getElementById('tickrec');
  if (recBtn) {
    recBtn.addEventListener('click', function () {
      $all('.q').forEach(function (q) {
        var rec = q.getAttribute('data-rec');
        var boxes = $all('input[type=checkbox]', q);
        if (!rec || boxes.some(function (i) { return i.checked; })) return;
        boxes.forEach(function (i) { if (i.value === rec) i.checked = true; });
      });
      save();
      buildSummary();
    });
  }

  fromHash();
  buildSummary();
})();
