package com.ekipman.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.BatteryChargingFull
import androidx.compose.material.icons.filled.Build
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Error
import androidx.compose.material.icons.filled.Inventory
import androidx.compose.material.icons.filled.QrCodeScanner
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.Schedule
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material.icons.filled.Sync
import androidx.compose.material.icons.filled.Wifi
import androidx.compose.material.icons.filled.WifiOff
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Slider
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.ekipman.core.AgTuru
import com.ekipman.core.Islem
import com.ekipman.core.IslemDurumu
import com.ekipman.core.IslemTuru
import com.journeyapps.barcodescanner.ScanContract
import com.journeyapps.barcodescanner.ScanOptions

private val RenkPaleti = lightColorScheme(
    primary = Color(0xFF0F766E),
    onPrimary = Color.White,
    secondary = Color(0xFF1E293B),
    background = Color(0xFFF8FAFC),
    surface = Color.White,
    error = Color(0xFFB91C1C)
)

class MainActivity : ComponentActivity() {
    private lateinit var yonetici: UygulamaYoneticisi

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        yonetici = UygulamaYoneticisi(this)
        setContent {
            MaterialTheme(colorScheme = RenkPaleti) {
                if (!yonetici.kuruluMu) {
                    KurulumEkrani(yonetici)
                } else {
                    AnaUygulamaEkrani(yonetici)
                }
            }
        }
    }

    override fun onResume() {
        super.onResume()
        if (::yonetici.isInitialized) {
            yonetici.sistemVerileriniYenile()
        }
    }

    override fun onDestroy() {
        super.onDestroy()
        if (::yonetici.isInitialized) {
            yonetici.kapat()
        }
    }
}

@Composable
private fun KurulumEkrani(yonetici: UygulamaYoneticisi) {
    var adres by remember { mutableStateOf(yonetici.sunucuAdresi) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(Color(0xFFF8FAFC))
            .padding(20.dp)
            .verticalScroll(rememberScrollState()),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        Spacer(Modifier.height(16.dp))
        Text("Ekipman Takip Kurulumu", fontSize = 24.sp, fontWeight = FontWeight.Bold, color = Color(0xFF0F172A))
        Text(
            "İlk açılışta başlangıç verisini almak için sunucuya bağlanın ve bu tableti seçin.",
            color = Color(0xFF475569),
            fontSize = 14.sp
        )

        OutlinedTextField(
            value = adres,
            onValueChange = { adres = it },
            label = { Text("Sunucu Adresi (URL)") },
            singleLine = true,
            modifier = Modifier.fillMaxWidth()
        )

        Button(
            onClick = { yonetici.sunucudanBaslangicCek(adres) },
            enabled = !yonetici.baglantiYukleniyor,
            modifier = Modifier.fillMaxWidth()
        ) {
            if (yonetici.baglantiYukleniyor) {
                CircularProgressIndicator(modifier = Modifier.size(18.dp), color = Color.White, strokeWidth = 2.dp)
                Spacer(Modifier.width(8.dp))
            }
            Text("Başlangıç Verisini Al")
        }

        yonetici.kurulumHatasi?.let { hata ->
            Card(colors = CardDefaults.cardColors(containerColor = Color(0xFFFEE2E2))) {
                Text(hata, color = Color(0xFF991B1B), modifier = Modifier.padding(12.dp), fontSize = 13.sp)
            }
        }

        yonetici.yuklenenBaslangic?.let { baslangic ->
            Text("Cihaz Seçin", fontWeight = FontWeight.SemiBold, fontSize = 16.sp, color = Color(0xFF0F172A))
            baslangic.cihazlar.values.forEach { cihaz ->
                Card(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable { yonetici.cihazSecVeBaslat(cihaz.id) },
                    colors = CardDefaults.cardColors(containerColor = Color.White),
                    elevation = CardDefaults.cardElevation(defaultElevation = 2.dp)
                ) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(16.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column {
                            Text("${cihaz.id} (No: ${cihaz.no})", fontWeight = FontWeight.Bold, fontSize = 16.sp)
                            Text(cihaz.ad, color = Color(0xFF64748B), fontSize = 13.sp)
                        }
                        Text("Seç →", color = Color(0xFF0F766E), fontWeight = FontWeight.SemiBold)
                    }
                }
            }
        }
    }
}

