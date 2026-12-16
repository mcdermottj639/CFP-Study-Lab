// FP513 Studio • supplemental exercises, models and client practice.
const all = course.flatMap((m) => m.los),
  topics = Object.fromEntries(all.map((x) => [x.id, x.name]));
const $ = (s) => document.querySelector(s),
  paths = {
    today: 'M3 10 12 3l9 7v10H3z M9 20v-7h6v7',
    map: 'M3 6 9 3l6 3 6-3v15l-6 3-6-3-6 3z M9 3v15M15 6v15',
    lesson: 'M12 6C9 3 5 3 2 4v15c3-1 7-1 10 2 3-3 7-3 10-2V4c-3-1-7-1-10 2v15',
    quiz: 'M9 4H5v17h14V4h-4M9 2h6v4H9z M8 13l3 3 5-6',
    lab: 'M8 3h8 M10 3v6l-7 11q9 3 18 0L14 9V3 M7 14h10',
    progress: 'M4 20V10m5 10V4m6 16v-7m5 7V7',
    arrow: 'M4 12h16m-7-7 7 7-7 7',
    chev: 'M9 5l7 7-7 7',
    clock: 'M12 3a9 9 0 1 0 .01 0M12 7v5l4 2',
    search: 'M10 3a7 7 0 1 0 .01 0 M15 15l6 6',
    check: 'M4 13l5 5L20 6',
    save: 'M5 3h14v18l-7-5-7 5z',
    retry: 'M3 10a9 9 0 1 1 2 8M3 4v6h6',
    star: 'M12 2l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z',
    play: 'M7 3l14 9-14 9z',
    up: 'M4 19 19 4M5 4h14v14',
    back: 'M20 12H4m7-7-7 7 7 7',
  };
const icon = (k, c = '') =>
  `<svg class="ico ${c}" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.8"><path d="${paths[k]}"/></svg>`;
Object.assign(paths, {
  clients: 'M3 4h18v13H9l-6 4V4z M7 9h10 M7 13h6',
  help: 'M12 2a10 10 0 1 0 .01 0M9 9a3 3 0 1 1 5 2c-2 1-2 2-2 3M12 17v.2',
  moon: 'M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z',
  sun: 'M12 7a5 5 0 1 0 .01 0M12 2v2M12 20v2M22 12h-2M4 12H2M5 5l1.5 1.5M19 5l-1.5 1.5M5 19l1.5-1.5M19 19l-1.5-1.5',
  trend: 'M2 18l7-7 4 4 9-10M15 5h7v7',
  cross: 'M6 6l12 12M18 6 6 18',
  flag: 'M5 22V3l14 3-14 6',
  volume: 'M4 9h4l6-5v16l-6-5H4z M17 8q4 4 0 8 M20 5q6 7 0 14',
  stack: 'm2 8 10-5 10 5-10 5z M2 12l10 5 10-5M2 16l10 5 10-5',
});
const names = {
    today: 'Today',
    map: 'Course',
    lab: 'Calc Lab',
    quiz: 'Practice',
    clients: 'Clients',
    progress: 'Progress',
  },
  mini = { ...names, lab: 'Lab' },
  esc = (s) =>
    String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const B = (t, a, c = 'btn', i = '', attrs = '') =>
    `<button class="${c}" onclick="${esc(a)}" ${attrs}>${t}${i ? icon(i) : ''}</button>`,
  I = (i, txt, a) => B(icon(i), a, 'sq', '', `aria-label="${txt}" title="${txt}"`),
  go = (k) => `navTo('${k}')`,
  link = (t, a, i = 'chev') => B(t, a, 'link', i),
  cta = (t, a) => B(t, a, 'btn primary', 'arrow'),
  ey = (t, c = '') => `<div class="ey ${c}">${t}</div>`,
  tag = (t, c = '') => `<span class="tag ${c}">${t}</span>`,
  lead = (a, b, x = '', hint = '') =>
    `<div class="lead"><div>${ey(a, 'blue')}<h1>${b}</h1>${hint ? '<p class="intro">' + hint + '</p>' : ''}</div>${x}</div>`,
  head = (t, x = '') => `<div class="split head"><h2>${t}</h2>${x}</div>`,
  bar = (p, c = 'var(--blue)') => `<div class="bar"><i style="width:${p}%;background:${c}"></i></div>`,
  action = (i, t, s, a, x = '', c = '') =>
    B(
      `<span class="stamp ${c}">${paths[i] ? icon(i) : i}</span><span class="flex"><b>${t}</b><small>${s}</small></span>${x}`,
      a,
      'action',
      'chev',
    ),
  money = (v) => v.toLocaleString('en-US', { style: 'currency', currency: 'USD' }),
  pcts = (v) => v.toFixed(2) + '%',
  block = (t, s) => `<div class="stack compact"><b>${t}</b><p>${s}</p></div>`,
  expl = (n, t, s) => `<div class="expl"><span class="stamp">${n}</span><div><b>${t}</b><p>${s}</p></div></div>`,
  tabs = (list, on, cb) =>
    `<div class="pill">${list.map((s, i) => B(s, cb(i), i === on ? 'on' : '', '', `aria-pressed="${on === i}"`)).join('')}</div>`;
const logo = `<svg viewBox="0 0 38 38" aria-hidden="true"><rect width="38" height="38" rx="11" fill="#2853dc"/><g fill="white"><path d="M12 30l2-13h9l2 13zm1-15 1-5 4.5-4 4.5 4 1 5z"/><path d="m3 9 9 2v2l-9 2zm31 0-9 2v2l9 2z" opacity=".78"/><path d="M9 29h19v2H9z"/></g><path fill="#2853dc" d="m13 21 11-2 .5 3-12 2zM17 26h3v5h-3z"/><path fill="#ffb148" d="M16 11h5v3h-5z"/></svg><span>CFP <em>Study Lab</em></span>`;
let page = 'today',
  lastPage = 'today',
  mode = 0,
  mod = 3,
  id = '4.1.1',
  selection = -1,
  checked = false,
  confidence = -1,
  marked = new Set(),
  historyLog = [],
  responses = {},
  confNames = ['Guess', 'Unsure', 'Certain'],
  filter = '',
  session = 0,
  resume = '',
  target = 0,
  trial = 0,
  answer = -1,
  certainty = -1,
  feedback = false,
  step = 0,
  fix = -1,
  stage = 0,
  caseno = 0,
  showReply = false,
  reply = ['', '', ''],
  rubrics = [[], [], []],
  insight = 0,
  topic = 0,
  reading = false,
  checkSet = [],
  previous = {},
  timeline = 0,
  clock = 0;
const startTime = performance.now();
let lastTick = startTime,
  activity = lastTick;
