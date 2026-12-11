import { AgTuru, BaslangicVerisi, CihazTanimi, HataKodu, Islem, IslemTuru } from './model';
import { OynatmaSonucu, tekIslemUygula, yenidenOynat } from './oynatici';
import { qrCoz } from './qr';
import { SunucuSenkronSonucu } from './sunucu';

export interface CihazKaliciDurum {
  bekleyenIslemler: Islem[];
  bilinenKayit: Islem[];
  saat: number;
  islemSayaci: number;
}

export type IslemKayitSonucu =
  | { basarili: true; islem: Islem }
  | { basarili: false; kod: HataKodu };

export type CihazSenkronSonucu =
  | {
      basarili: true;
      gonderilen: number;
      tekrar: number;
      alinan: number;
      saat: number;
      kalan: number;
      sonuclar: Islem[];
      degisenler: Islem[];
    }
  | { basarili: false; kod: HataKodu };

export class CihazMotoru {
  // Kalici veriler (yerel veri tabaninda tutulur)
  private bekleyenIslemler: Islem[] = [];
  private bilinenKayit: Islem[] = [];
  saat = 0;
  islemSayaci = 0;

  // Bellekte tutulan veriler (uygulama kapaninca sifirlanir)
  hataSayisi = 0;
  sonrakiDeneme = 0;

  // Cihaz ozellikleri (uygulama kapaninca degismez)
  acik = true;
  agTuru: AgTuru = 'WIFI';
  pilDuzeyi = 100;

  constructor(
    public readonly tanim: CihazTanimi,
    public readonly baslangic: BaslangicVerisi,
    baslangicKaliciDurum?: CihazKaliciDurum
  ) {
    if (baslangicKaliciDurum) {
      this.bekleyenIslemler = [...baslangicKaliciDurum.bekleyenIslemler];
      this.bilinenKayit = [...baslangicKaliciDurum.bilinenKayit];
      this.saat = baslangicKaliciDurum.saat;
      this.islemSayaci = baslangicKaliciDurum.islemSayaci;
    }
  }

  kaliciDurum(): CihazKaliciDurum {
    return {
      bekleyenIslemler: [...this.bekleyenIslemler],
      bilinenKayit: [...this.bilinenKayit],
      saat: this.saat,
      islemSayaci: this.islemSayaci
    };
  }

  bekleyenler(): Islem[] {
    return [...this.bekleyenIslemler];
  }

  bilinenler(): Islem[] {
    return [...this.bilinenKayit];
  }

  yerelGorunum(): OynatmaSonucu {
    return yenidenOynat(this.baslangic, [...this.bilinenKayit, ...this.bekleyenIslemler]);
  }

  kapat(): void {
    if (!this.acik) return;
    this.acik = false;
    this.hataSayisi = 0;
    this.sonrakiDeneme = 0;
  }

  ac(): void {
    if (this.acik) return;
    this.acik = true;
    this.hataSayisi = 0;
    this.sonrakiDeneme = 0;
  }

  islemYap(params: {
    tur: IslemTuru;
    qrMetni?: string | null;
    kullaniciId?: string | null;
    malzemeId?: string | null;
    adet?: number | null;
    yazimdaKapanma?: boolean;
    atomikYazimHook?: (durum: CihazKaliciDurum) => void;
  }): IslemKayitSonucu {
    if (!this.acik) {
      return { basarili: false, kod: 'CIHAZ_KAPALI' };
    }

    const { tur, qrMetni, kullaniciId, malzemeId, adet, yazimdaKapanma = false, atomikYazimHook } = params;

    if ((tur === 'TUKET' || tur === 'STOK_EKLE') && (!adet || !Number.isInteger(adet) || adet < 1)) {
      return { basarili: false, kod: 'GECERSIZ_DEGER' };
    }

    let cozulmusEkipmanId: string | null = null;
    if (tur === 'ODUNC' || tur === 'IADE') {
      cozulmusEkipmanId = qrMetni ? qrCoz(qrMetni) : null;
      if (!cozulmusEkipmanId) {
        return { basarili: false, kod: 'QR_GECERSIZ' };
      }
    }

    const yeniSaat = this.saat + 1;
    const yeniSayac = this.islemSayaci + 1;
    const adayIslem: Islem = {
      islem_id: `${this.tanim.id}-${yeniSayac}`,
      cihaz_id: this.tanim.id,
      cihaz_no: this.tanim.no,
      saat: yeniSaat,
      tur,
      ekipman_id: cozulmusEkipmanId,
      kullanici_id: kullaniciId ?? null,
      malzeme_id: malzemeId ?? null,
      adet: adet ?? null,
      durum: 'YEREL',
      hata_kodu: null
    };

    // K6: Yerel gorunum uzerinde K4 kontrolu
    const mevcutGorunum = this.yerelGorunum().gorunum;
    const ekipmanKopya = { ...mevcutGorunum.ekipmanlar };
    const stokKopya = { ...mevcutGorunum.stoklar };
    const kullaniciSayisi: Record<string, number> = {};
    for (const kId of Object.keys(this.baslangic.kullanicilar)) {
      kullaniciSayisi[kId] = 0;
    }
    for (const sahip of Object.values(ekipmanKopya)) {
      if (sahip) {
        kullaniciSayisi[sahip] = (kullaniciSayisi[sahip] ?? 0) + 1;
      }
    }

    const denetim = tekIslemUygula(this.baslangic, adayIslem, ekipmanKopya, stokKopya, kullaniciSayisi);
    if (denetim.durum === 'RED') {
      return { basarili: false, kod: denetim.hata_kodu ?? 'BULUNAMADI' };
    }

    // K10: Yazim sirasinda kapanma
    if (yazimdaKapanma) {
      this.kapat();
      return { basarili: false, kod: 'UYGULAMA_KAPANDI' };
    }

    const sonrakiDurum: CihazKaliciDurum = {
      bekleyenIslemler: [...this.bekleyenIslemler, adayIslem],
      bilinenKayit: [...this.bilinenKayit],
      saat: yeniSaat,
      islemSayaci: yeniSayac
    };
    atomikYazimHook?.(sonrakiDurum);

    this.saat = yeniSaat;
    this.islemSayaci = yeniSayac;
    this.bekleyenIslemler.push(adayIslem);

    return { basarili: true, islem: adayIslem };
  }

