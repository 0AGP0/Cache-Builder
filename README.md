# Catch Extension - Kurulum Talimatları

## 📦 Extension'ı Yükleme

### Adım 1: Extension Dosyalarını İndir
- `extension` klasöründeki tüm dosyaları bilgisayarınıza indirin
- Klasörü bir yere kaydedin (örneğin: `C:\Users\KullaniciAdi\Desktop\Catch-Extension`)

### Adım 2: Chrome'da Developer Mode'u Aktif Et
1. Chrome tarayıcınızı açın
2. Adres çubuğuna şunu yazın: `chrome://extensions/`
3. Sağ üst köşede **"Developer mode"** (Geliştirici modu) anahtarını **AÇIK** konuma getirin

### Adım 3: Extension'ı Yükle
1. **"Load unpacked"** (Paketlenmemiş yükle) butonuna tıklayın
2. `extension` klasörünü seçin
3. Extension yüklenecek ve Chrome toolbar'ında görünecek

## 🎯 Kullanım

### Screenshot Alma

#### Otomatik Seçim Modu:
1. Extension butonuna tıklayın
2. **"🔍 Otomatik Seçim"** seçeneğini seçin
3. Sayfada bir div'in üzerine gelin (mavi çerçeve görünecek)
4. Div'e tıklayın - Screenshot alınacak ve builder sayfası açılacak

#### Manuel Seçim Modu:
1. Extension butonuna tıklayın
2. **"🖱️ Manuel Seçim"** seçeneğini seçin
3. Sol tık ile başlayıp sürükleyerek bir alan seçin
4. Mouse'u bırakın - Seçilen alanın screenshot'ı alınacak

### Builder Sayfasında Çalışma

1. **Pan (Hareket)**: Orta mouse tuşu ile sürükleyin
2. **Zoom**: `Ctrl + Mouse Tekerleği` ile zoom yapın
3. **Element Taşıma**: Sol tık ile elementleri sürükleyin
4. **Text Kartı Ekleme**: Canvas'da sağ tık yapın
5. **Çizim**: Toolbar'daki "✏️ Kalem" butonuna tıklayın
6. **Geri Al/Yinele**: `Ctrl+Z` / `Ctrl+Y` veya toolbar butonları
7. **Export**: Toolbar'daki "💾 Export" butonuna tıklayarak tüm canvas'ı PNG olarak indirin

## 📤 Tasarımı Gönderme

1. Builder sayfasında tasarımınızı tamamlayın
2. Toolbar'daki **"💾 Export"** butonuna tıklayın
3. PNG dosyası otomatik olarak indirilecek
4. Bu dosyayı tasarımcıya gönderebilirsiniz

## ⚠️ Önemli Notlar

- Extension sadece Chrome tarayıcısında çalışır
- Developer mode açık olmalıdır
- İlk yüklemede Chrome bir uyarı verebilir, "Load anyway" (Yine de yükle) seçeneğini seçin
- Screenshot alma işlemi biraz zaman alabilir (özellikle büyük divler için)

## 🐛 Sorun Giderme

### Extension yüklenmiyor:
- Developer mode'un açık olduğundan emin olun
- `extension` klasörünün doğru seçildiğinden emin olun
- Chrome'u yeniden başlatmayı deneyin

### Screenshot alınamıyor:
- Sayfanın tamamen yüklendiğinden emin olun
- Console'da hata var mı kontrol edin (F12)
- Extension'ı yeniden yüklemeyi deneyin

### Builder sayfası açılmıyor:
- Extension'ın aktif olduğundan emin olun
- Chrome'u yeniden başlatmayı deneyin


