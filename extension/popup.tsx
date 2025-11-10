import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';

const Popup: React.FC = () => {
  const [isActive, setIsActive] = useState(false);
  const [copiedData, setCopiedData] = useState<any>(null);
  const [status, setStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const injectContentScript = (tabId: number) =>
    new Promise<void>((resolve) => {
      chrome.scripting.executeScript(
        {
          target: { tabId, allFrames: true },
          files: ['content.js']
        },
        () => {
          if (chrome.runtime.lastError) {
            console.warn(
              'Content script injection warning:',
              chrome.runtime.lastError.message
            );
          }
          resolve();
        }
      );
    });

  const getAllFrames = (tabId: number) =>
    new Promise<chrome.webNavigation.GetAllFrameResultDetails[]>((resolve) => {
      if (!chrome.webNavigation?.getAllFrames) {
        resolve([]);
        return;
      }

      chrome.webNavigation.getAllFrames({ tabId }, (frames) => {
        resolve(frames || []);
      });
    });

  const sendMessageToFrame = (
    tabId: number,
    message: any,
    frameId?: number
  ): Promise<{ response: any; error?: string }> =>
    new Promise((resolve) => {
      const callback = (response: any) => {
        const lastError = chrome.runtime.lastError;
        if (lastError) {
          resolve({ response: null, error: lastError.message });
        } else {
          resolve({ response });
        }
      };

      if (typeof frameId === 'number') {
        chrome.tabs.sendMessage(tabId, message, { frameId }, callback);
      } else {
        chrome.tabs.sendMessage(tabId, message, callback);
      }
    });

  const broadcastMessage = async (
    tabId: number,
    message: any,
    expectResponse = false
  ): Promise<{ response: any; errors: string[] }> => {
    const frames = await getAllFrames(tabId).catch(() => []);
    const frameIds = new Set<number>();

    frames.forEach((frame) => {
      if (typeof frame.frameId === 'number') {
        frameIds.add(frame.frameId);
      }
    });

    // Ana frame'i de her zaman dene
    frameIds.add(0);

    const errors: string[] = [];
    let lastResponse: any = null;

    for (const frameId of frameIds) {
      const { response, error } = await sendMessageToFrame(tabId, message, frameId);
      if (error) {
        errors.push(error);
        continue;
      }

      if (expectResponse && response?.success) {
        return { response, errors };
      }

      if (response !== null && response !== undefined) {
        lastResponse = response;
      }
    }

    return { response: expectResponse ? lastResponse : null, errors };
  };

  const getActiveTabId = async (): Promise<number | undefined> => {
    const tabs = await new Promise<chrome.tabs.Tab[]>((resolve) => {
      chrome.tabs.query({ active: true, currentWindow: true }, resolve);
    });

    return tabs[0]?.id;
  };

  useEffect(() => {
    const checkInitialState = async () => {
      const tabId = await getActiveTabId();
      if (!tabId) return;

      await injectContentScript(tabId);
      const { response } = await broadcastMessage(tabId, { action: 'getSelectedElement' }, true);

      if (response?.success && response.data) {
        setCopiedData(response.data);
        setIsActive(true);
      }
    };

    // Tab'deki durumu kontrol et
    checkInitialState();
  }, []);

  const activateSelection = () => {
    chrome.tabs.query({ active: true, currentWindow: true }, async (tabs) => {
      if (!tabs[0]?.id) return;

      const tabId = tabs[0].id;
      await injectContentScript(tabId);

      // Önce butonu aktif hale getir (dinleme moduna geçtiğimizi varsayalım)
      setIsActive(true);
      setStatus({ type: 'success', message: 'Div seçim modu aktif! Sayfada bir element seçin.' });
      setTimeout(() => setStatus(null), 3000);

      const { response, errors } = await broadcastMessage(tabId, { action: 'activateSelection' }, true);

      if (response?.success) {
        setIsActive(true);
        return;
      }

      const lastError = errors.find((err) => err.includes('Extension context invalidated'));
      setStatus({
        type: 'error',
        message: lastError
          ? 'Sayfa eski içerik scriptini kullanıyor. Lütfen sayfayı yenileyip tekrar deneyin.'
          : 'Div seçim modu açılamadı. Sayfayı yenileyip tekrar deneyin.'
      });
      setIsActive(false);
      setTimeout(() => setStatus(null), 4000);
    });
  };

  const copyToBuilder = () => {
    chrome.tabs.query({ active: true, currentWindow: true }, async (tabs) => {
      if (!tabs[0]?.id) return;

      const tabId = tabs[0].id;
      await injectContentScript(tabId);

      const { response, errors } = await broadcastMessage(tabId, { action: 'getSelectedElement' }, true);

      if (!(response?.success && response.data)) {
        const lastError = errors.find((err) => err.includes('Extension context invalidated'));
        setStatus({
          type: 'error',
          message: lastError
            ? 'Sayfa eski içerik scriptini kullanıyor. Lütfen sayfayı yenileyip tekrar deneyin.'
            : 'Önce bir div seçin veya sayfayı yenileyip tekrar deneyin.'
        });
        setTimeout(() => setStatus(null), 4000);
        return;
      }

      chrome.storage.local.set(
        {
          'catch-builder-copied-element': response.data,
          'catch-builder-copy-timestamp': Date.now()
        },
        () => {
          chrome.tabs.query({}, async (allTabs) => {
            for (const tab of allTabs) {
              if (
                !tab.id ||
                !tab.url ||
                tab.url.startsWith('chrome://') ||
                tab.url.startsWith('edge://')
              ) {
                continue;
              }

              const isBuilderPage =
                tab.url.includes('localhost:5173') ||
                tab.url.includes('localhost:3000') ||
                tab.url.includes('127.0.0.1:5173') ||
                tab.url.includes('127.0.0.1:3000');

              await injectContentScript(tab.id);

            await broadcastMessage(
              tab.id,
              {
                action: 'setLocalStorage',
                key: 'catch-builder-copied-element',
                value: response.data
              },
              false
            );

              if (isBuilderPage) {
                chrome.tabs.sendMessage(
                  tab.id,
                  { action: 'builderDataUpdated', value: response.data },
                  () => {
                    const lastError = chrome.runtime.lastError;
                    if (lastError) {
                      console.debug(
                        '[Catch Builder] builderDataUpdated mesajı gönderilemedi:',
                        lastError.message
                      );
                    }
                  }
                );
              }
            }
          });

          setStatus({
            type: 'success',
            message: 'Div kopyalandı! Site builder sekmesine geçerek yapıştırabilirsiniz.'
          });
          setCopiedData(response.data);
          setTimeout(() => setStatus(null), 5000);
        }
      );
    });
  };

  return (
    <div style={{ width: '300px', padding: '16px', fontFamily: 'system-ui' }}>
      <div style={{ fontSize: '18px', fontWeight: 'bold', marginBottom: '16px', color: '#333' }}>
        🎨 Catch Builder
      </div>
      
      <button
        onClick={activateSelection}
        style={{
          width: '100%',
          padding: '12px',
          background: '#4CAF50',
          color: 'white',
          border: 'none',
          borderRadius: '6px',
          cursor: 'pointer',
          fontSize: '14px',
          marginBottom: '8px'
        }}
      >
        Div Seçim Modunu Aktif Et
      </button>
      
      <button
        onClick={copyToBuilder}
        disabled={!isActive}
        style={{
          width: '100%',
          padding: '12px',
          background: !isActive ? '#ccc' : '#2196F3',
          color: 'white',
          border: 'none',
          borderRadius: '6px',
          cursor: !isActive ? 'not-allowed' : 'pointer',
          fontSize: '14px',
          marginBottom: '8px'
        }}
      >
        Builder'a Kopyala
      </button>
      
      {status && (
        <div
          style={{
            marginTop: '12px',
            padding: '8px',
            borderRadius: '4px',
            fontSize: '12px',
            background: status.type === 'success' ? '#d4edda' : '#f8d7da',
            color: status.type === 'success' ? '#155724' : '#721c24'
          }}
        >
          {status.message}
        </div>
      )}
      
      {copiedData && (
        <div style={{ marginTop: '12px', fontSize: '11px', color: '#666' }}>
          ✓ Element hazır: {copiedData.html.substring(0, 50)}...
        </div>
      )}
    </div>
  );
};

const container = document.getElementById('root');
if (container) {
  const root = createRoot(container);
  root.render(<Popup />);
}