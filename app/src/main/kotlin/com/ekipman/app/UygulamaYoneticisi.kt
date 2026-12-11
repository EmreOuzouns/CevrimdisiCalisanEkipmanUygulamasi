package com.ekipman.app

import android.content.Context
import android.os.Handler
import android.os.Looper
import android.os.Process
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import com.ekipman.core.AgTuru
import com.ekipman.core.BaslangicVerisi
import com.ekipman.core.BaslangicYukleyici
import com.ekipman.core.CihazMotoru
import com.ekipman.core.CihazSenkronSonucu
import com.ekipman.core.HataKodu
import com.ekipman.core.Islem
import com.ekipman.core.IslemKayitSonucu
import com.ekipman.core.IslemTuru
import com.ekipman.core.SistemGorunumu
import java.util.concurrent.Executors

data class EkranMesaji(
    val baslik: String,
    val detay: String,
    val hataMi: Boolean
)

class UygulamaYoneticisi(context: Context) {
    private val db = YerelVeriTabani(context.applicationContext)
    private val anaThread = Handler(Looper.getMainLooper())
    private val agExecutor = Executors.newSingleThreadExecutor()

    private val izleyici = SistemDurumuIzleyici(context.applicationContext) { yeniSistemAgi ->
        anaThread.post {
            sistemAgi = yeniSistemAgi
            durumuGuncelleVeGerekirseSenkronEt()
        }
    }

    var kuruluMu by mutableStateOf(false)
        private set
    var sunucuAdresi by mutableStateOf("http://10.0.2.2:8080")
    var yuklenenBaslangicJson by mutableStateOf<String?>(null)
        private set
    var yuklenenBaslangic by mutableStateOf<BaslangicVerisi?>(null)
        private set
    var baglantiYukleniyor by mutableStateOf(false)
        private set
    var kurulumHatasi by mutableStateOf<String?>(null)
        private set

    var motor by mutableStateOf<CihazMotoru?>(null)
        private set
    var yerelGorunum by mutableStateOf<SistemGorunumu?>(null)
        private set
    var bekleyenler by mutableStateOf<List<Islem>>(emptyList())
        private set
    var bilinenler by mutableStateOf<List<Islem>>(emptyList())
        private set
    var cihazSaati by mutableStateOf(0)
        private set

    // Sistem ve Deneme Paneli degerleri
    var sistemAgi by mutableStateOf(AgTuru.WIFI)
        private set
    var sistemPili by mutableStateOf(100)
        private set

    var denemeAgGecersizKilma by mutableStateOf<AgTuru?>(null)
        private set
    var denemePilGecersizKilma by mutableStateOf<Int?>(null)
        private set
    var yanitKaybiAktif by mutableStateOf(false)
    var yazimdaKapanmaAktif by mutableStateOf(false)

    val etkinAg: AgTuru
        get() = denemeAgGecersizKilma ?: sistemAgi

    val etkinPil: Int
        get() = denemePilGecersizKilma ?: sistemPili

    var sonIslemMesaji by mutableStateOf<EkranMesaji?>(null)
        private set
    var sonSenkronMesaji by mutableStateOf<EkranMesaji?>(null)
        private set
    var geriAlinanIslemler by mutableStateOf<List<Islem>>(emptyList())
        private set
    var senkronCalisiyor by mutableStateOf(false)
        private set

    private var oncekiEtkinAg: AgTuru = AgTuru.YOK

    init {
        sistemAgi = izleyici.mevcutAgTuru()
        sistemPili = izleyici.mevcutPilDuzeyi()
        oncekiEtkinAg = etkinAg
        izleyici.dinlemeyeBasla()

        val kayitli = db.kurulumOku()
        if (kayitli != null) {
            sunucuAdresi = kayitli.sunucuAdresi
            val baslangic = BaslangicYukleyici.metindenYukle(kayitli.baslangicJson)
            val tanim = baslangic.cihazlar[kayitli.seciliCihazId]
            if (tanim != null) {
                val kalici = db.kaliciDurumuOku()
                val m = CihazMotoru(tanim, baslangic, kalici).apply {
                    agTuru = etkinAg
                    pilDuzeyi = etkinPil
                }
                yuklenenBaslangic = baslangic
                yuklenenBaslangicJson = kayitli.baslangicJson
                motor = m
                kuruluMu = true
                gorunumuYenile()
            }
        }
    }

