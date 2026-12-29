package expo.modules.torrentdaemon

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.SharedPreferences
import android.content.pm.ServiceInfo
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Rect
import android.graphics.Typeface
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.IBinder
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.app.ServiceCompat
import org.json.JSONArray
import org.json.JSONObject
import daemon.Daemon
import java.net.HttpURLConnection
import java.net.URL
import java.util.LinkedHashMap
import java.util.Locale
import java.util.concurrent.Executors
import java.util.concurrent.ScheduledExecutorService
import java.util.concurrent.TimeUnit

/**
 * Keeps the app process alive while downloads are in progress and shows one
 * notification per active download in the status bar, updating each progress
 * bar every second straight from the Go daemon.
 *
 * The service survives the user swiping the app away from recents. Force-stop
 * or device reboot still kills it (and the in-process daemon with it).
 *
 * Note: Android 15 applies a 6-hour daily limit to the `dataSync`
 * foreground-service type; long torrents may outlive it.
 */
class TorrentDownloadService : Service() {

  companion object {
    const val CHANNEL_ID = "downloads"
    const val CHANNEL_NAME = "Download progress"
    const val EXTRA_DOWNLOADS = "downloads"
    private const val PREFS_NAME = "cue_download_service"
    private const val PREFS_ENTRIES = "entries"
    private const val POLL_INTERVAL_MS = 1000L
    // Completion notifications use a separate id range so they survive the
    // foreground notification being removed when the service stops.
    private const val COMPLETE_OFFSET = 1_000_000
    // Grouped progress: one ongoing summary (foreground, shown in the
    // HyperIsland as a single Live Update) and one child row per download.
    // Android's notification shade folds the children under the summary, the
    // way WhatsApp folds its inbox chats.
    const val GROUP_KEY = "cue_downloads"
    private const val SUMMARY_ID = 0x43554500
  }

  data class DownloadEntry(
    val id: String,
    val hash: String,
    val title: String,
    val label: String,
    val state: String,
    val poster: String = "",
    val fileIndex: Int = -1,
  )

  // Live rate and bytes left from the daemon, used for the speed and the
  // estimated time left in the notification.
  private data class SpeedInfo(
    val bytesPerSecond: Double = 0.0,
    val remainingBytes: Double = 0.0,
  )

  private val entries = LinkedHashMap<String, DownloadEntry>()
  private val lastProgress = HashMap<String, Double>()
  private val lastInfo = HashMap<String, SpeedInfo>()
  // Poster bitmaps by URL (poster with the Cue badge drawn on top). Null
  // marks a download that failed, so it is not tried again every tick.
  private val posterCache = HashMap<String, Bitmap?>()
  private val posterLoading = HashSet<String>()
  private var posterExecutor: java.util.concurrent.ExecutorService? = null
  private var scheduler: ScheduledExecutorService? = null
  private lateinit var prefs: SharedPreferences

  override fun onCreate() {
    super.onCreate()
    prefs = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    createChannel()
    synchronized(entries) {
      loadEntries().forEach { entries[it.id] = it }
    }
  }

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    intent?.getStringExtra(EXTRA_DOWNLOADS)?.let { json ->
      synchronized(entries) {
        entries.clear()
        parseEntries(json).forEach { entries[it.id] = it }
        persistEntriesLocked()
      }
    }

    synchronized(entries) {
      if (entries.isEmpty()) {
        stopSelf()
        return START_NOT_STICKY
      }
    }

