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
import { ChevronDown, Cpu, Search, User, X } from 'lucide-react-native';
import { BaslangicVerisi, Ekipman, SistemGorunumu } from '@ekipman/core';
import { GOLGE, RENKLER, ortakStiller } from '../theme';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

interface KullanicilarEkraniProps {
  baslangic: BaslangicVerisi;
  gorunum: SistemGorunumu | null;
}

export function KullanicilarEkrani({ baslangic, gorunum }: KullanicilarEkraniProps) {
  const [aramaAcik, setAramaAcik] = useState(false);
  const [arama, setArama] = useState('');
  const [filtre, setFiltre] = useState<string>('TUMU');
  const [acikIdler, setAcikIdler] = useState<Record<string, boolean>>({});

  // Her kullanicinin uzerindeki ekipmanlari hesapla
  const kullaniciEkipmanlari = useMemo(() => {
    const harita: Record<string, Ekipman[]> = {};
    for (const uId of Object.keys(baslangic.kullanicilar)) {
      harita[uId] = [];
    }
    if (gorunum) {
      for (const [eId, sahipId] of Object.entries(gorunum.ekipmanlar)) {
        if (sahipId && harita[sahipId] && baslangic.ekipmanlar[eId]) {
          harita[sahipId].push(baslangic.ekipmanlar[eId]);
        }
      }
    }
    return harita;
  }, [baslangic, gorunum]);

  const roller = Object.keys(baslangic.roller);

  const filtrelenmis = useMemo(() => {
    const q = arama.trim().toLowerCase();
    return Object.values(baslangic.kullanicilar).filter((u) => {
      const aramaUygun =
        !q ||
        u.ad.toLowerCase().includes(q) ||
        u.id.toLowerCase().includes(q) ||
        u.rol.toLowerCase().includes(q);
      if (!aramaUygun) return false;
      if (filtre === 'AKTIF') return (kullaniciEkipmanlari[u.id]?.length ?? 0) > 0;
      if (filtre !== 'TUMU') return u.rol === filtre;
      return true;
    });
  }, [baslangic.kullanicilar, arama, filtre, kullaniciEkipmanlari]);

  const toggleAcik = (id: string) => {
    setAcikIdler((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <View style={{ gap: 14 }}>
      <Text style={styles.sayfaBaslik}>Kullanıcılar</Text>

      {/* Genisleyen Arama Cubugu + Yatay Filtre Haplari */}
      <View style={styles.ustKontrolSatiri}>
        {aramaAcik ? (
          <View style={[styles.genisAramaKutu, GOLGE]}>
            <Search size={17} color={RENKLER.primary} strokeWidth={2.2} />
            <TextInput
              style={styles.aramaInput}
              value={arama}
              onChangeText={setArama}
              placeholder="İsim, ID veya rol ara..."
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
              {[
                { kod: 'TUMU', etiket: 'Tümü' },
                { kod: 'AKTIF', etiket: 'Ödünç Alanlar' },
                ...roller.map((r) => ({ kod: r, etiket: r }))
              ].map(({ kod, etiket }) => {
                const aktif = filtre === kod;
                return (
                  <TouchableOpacity
                    key={kod}
                    style={[styles.filtreChip, aktif && styles.filtreChipAktif]}
                    onPress={() => setFiltre(kod)}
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

      {filtrelenmis.length === 0 ? (
        <View style={[ortakStiller.kart, styles.bosKart]}>
          <User size={26} color={RENKLER.secondaryText} />
          <Text style={ortakStiller.altMetin}>Eşleşen kullanıcı bulunamadı.</Text>
        </View>
      ) : (
        <View style={{ gap: 10 }}>
          {filtrelenmis.map((u) => {
            const ekipmanlar = kullaniciEkipmanlari[u.id] ?? [];
            const sinir = baslangic.roller[u.rol]?.enFazlaEkipman ?? 0;
            const acik = Boolean(acikIdler[u.id]);
            const limitDoldu = sinir > 0 && ekipmanlar.length >= sinir;

            return (
              <View key={u.id} style={[ortakStiller.kart, { padding: 0, overflow: 'hidden' }]}>
                <TouchableOpacity
                  style={styles.kartBas}
                  onPress={() => toggleAcik(u.id)}
                  activeOpacity={0.75}
                >
                  <View
                    style={[
                      styles.avatar,
                      {
                        backgroundColor:
                          ekipmanlar.length > 0 ? RENKLER.secondarySoft : RENKLER.background
                      }
                    ]}
                  >
                    <User
                      size={18}
                      color={ekipmanlar.length > 0 ? RENKLER.primary : RENKLER.secondaryText}
                    />
                  </View>

                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={styles.kullaniciAd}>
                      {u.ad} ({u.id})
                    </Text>
                    <Text style={ortakStiller.altMetin}>{u.rol}</Text>
                  </View>

                  <View
                    style={[
                      styles.kotaRozet,
                      {
                        backgroundColor: limitDoldu
                          ? RENKLER.warningSoft
                          : ekipmanlar.length > 0
                          ? RENKLER.secondarySoft
                          : RENKLER.background
                      }
                    ]}
                  >
                    <Text
                      style={[
                        styles.kotaYazi,
                        {
                          color: limitDoldu
                            ? RENKLER.warning
                            : ekipmanlar.length > 0
                            ? RENKLER.primary
                            : RENKLER.secondaryText
                        }
                      ]}
                    >
                      {ekipmanlar.length} / {sinir}
                    </Text>
                  </View>

                  <ChevronDown
                    size={18}
                    color={RENKLER.secondaryText}
                    style={acik ? { transform: [{ rotate: '180deg' }] } : undefined}
                  />
                </TouchableOpacity>

                {acik && (
                  <View style={styles.acilanAlan}>
                    {ekipmanlar.length === 0 ? (
                      <Text style={styles.bosEkipmanYazi}>
                        Üzerinde ödünç ekipman bulunmuyor.
                      </Text>
                    ) : (
                      <View style={{ gap: 6 }}>
                        <Text style={styles.altBaslik}>Kullandığı Ekipmanlar</Text>
                        {ekipmanlar.map((e) => (
                          <View key={e.id} style={styles.ekipmanSatir}>
                            <Cpu size={15} color={RENKLER.primary} />
                            <Text style={styles.ekipmanYazi}>
                              {e.id} • {e.ad}
                            </Text>
                          </View>
                        ))}
                      </View>
                    )}
                  </View>
                )}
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
    paddingVertical: 26,
    gap: 6
  },
  kartBas: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 14
  },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center'
  },
  kullaniciAd: {
    fontSize: 14,
    fontWeight: '700',
    color: RENKLER.text
  },
  kotaRozet: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999
  },
  kotaYazi: {
    fontSize: 12,
    fontWeight: '800'
  },
  acilanAlan: {
    backgroundColor: RENKLER.background,
    borderTopWidth: 1,
    borderTopColor: RENKLER.border,
    paddingHorizontal: 14,
    paddingVertical: 12
  },
  altBaslik: {
    fontSize: 11,
    fontWeight: '700',
    color: RENKLER.secondaryText,
    textTransform: 'uppercase',
    letterSpacing: 0.4
  },
  ekipmanSatir: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: RENKLER.surface,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: RENKLER.border
  },
  ekipmanYazi: {
    fontSize: 13,
    fontWeight: '600',
    color: RENKLER.text
  },
  bosEkipmanYazi: {
    fontSize: 13,
    color: RENKLER.secondaryText,
    fontStyle: 'italic'
  }
});
