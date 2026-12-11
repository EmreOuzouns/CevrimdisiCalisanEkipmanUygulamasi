import test from 'node:test';
import assert from 'node:assert/strict';
import { baslangicYukle, CihazMotoru, qrCoz, qrUret, SunucuMotoru } from './index';

const ORNEK_BASLANGIC = JSON.stringify({
  ayarlar: { pil_esigi: 20, mobil_paket: 2, ilk_bekleme_sn: 5, en_fazla_bekleme_sn: 40 },
  roller: {
    OGRENCI: { en_fazla_ekipman: 2 },
    ARASTIRMACI: { en_fazla_ekipman: 4 }
  },
  kullanicilar: [
    { id: 'u1', ad: 'Ayşe Kaya', rol: 'OGRENCI' },
    { id: 'u2', ad: 'Mehmet Yılmaz', rol: 'OGRENCI' },
    { id: 'u3', ad: 'Dr. Ali Demir', rol: 'ARASTIRMACI' }
  ],
  ekipmanlar: [
    { id: 'E1', ad: 'STM32' },
    { id: 'E2', ad: 'Raspberry Pi' },
    { id: 'E3', ad: 'VR Gözlük' }
  ],
  malzemeler: [
    { id: 'M1', ad: 'Filament', stok: 2 },
    { id: 'M2', ad: 'microSD', stok: 7 }
  ],
  cihazlar: [
    { id: 'T1', no: 1, ad: 'Tablet 1' },
    { id: 'T2', no: 2, ad: 'Tablet 2' },
    { id: 'T3', no: 3, ad: 'Tablet 3' }
  ]
});

test('QR kontrol hanesi uretme ve cozme', () => {
  assert.equal(qrUret('E1'), 'EKP-E1-18');
  assert.equal(qrUret('E2'), 'EKP-E2-19');
  assert.equal(qrUret('E3'), 'EKP-E3-20');
  assert.equal(qrCoz('EKP-E1-18'), 'E1');
  assert.equal(qrCoz('EKP-E2-91'), null);
  assert.equal(qrCoz('HATALI-E1-18'), null);
});

test('Geri alinan islem ve ustel geri cekilme', async () => {
  const baslangic = baslangicYukle(ORNEK_BASLANGIC);
  const sunucu = new SunucuMotoru(baslangic);
  const t1 = new CihazMotoru(baslangic.cihazlar['T1'], baslangic);
  const t3 = new CihazMotoru(baslangic.cihazlar['T3'], baslangic);

  t3.agTuru = 'YOK';
  assert.equal(t3.islemYap({ tur: 'ODUNC', qrMetni: 'EKP-E2-19', kullaniciId: 'u3' }).basarili, true);
  assert.equal(t1.islemYap({ tur: 'ODUNC', qrMetni: 'EKP-E1-18', kullaniciId: 'u1' }).basarili, true);
  assert.equal(t1.islemYap({ tur: 'ODUNC', qrMetni: 'EKP-E2-19', kullaniciId: 'u2' }).basarili, true);

  const s1 = await t1.senkronizeEt(0, false, (g) => sunucu.senkronizeEt(g));
  assert.equal(s1.basarili, true);
  if (s1.basarili) {
    assert.equal(s1.gonderilen, 2);
    assert.equal(s1.saat, 2);
  }

  const s3Hata = await t3.senkronizeEt(0, false, (g) => sunucu.senkronizeEt(g));
  assert.deepEqual(s3Hata, { basarili: false, kod: 'BAGLANTI_YOK' });
  assert.equal(t3.sonrakiDeneme, 5);

  const s3Erken = await t3.senkronizeEt(3, false, (g) => sunucu.senkronizeEt(g));
  assert.deepEqual(s3Erken, { basarili: false, kod: 'ERKEN_DENEME' });

  t3.agTuru = 'WIFI';
  const s3Basarili = await t3.senkronizeEt(10, false, (g) => sunucu.senkronizeEt(g));
  assert.equal(s3Basarili.basarili, true);
  if (s3Basarili.basarili) {
    assert.equal(s3Basarili.gonderilen, 1);
    assert.equal(s3Basarili.alinan, 2);
    assert.equal(s3Basarili.degisenler.length, 1);
    assert.equal(s3Basarili.degisenler[0].islem_id, 'T1-2');
    assert.equal(s3Basarili.degisenler[0].durum, 'RED');
    assert.equal(s3Basarili.degisenler[0].hata_kodu, 'ZATEN_ODUNCTE');
  }
});
