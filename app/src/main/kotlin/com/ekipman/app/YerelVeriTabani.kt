package com.ekipman.app

import android.content.ContentValues
import android.content.Context
import android.database.sqlite.SQLiteDatabase
import android.database.sqlite.SQLiteOpenHelper
import com.ekipman.core.CihazKaliciDurum
import com.ekipman.core.HataKodu
import com.ekipman.core.Islem
import com.ekipman.core.IslemDurumu
import com.ekipman.core.IslemTuru

data class KayitliKurulum(
    val sunucuAdresi: String,
    val baslangicJson: String,
    val seciliCihazId: String
)

class YerelVeriTabani(context: Context) : SQLiteOpenHelper(context, "ekipman_takip.db", null, 1) {

    override fun onCreate(db: SQLiteDatabase) {
        db.execSQL(
            """
            CREATE TABLE meta (
                anahtar TEXT PRIMARY KEY,
                deger TEXT NOT NULL
            )
            """.trimIndent()
        )
        db.execSQL(
            """
            CREATE TABLE bekleyen_islemler (
                sira INTEGER PRIMARY KEY AUTOINCREMENT,
                islem_id TEXT NOT NULL UNIQUE,
                cihaz_id TEXT NOT NULL,
                cihaz_no INTEGER NOT NULL,
                saat INTEGER NOT NULL,
                tur TEXT NOT NULL,
                ekipman_id TEXT,
                kullanici_id TEXT,
                malzeme_id TEXT,
                adet INTEGER,
                durum TEXT NOT NULL,
                hata_kodu TEXT
            )
            """.trimIndent()
        )
        db.execSQL(
            """
            CREATE TABLE bilinen_kayit (
                sira INTEGER PRIMARY KEY AUTOINCREMENT,
                islem_id TEXT NOT NULL UNIQUE,
                cihaz_id TEXT NOT NULL,
                cihaz_no INTEGER NOT NULL,
                saat INTEGER NOT NULL,
                tur TEXT NOT NULL,
                ekipman_id TEXT,
                kullanici_id TEXT,
                malzeme_id TEXT,
                adet INTEGER,
                durum TEXT NOT NULL,
                hata_kodu TEXT
            )
            """.trimIndent()
        )
    }

    override fun onUpgrade(db: SQLiteDatabase, oldVersion: Int, newVersion: Int) = Unit

    fun kurulumOku(): KayitliKurulum? {
        val db = readableDatabase
        val sunucu = metaOku(db, "sunucu_adresi") ?: return null
        val baslangic = metaOku(db, "baslangic_json") ?: return null
        val cihazId = metaOku(db, "secili_cihaz_id") ?: return null
        return KayitliKurulum(sunucu, baslangic, cihazId)
    }

    fun kurulumKaydet(sunucuAdresi: String, baslangicJson: String, seciliCihazId: String) {
        val db = writableDatabase
        db.beginTransaction()
        try {
            metaYaz(db, "sunucu_adresi", sunucuAdresi)
            metaYaz(db, "baslangic_json", baslangicJson)
            metaYaz(db, "secili_cihaz_id", seciliCihazId)
            if (metaOku(db, "saat") == null) metaYaz(db, "saat", "0")
            if (metaOku(db, "islem_sayaci") == null) metaYaz(db, "islem_sayaci", "0")
            db.setTransactionSuccessful()
        } finally {
            db.endTransaction()
        }
    }

    fun kurulumSifirla() {
        val db = writableDatabase
        db.beginTransaction()
        try {
            db.delete("meta", null, null)
            db.delete("bekleyen_islemler", null, null)
            db.delete("bilinen_kayit", null, null)
            db.setTransactionSuccessful()
        } finally {
            db.endTransaction()
        }
    }

    fun kaliciDurumuOku(): CihazKaliciDurum {
        val db = readableDatabase
        val saat = metaOku(db, "saat")?.toIntOrNull() ?: 0
        val sayac = metaOku(db, "islem_sayaci")?.toIntOrNull() ?: 0
        val bekleyenler = tablodanIslemleriOku(db, "bekleyen_islemler")
        val bilinenler = tablodanIslemleriOku(db, "bilinen_kayit")
        return CihazKaliciDurum(
            bekleyenIslemler = bekleyenler,
            bilinenKayit = bilinenler,
            saat = saat,
            islemSayaci = sayac
        )
    }

