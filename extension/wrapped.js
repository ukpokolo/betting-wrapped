import { computeStats, normalizeBets } from './stats.js';
import { demoBets } from './demo.js';

const app = document.getElementById('app');
const dotsEl = document.getElementById('dots');

// ---------- helpers ----------
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ESC[c]);
const SYMBOLS = { NGN: '₦', GHS: 'GH₵', KES: 'KSh ', UGX: 'USh ', TZS: 'TSh ', ZMW: 'ZK', ZAR: 'R' };
const fmt = (currency) => {
  const sym = SYMBOLS[currency] ?? (currency ? `${currency} ` : '');
  const N = (n) => Math.round(Math.abs(n)).toLocaleString('en');
  return {
    N,
    M: (n) => (n < 0 ? '−' : '') + sym + N(n),
    S: (n) => (n > 0 ? '+' : n < 0 ? '−' : '') + sym + N(n),
    // short form (1.2M) for tight spots like chart labels
    SC: (n) => (n > 0 ? '+' : n < 0 ? '−' : '') + sym + new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(Math.abs(n)),
    sym,
  };
};

// ---------- fit big numbers to their box ----------
// Amounts can run to millions, so a number is shrunk until it fits instead of spilling out.
const FIT_SELECTOR = '.card .n, .big';
const FIT_MIN_PX = 11;
const finalText = (el) => (el.dataset.count ? (el.dataset.pre || '') + Number(el.dataset.count).toLocaleString('en') : null);

function fitOne(el) {
  el.style.fontSize = '';
  const live = el.textContent;
  const final = finalText(el);
  if (final !== null) el.textContent = final; // size for the number it will count up to
  let px = parseFloat(getComputedStyle(el).fontSize);
  while (el.scrollWidth > el.clientWidth + 1 && px > FIT_MIN_PX) {
    px -= 1;
    el.style.fontSize = px + 'px';
  }
  if (final !== null) el.textContent = live;
}

function fitNumbers() {
  app.querySelectorAll(FIT_SELECTOR).forEach(fitOne);
}

let fitTimer = 0;
addEventListener('resize', () => {
  clearTimeout(fitTimer);
  fitTimer = setTimeout(fitNumbers, 150);
});
const pct = (a, b) => (b ? `${Math.round((a / b) * 100)}%` : '–');
const sign = (n) => (n >= 0 ? 'pos' : 'neg');
const wonText = (a) => `${a.won}/${a.bets} won${a.cashed ? `, ${a.cashed} cashed out` : ''}`;
const rate = (v) => (v.legs ? v.won / v.legs : 0);
const rateColor = (r) => (r >= 0.7 ? 'var(--lime)' : r >= 0.6 ? 'var(--cyan)' : 'var(--pink)');
const dayLong = (t) => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
const reveal = (html) => `<div class="reveal">${html}</div>`;
const sumGroup = (sizes, lo, hi) =>
  sizes
    .filter((s) => s.n >= lo && s.n <= hi)
    .reduce((a, s) => ({ bets: a.bets + s.bets, won: a.won + s.won, cashed: a.cashed + s.cashed, staked: a.staked + s.staked, returned: a.returned + s.returned }), { bets: 0, won: 0, cashed: 0, staked: 0, returned: 0 });

function hbars(rows) {
  return `<div class="bars">${rows
    .map(
      (r) =>
        `<div class="hrow reveal"><div class="lbl">${esc(r.label)}</div><div class="track"><div class="fill" style="--w:${Math.max(r.pct * 100, 2)}%;--fc:${r.color}"></div></div><div class="val">${esc(r.val)}</div></div>`,
    )
    .join('')}</div>`;
}

function dbars(rows) {
  const mx = Math.max(...rows.map((r) => Math.abs(r.net)), 1);
  return `<div class="bars">${rows
    .map(
      (r) =>
        `<div class="hrow reveal"><div class="lbl">${esc(r.label)}</div><div class="div"><i class="${r.net >= 0 ? 'p' : 'n'}" style="--w:${(Math.abs(r.net) / mx) * 50}%"></i></div><div class="val ${sign(r.net)}">${esc(r.val)}</div></div>`,
    )
    .join('')}</div>`;
}

