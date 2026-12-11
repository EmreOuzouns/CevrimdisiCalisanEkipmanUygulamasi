package com.ekipman.app

import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.net.ConnectivityManager
import android.net.Network
import android.net.NetworkCapabilities
import android.os.BatteryManager
import com.ekipman.core.AgTuru

class SistemDurumuIzleyici(
    private val context: Context,
    private val agDegistiCallback: (AgTuru) -> Unit
) {
    private val cm = context.getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
    private var kayitliCallback: ConnectivityManager.NetworkCallback? = null

    fun mevcutAgTuru(): AgTuru {
        val ag = cm.activeNetwork ?: return AgTuru.YOK
        val caps = cm.getNetworkCapabilities(ag) ?: return AgTuru.YOK
        return when {
            caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) -> AgTuru.WIFI
            caps.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR) -> AgTuru.MOBIL
            caps.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET) -> AgTuru.WIFI
            else -> AgTuru.YOK
        }
    }

    fun mevcutPilDuzeyi(): Int {
        val bm = context.getSystemService(Context.BATTERY_SERVICE) as BatteryManager
        val kapasite = bm.getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY)
        if (kapasite in 0..100) return kapasite

        val intent = context.registerReceiver(null, IntentFilter(Intent.ACTION_BATTERY_CHANGED))
        val seviye = intent?.getIntExtra(BatteryManager.EXTRA_LEVEL, -1) ?: -1
        val olcek = intent?.getIntExtra(BatteryManager.EXTRA_SCALE, -1) ?: -1
        return if (seviye >= 0 && olcek > 0) (seviye * 100) / olcek else 100
    }

    fun dinlemeyeBasla() {
        if (kayitliCallback != null) return
        val cb = object : ConnectivityManager.NetworkCallback() {
            override fun onAvailable(network: Network) {
                agDegistiCallback(mevcutAgTuru())
            }

            override fun onCapabilitiesChanged(network: Network, networkCapabilities: NetworkCapabilities) {
                agDegistiCallback(mevcutAgTuru())
            }

            override fun onLost(network: Network) {
                agDegistiCallback(mevcutAgTuru())
            }
        }
        cm.registerDefaultNetworkCallback(cb)
        kayitliCallback = cb
    }

    fun dinlemeyiDurdur() {
        kayitliCallback?.let {
            runCatching { cm.unregisterNetworkCallback(it) }
            kayitliCallback = null
        }
    }
}
