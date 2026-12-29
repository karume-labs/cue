package expo.modules.torrentdaemon

import android.Manifest
import android.app.AlarmManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.SharedPreferences
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Rect
import android.graphics.Typeface
import android.net.Uri
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL

/**
 * Release-day reminders. The alarm wakes this receiver at the release time; the
 * receiver posts a notification with the title poster and a Cue badge, and the
 * tap opens the title detail screen through the cue:// deep link. expo-notifications
 * cannot show an image on Android, so the whole reminder lives here.
 */
class MediaReminderReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent?) {
    // BOOT_COMPLETED arrives after the user unlocks, so the credential-encrypted
    // reminder prefs are safe to read. Do not handle LOCKED_BOOT_COMPLETED: it
    // arrives before unlock and those prefs are not readable yet.
    if (intent?.action == Intent.ACTION_BOOT_COMPLETED) {
      MediaReminderScheduler.rescheduleAll(context)
      return
    }
    val id = intent?.getStringExtra(MediaReminderScheduler.EXTRA_ID) ?: return
    val record = MediaReminderScheduler.take(context, id) ?: return
    val pending = goAsync()
    Thread {
      try {
        MediaReminderScheduler.post(context, record)
      } catch (_: Exception) {
        // A failed reminder must never crash the app process.
      } finally {
        pending.finish()
      }
    }.start()
  }
}

object MediaReminderScheduler {
  const val EXTRA_ID = "reminderId"
  const val ACTION_FIRE = "expo.modules.torrentdaemon.MEDIA_REMINDER"
  private const val PREFS_NAME = "cue_media_reminders"
  private const val CHANNEL_ID = "cue_release_reminders"

  data class Record(
    val id: String,
    val title: String,
    val body: String,
    val poster: String,
    val deepLink: String,
    val at: Long,
  )

  private fun prefs(context: Context): SharedPreferences =
    context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

  fun schedule(
    context: Context,
    id: String,
    title: String,
    body: String,
    poster: String,
    deepLink: String,
    at: Long,
  ) {
    ensureChannel(context)
    val now = System.currentTimeMillis()
    if (at <= now) {
      // The moment already passed: a past alarm fires at once, so drop the
      // record instead of pushing the same reminder again.
      prefs(context).edit().remove(id).apply()
      return
    }
    val json = JSONObject().apply {
      put("id", id)
      put("title", title)
      put("body", body)
      put("poster", poster)
      put("deepLink", deepLink)
      put("at", at)
    }
    prefs(context).edit().putString(id, json.toString()).apply()
    setAlarm(context, id, at)
  }

  fun cancel(context: Context, id: String) {
    prefs(context).edit().remove(id).apply()
    val alarm = context.getSystemService(Context.ALARM_SERVICE) as? AlarmManager
    val pi = pendingIntent(context, id)
    alarm?.cancel(pi)
    pi.cancel()
    NotificationManagerCompat.from(context).cancel(requestCode(id))
  }

  fun take(context: Context, id: String): Record? {
    val store = prefs(context)
    val raw = store.getString(id, null) ?: return null
    store.edit().remove(id).apply()
    return try {
      parse(JSONObject(raw))
    } catch (_: Exception) {
      null
    }
  }

  fun rescheduleAll(context: Context) {
    val store = prefs(context)
    val now = System.currentTimeMillis()
    for ((id, raw) in store.all) {
      if (raw !is String) continue
      try {
        val record = parse(JSONObject(raw))
        if (record.at > now) setAlarm(context, record.id, record.at) else store.edit().remove(id).apply()
      } catch (_: Exception) {
        store.edit().remove(id).apply()
      }
    }
  }

  private fun parse(obj: JSONObject) = Record(
    id = obj.optString("id"),
    title = obj.optString("title"),
    body = obj.optString("body"),
    poster = obj.optString("poster"),
    deepLink = obj.optString("deepLink"),
    at = obj.optLong("at"),
  )

