/* CFP Study Lab — same-origin study surface. The app underneath retains the
 * live quiz, reader links, filters, sync and save ownership. No progress is
 * copied into a URL, frame message or second copy of the course engine. */
(function () {
  'use strict';
  const root = document.documentElement;
  const byId = id => document.getElementById(id);
  // An old offline shell can answer a missing HTML request with index.html.
  if (!byId('tabs') || window.StudyShell || window.name === 'cfp-studio') return;

  // The Studio and its library require modal focus isolation. An engine
  // without native dialog support keeps all original course routes.
  if (typeof window.HTMLDialogElement?.prototype.showModal !== 'function') return;

  const initialHash = location.hash;
  const pages = new Set(['today','map','lesson','quiz','lab','clients','progress','saved','about','check','library']);
  const studioPage = hash => {
    if (hash === '#today' || hash === '#studio') return 'today';
    if (hash.startsWith('#studio/') && pages.has(hash.slice(8))) return hash.slice(8);
    return null;
  };
  let dialog, frame, child, pending, timer, current = '';
  const isOpen = () => !!(dialog && dialog.hasAttribute('open'));
  const activeSection = () => document.querySelector('.wrap > section:not(.hidden)')?.id;

  // Keep the original five sections in their original order. A real button in
  // the same nav also works when the header is hidden by a quiz or Duo.
  function mountNavigation() {
    const tabs = byId('tabs');
    const launch = document.createElement('button');
    launch.type = 'button';
    launch.id = 'studyOpen';
    launch.textContent = 'Studio';
    launch.setAttribute('aria-label', 'Return to Study Lab');
    launch.onclick = () => open();
    tabs.prepend(launch);
    const icons = {
      studio: 'M3 10 12 3l9 7v10H3z M9 20v-7h6v7',
      dash: 'M3 5h18v16H3z M7 3v4M17 3v4M3 10h18m-13 5 3 3 5-5',
      modules: 'M3 6 9 3l6 3 6-3v15l-6 3-6-3-6 3z M9 3v15M15 6v15',
      study: 'M9 4H5v17h14V4h-4M9 2h6v4H9z M8 13l3 3 5-6',
      analytics: 'M4 20V10m5 10V4m6 16v-7m5 7V7',
      mobile: 'M3 6h3m4 0h11M3 18h11m4 0h3M6 4h4v4H6zM14 16h4v4h-4z'
    };
    const title = byId('appHeader')?.querySelector('h1');
    if (title) title.textContent = 'CFP Study Lab';
    tabs.setAttribute('role', 'navigation');
    tabs.setAttribute('aria-label', 'Course tools');
    tabs.querySelectorAll('.tab,#studyOpen').forEach(tab => {
      const route = tab.dataset.t || 'studio';
      if (route === 'dash') tab.textContent = 'Plan';
      if (route === 'mobile') tab.textContent = 'Settings';
      if (tab !== launch) {
        tab.setAttribute('role', 'button');
        tab.tabIndex = 0;
        tab.addEventListener('keydown', e => {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tab.click(); }
        });
      }
      tab.insertAdjacentHTML('afterbegin', '<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="' + icons[route] + '"/></svg>');
    });
  }

  function flush() {
    try { window.CFPActivity?.flush(); } catch (_) { /* never trap navigation */ }
  }

  // Hinge coordinates reported to the top window are relative to the layout
  // viewport. The child begins inside the safe area, so translate both edges.
  function syncLayout() {
    const dark = root.dataset.theme === 'dark';
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = dark ? '#0b172b' : '#ffffff';
    if (!isOpen() || !child) return;
    const doc = frame.contentDocument.documentElement;
    const rect = frame.getBoundingClientRect();
    const pose = root.dataset.duoPose || 'off';
    doc.classList.toggle('dark', dark);
    ['duo-big', 'pf-side-status'].forEach(c => doc.classList.toggle(c, root.classList.contains(c)));
    doc.style.setProperty('--duo-r', root.style.getPropertyValue('--duo-r') || '0px');
    for (const edge of ['left', 'right', 'top', 'bottom']) {
      const key = '--fold-' + edge;
      const val = parseFloat(root.style.getPropertyValue(key));
      if (Number.isFinite(val)) {
        doc.style.setProperty(key, val - (edge === 'left' || edge === 'right' ? rect.left : rect.top) + 'px');
      } else doc.style.removeProperty(key);
    }
    doc.dataset.pose = pose;
    for (const button of doc.querySelectorAll('.fold')) {
      const label = pose === 'off' ? (innerWidth > innerHeight ? 'Book' : 'Split') : 'Full view';
      const span = button.querySelector('span');
      if (span) span.textContent = pose === 'off' ? 'Full › ' + label : label;
      button.setAttribute('aria-label', 'Switch to ' + label);
      button.title = 'Switch to ' + label;
    }
  }

  function remember(route, replace = false) {
    // Keep the fresh launch URL clean. Back can return to it using history.state.
    if (route !== 'native' && !pages.has(route) && route !== '') return;
    const hash = route === 'native' ? '#library' : route ? '#studio/' + route : '';
    try {
      history[replace ? 'replaceState' : 'pushState']({ cfpSurface: route === 'native' ? 'library' : 'studio' },
        '', location.pathname + location.search + hash);
    } catch (_) { /* file previews and disabled history still work */ }
  }

  function hide() {
    if (!isOpen()) return;
    clearTimeout(timer);
    flush();
    try { child?.hide(); } catch (_) { /* the course remains usable */ }
    dialog.close();
    root.classList.remove('study-open');
    if (!child) { dialog.remove(); dialog = frame = null; }
  }

  function unavailable() {
    hide();
    if (dialog) dialog.remove();
    dialog = frame = child = null;
    if (studioPage(location.hash)) remember('native', true);
    if (typeof toast === 'function') toast('Study Lab could not open. Your course tools are available here.');
  }

  // Never replace a running child on every switch. Preserve the actual document,
  // scroll containers, text selection, drafts, calculators and answers.
  function reveal(first) {
    try {
      syncLayout();
      if (first || (pending && (pending !== current || pending === 'library'))) child.open(pending || '');
      else child.refresh();
      current = child.route?.() || pending || current || 'today';
      dialog.classList.remove('studio-loading');
      frame.focus({ preventScroll: true });
    } catch (_) { unavailable(); }
  }

  function present(route) {
    pending = pages.has(route) ? route : '';
    if (isOpen()) {
      if (child && pending && (current !== pending || pending === 'library' && !frame.contentDocument.querySelector('dialog[open]'))) reveal(false);
      return;
    }
    if (root.classList.contains('cs-open')) {
      window.CFPSearch?.close();
      // A failed save intentionally leaves search open with its draft.
      if (root.classList.contains('cs-open')) return;
    }
    if (byId('cfpTkModal')?.style.display === 'flex') byId('cfpTkClose').click();
    flush();
    if (typeof ttsStop === 'function') ttsStop();
    if (!dialog) {
      // A partially updated offline shell must not cover the usable app with
      // an unstyled frame. Both stylesheets have a stable color token.
      if (!getComputedStyle(root).getPropertyValue('--strong')) return unavailable();
      dialog = document.createElement('dialog');
      dialog.id = 'studySurface';
      dialog.className = 'studio-loading';
      dialog.setAttribute('aria-label', 'CFP Study Lab');
      dialog.innerHTML = '<div id="studyWait"><b>CFP Study Lab</b><button type="button">Open course tools</button></div>';
      dialog.querySelector('button').onclick = () => native();
      dialog.addEventListener('cancel', e => { e.preventDefault(); native(); });
      document.body.appendChild(dialog);
    }
    root.classList.add('study-open');
    dialog.showModal();
    if (child) return reveal(false);

    frame = document.createElement('iframe');
    frame.id = 'studyStudio';
    frame.name = 'cfp-studio';
    frame.title = 'Study Lab';
    frame.onload = function () {
      if (frame !== this || !isOpen()) return;
      clearTimeout(timer);
      try {
        child = frame.contentWindow.Studio;
        const surfaceStyle = frame.contentWindow.getComputedStyle(frame.contentDocument.documentElement);
        if (typeof child?.open !== 'function' || !surfaceStyle.getPropertyValue('--ink')) return unavailable();
        reveal(true);
      } catch (_) { unavailable(); }
    };
    frame.onerror = function () { if (frame === this) unavailable(); };
    // Don't let a blocked or unavailable asset prevent access to native study.
    timer = setTimeout(unavailable, 10000);
    frame.src = 'study-studio.html';
    dialog.appendChild(frame);
  }

  function open(route) {
    if (!isOpen() || (route && route !== current)) remember(route || current || 'today');
    present(route);
  }

  function native(name, param) {
    // Leave the studio entry intact for Back from the separate reader.
    const reading = name === 'read';
    const previousHash = location.hash;
    if (!reading) hide();
    let ok = !name;
    try { if (name) ok = !!window.StudyMetrics?.action(name, param); }
    catch (_) { ok = false; }
    if (reading && ok) return true;
    if (ok && name === 'sheet' && byId('cheatWrap')?.classList.contains('lessonMode')) {
      byId('cheatWrap').addEventListener('lessonClosed', () => present('map'), { once:true });
      return true;
    }
    if (reading) hide();
    if (ok && name && !['search','saved','resume'].includes(name)) {
      window.scrollTo(0, 0);
      const pane = document.querySelector('.wrap');
      if (pane) pane.scrollTop = 0;
      if (byId('duoL')) byId('duoL').scrollTop = 0;
    }
    // Coach manages #coach itself. Do not issue a second resume on hashchange.
    if (location.hash === previousHash && location.hash !== '#library') remember('native');
    if (!ok && typeof toast === 'function') toast('Open this activity from the course tools.');
    return ok;
  }

  function changed(route) {
    if (!isOpen() || !child || !pages.has(route) || route === current) return;
    current = route;
    remember(route);
  }

  function followLocation() {
    const hash = location.hash;
    const route = studioPage(hash);
    if (route || (!hash && history.state?.cfpSurface === 'studio')) {
      present(route || 'today');
      return;
    }
    hide();
    // #m/… and #modules are handled by the original reader-return hooks.
    if (/^#(study|analytics|mobile|dash)$/.test(hash)) go(hash.slice(1));
  }

  // Keep each native selector, its change handlers and its current choice.
  // The learner sees only the controls used by the selected activity.
  function labelSetup() {
    const setup = byId('studySetup'), mode = byId('studyMode');
    if (!setup || !mode) return;
    const row = mode.parentElement;
    row.classList.add('activityFields');
    const heading = document.createElement('h2');
    heading.textContent = 'Set up practice';
    setup.prepend(heading);
    const fields = [
      ['studyMode', 'Activity'], ['studyModule', 'Course'], ['studyModuleNum', 'Module'],
      ['studySession', 'Which cards'], ['studyTier', 'Exam priority']
    ];
    for (const [id, title] of fields) {
      const el = byId(id);
      if (!el) continue;
      const label = document.createElement('label');
      label.htmlFor = id;
      label.textContent = title;
      label.append(el);
      row.append(label);
    }
    const note = document.createElement('p');
    note.className = 'activityNote';
    row.append(note);
    function update() {
      const flash = ['flash','hard'].includes(mode.value);
      const form = mode.value === 'fp513a' || mode.value === 'fp513b';
      const global = typeof GLOBAL_MODES !== 'undefined' && !!GLOBAL_MODES[mode.value];
      for (const id of ['studyModule','studyModuleNum','studySession','studyTier']) {
        const label = byId(id)?.closest('label');
        if (label) label.hidden = id === 'studySession' || id === 'studyTier' ? !flash : (global || form);
      }
      note.hidden = !form && !global;
      note.textContent = form ? 'Select form A or B under Activity. These are app practice forms, separate from Kaplan results.'
        : 'This activity draws from all courses.';
    }
    mode.addEventListener('change', update);
    // Some original launchers set the value directly before showing Filters.
    byId('studyBar')?.addEventListener('click', update);
    byId('tabs')?.addEventListener('click', update);
    update();
  }

  function start() {
    mountNavigation();
    labelSetup();
    syncLayout();
    new MutationObserver(syncLayout).observe(root, { attributes: true, attributeFilter: ['class','style','data-theme','data-duo-pose'] });
    addEventListener('resize', syncLayout);
    addEventListener('pageshow', syncLayout);
    addEventListener('popstate', followLocation);
    addEventListener('hashchange', followLocation);
    // Preserve saved-question launches and automatic return from a search
    // result. Search consumes its hash at DOMContentLoaded before this handler.
    if (root.classList.contains('cs-open')) return;
    const hash = location.hash || initialHash;
    const requested = studioPage(hash);
    if (requested) return present(requested);
    if (hash) {
      if (/^#(study|analytics|mobile|dash)$/.test(hash)) go(hash.slice(1));
      return;
    }
    if (activeSection() !== 'dash') return;
    // Restore a real in-flight session without creating a new one or changing
    // its saved length, step, answer, pause flag, clock or course.
    const a = typeof S !== 'undefined' && S.coach?.active;
    if (a && !a.paused && a.steps?.[a.index] && window.CFPCoach) {
      go('coach');
      CFPCoach.render();
      return;
    }
    remember('', true);
    present('');
  }

  window.StudyShell = {
    open, native, changed, isOpen,
    toggleDuo() { byId('duoBtn')?.click(); syncLayout(); },
    toggleTheme() { byId('cfpTkTheme')?.click(); syncLayout(); },
    settings() { native(); byId('cfpTkBtn')?.click(); }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
