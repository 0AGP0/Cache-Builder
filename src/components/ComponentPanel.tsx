import React from 'react';
import { Component } from '../types';

interface ComponentPanelProps {
  onAddComponent: (component: Component) => void;
  onPasteElement: () => void;
  hasCopiedElement: boolean;
}

const ComponentPanel: React.FC<ComponentPanelProps> = ({
  onAddComponent,
  onPasteElement,
  hasCopiedElement,
}) => {
  const handleAddContainer = () => {
    const component: Component = {
      id: `component-${Date.now()}`,
      type: 'container',
      data: {},
      style: {
        padding: '20px',
        border: '1px dashed #ccc',
        minHeight: '100px',
      },
    };
    onAddComponent(component);
  };

  const handleAddText = () => {
    const component: Component = {
      id: `component-${Date.now()}`,
      type: 'text',
      data: { text: 'Yeni metin' },
      style: {
        padding: '10px',
      },
    };
    onAddComponent(component);
  };

  const handleAddImage = () => {
    const component: Component = {
      id: `component-${Date.now()}`,
      type: 'image',
      data: { src: 'https://via.placeholder.com/400x300', alt: 'Image' },
      style: {
        maxWidth: '100%',
        height: 'auto',
      },
    };
    onAddComponent(component);
  };

  return (
    <div
      style={{
        width: '250px',
        background: 'white',
        borderRight: '1px solid #e0e0e0',
        padding: '16px',
        overflowY: 'auto',
      }}
    >
      <h2 style={{ fontSize: '18px', marginBottom: '16px', fontWeight: 'bold' }}>
        📦 Bileşenler
      </h2>

      {hasCopiedElement && (
        <div style={{ marginBottom: '16px' }}>
          <button
            onClick={onPasteElement}
            style={{
              width: '100%',
              padding: '12px',
              background: '#4CAF50',
              color: 'white',
              border: 'none',
              borderRadius: '6px',
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: 'bold',
            }}
          >
            📋 Kopyalanan Div'i Yapıştır
          </button>
          <div style={{ fontSize: '11px', color: '#666', marginTop: '4px' }}>
            Extension'dan kopyalanan element
          </div>
        </div>
      )}

      <div style={{ marginBottom: '16px' }}>
        <h3 style={{ fontSize: '14px', fontWeight: '600', marginBottom: '8px', color: '#666' }}>
          Temel Bileşenler
        </h3>
        <button
          onClick={handleAddContainer}
          style={{
            width: '100%',
            padding: '10px',
            background: '#f5f5f5',
            border: '1px solid #ddd',
            borderRadius: '4px',
            cursor: 'pointer',
            marginBottom: '8px',
            textAlign: 'left',
          }}
        >
          📦 Container
        </button>
        <button
          onClick={handleAddText}
          style={{
            width: '100%',
            padding: '10px',
            background: '#f5f5f5',
            border: '1px solid #ddd',
            borderRadius: '4px',
            cursor: 'pointer',
            marginBottom: '8px',
            textAlign: 'left',
          }}
        >
          📝 Metin
        </button>
        <button
          onClick={handleAddImage}
          style={{
            width: '100%',
            padding: '10px',
            background: '#f5f5f5',
            border: '1px solid #ddd',
            borderRadius: '4px',
            cursor: 'pointer',
            textAlign: 'left',
          }}
        >
          🖼️ Resim
        </button>
      </div>

      <div style={{ fontSize: '12px', color: '#999', paddingTop: '16px', borderTop: '1px solid #eee' }}>
        💡 İpucu: Extension ile beğendiğiniz div'leri kopyalayıp buraya yapıştırabilirsiniz!
      </div>
    </div>
  );
};

export default ComponentPanel;




