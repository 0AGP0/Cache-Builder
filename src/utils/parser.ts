import { ElementData, Component } from '../types';

export function parseElementToComponent(elementData: ElementData): Component {
  // HTML'i parse et ve component'e dönüştür
  const tempDiv = document.createElement('div');
  tempDiv.innerHTML = elementData.html;
  const element = tempDiv.firstElementChild as HTMLElement;

  // Style objesi oluştur
  const style: React.CSSProperties = {};

  const shouldApplyComputedToStyle = !elementData.branchHtml;

  if (shouldApplyComputedToStyle) {
    // Computed styles'den önemli olanları al
    if (elementData.computedStyles) {
      Object.entries(elementData.computedStyles).forEach(([key, value]) => {
        if (key.startsWith('--')) return;
        if (key.startsWith('margin')) return;
        // CSS property'leri React style formatına çevir
        const reactKey = key.replace(/-([a-z])/g, (g) => g[1].toUpperCase());
        (style as any)[reactKey] = value;
      });
    }

    // Inline styles'ı parse et
    if (elementData.inlineStyles) {
      const inlineStyles = elementData.inlineStyles.split(';').filter(s => s.trim());
      inlineStyles.forEach((styleStr) => {
        const [key, value] = styleStr.split(':').map(s => s.trim());
        if (key && value && !key.startsWith('--') && !key.startsWith('margin')) {
          const reactKey = key.replace(/-([a-z])/g, (g) => g[1].toUpperCase());
          (style as any)[reactKey] = value;
        }
      });
    }
  }

  if (elementData.boundingBox) {
    const { width, height } = elementData.boundingBox;
    if (width && !style.width) {
      style.width = `${width}px`;
    }
    if (height && !style.height) {
      style.height = `${height}px`;
    }
  }

  const tempSvgWrapper = document.createElement('div');
  tempSvgWrapper.innerHTML = elementData.html;
  const svgElement = tempSvgWrapper.firstElementChild as SVGElement | null;

  if (svgElement && svgElement.tagName.toLowerCase() === 'svg') {
    const viewBox = svgElement.getAttribute('viewBox');
    if (viewBox) {
      const parts = viewBox.split(/\s+/).map(Number);
      if (parts.length === 4) {
        const [, , vbWidth, vbHeight] = parts;
        if (!style.width && vbWidth) {
          style.width = `${vbWidth}px`;
        }
        if (!style.height && vbHeight) {
          style.height = `${vbHeight}px`;
        }
      }
    }

    const computedWidth = elementData.computedStyles?.width;
    const computedHeight = elementData.computedStyles?.height;
    if (computedWidth && computedWidth !== 'auto') {
      style.width = computedWidth;
      if (!svgElement.hasAttribute('width')) {
        const numericWidth = parseFloat(computedWidth);
        if (!Number.isNaN(numericWidth) && Number.isFinite(numericWidth)) {
          svgElement.setAttribute('width', `${numericWidth}`);
        }
      }
    } else if (!style.width && svgElement.hasAttribute('width')) {
      style.width = svgElement.getAttribute('width') || undefined;
    }

    if (computedHeight && computedHeight !== 'auto') {
      style.height = computedHeight;
      if (!svgElement.hasAttribute('height')) {
        const numericHeight = parseFloat(computedHeight);
        if (!Number.isNaN(numericHeight) && Number.isFinite(numericHeight)) {
          svgElement.setAttribute('height', `${numericHeight}`);
        }
      }
    } else if (!style.height && svgElement.hasAttribute('height')) {
      style.height = svgElement.getAttribute('height') || undefined;
    }

    try {
      const svgGraphics = svgElement as unknown as SVGGraphicsElement;
      if (svgGraphics && typeof svgGraphics.getBBox === 'function') {
        const bbox = svgGraphics.getBBox();
        if (bbox && Number.isFinite(bbox.width) && bbox.width > 0) {
          style.width = `${bbox.width}px`;
          svgElement.setAttribute('width', `${bbox.width}`);
        }
        if (bbox && Number.isFinite(bbox.height) && bbox.height > 0) {
          style.height = `${bbox.height}px`;
          svgElement.setAttribute('height', `${bbox.height}`);
        }
      }
    } catch (error) {
      // getBBox might throw if SVG isn't renderable; ignore
    }

    const computedFill = elementData.computedStyles?.fill;
    if (computedFill && computedFill !== 'none') {
      svgElement.setAttribute('fill', computedFill);
    }

    const computedStroke = elementData.computedStyles?.stroke;
    if (computedStroke && computedStroke !== 'none') {
      svgElement.setAttribute('stroke', computedStroke);
    }

    Array.from(svgElement.querySelectorAll('[fill="currentColor"], [fill*="var("]')).forEach((el) => {
      if (computedFill && computedFill !== 'none') {
        el.setAttribute('fill', computedFill);
      }
    });

    Array.from(svgElement.querySelectorAll('[stroke="currentColor"], [stroke*="var("]')).forEach((el) => {
      if (computedStroke && computedStroke !== 'none') {
        el.setAttribute('stroke', computedStroke);
      }
    });

    elementData.html = svgElement.outerHTML;
  }

  return {
    id: `component-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    type: 'element',
    data: elementData,
    style,
    children: extractChildren(element),
  };
}

function extractChildren(element: HTMLElement | null): Component[] | undefined {
  if (!element || !element.children.length) return undefined;

  const children: Component[] = [];
  Array.from(element.children).forEach((child) => {
    const childData: ElementData = {
      html: child.outerHTML,
      computedStyles: {},
      inlineStyles: child.getAttribute('style') || '',
      classes: Array.from(child.classList),
      id: child.id || '',
      matchedStyles: [],
      images: [],
      fonts: [],
      url: window.location.href,
      timestamp: new Date().toISOString(),
    };

    children.push({
      id: `component-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      type: 'element',
      data: childData,
    });
  });

  return children.length > 0 ? children : undefined;
}