['pointerdown', 'input', 'keydown', 'scroll'].forEach((t) =>
  addEventListener(t, () => (activity = performance.now()), { capture: true, passive: true }),
);
setInterval(() => {
  let t = performance.now();
  if (studioVisible() && t - activity < 60000 && t - lastTick < 3000) clock += (t - lastTick) / 1000;
  lastTick = t;
  if ($('#clock')) $('#clock').textContent = clockText();
}, 1000);
function clockText() {
  return Math.floor(clock / 60) + ':' + String(Math.floor(clock % 60)).padStart(2, '0');
}
const models = [
    { y: 6, c: 4, n: 5 },
    { a: 12, b: 16, w: 50, r: -0.5 },
    { m: 3.2, t: 4, r: 25 },
  ],
  defaults = JSON.parse(JSON.stringify(models)),
  labNames = ['Bond price', 'Portfolio risk', 'After tax'];
function begin(duration) {
  session = duration;
  predict = -1;
  mode = 0;
  models[0] = { ...defaults[0] };
  stage = 0;
  trial = 0;
  step = 0;
  fix = -1;
  resetAnswer();
  if (duration === 3) {
    mixed();
    return;
  }
  if (duration === 25) {
    openCase(0);
    return;
  }
  resume = 'lesson';
  navTo('lesson', true);
}
function mixed() {
  session = 3;
  let pool = all.filter((o) => !responses[o.id]);
  if (pool.length < 3) pool = all;
  let remaining = pool.slice();
  checkSet = [];
  while (checkSet.length < 3) {
    let x = remaining[Math.floor(Math.random() * remaining.length)];
    checkSet.push(x.id);
    remaining = remaining.filter((y) => y.id !== x.id);
    let next = remaining.filter((y) => !checkSet.some((z) => z[0] === y.id[0]));
    if (next.length >= 3 - checkSet.length) remaining = next;
  }
  openCheck(checkSet[0], true);
}
let selectedModule = false;
function openMod(i) {
  mod = i;
  navTo('map', true, true);
  if (phone()) $('.moduleBack')?.focus({ preventScroll: true });
  else otherPane();
}
function coursePage() {
  const m = course[mod], n = Object.keys(responses).length, d = homeData();
  const rows = course.map((unit, i) => {
    const num = i + 1, selected = i === mod, next = d.focus?.mod === num;
    const done = unit.los.filter(o => responses[o.id]).length;
    const note = i === 8 ? 'Apply what you’ve learned' :
      done ? done + ' of ' + unit.los.length + ' checks tried' : unit.los.length + ' objectives';
    const stamp = String(num).padStart(2, '0');
    return B(
      `<span class="stamp">${stamp}</span><span class="flex"><b>${unit.title}</b><small>${note}</small></span>` +
        (next ? tag('Up next', 'green') : ''), `openMod(${i})`, 'action unit' + (selected ? ' picked' : ''),
      'chev', selected ? 'aria-current="true"' : '');
  }).join('');
  return [
    `${lead('FP513 · Investment planning', 'Course roadmap', duoTools(), 'Choose a module for lessons and practice.')}
<section class="courseSummary"><div class="split"><b>Quick checks</b><b>${n} / 48</b></div>${bar((n / 48) * 100)}
<small>Practice on this device. Course scores stay separate.</small></section>
<section class="unitList">${rows}</section>`,
    `<div class="moduleLead">${B(icon('back') + 'All modules', "navTo('map',true)", 'link moduleBack')}${lead('Module ' + (mod + 1) + ' of 9', m.title)}</div>${moduleTools(mod + 1)}${mod === 8 ? `<section class="hero">${art}${ey('Studio · Three decisions')}<h2 class="serif">The Ellis<br>family</h2>${B('Meet the clients', 'openCase(0)', 'btn', 'arrow')}</section><p>The family needs money before a bond matures, holds two volatile funds and is comparing taxable and exempt income. Explain the risks, calculate the tradeoffs and decide what to ask next.</p>` : `<section class="card"><h3>Quick checks by topic</h3>${m.los.map((o, j) => action(o.id, o.name, responses[o.id] ? (responses[o.id].hit ? 'Last check correct' : 'Review the reasoning') : 'Try a question', `openCheck('${o.id}')`, responses[o.id] ? icon(responses[o.id].hit ? 'check' : 'retry') : '', responses[o.id]?.hit ? 'mint' : '')).join('')}</section>${cta('Try all checks in this module', `checkSet=course[mod].los.map(o=>o.id);openCheck(checkSet[0],true)`)}${mod === 3 ? link('Guided bond lesson', 'begin(10)') : mod === 5 ? link('Model portfolio risk', 'openLab(1)') : mod === 6 ? link('Compare after-tax yields', 'openLab(2)') : ''}`}${link('Browse all 48 quick checks', go('saved'), 'search')}`,
  ];
}
function resetAnswer() {
  answer = -1;
  certainty = -1;
  feedback = false;
}
function openCheck(k, keep = false) {
  if (!keep) checkSet = [];
  mod = +k[0] - 1;
  id = k;
  selection = -1;
  checked = false;
  confidence = -1;
  resume = 'check';
  navTo('check', true);
}
function confSelect(v, fn) {
  return `<div class="stack compact">${ey('Confidence · optional')}<div class="grid tri">${confNames.map((n, i) => B(n, `${fn}=${i};draw()`, 'btn ' + (v === i ? 'on' : ''), '', `aria-pressed="${v === i}"`)).join('')}</div></div>`;
}
function choices(options, pick, done, right, k) {
  return `<div class="stack compact">${options.map((t, i) => B(`<span class="letter">${'ABCD'[i]}</span><span class="flex">${esc(t)}</span>${done && right === i ? icon('check') : done && pick === i ? icon('cross') : ''}`, `${k}=${i};draw()`, 'choice ' + (done ? (right === i ? 'good' : i === pick ? 'bad' : '') : pick === i ? 'on' : ''), '', `aria-pressed="${pick === i}" ${done ? 'disabled' : ''}`)).join('')}</div>`;
}
function saveBtn(k) {
  return B(marked.has(k) ? icon('check') + 'Saved' : icon('save') + 'Save', `toggleSaved('${k}')`, 'link');
}
function toggleSaved(k) {
  marked.has(k) ? marked.delete(k) : marked.add(k);
  saveBookmarks(k);
  draw();
}
function addLog(k, hit, conf, picked, correct, label = '') {
  const item = { k, conf, choice: k.startsWith('drill') ? answer : selection, at: Date.now(), uid: uid() };
  historyLog.unshift({ ...item, hit, picked, correct, label });
  writeLog();
}
function markCheck() {
  if (checked || selection < 0) return;
  let q = bank[id];
  checked = true;
  let hit = q.correct === selection;
  responses[id] = { hit };
  addLog(id, hit, confidence, q.answers[selection], q.answers[q.correct]);
  draw();
  otherPane();
}
function nextCheck() {
  let i = checkSet.indexOf(id);
  if (i >= 0 && i < checkSet.length - 1) openCheck(checkSet[i + 1], true);
  else {
    resume = '';
    navTo('progress', true);
  }
}
function quickCheck() {
  let q = bank[id],
    next = checkSet.indexOf(id) + 1,
    clocked = next > 0;
  return [
    `${lead('Objective ' + id + (clocked ? ' &nbsp; · &nbsp; ' + next + ' / ' + checkSet.length : ''), topics[id], duoTools())}
<div class="split">${link('Module ' + (mod + 1), 'openMod(' + mod + ')', 'map')}${saveBtn(id)}</div><h2>${esc(q.ask)}</h2>${choices(q.answers, selection, checked, q.correct, 'selection')}
${checked ? `<div class="split">${tag(selection === q.correct ? 'Correct' : 'Review this one', selection === q.correct ? 'green' : 'rust')}${link('See reasoning', 'otherPane()')}</div>` : confSelect(confidence, 'confidence') + B('Check answer', 'markCheck()', 'btn primary', 'arrow', selection < 0 ? 'disabled' : '')}`,
    checked
      ? `<section class="card stack">${ey('Your answer · ' + (confNames[confidence] || 'Confidence skipped'))}<h2 class="${selection === q.correct ? 'green' : 'rust'}">${selection === q.correct ? 'That’s right.' : 'Check the reasoning.'}</h2><h3>${esc(q.answers[q.correct])}</h3><p>${esc(q.why)}</p><div class="card warm stack compact">${ey('Say it to a client')}<p class="serif talk" style="color:var(--ink)">“${esc(q.say)}”</p></div><a href="${esc(q.source)}" target="_blank" rel="noreferrer" class="small">Read the source ↗</a>${cta(clocked && next < checkSet.length ? 'Next question' : 'See my results', 'nextCheck()')}${link('Try this again', `openCheck('${id}',true)`, 'retry')}</section>${checkTools(id)}`
      : `<section class="card soft stack">${ey('Recall before looking')}<h2>What would you say on a call?</h2><p>Decide which fact matters most. Give your reason in one sentence, then choose an answer.</p><p class="small">The worked answer, source and client wording appear after you check.</p></section>${link('Mix three modules', 'mixed()', 'stack')}${checkTools(id)}`,
  ];
}

