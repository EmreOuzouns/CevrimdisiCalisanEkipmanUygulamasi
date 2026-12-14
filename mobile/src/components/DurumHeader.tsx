import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import {
  ArrowLeft,
  Battery,
  BatteryCharging,
  BatteryWarning,
  Clock,
  Signal,
  Wifi,
  WifiOff
} from 'lucide-react-native';
import { AgTuru } from '@ekipman/core';
import { RENKLER } from '../theme';

interface DurumHeaderProps {
  etkinAg: AgTuru;
  etkinPil: number;
  pilEsigi: number;
  bekleyenSayisi: number;
  saat: number;
  onGeri?: () => void;
  baslik?: string;
}

export function DurumHeader({
  etkinAg,
  etkinPil,
  pilEsigi,
  bekleyenSayisi,
  saat,
  onGeri,
  baslik
}: DurumHeaderProps) {
  const pilDusuk = etkinPil < pilEsigi;

  const AgIkon = etkinAg === 'WIFI' ? Wifi : etkinAg === 'MOBIL' ? Signal : WifiOff;
  const agRenk = etkinAg === 'YOK' ? RENKLER.error : RENKLER.secondary;
  const agEtiket = etkinAg === 'WIFI' ? 'Wi-Fi' : etkinAg === 'MOBIL' ? 'Mobil Veri' : 'Çevrimdışı';

  const PilIkon = pilDusuk ? BatteryWarning : etkinPil >= 80 ? BatteryCharging : Battery;
  const pilRenk = pilDusuk ? RENKLER.warning : '#E2E8F0';

  return (
    <View style={styles.kapsayici}>
      {onGeri && (
        <View style={styles.ustSatir}>
          <TouchableOpacity style={styles.geriBtn} onPress={onGeri} activeOpacity={0.75}>
            <ArrowLeft size={19} color="#FFFFFF" strokeWidth={2.2} />
          </TouchableOpacity>
          <Text style={styles.ustBaslik} numberOfLines={1}>
            {baslik ?? 'Geri'}
          </Text>
        </View>
      )}

      <View style={styles.durumBand}>
        <View style={styles.rozet}>
          <AgIkon size={13} color={agRenk} strokeWidth={2.2} />
          <Text style={[styles.rozetYazi, etkinAg === 'YOK' && { color: '#FCA5A5' }]}>
            {agEtiket}
          </Text>
        </View>

        <View style={styles.ayirici} />

        <View style={styles.rozet}>
          <PilIkon size={13} color={pilRenk} strokeWidth={2.2} />
          <Text style={[styles.rozetYazi, pilDusuk && { color: '#FCD34D' }]}>
            %{etkinPil}
          </Text>
        </View>

        <View style={styles.ayirici} />

        <View style={styles.rozet}>
          <Clock size={13} color="#94A3B8" strokeWidth={2.2} />
          <Text style={styles.rozetYazi}>Saat: {saat}</Text>
        </View>

        <View style={styles.ayirici} />

        <View style={[styles.bekleyenKapsul, bekleyenSayisi > 0 && styles.bekleyenKapsulAktif]}>
          <Text style={[styles.bekleyenYazi, bekleyenSayisi > 0 && { color: '#14243A' }]}>
            Bekleyen: {bekleyenSayisi}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  kapsayici: {
    backgroundColor: RENKLER.primary,
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 8
  },
  ustSatir: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10
  },
  geriBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center'
  },
  ustBaslik: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700'
  },
  durumBand: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
    gap: 6
  },
  rozet: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5
  },
  rozetYazi: {
    color: '#E2E8F0',
    fontSize: 12,
    fontWeight: '600'
  },
  ayirici: {
    width: 1,
    height: 12,
    backgroundColor: 'rgba(255,255,255,0.18)'
  },
  bekleyenKapsul: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.12)'
  },
  bekleyenKapsulAktif: {
    backgroundColor: RENKLER.warning
  },
  bekleyenYazi: {
    color: '#E2E8F0',
    fontSize: 11,
    fontWeight: '700'
  }
});