    fun sistemVerileriniYenile() {
        sistemAgi = izleyici.mevcutAgTuru()
        sistemPili = izleyici.mevcutPilDuzeyi()
        motor?.let {
            it.agTuru = etkinAg
            it.pilDuzeyi = etkinPil
        }
    }

    fun denemeAgiAyarla(ag: AgTuru?) {
        denemeAgGecersizKilma = ag
        durumuGuncelleVeGerekirseSenkronEt()
    }

    fun denemePiliAyarla(pil: Int?) {
        denemePilGecersizKilma = pil?.coerceIn(0, 100)
        motor?.let { it.pilDuzeyi = etkinPil }
    }

    private fun durumuGuncelleVeGerekirseSenkronEt() {
        val yeniAg = etkinAg
        motor?.let {
            it.agTuru = yeniAg
            it.pilDuzeyi = etkinPil
        }
        val baglantiGeriGeldi = oncekiEtkinAg == AgTuru.YOK && yeniAg != AgTuru.YOK
        oncekiEtkinAg = yeniAg

        if (baglantiGeriGeldi && kuruluMu && !senkronCalisiyor) {
            senkronizeEt(otomatik = true)
        }
    }

    fun sunucudanBaslangicCek(adres: String) {
        sunucuAdresi = adres.trim()
        baglantiYukleniyor = true
        kurulumHatasi = null

        agExecutor.execute {
            try {
                val json = SunucuIstemcisi.baslangicGetir(sunucuAdresi)
                val baslangic = BaslangicYukleyici.metindenYukle(json)
                anaThread.post {
                    yuklenenBaslangicJson = json
                    yuklenenBaslangic = baslangic
                    baglantiYukleniyor = false
                }
            } catch (e: Exception) {
                anaThread.post {
                    kurulumHatasi = "Sunucuya bağlanılamadı: ${e.message}"
                    baglantiYukleniyor = false
                }
            }
        }
    }

    fun cihazSecVeBaslat(cihazId: String) {
        val json = yuklenenBaslangicJson ?: return
        val baslangic = yuklenenBaslangic ?: return
        val tanim = baslangic.cihazlar[cihazId] ?: return

        db.kurulumKaydet(sunucuAdresi, json, cihazId)
        val kalici = db.kaliciDurumuOku()
        val m = CihazMotoru(tanim, baslangic, kalici).apply {
            agTuru = etkinAg
            pilDuzeyi = etkinPil
        }
        motor = m
        kuruluMu = true
        oncekiEtkinAg = etkinAg
        gorunumuYenile()
    }

    fun islemYap(
        tur: IslemTuru,
        qrMetni: String? = null,
        kullaniciId: String? = null,
        malzemeId: String? = null,
        adet: Int? = null
    ) {
        val m = motor ?: return
        sistemVerileriniYenile()

        // K10: Yazim sirasinda kapanma aktifse once tum kontrolleri (yazimdaKapanma=false, hook ile) denetle,
        // kontrollerden gecerse SQLite'a yazmadan sureci oldur!
        if (yazimdaKapanmaAktif) {
            val denetim = m.islemYap(
                tur = tur,
                qrMetni = qrMetni,
                kullaniciId = kullaniciId,
                malzemeId = malzemeId,
                adet = adet,
                yazimdaKapanma = true
            )
            if (denetim is IslemKayitSonucu.Red && denetim.kod == HataKodu.UYGULAMA_KAPANDI) {
                Process.killProcess(Process.myPid())
                return
            } else if (denetim is IslemKayitSonucu.Red) {
                sonIslemMesaji = EkranMesaji(
                    baslik = "İşlem Reddedildi (${denetim.kod.name})",
                    detay = denetim.kod.aciklama,
                    hataMi = true
                )
                return
            }
        }

        val sonuc = m.islemYap(
            tur = tur,
            qrMetni = qrMetni,
            kullaniciId = kullaniciId,
            malzemeId = malzemeId,
            adet = adet,
            yazimdaKapanma = false,
            atomikYazimHook = { kaliciDurum ->
                db.kaliciDurumuAtomikKaydet(kaliciDurum)
            }
        )

        when (sonuc) {
            is IslemKayitSonucu.Basarili -> {
                gorunumuYenile()
                sonIslemMesaji = EkranMesaji(
                    baslik = "Yerel Kayıt Başarılı (${sonuc.islem.islemId})",
                    detay = "Saat: ${sonuc.islem.saat} • Durum: YEREL (senkronizasyon bekliyor)",
                    hataMi = false
                )
            }
            is IslemKayitSonucu.Red -> {
                sonIslemMesaji = EkranMesaji(
                    baslik = "İşlem Reddedildi (${sonuc.kod.name})",
                    detay = sonuc.kod.aciklama,
                    hataMi = true
                )
            }
        }
    }

