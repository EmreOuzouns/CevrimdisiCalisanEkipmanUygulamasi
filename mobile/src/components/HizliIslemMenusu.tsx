import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import {
  ArrowDownLeft,
  ChevronRight,
  PackageMinus,
  PackagePlus,
  QrCode,
  X
} from 'lucide-react-native';
import { IslemTuru } from '@ekipman/core';
import { RENKLER } from '../theme';

interface HizliIslemMenusuProps {
  gorunur: boolean;
  onKapat: () => void;
  onSec: (tur: IslemTuru) => void;
}

const SECENEKLER: {
  tur: IslemTuru;
  baslik: string;
  alt: string;
  renk: string;
  arka: string;
  Ikon: typeof QrCode;
}[] = [
  {
    tur: 'ODUNC',
    baslik: 'QR ile Ödünç Ver',
    alt: 'Ekipman QR kodunu okutup kullanıcıya ata',
    renk: RENKLER.secondary,
    arka: RENKLER.secondarySoft,
    Ikon: QrCode
  },
  {
    tur: 'IADE',
    baslik: 'Ekipman İade Al',
    alt: 'Ödünçteki ekipmanı laboratuvara geri al',
    renk: RENKLER.primary,
    arka: '#EEF2FF',
    Ikon: ArrowDownLeft
  },
  {
    tur: 'TUKET',
    baslik: 'Sarf Malzeme Tüket',
    alt: 'Filament, microSD vb. stoktan düş',
    renk: RENKLER.warning,
    arka: RENKLER.warningSoft,
    Ikon: PackageMinus
  },
  {
    tur: 'STOK_EKLE',
    baslik: 'Malzeme Stoğu Ekle',
    alt: 'Yeni gelen sarf malzemesini stoğa ekle',
    renk: RENKLER.success,
    arka: RENKLER.successSoft,
    Ikon: PackagePlus
  }
];

export function HizliIslemMenusu({ gorunur, onKapat, onSec }: HizliIslemMenusuProps) {
  const slideY = useRef(new Animated.Value(320)).current;
  const fade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!gorunur) return;
    slideY.setValue(320);
    fade.setValue(0);

    Animated.parallel([
      Animated.timing(fade, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true
      }),
      Animated.spring(slideY, {
        toValue: 0,
        damping: 18,
        stiffness: 200,
        useNativeDriver: true
      })
    ]).start();
  }, [gorunur, slideY, fade]);

  return (
    <Modal visible={gorunur} transparent animationType="none" onRequestClose={onKapat}>
      <Animated.View style={[styles.arka, { opacity: fade }]}>
        <Pressable style={StyleSheet.absoluteFillObject} onPress={onKapat} />
        <Animated.View style={[styles.panel, { transform: [{ translateY: slideY }] }]}>
          <View style={styles.tutamac} />

          <View style={styles.ustSatir}>
            <View>
              <Text style={styles.baslik}>Hızlı İşlem Menüsü</Text>
              <Text style={styles.altYazi}>Yapmak istediğiniz işlemi seçin</Text>
            </View>
            <TouchableOpacity style={styles.kapatBtn} onPress={onKapat}>
              <X size={18} color={RENKLER.secondaryText} />
            </TouchableOpacity>
          </View>

          <View style={{ gap: 10 }}>
            {SECENEKLER.map(({ tur, baslik, alt, renk, arka, Ikon }) => (
              <TouchableOpacity
                key={tur}
                style={styles.satir}
                onPress={() => {
                  onKapat();
                  onSec(tur);
                }}
                activeOpacity={0.8}
              >
                <View style={[styles.ikonKutu, { backgroundColor: arka }]}>
                  <Ikon size={20} color={renk} strokeWidth={2.2} />
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={styles.satirBaslik}>{baslik}</Text>
                  <Text style={styles.satirAlt}>{alt}</Text>
                </View>
                <ChevronRight size={18} color={RENKLER.secondaryText} />
              </TouchableOpacity>
            ))}
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  arka: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.52)',
    justifyContent: 'flex-end'
  },
  panel: {
    backgroundColor: RENKLER.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 28,
    gap: 14
  },
  tutamac: {
    alignSelf: 'center',
    width: 42,
    height: 4,
    borderRadius: 2,
    backgroundColor: RENKLER.border,
    marginBottom: 4
  },
  ustSatir: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  baslik: {
    fontSize: 18,
    fontWeight: '800',
    color: RENKLER.text
  },
  altYazi: {
    fontSize: 12,
    color: RENKLER.secondaryText,
    marginTop: 2
  },
  kapatBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: RENKLER.background,
    alignItems: 'center',
    justifyContent: 'center'
  },
  satir: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: RENKLER.background,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: RENKLER.border
  },
  ikonKutu: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center'
  },
  satirBaslik: {
    fontSize: 14,
    fontWeight: '700',
    color: RENKLER.text
  },
  satirAlt: {
    fontSize: 12,
    color: RENKLER.secondaryText
  }
});
