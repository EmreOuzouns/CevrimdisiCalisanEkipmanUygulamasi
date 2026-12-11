package com.ekipman.core

import com.google.gson.Gson
import com.google.gson.JsonObject
import java.io.File

object BaslangicYukleyici {
    private val gson = Gson()

    fun dosyadanYukle(dosya: File): BaslangicVerisi {
        return metindenYukle(dosya.readText(Charsets.UTF_8))
    }

    fun metindenYukle(jsonMetni: String): BaslangicVerisi {
        val kok = gson.fromJson(jsonMetni, JsonObject::class.java)

        val ayarlarObj = kok.getAsJsonObject("ayarlar")
        val ayarlar = Ayarlar(
            pilEsigi = ayarlarObj.get("pil_esigi").asInt,
            mobilPaket = ayarlarObj.get("mobil_paket").asInt,
            ilkBeklemeSn = ayarlarObj.get("ilk_bekleme_sn").asInt,
            enFazlaBeklemeSn = ayarlarObj.get("en_fazla_bekleme_sn").asInt
        )

        val roller = mutableMapOf<String, Rol>()
        val rollerObj = kok.getAsJsonObject("roller")
        for (rolAdi in rollerObj.keySet()) {
            val rolObj = rollerObj.getAsJsonObject(rolAdi)
            roller[rolAdi] = Rol(
                ad = rolAdi,
                enFazlaEkipman = rolObj.get("en_fazla_ekipman").asInt
            )
        }

        val kullanicilar = linkedMapOf<String, Kullanici>()
        for (el in kok.getAsJsonArray("kullanicilar")) {
            val obj = el.asJsonObject
            val u = Kullanici(
                id = obj.get("id").asString,
                ad = obj.get("ad").asString,
                rol = obj.get("rol").asString
            )
            kullanicilar[u.id] = u
        }

        val ekipmanlar = linkedMapOf<String, Ekipman>()
        for (el in kok.getAsJsonArray("ekipmanlar")) {
            val obj = el.asJsonObject
            val e = Ekipman(
                id = obj.get("id").asString,
                ad = obj.get("ad").asString
            )
            ekipmanlar[e.id] = e
        }

        val malzemeler = linkedMapOf<String, Malzeme>()
        for (el in kok.getAsJsonArray("malzemeler")) {
            val obj = el.asJsonObject
            val m = Malzeme(
                id = obj.get("id").asString,
                ad = obj.get("ad").asString,
                stok = obj.get("stok").asInt
            )
            malzemeler[m.id] = m
        }

        val cihazlar = linkedMapOf<String, CihazTanimi>()
        for (el in kok.getAsJsonArray("cihazlar")) {
            val obj = el.asJsonObject
            val c = CihazTanimi(
                id = obj.get("id").asString,
                no = obj.get("no").asInt,
                ad = obj.get("ad").asString
            )
            cihazlar[c.id] = c
        }

        return BaslangicVerisi(
            ayarlar = ayarlar,
            roller = roller,
            kullanicilar = kullanicilar,
            ekipmanlar = ekipmanlar,
            malzemeler = malzemeler,
            cihazlar = cihazlar
        )
    }
}
