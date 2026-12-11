package expo.modules.torrentdaemon

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.IBinder
import androidx.core.app.NotificationCompat
import androidx.core.app.ServiceCompat
import com.google.android.gms.cast.framework.CastContext

/**
 * Keeps the app process alive while a TV plays from this phone.
 *
 * The TV pulls the video from the small HTTP server inside the Go daemon, and
 * that server lives in this process. A backgrounded app is a candidate for the
 * system to kill, and a kill ends the picture on the TV. A foreground service
 * marks the process as in use, so the cast keeps playing while the app is not
 * on screen.
 */
class CastForegroundService : Service() {

  companion object {
    // _v2: the first channel was low importance, which hides the action row.
    const val CHANNEL_ID = "casting_v2"
    const val OLD_CHANNEL_ID = "casting"
    const val CHANNEL_NAME = "Casting"
    const val EXTRA_TITLE = "title"
    const val EXTRA_DEVICE = "device"
    const val NOTIFICATION_ID = 4711

    /** Tapped from the card's Stop button: end the TV session. */
    const val ACTION_STOP = "expo.modules.torrentdaemon.CAST_STOP"
  }

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    if (intent?.action == ACTION_STOP) {
      // The TV is the display, so the view of the film ends here. The app sees
      // the session close and goes back to playing on the phone.
      endCastSession()
      ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE)
      stopSelf()
      return START_NOT_STICKY
    }

    val title = intent?.getStringExtra(EXTRA_TITLE)?.takeIf { it.isNotBlank() } ?: "Cue"
    val device = intent?.getStringExtra(EXTRA_DEVICE)?.takeIf { it.isNotBlank() } ?: "TV"
    createChannel()
    ServiceCompat.startForeground(
      this,
      NOTIFICATION_ID,
      buildNotification(title, device),
      // mediaPlayback, not dataSync: Android 15 stops a dataSync service
      // after 6 hours, which would cut a long cast short.
      ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK,
    )
    return START_NOT_STICKY
  }

  override fun onDestroy() {
    ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE)
    super.onDestroy()
  }

  private fun endCastSession() {
    try {
      CastContext.getSharedInstance(this).sessionManager.endCurrentSession(true)
    } catch (_: Throwable) {
      // No Cast context (yet): the card still goes away.
    }
  }

  private fun createChannel() {
    val manager = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
    // The card carries a Stop button, and Android hides the action row of a
    // low-importance notification, so this one is a normal (still silent) one.
    manager.deleteNotificationChannel(OLD_CHANNEL_ID)
    if (manager.getNotificationChannel(CHANNEL_ID) != null) return
    manager.createNotificationChannel(
      NotificationChannel(
        CHANNEL_ID,
        CHANNEL_NAME,
        NotificationManager.IMPORTANCE_DEFAULT,
      ).apply {
        description = "Shows on the phone while a TV plays from Cue"
        setShowBadge(false)
        setSound(null, null)
        enableVibration(false)
      },
    )
  }

  private fun buildNotification(title: String, device: String): Notification {
    val open = packageManager.getLaunchIntentForPackage(packageName)?.apply {
      addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
    }
    val pending = open?.let {
      PendingIntent.getActivity(
        this,
        0,
        it,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
      )
    }
    // Stop ends the cast without opening the app.
    val stop = PendingIntent.getService(
      this,
      1,
      Intent(this, CastForegroundService::class.java).setAction(ACTION_STOP),
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
    return NotificationCompat.Builder(this, CHANNEL_ID)
      .setSmallIcon(R.drawable.ic_stat_download)
      .setContentTitle(title)
      .setContentText("Playing on $device")
      .setOngoing(true)
      .setContentIntent(pending)
      .addAction(R.drawable.ic_stat_stop, "Stop", stop)
      .build()
  }
}
