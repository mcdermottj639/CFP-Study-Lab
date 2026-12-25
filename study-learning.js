/* Interactive Reader and module references. All practice here is local to the
 * open lesson. No score, question, progress record or sync state is written. */
(() => {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const state = { y: 5.5, shock: 100, recall: -1 };
  const money = (v) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(v);
  const sign = (v, d) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(d);
  const svg = (w, h, label, body) =>
    `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">${body}</svg>`;
  const xseries = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
  function bond(y) {
    // Discount 30 semiannual $20 coupons and the $1,000 principal.
    // Time weights in years give Macaulay duration before adjustment.
    let pv = 0,
      time = 0,
      coupons = 0;
    for (let i = 1; i <= 30; i++) {
      let f = (20 + (i === 30 ? 1000 : 0)) / (1 + y / 200) ** i;
      coupons += 20 / (1 + y / 200) ** i;
      pv += f;
      time += (i * f) / 2;
    }
    return { pv, coupons, d: time / pv, mod: time / pv / (1 + y / 200) };
  }
  function curve(y) {
    const w = 562,
      x = (v) => 60 + ((v - 2) / 6) * 464,
      Y = (p) => 16 + (1300 - p) * 0.239,
      pt = x(y),
      py = Y(bond(y).pv);
    let path = xseries(121, (i) => `${i ? 'L' : 'M'}${x(2 + i / 20)},${Y(bond(2 + i / 20).pv)}`);
    return svg(
      w,
      235,
      'Bond price falls as yield rises. The price reaches par at a four percent yield.',
      `<defs><linearGradient id="pale" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#8fa4ff" stop-opacity=".52"/><stop offset="1" stop-color="#e5e4ff" stop-opacity=".05"/></linearGradient></defs>
 ${[1200, 1000, 800, 600].map((v) => `<path d="M56 ${Y(v)} H535" stroke="${v == 1000 ? '#5959aa' : '#d8dfeb'}" stroke-dasharray="4 4"/><text x="47" text-anchor="end" y="${Y(v) + 5}" fill="#465170" font-size="14">$${v.toLocaleString('en-US')}</text>`).join('')}
 <path d="${path}V195H60Z" fill="url(#pale)"/><path d="${path}" fill="none" stroke="#4945ca" stroke-width="4.5" stroke-linecap="round"/>
 ${xseries(7, (i) => `<text x="${x(2 + i)}" y="218" text-anchor="middle" font-size="15" fill="#43516e">${i + 2}%</text>`)}
 <circle cx="${x(4)}" cy="${Y(1000)}" r="5" stroke="white" stroke-width="2.5" fill="#03a389"/>
 <text x="535" y="${Y(1000) - 9}" text-anchor="end" fill="#127864" font-size="13" font-weight="700">PAR · $1,000</text>
 <path d="M${pt} ${py}V195" stroke="#544ec9" stroke-width="1.6" stroke-dasharray="5 4"/>
 <circle cx="${pt}" cy="${py}" r="16" fill="#6462fa" opacity=".17"/><circle cx="${pt}" cy="${py}" r="8" fill="#4a45c7" stroke="white" stroke-width="3"/>
 <g transform="translate(${pt > 392 ? pt - 127 : pt + 16},${py - 17})"><rect width="113" height="34" rx="8" fill="#242859"/><text y="22.5" x="56" text-anchor="middle" font-size="16" fill="#fff" font-weight="700">${money(bond(y).pv)}</text></g>`,
    );
  }
  function readGraph() {
    const y = state.y,
      { pv, coupons } = bond(y),
      premium = y < 4,
      par = y === 4;
    return `<div class="experiment"><div class="curve"><div class="between"><h2>Price vs. yield</h2><span class="tag">15 years · 4% coupon</span></div>${curve(y)}</div>
 <div class="price" aria-live="polite" aria-atomic="true"><div class="label">Bond price today</div><div class="number">${money(pv)}</div><b class="delta">${par ? 'At par' : money(Math.abs(1000 - pv)) + (premium ? ' above par' : ' below par')}</b>
 <div class="composition" style="--pc:${(100 * coupons) / pv}%"></div><div class="between small"><span>Coupons today</span><b>${money(coupons)}</b></div><div class="between small"><span>Principal today</span><b>${money(pv - coupons)}</b></div>
 <p>${par ? 'A 4% coupon matches the market yield. Buyers pay face value.' : premium ? 'The fixed coupon pays more than the market requires. Buyers pay a premium.' : 'A comparable new bond at par pays more. A lower price lets the same $20 payments match the new yield.'}</p></div></div>`;
  }
  function reader() {
    return `<div class="page"><div class="title"><div><div class="label accent">Module 4 &nbsp; / &nbsp; 4.1.1 &nbsp; · &nbsp; pp. 127–130</div><h2 class="lessonName">Why do bond prices fall?</h2></div><button class="cta soft" data-sheet="4">Open cheat sheet</button></div>
 <div class="top stack"><p class="reading">A $1,000 bond pays <b>$20 every six months</b> for 15 years, plus $1,000 at maturity. The <button class="key" aria-expanded="${!!state.define}" data-toggle-word>market yield</button> changes their value today. Assume no default or early redemption.</p>
 ${state.define ? '<div class="idea"><strong>Market yield</strong><p>The annualized return buyers require for a bond with comparable risk and maturity. The coupon sets the cash payment. The yield determines the price a buyer pays for it.</p></div>' : ''}
 <div class="tile readerlab"><div id="reactive">${readGraph()}</div>
 <div class="sliderbox"><label for="yield"><strong>Market yield</strong> <b aria-live="polite" id="yieldval" class="accent">${state.y.toFixed(2)}%</b></label><input type="range" min="2" max="8" step=".25" id="yield" value="${state.y}"><button class="cta soft" data-y="4">Try par</button><button class="cta reset" data-y="5.5">Reset</button></div></div></div>
 <div class="low stack"><section class="flow tile"><div class="between flexwrap"><h2>What stays fixed</h2><span class="muted small">30 coupons + principal &nbsp; · &nbsp; $1,600 total</span></div>
 <div class="timeline">${xseries(30, (i) => `<i class="${i === 29 ? 'last' : ''}"></i>`)}</div><div class="between small"><b>6 mo · $20</b><span>Year 5</span><span>Year 10</span><b>Year 15 · $1,020</b></div></section>
 <details class="tile recall"><summary>Keep reading &nbsp; · &nbsp; Price, income and yield</summary><p class="reading">The coupon tells you what the issuer pays. For an investor buying today, the purchase price determines how much income each invested dollar earns.</p><div class="vocab">
 <div><strong>Coupon rate · 4%</strong><p>$40 of annual income divided by the original $1,000 face value.</p></div>
 <div><strong id="current">Current yield · ${(4000 / bond(state.y).pv).toFixed(2)}%</strong><p>$40 divided by the price you pay today. This leaves out the change in price by maturity.</p></div>
 <div><strong>Yield to maturity</strong><p>The annualized discount rate that equates today’s price to all promised coupons and principal.</p></div>
 <div><strong>Yield to call</strong><p>Use the call date and call price if the issuer can repay the bond early. This example assumes no call.</p></div></div></details>
 <div class="between flexwrap separator"><button class="accent" data-toggle-client aria-expanded="${!!state.teach}">${state.teach ? 'Hide' : 'Show'} client explanation</button><button class="cta" data-sheet="4">Practice duration</button></div>
 ${state.teach ? '<p class="reading">“Think of two bonds with the same risk and maturity. If the new one pays more, buyers will want a discount on the older one. Its promised payments haven’t changed.”</p>' : ''}</div></div>`;
  }
  function moveYield(el) {
    state.y = Number(el.value);
    state.recall = -1;
    $('#reactive').innerHTML = readGraph();
    $('#yieldval').textContent = state.y.toFixed(2) + '%';
    $('#current').textContent = 'Current yield · ' + (4000 / bond(state.y).pv).toFixed(2) + '%';
  }
  function cheat() {
    const { pv, d, mod } = bond(state.y),
      s = state.shock,
      exact = bond(state.y + s / 100).pv,
      est = pv * (1 - (mod * s) / 10000),
      diff = exact - est,
      q = state.recall;
    const fmt = (v) => `${v.toFixed(2)}%`,
      num = (v) => v.toFixed(2);
    return `<div class="page"><div class="title"><div><div class="label accent">Module 4 &nbsp; / &nbsp; 4.1.2 &nbsp; · &nbsp; pp. 131–137</div><h2 class="lessonName">Estimate a bond’s price change</h2></div><button class="cta soft" data-read="4">Back to reader</button></div>
 <div class="top stack"><div class="between flexwrap"><span>15 years · 4% coupon, paid twice a year &nbsp; <b>${money(pv)}</b> at <b>${fmt(state.y)}</b> yield</span><div class="seg">${[-100, -50, 50, 100].map((t) => `<button aria-pressed="${t == s}" data-shock="${t}">${sign(t, 0)} bp</button>`).join('')}</div></div>
 <div class="formula"><div><div class="label">Modified duration</div><b>${num(d)} ÷ ${+(1 + state.y / 200).toFixed(5)}</b><p>${num(mod)} years</p></div><div><div class="label">Yield change</div><b>${fmt(state.y)} to ${fmt(state.y + s / 100)}</b><p>${sign(s / 10000, 4)}</p></div><div><div class="label">Estimated price move</div><b>−${num(mod)} × (${sign(s / 10000, 4)})</b><p>${sign((-mod * s) / 100, 2)}%</p></div></div>
 <section class="tile precision"><div class="between flexwrap"><h2>How close is the shortcut?</h2><b class="tag">${money(Math.abs(Math.round(exact * 100) - Math.round(est * 100)) / 100)} ${diff > 0 ? 'below' : 'above'} exact</b></div>${[
   ['Starting price', pv, '#8798bd'],
   ['Duration estimate', est, '#6255d8'],
   ['Exact repricing', exact, '#138e80'],
 ]
   .map(
     ([k, n, c]) =>
       `<div class="pbar"><span>${k}</span><div><i style="width:${(95 * n) / Math.max(pv, est, exact)}%;background:${c}"></i></div><strong>${money(n)}</strong></div>`,
   )
   .join(
     '',
   )}<p class="small muted">Duration draws a straight line. This bond’s price curve bends upward, so the shortcut ${s > 0 ? 'overstates the loss' : 'understates the gain'}. The gap compares the displayed prices.</p></section></div>
 <div class="low stack"><section class="test" aria-live="polite"><div><div class="label accent">Exam check</div><h2>Which rate belongs in the denominator?</h2><p class="small muted">Macaulay duration ÷ (1 + periodic yield)</p></div><div class="seg">${['4% coupon', 'Annual yield', 'Yield ÷ 2'].map((a, i) => `<button aria-pressed="${q == i}" data-recall="${i}">${a}</button>`).join('')}</div>
 ${q >= 0 ? `<b class="${q === 2 ? 'up' : 'down'}">${q === 2 ? 'Correct.' : q === 0 ? 'Coupon sets the payment.' : 'This bond pays twice a year.'} Divide ${fmt(state.y)} by two to get the periodic yield of ${+(state.y / 2).toFixed(3)}%.</b>` : ''}</section>
 <details class="tile recall"><summary>Calculator steps and common traps</summary><p>Set two payments per year. Enter N = 30, I/YR = ${fmt(state.y + s / 100)}, PMT = $20 and FV = $1,000. Solve for PV. Its magnitude is ${money(exact)}.</p><p>100 basis points equals 1 percentage point. Multiply modified duration by the change as a decimal. Only convert Macaulay duration once.</p></details>
</div></div>`;
  }

  // Reader controls live outside authored headers and text so bookmarks,
  // the search index, narration and per-section anchors keep their identity.
  const tabs = {
    FP511: 'planning psychology statements tvm conduct economy education casestudy',
    FP512: 'principles property life annuities health disability group business',
    FP513: 'markets debt equity valuation alternatives risk returns portfolio case',
  };
  function gotoSheet(course, mod, tab) {
    const scroll = $('#rdrWrap');
    const pointer = {
      tab,
      y: state.y,
      top: scroll.scrollTop,
      page: scrollY,
      word: state.define,
      client: state.teach,
      vocab: !!$('#bondReader details[open]'),
    };
    try {
      history.replaceState({ ...history.state, lesson: pointer }, '', location.href);
    } catch (_) {}
    location.href = '../index.html#sheet/' + course + '/' + mod + '/' + state.y;
  }
  function yieldValue(y) {
    y = Number(y);
    return y >= 2 && y <= 8 && Number.isInteger(y * 4) ? y : 5.5;
  }
  function initReader(course) {
    document.documentElement.classList.add('learningReader');
    const prior = history.state?.lesson;
    if (prior) {
      state.y = yieldValue(prior.y);
      state.define = !!prior.word;
      state.teach = !!prior.client;
    }
    const first = document.getElementById('lo-4.1.1');
    if (course === 'FP513' && first) {
      const lab = document.createElement('section');
      lab.className = 'learn';
      lab.id = 'bondReader';
      lab.setAttribute('aria-label', 'Interactive bond pricing');
      first.prepend(lab);
      const paint = () => (lab.innerHTML = '<div class="reader">' + reader() + '</div>');
      paint();
      if (prior?.vocab) lab.querySelector('details').open = true;
      lab.addEventListener('input', (e) => {
        if (e.target.id === 'yield') moveYield(e.target);
      });
      lab.addEventListener('click', (e) => {
        const b = e.target.closest('button');
        if (!b) return;
        if (b.dataset.y) {
          const range = lab.querySelector('#yield');
          range.value = b.dataset.y;
          moveYield(range);
        }
        const client = b.matches('[data-toggle-client]');
        if (client || b.matches('[data-toggle-word]')) {
          const expanded = lab.querySelector('details').open;
          const k = client ? 'teach' : 'define';
          state[k] = !state[k];
          paint();
          lab.querySelector('details').open = expanded;
          lab
            .querySelector(client ? '[data-toggle-client]' : '[data-toggle-word]')
            .focus({ preventScroll: true });
        }
      });
    }

    const root = $('#rdrWrap');
    // Fit complete labels around the active tab. The picker keeps all chapters
    // available on narrower canvases. Book keeps its existing wrapped index.
    const rail = root.querySelector('.tab-nav');
    const chapters = [...rail.querySelectorAll('.tab-btn')];
    const picker = document.createElement('select');
    picker.className = 'chapterPicker';
    picker.setAttribute('aria-label', 'All reader chapters');
    picker.add(new Option('All chapters', ''));
    chapters.forEach((b, i) => picker.add(new Option(b.textContent.trim(), String(i))));
    picker.onchange = () => {
      if (!picker.value) return;
      const b = chapters[Number(picker.value)];
      b.click();
      picker.selectedIndex = 0;
      fitRail();
      b.focus({ preventScroll: true });
      scrollTo(0, 0);
    };
    rail.append(picker);
    function fitRail() {
      if (!rail.clientWidth) return;
      const current = Math.max(
        0,
        chapters.findIndex((b) => b.classList.contains('active')),
      );
      chapters.forEach((b) => b.classList.remove('extraChapter'));
      const width = chapters.map((b) => b.offsetWidth + 4);
      let room = rail.clientWidth - picker.offsetWidth - 30 - width[current];
      const visible = new Set([current]);
      for (let i = 1; i < chapters.length; i++) {
        for (const j of [current - i, current + i]) {
          if (j >= 0 && j < chapters.length && visible.has(j + Math.sign(current - j)) && width[j] <= room) {
            visible.add(j);
            room -= width[j];
          }
        }
      }
      chapters.forEach((b, i) => b.classList.toggle('extraChapter', !visible.has(i)));
      rail.scrollLeft = 0;
    }
    fitRail();
    if (window.ResizeObserver) new ResizeObserver(fitRail).observe(rail);
    else addEventListener('resize', fitRail);
    const tabChanges = new MutationObserver(fitRail);
    root
      .querySelectorAll('.section-panel,.panel')
      .forEach((panel) => tabChanges.observe(panel, { attributes: true, attributeFilter: ['class'] }));

    for (const panel of root.querySelectorAll('.section-panel,.panel')) {
      const tab = panel.id.replace(/^(tab|panel)-/, '');
      const mod = tabs[course].split(' ').indexOf(tab) + 1;
      const cards = [...panel.querySelectorAll('.section-card,.card')].filter((c) =>
        c.querySelector('.collapsible-header h3,.ch h3'),
      );
      if (!cards.length) continue;
      const bar = document.createElement('div');
      bar.className = 'learn lessonNav';
      const label = document.createElement('label');
      label.textContent = mod ? course + ' · Module ' + mod : course;
      const select = document.createElement('select');
      select.setAttribute('aria-label', 'Jump to section');
      select.add(new Option('Contents · ' + cards.length + ' sections', ''));
      for (const [i, card] of cards.entries()) {
        const title = card.querySelector('.collapsible-header h3,.ch h3').textContent.trim();
        select.add(new Option(i + 1 + '  ' + title, String(i)));
      }
      select.onchange = () => {
        if (!select.value) return;
        const c = cards[Number(select.value)];
        const h = c.querySelector('.collapsible-header,.ch');
        if (h.nextElementSibling?.matches('.collapsed,.closed,.shut')) h.click();
        c.tabIndex = -1;
        c.focus({ preventScroll: true });
        c.scrollIntoView({ block: 'start' });
        select.selectedIndex = 0;
      };
      label.append(select);
      bar.append(label);
      const sheetButton = () => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'cta soft';
        b.textContent = 'Cheat sheet';
        b.dataset.sheet = mod;
        return b;
      };
      if (mod && !(course === 'FP513' && mod === 4)) bar.append(sheetButton());
      panel.prepend(bar);
      for (const [i, card] of cards.entries()) {
        const foot = document.createElement('div');
        foot.className = 'learn lessonFoot';
        const progress = document.createElement('span');
        progress.textContent = 'Section ' + (i + 1) + ' of ' + cards.length;
        foot.append(progress);
        if (mod) foot.append(sheetButton());
        const next = document.createElement('button');
        next.type = 'button';
        next.textContent = i + 1 < cards.length ? 'Next section ↓' : 'Contents ↑';
        next.onclick = () => {
          if (i + 1 === cards.length) {
            bar.scrollIntoView({ block: 'start' });
            select.focus({ preventScroll: true });
          } else {
            select.value = String(i + 1);
            select.onchange();
          }
        };
        foot.append(next);
        card.append(foot);
      }
      panel.addEventListener('click', (e) => {
        const b = e.target.closest('[data-sheet]');
        if (b && mod) gotoSheet(course, mod, tab);
      });
    }
    if (prior) {
      // Reading positions are per history entry, including duplicate LO numbers.
      const btn = [...root.querySelectorAll('.tab-btn')].find((b) => b.dataset.tab === prior.tab);
      const restore = () => {
        root.scrollTop = prior.top;
        scrollTo(0, prior.page);
      };
      // The original reader can still be finishing an anchor animation.
      // Restore the prior tab after its own load listener and align the viewport.
      const settle = () => {
        if (btn && !btn.classList.contains('active')) btn.click();
        requestAnimationFrame(restore);
      };
      if (document.readyState === 'complete') settle();
      else addEventListener('load', settle, { once: true });
      try {
        const next = { ...history.state };
        delete next.lesson;
        history.replaceState(next, '', location.href);
      } catch (_) {}
    }
  }

  function moduleReference(course, mod, wrap, fromReader) {
    const printed = wrap.querySelector('#cheatPrint');
    const panel = document.createElement('div');
    const bondModule = course === 'FP513' && mod === 4;
    panel.className = 'learn lessonSheet';
    const title = printed.querySelector('.ck-top h1').textContent;
    const meta = printed.querySelector('.ck-meta').textContent;
    const groups = [
      ['Formulas', '.ck-pill'],
      ['Rules', '.ck-know li'],
      ['Traps', '.ck-traps li'],
      ['Exam tips', '.ck-tips li'],
      ['Terms', '.ck-trow'],
    ]
      .map(([label, selector]) => ({
        label,
        rows: [...printed.querySelectorAll(selector)].map((n) => ({
          element: n,
          text: n.textContent.toLowerCase(),
        })),
      }))
      .filter((g) => g.rows.length);
    const total = groups.reduce((n, g) => n + g.rows.length, 0);
    panel.innerHTML =
      '<div class="sheet2"></div>' +
      '<div class="reference">' +
      '<div class="label accent"></div><div class="between flexwrap"><h2 class="lessonName"></h2>' +
      (bondModule ? '' : '<button class="cta soft" data-read>Open reader</button>') +
      '</div>' +
      '<label class="lookup">Find a rule, formula or term<input type="search" placeholder="Search this module" autocomplete="off"></label>' +
      '<div class="seg refTabs" aria-label="Filter module notes"></div>' +
      '<div class="between flexwrap"><p class="matchCount" role="status"></p><button class="showAll">Reveal answers</button></div>' +
      '<div class="libraryRows"></div></div>';
    panel.querySelector('.reference .lessonName').textContent = title;
    panel.querySelector('.reference .label').textContent = meta;
    if (bondModule) {
      const model = panel.querySelector('.sheet2');
      const paint = () => {
        const open = model.querySelector('details')?.open;
        model.innerHTML = cheat();
        if (open) model.querySelector('details').open = true;
        if (!fromReader) model.querySelector('[data-read]').textContent = 'Open reader';
      };
      paint();
      model.onclick = (e) => {
        const b = e.target.closest('[data-shock],[data-recall]');
        if (!b) return;
        const k = b.hasAttribute('data-shock') ? 'shock' : 'recall';
        state[k] = Number(b.dataset[k]);
        if (k === 'shock') state.recall = -1;
        paint();
        model.querySelector('[data-' + k + '="' + state[k] + '"]').focus({ preventScroll: true });
      };
    }
    if (fromReader) panel.querySelector('[data-read]').textContent = 'Back to reader';
    panel.addEventListener('click', (e) => {
      if (!e.target.closest('[data-read]')) return;
      if (fromReader) return closeCheatSheet();
      openReaderTab(course, mod);
    });
    const results = panel.querySelector('.libraryRows');
    const input = panel.querySelector('input[type=search]');
    const reveal = panel.querySelector('.showAll');
    let active = 'All',
      show = false;
    function render() {
      results.replaceChildren();
      const query = input.value.trim().toLowerCase().split(/\s+/);
      let matches = 0;
      for (const { label, rows } of groups) {
        if (active !== 'All' && active !== label) continue;
        const pool = rows.filter((r) => query.every((q) => r.text.includes(q)));
        if (!pool.length) continue;
        matches += pool.length;
        const head = document.createElement('h3');
        head.textContent = label + ' · ' + pool.length;
        const grid = document.createElement('div');
        grid.className = 'referenceGrid ' + (label === 'Traps' ? 'trapGrid' : '');
        for (const { element } of pool) {
          // Reuse the existing print renderer's course-authored markup only.
          const card = document.createElement(label === 'Terms' ? 'details' : 'div');
          card.className = 'fact';
          if (label === 'Terms') {
            const copy = element.cloneNode(true);
            const summary = document.createElement('summary');
            const front = copy.querySelector('b');
            if (front) {
              summary.append(front);
              copy.firstChild.textContent = copy.firstChild.textContent.replace(/^\s*—\s*/, '');
            } else summary.textContent = 'Show term';
            const answer = document.createElement('p');
            answer.append(...copy.childNodes);
            card.append(summary, answer);
            card.open = show || !!input.value.trim();
          } else card.innerHTML = element.innerHTML;
          grid.append(card);
        }
        results.append(head, grid);
      }
      panel.querySelector('.matchCount').textContent = matches
        ? matches + ' of ' + total + ' study items'
        : 'No matches. Try a shorter phrase or choose All.';
      reveal.hidden = !results.querySelector('details');
      reveal.textContent = show || !!input.value.trim() ? 'Hide answers' : 'Reveal answers';
      panel
        .querySelectorAll('.refTabs button')
        .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.label === active)));
    }
    for (const [name, num] of [['All', total], ...groups.map((g) => [g.label, g.rows.length])]) {
      const b = document.createElement('button');
      b.textContent = name + ' ' + num;
      b.dataset.label = name;
      b.onclick = () => {
        active = name;
        render();
      };
      panel.querySelector('.refTabs').append(b);
    }
    input.oninput = render;
    reveal.onclick = () => {
      show = reveal.textContent === 'Reveal answers';
      results.querySelectorAll('details').forEach((d) => (d.open = show));
      reveal.textContent = show ? 'Hide answers' : 'Reveal answers';
    };
    render();
    printed.before(panel);
    wrap.classList.add('lessonMode');
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    wrap.setAttribute('aria-label', title);
    const close = wrap.querySelector('.cheatTools button:last-child');
    if (fromReader) close.textContent = '‹ Reader';
    close.focus({ preventScroll: true });
  }

  function installSheets() {
    const open = window.openCheatSheet,
      close = window.closeCheatSheet;
    if (!open || !close) return;
    let backToReader = false,
      opener,
      openedAt = null,
      dimmed = [];
    window.openCheatSheet = function (course, mod, fromReader = false) {
      opener = document.activeElement;
      open(course, mod);
      const wrap = $('#cheatWrap');
      backToReader = fromReader;
      openedAt = fromReader ? null : { state: history.state, href: location.href };
      state.shock = 100;
      state.recall = -1;
      if (!fromReader) state.y = 5.5;
      moduleReference(course, Number(mod), wrap, fromReader);
      dimmed = [...document.body.children].filter(
        (n) => n !== wrap && !n.inert && !n.matches('script,link,style'),
      );
      dimmed.forEach((n) => (n.inert = true));
      // The Studio frame takes the keyboard back after the tap that opened this sheet, so Escape
      // went nowhere. Give Close the focus again once that tap is over.
      setTimeout(() => {
        if (wrap.classList.contains('lessonMode') && !wrap.contains(document.activeElement))
          wrap.querySelector('.cheatTools button:last-child')?.focus({ preventScroll: true });
      }, 0);
    };
    window.closeCheatSheet = function () {
      const wrap = $('#cheatWrap');
      if (!wrap?.classList.contains('lessonMode')) return close();
      close();
      openedAt = null;
      dimmed.forEach((n) => (n.inert = false));
      dimmed = [];
      wrap.classList.remove('lessonMode');
      for (const attr of ['role', 'aria-modal', 'aria-label']) wrap.removeAttribute(attr);
      wrap.querySelector('.lessonSheet')?.remove();
      if (backToReader) {
        backToReader = false;
        if (history.length > 1 && document.referrer.startsWith(new URL('./apps/', location.href).href))
          return history.back();
        const m = location.hash.match(/^#sheet\/(FP51[123])\/(\d+)/);
        if (m) return openReaderTab(m[1], Number(m[2]));
      }
      if (opener?.isConnected) opener.focus({ preventScroll: true });
      wrap.dispatchEvent(new Event('lessonClosed'));
    };
    // Back closes an open sheet and stays where it was opened. Everything under a sheet is
    // inert, so letting Back move the app instead left Today on screen with every tap dead.
    addEventListener('popstate', (e) => {
      if (!openedAt || !$('#cheatWrap.lessonMode')) return;
      e.stopImmediatePropagation();
      try {
        history.pushState(openedAt.state, '', openedAt.href);
      } catch (_) {}
      window.closeCheatSheet();
    });
    document.addEventListener(
      'keydown',
      (e) => {
        if (!$('#cheatWrap.lessonMode')) return;
        if (e.key === 'Escape') {
          e.preventDefault();
          closeCheatSheet();
        }
        e.stopPropagation();
      },
      true,
    );
    const m = location.hash.match(/^#sheet\/(FP51[123])\/([1-9])\/([\d.]+)$/);
    if (m && window.TAB_MAP?.[m[1]]?.[m[2]]) {
      state.y = yieldValue(m[3]);
      window.openCheatSheet(m[1], Number(m[2]), true);
    }
  }
  const course = location.pathname.match(/\/(fp51[123])-reading\.html$/i)?.[1].toUpperCase();
  if (course && $('#rdrWrap')) initReader(course);
  else if ($('#tabs')) installSheets();
})();