function monthChart(months, f) {
  const W = 900;
  const H = 320;
  const base = H / 2 + 10;
  const mx = Math.max(...months.map((m) => Math.abs(m.net)), 1);
  const bw = W / months.length;
  const fs = months.length > 10 ? 13 : 19;
  // labels that would crowd their neighbours switch to the short form (1.2M)
  const barLabel = (n) => {
    const t = f.S(n);
    return t.length * fs * 0.62 > bw * 0.95 ? f.SC(n) : t;
  };
  let s = `<svg viewBox="0 0 ${W} ${H + 30}" width="100%" role="img" aria-label="Net result by month"><line x1="0" x2="${W}" y1="${base}" y2="${base}" stroke="rgba(255,255,255,.5)" stroke-width="2"/>`;
  months.forEach((m, i) => {
    const x = i * bw + bw * 0.18;
    const w = bw * 0.64;
    const h = (Math.abs(m.net) / mx) * (H / 2 - 30);
    const y = m.net >= 0 ? base - h : base;
    const empty = m.bets === 0;
    const col = empty ? 'rgba(255,255,255,.2)' : m.net >= 0 ? '#c6ff3d' : '#ff4fa3';
    s += `<rect x="${x}" y="${empty ? base - 3 : y}" width="${w}" height="${empty ? 6 : Math.max(h, 3)}" rx="10" fill="${col}"/>`;
    const ly = empty ? base - 14 : m.net >= 0 ? y - 10 : y + h + 22;
    s += `<text x="${x + w / 2}" y="${ly}" text-anchor="middle" fill="#fff" font-size="${fs}" font-weight="800">${empty ? 'no bets' : esc(barLabel(m.net))}</text>`;
    s += `<text x="${x + w / 2}" y="${H + 22}" text-anchor="middle" fill="#fff" opacity=".85" font-size="${fs + 1}" font-weight="800">${esc(m.label)}</text>`;
  });
  return `${s}</svg>`;
}

const rank = (rows) =>
  `<div class="rank">${rows.map((r, i) => `<div class="rk reveal"><b>${i + 1}</b><span>${esc(r[0])}</span><em>${esc(r[1])}</em></div>`).join('')}</div>`;

const card = (title, big, desc, cls = '') =>
  `<div class="card reveal"><div class="t">${esc(title)}</div><div class="n ${cls}">${esc(big)}</div><div class="d">${desc}</div></div>`;

// ---------- slides ----------
function introSlide(s) {
  const y1 = new Date(s.first).getFullYear();
  const y2 = new Date(s.last).getFullYear();
  const year = y1 === y2 ? y1 : `${y1}–${y2}`;
  return `<section class="slide"><div class="kicker reveal">Your year in bets</div><h1 class="reveal">Betting<br>Wrapped<br><span class="pos">${year}</span></h1><p class="sub reveal">${s.n} slips across ${s.activeDays} betting days, ${dayLong(s.first)} – ${dayLong(s.last)}. Scroll to see how it went.</p><div class="hint">scroll ↓</div></section>`;
}

function moneySlide(s, f) {
  const roi = (s.net / s.staked) * 100;
  return `<section class="slide"><div class="kicker reveal">The money</div><h2 class="reveal">You staked</h2><div class="big reveal" data-count="${s.staked}" data-pre="${esc(f.sym)}">${esc(f.sym)}0</div><p class="sub reveal">…and got back <b>${esc(f.M(s.returned))}</b>. That leaves you</p><div class="big big2 reveal ${sign(s.net)}" data-count="${Math.abs(s.net)}" data-pre="${s.net >= 0 ? '+' : '−'}${esc(f.sym)}">0</div><p class="sub reveal">${roi >= 0 ? 'up' : 'down'} ${Math.abs(roi).toFixed(1)}% on everything staked. Average slip: ${esc(f.M(s.avgStake))}, biggest: ${esc(f.M(s.maxStake))}.</p></section>`;
}

