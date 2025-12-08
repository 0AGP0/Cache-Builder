// Builder sayfası - Figma benzeri canvas sistemi
const pasteBtn = document.getElementById('pasteBtn');
const undoBtn = document.getElementById('undoBtn');
const redoBtn = document.getElementById('redoBtn');
const penBtn = document.getElementById('penBtn');
const exportBtn = document.getElementById('exportBtn');
const canvas = document.getElementById('canvas');
const canvasContainer = document.getElementById('canvasContainer');
const zoomInfo = document.getElementById('zoomLevel');
const componentList = document.getElementById('componentList');

// Canvas state
let zoom = 1;
let panX = 0;
let panY = 0;
let isPanning = false;
let panStartX = 0;
let panStartY = 0;
let draggedElement = null;
let dragOffsetX = 0;
let dragOffsetY = 0;
let itemIdCounter = 0;
let hasDragged = false; // Drag yapıldı mı kontrolü

// Drawing state
let isDrawingMode = false;
let isDrawing = false;
let currentPath = null;
let currentPathData = [];
let drawingColor = '#4a9eff';
let drawingWidth = 2;

// Undo/Redo history
let history = [];
let historyIndex = -1;
const MAX_HISTORY = 50;

// Canvas'ı güncelle
function updateCanvasTransform() {
  canvas.style.transform = `translate(${panX}px, ${panY}px) scale(${zoom})`;
  zoomInfo.textContent = Math.round(zoom * 100) + '%';
}

// Zoom
function setZoom(newZoom, centerX = null, centerY = null) {
  const oldZoom = zoom;
  zoom = Math.max(0.1, Math.min(5, newZoom));
  
  if (centerX !== null && centerY !== null) {
    // Zoom merkez noktasına göre
    const zoomFactor = zoom / oldZoom;
    panX = centerX - (centerX - panX) * zoomFactor;
    panY = centerY - (centerY - panY) * zoomFactor;
  }
  
  updateCanvasTransform();
}

// Pan (hareket)
function startPan(e) {
  if (e.button !== 1) return; // Sadece orta tuş
  e.preventDefault();
  isPanning = true;
  panStartX = e.clientX - panX;
  panStartY = e.clientY - panY;
  canvasContainer.classList.add('panning');
}

function doPan(e) {
  if (!isPanning) return;
  panX = e.clientX - panStartX;
  panY = e.clientY - panStartY;
  updateCanvasTransform();
}

function endPan() {
  isPanning = false;
  canvasContainer.classList.remove('panning');
}

// Drag (taşıma)
let dragStartPos = null; // Drag başlangıç pozisyonu (history için)

function startDrag(e, element) {
  if (e.button !== 0) return; // Sadece sol tuş
  e.preventDefault();
  e.stopPropagation();
  
  draggedElement = element;
  hasDragged = false; // Drag başladı, henüz hareket yok
  
  // Element'in mevcut pozisyonunu al (history için)
  dragStartPos = {
    id: element.dataset.id,
    oldLeft: parseFloat(element.style.left) || 0,
    oldTop: parseFloat(element.style.top) || 0
  };
  
  // Element'in mevcut pozisyonunu al
  const elementX = parseFloat(element.style.left) || 0;
  const elementY = parseFloat(element.style.top) || 0;
  
  // Mouse'un canvas içindeki pozisyonunu al (zoom ve pan dahil)
  const canvasRect = canvas.getBoundingClientRect();
  const mouseX = (e.clientX - canvasRect.left - panX) / zoom;
  const mouseY = (e.clientY - canvasRect.top - panY) / zoom;
  
  // Offset hesapla (mouse'un element içindeki pozisyonu)
  dragOffsetX = mouseX - elementX;
  dragOffsetY = mouseY - elementY;
  
  element.classList.add('dragging');
}

function doDrag(e) {
  if (!draggedElement) return;
  
  // Mouse pozisyonunu canvas koordinatlarına çevir (zoom ve pan dahil)
  const canvasRect = canvas.getBoundingClientRect();
  const mouseX = (e.clientX - canvasRect.left - panX) / zoom;
  const mouseY = (e.clientY - canvasRect.top - panY) / zoom;
  
  // Element'i mouse pozisyonuna göre taşı (offset'i çıkar)
  draggedElement.style.left = (mouseX - dragOffsetX) + 'px';
  draggedElement.style.top = (mouseY - dragOffsetY) + 'px';
  
  hasDragged = true; // Drag yapıldı
}

function endDrag() {
  if (!draggedElement || !dragStartPos) {
    if (draggedElement) {
      draggedElement.classList.remove('dragging');
      draggedElement = null;
    }
    hasDragged = false;
    dragStartPos = null;
    return;
  }
  
  // Drag bitiş pozisyonunu al
  const newLeft = parseFloat(draggedElement.style.left) || 0;
  const newTop = parseFloat(draggedElement.style.top) || 0;
  
  // Eğer pozisyon değiştiyse history'ye kaydet
  if (hasDragged && (newLeft !== dragStartPos.oldLeft || newTop !== dragStartPos.oldTop)) {
    saveToHistory('move', {
      id: dragStartPos.id,
      oldLeft: dragStartPos.oldLeft,
      oldTop: dragStartPos.oldTop,
      newLeft: newLeft,
      newTop: newTop
    });
  }
  
  draggedElement.classList.remove('dragging');
  draggedElement = null;
  dragStartPos = null;
  
  // Kısa bir gecikme ile hasDragged'i sıfırla (click event'inin tetiklenmesini engellemek için)
  setTimeout(() => {
    hasDragged = false;
  }, 100);
}

