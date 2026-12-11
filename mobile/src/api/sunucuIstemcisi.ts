import { Islem, SunucuSenkronSonucu } from '@ekipman/core';

export async function baslangicGetir(sunucuAdresi: string): Promise<string> {
  const taban = sunucuAdresi.trim().replace(/\/+$/, '');
  const yanit = await fetch(`${taban}/baslangic`);
  if (!yanit.ok) {
    throw new Error(`Sunucu hatası: HTTP ${yanit.status}`);
  }
  return yanit.text();
}

export async function sunucuyaSenkronGonder(
  sunucuAdresi: string,
  islemler: Islem[],
  yanitKaybiSimulasyonu: boolean
): Promise<SunucuSenkronSonucu> {
  const taban = sunucuAdresi.trim().replace(/\/+$/, '');
  const yanit = await fetch(`${taban}/senkron`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ islemler })
  });

  if (!yanit.ok) {
    throw new Error(`Senkronizasyon HTTP hatası: ${yanit.status}`);
  }

  const veri = await yanit.json();

  if (yanitKaybiSimulasyonu) {
    // Istek sunucuya ulasip islendi, ancak yanit islenmeden atilir (K7).
    return {
      gonderilen: 0,
      tekrar: 0,
      guncel_kayit: [],
      degisenler: [],
      gorunum: { ekipmanlar: {}, stoklar: {} }
    };
  }

  return {
    gonderilen: veri.gonderilen,
    tekrar: veri.tekrar,
    guncel_kayit: veri.guncel_kayit,
    degisenler: veri.degisenler,
    gorunum: { ekipmanlar: {}, stoklar: {} }
  };
}
