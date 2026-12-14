import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  AppState,
  BackHandler,
  Easing,
  KeyboardAvoidingView,
  PanResponder,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View
} from 'react-native';
import NetInfo, { NetInfoStateType } from '@react-native-community/netinfo';
import * as Battery from 'expo-battery';
import { useCameraPermissions } from 'expo-camera';
import { Boxes, Home, RefreshCw, Settings, Users } from 'lucide-react-native';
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
import { DurumHeader } from './components/DurumHeader';
import { KurulumEkrani } from './components/KurulumEkrani';
import { QrTaramaModali } from './components/QrTaramaModali';
import { UstBildirim } from './components/UstBildirim';
import { AnaSayfaEkrani } from './screens/AnaSayfaEkrani';
import { AyarlarEkrani } from './screens/AyarlarEkrani';
import { EnvanterEkrani } from './screens/EnvanterEkrani';
import { IslemEkrani } from './screens/IslemEkrani';
import { KullanicilarEkrani } from './screens/KullanicilarEkrani';
import { SenkronEkrani } from './screens/SenkronEkrani';
import { RENKLER } from './theme';
import { EkranMesaji, Sekme, SonSenkronIstatistik } from './types';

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

  // Navigasyon ve Durum
  const { width: ekranGenisligi, height: ekranYuksekligi } = useWindowDimensions();
  const [sekme, setSekme] = useState<Sekme>('anasayfa');
  const [stackEkran, setStackEkran] = useState<'gecmis' | null>(null);
  const stackSlideX = useRef(new Animated.Value(0)).current;
  const [islemSheetAcik, setIslemSheetAcik] = useState(false);
  const sheetSlideY = useRef(new Animated.Value(0)).current;
  const sheetFade = useRef(new Animated.Value(0)).current;
  const [saat, setSaat] = useState(0);
  const [bekleyenler, setBekleyenler] = useState<Islem[]>([]);
  const [bilinenler, setBilinenler] = useState<Islem[]>([]);
  const [gorunum, setGorunum] = useState<SistemGorunumu | null>(null);

  // Sistem & Demo Kontrol Paneli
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
  const [sonIstatistik, setSonIstatistik] = useState<SonSenkronIstatistik | null>(null);
  const [geriAlinanlar, setGeriAlinanlar] = useState<Islem[]>([]);
  const [senkronCalisiyor, setSenkronCalisiyor] = useState(false);
  const [ustBildirim, setUstBildirim] = useState<EkranMesaji | null>(null);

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

  // Sistem ag, pil ve yasam dongusu dinleyicileri (yalnizca acilista bir kez baglanir)
  useEffect(() => {
    const appStateSub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active' && motorRef.current && !motorRef.current.acik) {
        motorRef.current.ac();
      }
    });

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
      appStateSub.remove();
      netUnsub();
      batSub.remove();
    };
  }, []);

  const stackAc = (hedef: 'gecmis') => {
    stackSlideX.setValue(ekranGenisligi);
    setStackEkran(hedef);
    Animated.timing(stackSlideX, {
      toValue: 0,
      duration: 320,
      easing: Easing.bezier(0.22, 1, 0.36, 1),
      useNativeDriver: true
    }).start();
  };

  const stackKapat = () => {
    if (stackEkran === null) return;
    Animated.timing(stackSlideX, {
      toValue: ekranGenisligi,
      duration: 280,
      easing: Easing.bezier(0.4, 0, 0.2, 1),
      useNativeDriver: true
    }).start(({ finished }) => {
      if (finished) {
        setStackEkran(null);
      }
    });
  };

  const islemSheetAc = (tur: IslemTuru) => {
    setSeciliTur(tur);
    sheetSlideY.setValue(ekranYuksekligi * 0.75);
    sheetFade.setValue(0);
    setIslemSheetAcik(true);
    Animated.parallel([
      Animated.timing(sheetFade, {
        toValue: 1,
        duration: 240,
        useNativeDriver: true
      }),
      Animated.timing(sheetSlideY, {
        toValue: 0,
        duration: 320,
        easing: Easing.bezier(0.22, 1, 0.36, 1),
        useNativeDriver: true
      })
    ]).start();
  };

  const islemSheetKapatRef = useRef<() => void>(() => {});

  const islemSheetKapat = () => {
    if (!islemSheetAcik) return;
    Animated.parallel([
      Animated.timing(sheetFade, {
        toValue: 0,
        duration: 220,
        useNativeDriver: true
      }),
      Animated.timing(sheetSlideY, {
        toValue: ekranYuksekligi * 0.75,
        duration: 260,
        easing: Easing.bezier(0.4, 0, 0.2, 1),
        useNativeDriver: true
      })
    ]).start(({ finished }) => {
      if (finished) {
        setIslemSheetAcik(false);
      }
    });
  };
  islemSheetKapatRef.current = islemSheetKapat;

  const sheetPanResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, gs) => Math.abs(gs.dy) > 4,
      onPanResponderMove: (_, gs) => {
        if (gs.dy > 0) {
          sheetSlideY.setValue(gs.dy);
        }
      },
      onPanResponderRelease: (_, gs) => {
        if (gs.dy > 80 || gs.vy > 0.6) {
          islemSheetKapatRef.current();
        } else {
          Animated.spring(sheetSlideY, {
            toValue: 0,
            useNativeDriver: true,
            damping: 20,
            stiffness: 220
          }).start();
        }
      }
    })
  ).current;

  // Fiziksel geri tusu ile acik sheet veya stack ekrani kapatma
  useEffect(() => {
    const backSub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (kameraAcik) return false;
      if (islemSheetAcik) {
        islemSheetKapat();
        return true;
      }
      if (stackEkran !== null) {
        stackKapat();
        return true;
      }
      return false;
    });
    return () => backSub.remove();
  }, [stackEkran, islemSheetAcik, kameraAcik]);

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
        setUstBildirim({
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
      setUstBildirim({
        baslik: `Yerel Kayıt Başarılı (${sonuc.islem.islem_id})`,
        detay: `Mantıksal Saat: ${sonuc.islem.saat} • Durum: YEREL`,
        hataMi: false
      });
    } else {
      setUstBildirim({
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
        const simdiEtiket = new Date().toLocaleTimeString('tr-TR', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit'
        });
        setSonIstatistik({
          gonderilen: sonuc.gonderilen,
          alinan: sonuc.alinan,
          tekrar: sonuc.tekrar,
          kalan: sonuc.kalan,
          saat: sonuc.saat,
          zamanEtiketi: simdiEtiket
        });
        const senkronBildirim: EkranMesaji = {
          baslik: otomatik ? 'Otomatik Senkronizasyon Tamamlandı' : 'Senkronizasyon Tamamlandı',
          detay:
            sonuc.degisenler.length > 0
              ? `${sonuc.degisenler.length} işlem geri alındı! Gönderilen: ${sonuc.gonderilen}, Alınan: ${sonuc.alinan}`
              : `Gönderilen: ${sonuc.gonderilen}, Alınan: ${sonuc.alinan}, Tekrar: ${sonuc.tekrar}, Kalan: ${sonuc.kalan}`,
          hataMi: sonuc.degisenler.length > 0
        };
        setUstBildirim(senkronBildirim);
      } else {
        const kalanSn = Math.max(0, m.sonrakiDeneme - simdiSn);
        const ek = sonuc.kod === 'ERKEN_DENEME' ? ` (${kalanSn} sn kaldı)` : '';
        const hataBildirim: EkranMesaji = {
          baslik: `Senkronizasyon Reddedildi (${sonuc.kod})`,
          detay: `${HATA_ACIKLAMALARI[sonuc.kod]}${ek}`,
          hataMi: true
        };
        setUstBildirim(hataBildirim);
      }
    } catch (e: any) {
      const baglantiHata: EkranMesaji = {
        baslik: 'Sunucu Bağlantı Hatası',
        detay: e?.message ?? 'Sunucuya ulaşılamadı.',
        hataMi: true
      };
      setUstBildirim(baglantiHata);
    } finally {
      setSenkronCalisiyor(false);
    }
  };

  const kameraAc = async () => {
    try {
      if (!kameraIzni?.granted) {
        const res = await izinIste();
        if (!res?.granted) {
          Alert.alert(
            'Kamera İzni Gerekli',
            'QR kod okutmak için telefon ayarlarından Expo Go / LabTrack kamera iznini açmalısınız.'
          );
          return;
        }
      }
      setKameraAcik(true);
    } catch (e: any) {
      Alert.alert('Kamera Hatası', e?.message ?? 'Kamera başlatılamadı.');
    }
  };

  if (!hazir) return null;

  if (!kuruluMu || !baslangic) {
    return (
      <>
        <StatusBar barStyle="dark-content" backgroundColor={RENKLER.background} />
        <KurulumEkrani
          sunucuAdresi={sunucuAdresi}
          onSunucuAdresiDegis={setSunucuAdresi}
          onVeriAl={sunucudanVeriAl}
          yukleniyor={yukleniyor}
          hata={kurulumHatasi}
          baslangic={baslangic}
          onCihazSec={cihazSec}
        />
      </>
    );
  }

  const cihazTanim = motorRef.current?.tanim;
  const pilEsigi = baslangic.ayarlar.pilEsigi;

  return (
    <SafeAreaView style={styles.kapsayici}>
      <StatusBar barStyle="light-content" backgroundColor={RENKLER.primary} />

      <DurumHeader
        etkinAg={etkinAg}
        etkinPil={etkinPil}
        pilEsigi={pilEsigi}
        bekleyenSayisi={bekleyenler.length}
        saat={saat}
        onGeri={stackEkran !== null ? stackKapat : undefined}
        baslik={stackEkran === 'gecmis' ? 'İşlem Geçmişi & Senkron' : undefined}
      />

      <View style={styles.icerikKapsayici}>
        <ScrollView contentContainerStyle={styles.icerik} showsVerticalScrollIndicator={false}>
          {sekme === 'anasayfa' && (
            <AnaSayfaEkrani
              cihaz={cihazTanim}
              baslangic={baslangic}
              gorunum={gorunum}
              bekleyenler={bekleyenler}
              bilinenler={bilinenler}
              onHizliIslem={islemSheetAc}
              onTumGecmis={() => stackAc('gecmis')}
            />
          )}

          {sekme === 'envanter' && (
            <EnvanterEkrani baslangic={baslangic} gorunum={gorunum} />
          )}

          {sekme === 'kullanicilar' && (
            <KullanicilarEkrani baslangic={baslangic} gorunum={gorunum} />
          )}

          {sekme === 'ayarlar' && (
            <AyarlarEkrani
              cihaz={cihazTanim}
              sunucuAdresi={sunucuAdresi}
              sistemAgi={sistemAgi}
              denemeAgi={denemeAgi}
              onDenemeAgiDegis={setDenemeAgi}
              sistemPili={sistemPili}
              denemePili={denemePili}
              pilEsigi={pilEsigi}
              onDenemePiliDegis={setDenemePili}
              yanitKaybi={yanitKaybi}
              onYanitKaybiDegis={setYanitKaybi}
              yazimdaKapanma={yazimdaKapanma}
              onYazimdaKapanmaDegis={setYazimdaKapanma}
              onKurulumSifirla={() => {
                kurulumSifirla();
                motorRef.current = null;
                setStackEkran(null);
                setKuruluMu(false);
              }}
            />
          )}
        </ScrollView>

        {stackEkran === 'gecmis' && (
          <Animated.View
            style={[
              styles.stackKatman,
              { transform: [{ translateX: stackSlideX }] }
            ]}
          >
            <ScrollView contentContainerStyle={styles.icerik} showsVerticalScrollIndicator={false}>
              <SenkronEkrani
                sunucuAdresi={sunucuAdresi}
                baslangic={baslangic}
                etkinAg={etkinAg}
                etkinPil={etkinPil}
                pilEsigi={pilEsigi}
                hataSayisi={motorRef.current?.hataSayisi ?? 0}
                bekleyenler={bekleyenler}
                bilinenler={bilinenler}
                senkronCalisiyor={senkronCalisiyor}
                sonIstatistik={sonIstatistik}
                geriAlinanlar={geriAlinanlar}
                onGeriAlinanlariKapat={() => setGeriAlinanlar([])}
                onSenkronBas={() => senkronYap(false)}
              />
            </ScrollView>
          </Animated.View>
        )}

        {/* Alttan Acilan Yarim Ekran Islem Sheet'i */}
        {islemSheetAcik && (
          <Animated.View style={[styles.sheetArka, { opacity: sheetFade }]}>
            <Pressable style={StyleSheet.absoluteFillObject} onPress={islemSheetKapat} />
            <KeyboardAvoidingView
              behavior={Platform.OS === 'ios' ? 'padding' : undefined}
              style={{ width: '100%' }}
            >
              <Animated.View
                style={[
                  styles.sheetPanel,
                  {
                    height: ekranYuksekligi * 0.63,
                    transform: [{ translateY: sheetSlideY }]
                  }
                ]}
              >
                <View {...sheetPanResponder.panHandlers} style={styles.sheetSurukleAlani}>
                  <View style={styles.sheetTutamac} />
                  <Text style={styles.sheetBaslik}>Yeni İşlem</Text>
                </View>

                <ScrollView
                  showsVerticalScrollIndicator={false}
                  nestedScrollEnabled
                  contentContainerStyle={{ paddingBottom: 16 }}
                >
                  <IslemEkrani
                    baslangic={baslangic}
                    gorunum={gorunum}
                    seciliTur={seciliTur}
                    onTurDegis={setSeciliTur}
                    qrMetni={qrMetni}
                    onQrDegis={setQrMetni}
                    onKameraAc={kameraAc}
                    seciliKullanici={seciliKullanici}
                    onKullaniciDegis={setSeciliKullanici}
                    seciliMalzeme={seciliMalzeme}
                    onMalzemeDegis={setSeciliMalzeme}
                    adet={adet}
                    onAdetDegis={setAdet}
                    onKaydet={islemKaydet}
                  />
                </ScrollView>
              </Animated.View>
            </KeyboardAvoidingView>
          </Animated.View>
        )}
      </View>

      {/* ALT NAVIGASYON (Ortada Yukseltilmis Senkron Butonu) */}
      <View style={styles.altBar}>
        {(
          [
            ['anasayfa', 'Ana Sayfa', Home],
            ['envanter', 'Envanter', Boxes]
          ] as const
        ).map(([kod, etiket, Ikon]) => {
          const aktif = stackEkran === null && !islemSheetAcik && sekme === kod;
          const renk = aktif ? RENKLER.secondary : RENKLER.secondaryText;
          return (
            <TouchableOpacity
              key={kod}
              style={styles.altBarOge}
              onPress={() => {
                setIslemSheetAcik(false);
                setStackEkran(null);
                setSekme(kod);
              }}
              activeOpacity={0.75}
            >
              <Ikon size={20} color={renk} strokeWidth={aktif ? 2.4 : 1.9} />
              <Text style={[styles.altBarYazi, { color: renk }, aktif && styles.altBarAktifYazi]} numberOfLines={1}>
                {etiket}
              </Text>
            </TouchableOpacity>
          );
        })}

        <View style={styles.ortaButonSarici}>
          <TouchableOpacity
            style={[styles.ortaSenkronBtn, senkronCalisiyor && { opacity: 0.8 }]}
            onPress={() => senkronYap(false)}
            disabled={senkronCalisiyor}
            activeOpacity={0.85}
          >
            {senkronCalisiyor ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <RefreshCw size={22} color="#FFFFFF" strokeWidth={2.4} />
            )}
            {bekleyenler.length > 0 && (
              <View style={styles.ortaRozet}>
                <Text style={styles.ortaRozetYazi}>{bekleyenler.length}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {(
          [
            ['kullanicilar', 'Kullanıcılar', Users],
            ['ayarlar', 'Ayarlar', Settings]
          ] as const
        ).map(([kod, etiket, Ikon]) => {
          const aktif = stackEkran === null && !islemSheetAcik && sekme === kod;
          const renk = aktif ? RENKLER.secondary : RENKLER.secondaryText;
          return (
            <TouchableOpacity
              key={kod}
              style={styles.altBarOge}
              onPress={() => {
                setIslemSheetAcik(false);
                setStackEkran(null);
                setSekme(kod);
              }}
              activeOpacity={0.75}
            >
              <Ikon size={20} color={renk} strokeWidth={aktif ? 2.4 : 1.9} />
              <Text style={[styles.altBarYazi, { color: renk }, aktif && styles.altBarAktifYazi]} numberOfLines={1}>
                {etiket}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <QrTaramaModali
        gorunur={kameraAcik}
        onOkundu={(data) => {
          setQrMetni(data);
          setKameraAcik(false);
        }}
        onKapat={() => setKameraAcik(false)}
      />

      <UstBildirim
        mesaj={ustBildirim}
        onKapat={() => setUstBildirim(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  kapsayici: {
    flex: 1,
    backgroundColor: RENKLER.background
  },
  icerikKapsayici: {
    flex: 1,
    position: 'relative'
  },
  stackKatman: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: RENKLER.background,
    zIndex: 10
  },
  sheetArka: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(30, 36, 25, 0.45)',
    justifyContent: 'flex-end',
    zIndex: 20
  },
  sheetPanel: {
    backgroundColor: RENKLER.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 16,
    paddingTop: 10
  },
  sheetSurukleAlani: {
    alignItems: 'center',
    paddingTop: 2,
    paddingBottom: 12,
    gap: 8
  },
  sheetTutamac: {
    width: 42,
    height: 4,
    borderRadius: 2,
    backgroundColor: RENKLER.border
  },
  sheetBaslik: {
    fontSize: 17,
    fontWeight: '800',
    color: RENKLER.text
  },
  icerik: {
    padding: 16,
    paddingBottom: 28
  },
  altBar: {
    flexDirection: 'row',
    backgroundColor: RENKLER.surface,
    borderTopWidth: 1,
    borderTopColor: RENKLER.border,
    paddingVertical: 8,
    paddingHorizontal: 4
  },
  altBarOge: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingVertical: 4
  },
  altBarYazi: {
    fontSize: 11,
    fontWeight: '600'
  },
  altBarAktifYazi: {
    fontWeight: '800'
  },
  ortaButonSarici: {
    width: 68,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -22
  },
  ortaSenkronBtn: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: RENKLER.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: RENKLER.surface,
    elevation: 4
  },
  ortaRozet: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: RENKLER.warning,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4
  },
  ortaRozetYazi: {
    color: RENKLER.primary,
    fontSize: 11,
    fontWeight: '800'
  }
});