// Event listeners
canvasContainer.addEventListener('mousedown', (e) => {
  if (e.button === 1) {
    // Orta tuş - pan (kalem modunda da çalışır)
    if (!isDrawingMode) {
      startPan(e);
    }
  } else if (e.button === 0) {
    // Sol tuş
    if (isDrawingMode) {
      // Kalem modunda çizim yap
      startDrawing(e);
      return;
    }
    
    // Resize handle'a tıklanırsa drag yapma (resize yapılacak)
    if (e.target.classList.contains('resize-handle')) {
      return; // Resize handle kendi event'ini yönetecek
    }
    
    // Text kartı drag bar'ına tıklanırsa drag yap
    const dragBar = e.target.closest('.text-card-drag-bar');
    if (dragBar) {
      const textCard = dragBar.closest('.text-card');
      if (textCard) {
        startDrag(e, textCard);
        return;
      }
    }
    
    // Screenshot drag
    const screenshot = e.target.closest('.screenshot-item');
    if (screenshot) {
      startDrag(e, screenshot);
      return;
    }
    
    // Text kartına tıklanırsa textarea'ya focus
    const textCard = e.target.closest('.text-card');
    if (textCard) {
      const textarea = textCard.querySelector('textarea');
      if (textarea && e.target !== textarea) {
        textarea.focus();
      }
      return;
    }
    
    // Dışa tıklanırsa tüm textarea'lardan focus çıkar
    const allTextareas = document.querySelectorAll('.text-card textarea');
    allTextareas.forEach(ta => ta.blur());
  }
});

document.addEventListener('mousemove', (e) => {
  doPan(e);
  doDrag(e);
  doDrawing(e);
});

document.addEventListener('mouseup', () => {
  endPan();
  endDrag();
  endDrawing();
});

// Zoom (Ctrl + tekerlek)
canvasContainer.addEventListener('wheel', (e) => {
  if (e.ctrlKey || e.metaKey) {
    e.preventDefault();
    const rect = canvasContainer.getBoundingClientRect();
    const centerX = e.clientX - rect.left;
    const centerY = e.clientY - rect.top;
    const delta = e.deltaY > 0 ? 0.9 : 1.1;
    setZoom(zoom * delta, centerX, centerY);
  }
});

// Orta tuş ile pan (alternatif)
canvasContainer.addEventListener('contextmenu', (e) => {
  e.preventDefault();
});

// Screenshot kontrolü
function checkScreenshot() {
  if (typeof chrome === 'undefined' || !chrome.runtime) {
    return;
  }
  
  chrome.runtime.sendMessage({ action: 'getScreenshot' }, (response) => {
    if (chrome.runtime.lastError) {
      pasteBtn.style.display = 'none';
      return;
    }
    
    if (response && response.screenshot) {
      pasteBtn.style.display = 'block';
    } else {
      pasteBtn.style.display = 'none';
    }
  });
}

// Yapıştır butonu
pasteBtn.addEventListener('click', () => {
  chrome.runtime.sendMessage({ action: 'getScreenshot' }, (response) => {
    if (chrome.runtime.lastError) {
      showNotification('❌ Hata: ' + chrome.runtime.lastError.message);
      return;
    }
    
    if (response && response.screenshot) {
      // Empty state'i kaldır
      const emptyState = canvas.querySelector('.empty-state');
      if (emptyState) {
        emptyState.remove();
      }
      
      // Screenshot'ı ekle
      addScreenshotToCanvas(response.screenshot, response.width, response.height, response.url);
      
      // Storage'ı temizle
      chrome.runtime.sendMessage({ action: 'clearScreenshot' });
      pasteBtn.style.display = 'none';
      
      showNotification('✅ Screenshot yapıştırıldı!');
    }
  });
});

// History yönetimi
function saveToHistory(action, data) {
  // Gelecekteki history'yi temizle (yeni işlem yapıldığında)
  history = history.slice(0, historyIndex + 1);
  
  // Yeni state'i ekle
  history.push({
    action: action,
    data: data,
    timestamp: Date.now()
  });
  
  // Max history limiti
  if (history.length > MAX_HISTORY) {
    history.shift();
  } else {
    historyIndex = history.length - 1;
  }
  
  updateUndoRedoButtons();
}

function updateUndoRedoButtons() {
  undoBtn.disabled = historyIndex < 0;
  redoBtn.disabled = historyIndex >= history.length - 1;
}

function undo() {
  if (historyIndex < 0) return;
  
  const state = history[historyIndex];
  
  if (state.action === 'add') {
    // Eklenen elementi kaldır
    const element = canvas.querySelector(`[data-id="${state.data.id}"]`);
    if (element) {
      element.remove();
      updateComponentList();
    }
  } else if (state.action === 'remove') {
    // Kaldırılan elementi geri ekle
    restoreElement(state.data);
  } else if (state.action === 'move') {
    // Pozisyonu geri al
    const element = canvas.querySelector(`[data-id="${state.data.id}"]`);
    if (element) {
      element.style.left = state.data.oldLeft + 'px';
      element.style.top = state.data.oldTop + 'px';
    }
  }
  
  historyIndex--;
  updateUndoRedoButtons();
}

function redo() {
  if (historyIndex >= history.length - 1) return;
  
  historyIndex++;
  const state = history[historyIndex];
  
  if (state.action === 'add') {
    // Eklenen elementi geri ekle
    restoreElement(state.data);
  } else if (state.action === 'remove') {
    // Kaldırılan elementi tekrar kaldır
    const element = canvas.querySelector(`[data-id="${state.data.id}"]`);
    if (element) {
      element.remove();
      updateComponentList();
    }
  } else if (state.action === 'move') {
    // Pozisyonu geri al
    const element = canvas.querySelector(`[data-id="${state.data.id}"]`);
    if (element) {
      element.style.left = state.data.newLeft + 'px';
      element.style.top = state.data.newTop + 'px';
    }
  }
  
  updateUndoRedoButtons();
}

