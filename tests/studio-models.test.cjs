// The same JS that powers Studio, with no network or user state.
'use strict';
const test = require('node:test'),
  assert = require('node:assert/strict');
const fs = require('node:fs'),
  path = require('node:path'),
  vm = require('node:vm');
const source = (file) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const scope = { addEventListener() {}, setInterval() {}, performance: { now: () => 0 } };
vm.runInNewContext(
  source('study-data.js') + '\n' + source('study-studio.js') + '\nthis.m={price,problem,drills,risk,all,bank}',
  scope,
);
const { price, problem, drills, risk, all, bank } = scope.m;
test('Studio models agree with annuity and orthogonal risk calculations', () => {
  for (let y = 0; y <= 12; y += 0.25)
    for (let c = 2; c <= 8; c += 0.5)
      for (let n = 1; n <= 20; n++) {
        const i = y / 200,
          d = (1 + i) ** (-2 * n),
          pv = 1000 * d + 5 * c * (i === 0 ? 2 * n : (1 - d) / i);
        assert.ok(Math.abs(price(c, y, n) - pv) < 1e-7);
      }
  for (const a of [4, 12, 24])
    for (const b of [4, 16, 30])
      for (let w = 0; w <= 100; w += 5)
        for (let u = -20; u <= 20; u++) {
          const r = u / 20,
            x = a * (1 - w / 100) + (w * b * r) / 100,
            y = (w * b * Math.sqrt(1 - r * r)) / 100;
          assert.ok(Math.abs(Math.hypot(x, y) - risk({ a, b, r, w })) < 1e-6);
        }
});
test('All original checks and calculation sets have distinct choices, sources and explanations', () => {
  assert.equal(all.length, 48);
  assert.equal(new Set(all.map((x) => x.id)).size, 48);
  for (const { id } of all) {
    const q = bank[id];
    assert.equal(new Set(q.answers).size, 3);
    assert.ok(q.answers[q.correct] && q.say && q.why && q.ask);
    assert.equal(new URL(q.source).protocol, 'https:');
  }
  drills.forEach((d, i) => {
    const p = problem(i);
    assert.equal(p.opts[p.right][0], p.v);
    assert.equal(new Set(p.opts.map((row) => row[0].toFixed(2))).size, 4);
    assert.ok(p.opts.every((row) => row[1] && row[2]));
  });
});
test('The worker ignores authenticated reads, retains unrelated caches and refuses incomplete launches', async () => {
  const handlers = {},
    deleted = [],
    stored = [];
  const fake = {
    open: async () => ({ match: async () => true, put: async (u) => stored.push(u) }),
    keys: async () => ['another-app', 'fpsl-media', 'fpsl-core-v2.120.4', 'fpsl-runtime-v2.120.4'],
    delete: async (key) => deleted.push(key),
  };
  const self = {
    addEventListener: (k, cb) => (handlers[k] = cb),
    location: new URL('https://example.org/CFP-Study-Lab/sw.js'),
    clients: { claim() {} },
    skipWaiting() {},
  };
  const ctx = {
    self,
    URL,
    caches: fake,
    Request: class {
      constructor(url) {
        this.url = url;
      }
    },
    fetch: async (req) => ({ ok: req.url !== './study-studio.js' }),
  };
  vm.runInNewContext(source('sw.js'), ctx);
  for (const key of ['authorization', 'apikey'])
    handlers.fetch({
      request: { url: 'https://example.net/sync', method: 'GET', headers: new Headers({ [key]: 'test' }) },
      respondWith() {
        assert.fail('intercepted a private request');
      },
    });
  let work;
  handlers.install({ waitUntil: (p) => (work = p) });
  await assert.rejects(work, /study-studio.js/);
  handlers.activate({ waitUntil: (p) => (work = p) });
  await work;
  assert.deepEqual(deleted, ['fpsl-core-v2.120.4', 'fpsl-runtime-v2.120.4']);
});