function monthSlides(s, f) {
  const active = s.months.filter((m) => m.bets > 0);
  const best = [...active].sort((a, b) => b.net - a.net)[0];
  const worst = [...active].sort((a, b) => a.net - b.net)[0];
  const noWin = active.filter((m) => m.won === 0);
  const empty = s.months.filter((m) => m.bets === 0);
  const title = best.net > 0 ? `${esc(best.label)} was your best month` : `${esc(worst.label)} was the toughest`;
  const lead = best.net > 0 ? `${esc(best.label)} made ${esc(f.S(best.net))} from ${best.bets} slips.` : `${esc(worst.label)} cost ${esc(f.M(Math.abs(worst.net)))} over ${worst.bets} slips.`;
  const nw = noWin.length && noWin.length < active.length ? ` ${esc(noWin.map((m) => m.label).join(', '))} had no winning slips.` : '';
  const em = empty.length ? ` No bets in ${esc(empty.map((m) => m.label).join(', '))}.` : '';
  const chart =
    s.months.length > 1
      ? `<section class="slide"><div class="kicker reveal">Month by month</div><h2 class="reveal">${title}</h2><div class="reveal">${monthChart(s.months, f)}</div><p class="sub reveal">${lead}${nw}${em}</p></section>`
      : '';
  const cards = s.months
    .map((m) =>
      card(
        m.label,
        m.bets ? f.S(m.net) : '—',
        m.bets ? `${m.won}/${m.bets} slips won (${pct(m.won, m.bets)})${m.cashed ? ` · ${m.cashed} cashed out` : ''}<br>staked ${esc(f.M(m.staked))}` : 'no bets placed',
        m.bets ? sign(m.net) : '',
      ),
    )
    .join('');
  return `${chart}<section class="slide"><div class="kicker reveal">The monthly scorecard</div><h2 class="reveal">Each month in numbers</h2><div class="cards">${cards}</div></section>`;
}

function sportSlide(s, f) {
  const kinds = s.kinds.filter((k) => k.k !== 'Mixed').sort((a, b) => b.bets - a.bets);
  if (!kinds.length) return '';
  const top = kinds[0];
  const bestNet = [...kinds].filter((k) => k.bets >= 3).sort((a, b) => b.net - a.net)[0];
  let title = `Mostly ${esc(top.k)}.`;
  if (kinds.length === 1) title = `${esc(top.k)} all the way.`;
  else if (bestNet && bestNet.k !== top.k && bestNet.net > 0) title = `${esc(top.k)} fills the slip. ${esc(bestNet.k)} pays.`;
  const bySport = [...s.sports].sort((a, b) => b[1].legs - a[1].legs).slice(0, 2);
  const cards =
    bySport.map(([n, v]) => card(`${n} picks`, v.legs, `${pct(v.won, v.legs)} individual picks landed`)).join('') +
    card('All picks', s.legsTot, `${pct(s.legsWon, s.legsTot)} landed overall`);
  return `<section class="slide"><div class="kicker reveal">Sports</div><h2 class="reveal">${title}</h2>${dbars(kinds.map((k) => ({ label: `${k.k} slips`, net: k.net, val: `${f.S(k.net)} · ${wonText(k)}` })))}<div class="cards">${cards}</div></section>`;
}

function leagueSlide(s) {
  const top = s.leagues.slice(0, 8);
  if (top.length < 2) return '';
  return `<section class="slide"><div class="kicker reveal">Leagues</div><h2 class="reveal">Where you spent your picks</h2>${hbars(top.map(([n, v]) => ({ label: n, pct: v.legs / top[0][1].legs, val: `${v.legs} picks · ${pct(v.won, v.legs)}`, color: rateColor(rate(v)) })))}<p class="sub reveal">Green = 70%+ of picks landed, blue = 60%+, pink = lower.</p></section>`;
}

