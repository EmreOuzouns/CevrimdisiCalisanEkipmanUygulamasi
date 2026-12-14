import React, { useMemo, useState } from 'react';
import {
  LayoutAnimation,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  UIManager,
  View
} from 'react-native';
import { Box, Cpu, Package, Search, X } from 'lucide-react-native';
import { BaslangicVerisi, SistemGorunumu } from '@ekipman/core';
import { GOLGE, RENKLER, ortakStiller } from '../theme';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

type EnvanterKategori = 'tumu' | 'ekipmanlar' | 'malzemeler';

interface EnvanterEkraniProps {
  baslangic: BaslangicVerisi;
  gorunum: SistemGorunumu | null;
}

export function EnvanterEkrani({ baslangic, gorunum }: EnvanterEkraniProps) {
  const [aramaAcik, setAramaAcik] = useState(false);
  const [arama, setArama] = useState('');
  const [kategori, setKategori] = useState<EnvanterKategori>('tumu');

  const q = arama.trim().toLowerCase();

  const ekipmanlar = useMemo(() => {
    if (kategori === 'malzemeler') return [];
    return Object.values(baslangic.ekipmanlar).filter(
      (e) => !q || e.ad.toLowerCase().includes(q) || e.id.toLowerCase().includes(q)
    );
  }, [baslangic.ekipmanlar, kategori, q]);

  const malzemeler = useMemo(() => {
    if (kategori === 'ekipmanlar') return [];
    return Object.values(baslangic.malzemeler).filter(
      (m) => !q || m.ad.toLowerCase().includes(q) || m.id.toLowerCase().includes(q)
    );
  }, [baslangic.malzemeler, kategori, q]);

  return (
    <View style={{ gap: 14 }}>
      <Text style={styles.sayfaBaslik}>Envanter</Text>

      {/* Genisleyen Arama Cubugu + Yatay Filtre Haplari */}
      <View style={styles.ustKontrolSatiri}>
        {aramaAcik ? (
          <View style={[styles.genisAramaKutu, GOLGE]}>
            <Search size={17} color={RENKLER.primary} strokeWidth={2.2} />
            <TextInput
              style={styles.aramaInput}
              value={arama}
              onChangeText={setArama}
              placeholder="Ekipman veya malzeme ara..."
              placeholderTextColor={RENKLER.secondaryText}
              autoFocus
            />
            <TouchableOpacity
              onPress={() => {
                LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                setArama('');
                setAramaAcik(false);
              }}
              hitSlop={8}
            >
              <X size={18} color={RENKLER.secondaryText} />
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <TouchableOpacity
              style={[styles.aramaDaireBtn, GOLGE]}
              onPress={() => {
                LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                setAramaAcik(true);
              }}
              activeOpacity={0.8}
            >
              <Search size={18} color={RENKLER.text} strokeWidth={2.2} />
            </TouchableOpacity>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filtreSatiri}
            >
              {(
                [
                  ['tumu', 'Tümü'],
                  ['ekipmanlar', 'Ekipmanlar'],
                  ['malzemeler', 'Sarf Malzemeleri']
                ] as [EnvanterKategori, string][]
              ).map(([kod, etiket]) => {
                const aktif = kategori === kod;
                return (
                  <TouchableOpacity
                    key={kod}
                    style={[styles.filtreChip, aktif && styles.filtreChipAktif]}
                    onPress={() => setKategori(kod)}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.filtreYazi, aktif && styles.filtreYaziAktif]}>
                      {etiket}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </>
        )}
      </View>

      {ekipmanlar.length === 0 && malzemeler.length === 0 && (
        <View style={[ortakStiller.kart, styles.bosKart]}>
          <Box size={28} color={RENKLER.secondaryText} />
          <Text style={styles.kartBaslik}>Sonuç bulunamadı</Text>
          <Text style={ortakStiller.altMetin}>Arama veya filtre ölçütünü değiştirmeyi deneyin.</Text>
        </View>
      )}

      {ekipmanlar.length > 0 && (
        <View style={{ gap: 8 }}>
          <Text style={ortakStiller.bolumBaslik}>Ekipmanlar ({ekipmanlar.length})</Text>
          {ekipmanlar.map((e) => {
            const sahipId = gorunum?.ekipmanlar[e.id] ?? null;
            const sahip = sahipId ? baslangic.kullanicilar[sahipId] : undefined;
            const oduncte = Boolean(sahipId);
            return (
              <View key={e.id} style={[ortakStiller.kart, styles.ogeKart]}>
                <View style={[styles.ikonKutu, { backgroundColor: RENKLER.secondarySoft }]}>
                  <Cpu size={20} color={RENKLER.primary} />
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={styles.kartBaslik}>{e.ad}</Text>
                  <Text style={ortakStiller.altMetin}>
                    ID: {e.id}
                    {oduncte ? ` • ${sahip?.ad ?? sahipId}` : ''}
                  </Text>
                </View>
                <View
                  style={[
                    styles.rozet,
                    { backgroundColor: oduncte ? RENKLER.warningSoft : RENKLER.successSoft }
                  ]}
                >
                  <Text
                    style={[
                      styles.rozetYazi,
                      { color: oduncte ? RENKLER.warning : RENKLER.success }
                    ]}
                  >
                    {oduncte ? 'Ödünçte' : 'Boşta'}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>
      )}

      {malzemeler.length > 0 && (
        <View style={{ gap: 8 }}>
          <Text style={ortakStiller.bolumBaslik}>Sarf Malzemeleri ({malzemeler.length})</Text>
          {malzemeler.map((m) => {
            const stok = gorunum?.stoklar[m.id] ?? m.stok;
            const tukendi = stok <= 0;
            const azaldi = stok > 0 && stok <= 2;

            const rozetBg = tukendi
              ? RENKLER.errorSoft
              : azaldi
              ? RENKLER.warningSoft
              : RENKLER.successSoft;
            const rozetFg = tukendi
              ? RENKLER.error
              : azaldi
              ? RENKLER.warning
              : RENKLER.success;
            const rozetEtiket = tukendi ? 'Tükendi' : azaldi ? 'Stok Az' : 'Yeterli';

            return (
              <View key={m.id} style={[ortakStiller.kart, styles.ogeKart]}>
                <View style={[styles.ikonKutu, { backgroundColor: RENKLER.secondarySoft }]}>
                  <Package size={20} color={RENKLER.secondary} />
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={styles.kartBaslik}>{m.ad}</Text>
                  <Text style={ortakStiller.altMetin}>
                    ID: {m.id} • Kalan Stok: {stok} adet
                  </Text>
                </View>
                <View style={[styles.rozet, { backgroundColor: rozetBg }]}>
                  <Text style={[styles.rozetYazi, { color: rozetFg }]}>{rozetEtiket}</Text>
                </View>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  sayfaBaslik: {
    fontSize: 24,
    fontWeight: '800',
    color: RENKLER.text
  },
  ustKontrolSatiri: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  aramaDaireBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: RENKLER.surface,
    borderWidth: 1,
    borderColor: RENKLER.border,
    alignItems: 'center',
    justifyContent: 'center'
  },
  genisAramaKutu: {
    flex: 1,
    height: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: RENKLER.surface,
    borderWidth: 1,
    borderColor: RENKLER.secondary,
    borderRadius: 20,
    paddingHorizontal: 14
  },
  filtreSatiri: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingRight: 4
  },
  filtreChip: {
    height: 40,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: RENKLER.surface,
    borderWidth: 1,
    borderColor: RENKLER.border,
    justifyContent: 'center'
  },
  filtreChipAktif: {
    backgroundColor: RENKLER.secondarySoft,
    borderColor: RENKLER.secondary
  },
  filtreYazi: {
    fontSize: 13,
    fontWeight: '600',
    color: RENKLER.secondaryText
  },
  filtreYaziAktif: {
    color: RENKLER.primary,
    fontWeight: '700'
  },
  aramaInput: {
    flex: 1,
    paddingVertical: 6,
    fontSize: 14,
    color: RENKLER.text
  },
  bosKart: {
    alignItems: 'center',
    paddingVertical: 28,
    gap: 6
  },
  ogeKart: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 13
  },
  ikonKutu: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center'
  },
  kartBaslik: {
    fontSize: 14,
    fontWeight: '700',
    color: RENKLER.text
  },
  rozet: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999
  },
  rozetYazi: {
    fontSize: 11,
    fontWeight: '800'
  }
});
