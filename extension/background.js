chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: 'scamshield-check-selection',
    title: 'Check selection with ScamShield',
    contexts: ['selection'],
  });
  chrome.contextMenus.create({
    id: 'scamshield-check-link',
    title: 'Check link with ScamShield',
    contexts: ['link'],
  });
});

chrome.contextMenus.onClicked.addListener(async (info) => {
  const isLink = info.menuItemId === 'scamshield-check-link';
  const text = isLink ? info.linkUrl || '' : info.selectionText || '';
  if (!text) return;

  await chrome.storage.local.set({
    pendingScan: {
      text,
      channel: isLink ? 'website' : 'message',
      createdAt: Date.now(),
    },
  });

  if (chrome.action && chrome.action.openPopup) {
    try {
      await chrome.action.openPopup();
    } catch {
      // User can click the extension icon to view the queued scan
    }
  }
});
