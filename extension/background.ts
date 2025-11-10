// Background Service Worker - Mesajları yönetir

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'elementSelected') {
    // Element seçildiğinde bildirim gönder (opsiyonel)
    console.log('Element selected:', message.url);
  } else if (message.action === 'selectionCancelled') {
    console.log('Selection cancelled');
  }
  
  return true;
});

// Extension yüklendiğinde
chrome.runtime.onInstalled.addListener(() => {
  console.log('Catch Builder Extension installed');
});




