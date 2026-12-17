// Optional local browser release checks. Run from a clean checkout with Playwright installed:
// PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/chromium node tests/studio-browser.cjs
// Optional PLAYWRIGHT_MODULE points to Playwright outside the project.
// Ephemeral profiles only. The origin uses the real Pages subpath, with no external network.
'use strict';
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const { test, before, after } = require('node:test');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const prefix = '/CFP-Study-Lab/';
const mime = {
  '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json',
  '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.woff': 'font/woff',
  '.woff2': 'font/woff2', '.png': 'image/png', '.webp': 'image/webp'
};
let base, browser, disconnected = false;
const server = http.createServer((req, res) => {
  if (disconnected) return req.socket.destroy(); // cached pages must work even without this server
  const name = new URL(req.url, 'http://127.0.0.1').pathname;
  if (name === prefix + 'prime.html') {
    res.setHeader('content-type', 'text/html');
    return res.end('<!doctype html><title>Install worker</title>');
  }
  const file = path.resolve(root, name.slice(prefix.length) || 'index.html');
  if (!name.startsWith(prefix) || !file.startsWith(root + path.sep) ||
      !mime[path.extname(file)] || !fs.statSync(file, { throwIfNoEntry: false })?.isFile()) {
    return res.writeHead(404).end();
  }
  res.setHeader('content-type', mime[path.extname(file)] + '; charset=utf-8');
  res.setHeader('cache-control', 'no-store');
  fs.createReadStream(file).on('error', () => res.destroy()).pipe(res);
});
before(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  base = 'http://127.0.0.1:' + server.address().port + prefix;
  browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
    args: ['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']
  });
});
after(async () => {
  await browser?.close();
  server.closeAllConnections();
  server.close();
});

function check(name, fn, offline = false) {
  test(name, { timeout: 60000 }, async () => {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 }, hasTouch: true,
      serviceWorkers: offline ? 'allow' : 'block', reducedMotion: 'reduce'
    });
    const errors = [];
    try {
      await context.route(/^https?:\/\/(?!127\.0\.0\.1:)/, route => {
        errors.push('unexpected external request');
        return route.abort();
      });
      const page = await context.newPage();
      page.setDefaultTimeout(5500);
      page.on('pageerror', e => errors.push(e.message));
      const app = page.frameLocator('#studyStudio');
      await fn({ context, page, app });
      assert.deepEqual(errors, []);
    } finally {
      disconnected = false;
      await context.close();
    }
  });
}

const wait = locator => locator.waitFor({ state: 'visible' });
const click = (app, name) => app.getByRole('button', { name, exact: true }).click();
const tab = (app, name) => click(app.locator('nav'), name);
const checkAnswer = async (app, choice) => {
  await app.locator('button.choice').nth(choice).click();
  await click(app, 'Certain');
  await click(app, 'Check answer');
};
async function studio(page, app, suffix = '') {
  await page.goto(base + suffix);
  await wait(app.locator('#left h1'));
}
async function pose(page, app, expected) {
  await page.waitForFunction(p => (document.documentElement.dataset.duoPose || 'off') === p, expected);
  await wait(app.locator('html[data-pose="' + expected + '"]'));
}
async function verifyLayout(app) {
  const failures = await app.locator('html').evaluate(root => {
    const rect = id => document.querySelector(id).getBoundingClientRect();
    const left = rect('#left'), right = rect('#right');
    const errors = [];
    if (root.scrollWidth > innerWidth + 1) errors.push('document overflow');
    if (root.dataset.pose === 'book' && right.left - left.right < 23) errors.push('no vertical gutter');
    if (root.dataset.pose === 'seated' && right.top - left.bottom < 23) errors.push('no horizontal gutter');
    for (const el of document.querySelectorAll('nav, article, main, .card, button, input[type=range]')) {
      const box = el.getBoundingClientRect();
      if (!box.width || !box.height) continue;
      const name = el.tagName + '.' + el.className;
      if (el.scrollWidth > el.clientWidth + 2) errors.push(name + ' overflow');
      if (!el.matches('button, input')) continue;
      if (box.height < 43.9 || box.width < 43.9) errors.push(name + ' small target');
      if (root.dataset.pose === 'book' && box.left < right.left - 1 && box.right > left.right + 1)
        errors.push(name + ' crosses hinge');
    }
    return errors;
  });
  assert.deepEqual(failures, []);
}

check('fresh launch • responsive navigation • theme • calculators update together', async ({ page, app }) => {
  await studio(page, app);
  await wait(app.locator('.hero'));
  // No illustrative history should be counted on a new device.
  assert.doesNotMatch(await app.locator('main').innerText(), /13\s*\/\s*48|9\s*\/\s*48|3-day streak|68\s*\/\s*90 min/);
  for (const [width, height] of [[320, 620], [390, 844], [844, 390], [1360, 900]]) {
    await page.setViewportSize({ width, height });
    for (const label of ['Today', 'Course', 'Practice', 'Clients', 'Progress', 'Lab']) {
      await tab(app, label);
      await verifyLayout(app);
    }
  }
  await page.evaluate(() => StudyShell.toggleTheme());
  await wait(app.locator('html.dark'));
  assert.equal(await page.evaluate(() => localStorage.getItem('cfpTheme')), 'dark');
  for (const [name, initial] of [['Bond price', '$914.70'], ['Portfolio risk', '7.21%'], ['After tax', '4.27%']]) {
    await click(app, name);
    await verifyLayout(app);
    assert.ok((await app.locator('#visual').innerText()).includes(initial));
    const current = await app.locator('#numbers').innerText();
    await app.locator('input[type=range]').first().press('End');
    assert.notEqual(await app.locator('#numbers').innerText(), current);
    assert.doesNotMatch(await app.locator('main').innerText(), /NaN|Infinity|undefined/);
    await click(app, 'Reset');
    assert.equal(await app.locator('#numbers').innerText(), current);
  }
  await page.reload();
  await wait(app.locator('html.dark'));
});

