const EKIPMAN_DESENI = /^[A-Za-z0-9]+$/;
const QR_DESENI = /^EKP-([A-Za-z0-9]+)-(\d{2})$/;

/**
 * K9: Ekipman numarasindaki karakterlerin ASCII kodlari toplaminin 100'e bolumunden kalani hesaplar.
 */
export function kontrolHanesiHesapla(ekipmanId: string): number {
  let toplam = 0;
  for (let i = 0; i < ekipmanId.length; i++) {
    toplam += ekipmanId.charCodeAt(i);
  }
  return toplam % 100;
}

export function qrUret(ekipmanId: string): string {
  if (!EKIPMAN_DESENI.test(ekipmanId)) {
    throw new Error(`Ekipman numarasi yalnizca harf ve rakamlardan olusmalidir: ${ekipmanId}`);
  }
  const kontrol = String(kontrolHanesiHesapla(ekipmanId)).padStart(2, '0');
  return `EKP-${ekipmanId}-${kontrol}`;
}

/**
 * K9: QR metnini cozer. Bicim yanlissa veya kontrol hanesi tutmuyorsa null doner.
 */
export function qrCoz(qrMetni: string): string | null {
  const eslesme = QR_DESENI.exec(qrMetni.trim());
  if (!eslesme) return null;
  const ekipmanId = eslesme[1];
  const verilenKontrol = Number(eslesme[2]);
  const beklenenKontrol = kontrolHanesiHesapla(ekipmanId);
  return verilenKontrol === beklenenKontrol ? ekipmanId : null;
}