@Composable
private fun AnaUygulamaEkrani(yonetici: UygulamaYoneticisi) {
    var seciliSekme by remember { mutableIntStateOf(0) }

    if (yonetici.geriAlinanIslemler.isNotEmpty()) {
        AlertDialog(
            onDismissRequest = { yonetici.geriAlinanlariTemizle() },
            title = { Text("Geri Alınan İşlemler", fontWeight = FontWeight.Bold, color = Color(0xFFB91C1C)) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("Senkronizasyon sonrasında aşağıdaki işlemler toplam sıraya göre reddedildi:", fontSize = 13.sp)
                    yonetici.geriAlinanIslemler.forEach { islem ->
                        Card(colors = CardDefaults.cardColors(containerColor = Color(0xFFFEE2E2))) {
                            Column(modifier = Modifier.padding(10.dp)) {
                                Text("${islem.islemId} • ${islem.hataKodu?.name ?: "RED"}", fontWeight = FontWeight.Bold, color = Color(0xFF991B1B), fontSize = 13.sp)
                                Text(islem.hataKodu?.aciklama ?: "", color = Color(0xFF7F1D1D), fontSize = 12.sp)
                            }
                        }
                    }
                }
            },
            confirmButton = {
                Button(onClick = { yonetici.geriAlinanlariTemizle() }) {
                    Text("Anladım")
                }
            }
        )
    }

    Scaffold(
        topBar = { DurumSatiri(yonetici) },
        bottomBar = {
            NavigationBar {
                NavigationBarItem(
                    selected = seciliSekme == 0,
                    onClick = { seciliSekme = 0 },
                    icon = { Icon(Icons.Default.QrCodeScanner, contentDescription = null) },
                    label = { Text("İşlem") }
                )
                NavigationBarItem(
                    selected = seciliSekme == 1,
                    onClick = { seciliSekme = 1 },
                    icon = { Icon(Icons.Default.Inventory, contentDescription = null) },
                    label = { Text("Durum") }
                )
                NavigationBarItem(
                    selected = seciliSekme == 2,
                    onClick = { seciliSekme = 2 },
                    icon = { Icon(Icons.Default.Sync, contentDescription = null) },
                    label = { Text("Senkron") }
                )
                NavigationBarItem(
                    selected = seciliSekme == 3,
                    onClick = { seciliSekme = 3 },
                    icon = { Icon(Icons.Default.Build, contentDescription = null) },
                    label = { Text("Deneme") }
                )
            }
        }
    ) { icBosluk ->
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(Color(0xFFF8FAFC))
                .padding(icBosluk)
        ) {
            when (seciliSekme) {
                0 -> IslemEkrani(yonetici)
                1 -> DurumVeKayitEkrani(yonetici)
                2 -> SenkronEkrani(yonetici)
                3 -> DenemePaneliEkrani(yonetici)
            }
        }
    }
}

