// Executed only after a toolbar click on an existing, signed-in history page.
// No persistent content script, live odds, detail queries, account changes or third-party requests.
(async () => {
  const isHistory = () => location.protocol === 'https:' && location.hostname === 'www.sportybet.com' &&
    location.pathname.includes('bet_history');
  if (!isHistory()) return {ok: false};
  const cc = (location.pathname.match(/^\/([a-z]{2})\//) || [])[1] || 'ng';
  const start = new Date(new Date().getFullYear(), 0, 1).getTime();
  const now = Date.now();
  const PAGE_SIZE = 20, MAX_PAGES = 200;
  const seen = new Set(), records = [];
  let currency = '', scanned = 0, completed = false, omitted = 0;
  const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
  const host = document.createElement('div');
  host.style.cssText = 'position:fixed;bottom:18px;right:18px;z-index:2147483647';
  const root = host.attachShadow({mode:'closed'});
  const status = document.createElement('div');
  status.setAttribute('role','status');
  status.style.cssText = 'background:#21173b;color:#fff;padding:16px 20px;border-radius:16px;font:600 14px system-ui;box-shadow:0 6px 24px #0005;max-width:300px';
  status.textContent = 'Reading your historical activity…';
  root.append(status);
  document.documentElement.append(host);
  try {
    for (let page = 1; page <= MAX_PAGES; page++) {
      if (!isHistory()) return {ok: false};
      const url = '/api/' + cc + '/orders/order/v2/realbetlist?isSettled=10&pageSize=' + PAGE_SIZE + '&pageNo=' + page + '&_t=' + Date.now();
      const response = await fetch(url, {method:'GET', credentials:'same-origin', redirect:'error', cache:'no-store'});
      if (!response.ok) throw Error('History unavailable');
      const result = await response.json();
      if (result.bizCode !== 10000 || !Array.isArray(result.data?.entityList)) throw Error('History unavailable');
      const list = result.data.entityList;
      let newer = 0;
      for (const order of list) {
        scanned++;
        const t = Number(order.createTime);
        if (t < start || t > now || !Number.isFinite(t)) continue;
        newer++;
        const id = String(order.orderId || '');
        if (!id || seen.has(id)) continue;
        seen.add(id); // transient deduplication only; never stored or exported
        if (![20,30].includes(Number(order.winningStatus))) { omitted++; continue; }
        if ([order.totalStake,order.totalWinnings].some(v=>v === null || v === undefined || v === '' || typeof v === 'boolean')) { omitted++; continue; }
        const stake = Number(order.totalStake), returned = Number(order.totalWinnings);
        const cur = String(order.currency || '').toUpperCase();
        if (!Number.isFinite(stake) || stake < 0 || !Number.isFinite(returned) || returned < 0 || !/^[A-Z]{3}$/.test(cur)) { omitted++; continue; }
        if (currency && currency !== cur) { omitted++; continue; }
        currency = cur;
        records.push({t, stake, returned});
      }
      status.textContent = 'Read ' + records.length + ' historical records…';
      const total = Number(result.data.totalNum);
      if (!list.length || (result.data.totalNum != null && Number.isFinite(total) && scanned >= total) || (newer === 0 && list.every(o => Number(o.createTime) < start))) {
        completed = true; break;
      }
      if (page < MAX_PAGES) await sleep(450);
    }
    if (!isHistory()) return {ok:false};
    return {ok:true, data:{version:2, currency, year:new Date(start).getFullYear(), fetchedAt:now, partial:!completed, omitted, records}};
  } catch {
    return {ok:false};
  } finally {
    host.remove();
  }
})();