function restoreElement(data) {
  if (data.type === 'screenshot') {
    const div = document.createElement('div');
    div.className = 'screenshot-item';
    div.dataset.url = data.url || '';
    div.dataset.id = data.id;
    div.style.left = data.left + 'px';
    div.style.top = data.top + 'px';
    div.style.width = data.width + 'px';
    
    const img = document.createElement('img');
    img.src = data.screenshot;
    img.style.width = '100%';
    img.style.height = 'auto';
    img.style.display = 'block';
    
    div.appendChild(img);
    canvas.appendChild(div);
    
    // Drag event'lerini ekle
    div.addEventListener('mousedown', (e) => {
      if (e.button === 0) {
        startDrag(e, div);
      }
    });
    
    // Context menu event'ini ekle
    div.addEventListener('contextmenu', (e) => {
      e.stopPropagation();
      showContextMenu(e, div, 'screenshot');
    });
    
    // Click event'lerini ekle
    setupScreenshotClick(div, data.url);
  } else if (data.type === 'text') {
    const textCard = document.createElement('div');
    textCard.className = 'text-card';
    textCard.dataset.id = data.id;
    textCard.style.left = data.left + 'px';
    textCard.style.top = data.top + 'px';
    textCard.style.width = data.width + 'px';
    textCard.style.height = data.height + 'px';
    textCard.style.background = data.background || '#2d2d2d';
    
    const dragBar = document.createElement('div');
    dragBar.className = 'text-card-drag-bar';
    setupTextCardDragBar(dragBar, textCard);
    textCard.appendChild(dragBar);
    
    const textarea = document.createElement('textarea');
    textarea.value = data.text || '';
    textarea.placeholder = 'Açıklama yazın...';
    setupTextCardTextarea(textarea, textCard);
    textCard.appendChild(textarea);
    
    updateTextCardFontSize(textCard, textarea);
    addResizeHandles(textCard, textarea);
    
    // Drag bar'a drag event'ini ekle
    dragBar.addEventListener('mousedown', (e) => {
      if (e.button === 0) {
        startDrag(e, textCard);
      }
    });
    
    // Context menu event'ini ekle
    textCard.addEventListener('contextmenu', (e) => {
      e.stopPropagation();
      showContextMenu(e, textCard, 'text');
    });
    
    canvas.appendChild(textCard);
  } else if (data.type === 'drawing') {
    // Çizgiyi geri yükle
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.className = 'drawing-path';
    svg.dataset.id = data.id;
    svg.style.position = 'absolute';
    svg.style.top = '0';
    svg.style.left = '0';
    svg.style.width = '100%';
    svg.style.height = '100%';
    svg.style.pointerEvents = 'stroke';
    
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('fill', 'none');
    path.setAttribute('stroke', data.color || drawingColor);
    path.setAttribute('stroke-width', data.width || drawingWidth);
    path.setAttribute('stroke-linecap', 'round');
    path.setAttribute('stroke-linejoin', 'round');
    
    // Path data'yı oluştur
    if (data.pathData && data.pathData.length > 1) {
      let pathString = `M ${data.pathData[0].x} ${data.pathData[0].y}`;
      for (let i = 1; i < data.pathData.length; i++) {
        if (i === 1) {
          pathString += ` Q ${data.pathData[i].x} ${data.pathData[i].y} ${data.pathData[i].x} ${data.pathData[i].y}`;
        } else {
          const prev = data.pathData[i - 1];
          const curr = data.pathData[i];
          const midX = (prev.x + curr.x) / 2;
          const midY = (prev.y + curr.y) / 2;
          pathString += ` Q ${prev.x} ${prev.y} ${midX} ${midY}`;
          if (i === data.pathData.length - 1) {
            pathString += ` T ${curr.x} ${curr.y}`;
          }
        }
      }
      path.setAttribute('d', pathString);
    }
    
    svg.appendChild(path);
    
    // PathData'yı element'e kaydet
    if (data.pathData) {
      svg.dataset.pathData = JSON.stringify(data.pathData);
      svg.dataset.color = data.color || drawingColor;
      svg.dataset.width = (data.width || drawingWidth).toString();
    }
    
    canvas.appendChild(svg);
    
    // Context menu event'ini ekle
    svg.addEventListener('contextmenu', (e) => {
      e.stopPropagation();
      showContextMenu(e, svg, 'drawing');
    });
  }
  
  updateComponentList();
}

function setupScreenshotClick(div, url) {
  let clickTimeout = null;
  div.addEventListener('mousedown', (e) => {
    if (clickTimeout) {
      clearTimeout(clickTimeout);
      clickTimeout = null;
    }
  });
  
  div.addEventListener('click', (e) => {
    if (hasDragged) {
      e.stopPropagation();
      return;
    }
    
    if (e.detail === 1) {
      clickTimeout = setTimeout(() => {
        if (url && !hasDragged) {
          chrome.tabs.create({ url: url });
        }
      }, 200);
    }
  });
}

// Screenshot'ı canvas'a ekle
function addScreenshotToCanvas(screenshotDataUrl, width, height, url) {
  const div = document.createElement('div');
  div.className = 'screenshot-item';
  div.dataset.url = url || '';
  div.dataset.id = 'screenshot-' + (++itemIdCounter);
  
  // Rastgele başlangıç pozisyonu (canvas merkezi civarı)
  const startX = (canvasContainer.offsetWidth / 2 / zoom) - (width / 2) - (panX / zoom);
  const startY = (canvasContainer.offsetHeight / 2 / zoom) - (height / 2) - (panY / zoom);
  
  div.style.left = startX + 'px';
  div.style.top = startY + 'px';
  div.style.width = width + 'px';
  
  const img = document.createElement('img');
  img.src = screenshotDataUrl;
  img.style.width = '100%';
  img.style.height = 'auto';
  img.style.display = 'block';
  
  div.appendChild(img);
  canvas.appendChild(div);
  
  // Drag event'lerini ekle
  div.addEventListener('mousedown', (e) => {
    if (e.button === 0) { // Sol tuş
      startDrag(e, div);
    }
  });
  
  // Context menu event'ini ekle
  div.addEventListener('contextmenu', (e) => {
    e.stopPropagation();
    showContextMenu(e, div, 'screenshot');
  });
  
  // History'ye kaydet
  saveToHistory('add', {
    type: 'screenshot',
    id: div.dataset.id,
    url: url,
    screenshot: screenshotDataUrl,
    width: width,
    height: height,
    left: startX,
    top: startY
  });
  
  // Component listesine ekle
  updateComponentList();
  
  // Click event'lerini ekle
  setupScreenshotClick(div, url);
}

