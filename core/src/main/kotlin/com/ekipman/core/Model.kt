package com.ekipman.core

enum class AgTuru {
    WIFI,
    MOBIL,
    YOK
}

enum class IslemTuru {
    ODUNC,
    IADE,
    TUKET,
    STOK_EKLE
}

enum class IslemDurumu {
    YEREL,
    KABUL,
    RED
}

enum class HataKodu(val aciklama: String) {
    BULUNAMADI("Kayıt bulunamadı."),
    GECERSIZ_DEGER("Geçersiz değer girildi."),
    ZATEN_ODUNCTE("Ekipman zaten başka bir kullanıcıda ödünçte."),
    LIMIT_ASIMI("Kullanıcının ödünç alabileceği ekipman sınırına ulaşıldı."),
    ODUNCTE_DEGIL("Ekipman zaten boşta."),
    STOK_YETERSIZ("Malzeme stoğu yetersiz."),
    BAGLANTI_YOK("Ağ bağlantısı yok."),
    PIL_DUSUK("Pil düzeyi eşiğin altında olduğu için senkronizasyon ertelendi."),
    ERKEN_DENEME("Yeniden deneme süresi henüz dolmadı."),
    YANIT_KAYBI("Sunucu yanıtı alınamadı."),
    QR_GECERSIZ("QR kodu biçimi veya kontrol hanesi geçersiz."),
    CIHAZ_KAPALI("Cihaz kapalı durumda."),
    UYGULAMA_KAPANDI("Yazım sırasında uygulama kapandı."),
    ZAMAN_GERI("Simülasyon zamanı geri alınamaz.")
}

data class Ayarlar(
    val pilEsigi: Int,
    val mobilPaket: Int,
    val ilkBeklemeSn: Int,
    val enFazlaBeklemeSn: Int
)

data class Rol(
    val ad: String,
    val enFazlaEkipman: Int
)

data class Kullanici(
    val id: String,
    val ad: String,
    val rol: String
)

data class Ekipman(
    val id: String,
    val ad: String
)

data class Malzeme(
    val id: String,
    val ad: String,
    val stok: Int
)

data class CihazTanimi(
    val id: String,
    val no: Int,
    val ad: String
)

data class BaslangicVerisi(
    val ayarlar: Ayarlar,
    val roller: Map<String, Rol>,
    val kullanicilar: Map<String, Kullanici>,
    val ekipmanlar: Map<String, Ekipman>,
    val malzemeler: Map<String, Malzeme>,
    val cihazlar: Map<String, CihazTanimi>
)

data class Islem(
    val islemId: String,
    val cihazId: String,
    val cihazNo: Int,
    val saat: Int,
    val tur: IslemTuru,
    val ekipmanId: String? = null,
    val kullaniciId: String? = null,
    val malzemeId: String? = null,
    val adet: Int? = null,
    val durum: IslemDurumu = IslemDurumu.YEREL,
    val hataKodu: HataKodu? = null
)

data class SistemGorunumu(
    val ekipmanlar: Map<String, String?>,
    val stoklar: Map<String, Int>
)
