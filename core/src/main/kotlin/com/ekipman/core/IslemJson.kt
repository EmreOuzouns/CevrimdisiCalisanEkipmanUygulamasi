package com.ekipman.core

import com.google.gson.GsonBuilder
import com.google.gson.JsonObject
import com.google.gson.JsonParser

object IslemJson {
    private val gson = GsonBuilder().serializeNulls().create()

    fun islemToMap(islem: Islem): Map<String, Any?> {
        return linkedMapOf(
            "islem_id" to islem.islemId,
            "cihaz_id" to islem.cihazId,
            "cihaz_no" to islem.cihazNo,
            "saat" to islem.saat,
            "tur" to islem.tur.name,
            "ekipman_id" to islem.ekipmanId,
            "kullanici_id" to islem.kullaniciId,
            "malzeme_id" to islem.malzemeId,
            "adet" to islem.adet,
            "durum" to islem.durum.name,
            "hata_kodu" to islem.hataKodu?.name
        )
    }

    fun jsonToIslem(obj: JsonObject): Islem {
        return Islem(
            islemId = obj.get("islem_id").asString,
            cihazId = obj.get("cihaz_id").asString,
            cihazNo = obj.get("cihaz_no").asInt,
            saat = obj.get("saat").asInt,
            tur = IslemTuru.valueOf(obj.get("tur").asString),
            ekipmanId = obj.optString("ekipman_id"),
            kullaniciId = obj.optString("kullanici_id"),
            malzemeId = obj.optString("malzeme_id"),
            adet = obj.optInt("adet"),
            durum = obj.optString("durum")?.let { IslemDurumu.valueOf(it) } ?: IslemDurumu.YEREL,
            hataKodu = obj.optString("hata_kodu")?.let { HataKodu.valueOf(it) }
        )
    }

    fun listToJson(islemler: List<Islem>): String =
        gson.toJson(islemler.map { islemToMap(it) })

    fun jsonToList(json: String): List<Islem> {
        val arr = JsonParser.parseString(json).asJsonArray
        return arr.map { jsonToIslem(it.asJsonObject) }
    }

    fun toJson(obj: Any?): String = gson.toJson(obj)

    private fun JsonObject.optString(key: String): String? =
        if (has(key) && !get(key).isJsonNull) get(key).asString else null

    private fun JsonObject.optInt(key: String): Int? =
        if (has(key) && !get(key).isJsonNull) get(key).asInt else null
}
