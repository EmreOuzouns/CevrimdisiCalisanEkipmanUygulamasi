package com.ekipman.core

import kotlin.math.min

sealed class IslemKayitSonucu {
    data class Basarili(val islem: Islem) : IslemKayitSonucu()
    data class Red(val kod: HataKodu) : IslemKayitSonucu()
}

sealed class CihazSenkronSonucu {
    data class Basarili(
        val gonderilen: Int,
        val tekrar: Int,
        val alinan: Int,
        val saat: Int,
        val kalan: Int,
        val sonuclar: List<Islem>,
        val degisenler: List<Islem>
    ) : CihazSenkronSonucu()

    data class Red(val kod: HataKodu) : CihazSenkronSonucu()
}

data class CihazKaliciDurum(
    val bekleyenIslemler: List<Islem>,
    val bilinenKayit: List<Islem>,
    val saat: Int,
    val islemSayaci: Int
)

class CihazMotoru(
    val tanim: CihazTanimi,
    val baslangic: BaslangicVerisi,
    baslangicKaliciDurum: CihazKaliciDurum? = null
) {
    // Kalici veriler (yerel veri tabaninda saklanir)
    private val bekleyenIslemler = mutableListOf<Islem>()
    private val bilinenKayit = mutableListOf<Islem>()
    var saat: Int = 0
        private set
    var islemSayaci: Int = 0
        private set

    // Bellekte tutulan veriler (uygulama kapaninca sifirlanir)
    var hataSayisi: Int = 0
        private set
    var sonrakiDeneme: Long = 0L
        private set

    // Cihaz durumu (uygulama kapaninca degismez)
    var acik: Boolean = true
        private set
    var agTuru: AgTuru = AgTuru.WIFI
    var pilDuzeyi: Int = 100

    init {
        if (baslangicKaliciDurum != null) {
            bekleyenIslemler.addAll(baslangicKaliciDurum.bekleyenIslemler)
            bilinenKayit.addAll(baslangicKaliciDurum.bilinenKayit)
            saat = baslangicKaliciDurum.saat
            islemSayaci = baslangicKaliciDurum.islemSayaci
        }
    }

    fun kaliciDurum(): CihazKaliciDurum = CihazKaliciDurum(
        bekleyenIslemler = bekleyenIslemler.toList(),
        bilinenKayit = bilinenKayit.toList(),
        saat = saat,
        islemSayaci = islemSayaci
    )

    fun bekleyenler(): List<Islem> = bekleyenIslemler.toList()

    fun bilinenler(): List<Islem> = bilinenKayit.toList()

    fun yerelGorunum(): OynatmaSonucu {
        return YenidenOynatici.oynat(baslangic, bilinenKayit + bekleyenIslemler)
    }

    fun kapat() {
        if (!acik) return
        acik = false
        hataSayisi = 0
        sonrakiDeneme = 0L
    }

    fun ac() {
        if (acik) return
        acik = true
        hataSayisi = 0
        sonrakiDeneme = 0L
    }

    fun islemYap(
        tur: IslemTuru,
        qrMetni: String? = null,
        kullaniciId: String? = null,
        malzemeId: String? = null,
        adet: Int? = null,
        yazimdaKapanma: Boolean = false,
        atomikYazimHook: ((CihazKaliciDurum) -> Unit)? = null
    ): IslemKayitSonucu {
        if (!acik) {
            return IslemKayitSonucu.Red(HataKodu.CIHAZ_KAPALI)
        }

        if ((tur == IslemTuru.TUKET || tur == IslemTuru.STOK_EKLE) && (adet == null || adet < 1)) {
            return IslemKayitSonucu.Red(HataKodu.GECERSIZ_DEGER)
        }

        val cozulmusEkipmanId = if (tur == IslemTuru.ODUNC || tur == IslemTuru.IADE) {
            val cozulmus = qrMetni?.let { QrKod.coz(it) }
                ?: return IslemKayitSonucu.Red(HataKodu.QR_GECERSIZ)
            cozulmus
        } else {
            null
        }

        val yeniSaat = saat + 1
        val yeniSayac = islemSayaci + 1
        val yeniId = "${tanim.id}-$yeniSayac"

        val adayIslem = Islem(
            islemId = yeniId,
            cihazId = tanim.id,
            cihazNo = tanim.no,
            saat = yeniSaat,
            tur = tur,
            ekipmanId = cozulmusEkipmanId,
            kullaniciId = kullaniciId,
            malzemeId = malzemeId,
            adet = adet,
            durum = IslemDurumu.YEREL
        )

        // K6: Yerel gorunum uzerinde K4 kontrolu
        val mevcutGorunum = yerelGorunum().gorunum
        val ekipmanKopya = mevcutGorunum.ekipmanlar.toMutableMap()
        val stokKopya = mevcutGorunum.stoklar.toMutableMap()
        val kullaniciSayisi = mutableMapOf<String, Int>()
        for (kId in baslangic.kullanicilar.keys) {
            kullaniciSayisi[kId] = 0
        }
        for (sahip in ekipmanKopya.values) {
            if (sahip != null) {
                kullaniciSayisi[sahip] = (kullaniciSayisi[sahip] ?: 0) + 1
            }
        }

        val denetim = YenidenOynatici.tekIslemUygula(
            baslangic = baslangic,
            islem = adayIslem,
            ekipmanDurumu = ekipmanKopya,
            stokDurumu = stokKopya,
            kullaniciEkipmanSayisi = kullaniciSayisi
        )

        if (denetim.durum == IslemDurumu.RED) {
            return IslemKayitSonucu.Red(denetim.hataKodu ?: HataKodu.BULUNAMADI)
        }

        // K10: Yazim sirasinda kapanma
        if (yazimdaKapanma) {
            kapat()
            return IslemKayitSonucu.Red(HataKodu.UYGULAMA_KAPANDI)
        }

        val kaydedilecekIslem = adayIslem.copy(durum = IslemDurumu.YEREL, hataKodu = null)
        val sonrakiDurum = CihazKaliciDurum(
            bekleyenIslemler = bekleyenIslemler + kaydedilecekIslem,
            bilinenKayit = bilinenKayit.toList(),
            saat = yeniSaat,
            islemSayaci = yeniSayac
        )
        atomikYazimHook?.invoke(sonrakiDurum)

        saat = yeniSaat
        islemSayaci = yeniSayac
        bekleyenIslemler.add(kaydedilecekIslem)

        return IslemKayitSonucu.Basarili(kaydedilecekIslem)
    }

    fun beklemeSuresiHesapla(hata: Int): Long {
        val carpan = 1L shl min(hata - 1, 30)
        val ham = baslangic.ayarlar.ilkBeklemeSn.toLong() * carpan
        return min(ham, baslangic.ayarlar.enFazlaBeklemeSn.toLong())
    }

    fun gonderilecekIslemleriSec(): List<Islem> {
        return when (agTuru) {
            AgTuru.WIFI -> bekleyenIslemler.toList()
            AgTuru.MOBIL -> bekleyenIslemler.take(baslangic.ayarlar.mobilPaket)
            AgTuru.YOK -> emptyList()
        }
    }

    /**
     * K7, K8, K11 kurallarina gore senkronizasyonu yurutur.
     * Sunucu erisimi disaridan bir callback ile verilir; boylece hem bellek ici SunucuMotoru
     * hem de mobil uygulamadaki HTTP istemcisi ayni akisi kullanir.
     */
    fun senkronizeEt(
        simdiZaman: Long,
        yanitKaybi: Boolean = false,
        sunucuCagrisi: (List<Islem>) -> SunucuSenkronSonucu
    ): CihazSenkronSonucu {
        if (!acik) {
            return CihazSenkronSonucu.Red(HataKodu.CIHAZ_KAPALI)
        }

        if (simdiZaman < sonrakiDeneme) {
            return CihazSenkronSonucu.Red(HataKodu.ERKEN_DENEME)
        }

        if (agTuru == AgTuru.YOK) {
            hataSayisi++
            sonrakiDeneme = simdiZaman + beklemeSuresiHesapla(hataSayisi)
            return CihazSenkronSonucu.Red(HataKodu.BAGLANTI_YOK)
        }

        if (pilDuzeyi < baslangic.ayarlar.pilEsigi) {
            return CihazSenkronSonucu.Red(HataKodu.PIL_DUSUK)
        }

        val gonderilecekler = gonderilecekIslemleriSec()
        val sunucuSonuc = sunucuCagrisi(gonderilecekler)

        if (yanitKaybi) {
            hataSayisi++
            sonrakiDeneme = simdiZaman + beklemeSuresiHesapla(hataSayisi)
            return CihazSenkronSonucu.Red(HataKodu.YANIT_KAYBI)
        }

        val oncekiBilinenIdler = bilinenKayit.map { it.islemId }.toSet()
        val gonderilenIdSeti = gonderilecekler.map { it.islemId }.toSet()

        bekleyenIslemler.removeAll { gonderilenIdSeti.contains(it.islemId) }
        bilinenKayit.clear()
        bilinenKayit.addAll(sunucuSonuc.guncelKayit)

        val enBuyukSunucuSaati = sunucuSonuc.guncelKayit.maxOfOrNull { it.saat } ?: 0
        saat = maxOf(saat, enBuyukSunucuSaati)

        hataSayisi = 0
        sonrakiDeneme = 0L

        val alinan = sunucuSonuc.guncelKayit.count {
            it.cihazId != tanim.id && !oncekiBilinenIdler.contains(it.islemId)
        }

        val sunucuHaritasi = sunucuSonuc.guncelKayit.associateBy { it.islemId }
        val sonuclar = gonderilecekler.mapNotNull { sunucuHaritasi[it.islemId] }

        return CihazSenkronSonucu.Basarili(
            gonderilen = sunucuSonuc.gonderilen,
            tekrar = sunucuSonuc.tekrar,
            alinan = alinan,
            saat = saat,
            kalan = bekleyenIslemler.size,
            sonuclar = sonuclar,
            degisenler = sunucuSonuc.degisenler
        )
    }
}
