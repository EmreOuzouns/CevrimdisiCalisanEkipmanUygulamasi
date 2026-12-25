# Çevrimdışı Çalışan Ekipman Uygulaması

Üniversite laboratuvarlarında ödünç verilen ekipmanları (geliştirme kartları, Raspberry Pi, VR gözlükleri) ve sarf malzemelerini (filament, microSD kart) internet bağlantısı kesildiğinde de takip edebilmek için yazılmış bir sistemdir.

Ağ kesildiğinde tabletler işlem kaydetmeye devam eder. Bağlantı geri geldiğinde sunucu ve cihazlar tüm işlemleri aynı sıraya dizip baştan oynatır, çelişen kayıtları her yerde aynı kararla çözer.

## Ekran görüntüleri

| Ana sayfa | İşlem ve QR | Envanter | Senkron ve geçmiş | Demo ve ayarlar |
|---|---|---|---|---|
| <img src="docs/ekran_goruntuleri/ana_sayfa.png" width="180" alt="Ana sayfa" /> | <img src="docs/ekran_goruntuleri/islem_qr.png" width="180" alt="İşlem ve QR" /> | <img src="docs/ekran_goruntuleri/envanter.png" width="180" alt="Envanter" /> | <img src="docs/ekran_goruntuleri/senkron_gecmis.png" width="180" alt="Senkron ve geçmiş" /> | <img src="docs/ekran_goruntuleri/ayarlar_demo.png" width="180" alt="Demo ve ayarlar" /> |

## Klasör yapısı

```text
core/              Arayüzden bağımsız senkronizasyon modülü (@ekipman/core)
cli/               Komut satırından senaryo çalıştırıcısı
server/            Node.js HTTP sunucusu (GET /baslangic, POST /senkron)
mobile/            React Native (Expo) mobil uygulaması ve SQLite katmanı
demo_qr/           İnternet olmadan çalışan demo QR kodu üreticisi
ornekler/          Örnek başlangıç dosyası ve 24 komutluk senaryo
test_senaryolari/  Ek test senaryoları ve beklenen JSONL çıktıları
```

## Gereksinimler

- Node.js 20 veya üzeri
- Expo Go veya Android emülatörü (mobil uygulamayı denemek için)
- Python 3.8 veya üzeri (dışarıdan çalıştırılan doğrulama betikleri için)

## Kurulum ve çalıştırma

Kök dizinde bağımlılıkları kurun ve projeyi derleyin:

```bash
npm install
npm run build
```

Birim testlerini çalıştırın:

```bash
npm test
```

Komut satırından bir senaryo çalıştırmak için:

```bat
calistir.bat ornekler\baslangic.json ornekler\komutlar.jsonl > sonuclar.jsonl
```

Linux veya macOS'ta:

```bash
./calistir.sh ornekler/baslangic.json ornekler/komutlar.jsonl > sonuclar.jsonl
```

HTTP sunucusunu başlatmak için:

```bash
node server/dist/main.js ornekler/baslangic.json 8080
```

Mobil uygulamayı açmak için ayrı bir terminalde:

```bash
cd mobile
npm install
npx expo start --android
```

Android emülatörü bilgisayardaki sunucuya `http://10.0.2.2:8080` üzerinden bağlanır. Gerçek telefonda aynı Wi-Fi ağındayken bilgisayarın yerel IP adresini yazabilirsiniz. QR kodlarını okutmak için [demo_qr/qr_kartlari.html](demo_qr/qr_kartlari.html) dosyasını tarayıcıda açabilirsiniz.

## Nasıl çalışıyor?

- **Mantıksal saat ve toplam sıra:** Gerçek cihaz saatleri güvenilir olmadığı için her cihaz kendi Lamport sayacını tutar. İşlemler önce saate, eşitlikte cihaz numarasına göre sıralanır.
- **Yeniden oynatma:** Güncel durum, başlangıç verisinden itibaren tüm işlemlerin bu sırada uygulanmasıyla bulunur. Geç gelen daha küçük saatli bir işlem sıranın ortasına girdiğinde önceki bir kayıt `RED` durumuna düşebilir (geri alınan işlem).
- **Ağ, pil ve yanıt kaybı:** Wi-Fi bağlıyken bekleyen işlemlerin tamamı, mobil veride tek seferde `mobil_paket` kadar işlem gönderilir. Pil `pil_esigi` altındaysa eşitleme ertelenir ama hata sayılmaz. Ağ hatalarında ve yanıt kaybında bekleme süresi üst sınıra kadar iki katına çıkar. Aynı işlem kimliği sunucuya tekrar gelirse ikinci kez uygulanmaz.
- **QR doğrulama:** Ekipman kodları `EKP-<id>-<kontrol>` biçimindedir. Kontrol hanesi kimlikteki karakterlerin ASCII toplamının 100'e bölümünden kalandır.
- **Kalıcılık:** Mobilde bekleyen işlemler, bilinen kayıt, saat ve sayaç tek bir SQLite transaction'ı içinde `ekipman_takip.db` veritabanına yazılır. Hata sayısı ve sonraki deneme zamanı bellekte tutulduğu için uygulama yeniden açıldığında sıfırlanır.
- **Ayarlar:** Pil eşiği, paket sınırı, bekleme süreleri ve kullanıcı rolleri kod içinde sabit tutulmaz; `baslangic.json` dosyasından okunur.

## Test senaryoları

`test_senaryolari/` dizininde beş senaryo ve beklenen çıktıları bulunuyor:

| Senaryo | Kapsadığı durumlar |
|---|---|
| `senaryo1` | Ödünç limiti (`LIMIT_ASIMI`), mobil paket sınırı, geri alınan ödünç işlemi |
| `senaryo2` | Üstel geri çekilme, `ZAMAN_GERI`, düşük pil, yazım sırasında kapanma |
| `senaryo3_zincirleme_geri_alma` | Tek bir çevrimdışı işlemin diğer iki tabletteki 5 işlemi geri alması ve saat sıçraması |
| `senaryo4_oncelik_ve_stok` | Hata öncelik sırası, `EKP-E99-83` için `BULUNAMADI`, yanıt kaybı, stok yarışı |
| `senaryo5_esit_saat_yarisi` | 4 cihazda eşit saat çakışması ve yeniden oynatmada `RED` olan işlemin tekrar `KABUL` edilmesi |

## Geliştiriciler

- Emre Ouzoun
- Doğukan Ballıoğlu

## Lisans

Bu proje [MIT Lisansı](LICENSE) ile lisanslanmıştır.
