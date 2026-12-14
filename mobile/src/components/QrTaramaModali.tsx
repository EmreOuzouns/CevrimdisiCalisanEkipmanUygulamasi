import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Modal, SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { CameraView } from 'expo-camera';
import { X } from 'lucide-react-native';
import { RENKLER } from '../theme';

interface QrTaramaModaliProps {
  gorunur: boolean;
  onOkundu: (veri: string) => void;
  onKapat: () => void;
}

export function QrTaramaModali({ gorunur, onOkundu, onKapat }: QrTaramaModaliProps) {
  const cizgiAnim = useRef(new Animated.Value(0)).current;
  const tarandiRef = useRef(false);

  useEffect(() => {
    if (!gorunur) {
      tarandiRef.current = false;
      return;
    }
    tarandiRef.current = false;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(cizgiAnim, {
          toValue: 1,
          duration: 1600,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true
        }),
        Animated.timing(cizgiAnim, {
          toValue: 0,
          duration: 1600,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true
        })
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [gorunur, cizgiAnim]);

  const translateY = cizgiAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [12, 208]
  });

  return (
    <Modal visible={gorunur} animationType="slide" onRequestClose={onKapat}>
      <SafeAreaView style={styles.kapsayici}>
        <View style={styles.ustBar}>
          <View>
            <Text style={styles.baslik}>Ekipman QR Kodu Tara</Text>
            <Text style={styles.altYazi}>Kamerayı ekipman etiketine doğrultun</Text>
          </View>
          <TouchableOpacity style={styles.kapatBtn} onPress={onKapat}>
            <X size={20} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        <View style={styles.kameraAlani}>
          {gorunur && (
            <CameraView
              style={StyleSheet.absoluteFillObject}
              facing="back"
              barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
              onBarcodeScanned={({ data }) => {
                if (tarandiRef.current || !data) return;
                tarandiRef.current = true;
                onOkundu(data);
              }}
            />
          )}
          <View style={styles.karartma} pointerEvents="none">
            <View style={styles.cerceve}>
              <View style={[styles.kose, styles.solUst]} />
              <View style={[styles.kose, styles.sagUst]} />
              <View style={[styles.kose, styles.solAlt]} />
              <View style={[styles.kose, styles.sagAlt]} />
              <Animated.View style={[styles.taramaCizgisi, { transform: [{ translateY }] }]} />
            </View>
            <Text style={styles.ipucu}>Örnek biçim: EKP-E1-18</Text>
          </View>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  kapsayici: {
    flex: 1,
    backgroundColor: '#0B1320'
  },
  ustBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: RENKLER.primary
  },
  baslik: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700'
  },
  altYazi: {
    color: '#94A3B8',
    fontSize: 12,
    marginTop: 2
  },
  kapatBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center'
  },
  kameraAlani: {
    flex: 1,
    position: 'relative'
  },
  karartma: {
    flex: 1,
    backgroundColor: 'rgba(11, 19, 32, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 18
  },
  cerceve: {
    width: 230,
    height: 230,
    borderRadius: 16,
    position: 'relative',
    backgroundColor: 'transparent'
  },
  kose: {
    position: 'absolute',
    width: 28,
    height: 28,
    borderColor: RENKLER.secondary,
    borderWidth: 4
  },
  solUst: { top: 0, left: 0, borderRightWidth: 0, borderBottomWidth: 0, borderTopLeftRadius: 14 },
  sagUst: { top: 0, right: 0, borderLeftWidth: 0, borderBottomWidth: 0, borderTopRightRadius: 14 },
  solAlt: { bottom: 0, left: 0, borderRightWidth: 0, borderTopWidth: 0, borderBottomLeftRadius: 14 },
  sagAlt: { bottom: 0, right: 0, borderLeftWidth: 0, borderTopWidth: 0, borderBottomRightRadius: 14 },
  taramaCizgisi: {
    height: 3,
    marginHorizontal: 12,
    borderRadius: 2,
    backgroundColor: RENKLER.secondary
  },
  ipucu: {
    color: '#E2E8F0',
    fontSize: 13,
    fontWeight: '600',
    backgroundColor: 'rgba(20,36,58,0.8)',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999
  }
});
