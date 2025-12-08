// Div seçim modu
let selectionMode = false;
let selectionType = null; // 'auto' veya 'manual'
let highlightedElement = null;

// Manuel seçim için değişkenler
let isManualSelecting = false;
let manualSelectionStart = null;
let manualSelectionBox = null;

// Extension butonundan mesaj al
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'toggleSelection') {
    showSelectionModeModal();
  }
  return true;
});

// Seçim modu modal'ını göster
function showSelectionModeModal() {
  // Önceki modal'ı kaldır
  const existingModal = document.querySelector('[data-catch-modal]');
  if (existingModal) {
    existingModal.remove();
  }
  
  const modal = document.createElement('div');
  modal.setAttribute('data-catch-modal', 'true');
  modal.style.cssText = `
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: rgba(0, 0, 0, 0.5);
    z-index: 999998;
    display: flex;
    align-items: center;
    justify-content: center;
    pointer-events: auto;
  `;
  
  const modalContent = document.createElement('div');
  modalContent.style.cssText = `
    background: white;
    padding: 30px;
    border-radius: 12px;
    box-shadow: 0 4px 30px rgba(0,0,0,0.3);
    display: flex;
    flex-direction: column;
    gap: 15px;
    min-width: 300px;
  `;
  
  const title = document.createElement('div');
  title.textContent = 'Screenshot Modu Seçin';
  title.style.cssText = `
    font-size: 20px;
    font-weight: bold;
    margin-bottom: 10px;
    text-align: center;
  `;
  
  const autoBtn = document.createElement('button');
  autoBtn.textContent = '🔍 Otomatik Seçim';
  autoBtn.style.cssText = `
    padding: 15px 30px;
    font-size: 16px;
    background: #007bff;
    color: white;
    border: none;
    border-radius: 8px;
    cursor: pointer;
    font-weight: bold;
    transition: background 0.2s;
  `;
  autoBtn.onmouseover = () => autoBtn.style.background = '#0056b3';
  autoBtn.onmouseout = () => autoBtn.style.background = '#007bff';
  autoBtn.onclick = () => {
    modal.remove();
    startSelectionMode('auto');
  };
  
  const manualBtn = document.createElement('button');
  manualBtn.textContent = '🖱️ Manuel Seçim';
  manualBtn.style.cssText = `
    padding: 15px 30px;
    font-size: 16px;
    background: #28a745;
    color: white;
    border: none;
    border-radius: 8px;
    cursor: pointer;
    font-weight: bold;
    transition: background 0.2s;
  `;
  manualBtn.onmouseover = () => manualBtn.style.background = '#218838';
  manualBtn.onmouseout = () => manualBtn.style.background = '#28a745';
  manualBtn.onclick = () => {
    modal.remove();
    startSelectionMode('manual');
  };
  
  const cancelBtn = document.createElement('button');
  cancelBtn.textContent = 'İptal';
  cancelBtn.style.cssText = `
    padding: 10px 20px;
    font-size: 14px;
    background: #6c757d;
    color: white;
    border: none;
    border-radius: 8px;
    cursor: pointer;
    margin-top: 10px;
  `;
  cancelBtn.onclick = () => {
    modal.remove();
  };
  
  // Modal dışına tıklayınca kapat
  modal.onclick = (e) => {
    if (e.target === modal) {
      modal.remove();
    }
  };
  
  modalContent.appendChild(title);
  modalContent.appendChild(autoBtn);
  modalContent.appendChild(manualBtn);
  modalContent.appendChild(cancelBtn);
  modal.appendChild(modalContent);
  document.body.appendChild(modal);
}

// Seçim modunu başlat
function startSelectionMode(type) {
  selectionType = type;
  selectionMode = true;
  
  if (type === 'auto') {
    activateAutoSelection();
  } else if (type === 'manual') {
    activateManualSelection();
  }
}

// Otomatik seçim modunu aktif et
function activateAutoSelection() {
  document.body.style.cursor = 'crosshair';
  document.addEventListener('mouseover', onMouseOver, true);
  document.addEventListener('mouseout', onMouseOut, true);
  document.addEventListener('click', onElementClick, true);
  showNotification('🔍 Otomatik seçim modu - Bir div seçin');
}

// Manuel seçim modunu aktif et
function activateManualSelection() {
  document.body.style.cursor = 'crosshair';
  document.addEventListener('mousedown', onManualSelectionStart, true);
  document.addEventListener('mousemove', onManualSelectionMove, true);
  document.addEventListener('mouseup', onManualSelectionEnd, true);
  document.addEventListener('keydown', onManualSelectionKeyDown, true);
  showNotification('🖱️ Manuel seçim modu - Sol tık ile alan seçin (ESC ile iptal)');
}

