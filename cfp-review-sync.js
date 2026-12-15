/* Deliver saved searches from the enrolled study app to its private review table.
 * The app keeps the durable originals. An acknowledgement only follows a successful write. */
(function () {
  'use strict';
  var endpoint = 'https://oqrfdhoyyogjmiqmjhnp.supabase.co/rest/v1/rpc/cfp_submit_review';
  var publishableKey = 'sb_publishable_d5Jshv1Nakib7ROsgHVIVA_xHjp9QQV';
  var enrollment = '4e75e0bba81239fd4a316c29dbfe1b75e4fa02d098335a3ba8d069e1fbbdec17';
  var ackKey = 'cfp:review-ack:v1';
  var active = false, pending = false, timer, delay = 5000;

  async function digest(text) {
    var data = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return Array.from(new Uint8Array(data), function (b) { return b.toString(16).padStart(2, '0'); }).join('');
  }

  function changes(state, ack) {
    var byId = new Map();
    (state.stuckQs || []).forEach(function (q) {
      if (!q || !q.id || !q.ts || !q.text) return;
      byId.set(q.id, { id: q.id, ts: q.ts, deleted: false, text: q.text,
        terms: (q.terms || []).filter(function (t) { return typeof t === 'string'; }),
        top: (q.top || []).map(function (m) { return { type: m.type, course: m.course, title: m.title }; }) });
    });
    Object.entries(state.stuckDel || {}).forEach(function (pair) {
      var row = byId.get(pair[0]);
      if (!row || pair[1] >= row.ts) byId.set(pair[0], { id: pair[0], ts: pair[1], deleted: true });
    });
    return Array.from(byId.values()).filter(function (row) { return ack[row.id] !== stamp(row); });
  }
  function stamp(row) { return row.ts + (row.deleted ? ':deleted' : ':saved'); }

  function schedule(ms) { clearTimeout(timer); timer = setTimeout(send, ms); }
  async function send() {
    if (active) { pending = true; return; }
    if (!navigator.onLine || !window.crypto || !crypto.subtle) return;
    active = true;
    try {
      // The existing app supplies the ID on this device. Its GitHub credential and Gist URL never leave this sync.
      var id = localStorage.getItem('cfpGistId');
      if (!id || !localStorage.getItem('cfpGistToken')) return;
      var writer = await digest('cfp-review:write:v1:' + id);
      if (await digest(writer) !== enrollment) return;
      var state = JSON.parse(localStorage.getItem('cfpStudyHome.v1') || '{}');
      var ack = JSON.parse(localStorage.getItem(ackKey) || '{}');
      var rows = changes(state, ack);
      for (var start = 0; start < rows.length; start += 20) {
        var batch = rows.slice(start, start + 20);
        var response = await fetch(endpoint, { method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer',
          headers: { apikey: publishableKey, 'Content-Type': 'application/json' },
          body: JSON.stringify({ writer: writer, items: batch }) });
        if (!response.ok) throw new Error('Review sync failed');
        batch.forEach(function (row) { ack[row.id] = stamp(row); });
        localStorage.setItem(ackKey, JSON.stringify(ack));
      }
      delay = 5000;
    } catch (e) {
      schedule(delay);
      delay = Math.min(delay * 2, 300000);
    } finally {
      active = false;
      if (pending) { pending = false; schedule(0); }
    }
  }
  window.addEventListener('cfp-review-change', function () { schedule(300); });
  window.addEventListener('online', send);
  window.addEventListener('pageshow', send);
  window.addEventListener('storage', function (e) {
    if (e.key === 'cfpStudyHome.v1' || e.key === 'cfpGistId') schedule(300);
  });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) send(); });
  schedule(0);
})();
