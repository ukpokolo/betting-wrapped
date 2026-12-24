// Financial and activity totals only: no predictions, win rankings, odds or betting tactics.
export function normalizeData(raw) {
  if (!raw || typeof raw !== 'object') throw Error('Invalid activity file');
  const legacy = Array.isArray(raw) || Array.isArray(raw.bets);
  const rows = Array.isArray(raw) ? raw : legacy ? raw.bets : raw.records;
  if (!Array.isArray(rows)) throw Error('Expected activity records');
  if (rows.length > 100000) throw Error('Too many records');
  const currency = String(raw.currency || rows[0]?.cur || '').toUpperCase();
  if (!/^[A-Z]{3}$/.test(currency)) throw Error('A valid currency code is required');
  let omitted = Number.isSafeInteger(raw.omitted) && raw.omitted >= 0 ? raw.omitted : 0;
  const records = [];
  const ids = new Set();
  for (const row of rows) {
    if (!row || typeof row !== 'object') { omitted++; continue; }
    if (legacy && ![20,30].includes(Number(row.status))) { omitted++; continue; }
    if (row.cur && String(row.cur).toUpperCase() !== currency) { omitted++; continue; }
    const rawReturn = legacy ? row.win : row.returned;
    if ([row.t,row.stake,rawReturn].some(v=>v === null || v === undefined || v === '' || typeof v === 'boolean')) { omitted++; continue; }
    const t = Number(row.t), stake = Number(row.stake), returned = Number(rawReturn);
    if (!Number.isFinite(t) || t <= 0 || t > Date.now() || !Number.isFinite(stake) || stake < 0 || !Number.isFinite(returned) || returned < 0) { omitted++; continue; }
    if (legacy && row.id) { if (ids.has(row.id)) continue; ids.add(row.id); }
    records.push({t, stake, returned});
  }
  records.sort((a,b) => a.t-b.t);
  const year = Number.isInteger(raw.year) && raw.year >= 1970 && raw.year <= new Date().getFullYear() ? raw.year : null;
  return {version:2, currency, year, partial: raw.partial === true || legacy, omitted, records};
}
const blank = () => ({n:0, staked:0, returned:0});
function add(a,r) { a.n++; a.staked += r.stake; a.returned += r.returned; }
const net = a => ({...a, net:a.returned-a.staked});
const key = (d) => [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-');
export function computeStats(data) {
  const rows = data.records;
  if (!rows.length) return null;
  const total = blank(), monthly = new Map(), daily = new Map();
  const weekdays = Array.from({length:7}, (_,i)=>({label:['Mon','Tue','Wed','Thu','Fri','Sat','Sun'][i],n:0}));
  let maxStake = 0;
  for (const r of rows) {
    const d = new Date(r.t), day = key(d), month = day.slice(0,7);
    if (!monthly.has(month)) monthly.set(month,blank());
    if (!daily.has(day)) daily.set(day,blank());
    add(total,r); add(monthly.get(month),r); add(daily.get(day),r);
    weekdays[(d.getDay()+6)%7].n++;
    maxStake = Math.max(maxStake,r.stake);
  }
  const first = new Date(rows[0].t), last = new Date(rows.at(-1).t);
  const startMonth = data.year && first.getFullYear() === data.year ? new Date(data.year,0,1) : new Date(first.getFullYear(),first.getMonth(),1);
  const endMonth = data.year && last.getFullYear() === data.year ? new Date(data.year,data.year === new Date().getFullYear() ? new Date().getMonth() : 11,1) : new Date(last.getFullYear(),last.getMonth(),1);
  const months = [];
  for (let d = new Date(startMonth); d <= endMonth; d.setMonth(d.getMonth()+1)) {
    const k=key(d).slice(0,7);
    months.push({key:k,label:d.toLocaleDateString('en',{month:'short', ...(first.getFullYear()!==last.getFullYear()?{year:'2-digit'}:{})}),...net(monthly.get(k)||blank())});
  }
  return {...net(total), first, last, activeDays:daily.size, months, weekdays, maxStake, averageStake:total.staked/total.n,
    averageActiveDay:total.staked/daily.size, peakSpend:Math.max(...[...daily.values()].map(d=>d.staked)),
    omitted:data.omitted, partial:data.partial};
}
