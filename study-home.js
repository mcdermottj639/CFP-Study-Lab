// Today and Progress read one engine snapshot per render. Studio exercises stay separate.
const studyPrompts = {
  '1.1.1': 'Who sold me this bond?',
  '1.2.1': 'Who gets my money?',
  '1.3.1': 'What will my bill pay?',
  '1.4.1': 'Is my gain long term?',
  '2.1.1': 'Can they pay me early?',
  '2.2.1': 'What if I convert?',
  '2.3.1': 'Can this cover tuition?',
  '2.3.2': 'Will it keep up with prices?',
  '2.4.1': 'Why is the curve inverted?',
  '2.5.1': 'Who gets paid first?',
  '3.1.1': 'Do I get a vote?',
  '3.2.1': 'Did the split add value?',
  '3.3.1': 'What does this fund own?',
  '3.4.1': 'Why pay above NAV?',
  '3.5.1': 'What did I pay per share?',
  '3.6.1': 'What do fees cost me?',
  '4.1.1': 'Why did my bond fall?',
  '4.1.2': 'How far can a bond fall?',
  '4.2.1': 'What can a chart tell us?',
  '4.2.2': 'How does debt affect me?',
  '4.3.1': 'What are dividends worth?',
  '4.3.2': 'Which earnings count?',
  '5.1.1': 'What does this rental earn?',
  '5.2.1': 'What does a call buy?',
  '5.2.2': 'Can I limit my loss?',
  '5.3.1': 'Can I lock in a price?',
  '5.4.1': 'What did I earn on gold?',
  '5.5.1': 'What does an ADR represent?',
  '5.5.2': 'How did I lose in dollars?',
  '6.1.1': 'What return can I expect?',
  '6.1.2': 'Can I diversify this risk?',
  '6.2.1': 'How much market risk?',
  '6.2.2': 'How wide are the swings?',
  '6.2.3': 'How much risk per return?',
  '6.2.4': 'Will my funds move together?',
  '6.2.5': 'How close is the fit?',
  '7.1.1': 'Did I break even?',
  '7.2.1': 'Was the risk worth it?',
  '7.3.1': 'Why did the yield rise?',
  '7.4.1': 'What is my bond yielding?',
  '8.1.1': 'Could I earn more for this risk?',
  '8.2.1': 'Where does beta fit?',
  '8.3.1': 'Is the news priced in?',
  '8.3.2': 'Why follow the crowd?',
  '8.4.1': 'When will I need cash?',
  '8.5.1': 'Are we in a downturn?',
  '8.5.2': 'When do we rebalance?',
  '8.6.1': 'How long will my cash last?',
};
const homeNum = (n) => (Number.isFinite(n) ? n : '—');
const homeFraction = (a, b) => (Number.isFinite(a) && b > 0 ? a + '/' + b : '—');
const homePct = (a, b) => (Number.isFinite(a) && b > 0 ? Math.round((100 * a) / b) + '%' : '—');
const homeDate = (s, withYear = false) => {
  const d = new Date(typeof s === 'string' ? s + 'T12:00:00' : s);
  return s && Number.isFinite(d.getTime())
    ? d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: withYear ? 'numeric' : undefined })
    : '';
};
const homeData = () => {
  try {
    return data() || {};
  } catch {
    return {};
  }
};
function homeMeasures(d) {
  return [
    [
      'Objectives tried',
      d.attempted,
      d.total,
      '#345ce1',
      'These objectives have at least one course answer. Quick checks and flashcards are separate. ' +
        (d.coursePassed ? 'FP513 is marked passed in your schedule.' : 'Mark the course passed in your schedule when you finish.'),
      'Exam schedule',
      "native('schedule')",
    ],
    [
      'Exam coverage',
      d.domains,
      d.domainTotal,
      '#9362cc',
      'CFP exam domains with content in your study library. Coverage describes the material available, regardless of whether you’ve practiced it.',
      'View all domains',
      "native('analytics')",
    ],
    [
      'Proficient',
      d.proficient,
      d.total,
      '#009688',
      'FP513 objectives with two or more different questions answered correctly and at least 70% correct on the latest answers. New numbers in the same question count once.',
      'View objectives',
      "native('analytics')",
    ],
    [
      'Recalled later',
      d.recalled,
      d.total,
      '#e89643',
      'FP513 objectives answered correctly on a later day after first reaching proficiency. A same-day correction stays separate.',
      'See recall evidence',
      "native('analytics')",
    ],
  ];
}
function metrics(d) {
  return `<div class="gauge">${homeMeasures(d)
    .map(([label, a, b, color], i) => {
      const p = Number.isFinite(a) && b > 0 ? Math.min(1, Math.max(0, a / b)) : 0;
      const path = `<svg class="ring" viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="18" fill="none" stroke="var(--line)" stroke-width="4.8"/>${p ? `<circle cx="22" cy="22" r="18" fill="none" stroke="${color}" stroke-width="4.8" stroke-linecap="round" stroke-dasharray="${p * 113.1} 115"/>` : ''}</svg>`;
      return B(
        path + `<span><span class="num">${homeFraction(a, b)}</span><small>${label}</small></span>`,
        `insight=${i};navTo('progress',true)`,
        'metric' + (page === 'progress' && i === insight ? ' hpActive' : ''),
      );
    })
    .join('')}</div>`;
}
function roadmap(d) {
  return `<section><div class="split wrap"><h3>Investment Planning</h3>${link('Roadmap', go('map'))}</div><div class="road">${course
    .map((m, i) => {
      const x = d.modules?.find((v) => v.mod === i + 1),
        here = d.focus?.mod === i + 1;
      const tried = x && x.total > 0 && x.attempted === x.total;
      return B(
        `<span class="${here ? 'here' : tried ? 'passed' : ''}">${tried && !here ? icon('check') : i + 1}</span>`,
        `openMod(${i})`,
        '',
        '',
        `aria-label="Module ${i + 1} · ${esc(m.title)}${x ? ' · ' + homeFraction(x.attempted, x.total) + ' attempted' : ''}"`,
      );
    })
    .join('')}</div></section>`;
}
function homeCountdown(label, date, days) {
  const when = Number.isFinite(days)
    ? days === 0
      ? 'Today'
      : days < 0
        ? 'Past'
        : days + (days === 1 ? ' day' : ' days')
    : '';
  return B(
    `<small>${label}</small><b>${when || homeDate(date, true) || 'Set date'}</b>${when ? '<small>' + homeDate(date, true) + '</small>' : ''}`,
    "native('schedule')",
    'hpDate',
  );
}
function week(d) {
  const w = d.week;
  const access = d.kaplanAccess || d.deadline;
  const accessDays =
    access === d.deadline ? d.daysLeft : Math.round((Date.parse(access) - Date.parse(d.today)) / 86400000);
  if (!w) return action('clock', 'Study calendar', 'Check your schedule and weekly goals', "native('dash')");
  const max = Math.max(1, ...w.daily.filter(Number.isFinite));
  const n = Math.max(0, w.goal - w.days),
    k = Math.max(0, w.caseGoal - w.cases);
  const remaining = [
    n ? n + ' more study ' + (n === 1 ? 'day' : 'days') : '',
    k ? k + ' more ' + (k === 1 ? 'case' : 'cases') : '',
  ]
    .filter(Boolean)
    .join(' and ');
  const levels = w.daily
    .map(
      (v, i) =>
        `<span title="${homeNum(v)} minutes"><strong>${homeNum(v)}</strong><i>${v > 0 ? `<b style="height:${(100 * v) / max}%"></b>` : ''}</i>${'MTWTFSS'[i]}</span>`,
    )
    .join('');
  return `<section class="card stack compact"><div class="split hpWeek"><div>${ey('This week')}<h2 style="margin:5px 0">${homeNum(w.minutes)} min</h2><small>${homeFraction(w.days, w.goal)} study days</small><small>${homeFraction(w.cases, w.caseGoal)} cases</small></div><div class="week" aria-label="Recorded minutes from Monday to Sunday">${levels}</div></div>
  ${w.goal > 0 ? bar(Math.min(100, (100 * w.days) / w.goal), 'var(--teal)') : ''}
  <div class="split"><small>${remaining ? 'Aim for ' + remaining + '.' : 'Weekly targets met.'}${Number.isFinite(w.streak) ? ' · ' + w.streak + '-day streak' : ''}</small>${link('Review', go('progress'))}</div></section>
  <section class="grid hpDates">${homeCountdown('Kaplan access', access, accessDays)}${homeCountdown('CFP exam', d.examDate, d.examDays)}${access !== d.deadline ? homeCountdown('FP513 target', d.deadline, d.daysLeft) : ''}</section>`;
}
function homeHero(d) {
  const f = d.focus,
    o = d.los?.[f?.id],
    minutes = d.week?.sessionMinutes;
  let title, trail, detail, label, start, extra = '';
  if (['clients', 'check', 'quiz', 'lesson'].includes(resume)) {
    title =
      resume === 'clients'
        ? 'The Ellis family'
        : resume === 'check'
          ? 'Quick check ' + esc(id)
          : resume === 'quiz'
            ? trial >= 2
              ? 'Bond retest'
              : 'Price the bond'
            : 'Why did my bond fall?';
    trail = 'Practice in progress';
    detail = 'Continue from your last step.';
    label = 'Resume session';
    start = go(resume);
  } else if (d.active) {
    title = 'Pick up where you left off';
    trail = esc(d.active.course || 'Study coach') + ' · In progress';
    detail = 'Your guided session is ready to continue.';
    label = 'Resume session';
    start = "native('resume')";
  } else if (d.ready && f && (f.mod === 9 || Object.hasOwn(studyPrompts, f.id))) {
    title = f.mod === 9 ? 'What would you recommend?' : studyPrompts[f.id];
    trail = 'Module ' + homeNum(f.mod) + ' · ' + (f.mod === 9 ? 'Integrated case' : 'Topic ' + esc(f.id));
    detail =
      f.mod === 9
        ? 'Put the course to work in a client case.'
        : f.picked
          ? 'Your focus · ' + esc(topics[f.id])
          : o?.reviewDue
            ? 'Due for review · ' + esc(topics[f.id])
            : o?.nKeys
              ? homeFraction(o.latestOk, o.nKeys) + ' latest correct · ' + esc(topics[f.id])
              : 'Next up · ' + esc(topics[f.id]);
    label = 'Start coach' + ([3, 10, 25].includes(minutes) ? ' · ' + minutes + ' min' : '');
    start = `native('coach',${[3, 10, 25].includes(minutes) ? minutes : 10})`;
    // Lab: the forecast's weakest measured module, in the first screen. Same module as the headline: a note in the
    // eyebrow. A different one: a second button that starts the coach there.
    const w = d.lab?.weak;
    if (w && w.mod === f.mod) trail += ' · Weakest · ' + homeNum(w.pct) + '%';
    else if (w)
      extra = B(
        'Weakest: M' + homeNum(w.mod) + ' · ' + homeNum(w.pct) + '%' +
          (w.delta ? ' ' + (w.delta > 0 ? '▲ +' : '▼ −') + Math.abs(w.delta) : '') + ' · Start there',
        "native('labweak')", 'hpWeak', 'arrow', 'title="' + esc(w.name) + '"');
  } else {
    title = 'Why did my bond fall?';
    trail = 'Module 4 · LO 4.1.1';
    detail = 'Price a bond and explain it to a client.';
    label = 'Start lesson · 10 min';
    start = 'begin(10)';
  }
  return `<section class="hero hpHero">${art}<div class="ey row"><i class="dot peach"></i>${trail}</div><h2 class="serif">${title}</h2><p>${detail}</p>${B(label, start, 'btn', 'arrow')}${extra}</section>`;
}
function homeCourse(d) {
  if (!d.ready) return link('Open study tools', "native('dash')", 'stack');
  const a = d.active;
  const coach = a ? "native('resume')" : "native('coach')";
  return `<div class="hpShortcuts">${link(a ? 'Resume coach' : 'FP513 coach', coach, 'play')}${link('All courses', "native('modules')", 'map')}${link('Saved questions', "native('saved')", 'save')}</div>`;
}
function today() {
  const d = homeData();
  const date = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
  const weak = homeTopics(d, 0)[0];
  // Lab: version (from the app's own marker, study-lab.js) and a test-copy label, beside the date.
  const build = d.app?.version
    ? ` <span class="hpVer">${esc(d.app.version)}${d.app.test ? ' <b>Test copy</b>' : ''}</span>`
    : '';
  const queue = d.ready
    ? action(
        'clock',
        'Scheduled review',
        homeNum(d.dueFP513) + ' due in FP513 · ' + homeNum(d.due) + ' across courses',
        d.active ? "native('resume')" : d.dueFP513 ? "native('coach')" : "native('mixed')",
        tag(d.active ? 'Resume' : d.due ? 'Due' : 'Practice', d.due ? 'rust' : ''),
        'warm',
      ) +
      (d.lab?.weak
        ? action(
            'trend',
            'Weakest module · M' + homeNum(d.lab.weak.mod) + ' · ' + homeNum(d.lab.weak.pct) + '%',
            esc(d.lab.weak.name) +
              (d.lab.weak.delta ? ' · ' + (d.lab.weak.delta > 0 ? '▲ +' : '▼ −') + Math.abs(d.lab.weak.delta) + ' in 7 days' : '') +
              ' · Start coach here',
            "native('labweak')",
            tag('Lab'),
            'warm',
          )
        : '') +
      (d.lab?.pace
        ? action(
            'trend',
            d.lab.pace.ok
              ? 'Pace · about ' + homeNum(d.lab.pace.projProf) + ' of ' + homeNum(d.lab.pace.total) + ' proficient by ' + esc(d.lab.pace.by)
              : 'Pace to ' + esc(d.lab.pace.by) + ' · not enough data (' + homeNum(d.lab.pace.n) + ')',
            homeNum(d.lab.pace.prof) + ' now · ' +
              (d.lab.pace.ok ? homeNum(d.lab.pace.profWk) + ' a week, ' : '') +
              homeNum(d.lab.pace.needProf) + ' a week needed for all ' + homeNum(d.lab.pace.total) + ' · ' +
              homeNum(d.lab.pace.days) + ' days left',
            "native('dash')",
            tag('Lab'),
            'warm',
          )
        : '') +
      (weak
        ? action(
            'trend',
            esc(topics[weak.id]),
            homeFraction(weak.ok, weak.n) + ' correct · Inspect attempts',
            `showTopic('${weak.id}',0)`,
            tag('Focus', 'rust'),
            'warm',
          )
        : '') +
      action('retry', 'Missed questions', 'All courses', "native('misses')", tag(homeNum(d.misses)), 'mint') +
      action(
        'save',
        'Saved questions',
        'Questions, keywords and previous matches',
        "native('saved')",
        tag(homeNum(d.saved)),
      )
    : action(
        'stack',
        'Study history unavailable',
        'Open your original dashboard to check progress.',
        "native('dash')",
      );
  return [
    `${lead(date + ' &nbsp; / &nbsp; FP513' + build, 'Today’s study plan', duoTools())}
    ${homeHero(d)}
    <section><div class="grid tri">${[3, 10, 25].map((m, i) => B(`<span class="num">${m} min</span>${icon('up')}<small>${['Quick recall', 'Bond lesson', 'Client case'][i]}</small>`, `begin(${m})`, 'tile ' + (i === 1 ? 'on' : ''))).join('')}</div>${homeCourse(d)}</section>
    <section class="card stack">${head('Your progress', link('Details', go('progress')))}${metrics(d)}<div class="rule">${roadmap(d)}</div></section>
    <section>${head('Review queue', link('Saved practice · ' + marked.size, go('saved')))}${queue}</section>`,
    `<div class="lead"><div>${ey('Live experiment', 'blue')}<h2>Move the market</h2></div>${link('Open Calc Lab', 'openLab(0)', 'up')}</div>
    <section class="card miniLab">${miniBond()}</section>
    <section class="card warm stack compact"><div class="split"><div class="row"><span class="avatar">E</span><div><b>The Ellis family</b><small>Client conversation · 2 min</small></div></div>${I('arrow', 'Open client conversation', 'openCase(0)')}</div><h3 class="serif talk">“If we hold it, will we still get our $1,000 back?”</h3>${link('Practice your answer', 'openCase(0)', 'clients')}</section>
    ${week(d)}${link('Plan & schedule', "native('dash')", 'clock')}`,
  ];
}

