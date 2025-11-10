import React, { useState } from 'react';
import { Component } from '../types';

interface PropertyPanelProps {
  component: Component | null;
  onUpdateComponent: (id: string, updates: Partial<Component>) => void;
}

const PropertyPanel: React.FC<PropertyPanelProps> = ({
  component,
  onUpdateComponent,
}) => {
  const [localStyles, setLocalStyles] = useState<React.CSSProperties>({});

  React.useEffect(() => {
    if (component) {
      setLocalStyles(component.style || {});
    }
  }, [component]);

  if (!component) {
    return (
      <div
        style={{
          width: '300px',
          background: 'white',
          borderLeft: '1px solid #e0e0e0',
          padding: '16px',
          color: '#999',
          textAlign: 'center',
        }}
      >
        <div style={{ marginTop: '40px' }}>Bir bileşen seçin</div>
      </div>
    );
  }

  const handleStyleChange = (key: string, value: string) => {
    const newStyles = { ...localStyles, [key]: value };
    setLocalStyles(newStyles);
    onUpdateComponent(component.id, { style: newStyles });
  };

  return (
    <div
      style={{
        width: '300px',
        background: 'white',
        borderLeft: '1px solid #e0e0e0',
        padding: '16px',
        overflowY: 'auto',
      }}
    >
      <h2 style={{ fontSize: '18px', marginBottom: '16px', fontWeight: 'bold' }}>
        ⚙️ Özellikler
      </h2>

      <div style={{ marginBottom: '16px' }}>
        <label style={{ display: 'block', fontSize: '12px', color: '#666', marginBottom: '4px' }}>
          Genişlik
        </label>
        <input
          type="text"
          value={localStyles.width || ''}
          onChange={(e) => handleStyleChange('width', e.target.value)}
          placeholder="auto, 100%, 200px"
          style={{
            width: '100%',
            padding: '8px',
            border: '1px solid #ddd',
            borderRadius: '4px',
            fontSize: '14px',
          }}
        />
      </div>

      <div style={{ marginBottom: '16px' }}>
        <label style={{ display: 'block', fontSize: '12px', color: '#666', marginBottom: '4px' }}>
          Yükseklik
        </label>
        <input
          type="text"
          value={localStyles.height || ''}
          onChange={(e) => handleStyleChange('height', e.target.value)}
          placeholder="auto, 100px"
          style={{
            width: '100%',
            padding: '8px',
            border: '1px solid #ddd',
            borderRadius: '4px',
            fontSize: '14px',
          }}
        />
      </div>

      <div style={{ marginBottom: '16px' }}>
        <label style={{ display: 'block', fontSize: '12px', color: '#666', marginBottom: '4px' }}>
          Padding
        </label>
        <input
          type="text"
          value={localStyles.padding || ''}
          onChange={(e) => handleStyleChange('padding', e.target.value)}
          placeholder="10px, 20px 10px"
          style={{
            width: '100%',
            padding: '8px',
            border: '1px solid #ddd',
            borderRadius: '4px',
            fontSize: '14px',
          }}
        />
      </div>

      <div style={{ marginBottom: '16px' }}>
        <label style={{ display: 'block', fontSize: '12px', color: '#666', marginBottom: '4px' }}>
          Margin
        </label>
        <input
          type="text"
          value={localStyles.margin || ''}
          onChange={(e) => handleStyleChange('margin', e.target.value)}
          placeholder="10px, 20px auto"
          style={{
            width: '100%',
            padding: '8px',
            border: '1px solid #ddd',
            borderRadius: '4px',
            fontSize: '14px',
          }}
        />
      </div>

      <div style={{ marginBottom: '16px' }}>
        <label style={{ display: 'block', fontSize: '12px', color: '#666', marginBottom: '4px' }}>
          Arka Plan Rengi
        </label>
        <input
          type="color"
          value={localStyles.backgroundColor || '#ffffff'}
          onChange={(e) => handleStyleChange('backgroundColor', e.target.value)}
          style={{
            width: '100%',
            height: '40px',
            border: '1px solid #ddd',
            borderRadius: '4px',
            cursor: 'pointer',
          }}
        />
      </div>

      <div style={{ marginBottom: '16px' }}>
        <label style={{ display: 'block', fontSize: '12px', color: '#666', marginBottom: '4px' }}>
          Metin Rengi
        </label>
        <input
          type="color"
          value={localStyles.color || '#000000'}
          onChange={(e) => handleStyleChange('color', e.target.value)}
          style={{
            width: '100%',
            height: '40px',
            border: '1px solid #ddd',
            borderRadius: '4px',
            cursor: 'pointer',
          }}
        />
      </div>

      {component.type === 'text' && (
        <div style={{ marginBottom: '16px' }}>
          <label style={{ display: 'block', fontSize: '12px', color: '#666', marginBottom: '4px' }}>
            Metin İçeriği
          </label>
          <textarea
            value={component.data?.text || ''}
            onChange={(e) =>
              onUpdateComponent(component.id, {
                data: { ...component.data, text: e.target.value },
              })
            }
            style={{
              width: '100%',
              padding: '8px',
              border: '1px solid #ddd',
              borderRadius: '4px',
              fontSize: '14px',
              minHeight: '80px',
              resize: 'vertical',
            }}
          />
        </div>
      )}

      {component.type === 'image' && (
        <div style={{ marginBottom: '16px' }}>
          <label style={{ display: 'block', fontSize: '12px', color: '#666', marginBottom: '4px' }}>
            Resim URL
          </label>
          <input
            type="text"
            value={component.data?.src || ''}
            onChange={(e) =>
              onUpdateComponent(component.id, {
                data: { ...component.data, src: e.target.value },
              })
            }
            placeholder="https://..."
            style={{
              width: '100%',
              padding: '8px',
              border: '1px solid #ddd',
              borderRadius: '4px',
              fontSize: '14px',
            }}
          />
        </div>
      )}

      <div style={{ marginTop: '24px', paddingTop: '16px', borderTop: '1px solid #eee' }}>
        <div style={{ fontSize: '12px', color: '#666', marginBottom: '8px' }}>Bileşen ID:</div>
        <div style={{ fontSize: '11px', color: '#999', fontFamily: 'monospace' }}>
          {component.id}
        </div>
      </div>
    </div>
  );
};

export default PropertyPanel;




