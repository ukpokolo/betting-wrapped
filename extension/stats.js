// Pure stats logic: no DOM, no extension APIs, so it can be unit-tested in Node.
// Input is the slim bet format produced by content.js (or an uploaded JSON file).

export const WON = 20;
export const LOST = 30;
const LEG_WON = 1;
const LEG_LOST = 2;
// SportyBet reports a cashed-out slip as "won" (status 20) even when the cash-out was for the stake
// or less. The list endpoint has no cash-out field; the per-bet detail does (cashOutAmount), and
// content.js copies it onto the bet as `cash` (and potentialWinnings as `pot`).

/** True when the bookmaker's own detail record says this slip was cashed out. */
export const isCashout = (b) => typeof b.cash === 'number' && b.cash > 0;
/** A slip that was won on its result (not cashed out). */
export const isWin = (b) => b.status === WON && !isCashout(b);

export const SPORTS = {
  'sr:sport:1': 'Football',
  'sr:sport:2': 'Basketball',
  'sr:sport:3': 'Baseball',
  'sr:sport:4': 'Ice Hockey',
  'sr:sport:5': 'Tennis',
  'sr:sport:6': 'Handball',
  'sr:sport:12': 'Rugby',
  'sr:sport:16': 'American Football',
  'sr:sport:19': 'Snooker',
  'sr:sport:20': 'Table Tennis',
  'sr:sport:21': 'Cricket',
  'sr:sport:22': 'Darts',
  'sr:sport:23': 'Volleyball',
};

const DOW = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const num = (v) => (Number.isFinite(+v) ? +v : 0);
const str = (v) => (typeof v === 'string' ? v : '');

/** Validate and coerce untrusted input into the slim bet shape. Drops anything unusable. */
export function normalizeBets(raw) {
  const list = Array.isArray(raw) ? raw : Array.isArray(raw?.bets) ? raw.bets : [];
  const out = [];
  for (const b of list) {
    if (!b || typeof b !== 'object') continue;
    const t = num(b.t);
    if (!t) continue;
    const sel = (Array.isArray(b.sel) ? b.sel : []).map((s) => ({
      sport: str(s?.sport),
      league: str(s?.league),
      home: str(s?.home),
      away: str(s?.away),
      market: str(s?.market),
      pick: str(s?.pick),
      odds: num(s?.odds),
      st: num(s?.st),
    }));
    const cash = b.cash === null || b.cash === undefined || b.cash === '' ? null : num(b.cash);
    const pot = b.pot === null || b.pot === undefined || b.pot === '' ? null : num(b.pot);
    out.push({ id: str(b.id), t, stake: num(b.stake), win: num(b.win), status: num(b.status), cash, pot, sel });
  }
  return out.sort((a, b) => a.t - b.t);
}

const blank = () => ({ bets: 0, staked: 0, returned: 0, won: 0, cashed: 0 });
function addTo(map, key, bet) {
  const a = (map[key] ??= blank());
  a.bets++;
  a.staked += bet.stake;
  a.returned += bet.win;
  if (isWin(bet)) a.won++;
  else if (isCashout(bet)) a.cashed++;
}
const withNet = (a) => ({ ...a, net: a.returned - a.staked });

export function marketName(market) {
  return market
    .replace(/\b\d+\.\d+\b/g, '')
    .replace(/\s+\d+\s*$/, '')
    .replace(/^1st half/i, '1st Half')
    .replace(/\s+/g, ' ')
    .trim();
}

function dateParts(tz) {
  const day = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' });
  const wd = new Intl.DateTimeFormat('en-GB', { timeZone: tz, weekday: 'long' });
  const dayLabel = new Intl.DateTimeFormat('en-GB', { timeZone: tz, day: 'numeric', month: 'short' });
  return {
    dayKey: (t) => day.format(new Date(t)),
    weekday: (t) => wd.format(new Date(t)),
    dayLabel: (t) => dayLabel.format(new Date(t)),
  };
}

function monthRange(firstKey, lastKey) {
  const keys = [];
  let [y, m] = firstKey.split('-').map(Number);
  const [ly, lm] = lastKey.split('-').map(Number);
  while (y < ly || (y === ly && m <= lm)) {
    keys.push(`${y}-${String(m).padStart(2, '0')}`);
    if (++m > 12) {
      m = 1;
      y++;
    }
  }
  return keys;
}