@Composable
private fun DurumSatiri(yonetici: UygulamaYoneticisi) {
    val cihaz = yonetici.motor?.tanim
    val ag = yonetici.etkinAg
    val pil = yonetici.etkinPil
    val bekleyenSayisi = yonetici.bekleyenler.size

    Column(
        modifier = Modifier
            .fillMaxWidth()
            .background(Color(0xFF1E293B))
            .padding(horizontal = 14.dp, vertical = 10.dp)
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column {
                Text(
                    "${cihaz?.id ?: "-"} • ${cihaz?.ad ?: ""}",
                    color = Color.White,
                    fontWeight = FontWeight.Bold,
                    fontSize = 15.sp
                )
                Text(
                    "Mantıksal Saat: ${yonetici.cihazSaati}",
                    color = Color(0xFF94A3B8),
                    fontSize = 12.sp
                )
            }

            OutlinedButton(
                onClick = { yonetici.senkronizeEt(otomatik = false) },
                enabled = !yonetici.senkronCalisiyor,
                colors = ButtonDefaults.outlinedButtonColors(contentColor = Color.White),
                shape = RoundedCornerShape(8.dp)
            ) {
                if (yonetici.senkronCalisiyor) {
                    CircularProgressIndicator(modifier = Modifier.size(14.dp), color = Color.White, strokeWidth = 2.dp)
                } else {
                    Icon(Icons.Default.Refresh, contentDescription = null, modifier = Modifier.size(16.dp))
                }
                Spacer(Modifier.width(6.dp))
                Text("Senkron ($bekleyenSayisi)", fontSize = 12.sp)
            }
        }

        Spacer(Modifier.height(6.dp))

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(14.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            val agRenk = when (ag) {
                AgTuru.WIFI -> Color(0xFF4ADE80)
                AgTuru.MOBIL -> Color(0xFFFBBF24)
                AgTuru.YOK -> Color(0xFFF87171)
            }
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(
                    if (ag == AgTuru.YOK) Icons.Default.WifiOff else Icons.Default.Wifi,
                    contentDescription = null,
                    tint = agRenk,
                    modifier = Modifier.size(15.dp)
                )
                Spacer(Modifier.width(4.dp))
                Text("Ağ: ${ag.name}", color = agRenk, fontSize = 12.sp, fontWeight = FontWeight.Medium)
            }

            val pilEsigi = yonetici.yuklenenBaslangic?.ayarlar?.pilEsigi ?: 20
            val pilRenk = if (pil < pilEsigi) Color(0xFFF87171) else Color(0xFFE2E8F0)
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(Icons.Default.BatteryChargingFull, contentDescription = null, tint = pilRenk, modifier = Modifier.size(15.dp))
                Spacer(Modifier.width(3.dp))
                Text("Pil: %$pil", color = pilRenk, fontSize = 12.sp, fontWeight = FontWeight.Medium)
            }

            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(Icons.Default.Schedule, contentDescription = null, tint = Color(0xFFFCD34D), modifier = Modifier.size(15.dp))
                Spacer(Modifier.width(4.dp))
                Text("Bekleyen: $bekleyenSayisi", color = Color(0xFFFCD34D), fontSize = 12.sp, fontWeight = FontWeight.Medium)
            }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun IslemEkrani(yonetici: UygulamaYoneticisi) {
    val baslangic = yonetici.yuklenenBaslangic ?: return
    val gorunum = yonetici.yerelGorunum

    var seciliTur by remember { mutableStateOf(IslemTuru.ODUNC) }
    var qrMetni by remember { mutableStateOf("") }
    var seciliKullanici by remember { mutableStateOf(baslangic.kullanicilar.keys.firstOrNull() ?: "") }
    var seciliMalzeme by remember { mutableStateOf(baslangic.malzemeler.keys.firstOrNull() ?: "") }
    var adet by remember { mutableIntStateOf(1) }

    val qrTarayici = rememberLauncherForActivityResult(ScanContract()) { sonuc ->
        if (sonuc.contents != null) {
            qrMetni = sonuc.contents
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(14.dp)
            .verticalScroll(rememberScrollState()),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        // 1. Islem Turu Secimi (Tek dokunusla)
        FlowRow(
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            verticalArrangement = Arrangement.spacedBy(4.dp)
        ) {
            val turler = listOf(
                IslemTuru.ODUNC to "Ödünç Ver",
                IslemTuru.IADE to "İade Al",
                IslemTuru.TUKET to "Malzeme Tüket",
                IslemTuru.STOK_EKLE to "Stok Ekle"
            )
            turler.forEach { (tur, etiket) ->
                FilterChip(
                    selected = seciliTur == tur,
                    onClick = { seciliTur = tur },
                    label = { Text(etiket, fontWeight = FontWeight.Medium) }
                )
            }
        }

        // 2. Ture Gore Girdi Alani
        if (seciliTur == IslemTuru.ODUNC || seciliTur == IslemTuru.IADE) {
            Card(colors = CardDefaults.cardColors(containerColor = Color.White)) {
                Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text("Ekipman QR Kodu", fontWeight = FontWeight.SemiBold, fontSize = 14.sp)
                        Button(
                            onClick = {
                                val opt = ScanOptions().apply {
                                    setPrompt("Ekipman QR kodunu okutun")
                                    setBeepEnabled(true)
                                    setDesiredBarcodeFormats(ScanOptions.QR_CODE)
                                }
                                qrTarayici.launch(opt)
                            }
                        ) {
                            Icon(Icons.Default.QrCodeScanner, contentDescription = null, modifier = Modifier.size(18.dp))
                            Spacer(Modifier.width(6.dp))
                            Text("Kamera ile Okut")
                        }
                    }

                    OutlinedTextField(
                        value = qrMetni,
                        onValueChange = { qrMetni = it },
                        label = { Text("QR Metni (örn: EKP-E1-18)") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )

                    if (seciliTur == IslemTuru.ODUNC) {
                        Text("Kullanıcı Seçin", fontWeight = FontWeight.SemiBold, fontSize = 14.sp)
                        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            baslangic.kullanicilar.values.forEach { u ->
                                FilterChip(
                                    selected = seciliKullanici == u.id,
                                    onClick = { seciliKullanici = u.id },
                                    label = { Text("${u.id} • ${u.ad}") }
                                )
                            }
                        }
                    }
                }
            }
        } else {
            Card(colors = CardDefaults.cardColors(containerColor = Color.White)) {
                Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text("Malzeme Seçin", fontWeight = FontWeight.SemiBold, fontSize = 14.sp)
                    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        baslangic.malzemeler.values.forEach { m ->
                            val yerelStok = gorunum?.stoklar?.get(m.id) ?: m.stok
                            FilterChip(
                                selected = seciliMalzeme == m.id,
                                onClick = { seciliMalzeme = m.id },
                                label = { Text("${m.id} • ${m.ad} (Stok: $yerelStok)") }
                            )
                        }
                    }

                    Text("Adet", fontWeight = FontWeight.SemiBold, fontSize = 14.sp)
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        OutlinedButton(onClick = { if (adet > 1) adet-- }) { Text("-", fontSize = 18.sp) }
                        Text("$adet", fontSize = 18.sp, fontWeight = FontWeight.Bold, modifier = Modifier.padding(horizontal = 8.dp))
                        OutlinedButton(onClick = { adet++ }) { Text("+", fontSize = 18.sp) }
                        Spacer(Modifier.width(8.dp))
                        listOf(1, 2, 5).forEach { hizli ->
                            FilterChip(selected = adet == hizli, onClick = { adet = hizli }, label = { Text("$hizli") })
                        }
                    }
                }
            }
        }

        // 3. Kaydet Butonu (Gereksiz onay penceresi yok)
        Button(
            onClick = {
                yonetici.islemYap(
                    tur = seciliTur,
                    qrMetni = qrMetni,
                    kullaniciId = seciliKullanici,
                    malzemeId = seciliMalzeme,
                    adet = adet
                )
            },
            modifier = Modifier
                .fillMaxWidth()
                .height(48.dp)
        ) {
            Text("İşlemi Kaydet", fontSize = 16.sp, fontWeight = FontWeight.SemiBold)
        }

        // 4. Anlik Geri Bildirim Karti
        yonetici.sonIslemMesaji?.let { msg ->
            val arka = if (msg.hataMi) Color(0xFFFEE2E2) else Color(0xFFDCFCE7)
            val yazi = if (msg.hataMi) Color(0xFF991B1B) else Color(0xFF166534)
            Card(colors = CardDefaults.cardColors(containerColor = arka), modifier = Modifier.fillMaxWidth()) {
                Row(modifier = Modifier.padding(12.dp), verticalAlignment = Alignment.CenterVertically) {
                    Icon(
                        if (msg.hataMi) Icons.Default.Error else Icons.Default.CheckCircle,
                        contentDescription = null,
                        tint = yazi
                    )
                    Spacer(Modifier.width(10.dp))
                    Column {
                        Text(msg.baslik, fontWeight = FontWeight.Bold, color = yazi, fontSize = 14.sp)
                        Text(msg.detay, color = yazi, fontSize = 12.sp)
                    }
                }
            }
        }
    }
}