  beklemeSuresiHesapla(hata: number): number {
    const ham = this.baslangic.ayarlar.ilkBeklemeSn * Math.pow(2, hata - 1);
    return Math.min(ham, this.baslangic.ayarlar.enFazlaBeklemeSn);
  }

  gonderilecekIslemleriSec(): Islem[] {
    if (this.agTuru === 'WIFI') return [...this.bekleyenIslemler];
    if (this.agTuru === 'MOBIL') return this.bekleyenIslemler.slice(0, this.baslangic.ayarlar.mobilPaket);
    return [];
  }

  async senkronizeEt(
    simdiZaman: number,
    yanitKaybi: boolean,
    sunucuCagrisi: (gonderilecekler: Islem[]) => Promise<SunucuSenkronSonucu> | SunucuSenkronSonucu
  ): Promise<CihazSenkronSonucu> {
    if (!this.acik) {
      return { basarili: false, kod: 'CIHAZ_KAPALI' };
    }

    if (simdiZaman < this.sonrakiDeneme) {
      return { basarili: false, kod: 'ERKEN_DENEME' };
    }

    if (this.agTuru === 'YOK') {
      this.hataSayisi++;
      this.sonrakiDeneme = simdiZaman + this.beklemeSuresiHesapla(this.hataSayisi);
      return { basarili: false, kod: 'BAGLANTI_YOK' };
    }

    if (this.pilDuzeyi < this.baslangic.ayarlar.pilEsigi) {
      return { basarili: false, kod: 'PIL_DUSUK' };
    }

    const gonderilecekler = this.gonderilecekIslemleriSec();
    const sunucuSonuc = await sunucuCagrisi(gonderilecekler);

    if (yanitKaybi) {
      this.hataSayisi++;
      this.sonrakiDeneme = simdiZaman + this.beklemeSuresiHesapla(this.hataSayisi);
      return { basarili: false, kod: 'YANIT_KAYBI' };
    }

    const oncekiBilinenIdler = new Set(this.bilinenKayit.map((i) => i.islem_id));
    const gonderilenIdSeti = new Set(gonderilecekler.map((i) => i.islem_id));

    this.bekleyenIslemler = this.bekleyenIslemler.filter((i) => !gonderilenIdSeti.has(i.islem_id));
    this.bilinenKayit = [...sunucuSonuc.guncel_kayit];

    const enBuyukSunucuSaati = sunucuSonuc.guncel_kayit.reduce((maks, i) => Math.max(maks, i.saat), 0);
    this.saat = Math.max(this.saat, enBuyukSunucuSaati);

    this.hataSayisi = 0;
    this.sonrakiDeneme = 0;

    const alinan = sunucuSonuc.guncel_kayit.filter(
      (i) => i.cihaz_id !== this.tanim.id && !oncekiBilinenIdler.has(i.islem_id)
    ).length;

    const sunucuHaritasi = new Map(sunucuSonuc.guncel_kayit.map((i) => [i.islem_id, i]));
    const sonuclar = gonderilecekler.map((i) => sunucuHaritasi.get(i.islem_id)!).filter(Boolean);

    return {
      basarili: true,
      gonderilen: sunucuSonuc.gonderilen,
      tekrar: sunucuSonuc.tekrar,
      alinan,
      saat: this.saat,
      kalan: this.bekleyenIslemler.length,
      sonuclar,
      degisenler: sunucuSonuc.degisenler
    };
  }
}