function streaks(bets) {
  let win = 0;
  let loss = 0;
  let bestWin = 0;
  let bestLoss = 0;
  for (const b of bets) {
    if (isCashout(b)) {
      // cashed out: not a win or a loss by result, so it ends both kinds of run
      win = 0;
      loss = 0;
      continue;
    }
    if (isWin(b)) {
      win++;
      loss = 0;
    } else {
      loss++;
      win = 0;
    }
    bestWin = Math.max(bestWin, win);
    bestLoss = Math.max(bestLoss, loss);
  }
  return { bestWin, bestLoss };
}

function tallyLegs(bets) {
  const sports = {};
  const leagues = {};
  const teams = {};
  const markets = {};
  const seen = new Set();
  let legsTot = 0;
  let legsWon = 0;
  const bump = (map, key, bet, s) => {
    const a = (map[key] ??= { legs: 0, won: 0, bets: 0 });
    a.legs++;
    if (s.st === LEG_WON) a.won++;
    const sk = `${key}|${bet.id}|${bet.t}`;
    if (!seen.has(sk)) {
      seen.add(sk);
      a.bets++;
    }
  };
  for (const b of bets) {
    for (const s of b.sel) {
      if (s.st !== LEG_WON && s.st !== LEG_LOST) continue;
      legsTot++;
      if (s.st === LEG_WON) legsWon++;
      bump(sports, SPORTS[s.sport] || 'Other sports', b, s);
      if (s.league) bump(leagues, s.league, b, s);
      for (const team of [s.home, s.away]) if (team) bump(teams, `T|${team}`, b, s);
      if (s.market) bump(markets, `M|${marketName(s.market)}`, b, s);
    }
  }
  const strip = (m, prefix) =>
    Object.entries(m).map(([k, v]) => [prefix ? k.slice(prefix.length) : k, v]);
  return {
    legsTot,
    legsWon,
    sports: strip(sports),
    leagues: strip(leagues).sort((a, b) => b[1].legs - a[1].legs),
    teams: strip(teams, 'T|').sort((a, b) => b[1].legs - a[1].legs),
    markets: strip(markets, 'M|').sort((a, b) => b[1].legs - a[1].legs),
  };
}

function slipKind(bet) {
  const kinds = [...new Set(bet.sel.map((s) => SPORTS[s.sport] || 'Other sports'))];
  if (!kinds.length) return null;
  return kinds.length > 1 ? 'Mixed' : kinds[0];
}

function oddsBucket(total) {
  if (total < 3) return '<3';
  if (total < 5) return '3-5';
  if (total < 10) return '5-10';
  return '10+';
}

/**
 * Compare what each cash-out paid with what holding the slip would have paid, using the final
 * result of its legs. If any leg lost, holding would have paid nothing; if every leg won, it would
 * have paid the slip's potential winnings. Anything else (unsettled legs, missing data) is unknown.
 */
export function cashoutAnalysis(cashedBets, dayLabel = (t) => String(t)) {
  const rows = cashedBets.map((b) => {
    const anyLost = b.sel.some((s) => s.st === LEG_LOST);
    const allWon = b.sel.length > 0 && b.sel.every((s) => s.st === LEG_WON);
    let outcome = 'unknown';
    let hold = null;
    if (anyLost) {
      outcome = 'lost';
      hold = 0;
    } else if (allWon && b.pot !== null) {
      outcome = 'won';
      hold = b.pot;
    }
    return {
      t: b.t,
      when: dayLabel(b.t),
      stake: b.stake,
      cash: b.cash,
      legs: b.sel.length,
      outcome,
      hold,
      effect: hold === null ? null : b.cash - hold,
    };
  });
  const known = rows.filter((r) => r.effect !== null);
  const helped = known.filter((r) => r.effect > 0);
  const hurt = known.filter((r) => r.effect < 0);
  const sum = (a, f) => a.reduce((t, r) => t + f(r), 0);
  return {
    n: rows.length,
    staked: sum(rows, (r) => r.stake),
    received: sum(rows, (r) => r.cash),
    helped: { n: helped.length, amount: sum(helped, (r) => r.effect) },
    hurt: { n: hurt.length, amount: -sum(hurt, (r) => r.effect) },
    unknown: rows.length - known.length,
    effect: sum(known, (r) => r.effect),
    rows: rows.sort((a, b) => a.t - b.t),
  };
}

