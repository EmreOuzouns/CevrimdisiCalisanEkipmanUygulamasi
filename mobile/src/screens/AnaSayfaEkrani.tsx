import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Clock,
  Cpu,
  Package
} from 'lucide-react-native';
import { BaslangicVerisi, CihazTanimi, Islem, IslemTuru, SistemGorunumu } from '@ekipman/core';
import { GOLGE, RENKLER, ortakStiller } from '../theme';

interface AnaSayfaEkraniProps {
  cihaz?: CihazTanimi;
  baslangic: BaslangicVerisi;
  gorunum: SistemGorunumu | null;
  bekleyenler: Islem[];
  bilinenler: Islem[];
  onHizliIslem: (tur: IslemTuru) => void;
  onTumGecmis: () => void;
}

const TUR_ETIKETLERI: Record<IslemTuru, string> = {
  ODUNC: 'Ödünç Verme',
  IADE: 'İade Alma',
  TUKET: 'Malzeme Tüketimi',
  STOK_EKLE: 'Stok Ekleme'
};

export function AnaSayfaEkrani({
  cihaz,
  baslangic,
  gorunum,
  bekleyenler,
  bilinenler,
  onHizliIslem,
  onTumGecmis
}: AnaSayfaEkraniProps) {
  const ekipmanListesi = Object.values(baslangic.ekipmanlar);
  const toplamEkipman = ekipmanListesi.length;
  const oduncteSayisi = ekipmanListesi.filter((e) => Boolean(gorunum?.ekipmanlar[e.id])).length;
  const bostaSayisi = toplamEkipman - oduncteSayisi;

  const sonIslemler = [...bekleyenler.slice().reverse(), ...bilinenler.slice().reverse()].slice(0, 5);

  return (
    <View style={styles.kapsayici}>
      {/* Birlesik Terminal ve Ozet Karti */}
      <View style={[styles.terminalKart, GOLGE]}>
        <View style={styles.terminalUst}>
          <Cpu size={14} color={RENKLER.secondary} />
          <Text style={styles.terminalKod}>
            {cihaz ? `${cihaz.id} • NO ${cihaz.no}` : 'TERMİNAL'}
          </Text>
        </View>
        <Text style={styles.terminalAd} numberOfLines={2}>
          {cihaz?.ad ?? 'Laboratuvar Tableti'}
        </Text>

        <View style={styles.kartAyirici} />

        <View style={styles.istatistikSatiri}>
          <View style={styles.istatistikHucre}>
            <Text style={[styles.istatistikSayi, { color: RENKLER.secondary }]}>
              {bostaSayisi}
            </Text>
            <Text style={styles.istatistikEtiket}>Boşta</Text>
          </View>

          <View style={styles.dikeyAyirici} />

          <View style={styles.istatistikHucre}>
            <Text style={styles.istatistikSayi}>{oduncteSayisi}</Text>
            <Text style={styles.istatistikEtiket}>Ödünçteki</Text>
          </View>

          <View style={styles.dikeyAyirici} />

          <View style={styles.istatistikHucre}>
            <Text style={styles.istatistikSayi}>{toplamEkipman}</Text>
            <Text style={styles.istatistikEtiket}>Toplam</Text>
          </View>
        </View>
      </View>

      {/* Esit ve Birlesik Hizli Islem Cubugu */}
      <View style={styles.ucKolonSatir}>
        <TouchableOpacity
          style={[styles.komutPill, GOLGE]}
          onPress={() => onHizliIslem('ODUNC')}
          activeOpacity={0.82}
        >
          <ArrowUpRight size={20} color={RENKLER.primary} strokeWidth={2.2} />
          <Text style={styles.komutPillYazi}>Ödünç Ver</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.komutPill, GOLGE]}
          onPress={() => onHizliIslem('IADE')}
          activeOpacity={0.82}
        >
          <ArrowDownLeft size={20} color={RENKLER.primary} strokeWidth={2.2} />
          <Text style={styles.komutPillYazi}>İade Al</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.komutPill, GOLGE]}
          onPress={() => onHizliIslem('TUKET')}
          activeOpacity={0.82}
        >
          <Package size={20} color={RENKLER.primary} strokeWidth={2.2} />
          <Text style={styles.komutPillYazi}>Stok</Text>
        </TouchableOpacity>
      </View>

      {/* Islem Gecmisi */}
      <View style={{ gap: 8 }}>
        <View style={styles.bolumSatiri}>
          <Text style={ortakStiller.bolumBaslik}>İşlem Geçmişi</Text>
          <TouchableOpacity onPress={onTumGecmis}>
            <Text style={styles.tumuLink}>Detaylı Görüntüle</Text>
          </TouchableOpacity>
        </View>

        {sonIslemler.length === 0 ? (
          <View style={[ortakStiller.kart, styles.bosKart]}>
            <Clock size={22} color={RENKLER.secondaryText} />
            <Text style={ortakStiller.altMetin}>Henüz kayıtlı işlem yok.</Text>
          </View>
        ) : (
          <View style={[ortakStiller.kart, { paddingVertical: 6, gap: 0 }]}>
            {sonIslemler.map((islem, idx) => {
              const sonMu = idx === sonIslemler.length - 1;
              const rozetRenk =
                islem.durum === 'KABUL'
                  ? { bg: RENKLER.successSoft, fg: RENKLER.success }
                  : islem.durum === 'YEREL'
                  ? { bg: RENKLER.secondarySoft, fg: RENKLER.warning }
                  : { bg: RENKLER.errorSoft, fg: RENKLER.error };

              return (
                <View
                  key={islem.islem_id}
                  style={[styles.sonSatir, !sonMu && styles.sonSatirAyirici]}
                >
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={styles.sonId}>
                      {islem.islem_id} • {TUR_ETIKETLERI[islem.tur]}
                    </Text>
                    <Text style={ortakStiller.altMetin}>
                      Saat: {islem.saat}
                      {islem.ekipman_id ? ` • ${islem.ekipman_id}` : ''}
                      {islem.malzeme_id ? ` • ${islem.malzeme_id} (${islem.adet})` : ''}
                    </Text>
                  </View>
                  <View style={[styles.rozet, { backgroundColor: rozetRenk.bg }]}>
                    <Text style={[styles.rozetYazi, { color: rozetRenk.fg }]}>{islem.durum}</Text>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  kapsayici: {
    gap: 16
  },
  terminalKart: {
    backgroundColor: RENKLER.primary,
    borderRadius: 18,
    padding: 18,
    gap: 10
  },
  terminalUst: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  terminalKod: {
    color: RENKLER.secondary,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.6
  },
  terminalAd: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800'
  },
  kartAyirici: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.12)',
    marginVertical: 4
  },
  istatistikSatiri: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  istatistikHucre: {
    flex: 1,
    alignItems: 'center',
    gap: 2
  },
  istatistikSayi: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '900'
  },
  istatistikEtiket: {
    color: '#CBD2C4',
    fontSize: 11,
    fontWeight: '600'
  },
  dikeyAyirici: {
    width: 1,
    height: 28,
    backgroundColor: 'rgba(255,255,255,0.14)'
  },
  ucKolonSatir: {
    flexDirection: 'row',
    gap: 10
  },
  komutPill: {
    flex: 1,
    backgroundColor: RENKLER.surface,
    borderRadius: 14,
    paddingVertical: 15,
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: RENKLER.border,
    alignItems: 'center',
    gap: 7
  },
  komutPillYazi: {
    fontSize: 12,
    fontWeight: '700',
    color: RENKLER.text
  },
  bolumSatiri: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  tumuLink: {
    color: RENKLER.secondary,
    fontSize: 13,
    fontWeight: '800'
  },
  bosKart: {
    alignItems: 'center',
    paddingVertical: 22,
    gap: 6
  },
  sonSatir: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 11
  },
  sonSatirAyirici: {
    borderBottomWidth: 1,
    borderBottomColor: RENKLER.border
  },
  sonId: {
    fontSize: 13,
    fontWeight: '700',
    color: RENKLER.text
  },
  rozet: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999
  },
  rozetYazi: {
    fontSize: 11,
    fontWeight: '800'
  }
});
