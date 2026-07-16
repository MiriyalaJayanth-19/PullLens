/**
 * Background Service Worker (MV3)
 *
 * Handles:
 * - Extension icon badge updates
 * - Tab tracking for PR pages
 * - Message routing between content scripts and popup
 */

// Prevent Chrome's internal API dispatcher from throwing unhandled promise rejections
// for tabs that were closed right as an event was being processed.
self.addEventListener('unhandledrejection', (event) => {
  if (event.reason?.message?.includes('No tab with id')) {
    event.preventDefault(); // Swallow the error
  }
});

// Listen for tab updates — update badge when on a GitHub PR page
chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (changeInfo.status !== 'complete') return;
  const url = tab.url ?? '';

  try {
    if (/github\.com\/[^/]+\/[^/]+\/pull\/\d+/.test(url)) {
      await chrome.action.setBadgeText({ text: '✓', tabId });
      await chrome.action.setBadgeBackgroundColor({ color: '#6366f1', tabId });
      await chrome.action.setTitle({ title: 'PullLens — Active', tabId });
    } else {
      await chrome.action.setBadgeText({ text: '', tabId });
      await chrome.action.setTitle({ title: 'PullLens', tabId });
    }
  } catch (error) {
    // Ignore errors for closed or inaccessible tabs
  }
});

// Handle messages from content scripts
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  switch (message.type) {
    case 'ANALYSIS_STARTED':
      if (sender.tab?.id) {
        chrome.action.setBadgeText({ text: '…', tabId: sender.tab.id }).catch(() => {});
        chrome.action.setBadgeBackgroundColor({ color: '#9a6700', tabId: sender.tab.id }).catch(() => {});
      }
      break;

    case 'ANALYSIS_COMPLETE':
      if (sender.tab?.id) {
        chrome.action.setBadgeText({ text: '✓', tabId: sender.tab.id }).catch(() => {});
        chrome.action.setBadgeBackgroundColor({ color: '#1a7f37', tabId: sender.tab.id }).catch(() => {});
      }
      break;

    case 'ANALYSIS_ERROR':
      if (sender.tab?.id) {
        chrome.action.setBadgeText({ text: '!', tabId: sender.tab.id }).catch(() => {});
        chrome.action.setBadgeBackgroundColor({ color: '#d1242f', tabId: sender.tab.id }).catch(() => {});
      }
      break;

    case 'GET_SETTINGS':
      chrome.storage.local.get('pulllens-settings', (result) => {
        sendResponse(result['pulllens-settings'] ?? null);
      });
      return true; // async
  }
});

// On install: open onboarding
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    chrome.tabs.create({
      url: 'https://github.com',
    });
  }
});

console.log('[PullLens] Service worker initialized');