function clubSlides(s) {
  const top = s.teams.slice(0, 5);
  if (top.length < 3) return '';
  const rows = top.map(([n, v]) => [n, `${v.legs} matches · ${pct(v.won, v.legs)} hit`]);
  const main = `<section class="slide"><div class="kicker reveal">Clubs</div><h2 class="reveal">The clubs you couldn't quit</h2>${rank(rows)}<p class="sub reveal">Matches featuring each club across your slips, and how often your pick in that match landed.</p></section>`;
  const eligible = s.teams.filter(([, v]) => v.legs >= 4);
  const charms = [...eligible].filter(([, v]) => rate(v) >= 0.8).sort((a, b) => rate(b[1]) - rate(a[1]) || b[1].legs - a[1].legs).slice(0, 6);
  const rough = [...eligible].filter(([, v]) => rate(v) <= 0.35).sort((a, b) => rate(a[1]) - rate(b[1]) || b[1].legs - a[1].legs).slice(0, 4);
  if (!charms.length && !rough.length) return main;
  const chip = (cls) => ([n, v]) => `<span class="chip reveal ${cls}">${esc(n)}<small>${v.won}/${v.legs}</small></span>`;
  const left = charms.length ? `<div><div class="kicker reveal">Rarely let you down</div><div class="chips">${charms.map(chip('')).join('')}</div></div>` : '';
  const right = rough.length ? `<div><div class="kicker reveal">Rough patches</div><div class="chips">${rough.map(chip('bad')).join('')}</div></div>` : '';
  return `${main}<section class="slide"><div class="kicker reveal">Clubs · lucky charms &amp; rough patches</div><h2 class="reveal">Who treats you well, and who doesn't</h2><div class="two">${left}${right}</div><p class="sub reveal">Minimum 4 matches. Small samples, so treat them as trivia, not a system.</p></section>`;
}

function marketSlide(s) {
  const mk = s.markets.slice(0, 6);
  if (mk.length < 2) return '';
  const solid = mk.filter(([, v]) => v.legs >= 15);
  const best = [...solid].sort((a, b) => rate(b[1]) - rate(a[1]))[0];
  const worst = [...solid].sort((a, b) => rate(a[1]) - rate(b[1]))[0];
  const sub = best && worst && best[0] !== worst[0] ? `${esc(best[0])} was your most reliable market (${pct(best[1].won, best[1].legs)}). ${esc(worst[0])} was the weakest of the big ones (${pct(worst[1].won, worst[1].legs)}).` : 'How often your picks landed in each market you used most.';
  return `<section class="slide"><div class="kicker reveal">Markets</div><h2 class="reveal">What you actually bet on</h2>${hbars(mk.map(([n, v]) => ({ label: n, pct: rate(v), val: `${pct(v.won, v.legs)} · ${v.legs} picks`, color: rateColor(rate(v)) })))}<p class="sub reveal">${sub}</p></section>`;
}

function calendarSlide(s, f) {
  const solid = s.dow.filter((d) => d.bets >= 3);
  const best = [...solid].sort((a, b) => b.net - a.net)[0];
  const worst = [...solid].sort((a, b) => a.net - b.net)[0];
  const split = best && worst && best.net > 0 && worst.net < 0;
  const title = split ? `${esc(best.d)}s paid. ${esc(worst.d)}s didn't.` : 'Your week in bets';
  const sub = worst && worst.net < 0 ? `Net result by the day you placed the slip. ${esc(worst.d)} was your toughest day: ${worst.bets} slips, ${esc(f.S(worst.net))}.` : 'Net result by the day you placed the slip.';
  return `<section class="slide"><div class="kicker reveal">Your calendar</div><h2 class="reveal">${title}</h2>${dbars(s.dow.map((d) => ({ label: d.d, net: d.net, val: `${f.S(d.net)} · ${d.bets} slips` })))}<p class="sub reveal">${sub}</p></section>`;
}

