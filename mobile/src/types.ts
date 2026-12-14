export type Sekme = 'anasayfa' | 'envanter' | 'kullanicilar' | 'ayarlar';

export interface EkranMesaji {
  baslik: string;
  detay: string;
  hataMi: boolean;
}

export interface SonSenkronIstatistik {
  gonderilen: number;
  alinan: number;
  tekrar: number;
  kalan: number;
  saat: number;
  zamanEtiketi: string;
}
