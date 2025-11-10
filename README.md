# Catch Site Builder

WordPress Elementor tarzı görsel site builder - Kişisel kullanım için.

## Özellikler

- 🌐 **Div Kopyalama**: Browser extension ile herhangi bir siteden div'i tek tıkla kopyalayın
- 🎨 **Görsel Editör**: Drag & drop ile kolayca düzenleme yapın
- 📱 **Responsive Preview**: Tüm cihazlarda nasıl göründüğünü kontrol edin
- 💾 **Yerel Depolama**: Sayfalarınızı tarayıcınızda saklayın

## Kurulum

```bash
npm install
npm run dev
```

## Browser Extension Kurulumu

1. `extension` klasörünü build edin: `npm run build:extension`
2. Chrome/Edge'de `chrome://extensions` adresine gidin
3. "Developer mode" aktif edin
4. "Load unpacked" ile `extension/dist` klasörünü seçin

## Kullanım

1. Beğendiğiniz bir sitede extension'ı aktif edin
2. Div'i seçin ve "Copy to Builder" butonuna tıklayın
3. Site builder'da yapıştırın ve düzenleyin

## Teknik Detaylar

- **Frontend**: React + TypeScript
- **Editor**: @dnd-kit (drag & drop)
- **Extension**: Manifest V3
- **Storage**: LocalStorage / IndexedDB




