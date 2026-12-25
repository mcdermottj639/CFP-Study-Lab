// Bugs found in the review of the December releases (v2.121.0 to v2.122.0). One test for each.
// Run: NODE_PATH=<folder with jsdom> node --test tests/december-review.test.cjs
'use strict';
const test = require('node:test'),
  assert = require('node:assert/strict');
const fs = require('node:fs'),
  path = require('node:path');
const { JSDOM } = require('jsdom');
const read = (file) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');

// Every style rule with the @media / @container condition around it, in file order.
function rules(css) {
  const out = [];
  (function walk(text, when) {
    for (let i = 0; i < text.length; ) {
      const open = text.indexOf('{', i);
      if (open < 0) return;
      let end = open + 1;
      for (let depth = 1; depth; end++) depth += text[end] === '{' ? 1 : text[end] === '}' ? -1 : 0;
      const head = text.slice(i, open).split(';').pop().trim(),
        body = text.slice(open + 1, end - 1);
      if (/^@(media|container|supports|layer)/.test(head)) walk(body, [...when, head]);
      else if (head[0] !== '@') out.push({ head, body, when: when.join(' ') });
      i = end;
    }
  })(css.replace(/\/\*[\s\S]*?\*\//g, ''), []);
  return out;
}
const page = read('index.html');
const shell = rules(read('study-shell.css')),
  app = rules([...page.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n')).concat(shell),
  reader = rules(read('study-learning.css'));
const matches = (el, selector) => {
  try {
    return el.matches(selector);
  } catch {
    return false; // ::before, ::backdrop and other selectors that are not about an element
  }
};
const value = (body, name) => body.match(new RegExp('(?:^|;)\\s*' + name + '\\s*:\\s*([^;!]+)'))?.[1].trim();
// The last rule wins here: the ones compared below are all equally specific or more.
const styled = (el, list, name, start, fits = () => true) =>
  list.reduce((now, r) => (fits(r) && matches(el, r.head) && value(r.body, name)) || now, start);
const palette = shell.filter((r) => /data-theme="dark"\]$/.test(r.head) && /--ink:/.test(r.body)).at(-1).body;
const plain = (color) => color.replace(/var\((--[\w-]+)\)/, (_, name) => value(palette, name));
function contrast(...colors) {
  const [a, b] = colors
    .map((c) => {
      const hex = plain(c).replace(/^#(.)(.)(.)$/, '#$1$1$2$2$3$3');
      assert.match(hex, /^#[0-9a-f]{6}$/i, c);
      const [r, g, b] = [1, 3, 5]
        .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
        .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05;
    })
    .sort((x, y) => y - x);
  return a / b;
}

test('Back closes an open cheat sheet and never leaves the app frozen under it', async () => {
  const { window } = new JSDOM(
    `<nav id="tabs"></nav><main class="wrap"><button>Lab</button></main>
     <div id="cheatWrap"><div class="cheatTools"><button>Listen</button><button>Close</button></div>
       <div id="cheatPrint"><div class="ck-top"><h1>Module 6</h1><p class="ck-meta">FP513</p></div>
         <ul class="ck-know"><li>Beta measures market risk.</li></ul></div></div>`,
    { url: 'https://example.test/index.html', runScripts: 'outside-only' },
  );
  window.openCheatSheet = window.closeCheatSheet = () => {};
  window.eval(read('study-learning.js'));
  window.history.pushState({ cfpSurface: 'studio' }, '', '#studio/today');
  window.history.pushState({ cfpSurface: 'studio' }, '', '#studio/map');
  // The Studio follows the address after every Back.
  let followed = '#studio/map';
  window.addEventListener('popstate', () => (followed = window.location.hash));
  const under = window.document.querySelector('.wrap'),
    sheet = window.document.getElementById('cheatWrap');
  window.openCheatSheet('FP513', 6);
  assert.ok(sheet.classList.contains('lessonMode') && under.inert, 'the page under a sheet waits');
  window.history.back();
  await new Promise((done) => setTimeout(done, 60));
  assert.ok(!sheet.classList.contains('lessonMode'), 'Back closes the sheet');
  assert.equal(under.inert, false, 'the page answers taps again');
  assert.equal(window.location.hash, '#studio/map', 'and stays where the sheet was opened');
  assert.equal(followed, '#studio/map');
  // With no sheet open, Back moves through the app as before.
  window.history.back();
  await new Promise((done) => setTimeout(done, 60));
  assert.equal(window.location.hash, '#studio/today');
  window.close();
});

test('dark theme: every status pill stays readable', () => {
  const inline = new Set([...page.matchAll(/class="pill" style="(background:#[0-9a-f]{6};color:[^"$]+)"/g)].map((m) => m[1]));
  for (const color of page.match(/col=dl<0\?'(#\w+)':\(dl<=14\?'(#\w+)':'(#\w+)'\)/).slice(1)) inline.add('background:#f4ecdf;color:' + color);
  for (const s of ['background:#e7f7ef;color:var(--good)', 'background:#fdecea;color:var(--bad)']) inline.add(s); // the readiness result
  assert.ok(inline.size >= 8, [...inline].join(' | '));
  const { document } = new JSDOM('<html data-theme="dark"><body><span class="pill">x</span></body></html>').window;
  const pill = document.querySelector('.pill');
  for (const style of inline) {
    pill.setAttribute('style', style);
    // Only an !important rule beats a color that is written on the element itself.
    const over = (name) => (r) => !r.when && new RegExp('(?:^|;)\\s*' + name + '\\s*:[^;]*!important').test(r.body);
    const text = styled(pill, app, 'color', value(style, 'color'), over('color')),
      back = styled(pill, app, 'background', value(style, 'background'), over('background')).replace('transparent', 'var(--card)');
    assert.ok(contrast(text, back) >= 4.5, `${style} gives ${contrast(text, back).toFixed(1)}:1`);
  }
});

test('dark theme: Shuffle and the read-aloud button keep white text on a strong color', () => {
  const { document } = new JSDOM(
    '<html data-theme="dark"><body><div class="flashopts"><button class="on">Shuffle</button></div><button class="tts-btn speaking">Stop</button></body></html>',
  ).window;
  const list = app.filter((r) => !r.when);
  for (const button of document.querySelectorAll('button')) {
    const back = styled(button, list, 'background', 'var(--brand)');
    assert.ok(contrast('#fff', back) >= 4.5, `${button.textContent}: ${contrast('#fff', back).toFixed(1)}:1 on ${back}`);
  }
});

test('readers: a table stacked for a phone keeps its labels, and wide tables keep white on the dark band', () => {
  const { document } = new JSDOM(
    `<html class="learningReader"><body><div id="rdrWrap"><div class="tbl-scroll"><table class="rt-stack"><tbody>
     <tr><th>High Frequency</th></tr></tbody></table></div></div></body></html>`,
  ).window;
  const th = document.querySelector('th');
  // Conditions that hold on a screen this wide. A container query has no width here, so it is left out.
  const at = (width) => (r) => !/@container/.test(r.when) && [...r.when.matchAll(/(max|min)-width: ?(\d+)px/g)].every(([, side, px]) => (side === 'max' ? width <= +px : width >= +px));
  // The stacked card is #fffdf8 (responsive-tables.js) and its cells are transparent.
  assert.match(read('responsive-tables.js'), /max-width:560px[\s\S]*background:var\(--card,#fffdf8\)/);
  assert.ok(contrast(styled(th, reader, 'color', '#000', at(390)), '#fffdf8') >= 4.5, 'phone');
  assert.ok(contrast(styled(th, reader, 'color', '#000', at(960)), styled(th, reader, 'background', '#fff', at(960))) >= 4.5, 'wide');
});

test('readers: key-law lines read as sentences and long source titles wrap', () => {
  assert.match(read('apps/fp511-reading.html'), /\.kl li \{[^}]*display: flex/, 'the lesson itself is untouched');
  const { document } = new JSDOM(
    '<html class="learningReader"><body><div id="rdrWrap"><ul class="kl"><li>Notify within <strong>60 days</strong></li></ul><span class="srcref">x</span></div></body></html>',
  ).window;
  assert.equal(styled(document.querySelector('li'), reader, 'display', 'flex'), 'block');
  assert.equal(styled(document.querySelector('.srcref'), reader, 'white-space', 'nowrap'), 'normal');
});