// Manuel seçim klavye kontrolü
function onManualSelectionKeyDown(e) {
  if (!selectionMode || selectionType !== 'manual') return;
  
  // ESC tuşu ile iptal
  if (e.key === 'Escape') {
    e.preventDefault();
    e.stopPropagation();
    deactivateSelection();
    selectionMode = false;
    selectionType = null;
    showNotification('❌ Seçim iptal edildi');
  }
}

// Seçim modunu deaktif et
function deactivateSelection() {
  document.body.style.cursor = '';
  
  // Otomatik seçim event'lerini kaldır
  document.removeEventListener('mouseover', onMouseOver, true);
  document.removeEventListener('mouseout', onMouseOut, true);
  document.removeEventListener('click', onElementClick, true);
  
  // Manuel seçim event'lerini kaldır
  document.removeEventListener('mousedown', onManualSelectionStart, true);
  document.removeEventListener('mousemove', onManualSelectionMove, true);
  document.removeEventListener('mouseup', onManualSelectionEnd, true);
  document.removeEventListener('keydown', onManualSelectionKeyDown, true);
  
  // Manuel seçim kutusunu kaldır
  if (manualSelectionBox) {
    manualSelectionBox.remove();
    manualSelectionBox = null;
  }
  
  if (highlightedElement) {
    highlightedElement.style.outline = '';
    highlightedElement = null;
  }
  
  isManualSelecting = false;
  manualSelectionStart = null;
}

// Mouse over
function onMouseOver(e) {
  if (!selectionMode) return;
  if (e.target === highlightedElement) return;
  
  if (highlightedElement) {
    highlightedElement.style.outline = '';
  }
  
  highlightedElement = e.target;
  highlightedElement.style.outline = '3px solid #007bff';
  highlightedElement.style.outlineOffset = '2px';
}

// Mouse out
function onMouseOut(e) {
  if (!selectionMode) return;
  if (e.target === highlightedElement) {
    e.target.style.outline = '';
  }
}

// Element tıklama - Screenshot al (Otomatik seçim)
function onElementClick(e) {
  if (!selectionMode || selectionType !== 'auto') return;
  
  e.preventDefault();
  e.stopPropagation();
  
  const element = e.target;
  
  // Önce seçim modunu deaktif et (notification'ı kaldırmak için)
  deactivateSelection();
  selectionMode = false;
  selectionType = null;
  
  // Kısa bir gecikme ile screenshot al (DOM güncellemesi için)
  setTimeout(() => {
    captureScreenshot(element);
  }, 50);
}

// Manuel seçim başlangıcı
function onManualSelectionStart(e) {
  if (!selectionMode || selectionType !== 'manual') return;
  if (e.button !== 0) return; // Sadece sol tık
  
  e.preventDefault();
  e.stopPropagation();
  
  isManualSelecting = true;
  manualSelectionStart = {
    x: e.clientX,
    y: e.clientY
  };
  
  // Seçim kutusunu oluştur
  if (manualSelectionBox) {
    manualSelectionBox.remove();
  }
  
  manualSelectionBox = document.createElement('div');
  manualSelectionBox.setAttribute('data-catch-selection-box', 'true');
  manualSelectionBox.style.cssText = `
    position: fixed;
    border: 2px dashed #007bff;
    background: rgba(0, 123, 255, 0.1);
    pointer-events: none;
    z-index: 999997;
    box-sizing: border-box;
  `;
  document.body.appendChild(manualSelectionBox);
  
  updateManualSelectionBox(e);
}

// Manuel seçim hareketi
function onManualSelectionMove(e) {
  if (!isManualSelecting || !manualSelectionBox || !manualSelectionStart) return;
  
  e.preventDefault();
  updateManualSelectionBox(e);
}

// Manuel seçim bitişi
function onManualSelectionEnd(e) {
  if (!isManualSelecting || !manualSelectionBox || !manualSelectionStart) return;
  if (e.button !== 0) return; // Sadece sol tık
  
  e.preventDefault();
  e.stopPropagation();
  
  const endX = e.clientX;
  const endY = e.clientY;
  
  const startX = manualSelectionStart.x;
  const startY = manualSelectionStart.y;
  
  const width = Math.abs(endX - startX);
  const height = Math.abs(endY - startY);
  
  // Minimum boyut kontrolü (çok küçük seçimleri engelle)
  if (width < 10 || height < 10) {
    manualSelectionBox.remove();
    manualSelectionBox = null;
    isManualSelecting = false;
    manualSelectionStart = null;
    return;
  }
  
  const left = Math.min(startX, endX);
  const top = Math.min(startY, endY);
  
  // Seçim modunu deaktif et
  deactivateSelection();
  selectionMode = false;
  selectionType = null;
  
  // Seçilen alanın screenshot'ını al
  setTimeout(() => {
    captureAreaScreenshot(left, top, width, height);
  }, 50);
}

