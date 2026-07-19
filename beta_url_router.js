// =======================================================================
// BETA (/eticket) — URL change → content_script_beta page actions
// Loaded from background_script.js (importScripts) OR pasted at end.
// =======================================================================

var betaTabId = null;
const betaLastFired = new Map();

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg && msg.type === "BETA_REGISTER_TAB") {
    if (msg.tabId) {
      betaTabId = msg.tabId;
      console.log("[BG Beta] Registered beta tab:", betaTabId);
    }
    sendResponse({ success: true });
    return true;
  }
  return false;
});

function betaActionFromUrl(url) {
  if (!url || !url.includes("irctc.co.in/eticket")) return null;
  if (url.includes("booking-confirm")) return "showPnrAnimation";
  if (url.includes("booking/train-list")) return "selectJourney";
  if (url.includes("booking/psgninput")) return "fillPassengerDetails";
  if (url.includes("booking/reviewBooking")) return "reviewBooking";
  if (url.includes("payment/bkgPaymentOptions")) return "bkgPaymentOptions";
  return null;
}

function notifyBetaContentScript(tabId, action, url) {
  const key = tabId + ":" + action;
  const now = Date.now();
  // review/payment: short debounce; PNR success: once per load; train-list longer
  let debounceMs = 2500;
  if (action === "reviewBooking" || action === "bkgPaymentOptions") debounceMs = 800;
  if (action === "showPnrAnimation") debounceMs = 8000;
  if (betaLastFired.has(key) && now - betaLastFired.get(key) < debounceMs) return;
  betaLastFired.set(key, now);

  console.log("[BG Beta] Page ready → " + action + " (tab " + tabId + "): " + url);
  const msg = { id: "irctc", sender: "background", beta: true, msg: { type: action, data: null } };

  chrome.tabs.sendMessage(tabId, msg).then((res) => {
    console.log("[BG Beta] " + action + " ack:", res);
  }).catch((err) => {
    console.warn("[BG Beta] sendMessage failed (retry once):", err && err.message ? err.message : err);
    const retryMs = (action === "reviewBooking" || action === "bkgPaymentOptions") ? 120
      : (action === "showPnrAnimation") ? 400
      : 600;
    setTimeout(() => {
      chrome.tabs.sendMessage(tabId, msg).catch(() => {});
    }, retryMs);
  });
}

function routeBetaTabUrl(tabId, url) {
  const action = betaActionFromUrl(url);
  if (!action) return;
  notifyBetaContentScript(tabId, action, url);
}

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.url && changeInfo.url.includes("/eticket/")) {
    routeBetaTabUrl(tabId, changeInfo.url);
    return;
  }
  if (changeInfo.status === "complete" && tab && tab.url && tab.url.includes("/eticket/")) {
    routeBetaTabUrl(tabId, tab.url);
  }
});

if (chrome.webNavigation && chrome.webNavigation.onHistoryStateUpdated) {
  chrome.webNavigation.onHistoryStateUpdated.addListener((details) => {
    if (details.frameId !== 0) return;
    if (!details.url || !details.url.includes("/eticket/")) return;
    routeBetaTabUrl(details.tabId, details.url);
  });
}

if (chrome.webNavigation && chrome.webNavigation.onCompleted) {
  chrome.webNavigation.onCompleted.addListener((details) => {
    if (details.frameId !== 0) return;
    if (!details.url || !details.url.includes("/eticket/")) return;
    routeBetaTabUrl(details.tabId, details.url);
  });
}