    /**
     * K10: Bekleyen islemler, bilinen kayit, saat ve islem sayacini tek atomik transaction icinde kaydeder.
     */
    fun kaliciDurumuAtomikKaydet(durum: CihazKaliciDurum) {
        val db = writableDatabase
        db.beginTransaction()
        try {
            metaYaz(db, "saat", durum.saat.toString())
            metaYaz(db, "islem_sayaci", durum.islemSayaci.toString())

            db.delete("bekleyen_islemler", null, null)
            for (islem in durum.bekleyenIslemler) {
                db.insertOrThrow("bekleyen_islemler", null, islemToValues(islem))
            }

            db.delete("bilinen_kayit", null, null)
            for (islem in durum.bilinenKayit) {
                db.insertOrThrow("bilinen_kayit", null, islemToValues(islem))
            }

            db.setTransactionSuccessful()
        } finally {
            db.endTransaction()
        }
    }

    private fun metaOku(db: SQLiteDatabase, anahtar: String): String? {
        db.query("meta", arrayOf("deger"), "anahtar = ?", arrayOf(anahtar), null, null, null).use { c ->
            return if (c.moveToFirst()) c.getString(0) else null
        }
    }

    private fun metaYaz(db: SQLiteDatabase, anahtar: String, deger: String) {
        val cv = ContentValues().apply {
            put("anahtar", anahtar)
            put("deger", deger)
        }
        db.insertWithOnConflict("meta", null, cv, SQLiteDatabase.CONFLICT_REPLACE)
    }

    private fun tablodanIslemleriOku(db: SQLiteDatabase, tablo: String): List<Islem> {
        val liste = mutableListOf<Islem>()
        db.query(tablo, null, null, null, null, null, "sira ASC").use { c ->
            val iId = c.getColumnIndexOrThrow("islem_id")
            val iCihazId = c.getColumnIndexOrThrow("cihaz_id")
            val iCihazNo = c.getColumnIndexOrThrow("cihaz_no")
            val iSaat = c.getColumnIndexOrThrow("saat")
            val iTur = c.getColumnIndexOrThrow("tur")
            val iEkipman = c.getColumnIndexOrThrow("ekipman_id")
            val iKullanici = c.getColumnIndexOrThrow("kullanici_id")
            val iMalzeme = c.getColumnIndexOrThrow("malzeme_id")
            val iAdet = c.getColumnIndexOrThrow("adet")
            val iDurum = c.getColumnIndexOrThrow("durum")
            val iHata = c.getColumnIndexOrThrow("hata_kodu")

            while (c.moveToNext()) {
                liste.add(
                    Islem(
                        islemId = c.getString(iId),
                        cihazId = c.getString(iCihazId),
                        cihazNo = c.getInt(iCihazNo),
                        saat = c.getInt(iSaat),
                        tur = IslemTuru.valueOf(c.getString(iTur)),
                        ekipmanId = if (c.isNull(iEkipman)) null else c.getString(iEkipman),
                        kullaniciId = if (c.isNull(iKullanici)) null else c.getString(iKullanici),
                        malzemeId = if (c.isNull(iMalzeme)) null else c.getString(iMalzeme),
                        adet = if (c.isNull(iAdet)) null else c.getInt(iAdet),
                        durum = IslemDurumu.valueOf(c.getString(iDurum)),
                        hataKodu = if (c.isNull(iHata)) null else HataKodu.valueOf(c.getString(iHata))
                    )
                )
            }
        }
        return liste
    }

    private fun islemToValues(islem: Islem): ContentValues = ContentValues().apply {
        put("islem_id", islem.islemId)
        put("cihaz_id", islem.cihazId)
        put("cihaz_no", islem.cihazNo)
        put("saat", islem.saat)
        put("tur", islem.tur.name)
        if (islem.ekipmanId != null) put("ekipman_id", islem.ekipmanId) else putNull("ekipman_id")
        if (islem.kullaniciId != null) put("kullanici_id", islem.kullaniciId) else putNull("kullanici_id")
        if (islem.malzemeId != null) put("malzeme_id", islem.malzemeId) else putNull("malzeme_id")
        if (islem.adet != null) put("adet", islem.adet) else putNull("adet")
        put("durum", islem.durum.name)
        if (islem.hataKodu != null) put("hata_kodu", islem.hataKodu!!.name) else putNull("hata_kodu")
    }
}
