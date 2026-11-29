package io.github.anderslaub.kattio.voice

import android.content.Context
import android.media.AudioDeviceInfo
import android.media.AudioManager
import android.os.Build
import android.os.Handler
import android.os.Looper
import androidx.core.content.ContextCompat

/**
 * A spoken conversation on the page puts the phone in call mode (the WebView's echo cancellation), and a call plays
 * on the earpiece with the handset microphone. Kattio is talked to at arm's length or on a table: while the phone is
 * in call mode, the loudspeaker (and with it the phone's hands-free microphone tuning) is used instead, unless a
 * headset, a Bluetooth device or a hearing aid is there, which then keeps the call.
 */
class SpeakerRoute(context: Context) {
  private val appContext = context.applicationContext
  private val audio = appContext.getSystemService(AudioManager::class.java)
  private val main = Handler(Looper.getMainLooper())
  private var routed = false
  /** An AudioManager.OnModeChangedListener (Android 12 and later; the type doesn't exist before) */
  private var listener: Any? = null

  fun start() {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && listener == null) {
      val l = AudioManager.OnModeChangedListener { update() }
      audio?.addOnModeChangedListener(ContextCompat.getMainExecutor(appContext), l)
      listener = l
    }
    update()
  }

  fun stop() {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      (listener as? AudioManager.OnModeChangedListener)?.let { audio?.removeOnModeChangedListener(it) }
      listener = null
    }
    main.removeCallbacksAndMessages(null)
    release()
  }

  /** Android before 12 tells no mode changes: called when the page opens the microphone, and shortly after */
  fun micOpened() {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) return
    for (delay in longArrayOf(300, 1000, 2500)) main.postDelayed({ update() }, delay)
  }

  private fun update() {
    val a = audio ?: return
    if (a.mode != AudioManager.MODE_IN_COMMUNICATION) {
      release()
      return
    }
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      val devices = a.availableCommunicationDevices
      if (devices.any { it.type in PERSONAL }) {
        release()
        return
      }
      val speaker = devices.firstOrNull { it.type == AudioDeviceInfo.TYPE_BUILTIN_SPEAKER } ?: return
      if (a.communicationDevice?.type != AudioDeviceInfo.TYPE_BUILTIN_SPEAKER) a.setCommunicationDevice(speaker)
      routed = true
    } else {
      val outputs = a.getDevices(AudioManager.GET_DEVICES_OUTPUTS)
      if (outputs.any { it.type in PERSONAL }) {
        release()
        return
      }
      @Suppress("DEPRECATION")
      a.isSpeakerphoneOn = true
      routed = true
    }
  }

  private fun release() {
    if (!routed) return
    routed = false
    val a = audio ?: return
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      a.clearCommunicationDevice()
    } else {
      @Suppress("DEPRECATION")
      a.isSpeakerphoneOn = false
    }
  }

  companion object {
    private val PERSONAL = buildSet {
      add(AudioDeviceInfo.TYPE_WIRED_HEADSET)
      add(AudioDeviceInfo.TYPE_WIRED_HEADPHONES)
      add(AudioDeviceInfo.TYPE_BLUETOOTH_SCO)
      add(AudioDeviceInfo.TYPE_USB_HEADSET)
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) add(AudioDeviceInfo.TYPE_HEARING_AID)
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) add(AudioDeviceInfo.TYPE_BLE_HEADSET)
    }
  }
}