function momentsSlide(s, f) {
  const cards = [];
  if (s.bestSlip) cards.push(card('Best slip', f.M(s.bestSlip.win), `${esc(s.bestSlip.when)} · ${esc(f.M(s.bestSlip.stake))} stake${s.bestSlip.legs ? ` · ${s.bestSlip.legs} legs` : ''}${s.bestSlip.odds ? ` · ${s.bestSlip.odds}x` : ''}`, 'pos'));
  cards.push(card('Best day', f.S(s.bestDay.net), `${esc(s.bestDay.label)} · ${s.bestDay.n} slips`, sign(s.bestDay.net)));
  cards.push(card('Longest win run', s.bestWinStreak, 'slips in a row'));
  cards.push(card('Longest losing run', s.bestLossStreak, 'slips in a row', 'neg'));
  if (s.nearMisses) cards.push(card('So close', s.nearMisses, `slips lost by exactly one leg (${esc(f.M(s.nearStake))} staked)`));
  cards.push(card('Busiest day', s.busyDay.n, `slips on ${esc(s.busyDay.label)} (${esc(f.S(s.busyDay.net))})`));
  return `<section class="slide"><div class="kicker reveal">Moments</div><h2 class="reveal">The highs and the lows</h2><div class="cards">${cards.join('')}</div></section>`;
}

function oddsSlide(s, f) {
  const odds = s.odds.filter((o) => o.bets > 0);
  if (!odds.length) return '';
  const groups = [['1–2 leg slips', sumGroup(s.sizes, 1, 2)], ['3–4 leg slips', sumGroup(s.sizes, 3, 4)], ['5–6 leg slips', sumGroup(s.sizes, 5, 6)], ['7+ leg slips', sumGroup(s.sizes, 7, 99)]].filter(([, g]) => g.bets > 0);
  const cards = groups.map(([t, g]) => card(t, f.S(g.returned - g.staked), wonText(g), sign(g.returned - g.staked))).join('');
  return `<section class="slide"><div class="kicker reveal">Slip size &amp; odds</div><h2 class="reveal">Where the money moved</h2>${dbars(odds.map((o) => ({ label: `${o.k} total odds`, net: o.net, val: `${f.S(o.net)} · ${wonText(o)}` })))}<div class="cards">${cards}</div></section>`;
}

const MAX_CASHOUT_BARS = 6;

function cashoutSlide(s, f) {
  const c = s.cashout;
  if (!c) return '';
  const known = c.n - c.unknown;
  const net = c.effect;
  const verdict = !known
    ? 'Not enough settled legs to compare yet.'
    : net < 0
      ? `Holding every one to the end would have paid you ${esc(f.M(Math.abs(net)))} more.`
      : net > 0
        ? `Cashing out beat holding by ${esc(f.M(net))}.`
        : 'Cashing out and holding came out even.';
  const cards =
    card('Cashed out', c.n, `${esc(f.M(c.staked))} staked, ${esc(f.M(c.received))} received`) +
    card('Saved you', c.helped.n, `the slip lost after you cashed out (${esc(f.S(c.helped.amount))})`, 'pos') +
    card('Cost you', c.hurt.n, `the slip won after you cashed out (${esc(f.S(-c.hurt.amount))})`, 'neg') +
    card('Net effect', known ? f.S(net) : '—', 'vs holding to the end', known ? sign(net) : '');
  const judged = c.rows.filter((r) => r.effect !== null).sort((a, b) => Math.abs(b.effect) - Math.abs(a.effect));
  const rows = judged
    .slice(0, MAX_CASHOUT_BARS)
    .map((r) => ({ label: `${r.when} · ${r.outcome === 'won' ? 'would have won' : 'would have lost'}`, net: r.effect, val: `${f.S(r.effect)} · took ${f.M(r.cash)}` }));
  const hidden = judged.length - MAX_CASHOUT_BARS;
  const more = hidden > 0 ? `<p class="sub reveal">Showing the ${MAX_CASHOUT_BARS} biggest swings; ${hidden} smaller ones are in the totals.</p>` : '';
  const unk = c.unknown ? `<p class="sub reveal">${c.unknown} cash-out${c.unknown === 1 ? '' : 's'} left out: some legs hadn't settled.</p>` : '';
  return `<section class="slide"><div class="kicker reveal">Cash-outs</div><h2 class="reveal">Did cashing out help?</h2>${rows.length ? dbars(rows) : ''}<div class="cards">${cards}</div><p class="sub reveal">${verdict} Judged by the final result, which you couldn't know at the time. A leg that lost counts as the slip losing; if all legs won, it counts as the full potential payout.</p>${more}${unk}</section>`;
}

