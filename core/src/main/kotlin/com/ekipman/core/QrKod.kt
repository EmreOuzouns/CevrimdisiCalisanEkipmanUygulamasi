package com.ekipman.core

object QrKod {
    private val EKIPMAN_DESENI = Regex("^[A-Za-z0-9]+$")
    private val QR_DESENI = Regex("^EKP-([A-Za-z0-9]+)-(\\d{2})$")

    fun kontrolHanesiHesapla(ekipmanId: String): Int {
        var toplam = 0
        for (ch in ekipmanId) {
            toplam += ch.code
        }
        return toplam % 100
    }

    fun qrUret(ekipmanId: String): String {
        require(EKIPMAN_DESENI.matches(ekipmanId)) {
            "Ekipman numarasi yalnizca harf ve rakamlardan olusmalidir: $ekipmanId"
        }
        val kontrol = kontrolHanesiHesapla(ekipmanId).toString().padStart(2, '0')
        return "EKP-$ekipmanId-$kontrol"
    }

    /**
     * QR metnini K9 kuralina gore cozer.
     * Bicim yanlissa veya kontrol hanesi tutmuyorsa null doner (QR_GECERSIZ).
     */
    fun coz(qrMetni: String): String? {
        val eslesme = QR_DESENI.matchEntire(qrMetni.trim()) ?: return null
        val ekipmanId = eslesme.groupValues[1]
        val verilenKontrol = eslesme.groupValues[2].toInt()
        val beklenenKontrol = kontrolHanesiHesapla(ekipmanId)
        return if (verilenKontrol == beklenenKontrol) ekipmanId else null
    }
}
