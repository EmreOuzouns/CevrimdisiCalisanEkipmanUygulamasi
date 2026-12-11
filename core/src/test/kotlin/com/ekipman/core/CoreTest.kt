package com.ekipman.core

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull
import kotlin.test.assertTrue

class CoreTest {

    private val ornekBaslangicJson = """
        {
          "ayarlar": { "pil_esigi": 20, "mobil_paket": 2, "ilk_bekleme_sn": 5, "en_fazla_bekleme_sn": 40 },
          "roller": {
            "OGRENCI": { "en_fazla_ekipman": 2 },
            "ARASTIRMACI": { "en_fazla_ekipman": 4 }
          },
          "kullanicilar": [
            { "id": "u1", "ad": "Ayse Kaya", "rol": "OGRENCI" },
            { "id": "u2", "ad": "Mehmet Yilmaz", "rol": "OGRENCI" },
            { "id": "u3", "ad": "Dr. Ali Demir", "rol": "ARASTIRMACI" }
          ],
          "ekipmanlar": [
            { "id": "E1", "ad": "STM32" },
            { "id": "E2", "ad": "Raspberry Pi" },
            { "id": "E3", "ad": "VR Gozluk" }
          ],
          "malzemeler": [
            { "id": "M1", "ad": "Filament", "stok": 2 },
            { "id": "M2", "ad": "microSD", "stok": 7 }
          ],
          "cihazlar": [
            { "id": "T1", "no": 1, "ad": "Tablet 1" },
            { "id": "T2", "no": 2, "ad": "Tablet 2" },
            { "id": "T3", "no": 3, "ad": "Tablet 3" }
          ]
        }
    """.trimIndent()

    @Test
    fun qrKontrolHanesiDogrulamasi() {
        assertEquals("EKP-E1-18", QrKod.qrUret("E1"))
        assertEquals("EKP-E2-19", QrKod.qrUret("E2"))
        assertEquals("EKP-E3-20", QrKod.qrUret("E3"))
        assertEquals("E1", QrKod.coz("EKP-E1-18"))
        assertEquals("E2", QrKod.coz("EKP-E2-19"))
        assertNull(QrKod.coz("EKP-E2-91"))
        assertNull(QrKod.coz("YANLIS-E2-19"))
    }

    @Test
    fun geriAlinanIslemVeUstelGeriCekilme() {
        val baslangic = BaslangicYukleyici.metindenYukle(ornekBaslangicJson)
        val sunucu = SunucuMotoru(baslangic)
        val t1 = CihazMotoru(baslangic.cihazlar.getValue("T1"), baslangic)
        val t3 = CihazMotoru(baslangic.cihazlar.getValue("T3"), baslangic)

        t3.agTuru = AgTuru.YOK
        assertTrue(t3.islemYap(IslemTuru.ODUNC, qrMetni = "EKP-E2-19", kullaniciId = "u3") is IslemKayitSonucu.Basarili)
        assertTrue(t1.islemYap(IslemTuru.ODUNC, qrMetni = "EKP-E1-18", kullaniciId = "u1") is IslemKayitSonucu.Basarili)
        assertTrue(t1.islemYap(IslemTuru.ODUNC, qrMetni = "EKP-E2-19", kullaniciId = "u2") is IslemKayitSonucu.Basarili)

        val s1 = t1.senkronizeEt(0L) { sunucu.senkronizeEt(it) } as CihazSenkronSonucu.Basarili
        assertEquals(2, s1.gonderilen)
        assertEquals(2, s1.saat)

        val s3Hata = t3.senkronizeEt(0L) { sunucu.senkronizeEt(it) } as CihazSenkronSonucu.Red
        assertEquals(HataKodu.BAGLANTI_YOK, s3Hata.kod)
        assertEquals(5L, t3.sonrakiDeneme)

        val s3Erken = t3.senkronizeEt(3L) { sunucu.senkronizeEt(it) } as CihazSenkronSonucu.Red
        assertEquals(HataKodu.ERKEN_DENEME, s3Erken.kod)

        t3.agTuru = AgTuru.WIFI
        val s3Basarili = t3.senkronizeEt(10L) { sunucu.senkronizeEt(it) } as CihazSenkronSonucu.Basarili
        assertEquals(1, s3Basarili.gonderilen)
        assertEquals(2, s3Basarili.alinan)
        assertEquals(2, s3Basarili.saat)
        assertEquals(1, s3Basarili.degisenler.size)
        assertEquals("T1-2", s3Basarili.degisenler[0].islemId)
        assertEquals(IslemDurumu.RED, s3Basarili.degisenler[0].durum)
        assertEquals(HataKodu.ZATEN_ODUNCTE, s3Basarili.degisenler[0].hataKodu)
    }
}
