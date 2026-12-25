// Runs on sportybet.com. Adds a small button on the Bet History page. When clicked it reads the
// signed-in user's own settled bets through the same endpoint the page already uses (read-only),
// trims them to the fields the Wrapped needs, and hands them to the extension. Nothing is uploaded.
(() => {
  const PAGE_SIZE = 20;
  const MAX_PAGES = 200;
  const DELAY_MS = 450;
  const OK_CODE = 10000;
  const HISTORY_PATH = 'bet_history';
  // The list endpoint never says a slip was cashed out; only the per-bet detail does. To keep the
  // number of extra requests small we look only at won slips that paid clearly less than their odds
  // imply (a cash-out always does), and we go slowly because SportyBet rate-limits detail calls.
  const WON = 20;
  const PAYOUT_SLACK = 0.99;
  const DETAIL_DELAY_MS = 1500;
  const RATE_LIMIT_CODE = 19411;
  const RATE_LIMIT_WAIT_MS = 20000;
  const DETAIL_RETRIES = 3;

  const country = () => (location.pathname.match(/^\/([a-z]{2})\//) || [])[1] || 'ng';

  function getJson(url) {
    return new Promise((resolve, reject) => {
      const x = new XMLHttpRequest();
      x.open('GET', url);
      x.onload = () => {
        try {
          resolve(JSON.parse(x.responseText));
        } catch {
          reject(new Error(`Unexpected reply (HTTP ${x.status})`));
        }
      };
      x.onerror = () => reject(new Error('Network error'));
      x.send();
    });
  }

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  function slim(order) {
    return {
      id: String(order.orderId || ''),
      t: Number(order.createTime) || 0,
      stake: Number(order.totalStake) || 0,
      win: Number(order.totalWinnings) || 0,
      status: Number(order.winningStatus) || 0,
      cur: order.currency || '',
      sel: (order.selections || []).map((s) => ({
        sport: s.sportId || '',
        league: s.tournamentName || '',
        home: s.home || '',
        away: s.away || '',
        market: s.marketDesc || '',
        pick: s.outcomeDesc || '',
        odds: Number(s.odds) || 0,
        st: Number(s.status) || 0,
      })),
    };
  }

  const impliedPayout = (b) => b.stake * b.sel.reduce((p, s) => p * (s.odds || 1), 1);
  /** A won slip that paid less than its odds imply, or whose legs are unknown, might be a cash-out. */
  const looksCashedOut = (b) =>
    b.status === WON && b.win > 0 && (!b.sel.length || b.win < impliedPayout(b) * PAYOUT_SLACK);

  async function readDetail(cc, id) {
    for (let attempt = 0; attempt <= DETAIL_RETRIES; attempt++) {
      const res = await getJson(`/api/${cc}/orders/order/realsports/ticketDetail?orderId=${encodeURIComponent(id)}&_t=${Date.now()}`);
      if (res.bizCode === OK_CODE && res.data) return res.data;
      if (res.bizCode !== RATE_LIMIT_CODE) return null;
      await sleep(RATE_LIMIT_WAIT_MS);
    }
    return null;
  }

  /** Adds cash (cash-out amount) and pot (what it would have paid) to slips that were cashed out. */
  async function markCashouts(cc, bets, onProgress) {
    const todo = bets.filter(looksCashedOut);
    let checked = 0;
    let failed = 0;
    for (const b of todo) {
      const d = await readDetail(cc, b.id);
      if (!d) failed++;
      else if (Number(d.cashOutAmount) > 0) {
        b.cash = Number(d.cashOutAmount);
        b.pot = Number(d.potentialWinnings) || null;
      }
      onProgress(++checked, todo.length);
      await sleep(DETAIL_DELAY_MS);
    }
    return { checked: todo.length, failed };
  }

  // Only the current calendar year is ever read (browser local time). Anything older is skipped
  // here, before it is stored, shown or sent anywhere.
  const yearStart = () => new Date(new Date().getFullYear(), 0, 1).getTime();

  async function readAllBets(cc, onProgress) {
    const seen = new Set();
    const bets = [];
    const since = yearStart();
    let scanned = 0;
    let total = null;
    for (let pageNo = 1; pageNo <= MAX_PAGES; pageNo++) {
      const url = `/api/${cc}/orders/order/v2/realbetlist?isSettled=10&pageSize=${PAGE_SIZE}&pageNo=${pageNo}&_t=${Date.now()}`;
      const res = await getJson(url);
      if (res.bizCode !== OK_CODE || !res.data) {
        throw new Error(res.message || 'Could not read your bet history. Are you logged in?');
      }
      total = res.data.totalNum;
      const list = res.data.entityList || [];
      let newer = 0;
      for (const o of list) {
        const b = slim(o);
        scanned++;
        if (b.t >= since) newer++;
        if (b.id && b.t >= since && !seen.has(b.id)) {
          seen.add(b.id);
          bets.push(b);
        }
      }
      onProgress(bets.length);
      // newest first: a page with nothing from this year means everything after it is older too
      if (!list.length || scanned >= total || newer === 0) break;
      await sleep(DELAY_MS);
    }
    return bets;
  }

  // --- UI: a shadow-DOM button so SportyBet's CSS can't touch it, and ours can't touch the page ---
  const host = document.createElement('div');
  host.style.cssText = 'position:fixed;right:18px;bottom:18px;z-index:2147483647;display:none';
  const root = host.attachShadow({ mode: 'closed' });
  root.innerHTML = `
    <style>
      button{font:800 14px/1 system-ui,sans-serif;color:#0b0613;background:linear-gradient(135deg,#c6ff3d,#7bffb0);
        border:0;border-radius:99px;padding:14px 20px;cursor:pointer;box-shadow:0 6px 24px rgba(0,0,0,.35)}
      button:disabled{opacity:.8;cursor:progress}
      small{display:block;margin-top:6px;text-align:right;font:600 11px system-ui,sans-serif;color:#fff;
        text-shadow:0 1px 3px rgba(0,0,0,.7);max-width:260px}
    </style>
    <button type="button">✨ Make my Wrapped</button>
    <small>Reads your own bet history. Nothing is uploaded.</small>`;
  const btn = root.querySelector('button');
  const note = root.querySelector('small');
  document.documentElement.appendChild(host);

  const syncVisibility = () => {
    host.style.display = location.pathname.includes(HISTORY_PATH) ? 'block' : 'none';
  };
  syncVisibility();
  setInterval(syncVisibility, 1000); // the site is a single-page app, so watch for route changes

  btn.addEventListener('click', async () => {
    btn.disabled = true;
    try {
      const bets = await readAllBets(country(), (n) => {
        btn.textContent = `Reading your bets… ${n}`;
      });
      if (!bets.length) throw new Error('No settled bets found for this year.');
      const co = await markCashouts(country(), bets, (n, total) => {
        btn.textContent = `Checking cash-outs… ${n}/${total}`;
      });
      btn.textContent = 'Opening your Wrapped…';
      const payload = { version: 1, source: 'sportybet', cc: country(), currency: bets[0].cur || '', fetchedAt: Date.now(), bets };
      const reply = await chrome.runtime.sendMessage({ type: 'WRAPPED_DATA', payload });
      if (!reply?.ok) throw new Error('The extension could not open the Wrapped page.');
      btn.textContent = '✨ Make my Wrapped';
      note.textContent = co.failed
        ? `Opened in a new tab. ${co.failed} slip(s) couldn't be checked for cash-outs (rate limit), so they show as normal wins.`
        : 'Opened in a new tab.';
    } catch (err) {
      btn.textContent = '✨ Make my Wrapped';
      note.textContent = `Something went wrong: ${err.message}`;
    } finally {
      btn.disabled = false;
    }
  });
})();
