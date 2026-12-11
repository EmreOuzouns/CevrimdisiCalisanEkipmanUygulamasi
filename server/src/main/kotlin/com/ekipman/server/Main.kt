package com.ekipman.server

import com.ekipman.core.BaslangicYukleyici
import com.ekipman.core.IslemJson
import com.ekipman.core.SunucuMotoru
import com.google.gson.JsonParser
import com.sun.net.httpserver.HttpExchange
import com.sun.net.httpserver.HttpServer
import java.io.File
import java.net.InetSocketAddress
import java.util.concurrent.Executors

fun main(args: Array<String>) {
    val baslangicDosyaYolu = args.getOrNull(0) ?: "ornekler/baslangic.json"
    val port = args.getOrNull(1)?.toIntOrNull() ?: 8080

    val baslangicDosyasi = File(baslangicDosyaYolu)
    require(baslangicDosyasi.exists()) { "Baslangic dosyasi bulunamadi: ${baslangicDosyasi.absolutePath}" }

    val baslangicMetni = baslangicDosyasi.readText(Charsets.UTF_8)
    val baslangic = BaslangicYukleyici.metindenYukle(baslangicMetni)
    val sunucuMotoru = SunucuMotoru(baslangic)

    val httpServer = HttpServer.create(InetSocketAddress("0.0.0.0", port), 0)
    httpServer.executor = Executors.newFixedThreadPool(4)

    httpServer.createContext("/baslangic") { exchange ->
        if (exchange.requestMethod != "GET") {
            yanitGonder(exchange, 405, """{"hata":"Yalnizca GET desteklenir"}""")
            return@createContext
        }
        yanitGonder(exchange, 200, baslangicMetni)
    }

    httpServer.createContext("/senkron") { exchange ->
        if (exchange.requestMethod != "POST") {
            yanitGonder(exchange, 405, """{"hata":"Yalnizca POST desteklenir"}""")
            return@createContext
        }

        val govde = exchange.requestBody.bufferedReader(Charsets.UTF_8).readText()
        val istekObj = JsonParser.parseString(govde).asJsonObject
        val gelenDizi = istekObj.getAsJsonArray("islemler")
        val gelenIslemler = gelenDizi.map { IslemJson.jsonToIslem(it.asJsonObject) }

        val sonuc = synchronized(sunucuMotoru) {
            sunucuMotoru.senkronizeEt(gelenIslemler)
        }

        val yanitObj = linkedMapOf<String, Any?>(
            "gonderilen" to sonuc.gonderilen,
            "tekrar" to sonuc.tekrar,
            "guncel_kayit" to sonuc.guncelKayit.map { IslemJson.islemToMap(it) },
            "degisenler" to sonuc.degisenler.map { IslemJson.islemToMap(it) }
        )
        yanitGonder(exchange, 200, IslemJson.toJson(yanitObj))
    }

    httpServer.start()
    println("Ekipman senkronizasyon sunucusu http://0.0.0.0:$port adresinde calisiyor.")
    println("Baslangic dosyasi: ${baslangicDosyasi.absolutePath}")
}

private fun yanitGonder(exchange: HttpExchange, durumKodu: Int, json: String) {
    val bytes = json.toByteArray(Charsets.UTF_8)
    exchange.responseHeaders.set("Content-Type", "application/json; charset=utf-8")
    exchange.sendResponseHeaders(durumKodu, bytes.size.toLong())
    exchange.responseBody.use { it.write(bytes) }
}
