// Deterministic fake bets for previewing the Wrapped (wrapped.html#demo). Not real data.
const TEAMS = [
  ['Ashford Rovers', 'Northgate United'], ['Riverside FC', 'Kingsbridge Town'], ['Harbor City', 'Westfield Athletic'],
  ['Eastvale', 'Lakeside Wanderers'], ['Granite FC', 'Oakwood Albion'], ['Stonebridge', 'Redhill Rangers'],
  ['Falcons', 'Titans'], ['Comets', 'Pioneers'],
];
const LEAGUES = [['Premier Division', 'sr:sport:1'], ['Second Division', 'sr:sport:1'], ['Metro League', 'sr:sport:2']];
const MARKETS = ['Over/Under 2.5', 'GG/NG', '1X2 - 2UP', 'Over/Under - Early Goals'];

function rng(seed) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

export function demoBets() {
  const r = rng(42);
  const bets = [];
  const start = Date.UTC(2026, 2, 1);
  for (let i = 0; i < 64; i++) {
    const t = start + Math.floor(r() * 270) * 86400000 + Math.floor(r() * 20) * 3600000;
    const legsN = 2 + Math.floor(r() * 5);
    const sel = [];
    let total = 1;
    let allWon = true;
    for (let j = 0; j < legsN; j++) {
      const [league, sport] = LEAGUES[Math.floor(r() * LEAGUES.length)];
      const [home, away] = TEAMS[Math.floor(r() * TEAMS.length)];
      const odds = +(1.2 + r() * 0.9).toFixed(2);
      const won = r() < 0.68;
      allWon = allWon && won;
      total *= odds;
      sel.push({ sport, league, home, away, market: MARKETS[Math.floor(r() * MARKETS.length)], pick: 'Over', odds, st: won ? 1 : 2 });
    }
    const stake = [1000, 2000, 2000, 5000, 5000, 10000][Math.floor(r() * 6)];
    bets.push({ id: `demo${i}`, t, stake, win: allWon ? +(stake * total).toFixed(2) : 0, status: allWon ? 20 : 30, sel });
  }
  return bets;
}
