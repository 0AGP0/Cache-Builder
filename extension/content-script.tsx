export {};

declare global {
  interface Window {
    __catchBuilderContentLoaded?: boolean;
  }
}

type EmbeddedFont = {
  family: string;
  src: string;
  format: string;
};

type SnapshotResult = {
  elementHtml: string;
  branchHtml: string;
  cssChunks: string[];
  fonts: string[];
  images: string[];
  embeddedFonts: EmbeddedFont[];
  branchOriginal: HTMLElement;
};

(() => {
  if (window.__catchBuilderContentLoaded) {
    console.debug('[Catch Builder] Content script already initialized.');
    return;
  }
  window.__catchBuilderContentLoaded = true;

  const STORAGE_KEY = 'catch-builder-copied-element';

  let isSelectionMode = false;
  let selectedElement: HTMLElement | null = null;
  let hoveredElement: HTMLElement | null = null;
  let overlay: HTMLDivElement | null = null;
  let highlighter: HTMLDivElement | null = null;
  let previousBodyCursor = '';
  let previousBodyUserSelect = '';

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message.action === 'getSelectedElement') {
      if (!selectedElement) {
        sendResponse({ success: false, error: 'No element selected' });
        return false;
      }

      extractElementData(selectedElement)
        .then((data) => {
          sendResponse({ success: true, data });
        })
        .catch((error) => {
          console.error('[Catch Builder] extractElementData error:', error);
          sendResponse({ success: false, error: String(error) });
        });
      return true;
    }

    try {
      if (message.action === 'activateSelection') {
        activateSelectionMode();
        sendResponse({ success: true });
      } else if (message.action === 'deactivateSelection') {
        deactivateSelectionMode();
        sendResponse({ success: true });
      } else if (message.action === 'setLocalStorage') {
        notifyBuilder(message.value);
        sendResponse({ success: true });
      } else if (message.action === 'builderDataUpdated') {
        notifyBuilder(message.value);
        sendResponse({ success: true });
      }
    } catch (error) {
      console.error('[Catch Builder] message handling error:', error);
      sendResponse({ success: false, error: String(error) });
    }
    return false;
  });

  function activateSelectionMode() {
    if (isSelectionMode) return;
    isSelectionMode = true;

    previousBodyCursor = document.body.style.cursor;
    previousBodyUserSelect = document.body.style.userSelect;
    document.body.style.cursor = 'crosshair';
    document.body.style.userSelect = 'none';

    ensureOverlay();
    ensureHighlighter();

    document.addEventListener('mousemove', handleMouseMove, true);
    document.addEventListener('click', handleClick, true);
    document.addEventListener('keydown', handleKeyDown, true);
  }

  function deactivateSelectionMode() {
    if (!isSelectionMode) return;
    isSelectionMode = false;

    document.body.style.cursor = previousBodyCursor;
    document.body.style.userSelect = previousBodyUserSelect;
    previousBodyCursor = '';
    previousBodyUserSelect = '';

    document.removeEventListener('mousemove', handleMouseMove, true);
    document.removeEventListener('click', handleClick, true);
    document.removeEventListener('keydown', handleKeyDown, true);

    clearHighlight();
    removeOverlay();
  }

  function ensureOverlay() {
    if (overlay) return;
    overlay = document.createElement('div');
    overlay.style.position = 'fixed';
    overlay.style.left = '0';
    overlay.style.top = '0';
    overlay.style.width = '100vw';
    overlay.style.height = '100vh';
    overlay.style.pointerEvents = 'none';
    overlay.style.zIndex = '2147483647';
    document.body.appendChild(overlay);
  }

  function removeOverlay() {
    if (overlay) {
      overlay.remove();
      overlay = null;
    }
    if (highlighter) {
      highlighter.remove();
      highlighter = null;
    }
  }

  function ensureHighlighter() {
    if (!overlay) ensureOverlay();
    if (highlighter) return;
    highlighter = document.createElement('div');
    highlighter.style.position = 'fixed';
    highlighter.style.border = '2px dashed rgba(33, 150, 243, 0.9)';
    highlighter.style.background = 'rgba(33, 150, 243, 0.15)';
    highlighter.style.pointerEvents = 'none';
    highlighter.style.zIndex = '2147483647';
    highlighter.style.left = '0';
    highlighter.style.top = '0';
    highlighter.style.width = '0';
    highlighter.style.height = '0';
    overlay?.appendChild(highlighter);
  }

  function updateHighlight(target: HTMLElement) {
    if (!highlighter) return;
    const rect = target.getBoundingClientRect();
    highlighter.style.left = `${rect.left}px`;
    highlighter.style.top = `${rect.top}px`;
    highlighter.style.width = `${rect.width}px`;
    highlighter.style.height = `${rect.height}px`;
  }

  function clearHighlight() {
    hoveredElement = null;
    if (highlighter) {
      highlighter.style.width = '0';
      highlighter.style.height = '0';
    }
  }

  function handleMouseMove(event: MouseEvent) {
    if (!isSelectionMode) return;
    const target = event.target;
    if (!target || !(target instanceof HTMLElement)) return;
    if (target === document.body || target === document.documentElement) {
      clearHighlight();
      return;
    }
    hoveredElement = target;
    updateHighlight(target);
  }

  function handleClick(event: MouseEvent) {
    if (!isSelectionMode) return;
    event.preventDefault();
    event.stopPropagation();

    const target = event.target;
    if (!target || !(target instanceof HTMLElement)) return;

    selectedElement = target;
    deactivateSelectionMode();

    extractElementData(target)
      .then((data) => {
        notifyBuilder(data);
      })
      .catch((error) => {
        console.error('[Catch Builder] extractElementData error:', error);
      });
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      event.preventDefault();
      deactivateSelectionMode();
    }
  }

  async function extractElementData(element: HTMLElement) {
    const snapshot = await createSnapshot(element);

    return {
      html: snapshot.elementHtml,
      branchHtml: snapshot.branchHtml,
      computedStyles: {},
      inlineStyles: element.getAttribute('style') || '',
      classes: Array.from(element.classList),
      id: element.id || '',
      matchedStyles: snapshot.cssChunks,
      images: snapshot.images,
      fonts: snapshot.fonts,
      embeddedFonts: snapshot.embeddedFonts,
      boundingBox: getBoundingBox(element),
      branchBounding: getBoundingBox(snapshot.branchOriginal),
      url: window.location.href,
      timestamp: new Date().toISOString(),
      cssVariables: undefined,
    };
  }

  async function createSnapshot(element: HTMLElement): Promise<SnapshotResult> {
    const { elementClone, branchClone, branchOriginal } = buildBranch(element);
    const images = await inlineDomAssets(branchClone);
    const styles = await collectStylesheets();
    const processedCss = await inlineFontsInCss(styles.cssText);
    const cssChunks: string[] = [];
    if (processedCss.cssText && processedCss.cssText.trim()) {
      cssChunks.push(processedCss.cssText.trim());
    } else if (styles.cssText && styles.cssText.trim()) {
      cssChunks.push(styles.cssText.trim());
    }

    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.left = '-100000px';
    iframe.style.top = '-100000px';
    iframe.style.width = '2000px';
    iframe.style.height = '2000px';
    iframe.style.opacity = '0';
    iframe.setAttribute('sandbox', 'allow-scripts allow-same-origin');
    document.body.appendChild(iframe);

    const iframeDoc = iframe.contentDocument;
    if (!iframeDoc) {
      iframe.remove();
      throw new Error('Snapshot iframe could not be created.');
    }

    iframeDoc.open();
    iframeDoc.write('<!DOCTYPE html><html><head></head><body></body></html>');
    iframeDoc.close();

    if (styles.externalLinks.length > 0) {
      styles.externalLinks.forEach((href) => {
        const link = iframeDoc.createElement('link');
        link.rel = 'stylesheet';
        link.href = href;
        iframeDoc.head.appendChild(link);
      });
    }

    cssChunks.forEach((chunk) => {
      if (!chunk.trim()) return;
      const styleTag = iframeDoc.createElement('style');
      styleTag.textContent = chunk;
      iframeDoc.head.appendChild(styleTag);
    });

    const iframeBranchRoot = branchClone.cloneNode(true) as HTMLElement;
    iframeDoc.body.appendChild(iframeBranchRoot);

    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => resolve());
    });

    const inlineBranchRoot = cloneWithInlineStyles(iframeBranchRoot, iframeDoc);
    const inlineSelected = inlineBranchRoot.querySelector('[data-catch-selected-element="true"]') as HTMLElement | null;
    inlineBranchRoot.querySelectorAll('[data-catch-selected-element]').forEach((node) => {
      node.removeAttribute('data-catch-selected-element');
    });

    iframe.remove();

    elementClone.removeAttribute('data-catch-selected-element');

    return {
      elementHtml: inlineSelected ? inlineSelected.outerHTML : elementClone.outerHTML,
      branchHtml: inlineBranchRoot.outerHTML,
      cssChunks,
      fonts: Array.from(new Set([...styles.externalLinks, ...processedCss.fontUrls])),
      images,
      embeddedFonts: [],
      branchOriginal,
    };
  }

  function buildBranch(element: HTMLElement) {
    const elementClone = element.cloneNode(true) as HTMLElement;
    elementClone.setAttribute('data-catch-selected-element', 'true');
    let branchClone: HTMLElement = elementClone;
    let currentOriginal: HTMLElement | null = element;
    let topOriginal: HTMLElement = element;

    while (
      currentOriginal &&
      currentOriginal.parentElement &&
      currentOriginal.parentElement instanceof HTMLElement &&
      currentOriginal.parentElement !== document.body &&
      currentOriginal.parentElement !== document.documentElement
    ) {
      const parentOriginal = currentOriginal.parentElement;
      const parentClone = parentOriginal.cloneNode(false) as HTMLElement;
      parentClone.appendChild(branchClone);
      branchClone = parentClone;
      currentOriginal = parentOriginal;
      topOriginal = parentOriginal;
    }

    return {
      elementClone,
      branchClone,
      branchOriginal: topOriginal,
    };
  }

  async function inlineDomAssets(root: Element): Promise<string[]> {
    const images = new Set<string>();
    const elements = [root, ...Array.from(root.querySelectorAll('*'))];

    for (const el of elements) {
      if (el instanceof HTMLImageElement) {
        if (el.src) {
          const abs = makeAbsoluteUrl(el.src);
          el.src = abs;
          images.add(abs);
        }
        if (el.srcset) {
          const descriptors = el.srcset
            .split(',')
            .map((entry) => {
              const [urlPart, descriptor] = entry.trim().split(/\s+/, 2);
              if (!urlPart) return '';
              const absolute = makeAbsoluteUrl(urlPart);
              images.add(absolute);
              return descriptor ? `${absolute} ${descriptor}` : absolute;
            })
            .filter(Boolean);
          el.srcset = descriptors.join(', ');
        }
      } else if (el instanceof HTMLSourceElement) {
        if (el.src) {
          const abs = makeAbsoluteUrl(el.src);
          el.src = abs;
          images.add(abs);
        }
        if (el.srcset) {
          const descriptors = el.srcset
            .split(',')
            .map((entry) => {
              const [urlPart, descriptor] = entry.trim().split(/\s+/, 2);
              if (!urlPart) return '';
              const absolute = makeAbsoluteUrl(urlPart);
              images.add(absolute);
              return descriptor ? `${absolute} ${descriptor}` : absolute;
            })
            .filter(Boolean);
          el.srcset = descriptors.join(', ');
        }
      } else if (el instanceof HTMLVideoElement || el instanceof HTMLAudioElement) {
        if (el.src) {
          el.src = makeAbsoluteUrl(el.src);
        }
      } else if (el instanceof HTMLLinkElement && el.rel === 'stylesheet' && el.href) {
        el.href = makeAbsoluteUrl(el.href);
      } else if (el instanceof HTMLAnchorElement && el.href) {
        el.href = makeAbsoluteUrl(el.href);
      } else if (el instanceof SVGImageElement) {
        const href = el.getAttribute('href') || el.getAttribute('xlink:href');
        if (href) {
          const abs = makeAbsoluteUrl(href);
          el.setAttribute('href', abs);
          el.setAttribute('xlink:href', abs);
          images.add(abs);
        }
      }

      if (el instanceof Element) {
        const styleAttr = el.getAttribute('style');
        if (styleAttr && styleAttr.includes('url(')) {
          el.setAttribute('style', rewriteCssUrls(styleAttr, window.location.href));
        }
      }
    }

    return Array.from(images);
  }

  async function collectStylesheets(): Promise<{ cssText: string; externalLinks: string[] }> {
    const cssChunks: string[] = [];
    const externalLinks: string[] = [];
    const processed = new Set<string>();

    const styleSheets = Array.from(document.styleSheets);
    for (const sheet of styleSheets) {
      const baseHref = sheet.href || window.location.href;
      try {
        const rules = sheet.cssRules;
        if (!rules) continue;
        const chunk = Array.from(rules)
          .map((rule) => rule.cssText)
          .join('\n');
        cssChunks.push(rewriteCssUrls(chunk, baseHref));
      } catch (error) {
        if (sheet.href && !processed.has(sheet.href)) {
          processed.add(sheet.href);
          try {
            const response = await fetch(sheet.href);
            if (response.ok) {
              const text = await response.text();
              cssChunks.push(rewriteCssUrls(text, sheet.href));
            } else {
              externalLinks.push(sheet.href);
            }
          } catch (err) {
            externalLinks.push(sheet.href);
          }
        }
      }
    }

    return {
      cssText: cssChunks.join('\n\n'),
      externalLinks,
    };
  }

  async function inlineFontsInCss(cssText: string): Promise<{ cssText: string; fontUrls: string[] }> {
    if (!cssText.trim()) {
      return { cssText, fontUrls: [] };
    }

    const fontExtensions = ['.woff2', '.woff', '.ttf', '.otf', '.eot'];
    const urlRegex = /url\(([^)]+)\)/gi;
    const replacements = new Map<string, string>();
    const fontUrls: string[] = [];

    const matches = Array.from(cssText.matchAll(urlRegex));
    for (const match of matches) {
      const raw = match[1];
      const cleaned = raw.trim().replace(/^['"]|['"]$/g, '');
      if (!cleaned || cleaned.startsWith('data:') || cleaned.startsWith('blob:') || cleaned.startsWith('#')) {
        continue;
      }

      const absolute = makeAbsoluteUrl(cleaned);
      if (!fontExtensions.some((ext) => absolute.toLowerCase().includes(ext))) {
        continue;
      }

      if (replacements.has(cleaned)) {
        continue;
      }

      fontUrls.push(absolute);
      try {
        const dataUrl = await fetchAsDataUrl(absolute);
        if (dataUrl) {
          replacements.set(cleaned, dataUrl);
        }
      } catch (error) {
        console.warn('[Catch Builder] Font inline failed:', absolute, error);
      }
    }

    let processedCss = cssText;
    replacements.forEach((value, key) => {
      const escaped = key.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&');
      const pattern = new RegExp(`url\\((["']?)${escaped}\\1\\)`, 'g');
      processedCss = processedCss.replace(pattern, `url("${value}")`);
    });

    return { cssText: processedCss, fontUrls };
  }

  function cloneWithInlineStyles(sourceRoot: HTMLElement, doc: Document): HTMLElement {
    const cloneRoot = sourceRoot.cloneNode(true) as HTMLElement;
    const sourceElements: Element[] = [sourceRoot, ...Array.from(sourceRoot.querySelectorAll('*'))];
    const cloneElements: Element[] = [cloneRoot, ...Array.from(cloneRoot.querySelectorAll('*'))];
    const view = doc.defaultView || window;

    sourceElements.forEach((sourceEl, index) => {
      const cloneEl = cloneElements[index];
      if (!cloneEl) return;
      if (!(cloneEl instanceof HTMLElement || cloneEl instanceof SVGElement)) {
        return;
      }

      const computed = view.getComputedStyle(sourceEl as Element);
      const parts: string[] = [];
      for (let i = 0; i < computed.length; i++) {
        const prop = computed[i];
        if (prop.startsWith('margin')) continue;
        const value = computed.getPropertyValue(prop);
        if (!value || value === 'initial') continue;
        parts.push(`${prop}: ${value};`);
      }
      if (parts.length > 0) {
        cloneEl.setAttribute('style', parts.join(' '));
      } else {
        cloneEl.removeAttribute('style');
      }

      if (cloneEl instanceof HTMLElement) {
        applyPseudoElement(sourceEl as HTMLElement, cloneEl, 'before', view);
        applyPseudoElement(sourceEl as HTMLElement, cloneEl, 'after', view);
      }
    });

    return cloneRoot;
  }

  function applyPseudoElement(
    sourceEl: HTMLElement,
    cloneEl: HTMLElement,
    position: 'before' | 'after',
    view: Window
  ) {
    let computed: CSSStyleDeclaration;
    try {
      computed = view.getComputedStyle(sourceEl, position === 'before' ? '::before' : '::after');
    } catch {
      return;
    }

    const content = computed.getPropertyValue('content');
    if (!content || content === 'none' || content === 'normal') {
      return;
    }

    const pseudoNode = createPseudoNode(computed, content);
    if (!pseudoNode) return;

    if (position === 'before') {
      cloneEl.insertBefore(pseudoNode, cloneEl.firstChild);
    } else {
      cloneEl.appendChild(pseudoNode);
    }
  }

  function createPseudoNode(computed: CSSStyleDeclaration, content: string): HTMLElement | null {
    const isUrlContent = /url\(["']?[^"')]+["']?\)/.test(content);
    const decodedContent = decodeCssContent(content);

    if (!decodedContent && !isUrlContent) {
      return null;
    }

    const node = isUrlContent ? document.createElement('img') : document.createElement('span');
    node.setAttribute('data-catch-pseudo', 'true');
    node.setAttribute('aria-hidden', 'true');

    const styleParts: string[] = [];
    for (let i = 0; i < computed.length; i++) {
      const prop = computed[i];
      if (prop === 'content' || prop.startsWith('margin')) continue;
      const value = computed.getPropertyValue(prop);
      const priority = computed.getPropertyPriority(prop);
      if (value && value !== 'initial') {
        styleParts.push(`${prop}: ${value}${priority ? ' !important' : ''};`);
      }
    }
    if (styleParts.length > 0) {
      node.setAttribute('style', styleParts.join(' '));
    }

    if (isUrlContent) {
      const urlMatch = content.match(/url\(["']?([^"')]+)["']?\)/);
      if (urlMatch && urlMatch[1]) {
        try {
          (node as HTMLImageElement).src = makeAbsoluteUrl(urlMatch[1]);
        } catch {
          (node as HTMLImageElement).src = urlMatch[1];
        }
      } else {
        return null;
      }
    } else {
      node.textContent = decodedContent;
    }

    return node;
  }

  function decodeCssContent(value: string): string {
    let unquoted = value.replace(/^['"]|['"]$/g, '');
    if (!unquoted) return '';

    unquoted = unquoted
      .replace(/\\([0-9a-fA-F]{1,6})\s?/g, (_, hex) => {
        try {
          return String.fromCodePoint(parseInt(hex, 16));
        } catch {
          return '';
        }
      })
      .replace(/\\a/gi, '\n')
      .replace(/\\n/gi, '\n')
      .replace(/\\t/gi, '\t')
      .replace(/\\r/gi, '\r')
      .replace(/\\\\/g, '\\');

    return unquoted;
  }

  function rewriteCssUrls(value: string, base: string): string {
    return value.replace(/url\(([^)]+)\)/gi, (match, raw) => {
      const cleaned = raw.trim().replace(/^['"]|['"]$/g, '');
      if (!cleaned || cleaned.startsWith('data:') || cleaned.startsWith('blob:') || cleaned.startsWith('#')) {
        return `url(${cleaned})`;
      }
      const absolute = makeAbsoluteUrl(cleaned, base);
      return `url("${absolute}")`;
    });
  }

  async function fetchAsDataUrl(url: string): Promise<string | null> {
    try {
      const response = await fetch(url, { mode: 'cors', credentials: 'omit' });
      if (!response.ok) {
        return null;
      }
      const blob = await response.blob();
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(blob);
      });
      return dataUrl;
    } catch (error) {
      console.warn('[Catch Builder] fetchAsDataUrl failed:', url, error);
      return null;
    }
  }

  function getBoundingBox(element: HTMLElement | null | undefined) {
    if (!element) {
      return { width: 0, height: 0 };
    }
    const rect = element.getBoundingClientRect();
    return {
      width: Math.max(1, Math.ceil(rect.width)),
      height: Math.max(1, Math.ceil(rect.height)),
    };
  }

  function makeAbsoluteUrl(url: string, baseUrl?: string): string {
    try {
      return new URL(url, baseUrl || window.location.href).href;
    } catch {
      return url;
    }
  }

  function notifyBuilder(value: any) {
    if (typeof value === 'undefined') return;

    window.postMessage(
      {
        type: 'catch-builder-element-copied',
        data: value,
      },
      '*'
    );

    try {
      const customEvent = new CustomEvent('catch-builder-element-copied', {
        detail: value,
      });
      window.dispatchEvent(customEvent);
    } catch (eventError) {
      console.debug('[Catch Builder] CustomEvent dispatch failed:', eventError);
    }

    chrome.storage.local.set({ [STORAGE_KEY]: value });
  }

  console.log('Catch Builder Content Script (snapshot mode) loaded');

  window.addEventListener('message', (event: MessageEvent) => {
    if (event.source !== window || !event.data) return;

    if (event.data.type === 'catch-builder-request-latest') {
      chrome.storage.local.get([STORAGE_KEY], (result) => {
        const lastError = chrome.runtime.lastError;
        if (lastError) {
          console.warn('[Catch Builder] Storage get error:', lastError.message);
          return;
        }

        const storedElement = result[STORAGE_KEY];
        if (storedElement) {
          notifyBuilder(storedElement);
        }
      });
    } else if (event.data.type === 'catch-builder-clear-stored') {
      chrome.storage.local.remove([STORAGE_KEY]);
    }
  });

  chrome.storage.local.get([STORAGE_KEY], (result) => {
    const lastError = chrome.runtime.lastError;
    if (lastError) {
      console.warn('[Catch Builder] Storage init read error:', lastError.message);
      return;
    }

    const storedElement = result[STORAGE_KEY];
    if (storedElement) {
      notifyBuilder(storedElement);
    }
  });
})();