@Composable
private fun DurumVeKayitEkrani(yonetici: UygulamaYoneticisi) {
    val baslangic = yonetici.yuklenenBaslangic ?: return
    val gorunum = yonetici.yerelGorunum

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(14.dp)
            .verticalScroll(rememberScrollState()),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Text("Yerel Görünüm — Ekipmanlar", fontWeight = FontWeight.Bold, fontSize = 16.sp)
        Card(colors = CardDefaults.cardColors(containerColor = Color.White), modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                baslangic.ekipmanlar.values.forEach { e ->
                    val sahipId = gorunum?.ekipmanlar?.get(e.id)
                    val sahipMetin = if (sahipId == null) "Boşta" else "${baslangic.kullanicilar[sahipId]?.ad ?: sahipId} ($sahipId)"
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        Text("${e.id} • ${e.ad}", fontSize = 13.sp, fontWeight = FontWeight.Medium)
                        Text(
                            sahipMetin,
                            fontSize = 13.sp,
                            color = if (sahipId == null) Color(0xFF15803D) else Color(0xFFB45309),
                            fontWeight = FontWeight.SemiBold
                        )
                    }
                }
            }
        }

        Text("Yerel Görünüm — Malzeme Stokları", fontWeight = FontWeight.Bold, fontSize = 16.sp)
        Card(colors = CardDefaults.cardColors(containerColor = Color.White), modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                baslangic.malzemeler.values.forEach { m ->
                    val stok = gorunum?.stoklar?.get(m.id) ?: m.stok
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        Text("${m.id} • ${m.ad}", fontSize = 13.sp, fontWeight = FontWeight.Medium)
                        Text("$stok adet", fontSize = 13.sp, fontWeight = FontWeight.Bold)
                    }
                }
            }
        }

        Text("Bekleyen İşlemler (${yonetici.bekleyenler.size})", fontWeight = FontWeight.Bold, fontSize = 16.sp)
        if (yonetici.bekleyenler.isEmpty()) {
            Text("Sunucuya gönderilmeyi bekleyen işlem yok.", color = Color(0xFF64748B), fontSize = 13.sp)
        } else {
            yonetici.bekleyenler.forEach { islem ->
                IslemSatirKarti(islem)
            }
        }

        Text("Bilinen Sunucu Kaydı (${yonetici.bilinenler.size})", fontWeight = FontWeight.Bold, fontSize = 16.sp)
        if (yonetici.bilinenler.isEmpty()) {
            Text("Henüz sunucudan alınmış kayıt yok.", color = Color(0xFF64748B), fontSize = 13.sp)
        } else {
            yonetici.bilinenler.forEach { islem ->
                IslemSatirKarti(islem)
            }
        }
    }
}

