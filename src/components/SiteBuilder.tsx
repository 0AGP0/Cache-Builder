import React, { useState, useEffect } from 'react';
import { DndContext, DragOverlay, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { arrayMove, sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { Component, ElementData } from '../types';
import ComponentPanel from './ComponentPanel';
import Canvas from './Canvas';
import PropertyPanel from './PropertyPanel';
import { parseElementToComponent, generateCSSFromElement } from '../utils/parser';

interface SiteBuilderProps {
  initialElement?: ElementData | null;
}

const SiteBuilder: React.FC<SiteBuilderProps> = ({ initialElement }) => {
  const [components, setComponents] = useState<Component[]>([]);
  const [selectedComponent, setSelectedComponent] = useState<Component | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [copiedElement, setCopiedElement] = useState<ElementData | null>(initialElement || null);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  useEffect(() => {
    if (initialElement) {
      setCopiedElement(initialElement);
    }
  }, [initialElement]);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data && event.data.type === 'catch-builder-element-copied' && event.data.data) {
        setCopiedElement(event.data.data as ElementData);
      }
    };

    window.addEventListener('message', handleMessage);
    return () => {
      window.removeEventListener('message', handleMessage);
    };
  }, []);

  const handlePasteElement = () => {
    if (copiedElement) {
      const newComponent = parseElementToComponent(copiedElement);
      setComponents([...components, newComponent]);
      setSelectedComponent(newComponent);
    }
  };

  const handleDragStart = (event: any) => {
    setActiveId(event.active.id);
  };

  const handleDragEnd = (event: any) => {
    const { active, over } = event;
    
    if (over && active.id !== over.id) {
      setComponents((items) => {
        const oldIndex = items.findIndex((item) => item.id === active.id);
        const newIndex = items.findIndex((item) => item.id === over.id);
        return arrayMove(items, oldIndex, newIndex);
      });
    }
    
    setActiveId(null);
  };

  const handleAddComponent = (component: Component) => {
    setComponents([...components, component]);
  };

  const handleDeleteComponent = (id: string) => {
    setComponents(components.filter((c) => c.id !== id));
    if (selectedComponent?.id === id) {
      setSelectedComponent(null);
    }
  };

  const handleUpdateComponent = (id: string, updates: Partial<Component>) => {
    setComponents(
      components.map((c) => (c.id === id ? { ...c, ...updates } : c))
    );
    if (selectedComponent?.id === id) {
      setSelectedComponent({ ...selectedComponent, ...updates });
    }
  };

  const handleSavePage = () => {
    const page = {
      id: `page-${Date.now()}`,
      name: `Sayfa ${new Date().toLocaleDateString('tr-TR')}`,
      components,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    try {
      const json = JSON.stringify(page, null, 2);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `${page.id}.json`;
      anchor.click();
      URL.revokeObjectURL(url);
      alert('Sayfa JSON olarak indirildi.');
    } catch (error) {
      console.error('Sayfa kaydetme hatası:', error);
      alert('Sayfayı kaydederken bir hata oluştu.');
    }
  };

  const handleExportHTML = () => {
    const html = generateHTML(components);
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'page.html';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>
      {/* Sol Panel - Component Library */}
      <ComponentPanel
        onAddComponent={handleAddComponent}
        onPasteElement={handlePasteElement}
        hasCopiedElement={!!copiedElement}
      />

      {/* Orta - Canvas */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <div style={{ padding: '16px', background: 'white', borderBottom: '1px solid #e0e0e0', display: 'flex', gap: '8px' }}>
          <button
            onClick={handleSavePage}
            style={{
              padding: '8px 16px',
              background: '#4CAF50',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
            }}
          >
            💾 Kaydet
          </button>
          <button
            onClick={handleExportHTML}
            style={{
              padding: '8px 16px',
              background: '#2196F3',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
            }}
          >
            📥 HTML Olarak İndir
          </button>
        </div>
        
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          <div style={{ flex: 1, overflow: 'auto', background: '#f5f5f5' }}>
            <Canvas
              components={components}
              selectedComponent={selectedComponent}
              onSelectComponent={setSelectedComponent}
              onDeleteComponent={handleDeleteComponent}
            />
          </div>
          <DragOverlay>
            {activeId ? (
              <div style={{ opacity: 0.5 }}>
                {/* Drag preview */}
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>
      </div>

      {/* Sağ Panel - Properties */}
      <PropertyPanel
        component={selectedComponent}
        onUpdateComponent={handleUpdateComponent}
      />
    </div>
  );
};

function generateHTML(components: Component[]): string {
  const globalCssVariables = new Map<string, string>();

  components.forEach((comp) => {
    if (comp.data?.cssVariables) {
      Object.entries(comp.data.cssVariables).forEach(([key, value]) => {
        if (typeof value === 'string' && !globalCssVariables.has(key)) {
          globalCssVariables.set(key, value);
        }
      });
    }
  });

  const variableEntries: Array<[string, string]> = Array.from(globalCssVariables.entries()).filter(
    (entry): entry is [string, string] => {
      const [, value] = entry;
      return typeof value === 'string' && value.trim() !== '';
    }
  );

  const cssVariablesBlock =
    variableEntries.length > 0
      ? `    :root {\n${variableEntries
          .map(([key, value]) => `      ${key}: ${value};`)
          .join('\n')}\n    }\n`
      : '';

  const collectedCss = new Set<string>();
  components.forEach((comp) => {
    if (comp.data) {
      const css = generateCSSFromElement(comp.data);
      if (css && css.trim()) {
        collectedCss.add(css.trim());
      }
    }
  });
  const componentCssBlock = Array.from(collectedCss)
    .map((css) => css)
    .join('\n\n');

  const componentHTML = components.map((comp) => {
    if (comp.data?.branchHtml) {
      const escapeAttribute = (value: string) =>
        value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      const escapedHtml = escapeAttribute(comp.data.branchHtml);
      return `<div>${escapedHtml}</div>`;
    }

    if (comp.data?.html) {
      return comp.data.html;
    }
    return `<div>${comp.id}</div>`;
  }).join('\n');

  return `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Catch Builder Page</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; }
${cssVariablesBlock}
${componentCssBlock}
  </style>
</head>
<body>
  ${componentHTML}
</body>
</html>`;
}

export default SiteBuilder;


