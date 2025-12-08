// Builder sayfası için JavaScript

let components = [];
let selectedComponentId = null;

// Yapıştır butonu
const pasteBtn = document.getElementById('pasteBtn');
const canvas = document.getElementById('canvas');

// Kopyalanmış div'i kontrol et ve yapıştır butonunu göster/gizle
// Not: Content script (builder-content.js) bu işi yapıyor, bu sadece fallback
function checkCopiedDiv() {
  if (typeof chrome !== 'undefined' && chrome.storage) {
    // Storage'dan direkt oku
    chrome.storage.local.get(['copiedDiv', 'copiedStyles', 'timestamp'], (result) => {
      if (result.copiedDiv) {
        pasteBtn.style.display = 'block';
      } else {
        pasteBtn.style.display = 'none';
      }
    });
  } else if (typeof chrome !== 'undefined' && chrome.runtime) {
    // Fallback: runtime API kullan
    chrome.runtime.sendMessage({ action: 'checkCopiedDiv' }, (response) => {
      if (response && response.hasCopiedDiv) {
        pasteBtn.style.display = 'block';
      } else {
        pasteBtn.style.display = 'none';
      }
    });
  } else {
    // Chrome API yoksa butonu gizle
    pasteBtn.style.display = 'none';
  }
}

// Content script'ten gelen pasteDiv event'ini dinle
window.addEventListener('pasteDiv', (event) => {
  pasteDiv(event.detail.html, event.detail.styles);
});

// Yapıştır butonuna tıklandığında (fallback - content script yoksa)
pasteBtn.addEventListener('click', () => {
  if (typeof chrome !== 'undefined' && chrome.storage) {
    // Storage'dan direkt oku
    chrome.storage.local.get(['copiedDiv', 'copiedStyles', 'timestamp'], (result) => {
      if (result.copiedDiv) {
        pasteDiv(result.copiedDiv, result.copiedStyles);
        
        // Kopyalanmış div'i temizle
        chrome.storage.local.remove(['copiedDiv', 'copiedStyles', 'timestamp'], () => {
          pasteBtn.style.display = 'none';
        });
      }
    });
  } else if (typeof chrome !== 'undefined' && chrome.runtime) {
    // Fallback: runtime API kullan
    chrome.runtime.sendMessage({ action: 'checkCopiedDiv' }, (response) => {
      if (response && response.hasCopiedDiv) {
        pasteDiv(response.html, response.styles);
        
        // Kopyalanmış div'i temizle
        chrome.runtime.sendMessage({ action: 'clearCopiedDiv' });
        pasteBtn.style.display = 'none';
      }
    });
  }
});

// Div'i canvas'a yapıştır
function pasteDiv(html, styles) {
  // HTML'i parse et
  const tempDiv = document.createElement('div');
  tempDiv.innerHTML = html;
  const element = tempDiv.firstElementChild;
  
  if (!element) return;
  
  // Yeni component oluştur
  const component = {
    id: `comp-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    type: 'div',
    props: {
      html: html,
      styles: styles || {},
      innerHTML: element.innerHTML
    }
  };
  
  components.push(component);
  renderComponents();
  
  // Başarı mesajı
  showNotification('✅ Div başarıyla yapıştırıldı!');
}

// Bileşenleri render et
function renderComponents() {
  // Empty state'i temizle
  const emptyState = canvas.querySelector('.empty-state');
  if (emptyState && components.length > 0) {
    emptyState.remove();
  }
  
  // Mevcut component'leri temizle (sadece builder component'leri)
  const existingComponents = canvas.querySelectorAll('.builder-component');
  existingComponents.forEach(comp => comp.remove());
  
  // Component'leri render et
  components.forEach(component => {
    const div = document.createElement('div');
    div.className = 'builder-component';
    div.dataset.componentId = component.id;
    
    // Stilleri uygula
    if (component.props.styles) {
      Object.assign(div.style, component.props.styles);
    }
    
    // HTML içeriğini ekle
    if (component.props.innerHTML) {
      div.innerHTML = component.props.innerHTML;
    } else if (component.props.html) {
      const temp = document.createElement('div');
      temp.innerHTML = component.props.html;
      div.innerHTML = temp.firstElementChild?.innerHTML || '';
    }
    
    // Seçim için click event
    div.addEventListener('click', (e) => {
      e.stopPropagation();
      selectComponent(component.id);
    });
    
    // Seçili mi kontrol et
    if (component.id === selectedComponentId) {
      div.classList.add('selected');
    }
    
    canvas.appendChild(div);
  });
  
  // Eğer component yoksa empty state göster
  if (components.length === 0) {
    const emptyState = document.createElement('div');
    emptyState.className = 'empty-state';
    emptyState.innerHTML = `
      <p>Bileşen eklemek için sol panelden seçim yapın</p>
      <p class="hint">veya extension ile bir div seçip yapıştırın</p>
    `;
    canvas.appendChild(emptyState);
  }
}

// Component seç
function selectComponent(id) {
  selectedComponentId = id;
  renderComponents();
}

// Bildirim göster
function showNotification(message) {
  const notification = document.createElement('div');
  notification.className = 'notification';
  notification.textContent = message;
  document.body.appendChild(notification);
  
  setTimeout(() => {
    notification.classList.add('show');
  }, 10);
  
  setTimeout(() => {
    notification.classList.remove('show');
    setTimeout(() => {
      notification.remove();
    }, 300);
  }, 2000);
}

// Sayfa yüklendiğinde kopyalanmış div'i kontrol et
window.addEventListener('load', () => {
  checkCopiedDiv();
  
  // Periyodik olarak kontrol et (her 1 saniyede bir)
  setInterval(checkCopiedDiv, 1000);
});

// Canvas'a tıklandığında seçimi temizle
canvas.addEventListener('click', (e) => {
  if (e.target === canvas || e.target.classList.contains('empty-state')) {
    selectedComponentId = null;
    renderComponents();
  }
});