// Component listesini güncelle
function updateComponentList() {
  const screenshots = canvas.querySelectorAll('.screenshot-item');
  const textCards = canvas.querySelectorAll('.text-card');
  
  componentList.innerHTML = '';
  
  if (screenshots.length === 0 && textCards.length === 0) {
    componentList.innerHTML = '<li style="color: #666; font-size: 12px; padding: 8px;">Henüz component yok</li>';
    return;
  }
  
  // Screenshot'ları ekle
  screenshots.forEach((screenshot, index) => {
    const li = document.createElement('li');
    li.className = 'component-item';
    li.dataset.id = screenshot.dataset.id;
    li.dataset.type = 'screenshot';
    
    const title = document.createElement('div');
    title.className = 'component-item-title';
    title.innerHTML = '📸 Screenshot ' + (index + 1);
    
    const url = document.createElement('div');
    url.className = 'component-item-url';
    url.textContent = screenshot.dataset.url || 'URL yok';
    
    li.appendChild(title);
    li.appendChild(url);
    
    li.addEventListener('click', () => {
      focusOnComponent(screenshot);
    });
    
    componentList.appendChild(li);
  });
  
  // Text kartlarını ekle
  textCards.forEach((textCard, index) => {
    const li = document.createElement('li');
    li.className = 'component-item';
    li.dataset.id = textCard.dataset.id;
    li.dataset.type = 'text';
    
    const title = document.createElement('div');
    title.className = 'component-item-title';
    title.innerHTML = '📝 Text Kartı ' + (index + 1);
    
    const preview = document.createElement('div');
    preview.className = 'component-item-url';
    const textarea = textCard.querySelector('textarea');
    preview.textContent = textarea.value.substring(0, 50) || 'Boş text kartı';
    
    li.appendChild(title);
    li.appendChild(preview);
    
    li.addEventListener('click', () => {
      focusOnComponent(textCard);
    });
    
    componentList.appendChild(li);
  });
}

// Component'e odaklan (zoom ve pan) - Element'i ekranda ortalama
function focusOnComponent(element) {
  // Element'in canvas içindeki pozisyonunu al
  const elementX = parseFloat(element.style.left) || 0;
  const elementY = parseFloat(element.style.top) || 0;
  const elementWidth = parseFloat(element.style.width) || element.offsetWidth;
  const elementHeight = parseFloat(element.style.height) || element.offsetHeight;
  
  // Canvas container'ın boyutları
  const containerWidth = canvasContainer.offsetWidth;
  const containerHeight = canvasContainer.offsetHeight;
  
  // Element'i ekranın merkezine getirmek için pan hesapla
  // Element'in merkez noktası
  const elementCenterX = elementX + elementWidth / 2;
  const elementCenterY = elementY + elementHeight / 2;
  
  // Container'ın merkez noktası (zoom olmadan)
  const containerCenterX = containerWidth / 2;
  const containerCenterY = containerHeight / 2;
  
  // Pan hesapla: container merkezi = element merkezi * zoom + pan
  // pan = container merkezi - element merkezi * zoom
  const targetZoom = 1; // Önce zoom'u 1 yap
  panX = containerCenterX - elementCenterX * targetZoom;
  panY = containerCenterY - elementCenterY * targetZoom;
  
  // Uygun zoom seviyesi (element container'a sığsın, %80 alan kullan)
  const zoomX = (containerWidth * 0.8) / elementWidth;
  const zoomY = (containerHeight * 0.8) / elementHeight;
  const finalZoom = Math.min(zoomX, zoomY, 2); // Max 2x zoom
  
  // Zoom'u ayarla
  setZoom(finalZoom);
  
  // Pan'i yeniden hesapla (yeni zoom ile)
  panX = containerCenterX - elementCenterX * finalZoom;
  panY = containerCenterY - elementCenterY * finalZoom;
  
  updateCanvasTransform();
}

// Context menu (sağ tık menüsü)
let contextMenu = null;

function showContextMenu(e, element, type) {
  // Önceki menüyü kaldır
  if (contextMenu) {
    contextMenu.remove();
  }
  
  e.preventDefault();
  e.stopPropagation();
  
  contextMenu = document.createElement('div');
  contextMenu.className = 'context-menu';
  contextMenu.style.left = e.clientX + 'px';
  contextMenu.style.top = e.clientY + 'px';
  
  const deleteItem = document.createElement('div');
  deleteItem.className = 'context-menu-item danger';
  deleteItem.textContent = '🗑️ Sil';
  deleteItem.addEventListener('click', () => {
    // History'ye kaydet
    saveToHistory('remove', getElementData(element));
    element.remove();
    updateComponentList();
    contextMenu.remove();
    contextMenu = null;
  });
  
  contextMenu.appendChild(deleteItem);
  document.body.appendChild(contextMenu);
  
  // Menü dışına tıklanınca kapat
  setTimeout(() => {
    document.addEventListener('click', closeContextMenu, { once: true });
  }, 10);
}

function closeContextMenu() {
  if (contextMenu) {
    contextMenu.remove();
    contextMenu = null;
  }
}