check('answer survives fold, rotation and interruption • repair, explain, retest', async ({ context, page, app }) => {
  await studio(page, app, '#studio/quiz');
  await page.evaluate(() => CFPDuo.setMode('auto'));
  await app.locator('.choice').first().click();
  await click(app, 'Certain');
  const cdp = await context.newCDPSession(page);
  for (const [orientation, width, height, offset, expected] of [
    ['vertical', 951, 676, 475, 'book'],
    ['horizontal', 466, 677, 339, 'seated']
  ]) {
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width, height, deviceScaleFactor: 1, mobile: true,
      displayFeature: { orientation, offset, maskLength: 0 }
    });
    await cdp.send('Emulation.setDevicePostureOverride', { posture: { type: 'folded' } });
    await pose(page, app, expected);
    await verifyLayout(app);
    assert.match(await app.locator('.choice.on').innerText(), /\$705\.60/);
  }
  await cdp.send('Emulation.clearDevicePostureOverride');
  await cdp.send('Emulation.clearDeviceMetricsOverride');
  await page.setViewportSize({ width: 390, height: 844 });
  await pose(page, app, 'off');
  await page.reload();
  await wait(app.locator('.choice.on'));
  assert.match(await app.locator('.choice.on').innerText(), /\$705\.60/);
  await click(app, 'Check answer');
  await wait(app.getByText('Trace your answer'));
  assert.match(await app.locator('#right').innerText(), /\$914\.70/);
  await click(app, 'Work through it');
  await click(app, '3%');
  await click(app, 'Practice with new numbers');
  await checkAnswer(app, 1);
  await click(app, 'Explain it to the Ellises');
  assert.match(await app.locator('#right').innerText(), /\$895\.16/);
  const draft = 'The market price can change. When do you need the money?';
  await app.locator('textarea').fill(draft);
  await click(app, 'Compare with a sample');
  assert.equal(await app.locator('textarea').inputValue(), draft);
  await click(app, 'Take the bond retest');
  await checkAnswer(app, 3);
  await wait(app.getByText('Retest passed'));
  await click(app, 'View my results');
  assert.match(await app.locator('main').innerText(), /\$705\.60/);
  // Supplementary practice must never manufacture official attempts or advance the review queue.
  assert.equal(await page.evaluate(() => S.attempts.length), 0);
  assert.equal(await page.evaluate(() => Object.keys(S.coach.reviews).length), 0);
});

check('manual Book • native deep links and return to Studio', async ({ page, app }) => {
  await page.setViewportSize({ width: 960, height: 676 });
  await studio(page, app, '?duo=book');
  await pose(page, app, 'book');
  for (const label of ['Today', 'Course', 'Practice', 'Clients', 'Progress', 'Lab']) {
    await tab(app, label);
    await verifyLayout(app);
  }
  await page.evaluate(() => StudyShell.toggleDuo());
  await pose(page, app, 'off');
  await page.goto(base + 'index.html#m/FP513/4');
  await wait(page.locator('#modhub:not(.hidden)'));
  await page.locator('#studyStudio').waitFor({ state: 'hidden' });
  await page.locator('#studyOpen').click();
  await wait(app.locator('#left h1'));
  await page.evaluate(() => StudyShell.native());
  await wait(page.locator('#modhub:not(.hidden)'));
  await page.locator('#studyStudio').waitFor({ state: 'hidden' });
});

check('native coach • one answered step survives a fresh app open without duplication', async ({ page }) => {
  await page.goto(base + '#coach');
  await page.locator('#coach .c-option').first().click();
  await wait(page.locator('#coach .c-feedback'));
  const evidence = () => page.evaluate(() => ({
    id: S.coach.active?.id, answer: S.coach.active?.steps[0]?.result?.choice,
    attempts: S.attempts.map(a => a.id), due: Object.values(S.coach.reviews).map(x => x.due)
  }));
  const before = await evidence();
  assert.equal(before.answer, 0);
  assert.equal(before.attempts.length, 1);
  assert.equal(before.due.length, 1);
  await page.goto('about:blank');
  await page.goto(base);
  await wait(page.locator('#coach .c-feedback'));
  await page.locator('#studyStudio').waitFor({ state: 'hidden' });
  assert.deepEqual(await evidence(), before);
});