export function computeStats(allBets, tz = Intl.DateTimeFormat().resolvedOptions().timeZone) {
  const settled = allBets.filter((b) => b.status === WON || b.status === LOST);
  const skipped = allBets.length - settled.length;
  if (!settled.length) return { n: 0, skipped };

  const dp = dateParts(tz);
  const monthKey = (t) => dp.dayKey(t).slice(0, 7);
  const monthMap = {};
  const dowMap = {};
  const dayMap = {};
  const oddsMap = {};
  const kindMap = {};
  const sizeMap = {};
  for (const b of settled) {
    addTo(monthMap, monthKey(b.t), b);
    addTo(dowMap, dp.weekday(b.t), b);
    const dk = dp.dayKey(b.t);
    const d = (dayMap[dk] ??= { n: 0, net: 0, label: dp.dayLabel(b.t) });
    d.n++;
    d.net += b.win - b.stake;
    if (b.sel.length) {
      b.total = b.sel.reduce((p, s) => p * (s.odds || 1), 1);
      addTo(oddsMap, oddsBucket(b.total), b);
      addTo(kindMap, slipKind(b), b);
      addTo(sizeMap, b.sel.length, b);
    }
  }

  const keys = Object.keys(monthMap).sort();
  const multiYear = keys[0].slice(0, 4) !== keys.at(-1).slice(0, 4);
  const monthLabel = (k) => {
    const [y, m] = k.split('-').map(Number);
    const name = new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: 'UTC' }).format(Date.UTC(y, m - 1, 15));
    return multiYear ? `${name} '${String(y).slice(2)}` : name;
  };
  const months = monthRange(keys[0], keys.at(-1)).map((k) => ({
    key: k,
    label: monthLabel(k),
    ...withNet(monthMap[k] ?? blank()),
  }));

  const legs = tallyLegs(settled);
  const dayEntries = Object.values(dayMap);
  const staked = settled.reduce((a, b) => a + b.stake, 0);
  const returned = settled.reduce((a, b) => a + b.win, 0);
  const won = settled.filter(isWin);
  const cashed = settled.filter(isCashout);
  const bestSlip = [...won].sort((a, b) => b.win - a.win)[0];
  const near = settled.filter((b) => b.status === LOST && b.sel.filter((s) => s.st === LEG_LOST).length === 1);
  const { bestWin, bestLoss } = streaks(settled);

  return {
    n: settled.length,
    skipped,
    first: settled[0].t,
    last: settled.at(-1).t,
    staked,
    returned,
    net: returned - staked,
    won: won.length,
    cashed: cashed.length,
    cashout: cashed.length ? cashoutAnalysis(cashed, dp.dayLabel) : null,
    avgStake: staked / settled.length,
    maxStake: Math.max(...settled.map((b) => b.stake)),
    activeDays: dayEntries.length,
    months,
    dow: DOW.map((d) => ({ d, ...withNet(dowMap[d] ?? blank()) })),
    odds: ['<3', '3-5', '5-10', '10+'].map((k) => ({ k, ...withNet(oddsMap[k] ?? blank()) })),
    kinds: Object.entries(kindMap).map(([k, v]) => ({ k, ...withNet(v) })),
    sizes: Object.entries(sizeMap).map(([k, v]) => ({ n: +k, ...withNet(v) })).sort((a, b) => a.n - b.n),
    noLegBets: settled.filter((b) => !b.sel.length).length,
    ...legs,
    bestWinStreak: bestWin,
    bestLossStreak: bestLoss,
    bestSlip: bestSlip && {
      when: dp.dayLabel(bestSlip.t),
      stake: bestSlip.stake,
      win: bestSlip.win,
      legs: bestSlip.sel.length,
      odds: bestSlip.total ? +bestSlip.total.toFixed(2) : null,
    },
    bestDay: [...dayEntries].sort((a, b) => b.net - a.net)[0],
    worstDay: [...dayEntries].sort((a, b) => a.net - b.net)[0],
    busyDay: [...dayEntries].sort((a, b) => b.n - a.n)[0],
    nearMisses: near.length,
    nearStake: near.reduce((a, b) => a + b.stake, 0),
  };
}