// Manuel seçim kutusunu güncelle
function updateManualSelectionBox(e) {
  if (!manualSelectionBox || !manualSelectionStart) return;
  
  const currentX = e.clientX;
  const currentY = e.clientY;
  
  const startX = manualSelectionStart.x;
  const startY = manualSelectionStart.y;
  
  const width = Math.abs(currentX - startX);
  const height = Math.abs(currentY - startY);
  
  const left = Math.min(startX, currentX);
  const top = Math.min(startY, currentY);
  
  manualSelectionBox.style.left = left + 'px';
  manualSelectionBox.style.top = top + 'px';
  manualSelectionBox.style.width = width + 'px';
  manualSelectionBox.style.height = height + 'px';
}

// Seçilen alanın screenshot'ını al
async function captureAreaScreenshot(left, top, width, height) {
  let loadingNotification = null;
  
  try {
    // Tüm notification'ları kaldır
    const notifications = document.querySelectorAll('[data-catch-notification]');
    notifications.forEach(n => n.remove());
    
    // Manuel seçim kutusunu kaldır
    if (manualSelectionBox) {
      manualSelectionBox.remove();
      manualSelectionBox = null;
    }
    
    // Loading göstergesi göster
    loadingNotification = showLoadingNotification('📸 Screenshot alınıyor...');
    
    // DOM güncellemesi için bekle
    await new Promise(resolve => setTimeout(resolve, 100));
    
    // Loading notification'ı kaldır (screenshot'tan ÖNCE)
    if (loadingNotification) {
      loadingNotification.remove();
      loadingNotification = null;
    }
    
    // DOM güncellemesi için bekle (notification'ın kaldırılması için)
    await new Promise(resolve => setTimeout(resolve, 200));
    
    // Screenshot al - Chrome API ile
    const screenshot = await new Promise((resolve, reject) => {
      chrome.runtime.sendMessage({
        action: 'captureScreenshot',
        elementRect: {
          x: Math.round(left),
          y: Math.round(top),
          width: Math.round(width),
          height: Math.round(height)
        }
      }, async (response) => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
          return;
        }
        
        if (response.error) {
          reject(new Error(response.error));
          return;
        }
        
        try {
          // Screenshot'ı crop et (DPR'yi hesaba kat)
          const croppedScreenshot = await cropScreenshot(
            response.screenshot,
            Math.round(left),
            Math.round(top),
            Math.round(width),
            Math.round(height)
          );
          
          resolve(croppedScreenshot);
        } catch (error) {
          reject(error);
        }
      });
    });
    
    // Storage'a kaydet
    chrome.runtime.sendMessage({
      action: 'saveScreenshot',
      screenshot: screenshot,
      width: Math.round(width),
      height: Math.round(height),
      url: window.location.href
    }, () => {
      // Builder sayfasını aç
      chrome.runtime.sendMessage({ action: 'openBuilder' });
    });
    
    // Loading'i kaldır ve başarı mesajı göster
    if (loadingNotification) {
      loadingNotification.remove();
    }
    showNotification('✅ Screenshot alındı!');
  } catch (error) {
    console.error('Screenshot hatası:', error);
    // Loading'i kaldır ve hata mesajı göster
    if (loadingNotification) {
      loadingNotification.remove();
    }
    showNotification('❌ Screenshot alınamadı');
  }
}