check('service worker • cold offline open, save, reload, reconnect and merge', async ({ page, app, context }) => {
  // Install on an empty page first. A first-install controllerchange must not race this test.
  await page.goto(base + 'prime.html');
  await page.evaluate(async () => {
    await navigator.serviceWorker.register('sw.js');
    await navigator.serviceWorker.ready;
  });
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  const missing = await page.evaluate(async () => {
    const keys = await caches.keys();
    const cache = await caches.open(keys.find(k => k.startsWith('fpsl-core-')));
    const required = ['./', './index.html', './study-studio.html', './study-shell.js',
      './study-shell.css', './study-metrics.js', './cfp-search.js', './coach.js',
      './study-fonts.css', './study-studio.css', './study-data.js',
      './study-studio.js', './study-home.js', './study-session.js', './study-learning.js', './study-learning.css'];
    return (await Promise.all(required.map(async k => (await cache.match(k)) ? null : k))).filter(Boolean);
  });
  assert.deepEqual(missing, []);
  disconnected = true;
  await context.setOffline(true);
  const offline = await page.goto(base);
  assert.ok(offline.fromServiceWorker());
  await wait(app.locator('.hero'));
  await tab(app, 'Practice');
  await checkAnswer(app, 0);
  await wait(app.getByText('Trace your answer'));
  await page.reload();
  await wait(app.getByText('Trace your answer'));
  await page.evaluate(() => StudyShell.native('search'));
  const search = 'duration convexity';
  await page.locator('#csInput').fill(search);
  await page.locator('#csSave').click();
  await page.locator('#csSavedBtn').click();
  assert.ok((await page.locator('#csBody').innerText()).toLowerCase().includes(search));
  await page.locator('#csClose').click();
  await page.evaluate(() => StudyShell.native('practice', '1.1.1'));
  await page.locator('#studyArea .opt').first().click();
  await wait(page.locator('#rev .expl'));
  const history = () => page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem('cfpStudyHome.v1'));
    const rows = s => s.stuckQs.map(q => [q.id, q.ts, q.text]);
    const merged = cfpMergeState(state, state);
    return { current: rows(state), merged: rows(merged), attempts: state.attempts.length,
      mergedAttempts: merged.attempts.length, result: state.attempts[0]?.correct, ts: state.attempts[0]?.ts,
      due: Object.values(state.coach.reviews).map(x => x.due) };
  });
  const saved = await history();
  assert.equal(saved.current.length, 1);
  assert.equal(saved.current[0][2], search);
  assert.deepEqual(saved.merged, saved.current);
  assert.equal(saved.attempts, 1);
  assert.equal(saved.mergedAttempts, 1);
  assert.equal(saved.due.length, 1);
  await page.reload();
  assert.deepEqual(await history(), saved);
  disconnected = false;
  await context.setOffline(false);
  await page.waitForFunction(() => navigator.onLine);
  await page.reload();
  assert.deepEqual(await history(), saved);
  assert.equal(await page.evaluate(() => !!localStorage.getItem('cfp:review-ack:v1')), false);
}, true);

check('interactive weakness evidence opens the matching original question', async ({ page, app }) => {
  await studio(page, app);
  // Keep real bank content inside the test origin. Use a synthetic miss twice on one key.
  await page.evaluate(() => {
    const q = MCQ.find(q => q.m === 'FP513' && q.lo === 'LO 1.1.1' && !q.g);
    for (const ts of [Date.now() - 2000, Date.now() - 1000]) {
      S.attempts.push({ mod: q.m, domain: q.d, topic: q.t, correct: 0, ts, src: 'mcq', questionKey: mcqKey(q) });
      S.misses.push({ mod: q.m, topic: q.t, q: q.q, correct: q.o[q.a], e: q.e, ts });
    }
    save();
  });
  await page.reload();
  const inspect = app.getByRole('button', { name: /Inspect attempts/ });
  await wait(inspect);
  assert.match(await inspect.innerText(), /0\/2/);
  await inspect.click();
  await wait(app.getByText('Practice this concept'));
  await verifyLayout(app);
  const retry = app.locator('#right').getByRole('button', { name: /2 misses.*Retry/ }).first();
  await retry.click();
  const options = page.locator('#studyArea .opt');
  await wait(options.first());
  const correct = await page.evaluate(() => {
    const q = MCQ.find(q => q.m === 'FP513' && q.lo === 'LO 1.1.1' && !q.g);
    const expected = document.createElement('div');
    expected.innerHTML = q.q;
    return document.querySelector('#studyArea h3').textContent === expected.textContent ? q.a : -1;
  });
  assert.ok(correct >= 0, 'same underlying question');
  await options.nth(correct).click();
  await wait(page.locator('#rev .expl'));
  const result = await page.evaluate(() => {
    const m = StudyMetrics.snapshot();
    return [S.attempts.length, S.attempts.at(-1).correct, m.attempted, m.proficient, m.recalled, m.misses];
  });
  assert.deepEqual(result, [3, 1, 1, 0, 0, 2]);
});

check('48 supplemental objectives • save and restore • integrated module', async ({ page, app }) => {
  await studio(page, app, '#studio/map');
  assert.equal(await app.locator('#left .action').count(), 9);
  await app.locator('#left .action').first().click();
  await app.locator('#right .action').first().click();
  await click(app, 'Save');
  await page.reload();
  await wait(app.getByRole('button', { name: 'Saved', exact: true }));
  // Verify every course objective is reachable with an answer, feedback, client wording and source.
  // This exercises rendering and mapping. Formula/content review is a separate check.
  const checks = await app.locator('html').evaluate(() => {
    const ids = course.flatMap(m => m.los).map(o => o.id);
    return ids.map(k => {
      openCheck(k);
      const q = bank[k];
      document.querySelectorAll('button.choice')[q.correct].click();
      document.querySelector('#left .primary').click();
      const explanation = document.getElementById('right');
      const ok = explanation.innerText.includes(q.why) && explanation.innerText.includes(q.say) &&
        explanation.querySelector('a')?.href.startsWith('https://') && document.querySelector('.choice.good');
      return ok ? k : null;
    });
  });
  const expected = await page.evaluate(() => Object.keys(StudyMetrics.snapshot().los));
  assert.equal(expected.length, 48);
  assert.deepEqual(checks.sort(), expected.sort());
  await page.reload();
  await tab(app, 'Course');
  assert.match(await app.locator('#left').innerText(), /48\s*\/\s*48/);
  await app.locator('#left .action').last().click();
  await click(app, 'Meet the clients');
  await wait(app.getByRole('textbox', { name: 'Your response' }));
  assert.equal(await page.evaluate(() => S.attempts.length), 0);
});