let viewingGroup = 0,
  showMoreTopics = false,
  selectedWeek = 5;
function homeTopics(d, group) {
  const list = Object.values(d.los || {}).filter((o) => Object.hasOwn(studyPrompts, o.id));
  if (group === 1) return list.filter((o) => o.reviewDue);
  if (group === 2)
    return list
      .filter((o) => o.proficient)
      .sort((a, b) => b.latestOk / b.nKeys - a.latestOk / a.nKeys || b.nKeys - a.nKeys);
  return list.filter((o) => o.n >= 2 && o.ok / o.n < 0.7).sort((a, b) => a.ok / a.n - b.ok / b.n || b.n - a.n);
}
function showTopic(k, group) {
  topic = k;
  viewingGroup = group;
  if (page !== 'progress') navTo('progress', true);
  else draw();
  otherPane();
}
function homeTrend(d) {
  if (!d.trend?.length) return '';
  const label = timeline ? 'First retry on each later day per question' : 'First attempt ever on each question';
  const rows = d.trend.map((x, i) => {
    const n = timeline ? x.delayed : x.first,
      ok = timeline ? x.delayedOk : x.firstOk;
    return { date: homeDate(x.start), n, ok, pct: homePct(ok, n) };
  });
  const current = Math.min(rows.length - 1, selectedWeek),
    r = rows[current];
  const bars = rows
    .map(({ pct, n, ok, date }, i) =>
      B(
        `<b>${pct}</b><i>${n > 0 ? `<span style="height:${pct}"></span>` : ''}</i><small>${i === rows.length - 1 ? 'Now' : date}</small>`,
        `selectedWeek=${i};draw()`,
        'hpColumn',
        '',
        'aria-pressed="' +
          (i === current) +
          '" aria-label="Week of ' +
          date +
          ' · ' +
          (n ? homeFraction(ok, n) + ' correct' : 'no attempts') +
          '"',
      ),
    )
    .join('');
  return `<section class="card stack"><div class="split"><h3>FP513 · Six weeks</h3><span class="num">${r.pct}</span></div>
    ${tabs(['First attempts', 'Later checks'], timeline, (i) => `timeline=${i};draw()`)}
    <div class="hpChart" style="--hpColor:var(--${timeline ? 'teal' : 'blue'})">${bars}</div>
    <div class="stack compact" aria-live="polite"><b>Week of ${r.date} · ${r.n ? homeFraction(r.ok, r.n) + ' correct' : 'No attempts'}</b><small>${label}. Calculations with new numbers count as the same question.</small></div></section>`;
}
function homeSelection(d, list) {
  const note = [
    'Under 70% correct across at least two attempts.',
    'Objectives with scheduled reviews due.',
    'Proficient objectives by latest accuracy.',
  ][viewingGroup];
  return `<section class="stack compact">${head('Topic results', link('Full analytics', "native('analytics')"))}
  ${tabs(['Needs work', 'Due', 'Strengths'], viewingGroup, (i) => `viewingGroup=${i};topic=0;showMoreTopics=false;draw()`)}
  <small>${note}</small>
  <div>${
    list.length
      ? list
          .slice(0, showMoreTopics ? list.length : 4)
          .map((o) =>
            action(
              o.id,
              esc(topics[o.id]),
              viewingGroup === 2 ? 'Latest answers' : 'All attempts',
              `showTopic('${o.id}',${viewingGroup})`,
              tag(
                viewingGroup === 2 ? homeFraction(o.latestOk, o.nKeys) : homeFraction(o.ok, o.n),
                viewingGroup === 2 ? 'green' : 'rust',
              ),
              viewingGroup === 2 ? 'mint' : 'warm',
            ),
          )
          .join('')
      : action('map', 'No matching objectives', 'Open the course roadmap to practice.', go('map'))
  }</div>
  ${list.length > 4 ? link(showMoreTopics ? 'Show fewer' : 'View all ' + list.length, 'showMoreTopics=!showMoreTopics;draw()') : ''}</section>`;
}
function homeRecent(list) {
  return list
    .filter((x) => Number.isSafeInteger(x.index) && x.index >= 0)
    .map((x) =>
      action(
        'retry',
        esc(topics[x.id] || 'Module ' + homeNum(x.mod)) + ' · #' + (x.index + 1),
        [homeDate(x.ts), x.count + (x.count === 1 ? ' miss' : ' misses')].filter(Boolean).join(' · '),
        `native('retry',${x.index})`,
        tag('Retry'),
        'warm',
      ),
    )
    .join('');
}
function homeEvidence(d, o) {
  if (!o) return '';
  const note = o.reviewDue
    ? 'Your coach has a review due for this topic.'
    : !o.attempted
      ? 'Try a course question to start tracking this objective.'
      : o.proficient
        ? o.recalled
          ? 'You also recalled this on a later day.'
          : 'Return on another day to test recall.'
        : o.okKeys < 2
          ? 'Answer two distinct course questions correctly to build evidence.'
          : 'Get at least 70% of the latest answers right across different questions.';
  const stats = [
    ['First attempts', o.firstOk, o.first],
    ['Latest answers', o.latestOk, o.nKeys],
    ['Calculations', o.calcOk, o.calcN],
  ];
  const misses = o.misses || (d.recent || []).filter((x) => x.id === o.id);
  return `<section class="card stack ${o.proficient ? 'mint' : 'warm'}">
    <div>${ey('FP513 · LO ' + o.id + ' · ' + homeFraction(o.ok, o.n) + ' correct')}<h2 style="margin-top:6px">${esc(topics[o.id])}</h2></div>
    <div class="grid tri hpTopicStats">${stats.map(([s, n, t]) => `<div><h3>${t ? homeFraction(n, t) : '—'}</h3><small>${s}</small></div>`).join('')}</div>
    <p>${note}</p>
    ${cta('Practice this concept', `native('practice','${o.id}')`)}
    <div class="split">${link('Read lesson', `native('read','${o.id}')`, 'lesson')}${link('Module results', `native('evidence',${+o.id[0]})`)}</div>
    ${misses.length ? `<div>${ey('Recent misses · Includes corrected items')}${homeRecent(misses.slice(0, 4))}${misses.length > 4 ? `<details><summary>View ${misses.length - 4} more</summary>${homeRecent(misses.slice(4))}</details>` : ''}</div>` : ''}
    </section>`;
}
function homeLocalJournal() {
  const log = historyLog.filter(
    (x) => x && typeof x.k === 'string' && (Object.hasOwn(studyPrompts, x.k) || /^drill[0-5]$/.test(x.k)),
  );
  const misses = log.filter((x) => !x.hit),
    flags = misses.filter((x) => x.conf === 2),
    repeated = misses.filter((x) => x.label === 'Annual yield used per period').length;
  const row = (x) =>
    action(
      x.hit ? 'check' : 'retry',
      esc(questionName(x.k)),
      x.hit ? 'Correct · ' + esc(x.correct) : esc(x.picked) + ' → ' + esc(x.correct),
      `visit('${x.k}')`,
      tag(confNames[x.conf] || 'Unrated', x.hit ? 'green' : 'rust'),
      x.hit ? 'mint' : 'warm',
    );
  return `<section class="card stack compact localJournal"><div class="journalIntro stack compact">${ey('This device · Extra practice')}<div class="split"><h2>${log.length ? homeFraction(log.length - misses.length, log.length) + ' correct' : 'Practice time'}</h2><span class="num" id="clock">${clockText()}</span></div><small>Time active this visit. These exercises stay separate from course scores and scheduled reviews.</small></div>
    <div class="grid"><button class="card soft stack compact" style="align-items:start" onclick="navTo('map',true)"><span class="num">${Object.keys(responses).length}/48</span><small>Quick checks ↗</small></button><button class="card soft stack compact" style="align-items:start" onclick="retryMisses(true)" ${flags.length ? '' : 'disabled'}><span class="num">${flags.length}</span><small>Missed when certain ${flags.length ? '↗' : ''}</small></button></div>
    ${misses.some((x) => !x.k.startsWith('drill')) ? cta('Retry missed objectives', 'retryMisses(false)') : ''}
    ${head('Mistake journal', link('Saved practice', go('saved')))}
    ${repeated >= 2 ? `<div class="callout">You chose the annual-rate result ${repeated} times. Write down the payment frequency first.</div>` : ''}
    ${misses.length ? misses.slice(0, 4).map(row).join('') : '<p class="small">Missed quick checks and bond exercises appear here.</p>'}
    ${log.length ? `<details><summary>All attempts · ${log.length}</summary>${log.map(row).join('')}</details>` : ''}</section>`;
}
function progress() {
  const d = homeData(),
    m = homeMeasures(d)[insight] || homeMeasures(d)[0],
    list = homeTopics(d, viewingGroup);
  const detail = homeEvidence(d, list.find((x) => x.id === topic) || list[0]);
  const prioritizeTopic = topic || !historyLog.length;
  const w = d.week,
    recent = d.recent || [];
  const tried = d.questionsTried,
    left = Number.isFinite(tried) ? d.questions - tried : NaN;
  const bankInfo = d.ready
    ? `<section class="card stack compact"><div class="split"><h3>FP513 questions</h3>${tag(homeFraction(tried, d.questions))}</div>
  ${d.questions > 0 && Number.isFinite(tried) ? bar((100 * tried) / d.questions) : ''}
  <small>${homeNum(tried)} bank questions tried · ${homeNum(left)} remaining</small>
  ${link('Open question bank', "native('study')", 'quiz')}</section>`
    : '';
  return [
    `${lead('FP513 · Investment planning', 'Progress', duoTools(), 'Tap a number to see what it measures.')}
    <section class="card stack">${metrics(d)}<div class="rule stack compact"><b>${m[0]}</b><p class="small">${d.ready ? m[4] : 'Study history unavailable. Check the original dashboard.'}</p>${link(m[5], m[6])}</div></section>
    ${homeTrend(d)}${homeSelection(d, list)}${bankInfo}`,
    `${prioritizeTopic ? detail : ''}${homeLocalJournal()}${prioritizeTopic ? '' : detail}
    <section>${head('Course misses', link('All courses', "native('misses')"))}
    ${recent.length ? `<small>Recent FP513 questions, including corrected ones. Retry with the original template.</small>${homeRecent(recent.slice(0, 4))}${recent.length > 4 ? `<details><summary>More missed questions</summary>${homeRecent(recent.slice(4))}</details>` : ''}` : '<small>No recent FP513 misses in this view.</small>'}</section>
    ${w ? `<section class="card stack compact">${ey('All courses · This week')}<h3>${w.n ? homeNum(w.accuracy) + '% on ' + homeNum(w.n) + ' questions' : 'No scored answers yet'}</h3><small>First answer per question this week. ${homeNum(w.minutes)} recorded minutes this week and ${homeNum(w.previousMinutes)} last week.</small>${link('Kaplan score log', "native('kaplan')")}</section>` : ''}
    ${link('How this works', go('about'), 'help')}`,
  ];
}
