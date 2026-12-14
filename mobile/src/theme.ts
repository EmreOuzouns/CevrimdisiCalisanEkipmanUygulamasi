import { Platform, StyleSheet } from 'react-native';

export const RENKLER = {
  primary: '#2F3A28',      // Koyu Haki
  primaryLight: '#3F4D36', // Orta Haki
  secondary: '#D49B1A',    // Sıcak Sarı / Hardal
  secondarySoft: '#FEF6DF',
  background: '#F3F2EC',   // Sıcak Taş Zemini
  surface: '#FFFFFF',
  success: '#2E7D32',      // Orman Yeşili
  successSoft: '#E8F5E9',
  error: '#C63D2F',        // Kiremit Kırmızısı
  errorSoft: '#FDECEC',
  warning: '#D9820B',      // Kehribar
  warningSoft: '#FFF3CD',
  text: '#1E2419',         // Koyu Zeytin
  secondaryText: '#5E6655',// Mat Haki Gri
  border: '#E0DFD5',
  muted: '#E8E6DC'
} as const;

export const GOLGE = Platform.select({
  ios: {
    shadowColor: '#1E2419',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8
  },
  android: {
    elevation: 2
  },
  default: {}
});

export const ortakStiller = StyleSheet.create({
  kart: {
    backgroundColor: RENKLER.surface,
    borderRadius: 14,
    padding: 15,
    borderWidth: 1,
    borderColor: RENKLER.border,
    ...GOLGE
  },
  bolumBaslik: {
    fontSize: 15,
    fontWeight: '700',
    color: RENKLER.text
  },
  altMetin: {
    fontSize: 13,
    color: RENKLER.secondaryText
  },
  girdi: {
    backgroundColor: RENKLER.background,
    borderWidth: 1,
    borderColor: RENKLER.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    color: RENKLER.text
  }
});