check('status inset • open Library, use course navigation and restore Studio', async ({ page, app }) => {
  await page.setViewportSize({ width: 466, height: 677 });
  await studio(page, app);
  await page.evaluate(() => {
    window.__duoForce = true;
    document.documentElement.style.setProperty('--duo-r', '104px');
    document.documentElement.classList.add('pf-side-status');
  });
  await wait(app.locator('html.pf-side-status'));
  await verifyLayout(app);
  const overlap = await app.locator('header button').evaluateAll(items => items.some(el => {
    const b = el.getBoundingClientRect();
    return b.width > 0 && b.top < 45 && b.right > innerWidth - 104;
  }));
  assert.ok(!overlap, 'top-right status strip clear');
  await click(app, 'Library and settings');
  await click(app, 'Dark mode');
  await wait(app.locator('html.dark'));
  await click(app, 'Library and settings');
  await app.locator('#menu').getByRole('button', { name: /All courses/ }).click();
  await wait(page.locator('#modules:not(.hidden)'));
  await page.locator('#studyOpen').click();
  await wait(app.locator('.hero'));
  await click(app, 'Library and settings');
  await app.locator('#menu').getByRole('button', { name: /Saved questions/ }).click();
  await wait(page.locator('#csModal.on'));
  await page.locator('#csClose').click();
  await page.locator('#studyOpen').click();
  await wait(app.locator('.hero'));
});
// Simulate real CSS env() in both documents. Merely forcing the status
// class misses double application of the same inset by the parent and frame.
check('touch tabs • single safe area • side status • crease and rotation', async ({ context, page, app }) => {
  const cdp = await context.newCDPSession(page);
  const labels = ['Today', 'Course', 'Lab', 'Practice', 'Clients', 'Progress'];
  const failures = new Set();
  for (const [width, height, insets, expected = 'off'] of [
    [461, 678, { right: 84, bottom: 34 }],
    [320, 620, { bottom: 21 }],
    [390, 844, { top: 47, bottom: 34 }],
    [844, 390, { left: 47, right: 47, bottom: 21 }],
    [955, 678, { right: 84, bottom: 34 }],
    [951, 676, { right: 104, bottom: 34 }, 'book'],
    [676, 951, { right: 84, bottom: 34 }, 'seated'],
    [461, 678, { right: 84, bottom: 34 }],
    [1360, 900, {}]
  ]) {
    const side = insets.right >= 60;
    const metrics = { width, height, mobile: true, deviceScaleFactor: width === 461 ? 3 : 1 };
    if (expected !== 'off') {
      const vertical = expected === 'book';
      metrics.displayFeature = { orientation: vertical ? 'vertical' : 'horizontal',
        offset: Math.floor((vertical ? width : height) / 2), maskLength: 0 };
    }
    await cdp.send('Emulation.setDeviceMetricsOverride', metrics);
    await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 0, left: 0, right: 0, bottom: 0, ...insets } });
    await cdp.send('Emulation.setDevicePostureOverride', { posture: { type: expected === 'off' ? 'continuous' : 'folded' } });
    if (page.url() === 'about:blank') {
      await studio(page, app, '#studio/map');
      await page.evaluate(() => CFPDuo.setMode('auto'));
    }
    await pose(page, app, expected);
    await wait(app.locator(side ? 'html.pf-side-status' : 'html:not(.pf-side-status)'));
    const visits = labels.slice();
    if (side) visits.push('Library');
    if (width === 461) visits.push('Module');
    for (const label of visits) {
      const nav = app.locator('nav');
      if (label === 'Module') {
        await nav.getByRole('button', { name: 'Course', exact: true }).tap();
        await app.locator('#left .action').first().tap();
      } else if (label === 'Library') {
        await app.getByRole('button', { name: 'Library and settings' }).tap();
        await wait(app.locator('#menu[open]'));
      } else {
        await nav.getByRole('button', { name: label, exact: true }).tap();
        assert.equal((await nav.locator('[aria-current=page]').innerText()).trim(), label);
      }
      const errors = await page.evaluate(async ({ insets, side, label }) => {
        const frame = document.querySelector('#studyStudio'), d = frame.contentDocument;
        const errors = [];
        await d.fonts.ready;
        const origin = frame.getBoundingClientRect();
        const absolute = r => ({ left: origin.left + r.left, top: origin.top + r.top,
          right: origin.left + r.right, bottom: origin.top + r.bottom, width: r.width, height: r.height });
        const box = el => absolute(el.getBoundingClientRect());
        const pose = d.documentElement.dataset.pose;
        const tabs = [...d.querySelectorAll('nav button')];
        const nav = box(d.querySelector('nav')), bottom = innerHeight - (insets.bottom || 0);
        const docked = nav.top > innerHeight * 0.5;
        const left = box(d.querySelector('#left')), right = box(d.querySelector('#right'));
        const lastX = pose === 'book' ? left.right : innerWidth - (side ? 0 : insets.right || 0);
        const boxes = tabs.map(box);
        if (tabs.length !== 6 || d.documentElement.scrollWidth > origin.width + 1) errors.push('tab count or overflow');
        for (const [i, el] of tabs.entries()) {
          const b = boxes[i], t = el.textContent.trim(), caption = el.querySelector('span'), text = box(caption);
          if (b.width < 43.9 || b.height < 43.9 || b.bottom > bottom + 1 || b.top < (insets.top || 0) - 1 ||
              b.right > lastX + 1 || b.left < (insets.left || 0) - 1) errors.push(t + ' unsafe target');
          if (el.scrollWidth > el.clientWidth + 1 || caption.scrollWidth > caption.clientWidth + 1 ||
              !text.width || text.left < b.left - 1 || text.right > b.right + 1 ||
              (i > 0 && b.left < boxes[i - 1].right - 1)) errors.push(t + ' label overflow');
          if (Math.abs(b.bottom - boxes[0].bottom) > 1 || Math.abs(b.top - boxes[0].top) > 1)
            errors.push(t + ' alignment');
          if (docked && bottom - b.bottom > 10) errors.push('extra bottom gap ' + Math.round(bottom - b.bottom));
        }
        if (pose === 'book' && (right.left - left.right < 23 || nav.right > left.right + 1)) errors.push('book crease');
        if (pose === 'seated' && (right.top - left.bottom < 23 || nav.top < right.top)) errors.push('seated crease');
        if (side) {
          const scope = label === 'Module' ? d.querySelector('#right') : d.querySelector('#menu[open]') || d.body;
          // Observed footprint relative to the right edge, in CSS pixels.
          const overlap = b => b.top < 158 && b.bottom > 0 && b.right > innerWidth - 75 && b.left < innerWidth - 21;
          for (const el of scope.querySelectorAll('button, input, textarea, a')) {
            const b = box(el);
            if (b.width && b.height && overlap(b)) errors.push('status control ' + el.className);
          }
          const it = d.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
          while (it.nextNode()) {
            const n = it.currentNode;
            if (!n.textContent.trim() || n.parentElement.closest('svg,script,style,button')) continue;
            const r = d.createRange();
            r.selectNodeContents(n);
            if ([...r.getClientRects()].some(b => overlap(absolute(b)))) errors.push('status text ' + n.parentElement.tagName);
          }
        }
        return errors;
      }, { insets, side, label });
      if (label === 'Module') await nav.getByRole('button', { name: 'Course', exact: true }).tap();
      if (label === 'Library') await app.getByRole('button', { name: 'Close library' }).tap();
      for (const error of errors) failures.add(width + ' ' + expected + ' ' + label + ' ' + error);
    }
  }
  assert.deepEqual([...failures], []);
});