// Screenshot al - Hibrit yaklaşım: Hızlı Chrome API veya html2canvas
async function captureScreenshot(element) {
  let loadingNotification = null;
  
  try {
    // Tüm notification'ları kaldır (screenshot'tan ÖNCE)
    const notifications = document.querySelectorAll('[data-catch-notification]');
    notifications.forEach(n => n.remove());
    
    // Element'in outline'ını kaldır
    if (highlightedElement) {
      highlightedElement.style.outline = '';
    }
    
    // DOM güncellemesi için bekle (notification'ların kaldırılması için)
    await new Promise(resolve => setTimeout(resolve, 100));
    
    // Loading göstergesi göster
    loadingNotification = showLoadingNotification('📸 Screenshot alınıyor...');
    
    // Element'in tam boyutunu al
    const rect = element.getBoundingClientRect();
    const fullWidth = element.scrollWidth || element.offsetWidth || element.clientWidth;
    const fullHeight = element.scrollHeight || element.offsetHeight || element.clientHeight;
    
    // Viewport boyutları
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    
    // Element'in görünen boyutu
    const visibleWidth = Math.round(rect.width);
    const visibleHeight = Math.round(rect.height);
    
    // Element viewport'a sığıyor mu ve görünür mü?
    // İçerik görünen alana sığıyor mu? 
    // scrollWidth/scrollHeight görünen alandan büyükse içerik taşıyor demektir
    // Padding/border farkı için tolerans (10px)
    const tolerance = 10;
    const contentOverflows = (fullWidth > visibleWidth + tolerance) || (fullHeight > visibleHeight + tolerance);
    const visibleFitsInViewport = visibleWidth <= viewportWidth && visibleHeight <= viewportHeight;
    const isVisible = rect.width > 0 && rect.height > 0 && 
                     rect.top < viewportHeight && rect.bottom > 0 &&
                     rect.left < viewportWidth && rect.right > 0;
    
    // Loading notification'ı kaldır (screenshot'tan ÖNCE)
    if (loadingNotification) {
      loadingNotification.remove();
      loadingNotification = null;
    }
    
    // DOM güncellemesi için bekle (notification'ın kaldırılması için)
    await new Promise(resolve => setTimeout(resolve, 200));
    
    // html2canvas kullan - Element'i olduğu yerde bırak, hiç taşıma
    // html2canvas tüm element'i yakalar ve CSS'i korur (style tag'lerini kopyalıyoruz)
    await captureWithHtml2Canvas(element, fullWidth, fullHeight);
    
    // Başarı mesajı göster
    showNotification('✅ Screenshot alındı!');
  } catch (error) {
    console.error('Screenshot hatası:', error);
    // Loading'i kaldır ve hata mesajı göster
    if (loadingNotification) {
      loadingNotification.remove();
    }
    showNotification('❌ Screenshot alınamadı');
  }
}

// Chrome API ile screenshot al - Element'i geçici container'a taşı
async function captureWithChromeAPIMove(element, rect, fullWidth, fullHeight) {
  // Orijinal pozisyon ve parent bilgilerini sakla
  const originalParent = element.parentNode;
  const originalNextSibling = element.nextSibling;
  const originalStyles = {
    position: element.style.position,
    top: element.style.top,
    left: element.style.left,
    width: element.style.width,
    height: element.style.height,
    zIndex: element.style.zIndex,
    transform: element.style.transform,
    margin: element.style.margin,
    overflow: element.style.overflow
  };
  
  // Orijinal scroll pozisyonlarını sakla
  const originalScrollX = window.scrollX;
  const originalScrollY = window.scrollY;
  
  // Geçici container oluştur - SCALE YOK, tam boyut
  // Chrome API viewport'tan büyük elementleri de yakalayabilir
  const tempContainer = document.createElement('div');
  tempContainer.style.cssText = `
    position: fixed;
    top: 0;
    left: 0;
    width: ${fullWidth}px;
    height: ${fullHeight}px;
    overflow: visible;
    z-index: 999999;
    background: transparent;
    pointer-events: none;
  `;
  
  try {
    // Sayfayı en üste scroll et
    window.scrollTo(0, 0);
    await new Promise(resolve => setTimeout(resolve, 100));
    
    // Element'i container'a taşı
    document.body.appendChild(tempContainer);
    tempContainer.appendChild(element);
    
    // Element'in stilini ayarla - SCALE YOK, tam boyut
    element.style.position = 'relative';
    element.style.top = '0';
    element.style.left = '0';
    element.style.width = fullWidth + 'px';
    element.style.height = fullHeight + 'px';
    element.style.transform = 'none'; // SCALE YOK
    element.style.zIndex = '1';
    element.style.margin = '0';
    element.style.overflow = 'visible';
    
    // DOM güncellemesi için bekle (render için yeterli süre)
    await new Promise(resolve => setTimeout(resolve, 300));
    
    // Container'ın pozisyonunu al
    const containerRect = tempContainer.getBoundingClientRect();
    const containerX = Math.max(0, Math.round(containerRect.left));
    const containerY = Math.max(0, Math.round(containerRect.top));
    const containerWidth = Math.round(containerRect.width);
    const containerHeight = Math.round(containerRect.height);
    
    // Screenshot al - container'ın tamamını yakala (gerçek ekran görüntüsü)
    const screenshot = await new Promise((resolve, reject) => {
      chrome.runtime.sendMessage({
        action: 'captureScreenshot',
        elementRect: {
          x: containerX,
          y: containerY,
          width: containerWidth,
          height: containerHeight
        }
      }, async (response) => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
          return;
        }
        
        if (response.error) {
          reject(new Error(response.error));
          return;
        }
        
        try {
          // Screenshot'ı crop et (DPR'yi hesaba kat, SCALE YOK)
          const croppedScreenshot = await cropScreenshot(
            response.screenshot,
            containerX,
            containerY,
            containerWidth,
            containerHeight
          );
          
          resolve(croppedScreenshot);
        } catch (error) {
          reject(error);
        }
      });
    });
    
    // Storage'a kaydet
    chrome.runtime.sendMessage({
      action: 'saveScreenshot',
      screenshot: screenshot,
      width: fullWidth,
      height: fullHeight,
      url: window.location.href
    }, () => {
      // Builder sayfasını aç
      chrome.runtime.sendMessage({ action: 'openBuilder' });
    });
    
  } finally {
    // Element'i orijinal yerine geri taşı
    element.style.position = originalStyles.position;
    element.style.top = originalStyles.top;
    element.style.left = originalStyles.left;
    element.style.width = originalStyles.width;
    element.style.height = originalStyles.height;
    element.style.transform = originalStyles.transform;
    element.style.zIndex = originalStyles.zIndex;
    element.style.margin = originalStyles.margin;
    element.style.overflow = originalStyles.overflow;
    
    // Element'i orijinal parent'ına geri ekle
    if (originalNextSibling) {
      originalParent.insertBefore(element, originalNextSibling);
    } else {
      originalParent.appendChild(element);
    }
    
    // Geçici container'ı kaldır
    if (tempContainer.parentNode) {
      tempContainer.remove();
    }
    
    // Orijinal scroll pozisyonunu geri yükle
    window.scrollTo(originalScrollX, originalScrollY);
    
    // DOM güncellemesi için bekle
    await new Promise(resolve => setTimeout(resolve, 100));
  }
}

