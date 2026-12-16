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
      './study-studio.js', './study-home.js', './study-session.js'];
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
