// Exercise the deployed sync module against an isolated browser store and transport.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createHash, webcrypto } = require('node:crypto');
const fs = require('node:fs');
const vm = require('node:vm');
const { resolve } = require('node:path');
const hash = value => createHash('sha256').update(value).digest('hex');

function device(id = 'fixture', rows = []) {
  const storage = new Map(Object.entries({ cfpGistId: id, cfpGistToken: 'test-only-token',
    'cfpStudyHome.v1': JSON.stringify({ stuckQs: rows, profile: 'private profile' }) }));
  const events = new Map(), calls = [];
  let success = true, timer;
  const win = { crypto: webcrypto, addEventListener: (name, handler) => events.set(name, handler) };
  const context = { window: win, document: { addEventListener() {} }, crypto: webcrypto, navigator: { onLine: true },
    TextEncoder, setTimeout: fn => { timer = fn; return 1; }, clearTimeout: () => {},
    localStorage: { getItem: key => storage.get(key), setItem: (key, val) => storage.set(key, val) },
    fetch: async (url, config) => { calls.push({ url, ...JSON.parse(config.body) }); return { ok: success }; } };
  const source = fs.readFileSync(resolve(__dirname, '../cfp-review-sync.js'), 'utf8');
  const verifier = hash(hash('cfp-review:write:v1:fixture'));
  vm.runInNewContext(source.replace(/var enrollment = '[0-9a-f]{64}';/, "var enrollment = '" + verifier + "';"), context);
  return { storage, calls, events, context, flush: () => timer(), respond: ok => { success = ok; } };
}

test('offline backfill retries, sends allowed fields in batches, then sends only changes and deletes', async () => {
  const records = Array.from({ length: 21 }, (_, n) => ({ id: 'p'+n, ts: 100+n,
    text: 'Question '+n, terms: ['duration'], top: [{ type:'card', course:'FP513', title:'Bond duration', unrelated:'omit' }], note:'private note' }));
  const d = device('fixture', records);
  d.context.navigator.onLine = false; await d.flush(); assert.equal(d.calls.length, 0);
  d.context.navigator.onLine = true; d.respond(false); await d.events.get('online')();
  assert.equal(d.storage.has('cfp:review-ack:v1'), false);
  d.respond(true); await d.flush();
  assert.deepEqual(d.calls.map(c => c.items.length), [20,20,1]);
  assert.equal(d.calls[1].writer, hash('cfp-review:write:v1:fixture'));
  assert.deepEqual(Object.keys(d.calls[1].items[0]).sort(), ['deleted','id','terms','text','top','ts']);
  assert.deepEqual(d.calls[1].items[0].top, [{ type:'card', course:'FP513', title:'Bond duration' }]);
  await d.events.get('pageshow')(); assert.equal(d.calls.length, 3);
  d.storage.set('cfpStudyHome.v1', JSON.stringify({ stuckQs:records, stuckDel:{p0:555} }));
  d.events.get('cfp-review-change')(); await d.flush();
  assert.deepEqual(d.calls[3].items, [{ id:'p0',ts:555,deleted:true }]);
});

test('an unenrolled or disconnected device sends nothing', async () => {
  const other = device('other', [{id:'p1',ts:1,text:'Other search'}]);
  await other.flush(); assert.equal(other.calls.length, 0);
  const off = device('fixture', [{id:'p1',ts:1,text:'Private search'}]); off.storage.delete('cfpGistToken');
  await off.flush(); assert.equal(off.calls.length, 0);
});