// Element'in arka plan rengini bul (kendisi veya parent'larından)
function getElementBackgroundColor(element) {
  const computedStyle = window.getComputedStyle(element);
  let backgroundColor = computedStyle.backgroundColor;
  
  // Eğer transparan veya rgba(0,0,0,0) ise parent'ları kontrol et
  if (!backgroundColor || backgroundColor === 'transparent' || backgroundColor === 'rgba(0, 0, 0, 0)') {
    let parent = element.parentElement;
    while (parent && parent !== document.body) {
      const parentStyle = window.getComputedStyle(parent);
      const parentBg = parentStyle.backgroundColor;
      
      // Solid bir background bulundu mu?
      if (parentBg && parentBg !== 'transparent' && parentBg !== 'rgba(0, 0, 0, 0)') {
        // RGB değerini kontrol et
        const rgbMatch = parentBg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
        if (rgbMatch) {
          const alpha = rgbMatch[4] ? parseFloat(rgbMatch[4]) : 1;
          // Eğer alpha 0.1'den büyükse kullan
          if (alpha > 0.1) {
            backgroundColor = parentBg;
            break;
          }
        } else {
          // Named color veya hex
          backgroundColor = parentBg;
          break;
        }
      }
      parent = parent.parentElement;
    }
  }
  
  // Eğer hala transparan ise body'nin background'ını kontrol et
  if (!backgroundColor || backgroundColor === 'transparent' || backgroundColor === 'rgba(0, 0, 0, 0)') {
    const bodyStyle = window.getComputedStyle(document.body);
    backgroundColor = bodyStyle.backgroundColor;
  }
  
  // Eğer hala transparan ise varsayılan beyaz kullan
  if (!backgroundColor || backgroundColor === 'transparent' || backgroundColor === 'rgba(0, 0, 0, 0)') {
    backgroundColor = '#ffffff';
  }
  
  return backgroundColor;
}