check('phone roadmap • focused module, Book handoff, return to list and Library', async ({ page, app }) => {
  await page.setViewportSize({ width: 461, height: 678 });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { right: 84, bottom: 34 } });
  await studio(page, app, '#studio/map');
  await app.locator('#left .action').nth(3).tap();
  await wait(app.locator('#right .moduleBack'));
  await app.locator('#left').waitFor({ state: 'hidden' });
  assert.match(await app.locator('#right h1').innerText(), /Valuing securities/);
  await click(app, 'Library and settings');
  await click(app, 'Close library');
  await page.setViewportSize({ width: 951, height: 676 });
  await page.evaluate(() => StudyShell.toggleDuo());
  await pose(page, app, 'book');
  await wait(app.locator('#left'));
  await wait(app.locator('#right'));
  assert.match(await app.locator('#left .picked').innerText(), /Valuing securities/);
  await page.setViewportSize({ width: 461, height: 678 });
  await pose(page, app, 'off');
  await click(app, 'All modules');
  assert.equal(await app.locator('#left .unit').count(), 9);
  assert.equal(await app.locator('#right').isVisible(), false);
  await tab(app, 'Today');
  await app.locator('.road button').nth(1).tap();
  assert.match(await app.locator('#right h1').innerText(), /Fixed income/);
  await tab(app, 'Course');
  await wait(app.locator('#left h1'));
});

check('Library • named study modes open the right filters and never start an exam', async ({ page, app }) => {
  await page.setViewportSize({ width: 461, height: 678 });
  await studio(page, app);
  const choose = async item => {
    await click(app, 'Library and settings');
    await click(app.locator('#menu'), item);
  };
  for (const [item, mode, scoped, cards] of [
    ['Flashcards', 'flash', true, true], ['Question bank', 'quiz', true, false],
    ['Calculator drills', 'calc', true, false], ['Mock exam', 'mock', false, false],
    ['FP513 forms', 'fp513a', false, false], ['Client scenarios', 'scenario', false, false]
  ]) {
    await choose(item);
    await wait(page.locator('#studySetup'));
    assert.equal(await page.locator('#studyMode').inputValue(), mode);
    assert.equal(await page.locator('#studyModule').isVisible(), scoped);
    assert.equal(await page.locator('#studyTier').isVisible(), cards);
    assert.equal(await page.locator("#studyMode").evaluate(el => el.labels[0].firstChild.textContent), "Activity");
    assert.equal(await page.locator('#studyArea').innerText(), '');
    assert.equal(await page.evaluate(() => document.body.classList.contains('study-focus')), false);
    await page.locator('#studyOpen').tap();
  }
  await choose('Kaplan scores');
  await wait(page.locator('#fp5OffScore'));
  await page.waitForFunction(() => {
    const r = document.getElementById('fp5OffScore').getBoundingClientRect();
    return r.top > 0 && r.bottom < document.getElementById('tabs').getBoundingClientRect().top;
  });
  assert.equal(await page.evaluate(() => S.attempts.length), 0);
});

check('Library • Flashcards setup clears the phone status area and bottom tabs', async ({ page, app, context }) => {
  const cdp = await context.newCDPSession(page);
  const failures = [];
  for (const [width, height, top, bottom, dated] of [
    [390, 844, 47, 34], [320, 620, 20, 21], [320, 620, 20, 21, true], [320, 568, 20, 0, true]
  ]) {
    await page.setViewportSize({ width, height });
    await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top, bottom } });
    if (page.url() === 'about:blank') await studio(page, app);
    if (dated) await page.evaluate(() => {
      S.examDate = (new Date().getFullYear() + 1) + '-09-16';
      renderDash();
    });
    await click(app, 'Library and settings');
    await click(app.locator('#menu'), 'Flashcards');
    await wait(page.locator('#studySetup'));
    if (dated) await wait(page.locator('#countDays'));
    const errors = await page.evaluate(async inset => {
      await document.fonts.ready;
      const box = selector => document.querySelector(selector).getBoundingClientRect();
      const issues = [];
      if (box('#appHeader h1').top < inset) issues.push('title under status bar');
      if (box('#csBar').top < box('#cfpTkBtn').bottom) issues.push('tools over Search');
      const tabs = box('#tabs');
      for (const el of document.querySelectorAll('#studySetup select, #startBtn')) {
        const r = el.getBoundingClientRect();
        if (r.height < 44 || r.bottom > tabs.top || r.left < 0 || r.right > innerWidth ||
            document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) !== el) issues.push(el.id + ' unreachable');
      }
      return issues;
    }, top);
    failures.push(...errors.map(e => width + '×' + height + (dated ? ' with countdown ' : ' ') + e));
    await page.locator('#studyModuleNum').selectOption('4');
    await page.locator('#startBtn').tap();
    await wait(page.locator('#flashface'));
    assert.match(await page.locator('#studyBarLabel').innerText(), /Module 4/);
    assert.ok(await page.evaluate(() =>
      document.querySelector('#studyArea .card').getBoundingClientRect().top >=
      document.querySelector('#studyBar').getBoundingClientRect().bottom
    ), 'Filters must not cover the first card');
    await page.locator('#studyOpen').tap();
    await wait(app.locator('.hero'));
  }
  assert.deepEqual(failures, []);
  assert.equal(await page.evaluate(() => S.attempts.length), 0);
});

