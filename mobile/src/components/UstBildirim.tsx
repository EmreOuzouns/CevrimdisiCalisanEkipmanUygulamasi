import React, { useEffect, useRef } from 'react';
import { Animated, PanResponder, StyleSheet, Text, View } from 'react-native';
import { AlertCircle, CheckCircle2 } from 'lucide-react-native';
import { GOLGE, RENKLER } from '../theme';
import { EkranMesaji } from '../types';

interface UstBildirimProps {
  mesaj: EkranMesaji | null;
  onKapat: () => void;
}

export function UstBildirim({ mesaj, onKapat }: UstBildirimProps) {
  const translateY = useRef(new Animated.Value(-120)).current;
  const translateX = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const onKapatRef = useRef(onKapat);
  onKapatRef.current = onKapat;

  const yukariKapat = () => {
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: -120,
        duration: 220,
        useNativeDriver: true
      }),
      Animated.timing(opacity, {
        toValue: 0,
        duration: 180,
        useNativeDriver: true
      })
    ]).start(() => onKapatRef.current());
  };

  const sagaKapat = () => {
    Animated.parallel([
      Animated.timing(translateX, {
        toValue: 420,
        duration: 200,
        useNativeDriver: true
      }),
      Animated.timing(opacity, {
        toValue: 0,
        duration: 180,
        useNativeDriver: true
      })
    ]).start(() => onKapatRef.current());
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, gs) => Math.abs(gs.dx) > 4,
      onPanResponderMove: (_, gs) => {
        if (gs.dx > 0) {
          translateX.setValue(gs.dx);
        }
      },
      onPanResponderRelease: (_, gs) => {
        if (gs.dx > 70 || gs.vx > 0.5) {
          sagaKapat();
        } else {
          Animated.spring(translateX, {
            toValue: 0,
            useNativeDriver: true,
            damping: 18,
            stiffness: 200
          }).start();
        }
      }
    })
  ).current;

  useEffect(() => {
    if (!mesaj) return;

    translateY.setValue(-120);
    translateX.setValue(0);
    opacity.setValue(0);

    Animated.parallel([
      Animated.spring(translateY, {
        toValue: 0,
        useNativeDriver: true,
        damping: 16,
        stiffness: 180
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true
      })
    ]).start();

    const timer = setTimeout(() => {
      yukariKapat();
    }, 4000);

    return () => clearTimeout(timer);
  }, [mesaj]);

  if (!mesaj) return null;

  const arkaRenk = mesaj.hataMi ? RENKLER.errorSoft : RENKLER.successSoft;
  const kenarRenk = mesaj.hataMi ? RENKLER.error : RENKLER.success;
  const Ikon = mesaj.hataMi ? AlertCircle : CheckCircle2;

  return (
    <Animated.View
      {...panResponder.panHandlers}
      style={[
        styles.kapsayici,
        { transform: [{ translateY }, { translateX }], opacity }
      ]}
    >
      <View style={[styles.kart, GOLGE, { backgroundColor: arkaRenk, borderColor: kenarRenk }]}>
        <Ikon size={20} color={kenarRenk} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={[styles.baslik, { color: kenarRenk }]} numberOfLines={1}>
            {mesaj.baslik}
          </Text>
          <Text style={styles.detay} numberOfLines={2}>
            {mesaj.detay}
          </Text>
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  kapsayici: {
    position: 'absolute',
    top: 8,
    left: 14,
    right: 14,
    zIndex: 50
  },
  kart: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1
  },
  baslik: {
    fontSize: 13,
    fontWeight: '800'
  },
  detay: {
    fontSize: 12,
    color: RENKLER.text
  }
});
