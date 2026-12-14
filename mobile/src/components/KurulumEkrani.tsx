import React from 'react';
import {
  ActivityIndicator,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { AlertCircle, CheckCircle2, FlaskConical, Server, Tablet } from 'lucide-react-native';
import { BaslangicVerisi } from '@ekipman/core';
import { GOLGE, RENKLER, ortakStiller } from '../theme';

interface KurulumEkraniProps {
  sunucuAdresi: string;
  onSunucuAdresiDegis: (deger: string) => void;
  onVeriAl: () => void;
  yukleniyor: boolean;
  hata: string | null;
  baslangic: BaslangicVerisi | null;
  onCihazSec: (cihazId: string) => void;
}

export function KurulumEkrani({
  sunucuAdresi,
  onSunucuAdresiDegis,
  onVeriAl,
  yukleniyor,
  hata,
  baslangic,
  onCihazSec
}: KurulumEkraniProps) {
  return (
    <SafeAreaView style={styles.kapsayici}>
      <ScrollView contentContainerStyle={styles.icerik}>
        <View style={styles.hero}>
          <View style={styles.logoBuyuk}>
            <FlaskConical size={30} color="#FFFFFF" strokeWidth={2.2} />
          </View>
          <Text style={styles.baslik}>LabTrack</Text>
          <Text style={styles.altBaslik}>
            Laboratuvar Ekipman & Sarf Malzeme Takip Sistemi
          </Text>
        </View>

        <View style={ortakStiller.kart}>
          <View style={styles.satirBaslik}>
            <Server size={18} color={RENKLER.primary} />
            <Text style={ortakStiller.bolumBaslik}>Sunucu Bağlantısı</Text>
          </View>
          <Text style={[ortakStiller.altMetin, { marginTop: 6, marginBottom: 12 }]}>
            İlk açılışta başlangıç ayarlarını ve envanter tanımlarını almak için sunucu adresini girin.
          </Text>

          <TextInput
            style={ortakStiller.girdi}
            value={sunucuAdresi}
            onChangeText={onSunucuAdresiDegis}
            placeholder="http://10.0.2.2:8080"
            placeholderTextColor={RENKLER.secondaryText}
            autoCapitalize="none"
            autoCorrect={false}
          />

          <TouchableOpacity
            style={[styles.anaButon, yukleniyor && { opacity: 0.75 }]}
            onPress={onVeriAl}
            disabled={yukleniyor}
            activeOpacity={0.85}
          >
            {yukleniyor ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <CheckCircle2 size={18} color="#FFFFFF" />
            )}
            <Text style={styles.anaButonYazi}>
              {yukleniyor ? 'Bağlanılıyor...' : 'Başlangıç Verisini Al'}
            </Text>
          </TouchableOpacity>

          {hata && (
            <View style={styles.hataKutu}>
              <AlertCircle size={18} color={RENKLER.error} />
              <Text style={styles.hataMetin}>{hata}</Text>
            </View>
          )}
        </View>

        {baslangic && (
          <View style={{ gap: 10 }}>
            <Text style={[ortakStiller.bolumBaslik, { marginTop: 4 }]}>
              Bu Tableti Seçin
            </Text>
            {Object.values(baslangic.cihazlar).map((c) => (
              <TouchableOpacity
                key={c.id}
                style={[styles.cihazKart, GOLGE]}
                onPress={() => onCihazSec(c.id)}
                activeOpacity={0.8}
              >
                <View style={styles.cihazIkon}>
                  <Tablet size={22} color={RENKLER.secondary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cihazAd}>
                    {c.id} • No: {c.no}
                  </Text>
                  <Text style={ortakStiller.altMetin}>{c.ad}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  kapsayici: {
    flex: 1,
    backgroundColor: RENKLER.background
  },
  icerik: {
    padding: 20,
    gap: 16
  },
  hero: {
    alignItems: 'center',
    paddingVertical: 18,
    gap: 8
  },
  logoBuyuk: {
    width: 60,
    height: 60,
    borderRadius: 18,
    backgroundColor: RENKLER.primary,
    alignItems: 'center',
    justifyContent: 'center'
  },
  baslik: {
    fontSize: 26,
    fontWeight: '800',
    color: RENKLER.primary
  },
  altBaslik: {
    fontSize: 13,
    color: RENKLER.secondaryText,
    textAlign: 'center'
  },
  satirBaslik: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  anaButon: {
    marginTop: 12,
    backgroundColor: RENKLER.secondary,
    borderRadius: 12,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8
  },
  anaButonYazi: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700'
  },
  hataKutu: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: RENKLER.errorSoft,
    padding: 12,
    borderRadius: 10
  },
  hataMetin: {
    flex: 1,
    color: RENKLER.error,
    fontSize: 13,
    fontWeight: '600'
  },
  cihazKart: {
    backgroundColor: RENKLER.surface,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: RENKLER.border,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12
  },
  cihazIkon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: RENKLER.secondarySoft,
    alignItems: 'center',
    justifyContent: 'center'
  },
  cihazAd: {
    fontSize: 15,
    fontWeight: '700',
    color: RENKLER.text
  }
});
