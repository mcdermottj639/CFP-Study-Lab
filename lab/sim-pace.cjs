// How good is the pace projection? Runs the real coach (lab/sim-sessions.cjs, jsdom, simulated clock) for 54 days, then at
// several check days projects "objectives tried / proficient on the last day" from the answers so far with
// fp513-forecast.js pace() and compares with what actually happened. Tried for each rate window, so the window is chosen
// on evidence. Synthetic learners from zero progress; a model, not Jack's memory.
//   NODE_PATH=<jsdom@26> node lab/sim-pace.cjs [--seeds 6] [--days 54] [--policies ladder,ladder+fresh] [--memory fsrs|half] [--transfer 0]
const FC = require('../fp513-forecast.js'), { life } = require('./sim-sessions.cjs');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const DAY = 86400000, WINDOWS = [7, 14, 21, 999], CHECKS = [14, 21, 28, 35, 42];
(async () => {
  const o = { days: +arg('days', 54), minutes: 10, seeds: +arg('seeds', 6), target: 0.9, memory: arg('memory', 'fsrs'), transfer: +arg('transfer', 1), keep: true };
  const policies = arg('policies', 'ladder,ladder+fresh').split(','), err = {}, thin = {}, flat = { tried: [], prof: [] }; let runs = 0;
  WINDOWS.forEach((w) => { err[w] = { tried: [], prof: [], triedBias: [], profBias: [] }; thin[w] = 0; });
  for (const policy of policies) for (let s = 1; s <= o.seeds; s++) {
    const r = await life(policy, s, o), ids = [...new Set(Object.values(r.keyLo))], end = r.t0 + o.days * DAY;
    const fin = FC.pace(r.attempts, end, r.keyLo, ids, end);
    if (fin.tried !== r.tried || fin.prof !== r.proficient) throw new Error('pace() disagrees with the app: ' + fin.tried + '/' + fin.prof + ' vs ' + r.tried + '/' + r.proficient);
    runs++;
    CHECKS.filter((d) => d < o.days).forEach((d) => { const c = FC.pace(r.attempts, r.t0 + d * DAY, r.keyLo, ids, end); flat.tried.push(fin.tried - c.tried); flat.prof.push(Math.abs(fin.prof - c.prof)); });
    CHECKS.filter((d) => d < o.days).forEach((d) => WINDOWS.forEach((w) => {
      const p = FC.pace(r.attempts, r.t0 + d * DAY, r.keyLo, ids, end, { window: w });
      if (!p.ok) { thin[w]++; return; }
      err[w].tried.push(Math.abs(p.projTried - fin.tried)); err[w].prof.push(Math.abs(p.projProf - fin.prof));
      err[w].triedBias.push(p.projTried - fin.tried); err[w].profBias.push(p.projProf - fin.prof);
    }));
  }
  const mean = (a) => (a.length ? +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(2) : null), table = {};
  WINDOWS.forEach((w) => { table[w === 999 ? 'all history' : w + ' days'] = { 'tried: mean error (of 48)': mean(err[w].tried), 'tried: bias': mean(err[w].triedBias), 'proficient: mean error': mean(err[w].prof), 'proficient: bias': mean(err[w].profBias), projections: err[w].tried.length, 'not enough data': thin[w] }; });
  table['no projection (today\'s count)'] = { 'tried: mean error (of 48)': mean(flat.tried), 'proficient: mean error': mean(flat.prof), projections: flat.tried.length };
  console.log(JSON.stringify({ runs, policies, memory: o.memory, transfer: o.transfer, checks: CHECKS })); console.table(table);
})();
