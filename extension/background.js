const REPORT = chrome.runtime.getURL('wrapped.html');
const imports = new Set();
function onHistory(url) {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' && u.hostname === 'www.sportybet.com' &&
      u.pathname.includes('bet_history');
  } catch { return false; }
}
chrome.action.onClicked.addListener(async (tab) => {
  if (!tab.id || !onHistory(tab.url)) {
    await chrome.tabs.create({url: REPORT});
    return;
  }
  if (imports.has(tab.id)) return;
  imports.add(tab.id);
  try {
    const results = await chrome.scripting.executeScript({target: {tabId: tab.id}, files: ['content.js']});
    const result = results[0]?.result;
    if (!result?.ok) {
      await chrome.tabs.create({url: REPORT + '#import-error'});
      return;
    }
    if (!onHistory((await chrome.tabs.get(tab.id)).url)) return;
    await chrome.storage.session.set({wrapped: result.data});
    await chrome.tabs.create({url: REPORT});
  } catch {
    await chrome.tabs.create({url: REPORT + '#import-error'});
  } finally {
    imports.delete(tab.id);
  }
});
