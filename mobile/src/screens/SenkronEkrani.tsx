import React, { useMemo, useState } from 'react';
import {
  Modal,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import {
  AlertTriangle,
  Clock,
  Wifi,
  WifiOff,
  X
} from 'lucide-react-native';
import {
  AgTuru,
  BaslangicVerisi,
  HATA_ACIKLAMALARI,
  Islem,
  IslemDurumu,
  IslemTuru
} from '@ekipman/core';
import { SonSenkronIstatistik } from '../types';
import { GOLGE, RENKLER, ortakStiller } from '../theme';

interface SenkronEkraniProps {
  sunucuAdresi: string;
  baslangic: BaslangicVerisi;
  etkinAg: AgTuru;
  etkinPil: number;
  pilEsigi: number;
  hataSayisi: number;
  bekleyenler: Islem[];
  bilinenler: Islem[];
  senkronCalisiyor: boolean;
  sonIstatistik: SonSenkronIstatistik | null;
  geriAlinanlar: Islem[];
  onGeriAlinanlariKapat: () => void;
  onSenkronBas: () => void;
}

type GecmisFiltre = 'TUMU' | IslemDurumu;

const TUR_ADLARI: Record<IslemTuru, string> = {
  ODUNC: 'Ödünç Verme',
  IADE: 'İade Alma',
  TUKET: 'Malzeme Tüketimi',
  STOK_EKLE: 'Stok Ekleme'
};

export function SenkronEkrani({
  sunucuAdresi,
  baslangic,
  etkinAg,
  etkinPil,
  pilEsigi,
  bekleyenler,
  bilinenler,
  sonIstatistik,
  geriAlinanlar,
  onGeriAlinanlariKapat
}: SenkronEkraniProps) {
  const [filtre, setFiltre] = useState<GecmisFiltre>('TUMU');
  const [seciliIslem, setSeciliIslem] = useState<Islem | null>(null);

  const cevrimici = etkinAg !== 'YOK';
  const pilDusuk = etkinPil < pilEsigi;

  const tumIslemler = useMemo(() => {
    return [...bekleyenler.slice().reverse(), ...bilinenler.slice().reverse()];
  }, [bekleyenler, bilinenler]);

  const filtrelenmis = useMemo(() => {
    if (filtre === 'TUMU') return tumIslemler;
    return tumIslemler.filter((i) => i.durum === filtre);
  }, [tumIslemler, filtre]);

  return (
    <View style={{ gap: 14 }}>
      {/* Birlesik Baglanti Durumu ve Senkron Istatistikleri Karti */}
      <View style={[ortakStiller.kart, GOLGE, { gap: 12 }]}>
        <View style={styles.durumUst}>
          <View
            style={[
              styles.durumIkon,
              { backgroundColor: cevrimici ? RENKLER.successSoft : RENKLER.errorSoft }
            ]}
          >
            {cevrimici ? (
              <Wifi size={20} color={RENKLER.success} />
            ) : (
              <WifiOff size={20} color={RENKLER.error} />
            )}
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text
              style={[
                styles.durumBaslik,
                { color: cevrimici ? RENKLER.success : RENKLER.error }
              ]}
            >
              {cevrimici ? 'Sunucuya Bağlı' : 'Çevrimdışı Çalışma Modu'}
            </Text>
            <Text style={ortakStiller.altMetin} numberOfLines={1}>
              {cevrimici
                ? `${etkinAg === 'WIFI' ? 'Wi-Fi' : 'Mobil Veri'} • ${sunucuAdresi}`
                : 'İşlemler yerel veritabanına kaydediliyor'}
            </Text>
          </View>
        </View>

        {pilDusuk && (
          <View style={styles.pilUyari}>
            <AlertTriangle size={15} color={RENKLER.warning} />
            <Text style={styles.pilUyariYazi}>
              Pil (%{etkinPil}) eşik değerinin (%{pilEsigi}) altında.
            </Text>
          </View>
        )}

        <View style={styles.ayirici} />

        <View style={styles.istatistikSatiri}>
          <View style={styles.statHucre}>
            <Text style={styles.statSayi}>{sonIstatistik?.gonderilen ?? 0}</Text>
            <Text style={styles.statEtiket}>Gönderilen</Text>
          </View>
          <View style={styles.dikeyAyirici} />
          <View style={styles.statHucre}>
            <Text style={styles.statSayi}>{sonIstatistik?.alinan ?? 0}</Text>
            <Text style={styles.statEtiket}>Alınan</Text>
          </View>
          <View style={styles.dikeyAyirici} />
          <View style={styles.statHucre}>
            <Text style={styles.statSayi}>{sonIstatistik?.tekrar ?? 0}</Text>
            <Text style={styles.statEtiket}>Tekrar</Text>
          </View>
          <View style={styles.dikeyAyirici} />
          <View style={styles.statHucre}>
            <Text style={[styles.statSayi, bekleyenler.length > 0 && { color: RENKLER.warning }]}>
              {bekleyenler.length}
            </Text>
            <Text style={styles.statEtiket}>Bekleyen</Text>
          </View>
        </View>
      </View>

      {/* Geri Alinan Islemler Uyarisi */}
      {geriAlinanlar.length > 0 && (
        <View style={styles.geriAlinanKart}>
          <View style={styles.satirArasi}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <AlertTriangle size={18} color={RENKLER.error} />
              <Text style={styles.geriAlinanBaslik}>Geri Alınan İşlemler</Text>
            </View>
            <TouchableOpacity onPress={onGeriAlinanlariKapat}>
              <Text style={styles.kapatLink}>Kapat</Text>
            </TouchableOpacity>
          </View>
          {geriAlinanlar.map((g) => (
            <View key={g.islem_id} style={styles.geriAlinanSatir}>
              <Text style={styles.geriAlinanKod}>
                {g.islem_id} • {g.hata_kodu}
              </Text>
              <Text style={styles.mesajDetay}>
                {g.hata_kodu ? HATA_ACIKLAMALARI[g.hata_kodu] : ''}
              </Text>
            </View>
          ))}
        </View>
      )}

      {/* Islem Gecmisi */}
      <View style={{ gap: 10 }}>
        <Text style={ortakStiller.bolumBaslik}>İşlem Geçmişi ({tumIslemler.length})</Text>

        <View style={styles.filtreSatiri}>
          {(
            [
              ['TUMU', 'Tümü'],
              ['YEREL', 'YEREL'],
              ['KABUL', 'KABUL'],
              ['RED', 'RED']
            ] as [GecmisFiltre, string][]
          ).map(([kod, etiket]) => {
            const aktif = filtre === kod;
            return (
              <TouchableOpacity
                key={kod}
                style={[styles.filtreChip, aktif && styles.filtreChipAktif]}
                onPress={() => setFiltre(kod)}
              >
                <Text style={[styles.filtreYazi, aktif && styles.filtreYaziAktif]}>{etiket}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {filtrelenmis.length === 0 ? (
          <View style={[ortakStiller.kart, styles.bosKart]}>
            <Clock size={24} color={RENKLER.secondaryText} />
            <Text style={ortakStiller.altMetin}>Bu filtrede gösterilecek işlem bulunmuyor.</Text>
          </View>
        ) : (
          <View style={{ gap: 8 }}>
            {filtrelenmis.map((islem) => {
              const renk =
                islem.durum === 'KABUL'
                  ? { bg: RENKLER.successSoft, fg: RENKLER.success }
                  : islem.durum === 'YEREL'
                  ? { bg: RENKLER.warningSoft, fg: RENKLER.warning }
                  : { bg: RENKLER.errorSoft, fg: RENKLER.error };

              const nesneAd = islem.ekipman_id
                ? baslangic.ekipmanlar[islem.ekipman_id]?.ad ?? islem.ekipman_id
                : islem.malzeme_id
                ? `${baslangic.malzemeler[islem.malzeme_id]?.ad ?? islem.malzeme_id} (${islem.adet})`
                : '';

              return (
                <TouchableOpacity
                  key={islem.islem_id}
                  style={[ortakStiller.kart, styles.gecmisSatir]}
                  onPress={() => setSeciliIslem(islem)}
                  activeOpacity={0.8}
                >
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={styles.gecmisBaslik}>
                      {islem.islem_id} • {TUR_ADLARI[islem.tur]}
                    </Text>
                    <Text style={ortakStiller.altMetin}>
                      Mantıksal Saat: {islem.saat}
                      {nesneAd ? ` • ${nesneAd}` : ''}
                    </Text>
                    {islem.hata_kodu && (
                      <Text style={{ color: RENKLER.error, fontSize: 12, fontWeight: '600' }}>
                        {islem.hata_kodu}: {HATA_ACIKLAMALARI[islem.hata_kodu]}
                      </Text>
                    )}
                  </View>
                  <View style={[styles.durumRozet, { backgroundColor: renk.bg }]}>
                    <Text style={[styles.durumRozetYazi, { color: renk.fg }]}>{islem.durum}</Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </View>

      {/* Islem Detay Modali */}
      <Modal visible={seciliIslem !== null} transparent animationType="fade">
        <View style={styles.modalArka}>
          <SafeAreaView style={styles.modalKart}>
            <View style={styles.satirArasi}>
              <Text style={styles.modalBaslik}>İşlem Detayı</Text>
              <TouchableOpacity onPress={() => setSeciliIslem(null)}>
                <X size={20} color={RENKLER.text} />
              </TouchableOpacity>
            </View>
            {seciliIslem && (
              <View style={{ gap: 8, marginTop: 10 }}>
                <Text style={styles.detaySatir}>İşlem No: {seciliIslem.islem_id}</Text>
                <Text style={styles.detaySatir}>Tür: {TUR_ADLARI[seciliIslem.tur]}</Text>
                <Text style={styles.detaySatir}>Mantıksal Saat: {seciliIslem.saat}</Text>
                <Text style={styles.detaySatir}>Cihaz: {seciliIslem.cihaz_id}</Text>
                {seciliIslem.ekipman_id && (
                  <Text style={styles.detaySatir}>
                    Ekipman: {seciliIslem.ekipman_id} (
                    {baslangic.ekipmanlar[seciliIslem.ekipman_id]?.ad ?? '-'})
                  </Text>
                )}
                {seciliIslem.kullanici_id && (
                  <Text style={styles.detaySatir}>
                    Kullanıcı: {seciliIslem.kullanici_id} (
                    {baslangic.kullanicilar[seciliIslem.kullanici_id]?.ad ?? '-'})
                  </Text>
                )}
                {seciliIslem.malzeme_id && (
                  <Text style={styles.detaySatir}>
                    Malzeme: {seciliIslem.malzeme_id} • Adet: {seciliIslem.adet}
                  </Text>
                )}
                <Text style={styles.detaySatir}>Durum: {seciliIslem.durum}</Text>
                {seciliIslem.hata_kodu && (
                  <Text style={[styles.detaySatir, { color: RENKLER.error }]}>
                    Hata: {seciliIslem.hata_kodu} — {HATA_ACIKLAMALARI[seciliIslem.hata_kodu]}
                  </Text>
                )}
              </View>
            )}
          </SafeAreaView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  durumUst: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12
  },
  durumIkon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center'
  },
  durumBaslik: {
    fontSize: 15,
    fontWeight: '800'
  },
  pilUyari: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: RENKLER.warningSoft,
    padding: 9,
    borderRadius: 10
  },
  pilUyariYazi: {
    flex: 1,
    fontSize: 12,
    color: RENKLER.text,
    fontWeight: '600'
  },
  ayirici: {
    height: 1,
    backgroundColor: RENKLER.border
  },
  istatistikSatiri: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  statHucre: {
    flex: 1,
    alignItems: 'center',
    gap: 2
  },
  statSayi: {
    fontSize: 18,
    fontWeight: '800',
    color: RENKLER.text
  },
  statEtiket: {
    fontSize: 11,
    color: RENKLER.secondaryText,
    fontWeight: '600'
  },
  dikeyAyirici: {
    width: 1,
    height: 26,
    backgroundColor: RENKLER.border
  },
  satirArasi: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  mesajDetay: {
    fontSize: 12,
    color: RENKLER.text
  },
  geriAlinanKart: {
    backgroundColor: RENKLER.errorSoft,
    borderColor: RENKLER.error,
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    gap: 8
  },
  geriAlinanBaslik: {
    fontSize: 14,
    fontWeight: '800',
    color: RENKLER.error
  },
  kapatLink: {
    color: RENKLER.error,
    fontSize: 12,
    fontWeight: '700'
  },
  geriAlinanSatir: {
    backgroundColor: 'rgba(255,255,255,0.75)',
    padding: 10,
    borderRadius: 10,
    gap: 2
  },
  geriAlinanKod: {
    fontSize: 13,
    fontWeight: '700',
    color: RENKLER.error
  },
  filtreSatiri: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap'
  },
  filtreChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: RENKLER.surface,
    borderWidth: 1,
    borderColor: RENKLER.border
  },
  filtreChipAktif: {
    backgroundColor: RENKLER.secondary,
    borderColor: RENKLER.secondary
  },
  filtreYazi: {
    fontSize: 12,
    fontWeight: '600',
    color: RENKLER.secondaryText
  },
  filtreYaziAktif: {
    color: '#FFFFFF',
    fontWeight: '700'
  },
  bosKart: {
    alignItems: 'center',
    paddingVertical: 20,
    gap: 6
  },
  gecmisSatir: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12
  },
  gecmisBaslik: {
    fontSize: 13,
    fontWeight: '700',
    color: RENKLER.text
  },
  durumRozet: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999
  },
  durumRozetYazi: {
    fontSize: 11,
    fontWeight: '800'
  },
  modalArka: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'center',
    padding: 20
  },
  modalKart: {
    backgroundColor: RENKLER.surface,
    borderRadius: 18,
    padding: 18
  },
  modalBaslik: {
    fontSize: 17,
    fontWeight: '800',
    color: RENKLER.text
  },
  detaySatir: {
    fontSize: 14,
    color: RENKLER.text
  }
});