const f = (n) => (Math.abs(n) < 0.0001 ? 0 : n).toFixed(2),
  risk = ({ a, b, w, r }) =>
    Math.sqrt(
      Math.max(0, (((100 - w) * a) / 100) ** 2 + ((w * b) / 100) ** 2 + (2 * w * (100 - w) * a * b * r) / 10000),
    );
function graph(o) {
  const { a, b, w, r } = o,
    z = risk(o),
    sync = risk({ ...o, r: 1 }),
    top = Math.ceil((Math.max(a, b) + 1) / 5) * 5,
    X = (v) => 38 + v * 3.64,
    Y = (v) => 191 - (v / top) * 166,
    x = X(w),
    y = Y(z),
    curve = Array.from(
      { length: 101 },
      (_, i) => (i ? 'L' : 'M') + f(X(i)) + ' ' + f(Y(risk({ ...o, w: i }))),
    ).join(''),
    mx = Math.max(76, Math.min(x, 366));
  return `<div class="split"><div><div class="micro">Portfolio risk · σ</div><div class="type large">${f(z)}<span class="green">%</span></div></div><div style="text-align:right"><small>vs. ρ = +1</small><h2 class="green">${sync - z > 0.004 ? '−' + f(sync - z) : '0.00'} pp</h2></div></div>
<svg class="plot" viewBox="0 0 430 225" role="img" aria-label="Risk for each weight of asset B. At ${w}% B, volatility is ${f(z)}%, versus ${f(sync)}% if perfectly correlated.">
<defs><linearGradient id="wash" x2="0" y2="1"><stop stop-color="#00d6b2" stop-opacity=".36"/><stop offset="1" stop-color="#00d6b2" stop-opacity=".01"/></linearGradient><pattern id="mesh" width="7" height="7" patternUnits="userSpaceOnUse"><circle r="1.2" cx="1.2" cy="1.2" fill="var(--teal)" opacity=".28"/></pattern></defs>
${[0, 1, 2, 3, 4].map((i) => `<path d="M38 ${Y((top * i) / 4)}H402M${X(i * 25)} 25V191" stroke="var(--line)" stroke-dasharray="${i ? '3 4' : '0'}"/><text x="30" y="${Y((top * i) / 4) + 4}" fill="var(--sub)" text-anchor="end" font-size="13">${(top * i) / 4}</text><text x="${X(i * 25)}" y="214" text-anchor="middle" fill="var(--sub)" font-size="13">${i === 0 ? 'All A' : i === 4 ? 'All B' : i * 25 + '% B'}</text>`).join('')}
<path d="${curve}V191H38Z" fill="url(#wash)"/><path d="${curve}L38 ${Y(a)}Z" fill="url(#mesh)"/><path d="M38 ${Y(a)}L402 ${Y(b)}" stroke="var(--orange)" stroke-width="2.5" stroke-dasharray="6 5"/>
<path d="${curve}" stroke="var(--teal)" stroke-width="3.4" fill="none" stroke-linecap="round"/>
<path d="M${x} ${Y(sync)}V191" stroke="var(--teal)" stroke-width="1.5" stroke-dasharray="3 3"/><circle cx="${x}" cy="${Y(sync)}" r="4" fill="var(--orange)"/>
<circle cx="${x}" cy="${y}" r="15" fill="var(--cyan)" opacity=".38"/><circle cx="${x}" cy="${y}" r="7" fill="var(--teal)" stroke="var(--bg)" stroke-width="3"/>
<g transform="translate(${mx},${y < 41 ? y + 26 : y - 28})"><rect x="-34" y="-13" width="68" height="25" rx="7" fill="var(--ink)"/><text y="4" text-anchor="middle" fill="var(--bg)" font-size="14" font-weight="700">${f(z)}%</text></g></svg>
<div class="line sub"><span class="reading"><i class="dot"></i> ρ = ${f(r)}</span><span class="reading"><i class="dash"></i> Perfect sync</span><small>${100 - w}/${w} mix</small></div>`;
}
function price(c, y, n) {
  let sum = 0;
  for (let t = 1; t <= n * 2; t++) sum += (5 * c + (t === 2 * n ? 1000 : 0)) / (1 + y / 200) ** t;
  return sum;
}
const valuation = ({ c, y, n }) => price(c, y, n);
function priceGraph(o) {
  let { c, y, n } = o,
    v = valuation(o),
    p = (t) => price(c, t, n),
    hi = p(0),
    lo = p(12),
    X = (t) => 54 + t * 30,
    Y = (t) => 23 + (130 * (hi - p(t))) / (hi - lo),
    points = Array.from({ length: 61 }, (_, i) => X(i / 5) + ',' + Y(i / 5)).join(' '),
    x = X(y),
    pt = Y(y),
    tx = Math.max(100, Math.min(380, x)),
    ty = pt > 62 ? pt - 31 : pt + 32;
  return `<div class="split"><div><div class="ey">Bond value</div><div class="num">${money(v)}</div></div><div class="right">${tag(Math.abs(v - 1000) < 0.001 ? 'At par' : v < 1000 ? 'Discount' : 'Premium', v < 999.99 ? 'rust' : 'green')}<small style="margin-top:4px">${money(v - 1000)} vs. par</small></div></div>
<svg viewBox="0 0 440 191" role="img" aria-label="Price falls as market yield rises. At ${y}%, this bond is worth ${money(v)}."><defs><linearGradient id="bondShade" x2="0" y2="1"><stop stop-color="#5f91ff" stop-opacity=".39"/><stop offset="1" stop-color="#5f91ff" stop-opacity=".025"/></linearGradient></defs>
<g font-size="13" fill="var(--sub)">${[0, 3, 6, 9, 12].map((t) => `<path d="M${X(t)} 20v136" stroke="var(--line)" stroke-dasharray="3 4"/><text x="${X(t)}" y="180" text-anchor="middle">${t}%</text>`).join('')}
${[0, c, 12].map((t) => `<path d="M54 ${Y(t)}H414" stroke="${t === c ? 'var(--orange)' : 'var(--line)'}" stroke-width="${t === c ? 1.9 : 1}" stroke-dasharray="5 4"/><text x="46" y="${Y(t) + 4}" text-anchor="end">${money(Math.round(p(t))).slice(0, -3)}</text>`).join('')}</g>
<polygon points="54,156 ${points} 414,156" fill="url(#bondShade)"/><polyline points="${points}" fill="none" stroke="var(--blue)" stroke-width="3.5" stroke-linecap="round"/><path d="M${x} ${pt}V156" stroke="var(--blue)" stroke-width="1.6" stroke-dasharray="4 4"/><circle cx="${x}" cy="${pt}" r="14" fill="#507dea" opacity=".19"/><circle cx="${x}" cy="${pt}" r="6.5" fill="#3359e0" stroke="white" stroke-width="3"/><g transform="translate(${tx} ${ty})"><rect x="-38" y="-13" width="76" height="25" rx="8" fill="var(--ink)"/><text font-size="13" y="4" font-weight="bold" fill="var(--bg)" text-anchor="middle">${pcts(y)}</text></g></svg>`;
}
function slider(k, t, key, low, high, step, unit = '%') {
  let v = models[k][key];
  return `<label class="slider"><span class="split"><b>${t}</b><output id="out${key}">${key === 'r' && k === 1 ? f(v) : v}${unit}</output></span><input type="range" style="--v:${(100 * (v - low)) / (high - low)}%" min="${low}" max="${high}" step="${step}" value="${v}" aria-label="${t}" oninput="updateModel(${k},'${key}',this,'${unit}')"></label>`;
}
function updateModel(k, key, input, u) {
  let val = +input.value;
  models[k][key] = val;
  $('#out' + key).textContent = (key === 'r' && k === 1 ? f(val) : val) + u;
  input.style.setProperty('--v', (100 * (val - input.min)) / (input.max - input.min) + '%');
  let o = models[k];
  $('#visual').innerHTML = [priceGraph, graph, taxGraph][k](o);
  if ($('#numbers')) $('#numbers').innerHTML = breakdown(k);
  if ($('#experiment')) {
    let active = document.activeElement,
      pressed = [...document.querySelectorAll('#experiment button')].indexOf(active);
    $('#experiment').innerHTML = experiment(k);
    if (pressed >= 0) document.querySelectorAll('#experiment button')[pressed].focus({ preventScroll: true });
  }
  if ($('#meaning')) $('#meaning').textContent = explain(o);
}
function explain({ c, n, y }) {
  return `The coupon stays at ${money(c * 5)} every six months. ${y > c ? 'Buyers need a discount to earn ' + y + '%.' : y < c ? 'Buyers pay a premium for the higher coupon.' : 'The coupon matches the yield, so price equals par.'}`;
}
function miniBond() {
  let m = models[0];
  return `<div class="split"><b class="small">${m.n} yr &nbsp;·&nbsp; ${m.c}% coupon &nbsp;·&nbsp; $1,000 face</b><span class="legend"><span><i></i>Par</span></span></div><div id="visual" class="chart">${priceGraph(m)}</div>${slider(0, 'Market yield', 'y', 0, 12, 0.25)}<p class="callout small" id="meaning">${explain(m)}</p>`;
}
function taxGraph({ m, r, t }) {
  let net = t * (1 - r / 100);
  let size = Math.max(m, t);
  return `<div class="stack"><div>${ey('Equivalent taxable yield')}<div class="num">${pcts(m / (1 - r / 100))}</div></div>${[
    [m, 'Exempt', 'var(--teal)'],
    [net, 'Taxable after tax', 'var(--blue)'],
  ]
    .map(
      ([v, title, c]) =>
        `<div class="stack compact"><div class="split"><b>${title}</b><b>${money(500 * v)}</b></div><div class="bar" style="height:16px;display:flex"><i style="width:${(100 * v) / size}%;background:${c}"></i>${title === 'Exempt' ? '' : `<i style="background:repeating-linear-gradient(45deg,#e9ab78 0 3px,#ffdcbc 3px 6px);width:${(100 * (t - net)) / size}%"></i>`}</div></div>`,
    )
    .join(
      '',
    )}<p class="small">Annual interest kept on $50,000. Stripes show ${money(500 * (t - net))} in taxes.</p><div class="card mint"><h3>${Math.abs(m - net) < 0.00001 ? 'Same annual income' : (m > net ? 'Exempt' : 'Taxable') + ' pays ' + money(500 * Math.abs(m - net)) + ' more after tax'}</h3></div></div>`;
}
function breakdown(k) {
  let { c, y, n } = models[0],
    p = valuation(models[0]),
    principal = 1000 / (1 + y / 200) ** (2 * n),
    { a, b, w, r } = models[1],
    A = (1 - w / 100) * a,
    D = (w / 100) * b,
    z = risk(models[1]),
    t = models[2];
  return [
    `${expl(1, 'Use half-year periods', n + ' years × 2 = ' + n * 2 + ' payments. The rate per payment is ' + y + '% ÷ 2 = ' + y / 2 + '%.')}${expl(2, 'Discount each coupon', 'A ' + c + '% coupon on $1,000 gives ' + money(c * 5) + ' twice a year. Discount each payment and add the results.')}<div class="eq">Sum ${money(c * 5)} ÷ (${+(1 + y / 200).toFixed(5)})ᵗ<br>t = 1 … ${n * 2} → ${money(p - principal)}</div>${expl(3, 'Add the principal', 'The final $1,000 is discounted over all ' + 2 * n + ' periods.')}<div class="eq">$1,000 ÷ (${+(1 + y / 200).toFixed(5)})^${n * 2} = ${money(principal)}</div><div class="card tint stack compact"><b>Today’s price · rounded once</b><div class="num">${money(p)}</div><div class="bar" style="height:10px;background:var(--teal)"><i style="width:${((p - principal) / p) * 100}%"></i></div><div class="split small"><b class="blue">Coupons</b><b class="green">Principal</b></div></div>`,
    `${expl(1, 'Weight each fund’s risk', 'Multiply each fund’s volatility by its share of the portfolio. The results are in percentage points.')}<div class="eq">A = ${100 - w}% × ${a} = ${f(A)}<br>B = ${w}% × ${b} = ${f(D)}</div>${expl(2, 'Account for correlation', 'The symbol ρ measures how closely the funds move together. The term 2ρAB adjusts the combined risk before you take the square root.')}<div class="eq">σ = √(A² + B² + 2ρAB)<br>= √(${f(A * A)} + ${f(D * D)} + (${f(2 * r * A * D)}))<br>= ${pcts(z)}</div><p class="callout">${r === 1 ? 'At +1, the weighted volatilities add.' : 'The mix has ' + f(A + D - z) + ' percentage points less volatility than at +1 correlation.'}</p>`,
    `${expl(1, 'Find the share kept', 'Under a hypothetical flat ' + t.r + '% tax on interest, the family keeps ' + (100 - t.r) + ' cents per dollar.')}${expl(2, 'Work backward', 'Divide exempt income by the fraction kept to find the taxable yield that would match it.')}<div class="eq">${pcts(t.m)} ÷ ${f(1 - t.r / 100)} = ${pcts(t.m / (1 - t.r / 100))}</div>${expl(3, 'Check the actual quote', pcts(t.t) + ' × ' + f(1 - t.r / 100) + ' = ' + pcts(t.t * (1 - t.r / 100)) + ' after tax. Compare that with ' + pcts(t.m) + ' exempt.')}<p class="callout">Check maturity, credit risk, account type and liquidity before drawing a conclusion.</p>`,
  ][k];
}
function openLab(k) {
  mode = k;
  navTo('lab', true);
}
function experiment(k) {
  let opts = [
      [2, 4, 8],
      [-1, 0, 1],
      [10, 20, 40],
    ][k],
    title = [
      'How does a different yield change the price?',
      'What if only correlation changes?',
      'What if the tax rate changes?',
    ][k],
    key = k === 0 ? 'y' : 'r';
  return `<div class="card soft stack compact">${ey('Predict before you tap')}<h3>${title}</h3>${tabs(
    opts.map((n) => (k === 1 ? (n === 1 ? '+1' : n === 0 ? '0' : '−1') : n + '%')),
    opts.indexOf(models[k][key]),
    (i) => 'applyPreset(' + k + ',' + opts[i] + ')',
  )}</div>`;
}
function applyPreset(k, num) {
  let slider = document.querySelector('input[type=range]');
  slider.value = num;
  slider.dispatchEvent(new Event('input'));
  if (phone()) $('#visual').scrollIntoView({ block: 'start' });
}
function lab() {
  let k = mode;
  return [
    `${lead('Interactive models', 'Calculation Lab', duoTools(), 'Move a slider to see the effect.')}${tabs(labNames, mode, (i) => `openLab(${i})`)}<section class="card stack compact"><div class="chart" id="visual">${[priceGraph, graph, taxGraph][k](models[k])}</div>
${[slider(0, 'Market yield', 'y', 0, 12, 0.25) + slider(0, 'Coupon rate', 'c', 2, 8, 0.5) + slider(0, 'Years to maturity', 'n', 1, 20, 1, ' yr'), '<div class="risks">' + slider(1, 'Correlation', 'r', -1, 1, 0.05, '') + slider(1, 'Weight of fund B', 'w', 0, 100, 5) + slider(1, 'Volatility of A', 'a', 4, 24, 1) + slider(1, 'Volatility of B', 'b', 4, 30, 1) + '</div>', slider(2, 'Marginal tax rate', 'r', 0, 50, 1) + slider(2, 'Tax-exempt yield', 'm', 1, 8, 0.1) + slider(2, 'Taxable yield', 't', 1, 10, 0.1)][k]}
<div class="split">${link('Reset', 'models[mode]={...defaults[mode]};draw()', 'retry')}${link('See each step', 'otherPane()')}</div></section>
<small>${['Price a $1,000 bond just after a payment. Coupons and compounding are semiannual. Assume no default or early redemption.', 'The chart shows annual volatility as you shift money from A to B. The dashed line shows what happens if the funds move in perfect sync.', 'Compare two bonds in a taxable account. Assume similar credit risk and maturity. One pays fully exempt interest. Only federal income tax is modeled.'][k]}</small>`,
    `${lead('Step by step · ' + ['4.1.1', '6.2.4', '7.4.1'][k], ['Where the price comes from', 'How the risks combine', 'Which bond pays more after tax?'][k])}<div class="stack" id="numbers">${breakdown(k)}</div><div id="experiment">${experiment(k)}</div><div class="grid">${cta('Test yourself', k === 0 ? 'startTrial(0)' : `openCheck('${['4.1.1', '6.2.4', '7.4.1'][k]}')`)}${B('Explain to a client', `openCase(${k})`)}</div>`,
  ];
}
function steps(i) {
  return `<div class="steps" role="list" aria-label="Lesson steps">${['Predict', 'Calculate', 'Explain', 'Retest'].map((v, j) => `<div role="listitem" ${i === j ? 'aria-current="step"' : ''} class="${i === j ? 'now' : i > j ? 'past' : ''}">${v}</div>`).join('')}</div>`;
}
let predict = -1;
function lesson() {
  if (models[0].n !== 5 || models[0].c !== 4) models[0] = { ...defaults[0] };
  return [
    `${lead('Module 4 · 4.1.1', 'Bond prices and rates', duoTools())}${steps(0)}<section class="card warm stack compact"><div class="row"><span class="avatar">E</span><b>The Ellis family</b></div><h2 class="serif talk">“Why did my bond lose value when the payments stayed the same?”</h2></section>
<p>The family owns a $1,000 bond with five years left. It pays a 4% annual coupon in two installments. Comparable new bonds now yield 6%.</p><h3>What would a buyer pay today?</h3>${choices(['More than $1,000', 'Exactly $1,000', 'Less than $1,000'], predict, false, 2, 'predict')}
${predict < 0 ? '<small>Make a prediction before opening the calculation.</small>' : `<div class="callout"><b>${predict === 2 ? 'Exactly.' : 'Think like the buyer.'}</b><p>A new $1,000 bond with a 6% coupon pays $30 every six months. This one pays $20. Buyers want a lower price to make up the difference.</p></div>${cta('Calculate the price', 'startTrial(0)')}`}`,
    predict < 0
      ? `<section class="hero">${art}<div class="ey" style="color:white">Case 04 · Fixed income</div><h2 class="serif">The price<br>of income</h2></section><div class="card stack"><h3>Follow the cash</h3><div class="grid"><div>${ey('Every half year')}<strong class="num">$20</strong></div><div>${ey('At maturity')}<strong class="num">$1,000</strong></div></div><p>There are 10 coupon payments. The last one arrives with the principal. Which of these promised amounts changes when market rates rise?</p></div>`
      : `${lead('Try it', 'Price versus yield')}<div class="card">${miniBond()}</div><div class="stack compact"><b>Try 4%, then 6%, then 8%.</b><p>The bond pays the same cash flows throughout. The new price reflects the yield buyers require.</p>${link('Open the full calculation', 'openLab(0)')}</div>`,
  ];
}
const drills = [
  [4, 6, 5],
  [4, 8, 3],
  [6, 4, 7],
  [5, 7, 4],
  [3, 5, 6],
  [7, 5, 3],
];
function problem(j) {
  let [c, y, n] = drills[j],
    v = price(c, y, n),
    list = [
      [
        price(c, y * 2, n),
        'Annual yield used per period',
        `This matches discounting twice a year at ${y}% each time. The quoted rate covers a year. Each half-year uses ${y / 2}%.`,
      ],
      [
        1000,
        'Face value used as price',
        `Par works when yield equals coupon. Here the coupon is ${c}% and yield is ${y}%.`,
      ],
      [
        v,
        'Present value of both parts',
        `Discount ${n * 2} payments of ${money(c * 5)} and the final $1,000 at ${y / 2}% per half-year.`,
      ],
      [
        1000 + 10 * c * n,
        'Cash flows added at face value',
        'This adds every coupon and the principal without discounting for time.',
      ],
    ],
    order = [
      [0, 1, 2, 3],
      [1, 2, 3, 0],
      [3, 0, 1, 2],
      [2, 1, 3, 0],
    ][j % 4];
  return { c, y, n, v, opts: order.map((k) => list[k]), right: order.indexOf(2) };
}
function startTrial(j) {
  if (session === 25) session = 10;
  trial = j;
  fix = -1;
  step = 0;
  resetAnswer();
  resume = 'quiz';
  navTo('quiz', true);
}
function grade() {
  if (answer < 0 || feedback) return;
  feedback = true;
  let p = problem(trial);
  addLog('drill' + trial, answer === p.right, certainty, money(p.opts[answer][0]), money(p.v), p.opts[answer][1]);
  draw();
  otherPane();
}
function diagnose(a, opts, c, y, n) {
  const which = opts[a][1];
  if (which.startsWith('Annual'))
    return (
      'Did you use ' +
      y +
      '% twice a year? That would discount each payment too heavily. Try ' +
      y / 2 +
      '% for each of the ' +
      n * 2 +
      ' half-years.'
    );
  if (which.startsWith('Face'))
    return (
      'Did you use the amount due at maturity? Compare the ' +
      c +
      '% coupon with the ' +
      y +
      '% market yield. The bond should trade ' +
      (c < y ? 'below' : 'above') +
      ' par.'
    );
  return 'Did you add the payments together? A dollar received years from now is worth less than a dollar in hand today.';
}
function quiz() {
  let { c, y, n, v, opts, right } = problem(trial),
    hit = answer === right,
    ret = trial >= 2,
    done = ret && feedback && hit,
    rep = step === 1,
    principal = 1000 / (1 + y / 200) ** (n * 2);
  let left = `${lead('Practice · FP513 · 4.1.1', trial === 0 ? 'Price the bond' : ret ? 'Fresh retest' : 'Guided practice', duoTools())}
${steps(ret ? 3 : 1)}
<div class="split wrap">${B('By topic', go('map'), 'link')}${B('Questions & exams', "native('study')", 'link')}${saveBtn('drill' + trial)}</div>
<p>A <b>$1,000</b> bond has <b>${n} years left</b> and a <b>${c}%</b> annual coupon paid twice a year. The annual yield is <b>${y}%</b>, compounded twice a year. <b>What is it worth just after a coupon payment?</b></p>
${choices(
  opts.map((x) => money(x[0])),
  answer,
  feedback,
  right,
  'answer',
)}
${feedback ? `<div class="split">${tag(hit ? 'Correct' : 'Review the calculation', hit ? 'green' : 'rust')}${link('Show feedback', 'otherPane()')}</div><div class="flowBreak">${ey('Present value · Round the total last')}<div class="bar" style="height:10px;background:var(--teal)"><i style="width:${(100 * (v - principal)) / v}%"></i></div><div class="split small"><b class="blue">Coupons · ${money(v - principal)}</b><b class="green">Principal · ${money(principal)}</b></div></div>` : confSelect(certainty, 'certainty') + B('Check answer', 'grade()', 'btn primary', 'arrow', answer < 0 ? 'disabled' : '')}`;
  let rhs;
  if (!feedback)
    rhs = `${lead('Optional', 'Work it out')}<div class="card stack"><p>${ret ? 'Try this one independently. Write down your assumptions before choosing.' : 'What changes per payment period? Think about the coupon, the yield and the number of periods.'}</p><textarea maxlength="4000" rows="4" placeholder="Write your steps here…" aria-label="Your working" oninput="scratch[trial]=this.value">${esc(scratch[trial] || '')}</textarea>${ret ? '' : `<details ${trial === 1 ? 'open' : ''}><summary>Show a hint</summary><p>Use ${n * 2} periods, a ${y / 2}% rate per period, and ${money(c * 5)} each half-year. Discount the principal separately.</p></details>`}<small>Your notes stay on this device.</small></div><div class="quick">${link('Back to the answers', "(document.querySelector('.choice.on') || document.querySelector('.choice')).focus()", 'back')}</div>${link('Revisit the lesson', go('lesson'), 'lesson')}`;
  else if (rep)
    rhs = `${lead('Guided correction', 'Match the time periods')}<div class="card stack"><h3>Which rate belongs in each of the ${n * 2} periods?</h3><div class="grid">${[y, y / 2].map((num, i) => B(num + '%', `fix=${i};draw()`, 'btn ' + (fix === i ? 'on' : ''))).join('')}</div>${fix < 0 ? '' : fix === 0 ? '<p class="rust">That covers a full year. The bond pays twice a year, so divide by two.</p>' : `<b class="green">Right. Now discount both parts.</b><div class="eq">Half-year coupon = ${money(c * 5)}<br>Present value of coupons = ${money(v - principal)}<br>Present value of principal = ${money(principal)}<br><b>Price = ${money(v)}</b></div><small>Total calculated before rounding.</small>${cta(ret ? 'Try another retest' : 'Practice with new numbers', ret ? 'startTrial(trial===5?2:trial+1)' : 'startTrial(1)')}`}</div>${link('Back to all choices', 'step=0;draw()', 'back')}`;
  else
    rhs = `<section class="card stack feedback" aria-live="polite">${ey((confNames[certainty] || 'Unrated') + ' · ' + (hit ? 'Correct' : 'Missed'))}<div class="stack compact"><h2 class="${hit ? 'green' : 'rust'}">${done ? 'Retest passed' : hit ? 'That’s right.' : 'Trace your answer'}</h2>${hit ? '<div class="num">' + money(v) + '</div><p>' + opts[right][2] + '</p>' : `<div class="grid"><div class="card warm"><small>Your answer · ${'ABCD'[answer]}</small><b class="wrongTotal rust">${money(opts[answer][0])}</b></div><div class="card mint"><small>Correct · ${'ABCD'[right]}</small><b class="wrongTotal green">${money(v)}</b></div></div><p>${diagnose(answer, opts, c, y, n)}</p>`}</div>
${done ? `<p class="callout">You solved a fresh example. Test this again on a later day before counting it toward retention.</p>${cta('View my results', "resume='';navTo('progress',true)")}${link('Try another example', 'startTrial(trial===5?2:trial+1)')}` : hit ? (trial === 0 ? cta('Practice with new numbers', 'startTrial(1)') : cta('Explain it to the Ellises', `models[0]={c:${c},y:${y},n:${n}};openCase(0)`)) : cta('Work through it', 'step=1;draw();otherPane()')}
${trial === 1 && hit ? link('Go straight to retest', 'startTrial(2)') : ''}<div class="rule stack">${ey('Every answer choice')}${opts.map(([value, t, s], i) => expl('ABCD'[i], t, s)).join('')}</div>${link('See the cash flows', `models[0]={c:${c},y:${y},n:${n}};openLab(0)`, 'lab')}</section>`;
  return [left, rhs];
}
let scratch = {};

