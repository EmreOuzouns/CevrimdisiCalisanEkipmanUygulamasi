import fs from 'node:fs';
import {
  baslangicYukle,
  CihazMotoru,
  Islem,
  SunucuMotoru
} from '@ekipman/core';

function islemOzeti(islem: Islem) {
  const ozet: Record<string, unknown> = {
    islem_id: islem.islem_id,
    durum: islem.durum
  };
  if (islem.hata_kodu) {
    ozet.kod = islem.hata_kodu;
  }
  return ozet;
}

function sunucuIslemOzeti(islem: Islem) {
  const ozet: Record<string, unknown> = {
    islem_id: islem.islem_id,
    saat: islem.saat,
    durum: islem.durum
  };
  if (islem.hata_kodu) {
    ozet.kod = islem.hata_kodu;
  }
  return ozet;
}

async function main() {
  const [, , baslangicYolu, komutYolu] = process.argv;
  if (!baslangicYolu || !komutYolu) {
    console.error('Kullanım: node cli/dist/main.js <baslangic.json> <komutlar.jsonl>');
    process.exit(1);
  }

  const baslangic = baslangicYukle(fs.readFileSync(baslangicYolu, 'utf8'));
  const satirlar = fs
    .readFileSync(komutYolu, 'utf8')
    .split(/\r?\n/)
    .filter((s) => s.trim().length > 0);

  const sunucu = new SunucuMotoru(baslangic);
  const cihazlar = new Map<string, CihazMotoru>();
  for (const [id, tanim] of Object.entries(baslangic.cihazlar)) {
    cihazlar.set(id, new CihazMotoru(tanim, baslangic));
  }

  let simulasyonZamani = 0;

  for (let i = 0; i < satirlar.length; i++) {
    const no = i + 1;
    const cmd = JSON.parse(satirlar[i]);
    const komut: string = cmd.komut;
    const cikti: Record<string, unknown> = { no, komut };

    switch (komut) {
      case 'zaman': {
        const yeniZaman: number = cmd.saniye;
        if (yeniZaman < simulasyonZamani) {
          cikti.durum = 'RED';
          cikti.kod = 'ZAMAN_GERI';
        } else {
          simulasyonZamani = yeniZaman;
          cikti.durum = 'TAMAM';
        }
        break;
      }

      case 'cihaz_durumu': {
        const cihaz = cihazlar.get(cmd.cihaz);
        if (!cihaz) {
          cikti.durum = 'RED';
          cikti.kod = 'BULUNAMADI';
        } else {
          if (cmd.ag !== undefined && cmd.ag !== null) cihaz.agTuru = cmd.ag;
          if (cmd.pil !== undefined && cmd.pil !== null) cihaz.pilDuzeyi = cmd.pil;
          cikti.durum = 'TAMAM';
        }
        break;
      }

      case 'kapat': {
        const cihaz = cihazlar.get(cmd.cihaz);
        if (!cihaz) {
          cikti.durum = 'RED';
          cikti.kod = 'BULUNAMADI';
        } else {
          cihaz.kapat();
          cikti.durum = 'TAMAM';
        }
        break;
      }

      case 'ac': {
        const cihaz = cihazlar.get(cmd.cihaz);
        if (!cihaz) {
          cikti.durum = 'RED';
          cikti.kod = 'BULUNAMADI';
        } else {
          cihaz.ac();
          cikti.durum = 'TAMAM';
        }
        break;
      }

      case 'islem': {
        const cihaz = cihazlar.get(cmd.cihaz);
        if (!cihaz) {
          cikti.durum = 'RED';
          cikti.kod = 'BULUNAMADI';
        } else {
          const sonuc = cihaz.islemYap({
            tur: cmd.tur,
            qrMetni: cmd.qr ?? null,
            kullaniciId: cmd.kullanici ?? null,
            malzemeId: cmd.malzeme ?? null,
            adet: cmd.adet ?? null,
            yazimdaKapanma: Boolean(cmd.kapanma)
          });
          if (sonuc.basarili) {
            cikti.durum = 'TAMAM';
            cikti.islem_id = sonuc.islem.islem_id;
            cikti.saat = sonuc.islem.saat;
          } else {
            cikti.durum = 'RED';
            cikti.kod = sonuc.kod;
          }
        }
        break;
      }

      case 'senkron': {
        const cihaz = cihazlar.get(cmd.cihaz);
        if (!cihaz) {
          cikti.durum = 'RED';
          cikti.kod = 'BULUNAMADI';
        } else {
          const sonuc = await cihaz.senkronizeEt(
            simulasyonZamani,
            Boolean(cmd.yanit_kayip),
            (gonderilecekler) => sunucu.senkronizeEt(gonderilecekler)
          );
          if (sonuc.basarili) {
            cikti.durum = 'TAMAM';
            cikti.gonderilen = sonuc.gonderilen;
            cikti.tekrar = sonuc.tekrar;
            cikti.alinan = sonuc.alinan;
            cikti.saat = sonuc.saat;
            cikti.kalan = sonuc.kalan;
            cikti.sonuclar = sonuc.sonuclar.map(islemOzeti);
            cikti.degisenler = sonuc.degisenler.map(islemOzeti);
          } else {
            cikti.durum = 'RED';
            cikti.kod = sonuc.kod;
          }
        }
        break;
      }

      case 'sorgu': {
        if (cmd.yer === 'SUNUCU') {
          const g = sunucu.gorunum();
          cikti.durum = 'TAMAM';
          cikti.ekipmanlar = g.ekipmanlar;
          cikti.stok = g.stoklar;
          cikti.islemler = sunucu.kayit().map(sunucuIslemOzeti);
        } else {
          const cihaz = cihazlar.get(cmd.yer);
          if (!cihaz) {
            cikti.durum = 'RED';
            cikti.kod = 'BULUNAMADI';
          } else {
            const g = cihaz.yerelGorunum().gorunum;
            cikti.durum = 'TAMAM';
            cikti.acik = cihaz.acik;
            cikti.saat = cihaz.saat;
            cikti.ekipmanlar = g.ekipmanlar;
            cikti.stok = g.stoklar;
            cikti.bekleyen = cihaz.bekleyenler().map((x) => x.islem_id);
            cikti.sonraki_deneme = cihaz.sonrakiDeneme;
          }
        }
        break;
      }
    }

    process.stdout.write(JSON.stringify(cikti) + '\n');
  }
}

main();