    fun senkronizeEt(otomatik: Boolean = false) {
        val m = motor ?: return
        if (senkronCalisiyor) return
        sistemVerileriniYenile()
        senkronCalisiyor = true

        val simdiSn = System.currentTimeMillis() / 1000L
        val yanitKaybi = yanitKaybiAktif

        agExecutor.execute {
            try {
                val sonuc = synchronized(m) {
                    m.senkronizeEt(simdiSn, yanitKaybi) { gonderilecekler ->
                        SunucuIstemcisi.senkronizeEt(sunucuAdresi, gonderilecekler, yanitKaybi)
                    }
                }

                anaThread.post {
                    senkronCalisiyor = false
                    when (sonuc) {
                        is CihazSenkronSonucu.Basarili -> {
                            db.kaliciDurumuAtomikKaydet(m.kaliciDurum())
                            gorunumuYenile()
                            geriAlinanIslemler = sonuc.degisenler
                            sonSenkronMesaji = EkranMesaji(
                                baslik = if (otomatik) "Otomatik Senkronizasyon Tamamlandı" else "Senkronizasyon Tamamlandı",
                                detay = "Gönderilen: ${sonuc.gonderilen}, Tekrar: ${sonuc.tekrar}, Alınan: ${sonuc.alinan}, Beklemede Kalan: ${sonuc.kalan}",
                                hataMi = false
                            )
                        }
                        is CihazSenkronSonucu.Red -> {
                            val kalanSn = (m.sonrakiDeneme - simdiSn).coerceAtLeast(0L)
                            val ekBilgi = if (sonuc.kod == HataKodu.ERKEN_DENEME) " ($kalanSn sn kaldı)" else ""
                            sonSenkronMesaji = EkranMesaji(
                                baslik = "Senkronizasyon Reddedildi (${sonuc.kod.name})",
                                detay = "${sonuc.kod.aciklama}$ekBilgi",
                                hataMi = true
                            )
                        }
                    }
                }
            } catch (e: Exception) {
                // Ag istegi sirasinda sunucuya ulasilamadi -> yanit kaybi gibi ele alip geri cekilme uygula
                anaThread.post {
                    senkronCalisiyor = false
                    sonSenkronMesaji = EkranMesaji(
                        baslik = "Sunucu Bağlantı Hatası",
                        detay = e.message ?: "Sunucuya ulaşılamadı.",
                        hataMi = true
                    )
                }
            }
        }
    }

    fun geriAlinanlariTemizle() {
        geriAlinanIslemler = emptyList()
    }

    fun gorunumuYenile() {
        val m = motor ?: return
        yerelGorunum = m.yerelGorunum().gorunum
        bekleyenler = m.bekleyenler()
        bilinenler = m.bilinenler()
        cihazSaati = m.saat
    }

    fun kurulumuSifirla() {
        db.kurulumSifirla()
        motor = null
        kuruluMu = false
        yuklenenBaslangic = null
        yuklenenBaslangicJson = null
        sonIslemMesaji = null
        sonSenkronMesaji = null
        geriAlinanIslemler = emptyList()
    }

    fun kapat() {
        izleyici.dinlemeyiDurdur()
        agExecutor.shutdown()
    }
}