// Güvenilir: html2canvas ile screenshot al (optimize edilmiş ve hızlandırılmış)
async function captureWithHtml2Canvas(element, fullWidth, fullHeight) {
  // html2canvas yüklü mü kontrol et
  if (!window.html2canvas) {
    await loadHtml2Canvas();
    if (!window.html2canvas) {
      throw new Error('html2canvas yüklenemedi');
    }
  }
  
  // Element'in arka plan rengini bul
  const backgroundColor = getElementBackgroundColor(element);
  
  // Yüksek kalite için scale 2 kullan (retina kalitesi)
  // Hız önemli değil, kalite önemli
  const scale = 2;
  
  // html2canvas ile element'in TAMAMINI al (yüksek kalite ayarları)
  const canvas = await window.html2canvas(element, {
    backgroundColor: backgroundColor, // Bulunan background rengini kullan
    scale: scale, // Yüksek kalite için 2x scale
    useCORS: true,
    logging: false,
    allowTaint: true,
    removeContainer: true,
    foreignObjectRendering: false, // false = daha yavaş ama daha doğru CSS desteği
    windowWidth: fullWidth,
    windowHeight: fullHeight,
    proxy: undefined,
    imageTimeout: 15000, // Image'lar için yeterli süre ver
    onclone: (clonedDoc, clonedElement) => {
      // Tüm style tag'lerini clone'a kopyala (CSS için kritik)
      // clonedDoc.head yoksa oluştur
      if (clonedDoc) {
        if (!clonedDoc.head) {
          const head = clonedDoc.createElement('head');
          if (clonedDoc.documentElement) {
            clonedDoc.documentElement.insertBefore(head, clonedDoc.documentElement.firstChild);
          } else {
            clonedDoc.appendChild(head);
          }
        }
        
        if (clonedDoc.head) {
          const originalStyles = document.querySelectorAll('style, link[rel="stylesheet"]');
          originalStyles.forEach(style => {
            try {
              if (style.tagName === 'STYLE') {
                const clonedStyle = style.cloneNode(true);
                clonedDoc.head.appendChild(clonedStyle);
              } else if (style.tagName === 'LINK' && style.rel === 'stylesheet') {
                // External stylesheet'leri de kopyala
                const clonedLink = style.cloneNode(true);
                clonedDoc.head.appendChild(clonedLink);
              }
            } catch (e) {
              // Hata olursa devam et
              console.warn('Style kopyalanırken hata:', e);
            }
          });
        }
      }
      
      // Clone edilmiş element'e de background ekle (ekstra güvence için)
      if (clonedElement) {
        const computedStyle = window.getComputedStyle(element);
        const originalBg = computedStyle.backgroundColor;
        
        // Eğer element'in kendi background'ı yoksa, bulduğumuz background'ı ekle
        if (!originalBg || originalBg === 'transparent' || originalBg === 'rgba(0, 0, 0, 0)') {
          clonedElement.style.backgroundColor = backgroundColor;
        }
      }
      
      // Computed styles EKLEME - html2canvas kendi CSS mekanizmasını kullanacak
      // Style tag'lerini zaten kopyaladık, bu yeterli
      // Inline style eklemek çakışma yaratıyor ve CSS'i bozuyor
      
      // ÖNEMLİ: Tüm notification'ları kaldır (screenshot'ta görünmemesi için)
      const notifications = clonedDoc.querySelectorAll('[data-catch-notification]');
      notifications.forEach(n => n.remove());
      
      // Clone'da gereksiz elementleri kaldır (performans için)
      // AMA CSS'i koru - style tag'lerini kaldırma!
      const scripts = clonedDoc.querySelectorAll('script');
      scripts.forEach(s => s.remove());
      
      // Style tag'lerini KORU - CSS için gerekli
      // Sadece data-catch-notification içeren style'ları kaldır
      const notificationStyles = clonedDoc.querySelectorAll('style[data-catch-notification]');
      notificationStyles.forEach(s => s.remove());
      
      const iframes = clonedDoc.querySelectorAll('iframe, embed, object');
      iframes.forEach(i => i.remove());
      
      // Gizli elementleri kaldır (inline style kontrolü yeterli)
      const hidden = clonedDoc.querySelectorAll('[style*="display: none"], [style*="visibility: hidden"]');
      hidden.forEach(h => {
        const style = h.getAttribute('style') || '';
        if (style.includes('display: none') || style.includes('visibility: hidden')) {
          h.remove();
        }
      });
    },
    ignoreElements: (el) => {
      // Daha agresif filtreleme (performans için)
      if (!el || !el.tagName) return true;
      
      const tagName = el.tagName.toLowerCase();
      
      // Gereksiz elementleri atla
      // AMA style tag'lerini KORU - CSS için gerekli!
      if (tagName === 'script' || 
          tagName === 'noscript' ||
          tagName === 'template' ||
          tagName === 'iframe' ||
          tagName === 'embed' ||
          tagName === 'object' ||
          tagName === 'video' ||
          tagName === 'audio') {
        return true;
      }
      
      // Sadece notification style'larını atla
      if (tagName === 'style' && el.hasAttribute && el.hasAttribute('data-catch-notification')) {
        return true;
      }
      
      // Notification'ları atla
      if (el.hasAttribute && el.hasAttribute('data-catch-notification')) {
        return true;
      }
      
      // Gizli elementleri atla
      if (el.style) {
        if (el.style.display === 'none' || el.style.visibility === 'hidden') {
          return true;
        }
      }
      
      // Computed style kontrolü (sadece kritik elementler için)
      try {
        const computed = window.getComputedStyle(el);
        if (computed.display === 'none' || computed.visibility === 'hidden') {
          return true;
        }
      } catch (e) {
        // Hata olursa devam et
      }
      
      return false;
    }
  });
  
  // Canvas'ın gerçek boyutlarını al (scale ile çarpılmış)
  const actualWidth = canvas.width;
  const actualHeight = canvas.height;
  
  // Eğer scale > 1 ise, orijinal boyuta downscale et (yüksek kaliteli)
  let finalScreenshot;
  if (scale > 1) {
    // Yüksek kaliteli downscale
    const finalCanvas = document.createElement('canvas');
    const finalCtx = finalCanvas.getContext('2d');
    finalCanvas.width = fullWidth;
    finalCanvas.height = fullHeight;
    
    // Yüksek kaliteli rendering
    finalCtx.imageSmoothingEnabled = true;
    finalCtx.imageSmoothingQuality = 'high';
    
    // Yüksek çözünürlüklü canvas'ı orijinal boyuta downscale et
    finalCtx.drawImage(canvas, 0, 0, fullWidth, fullHeight);
    
    finalScreenshot = finalCanvas.toDataURL('image/png', 1.0);
  } else {
    finalScreenshot = canvas.toDataURL('image/png', 1.0);
  }
  
  // Storage'a kaydet - orijinal boyutları kullan
  chrome.runtime.sendMessage({
    action: 'saveScreenshot',
    screenshot: finalScreenshot,
    width: fullWidth,  // Orijinal genişlik
    height: fullHeight, // Orijinal yükseklik
    url: window.location.href // Kaynak URL
  }, () => {
    // Builder sayfasını aç
    chrome.runtime.sendMessage({ action: 'openBuilder' });
  });
}

