import { BaslangicVerisi, CihazTanimi, Ekipman, Kullanici, Malzeme, Rol } from './model';

/**
 * baslangic.json metnini okuyup yapilandirilmis BaslangicVerisi nesnesine donusturur.
 */
export function baslangicYukle(jsonMetni: string): BaslangicVerisi {
  const ham = JSON.parse(jsonMetni);

  const roller: Record<string, Rol> = {};
  for (const [rolAdi, deger] of Object.entries<any>(ham.roller ?? {})) {
    roller[rolAdi] = {
      ad: rolAdi,
      enFazlaEkipman: deger.en_fazla_ekipman
    };
  }

  const kullanicilar: Record<string, Kullanici> = {};
  for (const u of ham.kullanicilar ?? []) {
    kullanicilar[u.id] = { id: u.id, ad: u.ad, rol: u.rol };
  }

  const ekipmanlar: Record<string, Ekipman> = {};
  for (const e of ham.ekipmanlar ?? []) {
    ekipmanlar[e.id] = { id: e.id, ad: e.ad };
  }

  const malzemeler: Record<string, Malzeme> = {};
  for (const m of ham.malzemeler ?? []) {
    malzemeler[m.id] = { id: m.id, ad: m.ad, stok: m.stok };
  }

  const cihazlar: Record<string, CihazTanimi> = {};
  for (const c of ham.cihazlar ?? []) {
    cihazlar[c.id] = { id: c.id, no: c.no, ad: c.ad };
  }

  return {
    ayarlar: {
      pilEsigi: ham.ayarlar.pil_esigi,
      mobilPaket: ham.ayarlar.mobil_paket,
      ilkBeklemeSn: ham.ayarlar.ilk_bekleme_sn,
      enFazlaBeklemeSn: ham.ayarlar.en_fazla_bekleme_sn
    },
    roller,
    kullanicilar,
    ekipmanlar,
    malzemeler,
    cihazlar
  };
}