check('Seated • Flashcards Start clears the bottom tabs without scrolling', async ({ page, app, context }) => {
  await page.setViewportSize({ width: 676, height: 951 });
  const cdp = await context.newCDPSession(page);
  await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { right: 88, bottom: 34 } });
  await studio(page, app, '?duo=seated');
  await pose(page, app, 'seated');
  await click(app, 'Library and settings');
  await click(app.locator('#menu'), 'Flashcards');
  await wait(page.locator('#studySetup'));
  const start = await page.locator('#startBtn').boundingBox();
  const tabs = await page.locator('#tabs').boundingBox();
  assert.ok(start.height >= 44 && start.y + start.height <= tabs.y);
  await page.locator('#startBtn').press('Enter');
  const upper = page.locator('#duoTop [data-duo-flip]');
  await wait(upper);
  assert.ok(await upper.evaluate(el => el === document.activeElement));
  await page.keyboard.press('Space');
  await wait(page.locator('#flashctrl .confbtns'));
  assert.equal(await page.evaluate(() => S.attempts.length), 0);
  assert.ok(await upper.evaluate(el => el === document.activeElement));
  await page.keyboard.press('3');
  assert.equal(await page.evaluate(() => S.attempts.length), 1);
});

check('Book • Flashcards search sits beside the status strip within the right page', async ({ page, app, context }) => {
  await page.setViewportSize({ width: 951, height: 676 });
  const cdp = await context.newCDPSession(page);
  await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { right: 104, bottom: 34 } });
  await studio(page, app, '?duo=book');
  await pose(page, app, 'book');
  await click(app, 'Library and settings');
  await click(app.locator('#menu'), 'Flashcards');
  await wait(page.locator('#studySetup'));
  const search = await page.locator('#csBar').boundingBox();
  assert.ok(search.y < 158 && search.x > 475 && search.x + search.width <= 951 - 104);
  await page.locator('#csBar').tap();
  await wait(page.locator('#csModal.on'));
  await page.locator('#csClose').tap();
  await wait(page.locator('#studySetup'));
  assert.equal(await page.locator('#studyMode').inputValue(), 'flash');
  await page.locator('#duoBtn').tap();
  await page.waitForFunction(() => !document.documentElement.dataset.duoPose);
  await wait(page.locator('#appHeader + #csBar'));
  await page.locator('#csBar').tap();
  await wait(page.locator('#csModal.on'));
});

check('Book • reopening Filters uses the left page for the title and Search', async ({ page, app, context }) => {
  await page.setViewportSize({ width: 720, height: 675 });
  const cdp = await context.newCDPSession(page);
  await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { right: 88, bottom: 34 } });
  await studio(page, app, '?duo=book');
  await pose(page, app, 'book');
  await click(app, 'Library and settings');
  await click(app.locator('#menu'), 'Flashcards');
  await page.locator('#startBtn').tap();
  await wait(page.locator('body.duo-spread #flashface'));
  await page.locator('#studyBar button').tap();
  await wait(page.locator('#studySetup'));
  for (const selector of ['#appHeader h1', '#csBar .cs-ph']) {
    const el = page.locator(selector);
    const box = await el.boundingBox();
    assert.ok(box.x + box.width <= 360 && await el.evaluate(e => e.scrollWidth <= e.clientWidth), selector);
  }
  await page.locator('#csBar').tap();
  await wait(page.locator('#csModal.on'));
});

async function openFlashSetup(page, app, suffix = '') {
  await studio(page, app, suffix);
  if (suffix === '?duo=book') await pose(page, app, 'book');
  await click(app, 'Library and settings');
  await click(app.locator('#menu'), 'Flashcards');
  await wait(page.locator('#studySetup'));
}

const activeId = page => page.evaluate(() => document.activeElement.id);
for (const [width, height, book] of [[1440, 900, false], [320, 568, false], [1114, 720, true]]) {
  check('Flashcards • keyboard navigation never records a grade at ' + width, async ({ page, app, context }) => {
    await page.setViewportSize({ width, height });
    if (book) {
      const cdp = await context.newCDPSession(page);
      await cdp.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: true,
        displayFeature: { orientation: 'vertical', offset: 540, maskLength: 34 } });
      await cdp.send('Emulation.setDevicePostureOverride', { posture: { type: 'folded' } });
    }
    await openFlashSetup(page, app, book ? '?duo=book' : '');
    const progress = () => page.evaluate(() => [S.attempts, S.cards]);
    const original = await progress();
    await page.locator('#startBtn').click();
    await wait(page.locator('#flashface'));
    await page.locator('#studyBar button').press('Enter');
    await wait(page.locator('#studySetup'));
    await page.keyboard.press('Enter');
    assert.deepEqual(await progress(), original);
    assert.equal(await page.locator('#flashctrl .confbtns').count(), 0);

    for (const key of ['Enter', 'Space', 'Escape']) {
      await page.locator('#csBar').press('Enter');
      assert.equal(await activeId(page), 'csInput');
      await page.keyboard.press('Shift+Tab');
      assert.ok(await page.evaluate(() => document.activeElement.closest('#csModal') !== null));
      await page.keyboard.press('Tab');
      assert.equal(await activeId(page), 'csInput');
      await page.locator('#csClose').press(key);
      assert.equal(await page.locator('#csModal.on').count(), 0);
      assert.equal(await activeId(page), 'csBar');
    }
    assert.deepEqual(await progress(), original);
    assert.equal(await page.locator('#flashctrl .confbtns').count(), 0);

    await page.locator('#startBtn').click();
    await wait(page.locator('#flashface'));
    assert.equal(await activeId(page), 'flashface');
    await page.keyboard.down('Space');
    await page.keyboard.down('Space'); // Holding Space must not both reveal and grade.
    await page.keyboard.up('Space');
    assert.equal(await page.locator('#flashctrl .confbtns').count(), 1);
    assert.deepEqual(await progress(), original);
    await page.keyboard.press('3');
    assert.deepEqual(await page.evaluate(() => [S.attempts.length, Object.keys(S.cards).length]), [1, 1]);
  });
}

