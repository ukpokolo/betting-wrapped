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
  const appearances = normalizeAppearances(raw.appearances, records.length);
  return {version:3, currency, year, partial: raw.partial === true || legacy, omitted, records, ...(appearances ? {appearances}: {})};
}
function normalizeAppearances(a, n) {
  if (!a || !Number.isSafeInteger(a.labelled) || a.labelled < 0 || a.labelled > n || !Number.isSafeInteger(a.entries) || a.entries < 0 || a.entries > 10000000 || (!a.labelled && a.entries)) return null;
  const safe = (rows, limit) => {
    const seen=new Set();
    return (Array.isArray(rows)?rows:[]).filter(r=>Array.isArray(r) && typeof r[0]==='string' && r[0].trim() && r[0].length<=120 && Number.isSafeInteger(r[1]) && r[1]>0 && r[1]<=limit && !seen.has(r[0]) && seen.add(r[0])).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).slice(0,10).map(([name,count])=>[name,count]);
  };
  return {labelled:a.labelled,entries:a.entries,sports:safe(a.sports,a.entries),leagues:safe(a.leagues,a.entries),teams:safe(a.teams,a.entries*2)};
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
  let maxStake = 0, positive=0, negative=0, even=0, positiveRun=0, negativeRun=0, longestPositive=0, longestNegative=0;
  let largestReturn=null, largestLoss=null;
  for (const r of rows) {
    const d = new Date(r.t), day = key(d), month = day.slice(0,7);
    if (!monthly.has(month)) monthly.set(month,blank());
    if (!daily.has(day)) daily.set(day,blank());
    add(total,r); add(monthly.get(month),r); add(daily.get(day),r);
    weekdays[(d.getDay()+6)%7].n++;
    maxStake = Math.max(maxStake,r.stake);
    const delta=Math.round((r.returned-r.stake)*100);
    if(delta>0){positive++;positiveRun++;negativeRun=0;}
    else if(delta<0){negative++;negativeRun++;positiveRun=0;}
    else{even++;positiveRun=negativeRun=0;}
    longestPositive=Math.max(longestPositive,positiveRun);longestNegative=Math.max(longestNegative,negativeRun);
    if(!largestReturn||r.returned>largestReturn.returned) largestReturn=r;
    if(delta<0&&(!largestLoss||delta<Math.round((largestLoss.returned-largestLoss.stake)*100))) largestLoss=r;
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
    omitted:data.omitted, partial:data.partial, positive, negative, even, longestPositive, longestNegative, largestReturn, largestLoss,
    busiestDay:[...daily.entries()].sort((a,b)=>b[1].n-a[1].n||a[0].localeCompare(b[0]))[0], appearances:data.appearances};
}
