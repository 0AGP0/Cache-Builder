// Extension butonuna tıklandığında
chrome.action.onClicked.addListener((tab) => {
  chrome.tabs.sendMessage(tab.id, { action: 'toggleSelection' }, (response) => {
    if (chrome.runtime.lastError) {
      console.log('Content script yüklenmedi:', chrome.runtime.lastError);
    }
  });
});

// Mesaj dinleyici
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log('Background: Mesaj alındı', request.action);
  
  if (request.action === 'captureScreenshot') {
    // Tab'ın screenshot'ını al
    chrome.tabs.captureVisibleTab(null, { format: 'png' }, (dataUrl) => {
      if (chrome.runtime.lastError) {
        console.error('Screenshot hatası:', chrome.runtime.lastError);
        sendResponse({ error: chrome.runtime.lastError.message });
        return;
      }
      
      console.log('Screenshot alındı, crop için gönderiliyor');
      sendResponse({
        success: true,
        screenshot: dataUrl,
        elementRect: request.elementRect
      });
    });
    return true; // Async response için
  }
  
  if (request.action === 'saveScreenshot') {
    console.log('Screenshot kaydediliyor...');
    chrome.storage.local.set({
      screenshot: request.screenshot,
      width: request.width,
      height: request.height,
      url: request.url
    }, () => {
      console.log('Screenshot kaydedildi');
      sendResponse({ success: true });
    });
    return true;
  }
  
  if (request.action === 'getScreenshot') {
    chrome.storage.local.get(['screenshot', 'width', 'height', 'url'], (result) => {
      console.log('Screenshot getiriliyor:', result);
      sendResponse(result);
    });
    return true;
  }
  
  if (request.action === 'clearScreenshot') {
    chrome.storage.local.remove(['screenshot', 'width', 'height', 'url'], () => {
      sendResponse({ success: true });
    });
    return true;
  }
  
  if (request.action === 'openBuilder') {
    const builderUrl = chrome.runtime.getURL('builder.html');
    chrome.tabs.query({ url: builderUrl }, (tabs) => {
      if (tabs.length > 0) {
        // Builder zaten açık, o sekmeye geç
        chrome.tabs.update(tabs[0].id, { active: true });
      } else {
        // Builder'ı yeni sekmede aç
        chrome.tabs.create({ url: builderUrl });
      }
      sendResponse({ success: true });
    });
    return true;
  }
});
