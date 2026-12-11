package com.ekipman.app

import com.ekipman.core.Islem
import com.ekipman.core.IslemJson
import com.ekipman.core.SistemGorunumu
import com.ekipman.core.SunucuSenkronSonucu
import com.google.gson.JsonParser
import java.net.HttpURLConnection
import java.net.URL

object SunucuIstemcisi {

    fun baslangicGetir(sunucuAdresi: String): String {
        val taban = sunucuAdresi.trimEnd('/')
        val conn = (URL("$taban/baslangic").openConnection() as HttpURLConnection).apply {
            requestMethod = "GET"
            connectTimeout = 5000
            readTimeout = 5000
        }
        try {
            val kod = conn.responseCode
            if (kod !in 200..299) {
                throw IllegalStateException("Sunucu hatasi: HTTP $kod")
            }
            return conn.inputStream.bufferedReader(Charsets.UTF_8).readText()
        } finally {
            conn.disconnect()
        }
    }

    /**
     * Islemleri sunucuya gonderir.
     * yanitKaybiSimulasyonu true ise istek sunucuya ulasir ama yanit islenmeden atilir (K7).
     */
    fun senkronizeEt(
        sunucuAdresi: String,
        gonderilecekler: List<Islem>,
        yanitKaybiSimulasyonu: Boolean
    ): SunucuSenkronSonucu {
        val taban = sunucuAdresi.trimEnd('/')
        val govde = IslemJson.toJson(mapOf("islemler" to gonderilecekler.map { IslemJson.islemToMap(it) }))

        val conn = (URL("$taban/senkron").openConnection() as HttpURLConnection).apply {
            requestMethod = "POST"
            doOutput = true
            connectTimeout = 5000
            readTimeout = 5000
            setRequestProperty("Content-Type", "application/json; charset=utf-8")
        }

        try {
            conn.outputStream.use { it.write(govde.toByteArray(Charsets.UTF_8)) }
            val kod = conn.responseCode
            if (kod !in 200..299) {
                throw IllegalStateException("Senkronizasyon HTTP hatasi: $kod")
            }
            val yanitMetni = conn.inputStream.bufferedReader(Charsets.UTF_8).readText()

            if (yanitKaybiSimulasyonu) {
                // Istek sunucuya gonderildi ve islendi, ancak yanit islenmeden atilir.
                return SunucuSenkronSonucu(
                    gonderilen = 0,
                    tekrar = 0,
                    oncekiKayit = emptyList(),
                    guncelKayit = emptyList(),
                    degisenler = emptyList(),
                    gorunum = SistemGorunumu(emptyMap(), emptyMap())
                )
            }

            val obj = JsonParser.parseString(yanitMetni).asJsonObject
            val gonderilen = obj.get("gonderilen").asInt
            val tekrar = obj.get("tekrar").asInt
            val guncelKayit = obj.getAsJsonArray("guncel_kayit").map { IslemJson.jsonToIslem(it.asJsonObject) }
            val degisenler = obj.getAsJsonArray("degisenler").map { IslemJson.jsonToIslem(it.asJsonObject) }

            return SunucuSenkronSonucu(
                gonderilen = gonderilen,
                tekrar = tekrar,
                oncekiKayit = emptyList(),
                guncelKayit = guncelKayit,
                degisenler = degisenler,
                gorunum = SistemGorunumu(emptyMap(), emptyMap())
            )
        } finally {
            conn.disconnect()
        }
    }
}
