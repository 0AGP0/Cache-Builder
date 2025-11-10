import React, { useEffect, useRef } from 'react';
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Component } from '../types';
import { generateCSSFromElement } from '../utils/parser';

interface CanvasProps {
  components: Component[];
  selectedComponent: Component | null;
  onSelectComponent: (component: Component) => void;
  onDeleteComponent: (id: string) => void;
}

const Canvas: React.FC<CanvasProps> = ({
  components,
  selectedComponent,
  onSelectComponent,
  onDeleteComponent,
}) => {
  return (
    <div style={{ padding: '40px', maxWidth: '1200px', margin: '0 auto' }}>
      <SortableContext items={components.map((c) => c.id)} strategy={verticalListSortingStrategy}>
        {components.length === 0 ? (
          <div
            style={{
              textAlign: 'center',
              padding: '60px 20px',
              color: '#999',
              background: 'white',
              borderRadius: '8px',
              border: '2px dashed #ddd',
            }}
          >
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>🎨</div>
            <div style={{ fontSize: '18px', marginBottom: '8px' }}>Boş Sayfa</div>
            <div style={{ fontSize: '14px' }}>
              Sol panelden bileşen ekleyin veya extension ile div yapıştırın
            </div>
          </div>
        ) : (
          components.map((component) => (
            <ComponentItem
              key={component.id}
              component={component}
              isSelected={selectedComponent?.id === component.id}
              onSelect={() => onSelectComponent(component)}
              onDelete={() => onDeleteComponent(component.id)}
            />
          ))
        )}
      </SortableContext>
    </div>
  );
};

interface ComponentItemProps {
  component: Component;
  isSelected: boolean;
  onSelect: () => void;
  onDelete: () => void;
}

const ComponentItem: React.FC<ComponentItemProps> = ({
  component,
  isSelected,
  onSelect,
  onDelete,
}) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: component.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    marginBottom: '16px',
    position: 'relative' as const,
  };

  // Component için CSS'leri yönet
  const styleIdRef = useRef(`catch-builder-style-${component.id}`);
  const styleId = styleIdRef.current;

  useEffect(() => {
    const cleanupFns: Array<() => void> = [];

    const varsStyleId = `${styleId}-vars`;
    const cssVariables = component.data?.cssVariables;
    if (cssVariables && Object.keys(cssVariables).length > 0) {
      let varsStyleTag = document.getElementById(varsStyleId) as HTMLStyleElement | null;
      if (!varsStyleTag) {
        varsStyleTag = document.createElement('style');
        varsStyleTag.id = varsStyleId;
        document.head.appendChild(varsStyleTag);
      }
      const varsContent = Object.entries(cssVariables)
        .filter(([, value]) => typeof value === 'string' && value.trim() !== '')
        .map(([key, value]) => `  ${key}: ${value};`)
        .join('\n');
      varsStyleTag.textContent = varsContent ? `:root {\n${varsContent}\n}\n` : '';
      cleanupFns.push(() => {
        const tag = document.getElementById(varsStyleId);
        if (tag) {
          tag.remove();
        }
      });
    } else {
      const existingVarsTag = document.getElementById(varsStyleId);
      if (existingVarsTag) {
        existingVarsTag.remove();
      }
    }

    if (component.type === 'element' && component.data) {
      if (!component.data.branchHtml) {
        const css = generateCSSFromElement(component.data);

        let styleTag = document.getElementById(styleId) as HTMLStyleElement | null;
        if (!styleTag) {
          styleTag = document.createElement('style');
          styleTag.id = styleId;
          document.head.appendChild(styleTag);
        }

        styleTag.textContent = css;
        cleanupFns.push(() => {
          const tag = document.getElementById(styleId);
          if (tag) {
            tag.remove();
          }
        });
      } else {
        const existingStyleTag = document.getElementById(styleId);
        if (existingStyleTag) {
          existingStyleTag.remove();
        }
      }
    } else {
      const existingStyleTag = document.getElementById(styleId);
      if (existingStyleTag) {
        existingStyleTag.remove();
      }
    }

    return () => {
      cleanupFns.forEach((fn) => {
        try {
          fn();
        } catch {
          // ignore
        }
      });
    };
  }, [component.data, component.id, styleId]);

  const renderComponent = () => {
    if (component.type === 'element' && component.data?.html) {
      if (component.data.branchHtml) {
        const wrapperStyle: React.CSSProperties = {
          display: 'block',
          position: 'relative',
          outline: isSelected ? '2px solid #2196F3' : 'none',
          outlineOffset: '2px',
          margin: 0,
          ...component.style,
        };

        return (
          <div style={wrapperStyle}>
            <div dangerouslySetInnerHTML={{ __html: component.data.branchHtml }} />
          </div>
        );
      }

      const baseStyle: React.CSSProperties = {
        display: 'block',
        margin: 0,
        ...component.style,
      };

      const wrapperStyle: React.CSSProperties = {
        ...baseStyle,
        outline: isSelected ? '2px solid #2196F3' : 'none',
        outlineOffset: '2px',
        position: baseStyle.position ?? ('relative' as const),
      };
      
      return (
        <div style={wrapperStyle}>
          <div dangerouslySetInnerHTML={{ __html: component.data.html }} />
        </div>
      );
    }

    if (component.type === 'container') {
      return (
        <div
          style={{
            ...component.style,
            outline: isSelected ? '2px solid #2196F3' : '1px dashed #ccc',
            outlineOffset: '2px',
            minHeight: '100px',
            padding: '20px',
          }}
        >
          <div style={{ color: '#999', fontSize: '12px' }}>Container</div>
        </div>
      );
    }

    if (component.type === 'text') {
      return (
        <div
          style={{
            ...component.style,
            outline: isSelected ? '2px solid #2196F3' : 'none',
            outlineOffset: '2px',
            padding: '10px',
          }}
        >
          {component.data?.text || 'Metin'}
        </div>
      );
    }

    if (component.type === 'image') {
      return (
        <img
          src={component.data?.src || 'https://via.placeholder.com/400x300'}
          alt={component.data?.alt || 'Image'}
          style={{
            ...component.style,
            outline: isSelected ? '2px solid #2196F3' : 'none',
            outlineOffset: '2px',
            display: 'block',
            maxWidth: '100%',
          }}
        />
      );
    }

    return <div>Unknown component</div>;
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      onClick={onSelect}
      {...attributes}
      {...listeners}
    >
      {isSelected && (
        <div
          style={{
            position: 'absolute',
            top: '-30px',
            right: '0',
            background: '#2196F3',
            color: 'white',
            padding: '4px 8px',
            borderRadius: '4px',
            fontSize: '12px',
            zIndex: 1000,
            display: 'flex',
            gap: '8px',
            alignItems: 'center',
          }}
        >
          <span>{component.id}</span>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete();
            }}
            style={{
              background: 'rgba(255,255,255,0.3)',
              border: 'none',
              color: 'white',
              cursor: 'pointer',
              padding: '2px 6px',
              borderRadius: '2px',
            }}
          >
            ✕
          </button>
        </div>
      )}
      {renderComponent()}
    </div>
  );
};

export default Canvas;