// Screenshot ve text kartlarına sağ tık menüsü
canvasContainer.addEventListener('contextmenu', (e) => {
  const screenshot = e.target.closest('.screenshot-item');
  const textCard = e.target.closest('.text-card');
  const drawing = e.target.closest('.drawing-path');
  
  if (screenshot) {
    showContextMenu(e, screenshot, 'screenshot');
    return;
  }
  
  if (textCard) {
    showContextMenu(e, textCard, 'text');
    return;
  }
  
  if (drawing) {
    showContextMenu(e, drawing, 'drawing');
    return;
  }
  
  // Boş alana sağ tık - text kartı oluştur (kalem modunda değilse)
  if (!isDrawingMode) {
    e.preventDefault();
    
    // Empty state'i kaldır
    const emptyState = canvas.querySelector('.empty-state');
    if (emptyState) {
      emptyState.remove();
    }
    
    // Mouse pozisyonunu canvas koordinatlarına çevir
    // canvasContainer'ın rect'ini kullan çünkü canvas transform edilmiş durumda
    const containerRect = canvasContainer.getBoundingClientRect();
    const x = (e.clientX - containerRect.left - panX) / zoom;
    const y = (e.clientY - containerRect.top - panY) / zoom;
    
    // Text kartı oluştur
    createTextCard(x, y);
  }
});

// Text kartı oluştur
function createTextCard(x, y) {
  const textCard = document.createElement('div');
  textCard.className = 'text-card';
  textCard.dataset.id = 'text-' + (++itemIdCounter);
  textCard.style.left = x + 'px';
  textCard.style.top = y + 'px';
  textCard.style.width = '250px';
  textCard.style.height = '150px';
  textCard.style.background = '#2d2d2d';
  
  // Drag bar
  const dragBar = document.createElement('div');
  dragBar.className = 'text-card-drag-bar';
  setupTextCardDragBar(dragBar, textCard);
  textCard.appendChild(dragBar);
  
  // Textarea
  const textarea = document.createElement('textarea');
  textarea.placeholder = 'Açıklama yazın...';
  setupTextCardTextarea(textarea, textCard);
  textCard.appendChild(textarea);
  
  // Font boyutunu güncelle
  updateTextCardFontSize(textCard, textarea);
  
  // Resize handles ekle
  addResizeHandles(textCard, textarea);
  
  // Drag bar'a drag event'ini ekle
  dragBar.addEventListener('mousedown', (e) => {
    if (e.button === 0) { // Sol tuş
      startDrag(e, textCard);
    }
  });
  
  // Context menu event'ini ekle
  textCard.addEventListener('contextmenu', (e) => {
    e.stopPropagation();
    showContextMenu(e, textCard, 'text');
  });
  
  canvas.appendChild(textCard);
  
  // History'ye kaydet
  saveToHistory('add', {
    type: 'text',
    id: textCard.dataset.id,
    text: '',
    width: 250,
    height: 150,
    left: x,
    top: y,
    background: '#2d2d2d'
  });
  
  // Component listesine ekle
  updateComponentList();
  
  // Focus
  setTimeout(() => textarea.focus(), 10);
  
  showNotification('📝 Text kartı oluşturuldu');
}

// Text kartı drag bar setup
function setupTextCardDragBar(dragBar, textCard) {
  // Renk seçici
  const colorPicker = document.createElement('div');
  colorPicker.className = 'text-card-color-picker';
  colorPicker.style.background = textCard.style.background || '#2d2d2d';
  
  const colorInput = document.createElement('input');
  colorInput.type = 'color';
  colorInput.className = 'text-card-color-input';
  colorInput.value = '#2d2d2d';
  
  colorPicker.addEventListener('click', (e) => {
    e.stopPropagation();
    colorInput.click();
  });
  
  colorInput.addEventListener('input', (e) => {
    const color = e.target.value;
    textCard.style.background = color;
    colorPicker.style.background = color;
  });
  
  dragBar.appendChild(colorPicker);
}

// Text kartı textarea setup
function setupTextCardTextarea(textarea, textCard) {
  textarea.addEventListener('blur', () => {
    if (!textarea.value.trim()) {
      // Boş kartı sil
      const id = textCard.dataset.id;
      saveToHistory('remove', getElementData(textCard));
      textCard.remove();
      updateComponentList();
    } else {
      updateComponentList();
    }
  });
  
  textarea.addEventListener('input', () => {
    updateComponentList();
    updateTextCardFontSize(textCard, textarea);
  });
}

// Element verilerini al (history için)
function getElementData(element) {
  const isScreenshot = element.classList.contains('screenshot-item');
  const isDrawing = element.classList.contains('drawing-path');
  const data = {
    id: element.dataset.id
  };
  
  if (isScreenshot) {
    data.type = 'screenshot';
    data.url = element.dataset.url || '';
    data.width = parseFloat(element.style.width) || 0;
    data.height = element.offsetHeight;
    data.left = parseFloat(element.style.left) || 0;
    data.top = parseFloat(element.style.top) || 0;
    const img = element.querySelector('img');
    data.screenshot = img ? img.src : '';
  } else if (isDrawing) {
    data.type = 'drawing';
    data.color = element.dataset.color || drawingColor;
    data.width = parseFloat(element.dataset.width) || drawingWidth;
    // PathData'yı element'ten al
    if (element.dataset.pathData) {
      try {
        data.pathData = JSON.parse(element.dataset.pathData);
      } catch (e) {
        data.pathData = [];
      }
    } else {
      data.pathData = [];
    }
  } else {
    data.type = 'text';
    data.width = parseFloat(element.style.width) || 250;
    data.height = parseFloat(element.style.height) || 150;
    data.left = parseFloat(element.style.left) || 0;
    data.top = parseFloat(element.style.top) || 0;
    data.background = element.style.background || '#2d2d2d';
    const textarea = element.querySelector('textarea');
    data.text = textarea ? textarea.value : '';
  }
  
  return data;
}

