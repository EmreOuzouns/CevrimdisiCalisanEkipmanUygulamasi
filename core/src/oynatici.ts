import { BaslangicVerisi, HataKodu, Islem, SistemGorunumu } from './model';

export interface OynatmaSonucu {
  gorunum: SistemGorunumu;
  islemler: Islem[];
}

/**
 * K3 Toplam Sira: Once saati kucuk olan, saat esitse cihaz numarasi kucuk olan.
 */
export function toplamSirayaDiz(islemler: Islem[]): Islem[] {
  return [...islemler].sort((a, b) => {
    if (a.saat !== b.saat) return a.saat - b.saat;
    return a.cihaz_no - b.cihaz_no;
  });
}

/**
 * K3, K4, K5: Verilen islem listesini baslangic durumundan baslayarak sirayla uygular.
 */
export function yenidenOynat(baslangic: BaslangicVerisi, islemler: Islem[]): OynatmaSonucu {
  const ekipmanlar: Record<string, string | null> = {};
  for (const id of Object.keys(baslangic.ekipmanlar)) {
    ekipmanlar[id] = null;
  }

  const stoklar: Record<string, number> = {};
  for (const [id, m] of Object.entries(baslangic.malzemeler)) {
    stoklar[id] = m.stok;
  }

  const kullaniciSayisi: Record<string, number> = {};
  for (const id of Object.keys(baslangic.kullanicilar)) {
    kullaniciSayisi[id] = 0;
  }

  const sirali = toplamSirayaDiz(islemler);
  const sonucIslemleri: Islem[] = [];

  for (const islem of sirali) {
    sonucIslemleri.push(
      tekIslemUygula(baslangic, islem, ekipmanlar, stoklar, kullaniciSayisi)
    );
  }

  return {
    gorunum: { ekipmanlar, stoklar },
    islemler: sonucIslemleri
  };
}

export function tekIslemUygula(
  baslangic: BaslangicVerisi,
  islem: Islem,
  ekipmanlar: Record<string, string | null>,
  stoklar: Record<string, number>,
  kullaniciSayisi: Record<string, number>
): Islem {
  let hata: HataKodu | null = null;

  switch (islem.tur) {
    case 'ODUNC': {
      const eId = islem.ekipman_id;
      const kId = islem.kullanici_id;
      if (!eId || !kId || !baslangic.ekipmanlar[eId] || !baslangic.kullanicilar[kId]) {
        hata = 'BULUNAMADI';
      } else if (ekipmanlar[eId] !== null) {
        hata = 'ZATEN_ODUNCTE';
      } else {
        const rolAdi = baslangic.kullanicilar[kId].rol;
        const sinir = baslangic.roller[rolAdi]?.enFazlaEkipman ?? 0;
        const mevcut = kullaniciSayisi[kId] ?? 0;
        if (mevcut >= sinir) {
          hata = 'LIMIT_ASIMI';
        } else {
          ekipmanlar[eId] = kId;
          kullaniciSayisi[kId] = mevcut + 1;
        }
      }
      break;
    }

    case 'IADE': {
      const eId = islem.ekipman_id;
      if (!eId || !baslangic.ekipmanlar[eId]) {
        hata = 'BULUNAMADI';
      } else if (ekipmanlar[eId] === null) {
        hata = 'ODUNCTE_DEGIL';
      } else {
        const sahip = ekipmanlar[eId]!;
        ekipmanlar[eId] = null;
        kullaniciSayisi[sahip] = Math.max(0, (kullaniciSayisi[sahip] ?? 1) - 1);
      }
      break;
    }

    case 'TUKET': {
      const mId = islem.malzeme_id;
      const adet = islem.adet ?? 0;
      if (!mId || !baslangic.malzemeler[mId]) {
        hata = 'BULUNAMADI';
      } else if (stoklar[mId] < adet) {
        hata = 'STOK_YETERSIZ';
      } else {
        stoklar[mId] -= adet;
      }
      break;
    }

    case 'STOK_EKLE': {
      const mId = islem.malzeme_id;
      const adet = islem.adet ?? 0;
      if (!mId || !baslangic.malzemeler[mId]) {
        hata = 'BULUNAMADI';
      } else {
        stoklar[mId] += adet;
      }
      break;
    }
  }

  if (hata === null) {
    return { ...islem, durum: 'KABUL', hata_kodu: null };
  }
  return { ...islem, durum: 'RED', hata_kodu: hata };
}
