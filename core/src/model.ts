export type AgTuru = 'WIFI' | 'MOBIL' | 'YOK';
export type IslemTuru = 'ODUNC' | 'IADE' | 'TUKET' | 'STOK_EKLE';
export type IslemDurumu = 'YEREL' | 'KABUL' | 'RED';

export type HataKodu =
  | 'BULUNAMADI'
  | 'GECERSIZ_DEGER'
  | 'ZATEN_ODUNCTE'
  | 'LIMIT_ASIMI'
  | 'ODUNCTE_DEGIL'
  | 'STOK_YETERSIZ'
  | 'BAGLANTI_YOK'
  | 'PIL_DUSUK'
  | 'ERKEN_DENEME'
  | 'YANIT_KAYBI'
  | 'QR_GECERSIZ'
  | 'CIHAZ_KAPALI'
  | 'UYGULAMA_KAPANDI'
  | 'ZAMAN_GERI';

export const HATA_ACIKLAMALARI: Record<HataKodu, string> = {
  BULUNAMADI: 'Kayıt bulunamadı.',
  GECERSIZ_DEGER: 'Geçersiz değer girildi.',
  ZATEN_ODUNCTE: 'Ekipman zaten başka bir kullanıcıda ödünçte.',
  LIMIT_ASIMI: 'Kullanıcının ödünç alabileceği ekipman sınırına ulaşıldı.',
  ODUNCTE_DEGIL: 'Ekipman zaten boşta.',
  STOK_YETERSIZ: 'Malzeme stoğu yetersiz.',
  BAGLANTI_YOK: 'Ağ bağlantısı yok.',
  PIL_DUSUK: 'Pil düzeyi eşiğin altında olduğu için senkronizasyon ertelendi.',
  ERKEN_DENEME: 'Yeniden deneme süresi henüz dolmadı.',
  YANIT_KAYBI: 'Sunucu yanıtı alınamadı.',
  QR_GECERSIZ: 'QR kodu biçimi veya kontrol hanesi geçersiz.',
  CIHAZ_KAPALI: 'Cihaz kapalı durumda.',
  UYGULAMA_KAPANDI: 'Yazım sırasında uygulama kapandı.',
  ZAMAN_GERI: 'Simülasyon zamanı geri alınamaz.'
};

export interface Ayarlar {
  pilEsigi: number;
  mobilPaket: number;
  ilkBeklemeSn: number;
  enFazlaBeklemeSn: number;
}

export interface Rol {
  ad: string;
  enFazlaEkipman: number;
}

export interface Kullanici {
  id: string;
  ad: string;
  rol: string;
}

export interface Ekipman {
  id: string;
  ad: string;
}

export interface Malzeme {
  id: string;
  ad: string;
  stok: number;
}

export interface CihazTanimi {
  id: string;
  no: number;
  ad: string;
}

export interface BaslangicVerisi {
  ayarlar: Ayarlar;
  roller: Record<string, Rol>;
  kullanicilar: Record<string, Kullanici>;
  ekipmanlar: Record<string, Ekipman>;
  malzemeler: Record<string, Malzeme>;
  cihazlar: Record<string, CihazTanimi>;
}

export interface Islem {
  islem_id: string;
  cihaz_id: string;
  cihaz_no: number;
  saat: number;
  tur: IslemTuru;
  ekipman_id?: string | null;
  kullanici_id?: string | null;
  malzeme_id?: string | null;
  adet?: number | null;
  durum: IslemDurumu;
  hata_kodu?: HataKodu | null;
}

export interface SistemGorunumu {
  ekipmanlar: Record<string, string | null>;
  stoklar: Record<string, number>;
}
