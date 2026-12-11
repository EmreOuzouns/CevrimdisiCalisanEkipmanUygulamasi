# Çevrimdışı Çalışan Ekipman Uygulaması (Yazılım Laboratuvarı I - Proje III)

Bu proje; arayüzden bağımsız **Kotlin senkronizasyon modülü (`core`)**, komut satırı test çalıştırıcısı (`cli`), HTTP sunucusu (`server`) ve Jetpack Compose tabanlı **Android mobil uygulaması (`app`)** bileşenlerinden oluşur.

## Gereksinimler
- **JDK 21** (projede `gradle.properties` içinde `C:\Program Files\Android\openjdk\jdk-21.0.13.1` tanımlıdır; farklı bir makinede gerekirse bu satır güncellenebilir)
- **Android SDK** (yalnızca mobil uygulamayı derlemek/çalıştırmak için)
- **Python 3.8+** (demo sırasındaki gizli test denetim betiği için)

## 1. Komut Satırı Modülü (`calistir.bat` / `calistir.sh`)
Proje kök dizininden doğrudan çalıştırılabilir:

```bat
calistir.bat ornekler\baslangic.json ornekler\komutlar.jsonl > sonuclar.jsonl
```

Linux/macOS için:
```bash
chmod +x calistir.sh
./calistir.sh ornekler/baslangic.json ornekler/komutlar.jsonl > sonuclar.jsonl
```

İlk çalıştırmada `cli` dağıtımı otomatik olarak derlenir (`:cli:installDist`), ardından yalnızca JSON Lines sonuç satırları standart çıktıya yazılır.

## 2. Birim Testler ve Kendi Test Senaryolarımız
```bat
gradlew.bat :core:test
calistir.bat test_senaryolari\senaryo1_baslangic.json test_senaryolari\senaryo1_komutlar.jsonl
calistir.bat test_senaryolari\senaryo2_baslangic.json test_senaryolari\senaryo2_komutlar.jsonl
```
Beklenen çıktılar `test_senaryolari/senaryo1_beklenen.jsonl` ve `test_senaryolari/senaryo2_beklenen.jsonl` dosyalarındadır.

## 3. HTTP Sunucusu
Sunucu, `core` modülündeki `SunucuMotoru` sınıfını kullanır ve iki uç nokta sunar:
- `GET /baslangic`
- `POST /senkron`

Çalıştırmak için:
```bat
gradlew.bat :server:installDist
server\build\install\server\bin\server.bat ornekler\baslangic.json 8080
```

## 4. Android Mobil Uygulaması
APK derlemek için:
```bat
gradlew.bat :app:assembleDebug
```
Üretilen APK: `app/build/outputs/apk/debug/app-debug.apk`.
- Android emülatöründen bilgisayardaki sunucuya bağlanmak için varsayılan adres `http://10.0.2.2:8080` kullanılmalıdır.
- Gerçek cihazda bilgisayarla aynı Wi-Fi ağında `http://<BILGISAYAR_IP>:8080` adresi girilmelidir.
- Demo QR kodları için `demo_qr/qr_kartlari.html` dosyasını tarayıcıda açabilirsiniz (`EKP-E1-18`, `EKP-E2-19`, `EKP-E3-20` ve hatalı kontrol haneli `EKP-E2-91`).