const cases = [
  [
    'Selling early',
    'If we hold it, will we still get our $1,000 back?',
    'We might need the cash for tuition before maturity. Would selling now make a difference?',
    [
      'Separate today’s price from face value.',
      'Mention repayment depends on the issuer.',
      'Ask when the money is needed.',
    ],
  ],
  [
    'Combining funds',
    'How can two risky funds make a steadier portfolio?',
    'We don’t want both investments falling together just when we need the money.',
    [
      'Explain how the two funds move together.',
      'Describe what the estimate can and cannot show.',
      'Ask about spending or risk tolerance.',
    ],
  ],
  [
    'Comparing income',
    'Why would we take the lower interest rate?',
    'We have $50,000 in a taxable account. What would we actually keep?',
    [
      'Compare annual income after taxes.',
      'Flag credit, maturity and tax assumptions.',
      'Ask about the account or their timeline.',
    ],
  ],
];
function caseData(k) {
  let { c, y, n } = models[0],
    o = models[1],
    { m, t, r } = models[2],
    z = risk(o),
    am = 500 * m,
    tx = 500 * t * (1 - r / 100);
  return [
    [
      `${n} years left · ${c}% coupon · ${y}% market yield`,
      `${money(valuation(models[0]))} today`,
      `The bond promises $1,000 at maturity if the issuer pays as agreed. Selling earlier means accepting the market price. At today’s assumed yield, that would be about ${money(valuation(models[0]))}. When is the first tuition bill due?`,
    ],
    [
      `${100 - o.w}% in A · ${o.w}% in B · correlation ${f(o.r)}`,
      `${pcts(z)} modeled volatility`,
      `${o.w === 0 || o.w === 100 ? 'With this allocation, we only own one fund.' : o.r === 1 ? 'If they move in perfect sync, combining them gives us no extra cushion.' : 'The funds can move differently, so some of their ups and downs can offset each other.'} This model puts the size of their typical swings around ${pcts(z)} a year, but losses can be larger. How much will you need to withdraw?`,
    ],
    [
      `${m}% exempt · ${t}% taxable · ${r}% tax on interest`,
      `${money(am)} vs. ${money(tx)}`,
      `On $50,000, the exempt bond would leave ${money(am)} a year. The taxable one would leave ${money(tx)} at the rate we assumed. We’d also need to compare credit risk and maturity. When would you need the principal back?`,
    ],
  ][k];
}
function openCase(k) {
  caseno = k;
  showReply = false;
  resume = 'clients';
  navTo('clients', true);
}
function clients() {
  let k = caseno,
    [t, ask, detail, list] = cases[k],
    [numbers, result, say] = caseData(k);
  // The full case still ends with a bond retest. Standalone examples link back to the topic.
  let next = cta('Take the bond retest', 'startTrial(2)');
  if (session === 25 && k < 2) next = cta('Next client question', `openCase(${k + 1})`);
  if (session !== 25 && k === 1) next = cta('Practice portfolio risk', "openCheck('6.2.4')");
  if (session !== 25 && k === 2) next = cta('Practice bond yields', "openCheck('7.4.1')");
  return [
    `${lead('Client practice · Fictional case', 'The Ellis family', duoTools(), 'Choose a topic and explain it in plain English.')}${tabs(['Bond', 'Portfolio', 'Taxes'], k, (i) => `openCase(${i})`)}
<section class="card warm stack"><div class="row"><span class="avatar">E</span><div><b>${t}</b><small>Conversation ${k + 1} of 3</small></div></div><h2 class="serif talk">“${ask}”</h2><p style="color:var(--ink)">${detail}</p><div class="quick small">${numbers}</div></section>
<div class="stack compact"><div class="split"><b>Your response</b>${tag('Self-review')}</div><small>Explain it in two sentences, then ask a question. Your draft stays on this device.</small><textarea maxlength="4000" aria-label="Your response" rows="4" placeholder="Practice here without personal client details…" oninput="reply[caseno]=this.value">${esc(reply[k])}</textarea>${cta('Compare with a sample', 'showReply=true;draw();otherPane()')}</div>
<div class="split wrap">${link('Open in Lab', `openLab(${k})`, 'lab')}${link('Bond retest', 'startTrial(2)')}</div>`,
    `<div class="card stack compact">${ey(['Estimated sale price', 'Portfolio risk', 'Annual income after tax'][k])}<h2>${result}</h2><p class="small">${numbers}</p>${k === 2 ? '<small>Illustrative single tax rate on interest. Similar risks and maturities assumed.</small>' : ''}${k === 1 ? '<small>Fund A · ' + models[1].a + '% volatility &nbsp; Fund B · ' + models[1].b + '%</small>' : ''}</div>
${showReply ? `<section class="card mint stack compact">${ey('Sample explanation')}<p style="color:var(--ink);font-size:17px">“${say}”</p></section>` : ''}
<div class="card stack compact"><div class="split"><h3>Check your response</h3><b class="green" id="marks">${rubrics[k].filter(Boolean).length} / 3</b></div>${list.map((x, i) => `<label class="check"><input type="checkbox" ${rubrics[k][i] ? 'checked' : ''} onchange="rubrics[caseno][${i}]=this.checked;document.querySelector('#marks').textContent=rubrics[caseno].filter(Boolean).length+' / 3'">${x}</label>`).join('')}<small>Self-assessment only. No recording or automated grade.</small></div>
${showReply ? next : ''}
<div class="quick">${link('Back to my response', "document.querySelector('#left textarea').focus()", 'back')}</div>`,
  ];
}
function questionName(k) {
  if (k.startsWith('drill')) {
    let [c, y, n] = drills[+k.slice(5)];
    return `Bond valuation · ${n} years at ${y}% yield`;
  }
  return topics[k];
}
function visit(k) {
  if (k.startsWith('drill')) startTrial(+k.slice(5));
  else openCheck(k);
}
function savedRows() {
  return (
    [...marked]
      .map((k) =>
        action(
          'save',
          questionName(k),
          k.startsWith('drill') ? 'Practice calculation' : 'LO ' + k,
          `visit('${k}')`,
        ),
      )
      .join('') || '<p>Choose Save beside a question to revisit it here.</p>'
  );
}
function matchingTopics() {
  let words = filter.toLowerCase().trim().split(/\s+/).filter(Boolean);
  let res = all
    .map((o) => ({
      o,
      n: words.filter((w) =>
        (o.id + ' ' + o.name + ' ' + course[+o.id[0] - 1].title + ' ' + bank[o.id].ask).toLowerCase().includes(w),
      ).length,
    }))
    .filter((x) => x.n || !words.length)
    .sort((a, b) => b.n - a.n);
  return (
    res.map(({ o }) => action(o.id, o.name, course[+o.id[0] - 1].title, `openCheck('${o.id}')`)).join('') ||
    '<p>No matches. Try a shorter term.</p>'
  );
}
function saved() {
  return [
    `${lead('FP513 · On this device', 'Saved practice', duoTools())}<div class="card soft stack compact">${cta('Search the full library', "native('search')")}${link('Saved questions & previous searches', "native('saved')", 'save')}</div><input type="search" aria-label="Search objectives"  placeholder="Find beta, yield, 4.1.1…" value="${esc(filter)}" oninput="filter=this.value;document.querySelector('#matches').innerHTML=matchingTopics()"><div class="quick">${link('See matching topics', 'otherPane()')}</div><section>${head('Saved exercises', tag(marked.size))}${savedRows()}</section><small>Quick search covers 48 extra exercises. Use the full library above for readings, cards, saved searches and course questions.</small>`,
    `${lead('FP513', 'Matching topics')}<div id="matches">${matchingTopics()}</div>`,
  ];
}
function retryMisses(flagged) {
  if (flagged) {
    let entry = historyLog.find((x) => !x.hit && x.conf === 2);
    if (entry) visit(entry.k);
    return;
  }
  let keys = Array.from(
    new Set(
      historyLog.filter((x) => !x.hit && (!flagged || x.conf === 2) && !x.k.startsWith('drill')).map((x) => x.k),
    ),
  );
  if (keys.length) {
    checkSet = keys;
    openCheck(keys[0], true);
  } else {
    let k = historyLog.find((x) => !x.hit && (!flagged || x.conf === 2));
    if (k) visit(k.k);
  }
}
const refs = [
  [
    'Institute of Education Sciences',
    'https://ies.ed.gov/ncee/WWC/PracticeGuide/1',
    'Alternate a worked example with an independent problem. Explain the relationship and retrieve it later.',
  ],
  [
    'Trumble et al. · systematic review',
    'https://pubmed.ncbi.nlm.nih.gov/37615780/',
    'Spacing and retrieval showed benefits across many studies in health professional education. The studies used varied methods and cannot establish CFP exam results.',
  ],
  [
    'CFA Institute · Bond valuation',
    'https://www.cfainstitute.org/insights/professional-learning/refresher-readings/2026/fixed-income-bond-valuation-prices-and-yields',
    'Discount the coupons and principal at the periodic yield.',
  ],
  [
    'CFA Institute · Portfolio mathematics',
    'https://www.cfainstitute.org/insights/professional-learning/refresher-readings/2026/portfolio-mathematics',
    'Use weights, standard deviations and correlation to estimate portfolio risk.',
  ],
  [
    'MSRB · Taxable municipal bonds',
    'https://www.msrb.org/Understanding-Taxable-Municipal-Bonds',
    'Compare interest on a consistent tax basis.',
  ],
];
function about() {
  return [
    `${lead('Study guide', 'How to study', duoTools())}<div class="card stack">${expl(1, 'Predict', 'Make a call about the price before opening the calculator.')}${expl(2, 'Work the numbers', 'Choose an answer and set confidence if useful. Check how each choice was calculated.')}${expl(3, 'Teach it back', 'Give the family your explanation before revealing a sample answer.')}${expl(4, 'Try a different problem', 'Change the figures and see if your reasoning holds. Revisit on another day to check retention.')}${cta('Begin the walkthrough', 'begin(10)')}</div>
<p>A complete example starts under Practice. Select A, check it, then choose Work through it. Use 3% per period. Try the guided calculation, explain the answer to the family and take a fresh test.</p>
<small>The session buttons suggest study lengths. Quick checks, client drafts, model inputs and the Studio mistake journal stay on this device. They do not affect your course scores or sync through your backup. Use the full library for course credit tracking, private saved questions and scheduled reviews.</small>`,
    `${lead('Research reviewed · Dec 16', 'Learning & formula sources')}${refs.map(([name, url, s]) => `<div class="stack compact"><a href="${url}" rel="noreferrer" target="_blank"><b>${name} ↗</b></a><p>${s}</p></div>`).join('')}<p class="small">Individual question sources are available after answering. External reading links need a connection. Your course materials are available through Library.</p>`,
  ];
}
function pose() {
  return document.documentElement.dataset.pose || 'off';
}
function phone() {
  return pose() === 'off' && innerWidth <= 880;
}
function otherPane() {
  if (phone()) {
    $('#right').scrollIntoView({ block: 'start' });
  } else if (pose() === 'off') {
    (document.scrollingElement || document.documentElement).scrollTop = 0;
  } else $('#right').scrollTop = 0;
}
function draw() {
  let was = document.activeElement?.getAttribute('onclick'),
    l = $('#left'),
    r = $('#right'),
    a = l.scrollTop,
    b = r.scrollTop,
    sy = scrollY;
  document.documentElement.dataset.page = page;
  document.documentElement.classList.toggle('moduleView', page === 'map' && selectedModule);
  let parent = { lesson: 'lab', check: 'quiz', saved: 'map' }[page] || page;
  $('nav').innerHTML = Object.keys(names)
    .map((k) =>
      B(
        icon(k) + '<span>' + mini[k] + '</span>',
        go(k),
        parent === k ? 'on' : '',
        '',
        parent === k ? 'aria-current="page"' : '',
      ),
    )
    .join('');
  let views = { today, map: coursePage, lab, quiz, clients, progress, check: quickCheck, saved, lesson, about };
  let pair = views[page]();
  l.innerHTML = '<div class="flow">' + pair[0] + '</div>';
  r.innerHTML = '<div class="flow">' + pair[1] + '</div>';
  if (was)
    [...document.querySelectorAll('button[onclick]')]
      .find((btn) => btn.getAttribute('onclick') === was && btn.offsetWidth && !btn.disabled)
      ?.focus({ preventScroll: true });
  l.scrollTop = a;
  r.scrollTop = b;
  (document.scrollingElement || document.documentElement).scrollTop = sy;
  persistSession();
}
function navTo(k, top = false, detail = false) {
  if (!['today', 'map', 'lab', 'quiz', 'clients', 'progress', 'check', 'saved', 'lesson', 'about'].includes(k))
    return;
  let from = page;
  previous[from] = [scrollY, $('#left').scrollTop, $('#right').scrollTop];
  page = k;
  if (k === 'map') selectedModule = detail;
  if (['quiz', 'check', 'lesson', 'clients'].includes(k)) resume = k;
  if (k === 'lesson' && from !== 'quiz' && predict === -1) models[0] = { ...defaults[0] };
  if (k === 'progress' && resume === 'quiz' && feedback && trial >= 2 && answer === problem(trial).right)
    resume = '';
  draw();
  let pos = top || k === from || (k === 'map' && phone()) ? [0, 0, 0] : previous[k] || [0, 0, 0];
  (document.scrollingElement || document.documentElement).scrollTop = pos[0];
  $('#left').scrollTop = pos[1];
  $('#right').scrollTop = pos[2];
  if (!routing && k !== from) host()?.changed(k);
  persistSession();
}
