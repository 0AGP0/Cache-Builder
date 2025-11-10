import { defineConfig, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';
import { copyFileSync, mkdirSync, existsSync, readdirSync, statSync } from 'fs';

// Dosyaları kopyalayan basit plugin
function copyFilesPlugin(): Plugin {
  return {
    name: 'copy-files',
    closeBundle() {
      const distDir = resolve(__dirname, 'extension/dist');
      
      // Dist klasörünü oluştur (eğer yoksa)
      if (!existsSync(distDir)) {
        mkdirSync(distDir, { recursive: true });
      }
      
      // Manifest.json'u kopyala
      const manifestSrc = resolve(__dirname, 'extension/manifest.json');
      const manifestDest = resolve(distDir, 'manifest.json');
      if (existsSync(manifestSrc)) {
        copyFileSync(manifestSrc, manifestDest);
        console.log('✓ manifest.json kopyalandı');
      } else {
        console.warn('⚠ manifest.json bulunamadı:', manifestSrc);
      }
      
      // Popup.html'i kopyala
      const popupHtmlSrc = resolve(__dirname, 'extension/popup.html');
      const popupHtmlDest = resolve(distDir, 'popup.html');
      if (existsSync(popupHtmlSrc)) {
        copyFileSync(popupHtmlSrc, popupHtmlDest);
        console.log('✓ popup.html kopyalandı');
      }
      
      // Content.css'i kopyala (eğer varsa)
      const contentCssSrc = resolve(__dirname, 'extension/content.css');
      const contentCssDest = resolve(distDir, 'content.css');
      if (existsSync(contentCssSrc)) {
        copyFileSync(contentCssSrc, contentCssDest);
        console.log('✓ content.css kopyalandı');
      }
      
      // Icons klasörünü kopyala (eğer varsa)
      const iconsSrc = resolve(__dirname, 'extension/icons');
      const iconsDest = resolve(distDir, 'icons');
      
      if (existsSync(iconsSrc)) {
        if (!existsSync(iconsDest)) {
          mkdirSync(iconsDest, { recursive: true });
        }
        
        const files = readdirSync(iconsSrc);
        files.forEach(file => {
          const srcPath = resolve(iconsSrc, file);
          const destPath = resolve(iconsDest, file);
          if (statSync(srcPath).isFile()) {
            copyFileSync(srcPath, destPath);
          }
        });
        console.log('✓ icons kopyalandı');
      }
    }
  };
}

export default defineConfig({
  plugins: [
    react(),
    copyFilesPlugin()
  ],
  build: {
    outDir: 'extension/dist',
    emptyOutDir: true,
      rollupOptions: {
        input: {
          popup: resolve(__dirname, 'extension/popup.tsx'),
          'content-script': resolve(__dirname, 'extension/content-script.tsx'),
          background: resolve(__dirname, 'extension/background.ts')
        },
        output: {
          entryFileNames: (chunkInfo) => {
            if (chunkInfo.name === 'content-script') {
              return 'content.js';
            }
            if (chunkInfo.name === 'popup') {
              return 'popup.js';
            }
            return '[name].js';
          },
          chunkFileNames: '[name].js',
          assetFileNames: (assetInfo) => {
            if (assetInfo.name && assetInfo.name.includes('popup.html')) {
              return 'popup.html';
            }
            return '[name].[ext]';
          }
        }
      }
  },
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src')
    }
  }
});