// Text kartı font boyutunu güncelle (kart büyüdükçe font büyür)
function updateTextCardFontSize(textCard, textarea) {
  const width = parseFloat(textCard.style.width) || 250;
  const height = parseFloat(textCard.style.height) || 150;
  
  // Kart alanına göre font boyutu hesapla (okunaklı olmalı)
  // Min 12px, max 24px, ortalama alan kullan
  const area = width * height;
  const baseSize = Math.sqrt(area) * 0.15; // Formül: alanın karekökü * 0.15
  const fontSize = Math.max(12, Math.min(24, Math.round(baseSize)));
  
  textarea.style.fontSize = fontSize + 'px';
}

// Resize handles ekle
function addResizeHandles(textCard, textarea) {
  const handles = ['nw', 'ne', 'sw', 'se', 'n', 's', 'w', 'e'];
  let isResizing = false;
  let resizeHandle = null;
  let startX = 0;
  let startY = 0;
  let startWidth = 0;
  let startHeight = 0;
  let startLeft = 0;
  let startTop = 0;
  
  handles.forEach(handle => {
    const div = document.createElement('div');
    div.className = `resize-handle ${handle}`;
    
    div.addEventListener('mousedown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      isResizing = true;
      resizeHandle = handle;
      startX = e.clientX;
      startY = e.clientY;
      startWidth = parseFloat(textCard.style.width) || 250;
      startHeight = parseFloat(textCard.style.height) || 150;
      startLeft = parseFloat(textCard.style.left) || 0;
      startTop = parseFloat(textCard.style.top) || 0;
      
      document.addEventListener('mousemove', doResize);
      document.addEventListener('mouseup', stopResize);
    });
    
    textCard.appendChild(div);
  });
  
  function doResize(e) {
    if (!isResizing) return;
    
    const canvasRect = canvas.getBoundingClientRect();
    const deltaX = (e.clientX - startX) / zoom;
    const deltaY = (e.clientY - startY) / zoom;
    
    let newWidth = startWidth;
    let newHeight = startHeight;
    let newLeft = startLeft;
    let newTop = startTop;
    
    // Resize handle'a göre boyut ve pozisyon güncelle
    if (resizeHandle.includes('e')) {
      newWidth = Math.max(100, startWidth + deltaX);
    }
    if (resizeHandle.includes('w')) {
      newWidth = Math.max(100, startWidth - deltaX);
      newLeft = startLeft + deltaX;
    }
    if (resizeHandle.includes('s')) {
      newHeight = Math.max(50, startHeight + deltaY);
    }
    if (resizeHandle.includes('n')) {
      newHeight = Math.max(50, startHeight - deltaY);
      newTop = startTop + deltaY;
    }
    
    textCard.style.width = newWidth + 'px';
    textCard.style.height = newHeight + 'px';
    textCard.style.left = newLeft + 'px';
    textCard.style.top = newTop + 'px';
    
    // Font boyutunu güncelle
    updateTextCardFontSize(textCard, textarea);
  }
  
  function stopResize() {
    isResizing = false;
    resizeHandle = null;
    document.removeEventListener('mousemove', doResize);
    document.removeEventListener('mouseup', stopResize);
  }
}

// Bildirim
function showNotification(message) {
  const notification = document.createElement('div');
  notification.style.cssText = `
    position: fixed;
    top: 70px;
    right: 20px;
    background: #4a9eff;
    color: white;
    padding: 12px 20px;
    border-radius: 6px;
    z-index: 10000;
    font-size: 13px;
    box-shadow: 0 4px 12px rgba(0,0,0,0.3);
  `;
  notification.textContent = message;
  document.body.appendChild(notification);
  
  setTimeout(() => {
    notification.style.transition = 'opacity 0.3s';
    notification.style.opacity = '0';
    setTimeout(() => notification.remove(), 300);
  }, 2000);
}

// Text kartı font boyutunu güncelle (kart büyüdükçe font büyür)
function updateTextCardFontSize(textCard, textarea) {
  const width = parseFloat(textCard.style.width) || 250;
  const height = parseFloat(textCard.style.height) || 150;
  
  // Kart alanına göre font boyutu hesapla (okunaklı olmalı)
  // Min 12px, max 24px, ortalama alan kullan
  const area = width * height;
  const baseSize = Math.sqrt(area) * 0.15; // Formül: alanın karekökü * 0.15
  const fontSize = Math.max(12, Math.min(24, Math.round(baseSize)));
  
  textarea.style.fontSize = fontSize + 'px';
}

// Resize handles ekle
function addResizeHandles(textCard, textarea) {
  const handles = ['nw', 'ne', 'sw', 'se', 'n', 's', 'w', 'e'];
  let isResizing = false;
  let resizeHandle = null;
  let startX = 0;
  let startY = 0;
  let startWidth = 0;
  let startHeight = 0;
  let startLeft = 0;
  let startTop = 0;
  
  handles.forEach(handle => {
    const div = document.createElement('div');
    div.className = `resize-handle ${handle}`;
    
    div.addEventListener('mousedown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      isResizing = true;
      resizeHandle = handle;
      startX = e.clientX;
      startY = e.clientY;
      startWidth = parseFloat(textCard.style.width) || 250;
      startHeight = parseFloat(textCard.style.height) || 150;
      startLeft = parseFloat(textCard.style.left) || 0;
      startTop = parseFloat(textCard.style.top) || 0;
      
      document.addEventListener('mousemove', doResize);
      document.addEventListener('mouseup', stopResize);
    });
    
    textCard.appendChild(div);
  });
  
  function doResize(e) {
    if (!isResizing) return;
    
    const canvasRect = canvas.getBoundingClientRect();
    const deltaX = (e.clientX - startX) / zoom;
    const deltaY = (e.clientY - startY) / zoom;
    
    let newWidth = startWidth;
    let newHeight = startHeight;
    let newLeft = startLeft;
    let newTop = startTop;
    
    // Resize handle'a göre boyut ve pozisyon güncelle
    if (resizeHandle.includes('e')) {
      newWidth = Math.max(100, startWidth + deltaX);
    }
    if (resizeHandle.includes('w')) {
      newWidth = Math.max(100, startWidth - deltaX);
      newLeft = startLeft + deltaX;
    }
    if (resizeHandle.includes('s')) {
      newHeight = Math.max(50, startHeight + deltaY);
    }
    if (resizeHandle.includes('n')) {
      newHeight = Math.max(50, startHeight - deltaY);
      newTop = startTop + deltaY;
    }
    
    textCard.style.width = newWidth + 'px';
    textCard.style.height = newHeight + 'px';
    textCard.style.left = newLeft + 'px';
    textCard.style.top = newTop + 'px';
    
    // Font boyutunu güncelle
    updateTextCardFontSize(textCard, textarea);
  }
  
  function stopResize() {
    isResizing = false;
    resizeHandle = null;
    document.removeEventListener('mousemove', doResize);
    document.removeEventListener('mouseup', stopResize);
  }
}

