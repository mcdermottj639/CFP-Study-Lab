/* CFP Study Lab — one search for everything (v2.119.0).
 * Jack, Dec 10 2026: "How could we improve the ability to search for information when I have a
 * tough practice question … I try searching name and stuff now and it can be hard." He picked:
 * smart matching + one search across the whole app + paste-the-question, and (Dec 11) "when I
 * paste a full question it should save that question so we can use it to better our tests".
 *
 *  - Search bar right under the app header (hidden with it during a session/focus) → full-screen panel.
 *  - Searches the FP511/FP512/FP513 readers (fetched from the precached apps/ files, offline),
 *    every flashcard, every practice question (+ explanation + why-not notes), the calc drills'
 *    formulas/steps and the module cheat sheets. Engine = cfp-search-core.js.
 *  - Pasting a whole question switches to paste mode: key-term chips (tap to drop one),
 *    "Best match" (top 5) then the rest folded by source; a course filter cuts weak hits.
 *  - Pasted questions are saved in S.stuckQs (synced with the rest of progress through the
 *    existing GitHub gist sync) with key terms, best matches, what was opened and an optional
 *    note. "Saved questions" lists them; "Copy all" / "Download" export them for a Claude chat.
 *    They are never written into the public repo.
 *  - Reader results open the reader at that section with the words highlighted
 *    (`#rs=` deep link handled by reader-search.js); coming back reopens these results.
 * Read-only toward study progress: nothing here grades, schedules or changes cards/answers. */