@Composable
private fun IslemSatirKarti(islem: Islem) {
    val (rozetArka, rozetYazi, rozetMetin) = when (islem.durum) {
        IslemDurumu.YEREL -> Triple(Color(0xFFFEF3C7), Color(0xFF92400E), "YEREL")
        IslemDurumu.KABUL -> Triple(Color(0xFFDCFCE7), Color(0xFF166534), "KABUL")
        IslemDurumu.RED -> Triple(Color(0xFFFEE2E2), Color(0xFF991B1B), "RED: ${islem.hataKodu?.name ?: ""}")
    }
    val ozet = when (islem.tur) {
        IslemTuru.ODUNC -> "ÖDÜNÇ ${islem.ekipmanId} → ${islem.kullaniciId}"
        IslemTuru.IADE -> "İADE ${islem.ekipmanId}"
        IslemTuru.TUKET -> "TÜKET ${islem.malzemeId} x${islem.adet}"
        IslemTuru.STOK_EKLE -> "STOK EKLE ${islem.malzemeId} +${islem.adet}"
    }

    Card(colors = CardDefaults.cardColors(containerColor = Color.White), modifier = Modifier.fillMaxWidth()) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(10.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column {
                Text("${islem.islemId} (Saat: ${islem.saat})", fontWeight = FontWeight.Bold, fontSize = 13.sp)
                Text(ozet, fontSize = 12.sp, color = Color(0xFF475569))
            }
            Box(
                modifier = Modifier
                    .clip(RoundedCornerShape(6.dp))
                    .background(rozetArka)
                    .padding(horizontal = 8.dp, vertical = 4.dp)
            ) {
                Text(rozetMetin, color = rozetYazi, fontSize = 11.sp, fontWeight = FontWeight.Bold)
            }
        }
    }
}