function reportItems(s, f) {
  const active = s.months.filter((m) => m.bets > 0);
  const bestM = [...active].sort((a, b) => b.net - a.net)[0];
  const noWin = active.filter((m) => m.won === 0);
  const worked = [];
  const cost = [];
  const watch = [];

  const kinds = s.kinds.filter((k) => k.k !== 'Mixed' && k.bets >= 3).sort((a, b) => b.net - a.net);
  if (kinds[0]?.net > 0) worked.push(`${esc(kinds[0].k)} slips returned ${esc(f.S(kinds[0].net))} on ${kinds[0].bets} slips.`);
  const groups = [['1–2 leg', sumGroup(s.sizes, 1, 2)], ['3–4 leg', sumGroup(s.sizes, 3, 4)], ['5–6 leg', sumGroup(s.sizes, 5, 6)], ['7+ leg', sumGroup(s.sizes, 7, 99)]].filter(([, g]) => g.bets >= 5);
  const bestGroup = [...groups].sort((a, b) => b[1].returned - b[1].staked - (a[1].returned - a[1].staked))[0];
  if (bestGroup && bestGroup[1].returned > bestGroup[1].staked) worked.push(`${esc(f.S(bestGroup[1].returned - bestGroup[1].staked))} came from ${bestGroup[0]} slips (${bestGroup[1].bets} slips).`);
  const mk = s.markets.filter(([, v]) => v.legs >= 15).sort((a, b) => rate(b[1]) - rate(a[1]))[0];
  if (mk && rate(mk[1]) >= 0.65) worked.push(`"${esc(mk[0])}" landed ${pct(mk[1].won, mk[1].legs)} of the time over ${mk[1].legs} picks.`);
  const odds = s.odds.filter((o) => o.bets >= 5);
  const bestOdds = [...odds].sort((a, b) => b.net - a.net)[0];
  if (bestOdds?.net > 0) worked.push(`${esc(bestOdds.k)} total odds was your sweet spot: ${esc(f.S(bestOdds.net))} on ${bestOdds.bets} slips.`);
  if (!worked.length && bestM) worked.push(`Your best month was ${esc(bestM.label)} at ${esc(f.S(bestM.net))}.`);

  if (s.net > 0 && bestM && s.net - bestM.net < 0 && active.length >= 3) cost.push(`Without ${esc(bestM.label)} the period is ${esc(f.S(s.net - bestM.net))}. One strong month carried the total.`);
  if (noWin.length) cost.push(`${esc(noWin.map((m) => m.label).join(', '))}: ${noWin.reduce((a, m) => a + m.bets, 0)} slips, no wins, ${esc(f.M(noWin.reduce((a, m) => a + m.staked, 0)))} staked.`);
  const badOdds = [...odds].sort((a, b) => a.net - b.net)[0];
  if (badOdds?.net < 0) cost.push(`${esc(badOdds.k)} total odds: ${badOdds.won} win${badOdds.won === 1 ? '' : 's'} from ${badOdds.bets} slips (${esc(f.S(badOdds.net))}).`);
  const badDay = s.dow.filter((d) => d.bets >= 5).sort((a, b) => a.net - b.net)[0];
  if (badDay?.net < 0) cost.push(`${esc(badDay.d)}s lost ${esc(f.M(Math.abs(badDay.net)))} across ${badDay.bets} slips.`);
  if (!cost.length) cost.push('Nothing stands out as a big leak. Keep an eye on it as the sample grows.');

  if (s.nearMisses >= 3) watch.push(`${s.nearMisses} losing slips missed by a single leg (${esc(f.M(s.nearStake))} staked). That is variance as much as skill.`);
  const prev = active.at(-2);
  const lastM = active.at(-1);
  if (prev && lastM && lastM.staked > prev.staked * 1.5) watch.push(`Staking rose in ${esc(lastM.label)}: ${esc(f.M(lastM.staked))} vs ${esc(f.M(prev.staked))} in ${esc(prev.label)}. Profit and risk both grow with stake size.`);
  if (s.bestLossStreak >= 4) watch.push(`Your longest losing run was ${s.bestLossStreak} slips; longest win run ${s.bestWinStreak}. Plan for those runs.`);
  if (s.cashed) watch.push(`${s.cashed} slips were cashed out. The bookmaker lists them as won, but they're counted separately from wins by result.`);
  if (s.noLegBets) watch.push(`${s.noLegBets} slips had no pick details in the history, so club and market stats cover ${s.n - s.noLegBets} of ${s.n} slips.`);
  if (s.skipped) watch.push(`${s.skipped} bets with other statuses (open or void) were left out.`);
  if (!watch.length) watch.push('Small sample: a few more months of data will make these patterns more reliable.');
  return { worked, cost, watch, bestM };
}

