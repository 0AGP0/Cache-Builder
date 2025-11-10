import { useState, useEffect } from 'react';
import SiteBuilder from './components/SiteBuilder';
import { ElementData } from './types';

function App() {
  const [copiedElement, setCopiedElement] = useState<ElementData | null>(null);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data && event.data.type === 'catch-builder-element-copied') {
        setCopiedElement(event.data.data);
      }
    };

    const handleCustomEvent = (event: Event) => {
      const customEvent = event as CustomEvent<ElementData>;
      if (customEvent.detail) {
        setCopiedElement(customEvent.detail);
      }
    };

    window.addEventListener('message', handleMessage);
    window.addEventListener('catch-builder-element-copied', handleCustomEvent as EventListener);

    window.postMessage({ type: 'catch-builder-request-latest' }, '*');

    return () => {
      window.removeEventListener('message', handleMessage);
      window.removeEventListener('catch-builder-element-copied', handleCustomEvent as EventListener);
    };
  }, []);

  return (
    <div className="App">
      <SiteBuilder initialElement={copiedElement} />
    </div>
  );
}

export default App;