// Image'ı scale et (yüksek kaliteli - multi-pass rendering)
function scaleImage(dataUrl, scale, targetWidth, targetHeight) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      // Yüksek kalite için 4x çözünürlükte işle
      const qualityMultiplier = 4;
      const highResWidth = targetWidth * qualityMultiplier;
      const highResHeight = targetHeight * qualityMultiplier;
      
      // Yüksek çözünürlükte canvas oluştur
      const highResCanvas = document.createElement('canvas');
      const highResCtx = highResCanvas.getContext('2d');
      highResCanvas.width = highResWidth;
      highResCanvas.height = highResHeight;
      
      // Yüksek kaliteli rendering ayarları
      highResCtx.imageSmoothingEnabled = true;
      highResCtx.imageSmoothingQuality = 'high';
      
      // Image'ı yüksek çözünürlükte scale et
      highResCtx.drawImage(img, 0, 0, highResWidth, highResHeight);
      
      // Final canvas (hedef boyut - yüksek kaliteli downscale)
      const finalCanvas = document.createElement('canvas');
      const finalCtx = finalCanvas.getContext('2d');
      finalCanvas.width = targetWidth;
      finalCanvas.height = targetHeight;
      
      // Yüksek kaliteli downscale
      finalCtx.imageSmoothingEnabled = true;
      finalCtx.imageSmoothingQuality = 'high';
      
      // Yüksek çözünürlüklü canvas'ı hedef boyuta downscale et
      finalCtx.drawImage(highResCanvas, 0, 0, targetWidth, targetHeight);
      
      resolve(finalCanvas.toDataURL('image/png', 1.0));
    };
    img.onerror = reject;
    img.src = dataUrl;
  });
}

// Screenshot'ı crop et (orijinal kaliteyi koru - sadece crop, scale YOK)
function cropScreenshot(dataUrl, x, y, width, height) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      // Chrome'un screenshot'ı DPR ile çarpılmış olabilir
      const screenshotWidth = img.width;
      const viewportWidth = window.innerWidth;
      const dpr = screenshotWidth / viewportWidth;
      
      // Crop koordinatlarını DPR ile çarp
      const cropX = Math.round(x * dpr);
      const cropY = Math.round(y * dpr);
      const cropWidth = Math.round(width * dpr);
      const cropHeight = Math.round(height * dpr);
      
      // Canvas oluştur - crop edilen kısmın tam boyutu (scale YOK)
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      canvas.width = cropWidth;
      canvas.height = cropHeight;
      
      // Yüksek kaliteli rendering (sadece crop için)
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      
      // Arka planı transparan yap
      ctx.clearRect(0, 0, cropWidth, cropHeight);
      
      // Screenshot'tan crop et - orijinal çözünürlükte (scale YOK)
      ctx.drawImage(
        img,
        cropX,
        cropY,
        cropWidth,
        cropHeight,
        0, 0, cropWidth, cropHeight
      );
      
      // Eğer DPR 1'den büyükse, hedef boyuta downscale et (yüksek kaliteli)
      if (dpr > 1) {
        const finalCanvas = document.createElement('canvas');
        const finalCtx = finalCanvas.getContext('2d');
        finalCanvas.width = width;
        finalCanvas.height = height;
        
        // Yüksek kaliteli downscale
        finalCtx.imageSmoothingEnabled = true;
        finalCtx.imageSmoothingQuality = 'high';
        
        // Yüksek çözünürlüklü canvas'ı hedef boyuta downscale et
        finalCtx.drawImage(canvas, 0, 0, width, height);
        
        // PNG olarak kaydet (transparan arka plan ile)
        resolve(finalCanvas.toDataURL('image/png', 1.0));
      } else {
        // DPR 1 ise direkt kullan (scale YOK)
        resolve(canvas.toDataURL('image/png', 1.0));
      }
    };
    img.onerror = reject;
    img.src = dataUrl;
  });
}

