import { defineConfig, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';

// Extension klasörünü ignore eden plugin
function ignoreExtensionPlugin(): Plugin {
  return {
    name: 'ignore-extension',
    enforce: 'pre',
    resolveId(id, importer) {
      // Extension klasöründeki dosyaları ignore et
      if (id.includes('extension/') || id === 'popup.js' || 
          (importer && importer.includes('extension/'))) {
        // Return false to mark as external and ignore
        return false;
      }
      return null;
    },
    load(id) {
      // Extension klasöründeki dosyaları load etme
      if (id.includes('extension/')) {
        return '';
      }
      return null;
    }
  };
}

export default defineConfig({
  plugins: [ignoreExtensionPlugin(), react()],
  server: {
    port: 5173, // Vite'ın varsayılan portu (3000 kullanımda ise)
    open: true,
    watch: {
      // Extension klasörünü watch etme
      ignored: ['**/extension/**']
    }
  },
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html')
      }
    }
  }
});