check('Search • focus returns after a Book to single-screen transition', async ({ context, page, app }) => {
  await page.setViewportSize({ width: 1114, height: 720 });
  const cdp = await context.newCDPSession(page);
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1114, height: 720, deviceScaleFactor: 1, mobile: true,
    displayFeature: { orientation: 'vertical', offset: 540, maskLength: 34 } });
  await cdp.send('Emulation.setDevicePostureOverride', { posture: { type: 'folded' } });
  await openFlashSetup(page, app, '?duo=book');
  await page.locator('#csBar').press('Enter');
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await cdp.send('Emulation.setDevicePostureOverride', { posture: { type: 'continuous' } });
  await page.waitForFunction(() => !document.documentElement.dataset.duoPose);
  await page.keyboard.press('Escape');
  assert.equal(await activeId(page), 'csBar');
  await page.keyboard.press('Enter');
  assert.equal(await activeId(page), 'csInput');
});

check('Search • input before indexing, compact hint, failed write and retry', async ({ page, app }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await openFlashSetup(page, app);
  const firstOpen = await page.evaluate(() => {
    const build = CFPSearchCore.buildIndex;
    let builds = 0;
    CFPSearchCore.buildIndex = docs => { builds++; return build(docs); };
    document.getElementById('csBar').click();
    return [builds, document.activeElement.id];
  });
  assert.deepEqual(firstOpen, [0, 'csInput']);
  const input = page.locator('#csInput');
  assert.ok(await input.evaluate(el => el.scrollHeight <= el.clientHeight));
  await page.evaluate(() => { window.originalSave = window.save; window.save = () => { throw Error('quota'); }; });
  await input.fill('What is DV01?');
  await page.keyboard.press('Escape');
  assert.equal(await input.inputValue(), 'What is DV01?');
  assert.equal(await page.locator('#csModal.on').count(), 1);
  assert.match(await page.locator('#csSaveStatus').textContent(), /retry/);
  assert.equal(await activeId(page), 'csInput');
  await page.evaluate(() => { window.save = window.originalSave; });
  await page.keyboard.press('Escape');
  assert.equal(await activeId(page), 'csBar');
  assert.equal(await page.locator('#csModal.on').count(), 0);
  assert.deepEqual(await page.evaluate(() => S.stuckQs.map(q => q.text)), ['What is DV01?']);
});

check('Exam countdown • header and Studio agree across both DST changes', async ({ context, page, app }) => {
  const cdp = await context.newCDPSession(page);
  await cdp.send('Emulation.setTimezoneOverride', { timezoneId: 'America/New_York' });
  await openFlashSetup(page, app);
  for (const [now, exam, days] of [
    ['2027-03-13T23:30:00-05:00', '2027-03-16', 3],
    ['2027-11-07T00:30:00-04:00', '2027-11-09', 2],
    ['2027-02-01T10:30:00-05:00', '2027-02-04', 3],
    ['2027-02-01T10:30:00-05:00', '', null],
    ['2027-02-01T10:30:00-05:00', '2027-02-01', 0]
  ]) {
    await page.clock.setFixedTime(new Date(now));
    const values = await page.evaluate(date => {
      S.examDate = date;
      renderDash();
      return [document.getElementById('countDays').textContent, StudyMetrics.snapshot().examDays];
    }, exam);
    assert.deepEqual(values, [days === null ? '—' : String(days), days]);
  }
});

check('full canvas stays primary with a folded sensor and legacy preferences', async ({ page, app, context }) => {
  const cdp = await context.newCDPSession(page);
  await page.setViewportSize({ width:951, height:676 });
  await page.addInitScript(() => localStorage.setItem('cfp:duo-mode','book'));
  await studio(page,app);
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width:951, height:676, deviceScaleFactor:1, mobile:true,
    displayFeature:{orientation:'vertical',offset:475,maskLength:0}
  });
  await cdp.send('Emulation.setDevicePostureOverride', { posture:{type:'folded'} });
  await page.evaluate(() => CFPDuo.decide());
  await pose(page,app,'off');
  await verifyLayout(app);
  await tab(app,'Course');
  await app.locator('#left .action').nth(3).click();
  await click(app,'Cheat sheet');
  await wait(page.locator('.lessonMode .sheet2 .test'));
  await page.keyboard.press('Escape');
  await wait(app.locator('.moduleLead'));
  assert.match(await app.locator('.moduleLead').innerText(), /Valuing securities/);
  await click(app,'Read lesson');
  await wait(page.locator('#bondReader'));
  const chapters = page.locator('.chapterPicker');
  assert.equal(await chapters.locator('option').count(),12);
  await chapters.selectOption('10');
  await wait(page.locator('#tab-formulas.active'));
  await chapters.selectOption('4');
  await wait(page.locator('#bondReader'));
  assert.equal(await page.evaluate(() => CFPDuo.pose()),'');
  await page.locator('#duoBtn').click();
  await wait(page.locator('#duoToc'));
  await page.locator('#duoBtn').click();
  assert.equal(await page.evaluate(() => CFPDuo.pose()),'');
});