// html2canvas yükle - Artık manifest'te doğrudan yükleniyor
function loadHtml2Canvas() {
  return new Promise((resolve, reject) => {
    // Zaten yüklü mü kontrol et
    if (window.html2canvas) {
      resolve();
      return;
    }
    
    // html2canvas manifest'te content script olarak yüklendiği için
    // kısa bir süre bekle ve kontrol et
    let attempts = 0;
    const checkInterval = setInterval(() => {
      attempts++;
      if (window.html2canvas || (typeof globalThis !== 'undefined' && globalThis.html2canvas)) {
        clearInterval(checkInterval);
        // window'a atama yap (eğer sadece globalThis'te varsa)
        if (!window.html2canvas && globalThis.html2canvas) {
          window.html2canvas = globalThis.html2canvas;
        }
        resolve();
      } else if (attempts > 50) { // 5 saniye
        clearInterval(checkInterval);
        reject(new Error('html2canvas yüklenemedi. Manifest\'te content script olarak tanımlı olmalı.'));
      }
    }, 100);
  });
}


// Bildirim göster
function showNotification(message) {
  // Önceki notification'ları kaldır
  const existingNotifications = document.querySelectorAll('[data-catch-notification]');
  existingNotifications.forEach(n => n.remove());
  
  const notification = document.createElement('div');
  notification.setAttribute('data-catch-notification', 'true');
  notification.style.cssText = `
    position: fixed;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    background: #28a745;
    color: white;
    padding: 20px 40px;
    border-radius: 8px;
    z-index: 999999;
    font-size: 16px;
    font-weight: bold;
    box-shadow: 0 4px 20px rgba(0,0,0,0.4);
    pointer-events: none;
  `;
  notification.textContent = message;
  document.body.appendChild(notification);
  
  setTimeout(() => {
    notification.style.transition = 'opacity 0.3s';
    notification.style.opacity = '0';
    setTimeout(() => notification.remove(), 300);
  }, 2000);
}

// Loading notification göster (spinner ile)
function showLoadingNotification(message) {
  // Önceki notification'ları kaldır
  const existingNotifications = document.querySelectorAll('[data-catch-notification]');
  existingNotifications.forEach(n => n.remove());
  
  const notification = document.createElement('div');
  notification.setAttribute('data-catch-notification', 'true');
  notification.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    background: rgba(0, 0, 0, 0.85);
    color: white;
    padding: 15px 25px;
    border-radius: 8px;
    z-index: 999999;
    font-size: 14px;
    font-weight: bold;
    box-shadow: 0 4px 20px rgba(0,0,0,0.5);
    pointer-events: none;
    display: flex;
    align-items: center;
    gap: 12px;
  `;
  
  // Spinner oluştur
  const spinner = document.createElement('div');
  spinner.style.cssText = `
    width: 18px;
    height: 18px;
    border: 2px solid rgba(255, 255, 255, 0.3);
    border-top-color: white;
    border-radius: 50%;
    animation: spin 0.8s linear infinite;
    flex-shrink: 0;
  `;
  
  // CSS animasyonu ekle (eğer yoksa)
  if (!document.querySelector('style[data-catch-spinner]')) {
    const style = document.createElement('style');
    style.setAttribute('data-catch-spinner', 'true');
    style.textContent = `
      @keyframes spin {
        to { transform: rotate(360deg); }
      }
    `;
    document.head.appendChild(style);
  }
  
  const text = document.createElement('span');
  text.textContent = message;
  
  notification.appendChild(spinner);
  notification.appendChild(text);
  document.body.appendChild(notification);
  
  return notification;
}
