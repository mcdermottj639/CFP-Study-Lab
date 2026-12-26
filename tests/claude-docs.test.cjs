'use strict';
// Guards the short project page and the notes it points to (split on December 24, 2026): the page stays short, the
// rules stay on it word for word, and the moved text is unchanged. Reads notes only, never app code.
// The page is a proposal until Jack says yes: then docs/claude/proposed-page.md becomes CLAUDE.md, and this test guards that.
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const DIR = 'docs/claude';
const PROPOSED = DIR + '/proposed-page.md';
const page = read(fs.existsSync(path.join(root, PROPOSED)) ? PROPOSED : 'CLAUDE.md');
const notes = fs.readdirSync(path.join(root, DIR)).filter((f) => f.endsWith('.md') && f !== 'proposed-page.md');
const BUDGET = 25000;
const RULES = [
  "**Never commit the PDF or extracted text** (repo is public).",
  "never import the textbook's Madison case or practice questions.",
  "never commit it** (repo is public)",
  "never Kaplan/textbook wording",
  "The browser has write-only access through `public.cfp_submit_review`.",
  "Keep the sync ID, credential and question text out of the repository.",
  "never in the repo)",
  "is the ONE served file allowed to contain `https://`.",
  "Never silently generate financial rules or missing courses.",
  "history is never deleted.",
  "**never a pass probability**",
  "never by rewriting `q.q`.**",
  "readers are the COMPLETE visualized source of truth.**",
  "**Nothing reaches `main` until Jack says \"ship\" in a chat**",
  "should be bumped together",
  "**Never hand-edit `index.html`**",
  "flag those instead."
];

test('the page every chat loads stays short', () => {
  assert.ok(page.length <= BUDGET, `it is ${page.length} characters, the limit is ${BUDGET}. Put release notes and reference text in ${DIR}/.`);
});

test('the rules are on it, word for word', () => {
  const flat = page.replace(/^\s*(?:>\s?)+/gm, '').replace(/\s+/g, ' ');
  for (const r of RULES) assert.ok(flat.includes(r), 'missing rule: ' + r);
});

test('it sends you to every notes file, and every file it names exists', () => {
  const named = new Set((page.match(new RegExp(DIR + '/[a-z-]+\\.md', 'g')) || []).map((x) => x.slice(DIR.length + 1)));
  for (const f of named) assert.ok(notes.includes(f), `it names ${DIR}/${f}, which does not exist`);
  for (const f of notes) assert.ok(page.includes(f), `it does not mention ${f}`);
  for (const f of notes) assert.match(read(`${DIR}/${f}`), /ARCHIVE \/ REFERENCE — not default context/, f);
});

test('the moved text is unchanged: every block in MIGRATION.json still has its hash', () => {
  const m = JSON.parse(read(`${DIR}/MIGRATION.json`));
  let next = 1;
  for (const b of m.blocks) {
    assert.equal(b.origLines[0], next, 'blocks cover the original in order, with no gap and no overlap');
    assert.equal(b.origLines[1] - b.origLines[0] + 1, b.lines);
    next = b.origLines[1] + 1;
    if (b.edited) continue;                                    // changed on purpose in that release
    const lines = read(b.file).split('\n'), at = lines.indexOf(`<!-- original lines ${b.origLines.join('-')} -->`) + 1;
    assert.ok(at > 0, `${b.file}: the marker for original lines ${b.origLines.join('-')} is gone`);
    const hash = crypto.createHash('sha256').update(lines.slice(at, at + b.lines).join('\n')).digest('hex');
    assert.equal(hash, b.sha256, `${b.file}: original lines ${b.origLines.join('-')} changed. If that was on purpose, add "edited": "<release>" to this block in ${DIR}/MIGRATION.json`);
  }
  assert.equal(next, m.sourceLines + 1, 'blocks cover every original line');
});
