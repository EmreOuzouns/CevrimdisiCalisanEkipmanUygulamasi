package com.ekipman.cli

import com.ekipman.core.AgTuru
import com.ekipman.core.BaslangicYukleyici
import com.ekipman.core.CihazMotoru
import com.ekipman.core.CihazSenkronSonucu
import com.ekipman.core.HataKodu
import com.ekipman.core.Islem
import com.ekipman.core.IslemKayitSonucu
import com.ekipman.core.IslemTuru
import com.ekipman.core.SunucuMotoru
import com.google.gson.GsonBuilder
import com.google.gson.JsonObject
import com.google.gson.JsonParser
import java.io.File
import kotlin.system.exitProcess

private val gson = GsonBuilder().serializeNulls().create()

fun main(args: Array<String>) {
    if (args.size < 2) {
        System.err.println("Kullanim: calistir <baslangic.json> <komutlar.jsonl>")
        exitProcess(1)
    }

    val baslangic = BaslangicYukleyici.dosyadanYukle(File(args[0]))
    val komutSatirlari = File(args[1]).readLines(Charsets.UTF_8).filter { it.isNotBlank() }

    val sunucu = SunucuMotoru(baslangic)
    val cihazlar = baslangic.cihazlar.mapValues { (_, tanim) ->
        CihazMotoru(tanim, baslangic)
    }

    var simulasyonZamani = 0L

    for ((index, satir) in komutSatirlari.withIndex()) {
        val no = index + 1
        val obj = JsonParser.parseString(satir).asJsonObject
        val komut = obj.get("komut").asString
        val cikti = linkedMapOf<String, Any?>(
            "no" to no,
            "komut" to komut
        )

        when (komut) {
            "zaman" -> {
                val yeniZaman = obj.get("saniye").asLong
                if (yeniZaman < simulasyonZamani) {
                    cikti["durum"] = "RED"
                    cikti["kod"] = HataKodu.ZAMAN_GERI.name
                } else {
                    simulasyonZamani = yeniZaman
                    cikti["durum"] = "TAMAM"
                }
            }

            "cihaz_durumu" -> {
                val cihazId = obj.get("cihaz").asString
                val cihaz = cihazlar[cihazId]
                if (cihaz == null) {
                    cikti["durum"] = "RED"
                    cikti["kod"] = HataKodu.BULUNAMADI.name
                } else {
                    if (obj.has("ag") && !obj.get("ag").isJsonNull) {
                        cihaz.agTuru = AgTuru.valueOf(obj.get("ag").asString)
                    }
                    if (obj.has("pil") && !obj.get("pil").isJsonNull) {
                        cihaz.pilDuzeyi = obj.get("pil").asInt
                    }
                    cikti["durum"] = "TAMAM"
                }
            }

            "kapat" -> {
                val cihazId = obj.get("cihaz").asString
                val cihaz = cihazlar[cihazId]
                if (cihaz == null) {
                    cikti["durum"] = "RED"
                    cikti["kod"] = HataKodu.BULUNAMADI.name
                } else {
                    cihaz.kapat()
                    cikti["durum"] = "TAMAM"
                }
            }

            "ac" -> {
                val cihazId = obj.get("cihaz").asString
                val cihaz = cihazlar[cihazId]
                if (cihaz == null) {
                    cikti["durum"] = "RED"
                    cikti["kod"] = HataKodu.BULUNAMADI.name
                } else {
                    cihaz.ac()
                    cikti["durum"] = "TAMAM"
                }
            }

            "islem" -> {
                val cihazId = obj.get("cihaz").asString
                val cihaz = cihazlar[cihazId]
                if (cihaz == null) {
                    cikti["durum"] = "RED"
                    cikti["kod"] = HataKodu.BULUNAMADI.name
                } else {
                    val tur = IslemTuru.valueOf(obj.get("tur").asString)
                    val qr = obj.optString("qr")
                    val kullanici = obj.optString("kullanici")
                    val malzeme = obj.optString("malzeme")
                    val adet = obj.optInt("adet")
                    val kapanma = obj.optBoolean("kapanma")

                    when (val sonuc = cihaz.islemYap(tur, qr, kullanici, malzeme, adet, kapanma)) {
                        is IslemKayitSonucu.Basarili -> {
                            cikti["durum"] = "TAMAM"
                            cikti["islem_id"] = sonuc.islem.islemId
                            cikti["saat"] = sonuc.islem.saat
                        }
                        is IslemKayitSonucu.Red -> {
                            cikti["durum"] = "RED"
                            cikti["kod"] = sonuc.kod.name
                        }
                    }
                }
            }

            "senkron" -> {
                val cihazId = obj.get("cihaz").asString
                val cihaz = cihazlar[cihazId]
                if (cihaz == null) {
                    cikti["durum"] = "RED"
                    cikti["kod"] = HataKodu.BULUNAMADI.name
                } else {
                    val yanitKayip = obj.optBoolean("yanit_kayip")
                    when (val sonuc = cihaz.senkronizeEt(simulasyonZamani, yanitKayip) { sunucu.senkronizeEt(it) }) {
                        is CihazSenkronSonucu.Basarili -> {
                            cikti["durum"] = "TAMAM"
                            cikti["gonderilen"] = sonuc.gonderilen
                            cikti["tekrar"] = sonuc.tekrar
                            cikti["alinan"] = sonuc.alinan
                            cikti["saat"] = sonuc.saat
                            cikti["kalan"] = sonuc.kalan
                            cikti["sonuclar"] = sonuc.sonuclar.map { islemOzeti(it) }
                            cikti["degisenler"] = sonuc.degisenler.map { islemOzeti(it) }
                        }
                        is CihazSenkronSonucu.Red -> {
                            cikti["durum"] = "RED"
                            cikti["kod"] = sonuc.kod.name
                        }
                    }
                }
            }

            "sorgu" -> {
                val yer = obj.get("yer").asString
                if (yer == "SUNUCU") {
                    val gorunum = sunucu.gorunum()
                    cikti["durum"] = "TAMAM"
                    cikti["ekipmanlar"] = gorunum.ekipmanlar
                    cikti["stok"] = gorunum.stoklar
                    cikti["islemler"] = sunucu.kayit().map { sunucuIslemOzeti(it) }
                } else {
                    val cihaz = cihazlar[yer]
                    if (cihaz == null) {
                        cikti["durum"] = "RED"
                        cikti["kod"] = HataKodu.BULUNAMADI.name
                    } else {
                        val gorunum = cihaz.yerelGorunum().gorunum
                        cikti["durum"] = "TAMAM"
                        cikti["acik"] = cihaz.acik
                        cikti["saat"] = cihaz.saat
                        cikti["ekipmanlar"] = gorunum.ekipmanlar
                        cikti["stok"] = gorunum.stoklar
                        cikti["bekleyen"] = cihaz.bekleyenler().map { it.islemId }
                        cikti["sonraki_deneme"] = cihaz.sonrakiDeneme
                    }
                }
            }
        }

        println(gson.toJson(cikti))
    }
}

private fun islemOzeti(islem: Islem): Map<String, Any?> {
    val map = linkedMapOf<String, Any?>(
        "islem_id" to islem.islemId,
        "durum" to islem.durum.name
    )
    if (islem.hataKodu != null) {
        map["kod"] = islem.hataKodu!!.name
    }
    return map
}

private fun sunucuIslemOzeti(islem: Islem): Map<String, Any?> {
    val map = linkedMapOf<String, Any?>(
        "islem_id" to islem.islemId,
        "saat" to islem.saat,
        "durum" to islem.durum.name
    )
    if (islem.hataKodu != null) {
        map["kod"] = islem.hataKodu!!.name
    }
    return map
}

private fun JsonObject.optString(key: String): String? =
    if (has(key) && !get(key).isJsonNull) get(key).asString else null

private fun JsonObject.optInt(key: String): Int? =
    if (has(key) && !get(key).isJsonNull) get(key).asInt else null

private fun JsonObject.optBoolean(key: String): Boolean =
    has(key) && !get(key).isJsonNull && get(key).asBoolean
