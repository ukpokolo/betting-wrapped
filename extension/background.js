// Receives the bet history from the content script, keeps it for this browser session only,
// and opens the Wrapped page. Nothing here talks to the network.
const WRAPPED_URL = chrome.runtime.getURL('wrapped.html');
const ALLOWED_HOST = 'www.sportybet.com';

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg?.type !== 'WRAPPED_DATA') return false;
  let host = '';
  try {
    host = new URL(sender.url || '').hostname;
  } catch {
    host = '';
  }
  if (host !== ALLOWED_HOST || !msg.payload || !Array.isArray(msg.payload.bets)) {
    sendResponse({ ok: false });
    return false;
  }
  chrome.storage.session
    .set({ wrapped: msg.payload })
    .then(() => chrome.tabs.create({ url: WRAPPED_URL }))
    .then(() => sendResponse({ ok: true }))
    .catch((err) => sendResponse({ ok: false, error: String(err) }));
  return true; // keep the channel open for the async response
});

chrome.action.onClicked.addListener(() => {
  chrome.tabs.create({ url: WRAPPED_URL });
});