    startPolling()
    ensureForeground()
    tick()
    return START_STICKY
  }

  override fun onDestroy() {
    scheduler?.shutdownNow()
    scheduler = null
    posterExecutor?.shutdownNow()
    posterExecutor = null
    super.onDestroy()
  }

  override fun onBind(intent: Intent?): IBinder? = null

  private fun startPolling() {
    val running = scheduler?.let { !it.isShutdown } ?: false
    if (running) return
    scheduler = Executors.newSingleThreadScheduledExecutor().apply {
      scheduleWithFixedDelay({ runCatching { tick() } }, 0, POLL_INTERVAL_MS, TimeUnit.MILLISECONDS)
    }
  }

  private fun ensureForeground() {
    synchronized(entries) {
      if (entries.isEmpty()) return
      ServiceCompat.startForeground(
        this,
        SUMMARY_ID,
        buildSummaryNotification(),
        ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC,
      )
    }
  }

  private fun tick() {
    val completed = mutableListOf<DownloadEntry>()

    synchronized(entries) {
      for (entry in entries.values) {
        val progress = if (entry.state == "paused") {
          lastProgress[entry.id] ?: 0.0
        } else {
          readProgress(entry)
        }

        if (entry.state != "paused" && progress >= 1.0) {
          postCompleted(entry)
          lastProgress.remove(entry.id)
          lastInfo.remove(entry.id)
          completed.add(entry)
          continue
        }

        lastProgress[entry.id] = progress
        val info = readSpeedInfo(entry)
        lastInfo[entry.id] = info
        postProgress(entry, progress, info)
      }

      completed.forEach { entries.remove(it.id) }
      persistEntriesLocked()

      // The summary is the one foreground notification: it carries the
      // aggregate progress that HyperOS shows in the HyperIsland.
      if (entries.isNotEmpty()) {
        ServiceCompat.startForeground(
          this,
          SUMMARY_ID,
          buildSummaryNotification(),
          ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC,
        )
      }
    }

    if (entries.isEmpty()) {
      NotificationManagerCompat.from(this).cancel(SUMMARY_ID)
      stopSelf()
    }
  }

  private fun postProgress(entry: DownloadEntry, progress: Double, info: SpeedInfo) {
    NotificationManagerCompat.from(this)
      .notify(notifId(entry), buildProgressNotification(entry, progress, info))
  }

  private fun statusText(entry: DownloadEntry, progress: Double, info: SpeedInfo): String {
    val percent = (progress.coerceIn(0.0, 1.0) * 100).toInt()
    return when (entry.state) {
      "queued" -> "Queued"
      "paused" -> "Paused · $percent%"
      "downloading" -> listOfNotNull(
        "$percent%",
        formatSpeed(info).takeIf { it.isNotEmpty() },
        formatEta(info).takeIf { it.isNotEmpty() },
      ).joinToString(" · ")
      else -> "$percent%"
    }
  }

  // The group summary: one ongoing row for all downloads. Its text says how
  // many are running, and InboxStyle lists each title with its progress, the
  // same way a mail app lists its unread messages.
  private fun buildSummaryNotification(): Notification {
    val list = entries.values.toList()
    val count = list.size
    val paused = list.count { it.state == "paused" }
    val downloading = count - paused
    val allPaused = count > 0 && downloading == 0
    val first = list.firstOrNull()
    val firstProgress = first?.let { lastProgress[it.id] ?: 0.0 } ?: 0.0
    val firstInfo = first?.let { lastInfo[it.id] ?: SpeedInfo() } ?: SpeedInfo()
    val average = if (count == 0) 0.0 else list.sumOf { lastProgress[it.id] ?: 0.0 } / count
    val summaryPercent = (average.coerceIn(0.0, 1.0) * 100).toInt()

    val title = when {
      count == 0 -> "Downloads"
      count == 1 && first != null -> "Downloading ${first.title}"
      else -> "Downloading $count titles"
    }
    val text = when {
      count == 0 -> ""
      count == 1 && first != null -> {
        val status = statusText(first, firstProgress, firstInfo)
        if (first.label.isNotBlank() && first.label != "Movie") "${first.label} · $status" else status
      }
      allPaused -> "All paused · $summaryPercent%"
      paused > 0 -> "$downloading downloading · $paused paused · $summaryPercent%"
      else -> "$downloading downloading · $summaryPercent%"
    }

    val inbox = NotificationCompat.InboxStyle().setBigContentTitle(title)
    val shown = list.take(6)
    for (entry in shown) {
      val progress = lastProgress[entry.id] ?: 0.0
      val info = lastInfo[entry.id] ?: SpeedInfo()
      inbox.addLine("${entry.title} · ${statusText(entry, progress, info)}")
    }
    if (count > shown.size) {
      inbox.addLine("+${count - shown.size} more")
    }

    val builder = NotificationCompat.Builder(this, CHANNEL_ID)
      .setSmallIcon(R.drawable.ic_stat_download)
      .setContentTitle(title)
      .setContentText(text)
      .setStyle(inbox)
      .setOngoing(!allPaused)
      .setOnlyAlertOnce(true)
      .setShowWhen(false)
      .setPriority(NotificationCompat.PRIORITY_LOW)
      .setCategory(NotificationCompat.CATEGORY_PROGRESS)
      .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
      .setGroup(GROUP_KEY)
      .setGroupSummary(true)
      .setProgress(100, summaryPercent, false)

    if (first != null) {
      builder.setContentIntent(contentIntent(first))
    }
    applyPromotedOngoing(builder)
    return builder.build()
  }

  // Ask Android 15+ / 16 to promote this ongoing notification to a Live
  // Update, which HyperOS shows in the HyperIsland. Ignored on older
  // releases and when the user turns Live Updates off.
  private fun applyPromotedOngoing(builder: NotificationCompat.Builder) {
    if (Build.VERSION.SDK_INT >= 36) {
      val promoted = Bundle()
      promoted.putBoolean("android.requestPromotedOngoing", true)
      builder.addExtras(promoted)
    }
  }

  private fun buildProgressNotification(
    entry: DownloadEntry,
    progress: Double,
    info: SpeedInfo,
  ): Notification {
    val percent = (progress.coerceIn(0.0, 1.0) * 100).toInt()
    val status = statusText(entry, progress, info)
    val text =
      if (entry.label.isNotBlank() && entry.label != "Movie") {
        "${entry.label} · $status"
      } else {
        status
      }

    val builder = NotificationCompat.Builder(this, CHANNEL_ID)
      .setSmallIcon(R.drawable.ic_stat_download)
      .setContentTitle("Downloading ${entry.title}")
      .setContentText(text)
      .setOngoing(entry.state != "paused")
      .setOnlyAlertOnce(true)
      .setPriority(NotificationCompat.PRIORITY_LOW)
      // Progress category and public visibility let HyperOS show the row in
      // the HyperIsland and on the lock screen.
      .setCategory(NotificationCompat.CATEGORY_PROGRESS)
      .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
      .setProgress(
        if (entry.state == "queued") 0 else 100,
        percent,
        entry.state == "queued",
      )
      .setContentIntent(contentIntent(entry))
      // Child rows sit under the group summary; the summary is the one row
      // Android promotes and the one HyperOS shows in the HyperIsland.
      .setGroup(GROUP_KEY)

    applyPoster(builder, entry)
    applyPromotedOngoing(builder)
    return builder.build()
  }

  // Progress of the entry's own file when it pins one episode of a pack.
  private fun readProgress(entry: DownloadEntry): Double =
    if (entry.fileIndex >= 0) {
      Daemon.getFileProgress(entry.hash, entry.fileIndex.toLong())
    } else {
      Daemon.getProgress(entry.hash)
    }

  // Reads the daemon stats JSON once per tick. Falls back to zero when the
  // stats are not ready (queued torrent, stopped daemon). The Go daemon owns
  // the smoothed rate, shared with the in-app progress poller.
  private fun readSpeedInfo(entry: DownloadEntry): SpeedInfo {
    if (entry.state != "downloading") return SpeedInfo()
    return try {
      val raw = if (entry.fileIndex >= 0) {
        Daemon.getFileTorrentStats(entry.hash, entry.fileIndex.toLong())
      } else {
        Daemon.getTorrentStats(entry.hash)
      }
      val stats = JSONObject(raw)
      val speed = stats.optDouble("download_speed", 0.0)
      val total = stats.optDouble("total_bytes", 0.0)
      val done = stats.optDouble("bytes_completed", 0.0)
      SpeedInfo(speed, maxOf(total - done, 0.0))
    } catch (_: Exception) {
      SpeedInfo()
    }
  }

  private fun formatSpeed(info: SpeedInfo): String {
    val bps = info.bytesPerSecond
    return when {
      bps >= 1024 * 1024 -> String.format(Locale.US, "%.1f MB/s", bps / (1024 * 1024))
      bps >= 1024 -> String.format(Locale.US, "%.1f KB/s", bps / 1024)
      bps > 0 -> "${bps.toInt()} B/s"
      else -> ""
    }
  }

  private fun formatEta(info: SpeedInfo): String {
    if (info.bytesPerSecond <= 0 || info.remainingBytes <= 0) return ""
    val seconds = (info.remainingBytes / info.bytesPerSecond).toLong()
    val h = seconds / 3600
    val m = (seconds % 3600) / 60
    val s = seconds % 60
    return when {
      h > 0 -> "${h}h ${m}m left"
      m > 0 -> "${m}m ${s}s left"
      else -> "${maxOf(s, 1)}s left"
    }
  }

  private fun postCompleted(entry: DownloadEntry) {
    // Drop the live progress row before posting the completion, so the group
    // never keeps a finished 100% bar.
    NotificationManagerCompat.from(this).cancel(notifId(entry))
    val label = entry.label.takeIf { it.isNotBlank() }?.let { " · $it" } ?: ""
    val builder = NotificationCompat.Builder(this, CHANNEL_ID)
      .setSmallIcon(R.drawable.ic_stat_download)
      .setContentTitle("Download complete")
      .setContentText("${entry.title}$label")
      .setAutoCancel(true)
      .setPriority(NotificationCompat.PRIORITY_LOW)
      .setContentIntent(contentIntent(entry))
    applyPoster(builder, entry)
    NotificationManagerCompat.from(this).notify(
      notifId(entry) + COMPLETE_OFFSET,
      builder.build(),
    )
  }

  // Adds the title poster, with the Cue badge, to a notification. The bitmap
  // is fetched once on a background thread; until it arrives (or when the
  // fetch fails) the notification simply has no picture.
  private fun applyPoster(
    builder: NotificationCompat.Builder,
    entry: DownloadEntry,
  ) {
    val poster = posterBitmap(entry.poster) ?: return
    builder.setLargeIcon(poster)
    builder.setStyle(
      NotificationCompat.BigPictureStyle()
        .bigPicture(poster)
        .bigLargeIcon(null as Bitmap?),
    )
  }

  private fun posterBitmap(url: String): Bitmap? {
    val clean = url.trim()
    if (clean.isEmpty()) return null
    synchronized(posterCache) {
      if (posterCache.containsKey(clean)) return posterCache[clean]
      if (posterLoading.contains(clean)) return null
      posterLoading.add(clean)
    }
    val executor = posterExecutor ?: Executors.newSingleThreadExecutor().also {
      posterExecutor = it
    }
    executor.execute {
      val bitmap = try {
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
      synchronized(posterCache) {
        posterCache[clean] = bitmap
        posterLoading.remove(clean)
      }
    }
    return null
  }

  // Draws a small badge with the Cue mark on the top left corner of the poster.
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

  // Open the Downloads screen focused on this entry. The route is handled by
  // Expo Router through the app's cue:// scheme; requestCode and data together
  // keep each download's notification pointing at its own entry.
  private fun contentIntent(entry: DownloadEntry): PendingIntent {
    val open = Uri.parse("cue://downloads?downloadId=${Uri.encode(entry.id)}")
    val launch = Intent(Intent.ACTION_VIEW, open).apply {
      setPackage(packageName)
      addCategory(Intent.CATEGORY_DEFAULT)
      addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP)
    }
    return PendingIntent.getActivity(
      this,
      notifId(entry),
      launch,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
  }

  private fun notifId(entry: DownloadEntry): Int {
    val id = entry.id.hashCode() and 0x7fffffff
    // Keep child ids clear of the summary id and of the completion range.
    return if (id == SUMMARY_ID || id >= COMPLETE_OFFSET) id % COMPLETE_OFFSET else id
  }

  private fun createChannel() {
    val channel = NotificationChannel(
      CHANNEL_ID,
      CHANNEL_NAME,
      NotificationManager.IMPORTANCE_LOW,
    ).apply {
      setShowBadge(false)
    }
    getSystemService(NotificationManager::class.java).createNotificationChannel(channel)
  }

  private fun persistEntriesLocked() {
    val arr = JSONArray()
    for (entry in entries.values) {
      arr.put(
        JSONObject().apply {
          put("id", entry.id)
          put("hash", entry.hash)
          put("title", entry.title)
          put("label", entry.label)
          put("state", entry.state)
          put("poster", entry.poster)
          put("fileIndex", entry.fileIndex)
        },
      )
    }
    prefs.edit().putString(PREFS_ENTRIES, arr.toString()).apply()
  }

  private fun loadEntries(): List<DownloadEntry> {
    val json = prefs.getString(PREFS_ENTRIES, null) ?: return emptyList()
    return parseEntries(json)
  }

  private fun parseEntries(json: String): List<DownloadEntry> {
    return try {
      val arr = JSONArray(json)
      (0 until arr.length()).mapNotNull { index ->
        val obj = arr.getJSONObject(index)
        DownloadEntry(
          id = obj.optString("id", ""),
          hash = obj.optString("hash", ""),
          title = obj.optString("title", ""),
          label = obj.optString("label", ""),
          state = obj.optString("state", "downloading"),
          poster = obj.optString("poster", ""),
          fileIndex = obj.optInt("fileIndex", -1),
        )
      }.filter { it.id.isNotBlank() && it.hash.isNotBlank() }
    } catch (_: Exception) {
      emptyList()
    }
  }
}