  private fun setAlarm(context: Context, id: String, at: Long) {
    val alarm = context.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return
    val pi = pendingIntent(context, id)
    val trigger = maxOf(at, System.currentTimeMillis() + 1000L)
    try {
      val canExact = Build.VERSION.SDK_INT < Build.VERSION_CODES.S || alarm.canScheduleExactAlarms()
      if (canExact) {
        alarm.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, trigger, pi)
      } else {
        // No exact-alarm grant: still fires on the release day, maybe a few
        // minutes late. Nothing opens a settings page for it.
        alarm.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, trigger, pi)
      }
    } catch (_: SecurityException) {
      alarm.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, trigger, pi)
    }
  }

  private fun requestCode(id: String): Int = id.hashCode() and 0x7fffffff

  private fun pendingIntent(context: Context, id: String): PendingIntent {
    val intent = Intent(context, MediaReminderReceiver::class.java)
      .setAction(ACTION_FIRE)
      .putExtra(EXTRA_ID, id)
    return PendingIntent.getBroadcast(
      context,
      requestCode(id),
      intent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
  }

  fun post(context: Context, record: Record) {
    // Only check the grant from onboarding; never prompt here.
    if (
      Build.VERSION.SDK_INT >= 33 &&
      ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) !=
      PackageManager.PERMISSION_GRANTED
    ) {
      return
    }
    ensureChannel(context)
    val builder = NotificationCompat.Builder(context, CHANNEL_ID)
      .setSmallIcon(R.drawable.ic_stat_download)
      .setContentTitle(record.title)
      .setContentText(record.body)
      .setAutoCancel(true)
      .setPriority(NotificationCompat.PRIORITY_DEFAULT)
      .setContentIntent(contentIntent(context, record))
    loadPoster(record.poster)?.let { poster ->
      builder.setLargeIcon(poster)
      builder.setStyle(
        NotificationCompat.BigPictureStyle()
          .bigPicture(poster)
          .bigLargeIcon(null as Bitmap?),
      )
    }
    NotificationManagerCompat.from(context).notify(requestCode(record.id), builder.build())
  }

  private fun contentIntent(context: Context, record: Record): PendingIntent {
    val open = Uri.parse(record.deepLink)
    val launch = Intent(Intent.ACTION_VIEW, open).apply {
      setPackage(context.packageName)
      addCategory(Intent.CATEGORY_DEFAULT)
      addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP)
    }
    return PendingIntent.getActivity(
      context,
      requestCode(record.id),
      launch,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
  }

  private fun ensureChannel(context: Context) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    val manager = context.getSystemService(NotificationManager::class.java) ?: return
    if (manager.getNotificationChannel(CHANNEL_ID) != null) return
    val channel = NotificationChannel(
      CHANNEL_ID,
      "Release reminders",
      NotificationManager.IMPORTANCE_DEFAULT,
    )
    manager.createNotificationChannel(channel)
  }

  // Fetches the poster and draws the Cue badge on its top left corner. Returns
  // null when there is no poster or the fetch fails: the notice still shows.
  private fun loadPoster(url: String): Bitmap? {
    val clean = url.trim()
    if (clean.isEmpty()) return null
    return try {
      val connection = URL(clean).openConnection() as HttpURLConnection
      connection.connectTimeout = 8000
      connection.readTimeout = 8000
      connection.setRequestProperty("User-Agent", "Cue/Android")
      connection.inputStream.use { stream ->
        BitmapFactory.decodeStream(stream)?.let { withCueBadge(it) }
      }
    } catch (_: Exception) {
      null
    }
  }

  private fun withCueBadge(poster: Bitmap): Bitmap {
    val result = poster.copy(Bitmap.Config.ARGB_8888, true)
    val canvas = Canvas(result)
    val badge = canvas.width * 0.22f
    val margin = canvas.width * 0.06f
    val cx = margin + badge / 2f
    val cy = margin + badge / 2f
    val circle = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      color = Color.parseColor("#0A0A0B")
    }
    canvas.drawCircle(cx, cy, badge / 2f, circle)
    val ring = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      color = Color.parseColor("#A78BFA")
      style = Paint.Style.STROKE
      strokeWidth = badge * 0.07f
    }
    canvas.drawCircle(cx, cy, badge / 2f - ring.strokeWidth / 2f, ring)
    val mark = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      color = Color.parseColor("#A78BFA")
      textSize = badge * 0.6f
      typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
      textAlign = Paint.Align.CENTER
    }
    val bounds = Rect()
    mark.getTextBounds("Q", 0, 1, bounds)
    canvas.drawText("Q", cx, cy + bounds.height() / 2f, mark)
    return result
  }
}
