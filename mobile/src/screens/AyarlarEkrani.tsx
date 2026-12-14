import React, { useRef, useState } from 'react';
import {
  PanResponder,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { Battery, RotateCcw, ShieldAlert, Tablet, Wifi } from 'lucide-react-native';
import { AgTuru, CihazTanimi } from '@ekipman/core';
import { GOLGE, RENKLER, ortakStiller } from '../theme';

interface AyarlarEkraniProps {
  cihaz?: CihazTanimi;
  sunucuAdresi: string;
  sistemAgi: AgTuru;
  denemeAgi: AgTuru | null;
  onDenemeAgiDegis: (ag: AgTuru | null) => void;
  sistemPili: number;
  denemePili: number | null;
  pilEsigi: number;
  onDenemePiliDegis: (pil: number | null) => void;
  yanitKaybi: boolean;
  onYanitKaybiDegis: (deger: boolean) => void;
  yazimdaKapanma: boolean;
  onYazimdaKapanmaDegis: (deger: boolean) => void;
  onKurulumSifirla: () => void;
}

const AG_SECENEKLERI: { deger: AgTuru | null; etiket: string }[] = [
  { deger: null, etiket: 'Sistem' },
  { deger: 'WIFI', etiket: 'Wi-Fi' },
  { deger: 'MOBIL', etiket: 'Mobil' },
  { deger: 'YOK', etiket: 'Yok' }
];

export function AyarlarEkrani({
  cihaz,
  sunucuAdresi,
  sistemAgi,
  denemeAgi,
  onDenemeAgiDegis,
  sistemPili,
  denemePili,
  pilEsigi,
  onDenemePiliDegis,
  yanitKaybi,
  onYanitKaybiDegis,
  yazimdaKapanma,
  onYazimdaKapanmaDegis,
  onKurulumSifirla
}: AyarlarEkraniProps) {
  const etkinPil = denemePili ?? sistemPili;
  const pilDusuk = etkinPil < pilEsigi;

  const [cubukGenisligi, setCubukGenisligi] = useState(1);
  const cubukXRef = useRef(0);
  const cubukGenislikRef = useRef(1);
  const onPilRef = useRef(onDenemePiliDegis);
  onPilRef.current = onDenemePiliDegis;

  const xTenPileCevir = (pageX: number) => {
    const oran = (pageX - cubukXRef.current) / Math.max(1, cubukGenislikRef.current);
    const yuzde = Math.round(Math.max(0, Math.min(1, oran)) * 100);
    onPilRef.current(yuzde);
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (evt) => xTenPileCevir(evt.nativeEvent.pageX),
      onPanResponderMove: (evt) => xTenPileCevir(evt.nativeEvent.pageX)
    })
  ).current;

  const dolulukRenk = pilDusuk ? RENKLER.warning : RENKLER.secondary;
  const basparmakSol = Math.max(0, Math.min(cubukGenisligi - 24, (etkinPil / 100) * cubukGenisligi - 12));

  return (
    <View style={{ gap: 16 }}>
      {/* Ag ve Pil Kontrolleri */}
      <View style={[ortakStiller.kart, { gap: 18 }]}>
        {/* Ag Secimi */}
        <View style={{ gap: 10 }}>
          <View style={styles.satirBaslik}>
            <View style={styles.ikonBalon}>
              <Wifi size={16} color={RENKLER.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={ortakStiller.bolumBaslik}>Ağ Türü</Text>
              <Text style={ortakStiller.altMetin}>Sistem: {sistemAgi}</Text>
            </View>
          </View>

          <View style={styles.segmentKapsul}>
            {AG_SECENEKLERI.map(({ deger, etiket }) => {
              const aktif = denemeAgi === deger;
              return (
                <TouchableOpacity
                  key={etiket}
                  style={[styles.segmentOge, aktif && styles.segmentOgeAktif]}
                  onPress={() => onDenemeAgiDegis(deger)}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.segmentYazi, aktif && styles.segmentYaziAktif]}>
                    {etiket}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <View style={styles.ayirici} />

        {/* Surgulu Pil Secimi */}
        <View style={{ gap: 10 }}>
          <View style={styles.satirArasi}>
            <View style={styles.satirBaslik}>
              <View style={styles.ikonBalon}>
                <Battery size={16} color={RENKLER.primary} />
              </View>
              <View>
                <Text style={ortakStiller.bolumBaslik}>Pil Düzeyi: %{etkinPil}</Text>
                <Text style={ortakStiller.altMetin}>
                  Eşik: %{pilEsigi} • {denemePili !== null ? 'Elle ayarlı' : `Sistem (%${sistemPili})`}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              style={[styles.sistemPill, denemePili === null && styles.sistemPillAktif]}
              onPress={() => onDenemePiliDegis(null)}
              activeOpacity={0.8}
            >
              <Text
                style={[styles.sistemPillYazi, denemePili === null && styles.sistemPillYaziAktif]}
              >
                Sistem
              </Text>
            </TouchableOpacity>
          </View>

          {/* Surgu Alani */}
          <View
            style={styles.sliderAlani}
            onLayout={(e) => {
              const w = e.nativeEvent.layout.width;
              cubukGenislikRef.current = w;
              setCubukGenisligi(w);
              e.target.measureInWindow((x) => {
                cubukXRef.current = x;
              });
            }}
            {...panResponder.panHandlers}
          >
            <View style={styles.sliderRay}>
              <View
                style={[
                  styles.sliderDolgu,
                  { width: `${etkinPil}%`, backgroundColor: dolulukRenk }
                ]}
              />
              {/* Pil Esigi Isaretcisi */}
              <View style={[styles.esikCizgisi, { left: `${pilEsigi}%` }]} />
            </View>

            <View
              style={[
                styles.sliderTopuz,
                GOLGE,
                { left: basparmakSol, borderColor: dolulukRenk }
              ]}
            />
          </View>

          <View style={styles.sliderAltEtiketler}>
            <Text style={styles.olcekYazi}>%0</Text>
            <Text style={[styles.olcekYazi, { color: RENKLER.warning }]}>Eşik (%{pilEsigi})</Text>
            <Text style={styles.olcekYazi}>%100</Text>
          </View>
        </View>
      </View>

      {/* Simulasyon Anahtarlari */}
      <View style={[ortakStiller.kart, { gap: 14 }]}>
        <View style={styles.satirBaslik}>
          <View style={[styles.ikonBalon, { backgroundColor: RENKLER.warningSoft }]}>
            <ShieldAlert size={16} color={RENKLER.warning} />
          </View>
          <Text style={ortakStiller.bolumBaslik}>Test Simülasyonları</Text>
        </View>

        <View style={styles.switchSatir}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.switchBaslik}>Yanıt Kaybı</Text>
            <Text style={ortakStiller.altMetin}>
              Sunucu işler ancak yanıt işlenmeden atılır
            </Text>
          </View>
          <Switch
            value={yanitKaybi}
            onValueChange={onYanitKaybiDegis}
            trackColor={{ false: RENKLER.border, true: RENKLER.secondary }}
          />
        </View>

        <View style={styles.ayirici} />

        <View style={styles.switchSatir}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.switchBaslik}>Yazım Sırasında Kapanma</Text>
            <Text style={ortakStiller.altMetin}>
              İşlem kaydedilmeden uygulama sonlandırılır
            </Text>
          </View>
          <Switch
            value={yazimdaKapanma}
            onValueChange={onYazimdaKapanmaDegis}
            trackColor={{ false: RENKLER.border, true: RENKLER.error }}
          />
        </View>
      </View>

      {/* Terminal Bilgisi ve Sifirlama */}
      <View style={[ortakStiller.kart, { gap: 12 }]}>
        <View style={styles.satirBaslik}>
          <View style={styles.ikonBalon}>
            <Tablet size={16} color={RENKLER.primary} />
          </View>
          <Text style={ortakStiller.bolumBaslik}>Terminal</Text>
        </View>

        <View style={styles.bilgiSatiri}>
          <Text style={ortakStiller.altMetin}>Cihaz</Text>
          <Text style={styles.bilgiDeger} numberOfLines={1}>
            {cihaz ? `${cihaz.id} • ${cihaz.ad}` : '-'}
          </Text>
        </View>

        <View style={styles.bilgiSatiri}>
          <Text style={ortakStiller.altMetin}>Sunucu</Text>
          <Text style={styles.bilgiDeger} numberOfLines={1}>
            {sunucuAdresi}
          </Text>
        </View>

        <TouchableOpacity style={styles.sifirlaBtn} onPress={onKurulumSifirla} activeOpacity={0.85}>
          <RotateCcw size={15} color={RENKLER.error} />
          <Text style={styles.sifirlaYazi}>Cihaz Seçimini ve Yerel Veriyi Sıfırla</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  satirArasi: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10
  },
  satirBaslik: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10
  },
  ikonBalon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: RENKLER.background,
    alignItems: 'center',
    justifyContent: 'center'
  },
  ayirici: {
    height: 1,
    backgroundColor: RENKLER.border
  },
  segmentKapsul: {
    flexDirection: 'row',
    backgroundColor: RENKLER.muted,
    padding: 4,
    borderRadius: 12,
    gap: 4
  },
  segmentOge: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 9,
    alignItems: 'center'
  },
  segmentOgeAktif: {
    backgroundColor: RENKLER.surface
  },
  segmentYazi: {
    fontSize: 12,
    fontWeight: '600',
    color: RENKLER.secondaryText
  },
  segmentYaziAktif: {
    color: RENKLER.primary,
    fontWeight: '700'
  },
  sistemPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: RENKLER.background,
    borderWidth: 1,
    borderColor: RENKLER.border
  },
  sistemPillAktif: {
    backgroundColor: RENKLER.secondary,
    borderColor: RENKLER.secondary
  },
  sistemPillYazi: {
    fontSize: 12,
    fontWeight: '700',
    color: RENKLER.secondaryText
  },
  sistemPillYaziAktif: {
    color: '#FFFFFF'
  },
  sliderAlani: {
    height: 34,
    justifyContent: 'center',
    position: 'relative'
  },
  sliderRay: {
    height: 8,
    borderRadius: 999,
    backgroundColor: RENKLER.muted,
    overflow: 'hidden',
    position: 'relative'
  },
  sliderDolgu: {
    height: '100%',
    borderRadius: 999
  },
  esikCizgisi: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 2,
    backgroundColor: RENKLER.primary
  },
  sliderTopuz: {
    position: 'absolute',
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 3
  },
  sliderAltEtiketler: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: -4
  },
  olcekYazi: {
    fontSize: 11,
    color: RENKLER.secondaryText,
    fontWeight: '600'
  },
  switchSatir: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12
  },
  switchBaslik: {
    fontSize: 14,
    fontWeight: '700',
    color: RENKLER.text
  },
  bilgiSatiri: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12
  },
  bilgiDeger: {
    flex: 1,
    textAlign: 'right',
    fontSize: 13,
    fontWeight: '600',
    color: RENKLER.text
  },
  sifirlaBtn: {
    marginTop: 4,
    backgroundColor: RENKLER.errorSoft,
    borderRadius: 12,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8
  },
  sifirlaYazi: {
    color: RENKLER.error,
    fontSize: 13,
    fontWeight: '700'
  }
});
