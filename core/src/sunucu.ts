import { BaslangicVerisi, Islem, SistemGorunumu } from './model';
import { OynatmaSonucu, yenidenOynat } from './oynatici';

export interface SunucuSenkronSonucu {
  gonderilen: number;
  tekrar: number;
  guncel_kayit: Islem[];
  degisenler: Islem[];
  gorunum: SistemGorunumu;
}

export class SunucuMotoru {
  private readonly kayitHaritasi = new Map<string, Islem>();
  private sonOynatma: OynatmaSonucu;

  constructor(private readonly baslangic: BaslangicVerisi) {
    this.sonOynatma = yenidenOynat(baslangic, []);
  }

  kayit(): Islem[] {
    return this.sonOynatma.islemler;
  }

  gorunum(): SistemGorunumu {
    return this.sonOynatma.gorunum;
  }

  senkronizeEt(gelenIslemler: Islem[]): SunucuSenkronSonucu {
    const oncekiDurumlar = new Map<string, Islem>();
    for (const islem of this.sonOynatma.islemler) {
      oncekiDurumlar.set(islem.islem_id, islem);
    }

    let gonderilen = 0;
    let tekrar = 0;

    for (const islem of gelenIslemler) {
      if (this.kayitHaritasi.has(islem.islem_id)) {
        tekrar++;
      } else {
        this.kayitHaritasi.set(islem.islem_id, islem);
        gonderilen++;
      }
    }

    this.sonOynatma = yenidenOynat(this.baslangic, Array.from(this.kayitHaritasi.values()));

    const degisenler = this.sonOynatma.islemler.filter((guncel) => {
      const eski = oncekiDurumlar.get(guncel.islem_id);
      return eski !== undefined && (eski.durum !== guncel.durum || eski.hata_kodu !== guncel.hata_kodu);
    });

    return {
      gonderilen,
      tekrar,
      guncel_kayit: this.sonOynatma.islemler,
      degisenler,
      gorunum: this.sonOynatma.gorunum
    };
  }
}
