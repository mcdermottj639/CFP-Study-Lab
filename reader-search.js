/* Shared Interactive-Reader search — fully offline, reader-agnostic.
 * Adds a floating 🔍 button that opens a search panel. It indexes EVERY tab and
 * collapsible section (incl. ones currently hidden — native find-in-page can't),
 * shows a results list with section context + snippet, and on tap switches to the
 * right tab, expands that section, scrolls to it, and highlights the match.
 *
 * Works on any reader that uses `.tab-btn[data-tab]` tabs + collapsible sections
 * (`.collapsible-header`/`.collapsible-content` or `.ch`/`.cc`). Injected after
 * reader-theme.js so its UI lives on <body> (outside the dark-mode filter wrapper).
 * Run via scripts/inject_reader_theme.mjs; precached in sw.js for offline.
 *
 * v2.119.0: smart matching — loads ../cfp-search-core.js (any word order, plurals, small typos,
 * CFP shorthand like RMD/ILIT) and ranks sections; falls back to the old exact-phrase match if the
 * core can't load. Handles `#rs=<tab>~<section title>~<word|word>` deep links from the app-wide
 * search (opens that section, highlights the words, shows a "◀ Results" bar), and offers
 * "Search all courses" (→ ../index.html#search=…). */
(function () {
  'use strict';
  if (window.__readerSearch) return; window.__readerSearch = true;

  function ready(fn) {
    if (document.readyState === 'complete') fn();
    else window.addEventListener('load', fn);
  }

  ready(function () {
    var tabs = [].slice.call(document.querySelectorAll('.tab-btn'));
    if (!tabs.length) return;                 // not a tabbed reader — skip

    injectStyles();
    var fab = el('button', 'rsFab', '🔍'); fab.title = 'Search this reader';
    (window.__rdrChromeR || document.body).appendChild(fab);   // mount into the top toolbar if present
    var modal = buildModal();
    document.body.appendChild(modal);
    var input = modal.querySelector('#rsInput');
    var results = modal.querySelector('#rsResults');
    var count = modal.querySelector('#rsCount');

    var index = null, debounce, saving;

    fab.onclick = open;
    modal.addEventListener('click', function (e) { if (e.target === modal) close(); });
    modal.querySelector('#rsClose').onclick = close;
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && modal.classList.contains('on')) close(); });
    input.addEventListener('input', function () { clearTimeout(debounce); debounce = setTimeout(run, 140); });
    var allBtn = modal.querySelector('#rsAll');
    allBtn.onclick = function () { if (saving && !saving.commit()) return; location.href = appUrl() + '#search=' + encodeURIComponent(input.value.trim()); };

    // ---- smart matching: shared engine (same file the app uses) ----
    var core = window.CFPSearchCore || null, cix = null;
    function enableSaving() {
      if (saving || !core) return;
      var course = (location.pathname.match(/fp51[123]/i) || [''])[0].toUpperCase();
      saving = core.bindQuestionSave(input, modal.querySelector('#rsSave'), function (text) {
        localStorage.setItem('cfp:reader-question:' + core.questionId(text), JSON.stringify({ text: text, course: course, ts: Date.now() }));
      }, function (msg) { modal.querySelector('#rsSaveStatus').textContent = msg; });
      saving.changed();
    }
    enableSaving();
    modal.querySelector('#rsSaved').onclick = function () {
      if (saving && !saving.commit()) return;
      location.href = appUrl() + '#saved-questions';
    };
    if (!core) {
      var me = document.querySelector('script[src*="reader-search.js"]');
      var sc = document.createElement('script');
      sc.src = (me ? me.getAttribute('src').replace(/reader-search\.js.*$/, '') : '../') + 'cfp-search-core.js';
      sc.onload = function () { core = window.CFPSearchCore || null; enableSaving(); if (modal.classList.contains('on')) run(); };
      sc.onerror = function () { modal.querySelector('#rsSaveStatus').textContent = 'Open Search all courses to save.'; };
      document.head.appendChild(sc);
    }
    function appUrl() { var me = document.querySelector('script[src*="reader-search.js"]'); return (me ? me.getAttribute('src').replace(/reader-search\.js.*$/, '') : '../') + 'index.html'; }

    // ---- deep link from the app-wide search: #rs=<tab>~<title>~<w1|w2> ----
    var m = /^#rs=([^~]*)~([^~]*)~?(.*)$/.exec(location.hash || '');
    if (m) {
      var dl = { tab: dec(m[1]), title: dec(m[2]), words: dec(m[3]).split('|').filter(Boolean) };
      try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
      setTimeout(function () { deepLink(dl); }, 80);
    }
    function dec(x) { try { return decodeURIComponent(x || ''); } catch (e) { return x || ''; } }
    function deepLink(dl) {
      var idx = buildIndex(), norm = function (x) { return String(x || '').replace(/\s+/g, ' ').trim().toLowerCase(); };
      var want = norm(dl.title), hit = null;
      for (var i = 0; i < idx.length && !hit; i++) {
        var e = idx[i], dt = e.tab.getAttribute('data-tab');
        if (norm(e.title) === want && (!dl.tab || dt === dl.tab)) hit = e;
      }
      for (var j = 0; j < idx.length && !hit; j++) if (norm(idx[j].title) === want) hit = idx[j];
      if (!hit) return;
      jumpTo(hit, dl.words.length ? dl.words : null);
      var bar = el('div', 'rsBack', '');
      bar.innerHTML = '<button type="button" id="rsBackBtn">◀ Results</button><span>' + esc(dl.words.slice(0, 6).join(' · ')) + '</span><button type="button" id="rsBackX" aria-label="Dismiss">✕</button>';
      document.body.appendChild(bar);
      bar.querySelector('#rsBackBtn').onclick = function () { if (history.length > 1 && /index\.html|\/$/.test(document.referrer || '')) history.back(); else location.href = appUrl(); };
      bar.querySelector('#rsBackX').onclick = function () { bar.remove(); clearHighlights(); };
    }

    function open() { modal.classList.add('on'); setTimeout(function () { input.focus(); }, 50); }
    function close() { if (saving && !saving.commit()) return; modal.classList.remove('on'); }

    // ---- index (lazy, on first search; synchronous tab-probe = no flicker) ----
    function buildIndex() {
      if (index) return index;
      index = [];
      var headers = [].slice.call(document.querySelectorAll('.collapsible-header, .ch'));
      var cards = [].slice.call(document.querySelectorAll('.section-card, .card')).filter(function (c) {
        return !c.querySelector('.collapsible-header, .ch');     // non-collapsible cards
      });
      var units = headers.map(function (h) { return { probe: h, header: h, content: h.nextElementSibling }; })
        .concat(cards.map(function (c) { var h = c.querySelector('h1,h2,h3,h4'); return { probe: c, header: h, content: c }; }));
      var unitTab = new Map();
      var active = document.querySelector('.tab-btn.active') || tabs[0];
      // Probe each tab synchronously: both readers mark the live panel with `.active`,
      // so assign each unit to the tab whose active panel contains it (robust to how
      // inactive panels are hidden — display:none, opacity, etc.).
      tabs.forEach(function (t) {
        try { t.click(); } catch (e) {}
        var panels = [].slice.call(document.querySelectorAll('.active')).filter(function (el) {
          return !el.matches('.tab-btn,.collapsible-header,.collapsible-content,.ch,.cc');
        });
        units.forEach(function (u) {
          if (unitTab.has(u.probe) || !u.probe) return;
          for (var i = 0; i < panels.length; i++) { if (panels[i].contains(u.probe)) { unitTab.set(u.probe, t); break; } }
        });
      });
      try { active.click(); } catch (e) {}     // restore — all synchronous, browser never repaints mid-loop
      units.forEach(function (u) {
        if (!u.content) return;
        var tab = unitTab.get(u.probe) || active;
        var title = (u.header ? (u.header.innerText || u.header.textContent) : (tab.textContent || '')).replace(/[−+]\s*$/, '').trim();
        var body = (u.content.textContent || '').replace(/\s+/g, ' ').trim();
        index.push({ tab: tab, tabLabel: (tab.textContent || '').trim(), header: u.header, content: u.content,
          title: title, hay: (title + '  ' + body).toLowerCase(), body: body });
      });
      return index;
    }

    function run() {
      var q = input.value.trim().toLowerCase();
      results.innerHTML = ''; count.textContent = '';
      allBtn.style.display = q.length >= 2 ? '' : 'none';
      if (q.length < 2) return;
      var idx = buildIndex();
      if (core) return runSmart(q, idx);
      var hits = [];
      for (var i = 0; i < idx.length; i++) {
        var e = idx[i], pos = e.hay.indexOf(q);
        if (pos < 0) continue;
        var titleHit = e.title.toLowerCase().indexOf(q) >= 0;
        hits.push({ e: e, score: (titleHit ? 0 : 1), pos: pos });
        if (hits.length > 60) break;
      }
      hits.sort(function (a, b) { return a.score - b.score; });
      count.textContent = hits.length ? (hits.length + (hits.length === 60 ? '+ matches' : ' match' + (hits.length > 1 ? 'es' : ''))) : 'No matches';
      hits.slice(0, 40).forEach(function (h) {
        var e = h.e;
        var item = el('button', null, '');
        item.className = 'rs-item';
        item.innerHTML = '<div class="rs-loc">' + esc(e.tabLabel) + ' › ' + esc(e.title || '(section)') + '</div>' +
          '<div class="rs-snip">' + snippet(e.body, q) + '</div>';
        item.onclick = function () { jumpTo(e, q); close(); };
        results.appendChild(item);
      });
    }

    function runSmart(q, idx) {
      if (!cix) cix = core.buildIndex(idx.map(function (e, i) { return { id: i, title: e.title, text: e.content.innerHTML, e: e }; }));
      var paste = core.looksPasted(q);
      var r = paste ? core.search(cix, { terms: core.keyTerms(cix, q, 10) }, { paste: true }) : core.search(cix, q);
      var hits = r.hits.slice(0, 40);
      count.textContent = hits.length ? (r.hits.length + ' match' + (r.hits.length > 1 ? 'es' : '')) : 'No matches';
      if (r.partial && hits.length) { var n = el('div', null, 'No section has every word — closest first.'); n.className = 'rs-loc'; n.style.padding = '6px 12px'; results.appendChild(n); }
      hits.forEach(function (h) {
        var e = h.doc.e, terms = Object.keys(h.hits).map(function (k) { return h.hits[k]; });
        var words = core.highlightWords(e.title + ' ' + e.body, terms);
        var sn = core.snippet(e.content.innerHTML, terms, 170);
        var item = el('button', null, ''); item.className = 'rs-item';
        item.innerHTML = '<div class="rs-loc">' + esc(e.tabLabel) + ' › ' + markWords(esc(e.title || '(section)'), words) + '</div>' +
          '<div class="rs-snip">' + (sn.lead ? '… ' : '') + markWords(esc(sn.text), words) + '</div>';
        item.onclick = function () { jumpTo(e, words); close(); };
        results.appendChild(item);
      });
    }
    function wordsRx(words) {
      var ws = (words || []).filter(Boolean).sort(function (a, b) { return b.length - a.length; })
        .map(function (w) { return w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+'); });
      return ws.length ? new RegExp('(^|[^a-z0-9])(' + ws.join('|') + ')(?=[^a-z0-9]|$)', 'gi') : null;
    }
    function markWords(html, words) { var rx = wordsRx(words); return rx ? html.replace(rx, '$1<b>$2</b>') : html; }

    function jumpTo(e, q) {
      clearHighlights();
      try { e.tab.click(); } catch (err) {}
      // expand the section if its content is collapsed/hidden
      if (e.header && e.content && e.content.offsetParent === null) { try { e.header.click(); } catch (err) {} }
      setTimeout(function () {
        var n = highlight(e.content, q);
        if (e.header) highlight(e.header, q);
        var target = e.header || e.content;
        try { target.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (err) { target.scrollIntoView(); }
      }, 60);
    }

    // ---- highlight helpers ----
    function clearHighlights() {
      [].slice.call(document.querySelectorAll('mark.rs-hi')).forEach(function (m) {
        var p = m.parentNode; p.replaceChild(document.createTextNode(m.textContent), m); p.normalize();
      });
    }
    function highlight(root, q) {
      if (!root || !q || (Array.isArray(q) && !q.length)) return 0;
      var rx = Array.isArray(q) ? new RegExp(q.map(function (w) { return w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+'); }).sort(function (a, b) { return b.length - a.length; }).join('|'), 'gi')
        : new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
      var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
        acceptNode: function (n) {
          if (!n.nodeValue || !rx.test(n.nodeValue)) return NodeFilter.FILTER_REJECT;
          if (n.parentNode && /^(SCRIPT|STYLE|MARK)$/.test(n.parentNode.tagName)) return NodeFilter.FILTER_REJECT;
          rx.lastIndex = 0; return NodeFilter.FILTER_ACCEPT;
        }
      });
      var nodes = [], n; while ((n = walker.nextNode())) nodes.push(n);
      var hits = 0;
      nodes.forEach(function (node) {
        var frag = document.createDocumentFragment(), last = 0, s = node.nodeValue, m; rx.lastIndex = 0;
        while ((m = rx.exec(s))) {
          frag.appendChild(document.createTextNode(s.slice(last, m.index)));
          var mk = document.createElement('mark'); mk.className = 'rs-hi'; mk.textContent = m[0];
          frag.appendChild(mk); last = m.index + m[0].length; hits++;
          if (m.index === rx.lastIndex) rx.lastIndex++;
        }
        frag.appendChild(document.createTextNode(s.slice(last)));
        node.parentNode.replaceChild(frag, node);
      });
      return hits;
    }

    function snippet(text, q) {
      var i = text.toLowerCase().indexOf(q); if (i < 0) return esc(text.slice(0, 90));
      var start = Math.max(0, i - 38), end = Math.min(text.length, i + q.length + 60);
      return (start > 0 ? '… ' : '') + esc(text.slice(start, i)) + '<b>' + esc(text.slice(i, i + q.length)) + '</b>' +
        esc(text.slice(i + q.length, end)) + (end < text.length ? ' …' : '');
    }

    function buildModal() {
      var m = el('div', 'rsModal', '');
      m.innerHTML =
        '<div class="rs-panel">' +
          '<div class="rs-top"><input id="rsInput" type="search" placeholder="Search this reader…" autocomplete="off">' +
          '<span id="rsCount" class="rs-count"></span><button id="rsClose" class="rs-close" aria-label="Close">✕</button></div>' +
          '<div class="rs-actions"><button id="rsSave" type="button" disabled>Save question</button><span id="rsSaveStatus" role="status"></span>' +
          '<button id="rsSaved" type="button">Saved questions</button></div>' +
          '<button id="rsAll" class="rs-all" type="button" style="display:none">🔍 Search all courses, cards &amp; questions ›</button>' +
          '<div id="rsResults" class="rs-list"></div>' +
        '</div>';
      return m;
    }
    function injectStyles() {
      var css =
        '#rsFab{position:fixed;right:max(14px,env(safe-area-inset-right));bottom:max(14px,env(safe-area-inset-bottom));z-index:9000;width:50px;height:50px;border:none;border-radius:50%;background:linear-gradient(135deg,#dc6b3a,#e6a23c);color:#fff;font-size:21px;cursor:pointer;box-shadow:0 6px 18px -4px rgba(74,48,28,.55)}' +
        '#rsModal{position:fixed;inset:0;z-index:9001;background:rgba(20,16,12,.45);display:none;align-items:flex-start;justify-content:center;padding:6vh 14px 14px}' +
        '#rsModal.on{display:flex}' +
        '.rs-panel{background:#fff;color:#22282e;width:100%;max-width:640px;border-radius:16px;box-shadow:0 24px 60px -18px rgba(0,0,0,.5);overflow:hidden;display:flex;flex-direction:column;max-height:84vh}' +
        '.rs-top{display:flex;align-items:center;gap:8px;padding:12px 14px;border-bottom:1px solid #eee4d4}' +
        '#rsInput{min-width:0;flex:1;border:1px solid #e2d8c6;border-radius:10px;padding:11px 12px;font:16px system-ui,-apple-system,sans-serif;background:#fbf7f0;color:#22282e}' +
        '#rsInput:focus{outline:none;border-color:#dc6b3a}' +
        '.rs-actions{display:flex;align-items:center;gap:8px;padding:4px 14px;flex-wrap:wrap}.rs-actions button{background:transparent;color:inherit;border:1px solid currentColor;border-radius:8px;min-height:40px;padding:0 10px;cursor:pointer}.rs-actions button:disabled{opacity:.5}#rsSaved{margin-left:auto}#rsSaveStatus{font:13px system-ui}' +
        '.rs-count{font:600 12px system-ui;color:#9a8c78;white-space:nowrap}' +
        '.rs-close{border:none;background:#f1ece3;color:#6b6256;width:30px;height:30px;border-radius:8px;font-size:15px;cursor:pointer}' +
        '.rs-list{overflow:auto;padding:6px}' +
        '.rs-item{display:block;width:100%;text-align:left;border:none;background:none;border-radius:10px;padding:10px 12px;cursor:pointer}' +
        '.rs-item:hover{background:#faf3ea}' +
        '.rs-loc{font:700 12px system-ui;color:#b0541f;margin-bottom:2px}' +
        '.rs-snip{font:13px/1.45 system-ui;color:#444}' +
        '.rs-snip b{color:#1f2a33;background:#ffe9b8}' +
        'mark.rs-hi{background:#ffd86b;color:inherit;border-radius:2px;padding:0 1px}' +
        '.rs-all{display:block;width:100%;text-align:left;border:none;border-bottom:1px solid #eee4d4;background:#fbf7f0;color:#b0541f;font:700 13px system-ui;padding:10px 14px;cursor:pointer}' +
        '#rsBack{position:fixed;left:50%;transform:translateX(-50%);bottom:max(14px,env(safe-area-inset-bottom));z-index:9002;display:flex;align-items:center;gap:8px;max-width:calc(100vw - 90px);background:#241c16;color:#fff;border-radius:999px;padding:4px 6px 4px 4px;box-shadow:0 8px 24px -8px rgba(0,0,0,.55);font:600 13px system-ui}' +
        '#rsBack span{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;opacity:.85}' +
        '#rsBack button{border:none;border-radius:999px;min-height:36px;padding:0 12px;font:700 13px system-ui;cursor:pointer;background:#dc6b3a;color:#fff;flex:0 0 auto}' +
        '#rsBack #rsBackX{background:transparent;color:#fff;padding:0 8px}' +
        'html[data-theme="dark"] .rs-all{background:#1c150f;color:#f0a070;border-color:#3a2e25}' +
        'html[data-theme="dark"] .rs-panel{background:#241c16;color:#ece3d9}' +
        'html[data-theme="dark"] #rsInput{background:#1c150f;color:#ece3d9;border-color:#3a2e25}' +
        'html[data-theme="dark"] .rs-top{border-color:#3a2e25}' +
        'html[data-theme="dark"] .rs-item:hover{background:#2f251d}' +
        'html[data-theme="dark"] .rs-snip{color:#cdbfb0}' +
        'html[data-theme="dark"] .rs-snip b{color:#fff;background:#5a4a20}' +
        'html[data-theme="dark"] .rs-close{background:#2f251d;color:#cdbfb0}';
      var s = document.createElement('style'); s.id = 'rsCSS'; s.textContent = css; document.head.appendChild(s);
    }

    function el(tag, id, txt) { var e = document.createElement(tag); if (id) e.id = id; if (txt) e.textContent = txt; return e; }
    function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  });
})();
