import * as SQLite from 'expo-sqlite';
import { CihazKaliciDurum, HataKodu, Islem, IslemDurumu, IslemTuru } from '@ekipman/core';

export interface KayitliKurulum {
  sunucuAdresi: string;
  baslangicJson: string;
  seciliCihazId: string;
}

const db = SQLite.openDatabaseSync('ekipman_takip.db');

export function veritabaniniHazirla(): void {
  db.execSync(`
    CREATE TABLE IF NOT EXISTS meta (
      anahtar TEXT PRIMARY KEY,
      deger TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS bekleyen_islemler (
      sira INTEGER PRIMARY KEY AUTOINCREMENT,
      islem_id TEXT NOT NULL UNIQUE,
      cihaz_id TEXT NOT NULL,
      cihaz_no INTEGER NOT NULL,
      saat INTEGER NOT NULL,
      tur TEXT NOT NULL,
      ekipman_id TEXT,
      kullanici_id TEXT,
      malzeme_id TEXT,
      adet INTEGER,
      durum TEXT NOT NULL,
      hata_kodu TEXT
    );
    CREATE TABLE IF NOT EXISTS bilinen_kayit (
      sira INTEGER PRIMARY KEY AUTOINCREMENT,
      islem_id TEXT NOT NULL UNIQUE,
      cihaz_id TEXT NOT NULL,
      cihaz_no INTEGER NOT NULL,
      saat INTEGER NOT NULL,
      tur TEXT NOT NULL,
      ekipman_id TEXT,
      kullanici_id TEXT,
      malzeme_id TEXT,
      adet INTEGER,
      durum TEXT NOT NULL,
      hata_kodu TEXT
    );
  `);
}

function metaOku(anahtar: string): string | null {
  const satir = db.getFirstSync<{ deger: string }>('SELECT deger FROM meta WHERE anahtar = ?', [anahtar]);
  return satir ? satir.deger : null;
}

function metaYaz(anahtar: string, deger: string): void {
  db.runSync('INSERT OR REPLACE INTO meta (anahtar, deger) VALUES (?, ?)', [anahtar, deger]);
}

export function kurulumOku(): KayitliKurulum | null {
  const sunucuAdresi = metaOku('sunucu_adresi');
  const baslangicJson = metaOku('baslangic_json');
  const seciliCihazId = metaOku('secili_cihaz_id');
  if (!sunucuAdresi || !baslangicJson || !seciliCihazId) return null;
  return { sunucuAdresi, baslangicJson, seciliCihazId };
}

export function kurulumKaydet(sunucuAdresi: string, baslangicJson: string, seciliCihazId: string): void {
  db.withTransactionSync(() => {
    metaYaz('sunucu_adresi', sunucuAdresi);
    metaYaz('baslangic_json', baslangicJson);
    metaYaz('secili_cihaz_id', seciliCihazId);
    if (metaOku('saat') === null) metaYaz('saat', '0');
    if (metaOku('islem_sayaci') === null) metaYaz('islem_sayaci', '0');
  });
}

export function kurulumSifirla(): void {
  db.withTransactionSync(() => {
    db.runSync('DELETE FROM meta');
    db.runSync('DELETE FROM bekleyen_islemler');
    db.runSync('DELETE FROM bilinen_kayit');
  });
}

function tablodanIslemleriOku(tablo: 'bekleyen_islemler' | 'bilinen_kayit'): Islem[] {
  const satirlar = db.getAllSync<any>(`SELECT * FROM ${tablo} ORDER BY sira ASC`);
  return satirlar.map((r) => ({
    islem_id: r.islem_id,
    cihaz_id: r.cihaz_id,
    cihaz_no: r.cihaz_no,
    saat: r.saat,
    tur: r.tur as IslemTuru,
    ekipman_id: r.ekipman_id ?? null,
    kullanici_id: r.kullanici_id ?? null,
    malzeme_id: r.malzeme_id ?? null,
    adet: r.adet ?? null,
    durum: r.durum as IslemDurumu,
    hata_kodu: (r.hata_kodu as HataKodu) ?? null
  }));
}

export function kaliciDurumuOku(): CihazKaliciDurum {
  const saat = Number(metaOku('saat') ?? '0');
  const islemSayaci = Number(metaOku('islem_sayaci') ?? '0');
  return {
    bekleyenIslemler: tablodanIslemleriOku('bekleyen_islemler'),
    bilinenKayit: tablodanIslemleriOku('bilinen_kayit'),
    saat,
    islemSayaci
  };
}

/**
 * K10: Bekleyen islemler, bilinen kayit, saat ve sayaci tek SQLite transaction icinde atomik olarak yazar.
 */
export function kaliciDurumuAtomikKaydet(durum: CihazKaliciDurum): void {
  db.withTransactionSync(() => {
    metaYaz('saat', String(durum.saat));
    metaYaz('islem_sayaci', String(durum.islemSayaci));

    db.runSync('DELETE FROM bekleyen_islemler');
    for (const i of durum.bekleyenIslemler) {
      db.runSync(
        `INSERT INTO bekleyen_islemler
         (islem_id, cihaz_id, cihaz_no, saat, tur, ekipman_id, kullanici_id, malzeme_id, adet, durum, hata_kodu)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          i.islem_id,
          i.cihaz_id,
          i.cihaz_no,
          i.saat,
          i.tur,
          i.ekipman_id ?? null,
          i.kullanici_id ?? null,
          i.malzeme_id ?? null,
          i.adet ?? null,
          i.durum,
          i.hata_kodu ?? null
        ]
      );
    }

    db.runSync('DELETE FROM bilinen_kayit');
    for (const i of durum.bilinenKayit) {
      db.runSync(
        `INSERT INTO bilinen_kayit
         (islem_id, cihaz_id, cihaz_no, saat, tur, ekipman_id, kullanici_id, malzeme_id, adet, durum, hata_kodu)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          i.islem_id,
          i.cihaz_id,
          i.cihaz_no,
          i.saat,
          i.tur,
          i.ekipman_id ?? null,
          i.kullanici_id ?? null,
          i.malzeme_id ?? null,
          i.adet ?? null,
          i.durum,
          i.hata_kodu ?? null
        ]
      );
    }
  });
}