@Composable
private fun SenkronEkrani(yonetici: UygulamaYoneticisi) {
    val m = yonetici.motor ?: return

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(14.dp)
            .verticalScroll(rememberScrollState()),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Card(colors = CardDefaults.cardColors(containerColor = Color.White), modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text("Senkronizasyon Durumu", fontWeight = FontWeight.Bold, fontSize = 16.sp)
                Text("Sunucu: ${yonetici.sunucuAdresi}", fontSize = 13.sp, color = Color(0xFF475569))
                Text("Bekleyen İşlem: ${yonetici.bekleyenler.size}", fontSize = 13.sp)
                Text("Ardışık Hata Sayısı: ${m.hataSayisi}", fontSize = 13.sp)
                val kalanSn = (m.sonrakiDeneme - (System.currentTimeMillis() / 1000L)).coerceAtLeast(0L)
                Text(
                    if (m.sonrakiDeneme == 0L || kalanSn == 0L) "Sonraki Deneme: Hazır"
                    else "Sonraki Deneme: $kalanSn saniye sonra",
                    fontSize = 13.sp
                )

                Button(
                    onClick = { yonetici.senkronizeEt(otomatik = false) },
                    enabled = !yonetici.senkronCalisiyor,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text(if (yonetici.senkronCalisiyor) "Senkronize Ediliyor..." else "Şimdi Senkronize Et")
                }
            }
        }

        yonetici.sonSenkronMesaji?.let { msg ->
            val arka = if (msg.hataMi) Color(0xFFFEE2E2) else Color(0xFFDCFCE7)
            val yazi = if (msg.hataMi) Color(0xFF991B1B) else Color(0xFF166534)
            Card(colors = CardDefaults.cardColors(containerColor = arka), modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(12.dp)) {
                    Text(msg.baslik, fontWeight = FontWeight.Bold, color = yazi, fontSize = 14.sp)
                    Text(msg.detay, color = yazi, fontSize = 12.sp)
                }
            }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun DenemePaneliEkrani(yonetici: UygulamaYoneticisi) {
    var pilSlider by remember { mutableIntStateOf(yonetici.denemePilGecersizKilma ?: yonetici.sistemPili) }
    val pilOzelMi = yonetici.denemePilGecersizKilma != null

    LaunchedEffect(yonetici.denemePilGecersizKilma, yonetici.sistemPili) {
        pilSlider = yonetici.denemePilGecersizKilma ?: yonetici.sistemPili
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(14.dp)
            .verticalScroll(rememberScrollState()),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Text("Demo / Deneme Paneli", fontWeight = FontWeight.Bold, fontSize = 18.sp)
        Text(
            "Buradan seçilen değerler işletim sisteminden okunan ağ ve pil değerlerinin yerine kullanılır.",
            fontSize = 12.sp,
            color = Color(0xFF475569)
        )

        Card(colors = CardDefaults.cardColors(containerColor = Color.White), modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text("Ağ Türü (Sistem: ${yonetici.sistemAgi.name})", fontWeight = FontWeight.SemiBold, fontSize = 14.sp)
                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    FilterChip(
                        selected = yonetici.denemeAgGecersizKilma == null,
                        onClick = { yonetici.denemeAgiAyarla(null) },
                        label = { Text("Sistem") }
                    )
                    AgTuru.entries.forEach { ag ->
                        FilterChip(
                            selected = yonetici.denemeAgGecersizKilma == ag,
                            onClick = { yonetici.denemeAgiAyarla(ag) },
                            label = { Text(ag.name) }
                        )
                    }
                }
            }
        }

        Card(colors = CardDefaults.cardColors(containerColor = Color.White), modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        if (pilOzelMi) "Pil Düzeyi (Elle: %$pilSlider)" else "Pil Düzeyi (Sistem: %${yonetici.sistemPili})",
                        fontWeight = FontWeight.SemiBold,
                        fontSize = 14.sp
                    )
                    Switch(
                        checked = pilOzelMi,
                        onCheckedChange = { acik ->
                            yonetici.denemePiliAyarla(if (acik) pilSlider else null)
                        }
                    )
                }
                if (pilOzelMi) {
                    Slider(
                        value = pilSlider.toFloat(),
                        onValueChange = {
                            pilSlider = it.toInt()
                            yonetici.denemePiliAyarla(pilSlider)
                        },
                        valueRange = 0f..100f
                    )
                }
            }
        }

        Card(colors = CardDefaults.cardColors(containerColor = Color.White), modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text("Yanıt Kaybı Simülasyonu", fontWeight = FontWeight.SemiBold, fontSize = 14.sp)
                        Text("İstek sunucuya gider ama gelen yanıt işlenmeden atılır.", fontSize = 12.sp, color = Color(0xFF64748B))
                    }
                    Switch(
                        checked = yonetici.yanitKaybiAktif,
                        onCheckedChange = { yonetici.yanitKaybiAktif = it }
                    )
                }

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text("Yazım Sırasında Kapanma", fontWeight = FontWeight.SemiBold, fontSize = 14.sp)
                        Text("Sonraki işlem DB'ye yazılmadan uygulama sürecini sonlandırır.", fontSize = 12.sp, color = Color(0xFF64748B))
                    }
                    Switch(
                        checked = yonetici.yazimdaKapanmaAktif,
                        onCheckedChange = { yonetici.yazimdaKapanmaAktif = it }
                    )
                }
            }
        }

        OutlinedButton(
            onClick = { yonetici.kurulumuSifirla() },
            colors = ButtonDefaults.outlinedButtonColors(contentColor = Color(0xFFB91C1C)),
            modifier = Modifier.fillMaxWidth()
        ) {
            Icon(Icons.Default.Settings, contentDescription = null, modifier = Modifier.size(16.dp))
            Spacer(Modifier.width(6.dp))
            Text("Cihaz Seçimini ve Yerel Veriyi Sıfırla")
        }
    }
}