export function generateCSSFromElement(elementData: ElementData): string {
  let css = '';

  if (elementData.cssVariables) {
    const entries = Object.entries(elementData.cssVariables).filter(([, value]) => typeof value === 'string' && value.trim() !== '');
    if (entries.length > 0) {
      css += ':root {\n';
      entries.forEach(([key, value]) => {
        css += `  ${key}: ${value};\n`;
      });
      css += '}\n\n';
    }
  }

  if (elementData.embeddedFonts && elementData.embeddedFonts.length > 0) {
    const uniqueFonts = new Map<string, string>();
    elementData.embeddedFonts.forEach((font) => {
      if (!font.family || !font.src) return;
      const key = `${font.family}-${font.src}`;
      if (uniqueFonts.has(key)) return;
      uniqueFonts.set(key, font.src);
      css += `@font-face {\n`;
      css += `  font-family: '${font.family}';\n`;
      css += `  src: url('${font.src}') format('${font.format || 'woff2'}');\n`;
      css += `  font-style: normal;\n`;
      css += `  font-weight: normal;\n`;
      css += `  font-display: swap;\n`;
      css += `}\n\n`;
    });
  }
  
  // External stylesheet link'lerini ekle
  if (elementData.fonts && elementData.fonts.length > 0) {
    elementData.fonts.forEach((fontUrl) => {
      if (fontUrl.endsWith('.css') || fontUrl.includes('stylesheet')) {
        css += `@import url('${fontUrl}');\n`;
      }
    });
    css += '\n';
  }
  
  // Matched styles'ları ekle (CSS kuralları)
  if (elementData.matchedStyles && elementData.matchedStyles.length > 0) {
    // Duplicate'leri temizle
    const uniqueStyles = Array.from(new Set(elementData.matchedStyles));
    css += uniqueStyles.join('\n\n');
    css += '\n\n';
  }

  // ID selector için CSS
  if (elementData.id) {
    css += `#${elementData.id} {\n`;
    if (elementData.computedStyles) {
      Object.entries(elementData.computedStyles).forEach(([key, value]) => {
        if (value && value !== 'auto' && value !== 'none' && value !== 'normal' && value !== '0px') {
          css += `  ${key}: ${value} !important;\n`;
        }
      });
    }
    css += '}\n\n';
  }

  // Class-based styles
  if (elementData.classes && elementData.classes.length > 0) {
    elementData.classes.forEach((className) => {
      css += `.${className} {\n`;
      if (elementData.computedStyles) {
        // Class için computed styles'den önemli olanları ekle
        Object.entries(elementData.computedStyles).forEach(([key, value]) => {
          if (value && value !== 'auto' && value !== 'none' && value !== 'normal' && value !== '0px') {
            css += `  ${key}: ${value} !important;\n`;
          }
        });
      }
      css += '}\n\n';
    });
  }

  // Inline styles'ı CSS'e çevir
  if (elementData.inlineStyles) {
    const inlineStyles = elementData.inlineStyles.split(';').filter(s => s.trim());
    if (inlineStyles.length > 0) {
      const selector = elementData.id 
        ? `#${elementData.id}` 
        : elementData.classes && elementData.classes.length > 0
        ? `.${elementData.classes[0]}`
        : 'div';
      css += `${selector} {\n`;
      inlineStyles.forEach((styleStr) => {
        const [key, value] = styleStr.split(':').map(s => s.trim());
        if (key && value) {
          css += `  ${key}: ${value} !important;\n`;
        }
      });
      css += '}\n';
    }
  }

  return css;
}
