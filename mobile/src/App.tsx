import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  BackHandler,
  Modal,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import NetInfo, { NetInfoStateType } from '@react-native-community/netinfo';
import * as Battery from 'expo-battery';
import { CameraView, useCameraPermissions } from 'expo-camera';
import {
  AgTuru,
  BaslangicVerisi,
  baslangicYukle,
  CihazMotoru,
  HATA_ACIKLAMALARI,
  Islem,
  IslemTuru,
  SistemGorunumu
} from '@ekipman/core';
import {
  kaliciDurumuAtomikKaydet,
  kaliciDurumuOku,
  kurulumKaydet,
  kurulumOku,
  kurulumSifirla,
  veritabaniniHazirla
} from './db/yerelVeriTabani';
import { baslangicGetir, sunucuyaSenkronGonder } from './api/sunucuIstemcisi';

type Sekme = 'islem' | 'durum' | 'senkron' | 'deneme';

interface EkranMesaji {
  baslik: string;
  detay: string;
  hataMi: boolean;
}

export default function App() {
  const motorRef = useRef<CihazMotoru | null>(null);
  const oncekiAgRef = useRef<AgTuru>('YOK');

  const [hazir, setHazir] = useState(false);
  const [kuruluMu, setKuruluMu] = useState(false);
  const [sunucuAdresi, setSunucuAdresi] = useState('http://10.0.2.2:8080');
  const [baslangicJson, setBaslangicJson] = useState<string | null>(null);
  const [baslangic, setBaslangic] = useState<BaslangicVerisi | null>(null);
  const [kurulumHatasi, setKurulumHatasi] = useState<string | null>(null);
  const [yukleniyor, setYukleniyor] = useState(false);

  // Durum ve Gorunum
  const [sekme, setSekme] = useState<Sekme>('islem');
  const [saat, setSaat] = useState(0);
  const [bekleyenler, setBekleyenler] = useState<Islem[]>([]);
  const [bilinenler, setBilinenler] = useState<Islem[]>([]);
  const [gorunum, setGorunum] = useState<SistemGorunumu | null>(null);

  // Sistem & Deneme Paneli
  const [sistemAgi, setSistemAgi] = useState<AgTuru>('WIFI');
  const [sistemPili, setSistemPili] = useState(100);
  const [denemeAgi, setDenemeAgi] = useState<AgTuru | null>(null);
  const [denemePili, setDenemePili] = useState<number | null>(null);
  const [yanitKaybi, setYanitKaybi] = useState(false);
  const [yazimdaKapanma, setYazimdaKapanma] = useState(false);

  // Islem formu
  const [seciliTur, setSeciliTur] = useState<IslemTuru>('ODUNC');
  const [qrMetni, setQrMetni] = useState('');
  const [seciliKullanici, setSeciliKullanici] = useState('');
  const [seciliMalzeme, setSeciliMalzeme] = useState('');
  const [adet, setAdet] = useState(1);

  // Kamera QR Modal
  const [kameraAcik, setKameraAcik] = useState(false);
  const [kameraIzni, izinIste] = useCameraPermissions();

  // Geri bildirimler
  const [sonIslemMesaji, setSonIslemMesaji] = useState<EkranMesaji | null>(null);
  const [sonSenkronMesaji, setSonSenkronMesaji] = useState<EkranMesaji | null>(null);
  const [geriAlinanlar, setGeriAlinanlar] = useState<Islem[]>([]);
  const [senkronCalisiyor, setSenkronCalisiyor] = useState(false);

  const etkinAg: AgTuru = denemeAgi ?? sistemAgi;
  const etkinPil: number = denemePili ?? sistemPili;

  const gorunumuYenile = () => {
    const m = motorRef.current;
    if (!m) return;
    setSaat(m.saat);
    setBekleyenler(m.bekleyenler());
    setBilinenler(m.bilinenler());
    setGorunum(m.yerelGorunum().gorunum);
  };

  // Ilk acilis: SQLite hazirla ve kayitli kurulum varsa yukle
  useEffect(() => {
    veritabaniniHazirla();
    const kayitli = kurulumOku();
    if (kayitli) {
      const b = baslangicYukle(kayitli.baslangicJson);
      const tanim = b.cihazlar[kayitli.seciliCihazId];
      if (tanim) {
        const kalici = kaliciDurumuOku();
        const m = new CihazMotoru(tanim, b, kalici);
        motorRef.current = m;
        setSunucuAdresi(kayitli.sunucuAdresi);
        setBaslangicJson(kayitli.baslangicJson);
        setBaslangic(b);
        setSeciliKullanici(Object.keys(b.kullanicilar)[0] ?? '');
        setSeciliMalzeme(Object.keys(b.malzemeler)[0] ?? '');
        setKuruluMu(true);
        gorunumuYenile();
      }
    }
    setHazir(true);
  }, []);

  // Sistem ag ve pil dinleyicileri
  useEffect(() => {
    const netUnsub = NetInfo.addEventListener((state) => {
      let yeniAg: AgTuru = 'YOK';
      if (state.isConnected) {
        if (state.type === NetInfoStateType.wifi || state.type === NetInfoStateType.ethernet) {
          yeniAg = 'WIFI';
        } else if (state.type === NetInfoStateType.cellular) {
          yeniAg = 'MOBIL';
        }
      }
      setSistemAgi(yeniAg);
    });

    Battery.getBatteryLevelAsync().then((seviye) => {
      if (seviye >= 0) setSistemPili(Math.round(seviye * 100));
    });
    const batSub = Battery.addBatteryLevelListener(({ batteryLevel }) => {
      if (batteryLevel >= 0) setSistemPili(Math.round(batteryLevel * 100));
    });

    return () => {
      netUnsub();
      batSub.remove();
    };
  }, []);

  // Ag veya pil degistiginde motoru guncelle, baglanti geri geldiyse otomatik senkron dene
  useEffect(() => {
    const m = motorRef.current;
    if (m) {
      m.agTuru = etkinAg;
      m.pilDuzeyi = etkinPil;
    }
    const baglantiGeriGeldi = oncekiAgRef.current === 'YOK' && etkinAg !== 'YOK';
    oncekiAgRef.current = etkinAg;

    if (baglantiGeriGeldi && kuruluMu && !senkronCalisiyor) {
      senkronYap(true);
    }
  }, [etkinAg, etkinPil, kuruluMu]);

  const sunucudanVeriAl = async () => {
    setYukleniyor(true);
    setKurulumHatasi(null);
    try {
      const json = await baslangicGetir(sunucuAdresi);
      const b = baslangicYukle(json);
      setBaslangicJson(json);
      setBaslangic(b);
    } catch (e: any) {
      setKurulumHatasi(e?.message ?? 'Sunucuya bağlanılamadı');
    } finally {
      setYukleniyor(false);
    }
  };

  const cihazSec = (cihazId: string) => {
    if (!baslangic || !baslangicJson) return;
    const tanim = baslangic.cihazlar[cihazId];
    if (!tanim) return;
    kurulumKaydet(sunucuAdresi, baslangicJson, cihazId);
    const kalici = kaliciDurumuOku();
    const m = new CihazMotoru(tanim, baslangic, kalici);
    m.agTuru = etkinAg;
    m.pilDuzeyi = etkinPil;
    motorRef.current = m;
    setSeciliKullanici(Object.keys(baslangic.kullanicilar)[0] ?? '');
    setSeciliMalzeme(Object.keys(baslangic.malzemeler)[0] ?? '');
    setKuruluMu(true);
    gorunumuYenile();
  };

  const islemKaydet = () => {
    const m = motorRef.current;
    if (!m) return;

    if (yazimdaKapanma) {
      const denetim = m.islemYap({
        tur: seciliTur,
        qrMetni,
        kullaniciId: seciliKullanici,
        malzemeId: seciliMalzeme,
        adet,
        yazimdaKapanma: true
      });
      if (!denetim.basarili && denetim.kod === 'UYGULAMA_KAPANDI') {
        BackHandler.exitApp();
        return;
      }
      if (!denetim.basarili) {
        setSonIslemMesaji({
          baslik: `İşlem Reddedildi (${denetim.kod})`,
          detay: HATA_ACIKLAMALARI[denetim.kod],
          hataMi: true
        });
        return;
      }
    }

    const sonuc = m.islemYap({
      tur: seciliTur,
      qrMetni,
      kullaniciId: seciliKullanici,
      malzemeId: seciliMalzeme,
      adet,
      yazimdaKapanma: false,
      atomikYazimHook: (durum) => kaliciDurumuAtomikKaydet(durum)
    });

    if (sonuc.basarili) {
      gorunumuYenile();
      setSonIslemMesaji({
        baslik: `Yerel Kayıt Başarılı (${sonuc.islem.islem_id})`,
        detay: `Saat: ${sonuc.islem.saat} • Durum: YEREL`,
        hataMi: false
      });
    } else {
      setSonIslemMesaji({
        baslik: `İşlem Reddedildi (${sonuc.kod})`,
        detay: HATA_ACIKLAMALARI[sonuc.kod],
        hataMi: true
      });
    }
  };

  const senkronYap = async (otomatik = false) => {
    const m = motorRef.current;
    if (!m || senkronCalisiyor) return;
    m.agTuru = etkinAg;
    m.pilDuzeyi = etkinPil;
    setSenkronCalisiyor(true);

    const simdiSn = Math.floor(Date.now() / 1000);
    try {
      const sonuc = await m.senkronizeEt(simdiSn, yanitKaybi, (gonderilecekler) =>
        sunucuyaSenkronGonder(sunucuAdresi, gonderilecekler, yanitKaybi)
      );

      if (sonuc.basarili) {
        kaliciDurumuAtomikKaydet(m.kaliciDurum());
        gorunumuYenile();
        if (sonuc.degisenler.length > 0) {
          setGeriAlinanlar(sonuc.degisenler);
        }
        setSonSenkronMesaji({
          baslik: otomatik ? 'Otomatik Senkronizasyon Tamamlandı' : 'Senkronizasyon Tamamlandı',
          detay: `Gönderilen: ${sonuc.gonderilen}, Tekrar: ${sonuc.tekrar}, Alınan: ${sonuc.alinan}, Kalan: ${sonuc.kalan}`,
          hataMi: false
        });
      } else {
        const kalanSn = Math.max(0, m.sonrakiDeneme - simdiSn);
        const ek = sonuc.kod === 'ERKEN_DENEME' ? ` (${kalanSn} sn kaldı)` : '';
        setSonSenkronMesaji({
          baslik: `Senkronizasyon Reddedildi (${sonuc.kod})`,
          detay: `${HATA_ACIKLAMALARI[sonuc.kod]}${ek}`,
          hataMi: true
        });
      }
    } catch (e: any) {
      setSonSenkronMesaji({
        baslik: 'Sunucu Bağlantı Hatası',
        detay: e?.message ?? 'Sunucuya ulaşılamadı.',
        hataMi: true
      });
    } finally {
      setSenkronCalisiyor(false);
    }
  };

  const kameraAc = async () => {
    if (!kameraIzni?.granted) {
      const res = await izinIste();
      if (!res.granted) {
        Alert.alert('İzin Gerekli', 'QR kod okutmak için kamera izni vermelisiniz.');
        return;
      }
    }
    setKameraAcik(true);
  };

  if (!hazir) return null;

  // KURULUM EKRANI
  if (!kuruluMu) {
    return (
      <SafeAreaView style={styles.container}>
        <ScrollView contentContainerStyle={styles.scrollPad}>
          <Text style={styles.baslik}>Ekipman Takip Kurulumu</Text>
          <Text style={styles.altYazi}>
            İlk açılışta başlangıç verisini almak için sunucuya bağlanın ve bu tableti seçin.
          </Text>

          <TextInput
            style={styles.input}
            value={sunucuAdresi}
            onChangeText={setSunucuAdresi}
            placeholder="http://10.0.2.2:8080"
            autoCapitalize="none"
          />

          <TouchableOpacity style={styles.anaButon} onPress={sunucudanVeriAl} disabled={yukleniyor}>
            <Text style={styles.anaButonYazi}>
              {yukleniyor ? 'Bağlanılıyor...' : 'Başlangıç Verisini Al'}
            </Text>
          </TouchableOpacity>

          {kurulumHatasi && (
            <View style={[styles.mesajKart, styles.hataKart]}>
              <Text style={styles.hataYazi}>{kurulumHatasi}</Text>
            </View>
          )}

          {baslangic && (
            <View style={{ marginTop: 16, gap: 10 }}>
              <Text style={styles.bolumBaslik}>Cihaz Seçin</Text>
              {Object.values(baslangic.cihazlar).map((c) => (
                <TouchableOpacity key={c.id} style={styles.kart} onPress={() => cihazSec(c.id)}>
                  <Text style={styles.kartBaslik}>{c.id} (No: {c.no})</Text>
                  <Text style={styles.altYazi}>{c.ad}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    );
  }

  const cihazTanim = motorRef.current?.tanim;

  return (
    <SafeAreaView style={styles.container}>
      {/* DURUM SATIRI (Her ekranda gorunur) */}
      <View style={styles.durumSatiri}>
        <View style={styles.durumUst}>
          <View>
            <Text style={styles.durumBaslik}>{cihazTanim?.id} • {cihazTanim?.ad}</Text>
            <Text style={styles.durumAlt}>Mantıksal Saat: {saat}</Text>
          </View>
          <TouchableOpacity
            style={styles.senkronMiniButon}
            onPress={() => senkronYap(false)}
            disabled={senkronCalisiyor}
          >
            <Text style={styles.senkronMiniYazi}>
              {senkronCalisiyor ? '...' : `Senkron (${bekleyenler.length})`}
            </Text>
          </TouchableOpacity>
        </View>
        <View style={styles.durumBilgiler}>
          <Text style={styles.durumEtiket}>Ağ: {etkinAg}</Text>
          <Text style={styles.durumEtiket}>Pil: %{etkinPil}</Text>
          <Text style={styles.durumEtiket}>Bekleyen: {bekleyenler.length}</Text>
        </View>
      </View>

      {/* GERI ALINAN ISLEMLER UYARISI */}
      {geriAlinanlar.length > 0 && (
        <View style={[styles.mesajKart, styles.hataKart, { margin: 12 }]}>
          <Text style={styles.hataBaslik}>Geri Alınan İşlemler!</Text>
          {geriAlinanlar.map((g) => (
            <Text key={g.islem_id} style={styles.hataYazi}>
              • {g.islem_id}: {g.hata_kodu} — {g.hata_kodu ? HATA_ACIKLAMALARI[g.hata_kodu] : ''}
            </Text>
          ))}
          <TouchableOpacity onPress={() => setGeriAlinanlar([])} style={{ marginTop: 6 }}>
            <Text style={{ color: '#991B1B', fontWeight: 'bold' }}>Kapat</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* ICERIK */}
      <ScrollView contentContainerStyle={styles.scrollPad}>
        {sekme === 'islem' && baslangic && (
          <View style={{ gap: 12 }}>
            <View style={styles.chipSatiri}>
              {([
                ['ODUNC', 'Ödünç Ver'],
                ['IADE', 'İade Al'],
                ['TUKET', 'Tüket'],
                ['STOK_EKLE', 'Stok Ekle']
              ] as [IslemTuru, string][]).map(([tur, etiket]) => (
                <TouchableOpacity
                  key={tur}
                  style={[styles.chip, seciliTur === tur && styles.chipSecili]}
                  onPress={() => setSeciliTur(tur)}
                >
                  <Text style={[styles.chipYazi, seciliTur === tur && styles.chipYaziSecili]}>{etiket}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {(seciliTur === 'ODUNC' || seciliTur === 'IADE') ? (
              <View style={styles.kart}>
                <View style={styles.satirArasi}>
                  <Text style={styles.bolumBaslik}>Ekipman QR Kodu</Text>
                  <TouchableOpacity style={styles.kucukButon} onPress={kameraAc}>
                    <Text style={styles.kucukButonYazi}>Kamera ile Okut</Text>
                  </TouchableOpacity>
                </View>
                <TextInput
                  style={styles.input}
                  value={qrMetni}
                  onChangeText={setQrMetni}
                  placeholder="QR Metni (örn: EKP-E1-18)"
                  autoCapitalize="characters"
                />
                {seciliTur === 'ODUNC' && (
                  <>
                    <Text style={styles.bolumBaslik}>Kullanıcı Seçin</Text>
                    <View style={styles.chipSatiri}>
                      {Object.values(baslangic.kullanicilar).map((u) => (
                        <TouchableOpacity
                          key={u.id}
                          style={[styles.chip, seciliKullanici === u.id && styles.chipSecili]}
                          onPress={() => setSeciliKullanici(u.id)}
                        >
                          <Text style={[styles.chipYazi, seciliKullanici === u.id && styles.chipYaziSecili]}>
                            {u.id} • {u.ad}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </>
                )}
              </View>
            ) : (
              <View style={styles.kart}>
                <Text style={styles.bolumBaslik}>Malzeme Seçin</Text>
                <View style={styles.chipSatiri}>
                  {Object.values(baslangic.malzemeler).map((m) => {
                    const stok = gorunum?.stoklar[m.id] ?? m.stok;
                    return (
                      <TouchableOpacity
                        key={m.id}
                        style={[styles.chip, seciliMalzeme === m.id && styles.chipSecili]}
                        onPress={() => setSeciliMalzeme(m.id)}
                      >
                        <Text style={[styles.chipYazi, seciliMalzeme === m.id && styles.chipYaziSecili]}>
                          {m.id} • {m.ad} (Stok: {stok})
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
                <Text style={styles.bolumBaslik}>Adet</Text>
                <View style={styles.adetSatiri}>
                  <TouchableOpacity style={styles.adetBtn} onPress={() => setAdet(Math.max(1, adet - 1))}>
                    <Text style={styles.adetBtnYazi}>-</Text>
                  </TouchableOpacity>
                  <Text style={styles.adetDeger}>{adet}</Text>
                  <TouchableOpacity style={styles.adetBtn} onPress={() => setAdet(adet + 1)}>
                    <Text style={styles.adetBtnYazi}>+</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            <TouchableOpacity style={styles.anaButon} onPress={islemKaydet}>
              <Text style={styles.anaButonYazi}>İşlemi Kaydet</Text>
            </TouchableOpacity>

            {sonIslemMesaji && (
              <View style={[styles.mesajKart, sonIslemMesaji.hataMi ? styles.hataKart : styles.basariKart]}>
                <Text style={sonIslemMesaji.hataMi ? styles.hataBaslik : styles.basariBaslik}>
                  {sonIslemMesaji.baslik}
                </Text>
                <Text style={sonIslemMesaji.hataMi ? styles.hataYazi : styles.basariYazi}>
                  {sonIslemMesaji.detay}
                </Text>
              </View>
            )}
          </View>
        )}

        {sekme === 'durum' && baslangic && (
          <View style={{ gap: 12 }}>
            <Text style={styles.bolumBaslik}>Ekipmanlar (Yerel Görünüm)</Text>
            <View style={styles.kart}>
              {Object.values(baslangic.ekipmanlar).map((e) => {
                const sahip = gorunum?.ekipmanlar[e.id];
                return (
                  <View key={e.id} style={styles.satirArasi}>
                    <Text>{e.id} • {e.ad}</Text>
                    <Text style={{ fontWeight: 'bold', color: sahip ? '#B45309' : '#15803D' }}>
                      {sahip ? `${baslangic.kullanicilar[sahip]?.ad ?? sahip} (${sahip})` : 'Boşta'}
                    </Text>
                  </View>
                );
              })}
            </View>

            <Text style={styles.bolumBaslik}>Malzeme Stokları (Yerel Görünüm)</Text>
            <View style={styles.kart}>
              {Object.values(baslangic.malzemeler).map((m) => {
                const stok = gorunum?.stoklar[m.id] ?? m.stok;
                return (
                  <View key={m.id} style={styles.satirArasi}>
                    <Text>{m.id} • {m.ad}</Text>
                    <Text style={{ fontWeight: 'bold' }}>{stok} adet</Text>
                  </View>
                );
              })}
            </View>

            <Text style={styles.bolumBaslik}>Bekleyen İşlemler ({bekleyenler.length})</Text>
            {bekleyenler.map((i) => (
              <View key={i.islem_id} style={[styles.kart, styles.satirArasi]}>
                <Text style={{ fontWeight: 'bold' }}>{i.islem_id} ({i.tur})</Text>
                <Text style={styles.rozetYerel}>YEREL</Text>
              </View>
            ))}

            <Text style={styles.bolumBaslik}>Bilinen Sunucu Kaydı ({bilinenler.length})</Text>
            {bilinenler.map((i) => (
              <View key={i.islem_id} style={[styles.kart, styles.satirArasi]}>
                <Text style={{ fontWeight: 'bold' }}>{i.islem_id} ({i.tur})</Text>
                <Text style={i.durum === 'KABUL' ? styles.rozetKabul : styles.rozetRed}>
                  {i.durum}{i.hata_kodu ? `: ${i.hata_kodu}` : ''}
                </Text>
              </View>
            ))}
          </View>
        )}

        {sekme === 'senkron' && (
          <View style={{ gap: 12 }}>
            <View style={styles.kart}>
              <Text style={styles.bolumBaslik}>Senkronizasyon Bilgisi</Text>
              <Text>Sunucu: {sunucuAdresi}</Text>
              <Text>Bekleyen İşlem: {bekleyenler.length}</Text>
              <Text>Ardışık Hata Sayısı: {motorRef.current?.hataSayisi ?? 0}</Text>
              <TouchableOpacity style={[styles.anaButon, { marginTop: 10 }]} onPress={() => senkronYap(false)}>
                <Text style={styles.anaButonYazi}>Şimdi Senkronize Et</Text>
              </TouchableOpacity>
            </View>
            {sonSenkronMesaji && (
              <View style={[styles.mesajKart, sonSenkronMesaji.hataMi ? styles.hataKart : styles.basariKart]}>
                <Text style={sonSenkronMesaji.hataMi ? styles.hataBaslik : styles.basariBaslik}>
                  {sonSenkronMesaji.baslik}
                </Text>
                <Text style={sonSenkronMesaji.hataMi ? styles.hataYazi : styles.basariYazi}>
                  {sonSenkronMesaji.detay}
                </Text>
              </View>
            )}
          </View>
        )}

        {sekme === 'deneme' && (
          <View style={{ gap: 12 }}>
            <View style={styles.kart}>
              <Text style={styles.bolumBaslik}>Ağ Türü (Sistem: {sistemAgi})</Text>
              <View style={styles.chipSatiri}>
                <TouchableOpacity
                  style={[styles.chip, denemeAgi === null && styles.chipSecili]}
                  onPress={() => setDenemeAgi(null)}
                >
                  <Text style={[styles.chipYazi, denemeAgi === null && styles.chipYaziSecili]}>Sistem</Text>
                </TouchableOpacity>
                {(['WIFI', 'MOBIL', 'YOK'] as AgTuru[]).map((ag) => (
                  <TouchableOpacity
                    key={ag}
                    style={[styles.chip, denemeAgi === ag && styles.chipSecili]}
                    onPress={() => setDenemeAgi(ag)}
                  >
                    <Text style={[styles.chipYazi, denemeAgi === ag && styles.chipYaziSecili]}>{ag}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.kart}>
              <Text style={styles.bolumBaslik}>
                Pil Düzeyi ({denemePili !== null ? `Elle: %${denemePili}` : `Sistem: %${sistemPili}`})
              </Text>
              <View style={styles.chipSatiri}>
                <TouchableOpacity
                  style={[styles.chip, denemePili === null && styles.chipSecili]}
                  onPress={() => setDenemePili(null)}
                >
                  <Text style={[styles.chipYazi, denemePili === null && styles.chipYaziSecili]}>Sistem</Text>
                </TouchableOpacity>
                {[10, 15, 50, 100].map((p) => (
                  <TouchableOpacity
                    key={p}
                    style={[styles.chip, denemePili === p && styles.chipSecili]}
                    onPress={() => setDenemePili(p)}
                  >
                    <Text style={[styles.chipYazi, denemePili === p && styles.chipYaziSecili]}>%{p}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.kart}>
              <View style={styles.satirArasi}>
                <Text style={styles.bolumBaslik}>Yanıt Kaybı Simülasyonu</Text>
                <Switch value={yanitKaybi} onValueChange={setYanitKaybi} />
              </View>
              <View style={styles.satirArasi}>
                <Text style={styles.bolumBaslik}>Yazım Sırasında Kapanma</Text>
                <Switch value={yazimdaKapanma} onValueChange={setYazimdaKapanma} />
              </View>
            </View>

            <TouchableOpacity
              style={[styles.anaButon, { backgroundColor: '#B91C1C' }]}
              onPress={() => {
                kurulumSifirla();
                motorRef.current = null;
                setKuruluMu(false);
              }}
            >
              <Text style={styles.anaButonYazi}>Cihaz Seçimini ve Yerel Veriyi Sıfırla</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      {/* ALT GEZINTI CUBUGU */}
      <View style={styles.altBar}>
        {([
          ['islem', 'İşlem'],
          ['durum', 'Durum'],
          ['senkron', 'Senkron'],
          ['deneme', 'Deneme']
        ] as [Sekme, string][]).map(([s, etiket]) => (
          <TouchableOpacity key={s} style={styles.altBarOge} onPress={() => setSekme(s)}>
            <Text style={[styles.altBarYazi, sekme === s && styles.altBarSecili]}>{etiket}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* QR KAMERA MODALI */}
      <Modal visible={kameraAcik} animationType="slide">
        <SafeAreaView style={{ flex: 1, backgroundColor: '#000' }}>
          <CameraView
            style={{ flex: 1 }}
            barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
            onBarcodeScanned={({ data }) => {
              setQrMetni(data);
              setKameraAcik(false);
            }}
          />
          <TouchableOpacity style={[styles.anaButon, { margin: 16 }]} onPress={() => setKameraAcik(false)}>
            <Text style={styles.anaButonYazi}>Kapat</Text>
          </TouchableOpacity>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  scrollPad: { padding: 16, gap: 12 },
  baslik: { fontSize: 22, fontWeight: 'bold', color: '#0F172A' },
  altYazi: { fontSize: 13, color: '#475569' },
  bolumBaslik: { fontSize: 15, fontWeight: 'bold', color: '#0F172A' },
  input: { backgroundColor: '#FFF', borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, padding: 10 },
  anaButon: { backgroundColor: '#0F766E', padding: 14, borderRadius: 10, alignItems: 'center' },
  anaButonYazi: { color: '#FFF', fontWeight: 'bold', fontSize: 15 },
  kucukButon: { backgroundColor: '#0F766E', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6 },
  kucukButonYazi: { color: '#FFF', fontSize: 12, fontWeight: 'bold' },
  kart: { backgroundColor: '#FFF', padding: 12, borderRadius: 10, borderWidth: 1, borderColor: '#E2E8F0', gap: 8 },
  kartBaslik: { fontSize: 15, fontWeight: 'bold', color: '#0F172A' },
  durumSatiri: { backgroundColor: '#1E293B', padding: 12, gap: 6 },
  durumUst: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  durumBaslik: { color: '#FFF', fontWeight: 'bold', fontSize: 15 },
  durumAlt: { color: '#94A3B8', fontSize: 12 },
  durumBilgiler: { flexDirection: 'row', gap: 14 },
  durumEtiket: { color: '#E2E8F0', fontSize: 12, fontWeight: '600' },
  senkronMiniButon: { borderWidth: 1, borderColor: '#94A3B8', borderRadius: 6, paddingHorizontal: 10, paddingVertical: 6 },
  senkronMiniYazi: { color: '#FFF', fontSize: 12, fontWeight: 'bold' },
  chipSatiri: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, backgroundColor: '#E2E8F0' },
  chipSecili: { backgroundColor: '#0F766E' },
  chipYazi: { color: '#0F172A', fontSize: 13 },
  chipYaziSecili: { color: '#FFF', fontWeight: 'bold' },
  satirArasi: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  adetSatiri: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  adetBtn: { backgroundColor: '#E2E8F0', width: 38, height: 38, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  adetBtnYazi: { fontSize: 18, fontWeight: 'bold' },
  adetDeger: { fontSize: 18, fontWeight: 'bold' },
  mesajKart: { padding: 12, borderRadius: 8 },
  hataKart: { backgroundColor: '#FEE2E2' },
  basariKart: { backgroundColor: '#DCFCE7' },
  hataBaslik: { color: '#991B1B', fontWeight: 'bold' },
  hataYazi: { color: '#991B1B', fontSize: 12 },
  basariBaslik: { color: '#166534', fontWeight: 'bold' },
  basariYazi: { color: '#166534', fontSize: 12 },
  rozetYerel: { backgroundColor: '#FEF3C7', color: '#92400E', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4, fontSize: 11, fontWeight: 'bold' },
  rozetKabul: { backgroundColor: '#DCFCE7', color: '#166534', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4, fontSize: 11, fontWeight: 'bold' },
  rozetRed: { backgroundColor: '#FEE2E2', color: '#991B1B', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4, fontSize: 11, fontWeight: 'bold' },
  altBar: { flexDirection: 'row', backgroundColor: '#FFF', borderTopWidth: 1, borderColor: '#E2E8F0' },
  altBarOge: { flex: 1, paddingVertical: 12, alignItems: 'center' },
  altBarYazi: { color: '#64748B', fontWeight: '600' },
  altBarSecili: { color: '#0F766E', fontWeight: 'bold' }
});
