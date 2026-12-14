import React, { useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import {
  Check,
  ChevronDown,
  Cpu,
  Minus,
  Package,
  PackageMinus,
  PackagePlus,
  Plus,
  QrCode,
  User
} from 'lucide-react-native';
import { BaslangicVerisi, IslemTuru, SistemGorunumu, qrCoz } from '@ekipman/core';
import { GOLGE, RENKLER, ortakStiller } from '../theme';

interface IslemEkraniProps {
  baslangic: BaslangicVerisi;
  gorunum: SistemGorunumu | null;
  seciliTur: IslemTuru;
  onTurDegis: (tur: IslemTuru) => void;
  qrMetni: string;
  onQrDegis: (metin: string) => void;
  onKameraAc: () => void;
  seciliKullanici: string;
  onKullaniciDegis: (id: string) => void;
  seciliMalzeme: string;
  onMalzemeDegis: (id: string) => void;
  adet: number;
  onAdetDegis: (yeniAdet: number) => void;
  onKaydet: () => void;
}

const SEKMELER: { kod: 'ODUNC' | 'IADE' | 'STOK'; etiket: string }[] = [
  { kod: 'ODUNC', etiket: 'Ödünç Ver' },
  { kod: 'IADE', etiket: 'İade Al' },
  { kod: 'STOK', etiket: 'Stok' }
];

export function IslemEkrani({
  baslangic,
  gorunum,
  seciliTur,
  onTurDegis,
  qrMetni,
  onQrDegis,
  onKameraAc,
  seciliKullanici,
  onKullaniciDegis,
  seciliMalzeme,
  onMalzemeDegis,
  adet,
  onAdetDegis,
  onKaydet
}: IslemEkraniProps) {
  const [menuAcik, setMenuAcik] = useState(false);
  const [malzemeMenuAcik, setMalzemeMenuAcik] = useState(false);

  // Yalnizca gorsel onizleme amacli; dogrulama ve is kurallari her zaman @ekipman/core tarafindan yapilir.
  const cozulmusEkipmanId = useMemo(() => {
    if (!qrMetni.trim()) return null;
    return qrCoz(qrMetni);
  }, [qrMetni]);

  const onizlemeEkipman = cozulmusEkipmanId ? baslangic.ekipmanlar[cozulmusEkipmanId] : undefined;
  const ekipmanSahibiId = cozulmusEkipmanId ? gorunum?.ekipmanlar[cozulmusEkipmanId] ?? null : null;
  const ekipmanSahibi = ekipmanSahibiId ? baslangic.kullanicilar[ekipmanSahibiId] : undefined;

  const kullanicilar = Object.values(baslangic.kullanicilar);

  const butonEtiketi =
    seciliTur === 'ODUNC'
      ? 'Ödünç Verme İşlemini Kaydet'
      : seciliTur === 'IADE'
      ? 'İade Alma İşlemini Kaydet'
      : seciliTur === 'TUKET'
      ? 'Malzeme Tüketimini Kaydet'
      : 'Stok Eklemeyi Kaydet';

  const seciliKullaniciObj = baslangic.kullanicilar[seciliKullanici];
  const seciliMalzemeObj = baslangic.malzemeler[seciliMalzeme];
  const seciliMalzemeStok = seciliMalzemeObj
    ? gorunum?.stoklar[seciliMalzemeObj.id] ?? seciliMalzemeObj.stok
    : 0;

  const aktifSekme: 'ODUNC' | 'IADE' | 'STOK' =
    seciliTur === 'ODUNC' ? 'ODUNC' : seciliTur === 'IADE' ? 'IADE' : 'STOK';

  return (
    <View style={{ gap: 14 }}>
      {/* 3 Ana Islem Sekmesi */}
      <View style={styles.sekmeKapsul}>
        {SEKMELER.map(({ kod, etiket }) => {
          const aktif = aktifSekme === kod;
          return (
            <TouchableOpacity
              key={kod}
              style={[styles.sekmeOge, aktif && styles.sekmeOgeAktif]}
              onPress={() => {
                if (kod === 'STOK') {
                  if (seciliTur !== 'TUKET' && seciliTur !== 'STOK_EKLE') {
                    onTurDegis('TUKET');
                  }
                } else {
                  onTurDegis(kod);
                }
              }}
              activeOpacity={0.8}
            >
              <Text style={[styles.sekmeYazi, aktif && styles.sekmeYaziAktif]} numberOfLines={1}>
                {etiket}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {seciliTur === 'ODUNC' || seciliTur === 'IADE' ? (
        <View style={[ortakStiller.kart, { gap: 14, zIndex: 20 }]}>
          <View style={{ gap: 6 }}>
            <Text style={ortakStiller.bolumBaslik}>Ekipman QR Kodu</Text>
            <View style={styles.qrInputSatiri}>
              <TextInput
                style={[ortakStiller.girdi, { flex: 1 }]}
                value={qrMetni}
                onChangeText={onQrDegis}
                placeholder="Örn: EKP-E1-18"
                placeholderTextColor={RENKLER.secondaryText}
                autoCapitalize="characters"
                autoCorrect={false}
              />
              <TouchableOpacity
                style={styles.qrIkonBtn}
                onPress={onKameraAc}
                activeOpacity={0.85}
              >
                <QrCode size={22} color="#FFFFFF" strokeWidth={2.2} />
              </TouchableOpacity>
            </View>
          </View>

          {/* QR Onizleme Karti */}
          {qrMetni.trim().length > 0 && (
            <View
              style={[
                styles.onizlemeKart,
                onizlemeEkipman ? styles.onizlemeGecerli : styles.onizlemeBilgi
              ]}
            >
              <Cpu
                size={20}
                color={onizlemeEkipman ? RENKLER.secondary : RENKLER.secondaryText}
              />
              {onizlemeEkipman ? (
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={styles.onizlemeBaslik}>
                    {onizlemeEkipman.id} • {onizlemeEkipman.ad}
                  </Text>
                  <Text style={ortakStiller.altMetin}>
                    Mevcut Durum:{' '}
                    {ekipmanSahibiId
                      ? `${ekipmanSahibi?.ad ?? ekipmanSahibiId} (${ekipmanSahibiId}) üzerinde`
                      : 'Boşta'}
                  </Text>
                </View>
              ) : (
                <View style={{ flex: 1 }}>
                  <Text style={styles.onizlemeBaslik}>Kod: {qrMetni.trim()}</Text>
                  <Text style={ortakStiller.altMetin}>
                    Biçim ve kontrol hanesi işlem kaydedilirken doğrulanır.
                  </Text>
                </View>
              )}
            </View>
          )}

          {/* Odunc Verilecek Kullanici Secimi (Ust Katman Acilir Menu) */}
          {seciliTur === 'ODUNC' && (
            <View style={{ gap: 8, zIndex: 30, position: 'relative' }}>
              <Text style={ortakStiller.bolumBaslik}>Kullanıcı Seçin</Text>
              <TouchableOpacity
                style={styles.dropdownTetik}
                onPress={() => setMenuAcik((v) => !v)}
                activeOpacity={0.8}
              >
                <User size={16} color={RENKLER.primary} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.dropdownAnaYazi}>
                    {seciliKullaniciObj
                      ? `${seciliKullaniciObj.ad} (${seciliKullaniciObj.id})`
                      : 'Kullanıcı seçin'}
                  </Text>
                  {seciliKullaniciObj && (
                    <Text style={styles.dropdownAltYazi}>{seciliKullaniciObj.rol}</Text>
                  )}
                </View>
                <ChevronDown
                  size={18}
                  color={RENKLER.secondaryText}
                  style={menuAcik ? { transform: [{ rotate: '180deg' }] } : undefined}
                />
              </TouchableOpacity>

              {menuAcik && (
                <View style={[styles.floatingMenu, GOLGE]}>
                  <ScrollView
                    style={{ maxHeight: 200 }}
                    nestedScrollEnabled
                    showsVerticalScrollIndicator={false}
                  >
                    <View style={{ gap: 2 }}>
                      {kullanicilar.map((u) => {
                        const secili = seciliKullanici === u.id;
                        return (
                          <TouchableOpacity
                            key={u.id}
                            style={[styles.dropdownOge, secili && styles.dropdownOgeSecili]}
                            onPress={() => {
                              onKullaniciDegis(u.id);
                              setMenuAcik(false);
                            }}
                            activeOpacity={0.75}
                          >
                            <View style={{ flex: 1 }}>
                              <Text
                                style={[
                                  styles.chipAnaYazi,
                                  secili && { color: RENKLER.primary }
                                ]}
                              >
                                {u.ad} ({u.id})
                              </Text>
                              <Text style={styles.chipAltYazi}>{u.rol}</Text>
                            </View>
                            {secili && <Check size={16} color={RENKLER.secondary} />}
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </ScrollView>
                </View>
              )}
            </View>
          )}
        </View>
      ) : (
        <View style={[ortakStiller.kart, { gap: 14, zIndex: 20 }]}>
          <Text style={ortakStiller.bolumBaslik}>Stok İşlemi</Text>
          <View style={styles.stokTurSatiri}>
            <TouchableOpacity
              style={[styles.stokTurBtn, seciliTur === 'TUKET' && styles.stokTurCikartAktif]}
              onPress={() => onTurDegis('TUKET')}
              activeOpacity={0.8}
            >
              <PackageMinus
                size={16}
                color={seciliTur === 'TUKET' ? '#FFFFFF' : RENKLER.warning}
              />
              <Text
                style={[
                  styles.stokTurYazi,
                  seciliTur === 'TUKET' && { color: '#FFFFFF' }
                ]}
              >
                Stok Çıkart (Tüket)
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.stokTurBtn, seciliTur === 'STOK_EKLE' && styles.stokTurEkleAktif]}
              onPress={() => onTurDegis('STOK_EKLE')}
              activeOpacity={0.8}
            >
              <PackagePlus
                size={16}
                color={seciliTur === 'STOK_EKLE' ? '#FFFFFF' : RENKLER.success}
              />
              <Text
                style={[
                  styles.stokTurYazi,
                  seciliTur === 'STOK_EKLE' && { color: '#FFFFFF' }
                ]}
              >
                Stok Ekle
              </Text>
            </TouchableOpacity>
          </View>

          <View style={{ gap: 8, zIndex: 30, position: 'relative' }}>
            <Text style={ortakStiller.bolumBaslik}>Sarf Malzemesi Seçin</Text>
            <TouchableOpacity
              style={styles.dropdownTetik}
              onPress={() => setMalzemeMenuAcik((v) => !v)}
              activeOpacity={0.8}
            >
              <Package size={16} color={RENKLER.primary} />
              <View style={{ flex: 1 }}>
                <Text style={styles.dropdownAnaYazi}>
                  {seciliMalzemeObj
                    ? `${seciliMalzemeObj.ad} (${seciliMalzemeObj.id})`
                    : 'Malzeme seçin'}
                </Text>
                {seciliMalzemeObj && (
                  <Text style={styles.dropdownAltYazi}>Yerel Stok: {seciliMalzemeStok}</Text>
                )}
              </View>
              <ChevronDown
                size={18}
                color={RENKLER.secondaryText}
                style={malzemeMenuAcik ? { transform: [{ rotate: '180deg' }] } : undefined}
              />
            </TouchableOpacity>

            {malzemeMenuAcik && (
              <View style={[styles.floatingMenu, GOLGE]}>
                <ScrollView
                  style={{ maxHeight: 200 }}
                  nestedScrollEnabled
                  showsVerticalScrollIndicator={false}
                >
                  <View style={{ gap: 2 }}>
                    {Object.values(baslangic.malzemeler).map((m) => {
                      const secili = seciliMalzeme === m.id;
                      const stok = gorunum?.stoklar[m.id] ?? m.stok;
                      return (
                        <TouchableOpacity
                          key={m.id}
                          style={[styles.dropdownOge, secili && styles.dropdownOgeSecili]}
                          onPress={() => {
                            onMalzemeDegis(m.id);
                            setMalzemeMenuAcik(false);
                          }}
                          activeOpacity={0.75}
                        >
                          <View style={{ flex: 1 }}>
                            <Text
                              style={[
                                styles.chipAnaYazi,
                                secili && { color: RENKLER.primary }
                              ]}
                            >
                              {m.ad} ({m.id})
                            </Text>
                            <Text style={styles.chipAltYazi}>Yerel Stok: {stok}</Text>
                          </View>
                          {secili && <Check size={16} color={RENKLER.secondary} />}
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </ScrollView>
              </View>
            )}
          </View>

          <Text style={ortakStiller.bolumBaslik}>Adet</Text>
          <View style={styles.adetKutu}>
            <TouchableOpacity
              style={styles.adetBtn}
              onPress={() => onAdetDegis(Math.max(1, adet - 1))}
            >
              <Minus size={18} color={RENKLER.primary} />
            </TouchableOpacity>
            <Text style={styles.adetDeger}>{adet}</Text>
            <TouchableOpacity style={styles.adetBtn} onPress={() => onAdetDegis(adet + 1)}>
              <Plus size={18} color={RENKLER.primary} />
            </TouchableOpacity>
          </View>
        </View>
      )}

      <TouchableOpacity style={styles.kaydetBtn} onPress={onKaydet} activeOpacity={0.85}>
        <Text style={styles.kaydetBtnYazi}>{butonEtiketi}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  dropdownTetik: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: RENKLER.background,
    borderWidth: 1,
    borderColor: RENKLER.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11
  },
  dropdownAnaYazi: {
    fontSize: 14,
    fontWeight: '700',
    color: RENKLER.text
  },
  dropdownAltYazi: {
    fontSize: 11,
    color: RENKLER.secondaryText
  },
  dropdownMenu: {
    backgroundColor: RENKLER.surface,
    borderWidth: 1,
    borderColor: RENKLER.border,
    borderRadius: 12,
    padding: 8,
    gap: 6
  },
  dropdownOge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: 8
  },
  dropdownOgeSecili: {
    backgroundColor: RENKLER.secondarySoft
  },
  floatingMenu: {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    marginTop: 6,
    backgroundColor: RENKLER.surface,
    borderWidth: 1,
    borderColor: RENKLER.border,
    borderRadius: 12,
    padding: 8,
    gap: 6,
    zIndex: 100,
    elevation: 8
  },
  sekmeKapsul: {
    flexDirection: 'row',
    backgroundColor: RENKLER.muted,
    padding: 4,
    borderRadius: 14,
    gap: 4
  },
  sekmeOge: {
    flex: 1,
    paddingVertical: 9,
    paddingHorizontal: 4,
    borderRadius: 10,
    alignItems: 'center'
  },
  sekmeOgeAktif: {
    backgroundColor: RENKLER.surface
  },
  sekmeYazi: {
    fontSize: 12,
    fontWeight: '600',
    color: RENKLER.secondaryText
  },
  sekmeYaziAktif: {
    color: RENKLER.primary,
    fontWeight: '700'
  },
  qrInputSatiri: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  qrIkonBtn: {
    width: 46,
    height: 46,
    borderRadius: 12,
    backgroundColor: RENKLER.primary,
    alignItems: 'center',
    justifyContent: 'center'
  },
  onizlemeKart: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1
  },
  onizlemeGecerli: {
    backgroundColor: RENKLER.secondarySoft,
    borderColor: RENKLER.secondary
  },
  onizlemeBilgi: {
    backgroundColor: RENKLER.background,
    borderColor: RENKLER.border
  },
  onizlemeBaslik: {
    fontSize: 13,
    fontWeight: '700',
    color: RENKLER.text
  },
  aramaKutu: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: RENKLER.background,
    borderWidth: 1,
    borderColor: RENKLER.border,
    borderRadius: 10,
    paddingHorizontal: 12
  },
  aramaInput: {
    flex: 1,
    paddingVertical: 9,
    fontSize: 13,
    color: RENKLER.text
  },
  chipListe: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8
  },
  kullaniciChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: RENKLER.background,
    borderWidth: 1,
    borderColor: RENKLER.border
  },
  chipSecili: {
    backgroundColor: RENKLER.secondary,
    borderColor: RENKLER.secondary
  },
  chipAnaYazi: {
    fontSize: 13,
    fontWeight: '700',
    color: RENKLER.text
  },
  chipAltYazi: {
    fontSize: 11,
    color: RENKLER.secondaryText
  },
  adetKutu: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16
  },
  adetBtn: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: RENKLER.background,
    borderWidth: 1,
    borderColor: RENKLER.border,
    alignItems: 'center',
    justifyContent: 'center'
  },
  adetDeger: {
    fontSize: 20,
    fontWeight: '800',
    color: RENKLER.text,
    minWidth: 28,
    textAlign: 'center'
  },
  kaydetBtn: {
    backgroundColor: RENKLER.secondary,
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center'
  },
  kaydetBtnYazi: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700'
  },
  stokTurSatiri: {
    flexDirection: 'row',
    gap: 8
  },
  stokTurBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: RENKLER.background,
    borderWidth: 1,
    borderColor: RENKLER.border
  },
  stokTurCikartAktif: {
    backgroundColor: RENKLER.warning,
    borderColor: RENKLER.warning
  },
  stokTurEkleAktif: {
    backgroundColor: RENKLER.success,
    borderColor: RENKLER.success
  },
  stokTurYazi: {
    fontSize: 12,
    fontWeight: '700',
    color: RENKLER.text
  },
  sonucKart: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1
  },
  sonucBasari: {
    backgroundColor: RENKLER.successSoft,
    borderColor: RENKLER.success
  },
  sonucHata: {
    backgroundColor: RENKLER.errorSoft,
    borderColor: RENKLER.error
  },
  sonucBaslik: {
    fontSize: 14,
    fontWeight: '700'
  },
  sonucDetay: {
    fontSize: 13,
    color: RENKLER.text
  }
});