(function () {
  'use strict';
  if (window.__cfpSearch) return; window.__cfpSearch = true;
  var C = window.CFPSearchCore; if (!C) return;

  var READERS = [['FP511', 'apps/fp511-reading.html'], ['FP512', 'apps/fp512-reading.html'], ['FP513', 'apps/fp513-reading.html']];
  var TYPES = {
    reader: { ic: '📖', label: 'Reader', plural: 'Reader sections' },
    card: { ic: '🃏', label: 'Flashcard', plural: 'Flashcards' },
    mcq: { ic: '❓', label: 'Practice question', plural: 'Practice questions' },
    calc: { ic: '🧮', label: 'Formula', plural: 'Formulas & calc drills' },
    cheat: { ic: '📄', label: 'Cheat sheet', plural: 'Cheat sheets' }
  };
  var ORDER = ['reader', 'mcq', 'card', 'calc', 'cheat'];
  var RET = 'cfp:search-return';

  var ix = null, readersLoaded = false, readersPending = null, docsBase = null;
  var st = { q: '', paste: false, off: {}, course: 'ALL', view: 'results', cur: null, stuckId: null, last: null };
  var modal, input, body, countEl, saving;
  var returnFocus, isolated = [];

  // ---------------------------------------------------------------- data → docs
  // CARDS/MCQ/CALCGEN/MODMETA are top-level consts in the app script (global lexical scope, not window.*)
  function g(name) {
    try {
      if (name === 'CARDS') return typeof CARDS !== 'undefined' ? CARDS : undefined;        // eslint-disable-line no-undef
      if (name === 'MCQ') return typeof MCQ !== 'undefined' ? MCQ : undefined;              // eslint-disable-line no-undef
      if (name === 'CALCGEN') return typeof CALCGEN !== 'undefined' ? CALCGEN : undefined;  // eslint-disable-line no-undef
      if (name === 'MODMETA') return typeof MODMETA !== 'undefined' ? MODMETA : undefined;  // eslint-disable-line no-undef
    } catch (e) {}
    return undefined;
  }
  function baseDocs() {
    var docs = [], CARDS = g('CARDS') || [], MCQ = g('MCQ') || [], CALCGEN = g('CALCGEN') || [];
    var WHY = window.MCQWHY || {}, MODMETA = g('MODMETA') || {};
    CARDS.forEach(function (c, i) {
      docs.push({ id: 'c' + i, type: 'card', course: c.m, title: c.t || 'Flashcard', text: (c.f || '') + ' — ' + (c.b || ''), i: i });
    });
    MCQ.forEach(function (q, i) {
      var why = WHY[q.q], wt = why ? Object.keys(why).map(function (k) { return k + ': ' + why[k]; }).join(' ') : '';
      docs.push({ id: 'q' + i, type: 'mcq', course: q.m, title: q.t || 'Practice question', text: (q.q || '') + ' ' + (q.o || []).join(' · ') + ' ' + (q.e || '') + ' ' + wt, i: i });
    });
    CALCGEN.forEach(function (d, i) {
      var s = sample(d);
      docs.push({ id: 'k' + i, type: 'calc', course: d.m, title: d.name || 'Calc drill', i: i,
        text: [s.formula, s.subst, Array.isArray(s.steps) ? s.steps.join(' ') : s.steps, (s.assumptions || []).join(' '), s.prompt].filter(Boolean).join(' ') });
    });
    var CHEAT = window.MODCHEAT || {};
    Object.keys(CHEAT).forEach(function (course) {
      Object.keys(CHEAT[course] || {}).forEach(function (mod) {
        var m = CHEAT[course][mod] || {}, nm = (MODMETA[course] || {})[mod];
        var parts = [].concat(m.mustKnow || [], m.traps || [], m.tips || [],
          (m.keyNumbers || []).map(function (r) { return (r || []).join(': '); }), (m.terms || []).map(function (r) { return Array.isArray(r) ? r.join(': ') : r; }));
        docs.push({ id: 'h' + course + mod, type: 'cheat', course: course, mod: +mod, title: 'Cheat sheet · M' + mod + (nm ? ' ' + C.plain(nm) : ''), text: parts.join(' ') });
      });
    });
    return docs;
  }
  var sampleCache = {};
  function sample(d) {
    var k = d.id || d.name; if (sampleCache[k]) return sampleCache[k];
    var s = {}; try { s = d.gen() || {}; } catch (e) { s = {}; }
    return (sampleCache[k] = s);
  }

  function loadReaders() {
    if (readersPending) return readersPending;
    if (!window.fetch || !window.DOMParser) { readersLoaded = true; return (readersPending = Promise.resolve([])); }
    readersPending = Promise.all(READERS.map(function (r) {
      return fetch(r[1]).then(function (res) { return res.ok ? res.text() : ''; }).then(function (html) {
        return html ? readerDocs(r[0], r[1], html) : [];
      }).catch(function () { return []; });
    })).then(function (lists) { readersLoaded = true; return [].concat.apply([], lists); });
    return readersPending;
  }
  function readerDocs(course, file, html) {
    var d = new DOMParser().parseFromString(html, 'text/html'), out = [];
    var tabs = {}; [].slice.call(d.querySelectorAll('.tab-btn[data-tab]')).forEach(function (b) { tabs[b.getAttribute('data-tab')] = C.plain(b.textContent); });
    [].slice.call(d.querySelectorAll('.section-panel[id], .panel[id]')).forEach(function (p) {
      var tab = p.id.replace(/^(tab|panel)-/, ''); if (!(tab in tabs)) return;
      var heads = [].slice.call(p.querySelectorAll('.collapsible-header, .ch'));
      heads.forEach(function (h) {
        var title = cleanTitle(h.textContent), content = h.nextElementSibling;
        if (!content || NAV_ONLY.test(title)) return;   // a list of links matches every question and explains none
        out.push({ id: 'r' + course + tab + out.length, type: 'reader', course: course, file: file, tab: tab, tabLabel: tabs[tab], title: title, text: content.innerHTML || '' });
      });
      [].slice.call(p.querySelectorAll('.section-card, .card')).forEach(function (c) {
        if (c.querySelector('.collapsible-header, .ch')) return;
        var h = c.querySelector('h1,h2,h3,h4'); var title = h ? cleanTitle(h.textContent) : tabs[tab];
        out.push({ id: 'r' + course + tab + out.length, type: 'reader', course: course, file: file, tab: tab, tabLabel: tabs[tab], title: title, text: c.innerHTML || '' });
      });
    });
    return out;
  }
  var NAV_ONLY = /^jump to a learning objective/i;
  function cleanTitle(s) { return C.plain(s).replace(/[−+☆★]\s*$/, '').replace(/\s*[−+☆★]\s*$/, '').trim(); }

  function ensureIndex() {
    if (ix) return;
    docsBase = baseDocs();
    ix = C.buildIndex(docsBase);
    loadReaders().then(function (rd) {
      if (rd.length) ix = C.buildIndex(docsBase.concat(rd));
      if (modal && modal.classList.contains('on') && st.view !== 'detail') run();
    });
  }

  // ---------------------------------------------------------------- UI shell
  function mountBar() {
    var hdr = document.getElementById('appHeader'); if (!hdr || document.getElementById('csBar')) return;
    var bar = document.createElement('button');
    bar.id = 'csBar'; bar.type = 'button';
    bar.innerHTML = '<span class="cs-mag">🔍</span><span class="cs-ph">Search or paste a question</span>';
    bar.onclick = function () { open('', { opener: bar }); };
    hdr.parentNode.insertBefore(bar, hdr.nextSibling);   // sibling, not child: the Duo short-screen header is a no-wrap row
  }
  function buildModal() {
    modal = document.createElement('div'); modal.id = 'csModal';
    modal.setAttribute('role', 'dialog'); modal.setAttribute('aria-label', 'Search');
    modal.setAttribute('aria-modal', 'true'); modal.tabIndex = -1;
    modal.innerHTML =
      '<div class="cs-panel">' +
        '<div class="cs-top">' +
          '<textarea id="csInput" rows="1" aria-label="Search a term or paste a question" placeholder="Search or paste" autocomplete="off" autocapitalize="off" spellcheck="false"></textarea>' +
          '<button class="cs-x" id="csClear" aria-label="Clear" title="Clear">⌫</button>' +
          '<button class="cs-x" id="csClose" aria-label="Close" title="Close">✕</button>' +
        '</div>' +
        '<div class="cs-sub"><div class="cs-courses" id="csCourses"></div><span id="csCount" class="cs-count"></span>' +
          '</div><div class="cs-actions"><button type="button" class="cs-btn sm" id="csSave">Save question</button>' +
          '<span role="status" id="csSaveStatus"></span><button class="cs-link" id="csSavedBtn">Saved questions</button></div>' +
        '<div class="cs-body" id="csBody"></div>' +
      '</div>';
    document.body.appendChild(modal);
    input = modal.querySelector('#csInput'); body = modal.querySelector('#csBody'); countEl = modal.querySelector('#csCount');
    saving = C.bindQuestionSave(input, modal.querySelector('#csSave'), saveQuestion, function (msg) {
      modal.querySelector('#csSaveStatus').textContent = msg;
      updateCount();
    });
    modal.querySelector('#csClose').onclick = close;
    modal.querySelector('#csClear').onclick = function () { if (!saving.commit()) return; input.value = ''; saving.changed(); st.stuckId = null; grow(); run(); input.focus(); };
    modal.querySelector('#csSavedBtn').onclick = function () { if (!saving.commit()) return; st.view = st.view === 'saved' ? 'results' : 'saved'; st.small = true; grow(); render(); };
    var deb;
    input.addEventListener('input', function () { st.view = 'results'; grow(); clearTimeout(deb); deb = setTimeout(run, 160); });
    input.addEventListener('paste', function () { st.stuckId = null; setTimeout(function () { grow(); run(); }, 0); });
    // Shrink a pasted question only once the results are scrolled — never on blur/tap, which would
    // move the row under your finger between touch and click.
    input.addEventListener('focus', function () { st.small = false; grow(); });
    body.addEventListener('scroll', function () { if (!st.small && body.scrollTop > 24 && C.looksPasted(input.value)) { st.small = true; if (document.activeElement === input) input.blur(); grow(); } }, { passive: true });
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.isComposing && !e.shiftKey && !C.looksPasted(input.value)) { e.preventDefault(); modal.focus({ preventScroll: true }); } });
    document.addEventListener('keydown', function (e) {
      if (!modal.classList.contains('on') || e.defaultPrevented || e.isComposing) return;
      if (e.key === 'Escape') { e.preventDefault(); close(); return; }
      if (e.key !== 'Tab') return;
      // Results and Saved replace their controls, so find the current ends.
      var controls = Array.from(modal.querySelectorAll('button,textarea,input,a[href],[tabindex="0"]'))
        .filter(function (el) { return !el.disabled && el.tabIndex >= 0 && el.getClientRects().length; });
      var first = controls[0], last = controls[controls.length - 1], active = document.activeElement;
      if (first && (!modal.contains(active) || active === modal || active === (e.shiftKey ? first : last))) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      }
    });
    renderCourses();
  }
  // A pasted question gets room while editing; once you're reading results it shrinks to ~2 lines.
  function grow() {
    var big = C.looksPasted(input.value);
    input.style.height = 'auto';
    input.style.height = Math.min(input.scrollHeight, big ? (st.small ? 66 : 150) : 46) + 'px';
  }
  function renderCourses() {
    var box = modal.querySelector('#csCourses');
    box.innerHTML = ['ALL', 'FP511', 'FP512', 'FP513'].map(function (c) {
      return '<button data-c="' + c + '" class="cs-chip' + (st.course === c ? ' on' : '') + '">' + (c === 'ALL' ? 'All' : c) + '</button>';
    }).join('');
    [].slice.call(box.querySelectorAll('button')).forEach(function (b) { b.onclick = function () { st.course = b.getAttribute('data-c'); renderCourses(); render(); }; });
  }

  function open(q, opts) {
    opts = opts || {};
    if (!modal) buildModal();
    if (modal.classList.contains('on')) {
      if (!saving.commit()) return;
    } else {
      // Remember only the elements we disable. Other overlays can own inert regions.
      returnFocus = opts.opener || document.activeElement;
      isolated = Array.from(document.body.children).filter(function (el) {
        return el !== modal && !el.inert && !el.matches('script,style');
      });
      isolated.forEach(function (el) { el.inert = true; });
    }
    modal.classList.add('on'); document.documentElement.classList.add('cs-open');
    if (q != null) { input.value = q; saving.changed(); }
    if (opts.course) { st.course = opts.course; renderCourses(); }
    st.view = opts.view || 'results'; grow(); run();
    if (!q && !opts.noFocus) input.focus();
    else modal.focus({ preventScroll: true });
    // Paint the empty panel and focus the field before warming the index.
    // A quick paste or save can still build it immediately via run().
    if (!ix && window.requestAnimationFrame) requestAnimationFrame(function () {
      setTimeout(function () { if (modal.classList.contains('on')) ensureIndex(); }, 0);
    });
  }
  function close() {
    if (!modal || !modal.classList.contains('on')) return;
    if (!saving.commit()) { input.focus(); return; }
    modal.classList.remove('on'); document.documentElement.classList.remove('cs-open');
    isolated.forEach(function (el) { el.inert = false; });
    isolated = [];
    // The original control can disappear when switching Duo layouts.
    var trigger = returnFocus;
    if (!trigger || !trigger.isConnected || trigger === document.body || !trigger.getClientRects().length) {
      trigger = document.getElementById('csBar');
    }
    returnFocus = null;
    if (trigger) trigger.focus({ preventScroll: true });
  }

  // ---------------------------------------------------------------- search
  function run() {
    var q = input.value.trim();
    if (q !== st.q) { st.off = {}; st.stuckId = null; }
    st.q = q; st.paste = C.looksPasted(q);
    if (st.view === 'detail') st.view = 'results';
    if (!q || q.length < 2) { st.terms = []; st.last = null; render(); return; }
    ensureIndex();
    var res;
    if (st.paste) {
      var kt = C.keyTerms(ix, q, 10), lead = kt.filter(function (k) { return k.phrase; })[0];
      // The topic the question names is one chip and it is the search. Dropping it searches the question's other words.
      if (lead && st.off[lead.t]) kt = [lead].concat(C.keyTerms(ix, q, 10, { words: true }));
      st.terms = kt;
      var use = kt.filter(function (k) { return !st.off[k.t]; });
      st.kind = C.pasteKind(q);
      res = C.search(ix, { terms: use }, { paste: true, typeWeight: C.typeWeight(st.kind) });
    } else {
      st.kind = null;
      res = C.search(ix, q, { typeWeight: C.typeWeight() });
      // A typed shorthand phrase also searches its single words (soft); the saved list shows only what was typed.
      var typed = res.groups || [], shown = typed.filter(function (g) { return !g.soft; });
      st.terms = (shown.length ? shown : typed).map(function (g) { return { t: g.t, w: g.word }; });
    }
    st.last = res; render();
  }

  function filtered() {
    if (!st.last) return [];
    return st.last.hits.filter(function (h) { return st.course === 'ALL' || h.doc.course === st.course; });
  }

  function updateCount() {
    var n = stuck().length;
    modal.querySelector('#csSavedBtn').textContent = 'Saved questions' + (n ? ' (' + n + ')' : '');
  }

  function render() {
    if (!modal) return;
    updateCount();
    modal.querySelector('#csSavedBtn').classList.toggle('on', st.view === 'saved');
    if (st.view === 'saved') return renderSaved();
    if (st.view === 'detail' && st.cur) return renderDetail(st.cur);
    var hits = filtered(), h = '';
    countEl.textContent = st.last ? (hits.length ? hits.length + ' result' + (hits.length > 1 ? 's' : '') : '') : '';
    if (!st.q || st.q.length < 2) { body.innerHTML = emptyHelp(); wireEmpty(); return; }
    if (st.paste) h += chipsHtml();
    if (!readersLoaded) h += '<div class="cs-note">Loading the readers… cards, questions and formulas are already searchable.</div>';
    if (!hits.length) {
      h += '<div class="cs-empty"><b>No matches' + (st.course !== 'ALL' ? ' in ' + st.course : '') + '.</b><br>' +
        (st.course !== 'ALL' ? 'Try <b>All</b> courses. ' : '') +
        'The app covers FP511–FP513 so far; topics from later courses won’t be found yet.' + (st.paste ? '' : ' Try fewer or different words, or paste the whole question.') + '</div>';
      body.innerHTML = h; wireChips(); return;
    }
    if (st.last.partial && !st.paste) h += '<div class="cs-note">No single result has every word — closest matches first.</div>';
    var best = hits.slice(0, 5), rest = hits.slice(5);
    h += '<div class="cs-h">Best match</div><div class="cs-list">' + best.map(rowHtml).join('') + '</div>';
    if (rest.length) {
      var by = {}; rest.forEach(function (x) { (by[x.doc.type] = by[x.doc.type] || []).push(x); });
      h += '<details class="cs-more"><summary>More results (' + rest.length + ')</summary>';
      ORDER.forEach(function (t) {
        if (!by[t]) return;
        h += '<details class="cs-grp"><summary>' + TYPES[t].ic + ' ' + TYPES[t].plural + ' <span>' + by[t].length + '</span></summary><div class="cs-list">' +
          by[t].slice(0, 25).map(rowHtml).join('') + (by[t].length > 25 ? '<div class="cs-note">+' + (by[t].length - 25) + ' more — add a word or pick a course to narrow.</div>' : '') + '</div></details>';
      });
      h += '</details>';
    }
    body.innerHTML = h; body.scrollTop = 0;
    wireChips(); wireRows();
  }

  function rowHtml(x) {
    var d = x.doc, terms = Object.keys(x.hits).map(function (k) { return x.hits[k]; });
    var sn = C.snippet(d.type === 'mcq' ? mcqPlain(d) : d.text, terms, 200);
    var loc = d.type === 'reader' ? d.course + ' › ' + esc(d.tabLabel) : d.course;
    var cov = st.paste && st.terms ? '<span class="cs-cov" title="Key terms on screen found here">' + x.n + '/' + st.terms.filter(function (k) { return !st.off[k.t]; }).length + '</span>' : '';
    return '<button class="cs-row" data-id="' + esc(d.id) + '">' +
      '<div class="cs-loc"><span class="cs-ty">' + TYPES[d.type].ic + ' ' + TYPES[d.type].label + '</span> · ' + loc + cov + '</div>' +
      '<div class="cs-ti">' + mark(esc(d.title), terms) + '</div>' +
      '<div class="cs-sn">' + (sn.lead ? '… ' : '') + mark(esc(sn.text), terms) + '</div></button>';
  }
  function mcqPlain(d) { var q = (g('MCQ') || [])[d.i]; return q ? (q.q + ' ' + (q.e || '')) : d.text; }

  function chipsHtml() {
    if (!st.terms || !st.terms.length) return '<div class="cs-note">Couldn’t pick out terms the study material uses — try typing the key words instead.</div>';
    return '<div class="cs-keys"><div class="cs-h">Key terms <span class="cs-hint">tap to drop one</span></div>' +
      st.terms.map(function (k) { return '<button class="cs-key' + (st.off[k.t] ? ' off' : '') + '" data-t="' + esc(k.t) + '">' + esc(k.w) + '</button>'; }).join('') +
      '</div>';
  }
  function wireChips() {
    [].slice.call(body.querySelectorAll('.cs-key')).forEach(function (b) {
      b.onclick = function () { var t = b.getAttribute('data-t'); if (st.off[t]) delete st.off[t]; else st.off[t] = 1; run(); saving.changed(true); };
    });
  }
  function wireRows() {
    var byId = {}; (st.last ? st.last.hits : []).forEach(function (x) { byId[x.doc.id] = x; });
    [].slice.call(body.querySelectorAll('.cs-row')).forEach(function (b) {
      b.onclick = function () { var x = byId[b.getAttribute('data-id')]; if (x) openHit(x); };
    });
  }

  function openHit(x) {
    if (!saving.commit()) return;
    noteOpened(x.doc);
    var d = x.doc, words = C.highlightWords(d.text + ' ' + d.title, Object.keys(x.hits).map(function (k) { return x.hits[k]; })).slice(0, 12);
    if (d.type === 'reader') {
      try { sessionStorage.setItem(RET, JSON.stringify({ q: st.q, course: st.course, stuckId: st.stuckId, at: Date.now() })); } catch (e) {}
      location.href = d.file + '#rs=' + [d.tab, d.title, words.join('|')].map(encodeURIComponent).join('~');
      return;
    }
    if (d.type === 'cheat') { close(); if (typeof window.openCheatSheet === 'function') window.openCheatSheet(d.course, d.mod); return; }
    st.cur = x; st.view = 'detail'; st.small = true; grow(); render();
  }

  function renderDetail(x) {
    var d = x.doc, terms = Object.keys(x.hits).map(function (k) { return x.hits[k]; }), h = '';
    h += '<button class="cs-back" id="csBack">‹ Results</button>';
    h += '<div class="cs-loc" style="margin:8px 0 4px">' + TYPES[d.type].ic + ' ' + TYPES[d.type].label + ' · ' + d.course + ' · ' + mark(esc(d.title), terms) + '</div>';
    if (d.type === 'card') {
      var c = (g('CARDS') || [])[d.i] || {};
      h += '<div class="cs-card"><div class="cs-q">' + markHtml(c.f, terms) + '</div><div class="cs-a">' + markHtml(c.b, terms) + '</div></div>';
    } else if (d.type === 'mcq') {
      var q = (g('MCQ') || [])[d.i] || {}, why = (window.MCQWHY || {})[q.q] || {};
      h += '<div class="cs-card"><div class="cs-q">' + markHtml(q.q, terms) + '</div><ol class="cs-opts">' +
        (q.o || []).map(function (o, i) {
          var w = why[o] ? '<div class="cs-why">' + markHtml(why[o], terms) + '</div>' : '';
          return '<li class="' + (i === q.a ? 'ok' : '') + '">' + (i === q.a ? '✓ ' : '') + markHtml(o, terms) + (i === q.a ? '' : w) + '</li>';
        }).join('') + '</ol>' + (q.e ? '<div class="cs-a">' + markHtml(q.e, terms) + '</div>' : '') + '</div>';
    } else if (d.type === 'calc') {
      var s = sample((g('CALCGEN') || [])[d.i] || {});
      h += '<div class="cs-card">' + (s.formula ? '<div class="cs-q"><b>Formula:</b> ' + markHtml(s.formula, terms) + '</div>' : '') +
        (s.assumptions && s.assumptions.length ? '<ul class="cs-opts">' + s.assumptions.map(function (a) { return '<li>' + markHtml(a, terms) + '</li>'; }).join('') + '</ul>' : '') +
        (s.prompt ? '<div class="cs-a"><b>Example:</b> ' + markHtml(s.prompt, terms) + '</div>' : '') +
        (s.steps ? '<div class="cs-a"><b>Steps:</b> ' + markHtml(Array.isArray(s.steps) ? s.steps.join('<br>') : s.steps, terms) + '</div>' : '') +
        '<div class="cs-note">Practice it: Study → Calculator drills' + (d.course ? ' (' + d.course + ')' : '') + '.</div></div>';
    }
    body.innerHTML = h; body.scrollTop = 0;
    body.querySelector('#csBack').onclick = function () { st.view = 'results'; render(); };
  }

  // ---------------------------------------------------------------- saved (pasted) questions
  function S_() { try { return S; } catch (e) { return null; } }   // eslint-disable-line no-undef
  function stuck() {
    var s = S_(); if (!s) return [];
    var del = s.stuckDel || {};
    return (s.stuckQs || []).filter(function (q) { return q && !del[q.id]; });
  }
  function stuckOne(id) { return id ? stuck().filter(function (q) { return q.id === id; })[0] : null; }
  function persist() { window.save(); window.dispatchEvent(new Event('cfp-review-change')); }

  function storeQuestion(text, details, ts) {
    var s = S_(), id = C.questionId(text), rows = s.stuckQs || [];
    // Older edits could keep the ID of the text the user originally pasted.
    var prior = rows.find(function (q) { return q.id === id && C.questionId(q.text) === id; }) ||
      rows.find(function (q) { return C.questionId(q.text) === id; });
    if (prior) id = prior.id;
    else while (rows.some(function (q) { return q.id === id; })) id += '-';
    var row = Object.assign({ id: id, terms: [], top: [], course: '', opened: [], note: '' }, prior, details, { text: text, ts: ts });
    var oldRows = s.stuckQs, oldDel = s.stuckDel;
    s.stuckQs = prior ? rows.map(function (q) { return q === prior ? row : q; }) : rows.concat(row);
    if (oldDel && oldDel[id]) { s.stuckDel = Object.assign({}, oldDel); delete s.stuckDel[id]; }
    try { persist(); } catch (e) { s.stuckQs = oldRows; s.stuckDel = oldDel; throw e; }
    return id;
  }

  function saveQuestion(text) {
    if (st.q !== text) run();
    var res = st.last || { hits: [] };
    var top = res.hits.slice(0, 3).map(function (x) { return { type: x.doc.type, course: x.doc.course, title: x.doc.title }; });
    var courses = {}; res.hits.slice(0, 8).forEach(function (x) { courses[x.doc.course] = (courses[x.doc.course] || 0) + x.score; });
    var guess = Object.keys(courses).sort(function (a, b) { return courses[b] - courses[a]; })[0] || '';
    st.stuckId = storeQuestion(text, { terms: (st.terms || []).map(function (k) { return k.w; }), top: top, course: guess }, Date.now());
  }

  // A reader has no live app state. Consume its durable records on return without replacing other progress.
  var inboxPrefix = 'cfp:reader-question:';
  function importReaderQuestions() {
    try {
      Object.keys(localStorage).filter(function (key) { return key.startsWith(inboxPrefix); }).forEach(function (key) {
        var item = JSON.parse(localStorage.getItem(key));
        if (!item || !item.text || !item.ts) return;
        var id = C.questionId(item.text), prior = stuckOne(id), del = S_().stuckDel || {};
        if ((del[id] || 0) < item.ts && (!prior || prior.ts < item.ts)) {
          storeQuestion(item.text, prior ? {} : { course: item.course }, item.ts);
        }
        localStorage.removeItem(key);
      });
    } catch (e) { return; } // Keep the reader copy until the app can persist it.
  }
  function noteOpened(d) {
    var r = stuckOne(st.stuckId); if (!r) return;
    var lab = TYPES[d.type].label + ': ' + d.course + ' ' + d.title;
    r.opened = (r.opened || []).filter(function (o) { return o !== lab; }).concat([lab]).slice(-8);
    r.ts = Date.now(); persist();
  }

  // A saved question keeps its original text and timestamp. Display today's extraction
  // for historical pastes too, even when their stored chips came from an older engine.
  var savedTermCache = new WeakMap();
  function savedTerms(q) {
    if (!ix || !C.looksPasted(q.text)) return (q.terms || []).filter(function (term) {
      return !/^george(?:['’]s)?$/i.test(term);
    });
    var cached = savedTermCache.get(q);
    if (cached && cached.index === ix && cached.text === q.text) return cached.terms;
    var terms = C.keyTerms(ix, q.text, 10).map(function (k) { return k.w; });
    savedTermCache.set(q, { index: ix, text: q.text, terms: terms });
    return terms;
  }

  function renderSaved() {
    var list = stuck().slice().sort(function (a, b) { return b.ts - a.ts; }), h = '';
    countEl.textContent = '';
    h += '<div class="cs-h">Saved questions <span class="cs-hint">' + list.length + '</span></div>';
    if (!list.length) { body.innerHTML = h + '<div class="cs-empty">Type or paste a question in Search. It saves here automatically.</div>'; return; }
    h += '<div class="cs-acts"><button class="cs-btn" id="csCopy">⧉ Copy all for Claude</button><button class="cs-btn ghost" id="csDl">⬇ Download .txt</button></div>';
    h += list.map(function (q) {
      var terms = savedTerms(q);
      return '<div class="cs-sq" data-id="' + esc(q.id) + '">' +
        '<div class="cs-loc">' + fmtDate(q.ts) + (q.course ? ' · likely ' + esc(q.course) : '') + '</div>' +
        '<div class="cs-sqt">' + esc(q.text.length > 220 ? q.text.slice(0, 220) + ' …' : q.text) + '</div>' +
        (terms.length ? '<div class="cs-sqk">' + terms.slice(0, 8).map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('') + '</div>' : '') +
        '<textarea class="cs-noteIn" rows="1" placeholder="Note — correct answer, what tripped you up…">' + esc(q.note || '') + '</textarea>' +
        '<div class="cs-sqa"><button class="cs-btn sm" data-act="search">🔍 Search again</button><button class="cs-btn sm ghost" data-act="del" aria-label="Delete">🗑</button></div></div>';
    }).join('');
    body.innerHTML = h; body.scrollTop = 0;
    body.querySelector('#csCopy').onclick = function () { copyText(exportText(list), this); };
    body.querySelector('#csDl').onclick = function () { download(exportText(list)); };
    [].slice.call(body.querySelectorAll('.cs-sq')).forEach(function (el) {
      var id = el.getAttribute('data-id'), q = stuckOne(id);
      el.querySelector('[data-act=search]').onclick = function () { st.off = {}; open(q.text, { noFocus: true }); };
      el.querySelector('[data-act=del]').onclick = function () {
        var s = S_(); s.stuckDel = s.stuckDel || {}; s.stuckDel[id] = Date.now();
        s.stuckQs = (s.stuckQs || []).filter(function (x) { return x.id !== id; });
        if (st.stuckId === id) { st.stuckId = null; modal.querySelector('#csSaveStatus').textContent = ''; }
        persist(); updateCount(); renderSaved();
      };
      var ta = el.querySelector('.cs-noteIn'), nt;
      ta.addEventListener('input', function () { clearTimeout(nt); nt = setTimeout(function () { var r = stuckOne(id); if (r) { r.note = ta.value.slice(0, 1000); r.ts = Date.now(); persist(); } }, 500); });
    });
  }
  function exportText(list) {
    var out = ['CFP practice questions I got stuck on — exported ' + new Date().toLocaleString() + ' from CFP Study Lab (' + list.length + ').',
      'Use: find my weak topics and write NEW original practice questions on them (don’t reuse this wording).', ''];
    list.forEach(function (q, i) {
      out.push('#' + (i + 1) + ' · ' + fmtDate(q.ts) + (q.course ? ' · likely ' + q.course : ''));
      var terms = savedTerms(q);
      if (terms.length) out.push('Key terms: ' + terms.join(', '));
      if (q.top && q.top.length) out.push('Best matches in the app: ' + q.top.map(function (t) { return t.course + ' ' + t.title; }).join(' | '));
      if (q.opened && q.opened.length) out.push('I opened: ' + q.opened.join(' | '));
      if (q.note) out.push('My note: ' + q.note);
      out.push('Question:', q.text, '---');
    });
    return out.join('\n');
  }
  function copyText(t, btn) {
    var done = function () { btn.textContent = '✓ Copied'; setTimeout(function () { btn.textContent = '⧉ Copy all for Claude'; }, 1800); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, function () { fallbackCopy(t); done(); });
    else { fallbackCopy(t); done(); }
  }
  function fallbackCopy(t) { var a = document.createElement('textarea'); a.value = t; a.style.position = 'fixed'; a.style.opacity = '0'; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} a.remove(); }
  function download(t) {
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'text/plain' }));
    a.download = 'cfp-saved-questions-' + new Date().toISOString().slice(0, 10) + '.txt'; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  // ---------------------------------------------------------------- helpers
  function emptyHelp() {
    var n = stuck().length;
    return '<div class="cs-help"><div class="cs-h">Tips</div><ul>' +
      '<li><b>Type key words</b> in any order — <i>duration convexity</i>, <i>rmd inherited</i>. Small typos and shorthand (RMD, ILIT, QTIP, NUA) are fine.</li>' +
      '<li><b>Paste a whole question</b> — the app picks out the key terms and shows the 5 best matches. The question is saved automatically.</li>' +
      '<li>Searches the FP511–FP513 readers, flashcards, practice questions + explanations, formulas and cheat sheets.</li></ul>' +
      (n ? '<button class="cs-btn" id="csSeeSaved">📝 ' + n + ' saved question' + (n > 1 ? 's' : '') + '</button>' : '') + '</div>';
  }
  function wireEmpty() { var b = body.querySelector('#csSeeSaved'); if (b) b.onclick = function () { st.view = 'saved'; render(); }; }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function rxWords(words) {
    var ws = words.filter(Boolean).sort(function (a, b) { return b.length - a.length; }).map(function (w) { return w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+'); });
    return ws.length ? new RegExp('(^|[^a-z0-9])(' + ws.join('|') + ')(?=[^a-z0-9]|$)', 'gi') : null;
  }
  function mark(escaped, terms) {
    var words = C.highlightWords(escaped.replace(/&[a-z]+;/g, ' '), terms), rx = rxWords(words);
    return rx ? escaped.replace(rx, '$1<mark>$2</mark>') : escaped;
  }
  // highlight inside trusted app HTML (cards/questions) without touching tags
  function markHtml(html, terms) {
    var s = String(html == null ? '' : html), words = C.highlightWords(s, terms), rx = rxWords(words);
    if (!rx) return s;
    return s.split(/(<[^>]+>)/).map(function (part) { return part[0] === '<' ? part : part.replace(rx, '$1<mark>$2</mark>'); }).join('');
  }
  function fmtDate(ts) { try { return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }); } catch (e) { return ''; } }

  // ---------------------------------------------------------------- boot
  function boot() {
    importReaderQuestions();
    window.addEventListener('pageshow', importReaderQuestions);
    window.addEventListener('storage', function (e) {
      if (e.key && e.key.startsWith(inboxPrefix) && e.newValue) {
        importReaderQuestions();
        if (modal) { updateCount(); if (st.view === 'saved') renderSaved(); }
      }
    });
    if (location.hash === '#saved-questions') {
      sessionStorage.removeItem(RET);
      history.replaceState(null, '', location.pathname + location.search);
      open('', { view: 'saved', noFocus: true }); return;
    }
    // Coming back from a reader result → reopen the same results.
    try {
      var r = JSON.parse(sessionStorage.getItem(RET) || 'null');
      if (r && Date.now() - r.at < 15 * 60 * 1000) {
        sessionStorage.removeItem(RET); open(r.q, { course: r.course, stuckId: r.stuckId, noFocus: true });
      } else if (r) sessionStorage.removeItem(RET);
    } catch (e) {}
    // "Search all courses" from inside a reader → index.html#search=…
    var m = /^#search=(.*)$/.exec(location.hash || '');
    if (m) { var q = ''; try { q = decodeURIComponent(m[1]); } catch (e) {} history.replaceState(null, '', location.pathname + location.search); open(q, { noFocus: true }); }
  }
  window.CFPSearch = { open: open, close: close, _state: st, _index: function () { ensureIndex(); return ix; }, _ready: function () { return loadReaders(); }, _flush: function () { saving.commit(); }, _export: function () { return exportText(stuck()); } };
  // This script follows the header in index.html. Mount its sibling before
  // Duo moves the header at DOMContentLoaded, or a cold Book launch leaves
  // Search in the temporary left pane when the reader returns to one page.
  mountBar();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
