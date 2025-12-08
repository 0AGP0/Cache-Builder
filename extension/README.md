# Catch Extension

Chrome extension ile web sayfalarından div seçip screenshot alarak builder sayfasında tasarım yapma aracı.

## Özellikler

- ✅ Otomatik ve manuel screenshot alma
- ✅ Figma benzeri infinite canvas
- ✅ Pan, zoom, drag işlemleri
- ✅ Text kartları ekleme ve düzenleme
- ✅ Çizim (drawing) modu
- ✅ Undo/Redo desteği
- ✅ Canvas export (PNG)

## Kurulum

Detaylı kurulum talimatları için ana dizindeki `KURULUM.md` dosyasına bakın.

## Dosya Yapısı

```
extension/
├── manifest.json          # Extension manifest dosyası
├── background.js          # Background script (Chrome API işlemleri)
├── content.js             # Content script (sayfa etkileşimi)
├── builder.html           # Builder sayfası
├── builder.js             # Builder sayfası logic'i
└── html2canvas.min.js     # Screenshot kütüphanesi
```

## Geliştirme

Extension'ı geliştirici modunda yükleyip test edebilirsiniz.
