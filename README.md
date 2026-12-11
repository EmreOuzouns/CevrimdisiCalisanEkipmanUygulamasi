# Çevrimdışı Çalışan Ekipman Uygulaması (TypeScript)

Bu proje; arayüzden bağımsız **TypeScript senkronizasyon modülü (`core`)**, komut satırı test çalıştırıcısı (`cli`), Node.js HTTP sunucusu (`server`) ve **React Native / Expo mobil uygulaması (`mobile`)** bileşenlerinden oluşur.

## Gereksinimler
- **Node.js 20+** (LTS önerilir)
- **Android Studio / Emülatör** veya Expo Go (mobil testler için)
- **Python 3.8+** (demo sırasındaki gizli test denetim betiği için)

## 1. Kurulum ve Derleme
Proje kök dizininde:
```bat
npm install
npm run build
```

## 2. Birim Testler ve Komut Satırı (`calistir.bat` / `calistir.sh`)
```bat
npm test
calistir.bat ornekler\baslangic.json ornekler\komutlar.jsonl > sonuclar.jsonl
calistir.bat test_senaryolari\senaryo1_baslangic.json test_senaryolari\senaryo1_komutlar.jsonl
calistir.bat test_senaryolari\senaryo2_baslangic.json test_senaryolari\senaryo2_komutlar.jsonl
```

## 3. HTTP Sunucusu
Sunucu `core` modülündeki `SunucuMotoru` sınıfını kullanır (`GET /baslangic`, `POST /senkron`):
```bat
node server\dist\main.js ornekler\baslangic.json 8080
```

## 4. React Native (Expo) Mobil Uygulaması
Ayrı bir terminalde `mobile` klasörüne girip bağımlılıkları kurun ve başlatın:
```bat
cd mobile
npm install
npx expo start --android
```
- Emülatörden bilgisayardaki sunucuya bağlanmak için varsayılan adres `http://10.0.2.2:8080` kullanılır.
- Demo QR kodları için [demo_qr/qr_kartlari.html](demo_qr/qr_kartlari.html) dosyasını tarayıcıda açabilirsiniz.