check('reader to duration sheet and back • same yield, live math, no grades and complete printable content',async ({page})=>{
  await page.setViewportSize({width:951,height:676});
  await page.goto(base+'apps/fp513-reading.html#valuation');
  const price=page.locator('#bondReader .price .number');
  await wait(price);
  assert.equal(await price.innerText(),'$848.13');
  await click(page,'Try par');
  assert.equal(await price.innerText(),'$1,000.00');
  await page.locator('#yield').fill('6.5');
  assert.equal(await price.innerText(),'$762.73');
  await click(page,'Open cheat sheet');
  await wait(page.locator('.lessonSheet .formula'));
  const count=()=>page.evaluate(()=>S.attempts.length);
  const before=await count();
  assert.equal(await page.locator('.libraryRows .fact').count(),65);
  assert.equal(await page.locator('#cheatPrint .ck-trow').count(),42);
  await page.locator('[data-shock="-50"]').click();
  assert.match(await page.locator('.precision').innerText(),/\$804\.00/);
  await page.locator('[data-recall="0"]').click();
  assert.match(await page.locator('.test').innerText(),/Coupon sets/);
  await page.locator('[data-recall="2"]').click();
  assert.match(await page.locator('.test').innerText(),/3\.25%/);
  await page.locator('.lookup input').fill('Gordon');
  assert.match(await page.locator('.libraryRows').innerText(),/Gordon/);
  await page.emulateMedia({media:'print'});
  assert.equal(await page.locator('.lessonSheet').isVisible(),false);
  assert.equal(await page.locator('#cheatPrint .ck-trow').last().isVisible(),true);
  await page.emulateMedia({media:'screen'});
  assert.equal(await count(),before);
  await click(page,'Back to reader');
  await wait(price);
  assert.equal(await price.innerText(),'$762.73');
});

check('all course references retain each formula, trap, rule, tip and term',async ({page})=>{
  await page.goto(base+'index.html#modules');
  const inventory=await page.evaluate(()=>{
    const out=[];
    for(const [course,mods] of Object.entries(TAB_MAP)) for(const mod of Object.keys(mods)) {
      openCheatSheet(course,+mod);
      const original=document.querySelectorAll('#cheatPrint :is(.ck-pill,.ck-know li,.ck-traps li,.ck-tips li,.ck-trow)').length;
      const hits=document.querySelectorAll('.lessonSheet .fact').length;
      const ok=original===hits && hits>0 && document.querySelector('#cheatWrap').scrollWidth<=innerWidth+1;
      out.push([course,mod,original,hits,ok]);
      closeCheatSheet();
    }
    return out;
  });
  assert.equal(inventory.length,25);
  assert.deepEqual(inventory.filter(r=>!r[4]),[]);
  for(const [id,tab] of [['fp511','tvm'],['fp512','property'],['fp513','markets']]) {
    await page.goto(base+'apps/'+id+'-reading.html#'+tab);
    const panel=page.locator(':is(.section-panel,.panel).active');
    await wait(panel.locator('.lessonNav select'));
    await panel.locator('.lessonNav select').selectOption('1');
    assert.equal(await page.evaluate(()=>document.activeElement.tabIndex),-1);
    await panel.locator('.lessonFoot [data-sheet]').nth(1).click();
    await wait(page.locator('.lessonSheet .reference'));
    assert.match(await page.locator('.reference .label').innerText(),new RegExp(id,'i'));
    await click(page,'Back to reader');
    await wait(panel.locator('.lessonNav select'));
    assert.match(page.url(),new RegExp('#'+tab+'$'));
  }
});

check('reader and sheet avoid the upper-right status strip and fit folded and open widths',async({page,context})=>{
  const cdp=await context.newCDPSession(page);
  for(const [width,right] of [[320,0],[390,0],[461,100],[951,104],[1280,0]]) {
    await page.setViewportSize({width,height:676});
    await cdp.send('Emulation.setSafeAreaInsetsOverride',{insets:{right}});
    await page.goto(base+'apps/fp513-reading.html#lo-4.1.1');
    await wait(page.locator('#bondReader'));
    const safe=async(selector)=>page.evaluate(({selector,right})=>{
      const bound=innerWidth-right;
      return [...document.querySelectorAll(selector)].filter(b=>{
        const box=b.getBoundingClientRect();
        return box.height && box.top<110 && box.bottom>0 && box.right>bound+1;
      }).map(b=>b.outerHTML.slice(0,110));
    },{selector,right});
    assert.deepEqual(await safe('#rdrChrome button,#rdrChrome a,#bondReader button'),[]);
    assert.ok(await page.locator('#bondReader').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    await click(page,'Open cheat sheet');
    await wait(page.locator('.lessonSheet'));
    assert.deepEqual(await safe('.cheatTools button'),[]);
    assert.ok(await page.locator('#cheatWrap').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  }
});

check('offline reading • price chart, sheet practice and reader return remain available', async ({ page, context }) => {
  await page.goto(base + 'prime.html');
  await page.evaluate(async () => {
    await navigator.serviceWorker.register('sw.js');
    await navigator.serviceWorker.ready;
  });
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  disconnected = true;
  await context.setOffline(true);
  const response = await page.goto(base + 'apps/fp513-reading.html#valuation');
  assert.ok(response.fromServiceWorker());
  await wait(page.locator('#yield'));
  await page.locator('#yield').fill('3.5');
  await click(page, 'Open cheat sheet');
  await wait(page.locator('.lessonSheet .formula'));
  assert.match(await page.locator('.formula').innerText(), /3\.50%/);
  await page.locator('[data-shock="50"]').click();
  assert.match(await page.locator('.precision').innerText(), /\$1,000\.00/);
  await click(page,'Back to reader');
  await wait(page.locator('#yield'));
  assert.equal(await page.locator('#yield').inputValue(),'3.5');
},true);