function reportSlide(s, f) {
  const { worked, cost, watch, bestM } = reportItems(s, f);
  const li = (a) => a.map((t) => `<li class="reveal">${t}</li>`).join('');
  const roi = (s.net / s.staked) * 100;
  const top = card('Net', f.S(s.net), `${roi.toFixed(1)}% on ${esc(f.M(s.staked))} staked`, sign(s.net)) +
    card('Slips won', `${s.won}/${s.n}`, `${pct(s.won, s.n)} of slips${s.cashed ? ` · ${s.cashed} more cashed out` : ''}`) +
    card('Picks landed', pct(s.legsWon, s.legsTot), `${s.legsWon} of ${s.legsTot} legs`) +
    (bestM ? card('Best month', f.S(bestM.net), esc(bestM.label), sign(bestM.net)) : '');
  return `<section class="slide tr report"><div class="kicker reveal">The report</div><h2 class="reveal">Your year, honestly</h2><div class="cards">${top}</div>
<div class="cols"><div><h3 class="pos">What worked</h3><ul>${li(worked)}</ul></div><div><h3 class="neg">What cost you</h3><ul>${li(cost)}</ul></div><div><h3 style="color:var(--cyan)">Worth watching</h3><ul>${li(watch)}</ul></div></div>
${globalThis.WRAPPED_DATA ? '' : '<div class="actions reveal"><button class="act" id="dl" type="button">Save my data (JSON)</button><label class="act ghost" for="file2" style="background:rgba(255,255,255,.14);color:#fff">Load another file</label><input id="file2" type="file" accept=".json,application/json"><button class="act ghost" id="clear" type="button">Clear data from this browser</button></div>'}
<p class="foot reveal">Based on your settled bet history from ${dayLong(s.first)} to ${dayLong(s.last)}. The earliest bet shown is the earliest the bookmaker returned. Figures are stakes and returns from the bookmaker's own history, not bonuses or fees. ${s.n} slips is a small sample: past results don't predict future ones. Unofficial: not affiliated with or endorsed by any bookmaker. If betting ever stops being fun, take a break and talk to someone you trust.</p></section>`;
}

// ---------- page assembly ----------
function observe(els) {
  const dots = [...dotsEl.children];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const count = (el) => {
    const target = +el.dataset.count;
    const pre = el.dataset.pre || '';
    const t0 = performance.now();
    const step = (t) => {
      const p = reduce ? 1 : Math.min(1, (t - t0) / 1400);
      el.textContent = pre + Math.round(target * (1 - (1 - p) ** 3)).toLocaleString('en');
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const io = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add('in');
        dots.forEach((d, i) => d.classList.toggle('on', els[i] === e.target));
        e.target.querySelectorAll('[data-count]').forEach((c) => {
          if (!c.dataset.done) {
            c.dataset.done = '1';
            count(c);
          }
        });
      }),
    { threshold: 0.4 },
  );
  els.forEach((e) => io.observe(e));
  dotsEl.onclick = (ev) => {
    const a = ev.target.closest('a');
    if (!a) return;
    ev.preventDefault();
    els[dots.indexOf(a)].scrollIntoView({ behavior: 'smooth' });
  };
  addEventListener('keydown', (ev) => {
    const i = dots.findIndex((d) => d.classList.contains('on'));
    const go = (n) => els[Math.max(0, Math.min(els.length - 1, n))].scrollIntoView({ behavior: 'smooth' });
    if (['ArrowDown', 'PageDown', ' '].includes(ev.key)) {
      ev.preventDefault();
      go(i + 1);
    } else if (['ArrowUp', 'PageUp'].includes(ev.key)) {
      ev.preventDefault();
      go(i - 1);
    }
  });
}

