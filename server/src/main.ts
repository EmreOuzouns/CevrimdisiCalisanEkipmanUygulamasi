import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { baslangicYukle, Islem, SunucuMotoru } from '@ekipman/core';

const baslangicDosyaYolu = process.argv[2] ?? path.join(process.cwd(), 'ornekler', 'baslangic.json');
const port = Number(process.argv[3] ?? 8080);

if (!fs.existsSync(baslangicDosyaYolu)) {
  console.error(`Başlangıç dosyası bulunamadı: ${baslangicDosyaYolu}`);
  process.exit(1);
}

const baslangicMetni = fs.readFileSync(baslangicDosyaYolu, 'utf8');
const baslangic = baslangicYukle(baslangicMetni);
const sunucuMotoru = new SunucuMotoru(baslangic);

function govdeOku(req: http.IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const parcalar: Buffer[] = [];
    req.on('data', (chunk) => parcalar.push(chunk));
    req.on('end', () => resolve(Buffer.concat(parcalar).toString('utf8')));
    req.on('error', reject);
  });
}

function jsonGonder(res: http.ServerResponse, kod: number, govde: string) {
  res.writeHead(kod, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*'
  });
  res.end(govde);
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    });
    res.end();
    return;
  }

  if (req.url === '/baslangic') {
    if (req.method !== 'GET') {
      jsonGonder(res, 405, JSON.stringify({ hata: 'Yalnızca GET desteklenir' }));
      return;
    }
    jsonGonder(res, 200, baslangicMetni);
    return;
  }

  if (req.url === '/senkron') {
    if (req.method !== 'POST') {
      jsonGonder(res, 405, JSON.stringify({ hata: 'Yalnızca POST desteklenir' }));
      return;
    }
    try {
      const hamGovde = await govdeOku(req);
      const istek = JSON.parse(hamGovde);
      const gelenIslemler: Islem[] = istek.islemler ?? [];
      const sonuc = sunucuMotoru.senkronizeEt(gelenIslemler);
      jsonGonder(
        res,
        200,
        JSON.stringify({
          gonderilen: sonuc.gonderilen,
          tekrar: sonuc.tekrar,
          guncel_kayit: sonuc.guncel_kayit,
          degisenler: sonuc.degisenler
        })
      );
    } catch (err: any) {
      jsonGonder(res, 400, JSON.stringify({ hata: err?.message ?? 'Geçersiz istek' }));
    }
    return;
  }

  jsonGonder(res, 404, JSON.stringify({ hata: 'Uç nokta bulunamadı' }));
});

server.listen(port, '0.0.0.0', () => {
  console.log(`Ekipman senkronizasyon sunucusu http://0.0.0.0:${port} adresinde çalışıyor.`);
  console.log(`Başlangıç dosyası: ${path.resolve(baslangicDosyaYolu)}`);
});