// Kalem modu toggle
if (penBtn) {
  penBtn.addEventListener('click', () => {
    isDrawingMode = !isDrawingMode;
    penBtn.classList.toggle('active', isDrawingMode);
    canvasContainer.classList.toggle('drawing-mode', isDrawingMode);
    
    if (isDrawingMode) {
      showNotification('✏️ Kalem modu aktif - Çizim yapabilirsiniz');
    } else {
      showNotification('✏️ Kalem modu kapatıldı');
    }
  });
} else {
  console.error('penBtn bulunamadı!');
}

// Çizim fonksiyonları
function startDrawing(e) {
  if (!isDrawingMode || e.button !== 0) return;
  e.preventDefault();
  e.stopPropagation();
  
  isDrawing = true;
  currentPathData = [];
  
  // Mouse pozisyonunu canvas koordinatlarına çevir
  // canvasContainer'ın rect'ini kullan çünkü canvas transform edilmiş durumda
  const containerRect = canvasContainer.getBoundingClientRect();
  const x = (e.clientX - containerRect.left - panX) / zoom;
  const y = (e.clientY - containerRect.top - panY) / zoom;
  
  currentPathData.push({ x, y });
  
  // SVG path oluştur - Canvas'ın tam boyutunda
  currentPath = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  currentPath.className = 'drawing-path';
  currentPath.dataset.id = 'drawing-' + (++itemIdCounter);
  currentPath.style.position = 'absolute';
  currentPath.style.top = '0';
  currentPath.style.left = '0';
  
  // Canvas'ın gerçek boyutlarını al veya varsayılan büyük değer kullan
  const canvasWidth = Math.max(canvas.offsetWidth || 20000, 20000);
  const canvasHeight = Math.max(canvas.offsetHeight || 20000, 20000);
  currentPath.setAttribute('width', canvasWidth);
  currentPath.setAttribute('height', canvasHeight);
  currentPath.setAttribute('viewBox', `0 0 ${canvasWidth} ${canvasHeight}`);
  currentPath.style.width = canvasWidth + 'px';
  currentPath.style.height = canvasHeight + 'px';
  currentPath.style.pointerEvents = 'stroke';
  currentPath.style.overflow = 'visible';
  
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('fill', 'none');
  path.setAttribute('stroke', drawingColor);
  path.setAttribute('stroke-width', drawingWidth);
  path.setAttribute('stroke-linecap', 'round');
  path.setAttribute('stroke-linejoin', 'round');
  currentPath.appendChild(path);
  
  canvas.appendChild(currentPath);
}

function doDrawing(e) {
  if (!isDrawing || !currentPath) return;
  
  // Mouse pozisyonunu canvas koordinatlarına çevir
  // canvasContainer'ın rect'ini kullan çünkü canvas transform edilmiş durumda
  const containerRect = canvasContainer.getBoundingClientRect();
  const x = (e.clientX - containerRect.left - panX) / zoom;
  const y = (e.clientY - containerRect.top - panY) / zoom;
  
  currentPathData.push({ x, y });
  
  // Path'i güncelle
  const path = currentPath.querySelector('path');
  if (path && currentPathData.length > 1) {
    let pathString = `M ${currentPathData[0].x} ${currentPathData[0].y}`;
    for (let i = 1; i < currentPathData.length; i++) {
      pathString += ` L ${currentPathData[i].x} ${currentPathData[i].y}`;
    }
    path.setAttribute('d', pathString);
  }
}

function endDrawing() {
  if (!isDrawing || !currentPath) return;
  
  isDrawing = false;
  
  // Eğer çizgi çok kısa ise (tek nokta) sil
  if (currentPathData.length < 2) {
    currentPath.remove();
    currentPath = null;
    return;
  }
  
  // Path'i düzgün bir şekilde oluştur (smooth line)
  const path = currentPath.querySelector('path');
  if (path && currentPathData.length > 1) {
    let pathString = `M ${currentPathData[0].x} ${currentPathData[0].y}`;
    
    // Smooth curve için quadratic bezier kullan
    for (let i = 1; i < currentPathData.length; i++) {
      if (i === 1) {
        pathString += ` Q ${currentPathData[i].x} ${currentPathData[i].y} ${currentPathData[i].x} ${currentPathData[i].y}`;
      } else {
        const prev = currentPathData[i - 1];
        const curr = currentPathData[i];
        const midX = (prev.x + curr.x) / 2;
        const midY = (prev.y + curr.y) / 2;
        pathString += ` Q ${prev.x} ${prev.y} ${midX} ${midY}`;
        if (i === currentPathData.length - 1) {
          pathString += ` T ${curr.x} ${curr.y}`;
        }
      }
    }
    
    path.setAttribute('d', pathString);
  }
  
  // PathData'yı element'e kaydet (history için)
  currentPath.dataset.pathData = JSON.stringify(currentPathData);
  currentPath.dataset.color = drawingColor;
  currentPath.dataset.width = drawingWidth.toString();
  
  // Context menu ekle
  currentPath.addEventListener('contextmenu', (e) => {
    e.stopPropagation();
    showContextMenu(e, currentPath, 'drawing');
  });
  
  // History'ye kaydet
  saveToHistory('add', {
    type: 'drawing',
    id: currentPath.dataset.id,
    pathData: currentPathData,
    color: drawingColor,
    width: drawingWidth
  });
  
  currentPath = null;
  currentPathData = [];
}

