// Practice copy ("CFP Study Lab LAB") builder — v2.119.1.
// Copies the app as it is in this checkout into an output folder that can be published as a multi-file Claude
// artifact, so Jack can try lab changes without touching the real app or his real progress.
//   node scripts/build_lab.mjs [outDir=/tmp/cfp-lab] [label]
// What differs from the real app, and nothing else:
//   - no service worker (artifacts refuse them) and no GitHub sync script (the lab never sees real progress);
//   - a fixed "PRACTICE COPY" ribbon with the version + label;
//   - no audio / video / slide PDFs / infographics (assets/ is left out: too large; the app shows them as missing).
// Prints the file list as JSON (as, path) ready for the artifact publish tool.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.resolve(process.argv[2] || '/tmp/cfp-lab');
const label = (process.argv[3] || '').replace(/[<>&"]/g, '');
const SKIP_DIRS = new Set(['.git', '.github', 'assets', 'dist', 'tests', 'scripts', 'content', 'docs', 'src', 'node_modules', 'lab']);
const KEEP_EXT = new Set(['.html', '.js', '.css', '.json', '.webmanifest', '.png', '.svg', '.woff2', '.ico']);
const SKIP_FILES = new Set(['sw.js', 'cfp-gist-sync.js', 'CLAUDE.md', 'README.md', 'notebooklm-video-prompts.md']);

const version = (fs.readFileSync(path.join(root, 'sw.js'), 'utf8').match(/VERSION = '([^']+)'/) || [])[1] || '?';
const files = [];
(function walk(dir, rel) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const r = rel ? rel + '/' + e.name : e.name;
    if (e.isDirectory()) { if (!SKIP_DIRS.has(e.name)) walk(path.join(dir, e.name), r); continue; }
    if (SKIP_FILES.has(r) || !KEEP_EXT.has(path.extname(e.name))) continue;
    files.push(r);
  }
})(root, '');

const SW_RE = /if\s*\(\s*'serviceWorker' in navigator\s*\)\s*\{[\s\S]*?\n\}\n|if\('serviceWorker' in navigator\)\{window\.addEventListener\('load',function\(\)\{navigator\.serviceWorker\.register\([^)]*\)[^}]*\}\);?\}/g;
const ribbon = '<div id="labRibbon" style="position:fixed;left:0;right:0;bottom:0;z-index:2147483000;pointer-events:none;text-align:center;font:600 10px/16px system-ui,sans-serif;letter-spacing:.08em;color:#fff;background:rgba(31,77,58,.92)">PRACTICE COPY · ' + version + (label ? ' · ' + label : '') + ' · progress here is not your real progress</div>';

fs.rmSync(out, { recursive: true, force: true });
let swLeft = 0;
for (const r of files) {
  const dst = path.join(out, r); fs.mkdirSync(path.dirname(dst), { recursive: true });
  if (path.extname(r) !== '.html') { fs.copyFileSync(path.join(root, r), dst); continue; }
  let h = fs.readFileSync(path.join(root, r), 'utf8');
  h = h.replace(SW_RE, '').replace(/<script src="(\.\.\/)?cfp-gist-sync\.js"><\/script>\n?/g, '');
  if (/serviceWorker\.register/.test(h)) swLeft++;
  if (r === 'index.html') {
    h = h.replace(/<title>CFP Study Home<\/title>/, '<title>CFP Study Lab LAB</title>\n<meta name="claude:search" content="Practice copy of a CFP exam study app. Flashcards, practice questions, calculation drills, course readers and one search across all of them. Sample progress only; used to try changes before they reach the real app.">');
    h = h.replace(/<\/body>\s*<\/html>[\s\0]*$/, ribbon + '\n</body>\n</html>\n');
  }
  fs.writeFileSync(dst, h);
}
if (swLeft) { console.error('build_lab: ' + swLeft + ' page(s) still register a service worker'); process.exit(1); }
const total = files.reduce((n, r) => n + fs.statSync(path.join(out, r)).size, 0);
fs.writeFileSync(path.join(out, 'LAB-BUILD.json'), JSON.stringify({ version, label, files: files.length, bytes: total }, null, 1));
console.error('build_lab: ' + files.length + ' files, ' + (total / 1048576).toFixed(1) + ' MB, ' + version + ' -> ' + out);
console.log(JSON.stringify(files.map((r) => ({ as: r, path: path.join(out, r) }))));
