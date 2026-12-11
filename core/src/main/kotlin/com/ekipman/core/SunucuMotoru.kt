package com.ekipman.core

data class SunucuSenkronSonucu(
    val gonderilen: Int,
    val tekrar: Int,
    val oncekiKayit: List<Islem>,
    val guncelKayit: List<Islem>,
    val degisenler: List<Islem>,
    val gorunum: SistemGorunumu
)

class SunucuMotoru(val baslangic: BaslangicVerisi) {
    private val kayitHaritasi = linkedMapOf<String, Islem>()
    private var sonOynatma: OynatmaSonucu = YenidenOynatici.oynat(baslangic, emptyList())

    fun kayit(): List<Islem> = sonOynatma.islemler

    fun gorunum(): SistemGorunumu = sonOynatma.gorunum

    fun senkronizeEt(gelenIslemler: List<Islem>): SunucuSenkronSonucu {
        val oncekiKayit = sonOynatma.islemler
        val oncekiDurumlar = oncekiKayit.associateBy { it.islemId }

        var gonderilen = 0
        var tekrar = 0

        for (islem in gelenIslemler) {
            if (kayitHaritasi.containsKey(islem.islemId)) {
                tekrar++
            } else {
                kayitHaritasi[islem.islemId] = islem
                gonderilen++
            }
        }

        sonOynatma = YenidenOynatici.oynat(baslangic, kayitHaritasi.values)

        val degisenler = sonOynatma.islemler.filter { guncel ->
            val eski = oncekiDurumlar[guncel.islemId]
            eski != null && (eski.durum != guncel.durum || eski.hataKodu != guncel.hataKodu)
        }

        return SunucuSenkronSonucu(
            gonderilen = gonderilen,
            tekrar = tekrar,
            oncekiKayit = oncekiKayit,
            guncelKayit = sonOynatma.islemler,
            degisenler = degisenler,
            gorunum = sonOynatma.gorunum
        )
    }
}