// Export fonksiyonu - Tüm canvas'ı görsel olarak export et
async function exportCanvas() {
  try {
    // Loading göster
    const loadingMsg = document.createElement('div');
    loadingMsg.textContent = '📸 Canvas export ediliyor...';
    loadingMsg.style.cssText = `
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
    `;
    document.body.appendChild(loadingMsg);
    
    // Canvas'taki tüm elementlerin bounding box'ını hesapla
    const allElements = canvas.querySelectorAll('.screenshot-item, .text-card, .drawing-path');
    
    if (allElements.length === 0) {
      loadingMsg.remove();
      alert('Export edilecek içerik yok!');
      return;
    }
    
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    
    allElements.forEach(el => {
      // Element'in canvas içindeki gerçek pozisyonunu al
      const left = parseFloat(el.style.left) || 0;
      const top = parseFloat(el.style.top) || 0;
      const width = parseFloat(el.style.width) || el.offsetWidth || 0;
      const height = parseFloat(el.style.height) || el.offsetHeight || 0;
      
      minX = Math.min(minX, left);
      minY = Math.min(minY, top);
      maxX = Math.max(maxX, left + width);
      maxY = Math.max(maxY, top + height);
    });
    
    // Margin ekle (50px)
    const margin = 50;
    minX -= margin;
    minY -= margin;
    maxX += margin;
    maxY += margin;
    
    const exportWidth = Math.ceil(maxX - minX);
    const exportHeight = Math.ceil(maxY - minY);
    
    // Geçici container oluştur (export için)
    const exportContainer = document.createElement('div');
    exportContainer.style.cssText = `
      position: fixed;
      left: -9999px;
      top: 0;
      width: ${exportWidth}px;
      height: ${exportHeight}px;
      background: #1e1e1e;
      overflow: visible;
    `;
    
    // Canvas'ın içeriğini export container'a kopyala
    const clonedElements = [];
    allElements.forEach(el => {
      const clone = el.cloneNode(true);
      
      // Element'in pozisyonunu ayarla (margin'i hesaba kat)
      const left = (parseFloat(el.style.left) || 0) - minX;
      const top = (parseFloat(el.style.top) || 0) - minY;
      
      clone.style.position = 'absolute';
      clone.style.left = left + 'px';
      clone.style.top = top + 'px';
      clone.style.transform = 'none';
      clone.style.margin = '0';
      
      exportContainer.appendChild(clone);
      clonedElements.push(clone);
    });
    
    document.body.appendChild(exportContainer);
    
    // html2canvas ile render et
    if (!window.html2canvas) {
      throw new Error('html2canvas yüklenemedi');
    }
    
    const canvasImg = await window.html2canvas(exportContainer, {
      backgroundColor: '#1e1e1e',
      scale: 2, // Yüksek kalite
      useCORS: true,
      logging: false,
      allowTaint: true,
      width: exportWidth,
      height: exportHeight
    });
    
    // Geçici container'ı kaldır
    exportContainer.remove();
    
    // PNG olarak indir
    const dataUrl = canvasImg.toDataURL('image/png', 1.0);
    const link = document.createElement('a');
    link.download = `catch-canvas-${Date.now()}.png`;
    link.href = dataUrl;
    link.click();
    
    // Loading'i kaldır
    loadingMsg.remove();
    
    // Başarı mesajı
    const successMsg = document.createElement('div');
    successMsg.textContent = '✅ Canvas başarıyla export edildi!';
    successMsg.style.cssText = loadingMsg.style.cssText;
    document.body.appendChild(successMsg);
    setTimeout(() => successMsg.remove(), 2000);
    
  } catch (error) {
    console.error('Export hatası:', error);
    alert('Export sırasında bir hata oluştu: ' + error.message);
  }
}

// Export butonu
exportBtn.addEventListener('click', () => {
  exportCanvas();
});

// Undo/Redo butonları
undoBtn.addEventListener('click', () => {
  undo();
});

redoBtn.addEventListener('click', () => {
  redo();
});

// Klavye kısayolları
document.addEventListener('keydown', (e) => {
  // Ctrl+Z veya Cmd+Z (Mac için)
  if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
    e.preventDefault();
    undo();
  }
  // Ctrl+Y veya Ctrl+Shift+Z (redo)
  if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.key === 'z' && e.shiftKey))) {
    e.preventDefault();
    redo();
  }
});

// Sayfa yüklendiğinde
window.addEventListener('load', () => {
  updateCanvasTransform();
  checkScreenshot();
  updateUndoRedoButtons();
  
  // Her saniye kontrol et
  setInterval(() => {
    checkScreenshot();
  }, 1000);
  
  // Storage değişikliklerini dinle
  if (chrome.storage && chrome.storage.onChanged) {
    chrome.storage.onChanged.addListener((changes, areaName) => {
      if (areaName === 'local' && changes.screenshot) {
        checkScreenshot();
      }
    });
  }
});

// Orta tuş scroll'u engelle
canvasContainer.addEventListener('mousedown', (e) => {
  if (e.button === 1) {
    e.preventDefault();
  }
});
