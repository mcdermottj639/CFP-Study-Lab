/* No remote calls, tokens or live storage. Run with node --test tests/studio-sync.test.cjs.
   Exercise the deployed Gist adapter and the app's actual merge, including the local-only
   Studio namespace. Separate review transport and retry tests live in review-sync.test.cjs. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = name => fs.readFileSync(path.join(__dirname, '..', name), 'utf8');
const LS = 'cfpStudyHome.v1', STUDIO = 'cfp:studio:v1';
const file = 'cfp-study-progress.json';
const home = read('index.html');
const merge = home.slice(home.indexOf('function _mergeCard('), home.indexOf('window.cfpMergeState=mergeState;') + 'window.cfpMergeState=mergeState;'.length);
const studio = JSON.stringify({ reply: ['device-only-fixture'] });
const journal = JSON.stringify([{ k: 'drill0', choice: 1, conf: 2, uid: 'fixture', at: 1 }]);
const stars = JSON.stringify(['4.1.2']);

function device(local, initialRemote) {
  let remote = structuredClone(initialRemote);
  const events = new EventTarget(), timers = new Map(), sent = [], notifications = [];
  const store = new Map([[LS, JSON.stringify(local)], [STUDIO, studio],
    ['cfp:studio:journal:v1', journal], ['cfp:studio:stars:v1', stars],
    ['cfpGistId', 'fixture-id'], ['cfpGistToken', 'fixture-credential']]);
  const localStorage = {
    getItem(key) { return store.get(key) ?? null; },
    setItem(key, value) { store.set(key, String(value)); },
    removeItem(key) { store.delete(key); }
  };
  const document = { readyState: 'loading', querySelector() { return null; }, getElementById() { return null; },
    addEventListener() {} };
  const navigator = { onLine: true };
  const context = vm.createContext({ navigator, document, Event, localStorage,
    sessionStorage: { getItem() { return '1'; } },
    window: events, setTimeout(fn, ms) { timers.set(ms, fn); return ms; },
    clearTimeout(id) { timers.delete(id); },
    async fetch(url, request) {
      assert.equal(url, 'https://api.github.com/gists/fixture-id');
      if (!navigator.onLine) throw new Error('Simulated disconnection');
      if (request.method === 'PATCH') {
        sent.push(request.body);
        const batch = JSON.parse(request.body);
        remote = JSON.parse(batch.files[file].content);
      }
      return { ok: true, async json() { return { files: { [file]: { content: JSON.stringify(remote) } } }; } };
    }
  });
  events.addEventListener('cfp-review-change', () => notifications.push('review'));
  events.save = state => localStorage.setItem(LS, JSON.stringify(state));
  vm.runInContext(merge, context);
  vm.runInContext(read('cfp-gist-sync.js'), context);
  const settle = () => new Promise(resolve => setImmediate(resolve));
  return {
    store, sent, notifications, navigator,
    local: () => JSON.parse(store.get(LS)), remote: () => remote,
    save: state => events.save(state),
    async event(name) { events.dispatchEvent(new Event(name)); await settle(); },
    async push() { const fn = timers.get(5000); assert.ok(fn); timers.delete(5000); fn(); await settle(); }
  };
}

test('Gist pulls, merges and round trips legacy history without carrying Studio exercises', async () => {
  const here = { attempts: [{ id: 'a' }], cards: { 579: { reps: 4 } },
    fp513: { official: [{ id: 'posted' }] }, stuckQs: [{ id: 'q', ts: 5, text: 'revised' }] };
  const other = { attempts: [{ id: 'a' }, { id: 'b' }], cards: { 7: { reps: 3 } },
    fp513: { official: [{ id: 'posted' }, { id: 'other' }] },
    stuckQs: [{ id: 'q', ts: 4, text: 'earlier' }, { id: 'r', ts: 6, text: 'second' }] };
  const d = device(here, other);
  await d.event('load');
  assert.equal(d.sent.length, 1);
  assert.deepEqual(d.notifications, ['review']);
  assert.deepEqual(d.local(), d.remote());
  assert.deepEqual(d.local().attempts, [{ id: 'a' }, { id: 'b' }]);
  assert.deepEqual(d.local().cards, { ...other.cards, ...here.cards });
  assert.equal(d.local().fp513.official.length, 2);
  assert.deepEqual(d.local().stuckQs.map(q => q.text), ['revised', 'second']);
  const again = device(d.local(), d.remote());
  await again.event('load');
  assert.deepEqual(again.local(), d.local());
  for (const run of [d, again]) {
    assert.equal(run.store.get(STUDIO), studio);
    assert.equal(run.store.get('cfp:studio:journal:v1'), journal);
    assert.equal(run.store.get('cfp:studio:stars:v1'), stars);
    assert.equal(run.sent.length, 1);
    assert.doesNotMatch(run.sent[0], /device-only-fixture|drill0|4\.1\.2|fixture-credential|cfp:studio/);
  }
});

test('single-writer offline save survives repeated reconnect, stale search and reload', async () => {
  const d = device({ attempts: [], stuckQs: [{ id: 'old', ts: 1, text: 'before' }] }, {});
  await d.event('load');
  d.navigator.onLine = false;
  const saved = { ...d.local(), attempts: [{ id: 'offline' }], stuckDel: { old: 2 },
    stuckQs: [{ id: 'new', ts: 3, text: 'after' }] };
  d.save(saved);
  await d.push();
  assert.equal(d.sent.length, 1);
  d.navigator.onLine = true;
  for (let i = 0; i < 2; i++) {
    await d.event('online');
    await d.push();
    assert.deepEqual(d.remote(), saved);
  }
  assert.equal(d.sent.length, 3);
  const merged = device({ ...saved, stuckQs: [{ id: 'old', ts: 1, text: 'stale' }] }, d.remote());
  await merged.event('load');
  assert.equal(merged.sent.length, 1);
  assert.deepEqual(merged.local(), saved);
  assert.deepEqual(merged.remote(), saved);
  assert.equal(merged.store.get(STUDIO), studio);
});

test('authenticated sync reads bypass the worker cache while the app shell stays offline-capable', () => {
  // Capture registration without installing a browser worker or making a network request.
  const handlers = {};
  const base = 'https://study.invalid/CFP-Study-Lab/';
  const context = {
    URL,
    self: {
      location: new URL('sw.js', base),
      addEventListener(name, listener) { handlers[name] = listener; }
    },
    caches: { match() { return Promise.resolve({ ok: true }); } }
  };
  vm.runInNewContext(read('sw.js'), context);
  function responds(url, headers) {
    let used = false;
    handlers.fetch({ request: new Request(url, { headers }), respondWith() { used = true; } });
    return used;
  }
  assert.equal(responds('https://remote.invalid/gists/fixture', { Authorization: 'Bearer fixture' }), false);
  assert.equal(responds('https://remote.invalid/review', { apikey: 'fixture' }), false);
  assert.equal(responds(new URL('study-studio.js', base), {}), true);
});
