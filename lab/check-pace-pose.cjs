'use strict';
// Lab measurement, not part of the test suites: the Studio Today pace row in Book and Top-bottom (manual and fold sensor),
// full and thin synthetic data, light and dark. Run: node lab/check-pace-pose.cjs  (SHOT=1 saves pictures to the temp folder, VERBOSE=1 prints boxes).
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs = require('fs'), http = require('http'), path = require('path');
const root = path.resolve(__dirname, '..'), prefix = '/CFP-Study-Lab/';
const mime = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.woff': 'font/woff', '.woff2': 'font/woff2', '.png': 'image/png', '.webp': 'image/webp' };
const server = http.createServer((req, res) => {
  const name = new URL(req.url, 'http://127.0.0.1').pathname;
  const file = path.resolve(root, name.slice(prefix.length) || 'index.html');
  if (!name.startsWith(prefix) || !mime[path.extname(file)] || !fs.existsSync(file) || !fs.statSync(file).isFile()) return res.writeHead(404).end();
  res.setHeader('content-type', mime[path.extname(file)] + '; charset=utf-8'); res.setHeader('cache-control', 'no-store');
  fs.createReadStream(file).pipe(res);
});
const CARDS0 = { c0: { ease: 2.5, reps: 3, intj: 6, due: '2026-12-01' }, c578: { ease: 2.1, reps: 1, flag: true } };
const LEGACY = JSON.stringify({ cards: CARDS0, attempts: [{ mod: 'FP512', domain: 'C', topic: 'Risk Principles', correct: 1, ts: 1790000000000, src: 'mcq', questionKey: 'x' }],
  misses: [], sessions: { '2026-10-01': 4 }, mastery: { FP512: { n: 10, c: 8 } }, seen: { FP512: { 'q:x': 1 } }, mcqDue: {}, newSeen: {}, modReady: {}, objChecked: {}, history: [],
  newPerDay: 0, examDate: '2027-03-10', goal: 30, courseDue: { FP512: '2026-11-01' }, coursePassed: {}, lastStudy: '2026-10-01', streak: 2 });
