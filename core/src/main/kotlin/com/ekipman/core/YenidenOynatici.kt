package com.ekipman.core

data class OynatmaSonucu(
    val gorunum: SistemGorunumu,
    val islemler: List<Islem>
)

object YenidenOynatici {
    val TOPLAM_SIRA: Comparator<Islem> = compareBy<Islem>({ it.saat }, { it.cihazNo })

    fun sirala(islemler: Iterable<Islem>): List<Islem> {
        return islemler.sortedWith(TOPLAM_SIRA)
    }

    /**
     * K3, K4, K5 kurallarina gore verilen islem listesini baslangic durumundan baslayarak oynatir.
     * Donen listedeki her islemin durum (KABUL/RED) ve hataKodu alanlari guncellenmistir.
     */
    fun oynat(baslangic: BaslangicVerisi, islemler: Iterable<Islem>): OynatmaSonucu {
        val ekipmanDurumu = linkedMapOf<String, String?>()
        for (ekipmanId in baslangic.ekipmanlar.keys) {
            ekipmanDurumu[ekipmanId] = null
        }

        val stokDurumu = linkedMapOf<String, Int>()
        for ((malzemeId, malzeme) in baslangic.malzemeler) {
            stokDurumu[malzemeId] = malzeme.stok
        }

        val kullaniciEkipmanSayisi = mutableMapOf<String, Int>()
        for (kullaniciId in baslangic.kullanicilar.keys) {
            kullaniciEkipmanSayisi[kullaniciId] = 0
        }

        val siraliIslemler = sirala(islemler)
        val sonucIslemleri = ArrayList<Islem>(siraliIslemler.size)

        for (islem in siraliIslemler) {
            val guncel = tekIslemUygula(
                baslangic = baslangic,
                islem = islem,
                ekipmanDurumu = ekipmanDurumu,
                stokDurumu = stokDurumu,
                kullaniciEkipmanSayisi = kullaniciEkipmanSayisi
            )
            sonucIslemleri.add(guncel)
        }

        return OynatmaSonucu(
            gorunum = SistemGorunumu(
                ekipmanlar = ekipmanDurumu,
                stoklar = stokDurumu
            ),
            islemler = sonucIslemleri
        )
    }

    fun tekIslemUygula(
        baslangic: BaslangicVerisi,
        islem: Islem,
        ekipmanDurumu: MutableMap<String, String?>,
        stokDurumu: MutableMap<String, Int>,
        kullaniciEkipmanSayisi: MutableMap<String, Int>
    ): Islem {
        val redHata = when (islem.tur) {
            IslemTuru.ODUNC -> {
                val eId = islem.ekipmanId
                val kId = islem.kullaniciId
                if (eId == null || kId == null || !baslangic.ekipmanlar.containsKey(eId) || !baslangic.kullanicilar.containsKey(kId)) {
                    HataKodu.BULUNAMADI
                } else if (ekipmanDurumu[eId] != null) {
                    HataKodu.ZATEN_ODUNCTE
                } else {
                    val kullanici = baslangic.kullanicilar.getValue(kId)
                    val rol = baslangic.roller[kullanici.rol]
                    val sinir = rol?.enFazlaEkipman ?: 0
                    val mevcut = kullaniciEkipmanSayisi[kId] ?: 0
                    if (mevcut >= sinir) {
                        HataKodu.LIMIT_ASIMI
                    } else {
                        ekipmanDurumu[eId] = kId
                        kullaniciEkipmanSayisi[kId] = mevcut + 1
                        null
                    }
                }
            }

            IslemTuru.IADE -> {
                val eId = islem.ekipmanId
                if (eId == null || !baslangic.ekipmanlar.containsKey(eId)) {
                    HataKodu.BULUNAMADI
                } else {
                    val mevcutSahip = ekipmanDurumu[eId]
                    if (mevcutSahip == null) {
                        HataKodu.ODUNCTE_DEGIL
                    } else {
                        ekipmanDurumu[eId] = null
                        kullaniciEkipmanSayisi[mevcutSahip] = (kullaniciEkipmanSayisi[mevcutSahip] ?: 1) - 1
                        null
                    }
                }
            }

            IslemTuru.TUKET -> {
                val mId = islem.malzemeId
                val adet = islem.adet ?: 0
                if (mId == null || !baslangic.malzemeler.containsKey(mId)) {
                    HataKodu.BULUNAMADI
                } else {
                    val stok = stokDurumu[mId] ?: 0
                    if (stok < adet) {
                        HataKodu.STOK_YETERSIZ
                    } else {
                        stokDurumu[mId] = stok - adet
                        null
                    }
                }
            }

            IslemTuru.STOK_EKLE -> {
                val mId = islem.malzemeId
                val adet = islem.adet ?: 0
                if (mId == null || !baslangic.malzemeler.containsKey(mId)) {
                    HataKodu.BULUNAMADI
                } else {
                    val stok = stokDurumu[mId] ?: 0
                    stokDurumu[mId] = stok + adet
                    null
                }
            }
        }

        return if (redHata == null) {
            islem.copy(durum = IslemDurumu.KABUL, hataKodu = null)
        } else {
            islem.copy(durum = IslemDurumu.RED, hataKodu = redHata)
        }
    }
}