let current = null; // { raw, bets, currency } for the Save button

function renderWrapped(data) {
  const bets = normalizeBets(data);
  const stats = computeStats(bets);
  if (!stats.n) {
    renderStart('No settled bets were found in that data.');
    return;
  }
  const currency = (Array.isArray(data) ? '' : data.currency) || data?.bets?.[0]?.cur || '';
  current = { data };
  const f = fmt(currency);
  const html = [introSlide(stats), moneySlide(stats, f), monthSlides(stats, f), sportSlide(stats, f), leagueSlide(stats), clubSlides(stats), marketSlide(stats), calendarSlide(stats, f), momentsSlide(stats, f), oddsSlide(stats, f), cashoutSlide(stats, f), reportSlide(stats, f)].join('');
  app.innerHTML = html;
  const slides = [...app.querySelectorAll('.slide:not(.tr)')];
  slides.forEach((el, i) => el.classList.add(`t${i % 11}`));
  const all = [...app.querySelectorAll('.slide')];
  dotsEl.innerHTML = all.map((_, i) => `<a href="#s${i + 1}" aria-label="Slide ${i + 1}"></a>`).join('');
  observe(all);
  fitNumbers();
  document.fonts?.ready.then(fitNumbers);
  wireActions();
  scrollTo(0, 0);
}

function wireActions() {
  document.getElementById('dl')?.addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(current.data)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'betting-wrapped-data.json';
    a.click();
    URL.revokeObjectURL(a.href);
  });
  document.getElementById('clear')?.addEventListener('click', async () => {
    try {
      await chrome.storage.session.remove('wrapped');
    } catch {
      /* not running as an extension page: nothing stored */
    }
    current = null;
    dotsEl.innerHTML = '';
    renderStart('Your data has been cleared from this browser.');
  });
  document.getElementById('file2')?.addEventListener('change', (e) => loadFile(e.target.files[0]));
}

async function loadFile(file) {
  if (!file) return;
  try {
    renderWrapped(JSON.parse(await file.text()));
  } catch {
    renderStart("That file isn't valid JSON.");
  }
}

function renderStart(message = '') {
  dotsEl.innerHTML = '';
  app.innerHTML = `<section class="slide t0"><div class="kicker">Betting Wrapped</div><h1>Your year<br>in bets</h1><p class="sub">Open the bet history page on SportyBet while signed in and press <b>Make my Wrapped</b>. Or load a saved data file here. Your data never leaves this browser.</p><div class="drop" id="drop"><label class="act" for="file">Choose a data file</label><input id="file" type="file" accept=".json,application/json"><p class="sub" style="margin-top:12px">…or drop it here. <a href="#demo" style="color:var(--lime)">See a demo</a></p></div><p class="err" id="err">${esc(message)}</p></section>`;
  const drop = document.getElementById('drop');
  document.getElementById('file').addEventListener('change', (e) => loadFile(e.target.files[0]));
  drop.addEventListener('dragover', (e) => {
    e.preventDefault();
    drop.classList.add('over');
  });
  drop.addEventListener('dragleave', () => drop.classList.remove('over'));
  drop.addEventListener('drop', (e) => {
    e.preventDefault();
    drop.classList.remove('over');
    loadFile(e.dataTransfer.files[0]);
  });
}

async function boot() {
  if (globalThis.WRAPPED_DATA) return renderWrapped(globalThis.WRAPPED_DATA); // set by a host page that embeds the data
  if (location.hash === '#demo') return renderWrapped({ currency: 'NGN', bets: demoBets() });
  try {
    const { wrapped } = await chrome.storage.session.get('wrapped');
    if (wrapped) return renderWrapped(wrapped);
  } catch {
    /* not running as an extension page (e.g. previewing locally) */
  }
  return renderStart();
}

addEventListener('hashchange', () => location.reload());
boot();