const VIEWS = [
  ['Book manual 960x676', 960, 676, '?duo=book', 'book', null],
  ['Top-bottom manual 676x951', 676, 951, '?duo=seated', 'seated', null],
  ['Book sensor 951x676', 951, 676, '?duo=auto', 'book', 'vertical'],
  ['Top-bottom sensor 676x951', 676, 951, '?duo=auto', 'seated', 'horizontal'],
  ['Top-bottom sensor 466x677', 466, 677, '?duo=auto', 'seated', 'horizontal'],
];
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port + prefix;
  const browser = await chromium.launch();
  let pass = 0, total = 0; const fails = [];
  for (const data of ['full', 'thin']) for (const scheme of ['light', 'dark']) for (const [name, w, h, suffix, expected, orient] of VIEWS) {
    total++; const label = [name, data, scheme].join(' / '); const errs = [];
    const context = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, serviceWorkers: 'block', reducedMotion: 'reduce', colorScheme: scheme });
    try {
      const page = await context.newPage(); page.setDefaultTimeout(8000);
      page.on('pageerror', e => errs.push('pageerror ' + e.message));
      await page.addInitScript(([s]) => { if (!localStorage.getItem('cfpStudyHome.v1')) localStorage.setItem('cfpStudyHome.v1', s); }, [LEGACY]);
      await page.goto(base); await page.waitForFunction(() => typeof CFPLAB !== 'undefined' && typeof MCQ !== 'undefined');
      await page.evaluate((data) => {
        const d = new Date(Date.now() + 50 * 86400000), p = n => (n < 10 ? '0' : '') + n;
        S.courseDue.FP513 = d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
        const seed = (mod, n, right) => { MCQ.filter(q => q.m === 'FP513' && moduleOf(q) === mod).slice(0, n).forEach((q, i) => S.attempts.push({ mod: 'FP513', domain: q.d, topic: q.t, correct: i < right ? 1 : 0, conf: null, ts: Date.now() - 3600000, src: 'mcq', questionKey: mcqKey(q) })); };
        if (data === 'full') { seed(1, 20, 17); seed(2, 20, 15); S.attempts.filter(x => x.mod === 'FP513').forEach((x, i) => { x.ts = Date.now() - (20 - i / 2) * 86400000; }); }
        else seed(1, 3, 2);
        save();
      }, data);
      const cdp = await context.newCDPSession(page);
      if (orient) {
        await cdp.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: true, displayFeature: { orientation: orient, offset: Math.floor((orient === 'vertical' ? w : h) / 2), maskLength: 0 } });
        await cdp.send('Emulation.setDevicePostureOverride', { posture: { type: 'folded' } });
      }
      await page.goto(base + suffix);
      const app = page.frameLocator('#studyStudio');
      await app.locator('#left h1').waitFor({ state: 'visible' });
      await page.waitForFunction(p => (document.documentElement.dataset.duoPose || 'off') === p, expected);
      await app.locator('html[data-pose="' + expected + '"]').waitFor();
      const rowAny = app.locator('[onclick*="dash"]').filter({ hasText: 'Pace' }).first();
      await rowAny.waitFor({ state: 'attached' });
      await rowAny.scrollIntoViewIfNeeded();
      const text = (await rowAny.innerText()).replace(/\s+/g, ' ');
      if (data === 'full' ? !/Pace · about \d+ of 48 proficient by/.test(text) : !/not enough data \(3\)/.test(text)) errs.push('text: ' + text);
      if (/NaN|undefined/.test(text)) errs.push('bad number: ' + text);
      const frame = page.frame({ url: /study-studio\.html/ }) || page.frames().find(f => f !== page.mainFrame());
      const m = await rowAny.evaluate((el) => {
        const r = el.getBoundingClientRect(), de = document.documentElement, pose = de.dataset.pose;
        const pane = el.closest('#left, #right'); const pr = pane ? pane.getBoundingClientRect() : null;
        const clipped = [...el.querySelectorAll('*')].filter(n => n.children.length === 0 && n.textContent.trim() && (n.scrollWidth > n.clientWidth + 1 || n.scrollHeight > n.clientHeight + 1)).map(n => n.textContent.trim().slice(0, 30));
        const L = document.querySelector('#left')?.getBoundingClientRect(), R = document.querySelector('#right')?.getBoundingClientRect();
        const cs = getComputedStyle(el); const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        return { pose, r: [r.left, r.top, r.right, r.bottom].map(Math.round), vw: innerWidth, vh: innerHeight, sw: de.scrollWidth, cw: de.clientWidth, pane: pane ? pane.id : null, pr: pr ? [pr.left, pr.top, pr.right, pr.bottom].map(Math.round) : null,
          L: L ? [L.left, L.top, L.right, L.bottom].map(Math.round) : null, R: R ? [R.left, R.top, R.right, R.bottom].map(Math.round) : null, clipped, color: cs.color, hitOk: !!hit && (el === hit || el.contains(hit)), bg: getComputedStyle(document.body).backgroundColor };
      });
      if (m.r[3] - m.r[1] < 44) errs.push('row under 44px: ' + (m.r[3] - m.r[1]));
      if (m.sw > m.cw + 1) errs.push('sideways scroll ' + m.sw + '>' + m.cw);
      if (m.r[0] < 0 || m.r[2] > m.vw + 1 || m.r[1] < 0 || m.r[3] > m.vh + 1) errs.push('row off screen ' + m.r + ' in ' + m.vw + 'x' + m.vh);
      if (m.pr && (m.r[0] < m.pr[0] - 1 || m.r[2] > m.pr[2] + 1)) errs.push('row outside its page ' + m.r + ' pane ' + m.pr);
      if (m.clipped.length) errs.push('clipped: ' + m.clipped.join('|'));
      if (!m.hitOk) errs.push('row covered');
      if (expected === 'book' && m.L && m.R && m.r[0] < m.R[0] - 1 && m.r[2] > m.L[2] + 1) errs.push('row crosses the crease');
      if (process.env.SHOT && scheme === 'light') await page.screenshot({ path: path.join(require('os').tmpdir(), 'pace-' + name.replace(/\W+/g, '_') + '-' + data + '.png') });
      const cards = await page.evaluate(() => JSON.stringify(S.cards));
      if (cards !== JSON.stringify(CARDS0)) errs.push('fixture cards changed');
      await rowAny.click();
      await page.waitForFunction(() => { const f = document.getElementById('studyStudio'); const el = document.getElementById('labPace'); return el && el.getBoundingClientRect().height > 0 && (!f || f.getBoundingClientRect().height === 0 || getComputedStyle(f).display === 'none' || !f.closest('dialog') || !f.closest('dialog').open); }, null, { timeout: 5000 }).catch(() => errs.push('tap did not open the Plan with the pace line'));
      if (process.env.VERBOSE) console.log(label, JSON.stringify(m), text);
    } catch (e) { errs.push('exception ' + String(e.message).split('\n')[0]); }
    await context.close();
    if (errs.length) fails.push(label + ' :: ' + errs.join(' ; ')); else pass++;
  }
  await browser.close(); server.close();
  console.log(pass + '/' + total + ' passed'); fails.forEach(f => console.log('FAIL', f));
  process.exit(fails.length ? 1 : 0);
})();
