package expo.modules.settingspermission

import android.Manifest
import android.app.ActivityManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import android.util.Log
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleOwner
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.delay
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch

private const val REQUEST_CODE_WRITE_SETTINGS = 7291
private const val REQUEST_CODE_INSTALL_APPS = 7292
private const val RETURN_REQUEST_CODE = 7293
private const val RETURN_NOTIFICATION_ID = 7294
private const val RETURN_CHANNEL_ID = "cue_permission_return"
private const val RETURN_CHECK_DELAY_MS = 900L
private const val POLL_INTERVAL_MS = 500L
private const val POLL_TIMEOUT_MS = 5 * 60 * 1000L
private const val PREFS_NAME = "cue_settings_permission"
private const val KEY_AWAITING_INSTALL = "awaiting_install_apps"
private const val TAG = "CuePermissionReturn"

class SettingsPermissionModule : Module() {
  private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main.immediate)
  private var pendingPromise: Promise? = null
  private var pollJob: Job? = null
  private var pendingInstallPromise: Promise? = null
  private var installPollJob: Job? = null

  private fun canInstallApps(context: Context): Boolean =
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      context.packageManager.canRequestPackageInstalls()
    } else {
      true
    }

  private fun prefs(context: Context) =
    context.applicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

  // Set while the system "install unknown apps" page is open. Android 11+
  // can restart the app process when the switch is turned on, which kills the
  // poller below; the restarted app reads this mark to finish the return.
  // commit() is on purpose: the process can be stopped right after this write.
  private fun setAwaitingInstall(context: Context, awaiting: Boolean) {
    prefs(context).edit().putBoolean(KEY_AWAITING_INSTALL, awaiting).commit()
  }

  private fun isAwaitingInstall(context: Context): Boolean =
    prefs(context).getBoolean(KEY_AWAITING_INSTALL, false)

  private fun clearAwaitingInstall(context: Context) {
    if (isAwaitingInstall(context)) setAwaitingInstall(context, false)
    cancelReturnNotification(context)
  }

  // True while Cue itself is on screen. When the app restarts behind Settings
  // its activity exists but is not resumed, so the return can still run.
  private fun appIsInForeground(): Boolean {
    val activity = appContext.currentActivity ?: return false
    val owner = activity as? LifecycleOwner
    return if (owner != null) {
      owner.lifecycle.currentState.isAtLeast(Lifecycle.State.RESUMED)
    } else {
      activity.hasWindowFocus()
    }
  }

  override fun definition() = ModuleDefinition {
    Name("SettingsPermission")

    // Hides or restores the status and navigation bars (immersive mode). The
    // player re-applies this whenever the app returns to the foreground, so the
    // bars do not stay visible after the notification shade closes.
    Function("setImmersive") { enabled: Boolean ->
      android.util.Log.i("CueImmersive", "setImmersive(" + enabled + ")")
      val activity = appContext.currentActivity ?: return@Function false
      activity.runOnUiThread {
        val window = activity.window
        val controller = WindowCompat.getInsetsController(window, window.decorView)
        if (enabled) {
          controller.hide(WindowInsetsCompat.Type.systemBars())
          controller.systemBarsBehavior =
            WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
        } else {
          controller.show(WindowInsetsCompat.Type.systemBars())
        }
      }
      true
    }

    Function("isWriteSettingsGranted") {
      val context = appContext.reactContext ?: return@Function false
      Settings.System.canWrite(context)
    }

    // Opens the system "modify system settings" screen for this app. Flipping
    // the toggle there emits no callback, so while the user is on that screen
    // we poll for the grant and pull the app back to the foreground the moment
    // it happens. The OnActivityResult path remains as a fallback for when the
    // user backs out without toggling.
    AsyncFunction("onboardingRequestWriteSettings") { promise: Promise ->
      val context = appContext.reactContext
      val activity = appContext.currentActivity
      if (context == null || activity == null) {
        promise.resolve(false)
        return@AsyncFunction
      }
      if (Settings.System.canWrite(context)) {
        promise.resolve(true)
        return@AsyncFunction
      }
      pendingPromise = promise
      val intent = Intent(
        Settings.ACTION_MANAGE_WRITE_SETTINGS,
        Uri.parse("package:${context.packageName}"),
      )
      activity.startActivityForResult(intent, REQUEST_CODE_WRITE_SETTINGS)
      startGrantPoller(context)
    }

    Function("isInstallAppsGranted") {
      val context = appContext.reactContext ?: return@Function false
      val granted = canInstallApps(context)
      // Android 11+ can restart the app when the install permission is turned
      // on, which kills the poller. The restarted app calls this while
      // Settings is still in front; finish what the poller would have done.
      if (granted && isAwaitingInstall(context)) {
        if (appIsInForeground()) {
          clearAwaitingInstall(context)
        } else {
          returnToApp(context)
        }
      }
      granted
    }

    // Opens the system "install unknown apps" page for this app. The same
    // pattern as write settings: poll for the grant, then come back to Cue.
    AsyncFunction("onboardingRequestInstallApps") { promise: Promise ->
      val context = appContext.reactContext
      val activity = appContext.currentActivity
      if (context == null || activity == null) {
        promise.resolve(false)
        return@AsyncFunction
      }
      if (canInstallApps(context)) {
        clearAwaitingInstall(context)
        promise.resolve(true)
        return@AsyncFunction
      }
      pendingInstallPromise?.resolve(false)
      pendingInstallPromise = promise
      // The mark must survive an OS process restart, so write it before the
      // settings screen opens and before Android can stop this process.
      cancelReturnNotification(context)
      setAwaitingInstall(context, true)
      val intent = Intent(
        Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
        Uri.parse("package:${context.packageName}"),
      )
      try {
        activity.startActivityForResult(intent, REQUEST_CODE_INSTALL_APPS)
      } catch (e: Exception) {
        clearAwaitingInstall(context)
        pendingInstallPromise = null
        promise.resolve(false)
        return@AsyncFunction
      }
      startInstallPoller(context)
    }

    OnActivityResult { _, payload ->
      if (payload.requestCode == REQUEST_CODE_WRITE_SETTINGS) {
        stopGrantPoller()
        val context = appContext.reactContext
        val granted = context != null && Settings.System.canWrite(context)
        pendingPromise?.resolve(granted)
        pendingPromise = null
      }
      if (payload.requestCode == REQUEST_CODE_INSTALL_APPS) {
        stopInstallPoller()
        val context = appContext.reactContext
        val granted = context != null && canInstallApps(context)
        if (context != null) clearAwaitingInstall(context)
        pendingInstallPromise?.resolve(granted)
        pendingInstallPromise = null
      }
    }
  }

  // Tries to bring Cue back after the grant. If the system blocks that start
  // (a background activity launch on Android 10+), the mark stays set and a
  // notification gives the user one tap back to Cue.
  private fun returnToApp(context: Context) {
    val appContext = context.applicationContext
    Handler(Looper.getMainLooper()).post {
      if (!canInstallApps(appContext)) return@post
      if (appIsInForeground()) {
        clearAwaitingInstall(appContext)
        return@post
      }
      bringAppToForeground(appContext)
      Handler(Looper.getMainLooper()).postDelayed({
        if (!isAwaitingInstall(appContext)) return@postDelayed
        if (!canInstallApps(appContext)) return@postDelayed
        if (appIsInForeground()) {
          clearAwaitingInstall(appContext)
        } else {
          postReturnNotification(appContext)
        }
      }, RETURN_CHECK_DELAY_MS)
    }
  }

  private fun startGrantPoller(context: Context) {
    stopGrantPoller()
    pollJob = scope.launch {
      val deadline = System.currentTimeMillis() + POLL_TIMEOUT_MS
      while (isActive) {
        if (Settings.System.canWrite(context)) {
          bringAppToForeground(context)
          pendingPromise?.resolve(true)
          pendingPromise = null
          return@launch
        }
        if (System.currentTimeMillis() >= deadline) {
          // Resolve so the caller never hangs when the user backs out without
          // granting; the screen is also restored to the app.
          pendingPromise?.resolve(false)
          pendingPromise = null
          return@launch
        }
        delay(POLL_INTERVAL_MS)
      }
    }
  }

  private fun stopGrantPoller() {
    pollJob?.cancel()
    pollJob = null
  }

  private fun startInstallPoller(context: Context) {
    stopInstallPoller()
    installPollJob = scope.launch {
      val deadline = System.currentTimeMillis() + POLL_TIMEOUT_MS
      while (isActive) {
        if (canInstallApps(context)) {
          returnToApp(context)
          pendingInstallPromise?.resolve(true)
          pendingInstallPromise = null
          return@launch
        }
        if (System.currentTimeMillis() >= deadline) {
          clearAwaitingInstall(context)
          pendingInstallPromise?.resolve(false)
          pendingInstallPromise = null
          return@launch
        }
        delay(POLL_INTERVAL_MS)
      }
    }
  }

  private fun stopInstallPoller() {
    installPollJob?.cancel()
    installPollJob = null
  }

  private fun bringAppToForeground(context: Context) {
    val launchIntent = context.packageManager
      .getLaunchIntentForPackage(context.packageName)
      ?: return
    // Reuse the task that is already behind Settings: NEW_TASK tells the
    // system to switch back to it, and CLEAR_TOP + SINGLE_TOP deliver the
    // intent to the running MainActivity instead of stacking a second copy.
    // With MainActivity's android:taskAffinity="" and singleTop this is
    // allowed on MIUI, HyperOS, ColorOS and stock Android.
    launchIntent.addFlags(
      Intent.FLAG_ACTIVITY_NEW_TASK or
        Intent.FLAG_ACTIVITY_CLEAR_TOP or
        Intent.FLAG_ACTIVITY_SINGLE_TOP or
        Intent.FLAG_ACTIVITY_REORDER_TO_FRONT,
    )
    try {
      context.startActivity(launchIntent)
    } catch (e: Exception) {
      Log.w(TAG, "Could not bring app to front: ${e.message}")
    }
    // Some OEM builds ignore the background activity start but still allow
    // raising the app's own task. REORDER_TASKS is a normal permission.
    try {
      val manager =
        context.getSystemService(Context.ACTIVITY_SERVICE) as? ActivityManager
      manager?.appTasks?.firstOrNull()?.moveToFront()
    } catch (e: Exception) {
      Log.w(TAG, "Could not move app task to front: ${e.message}")
    }
  }

  private fun postReturnNotification(context: Context) {
    if (
      Build.VERSION.SDK_INT >= 33 &&
      ContextCompat.checkSelfPermission(
        context,
        Manifest.permission.POST_NOTIFICATIONS,
      ) != PackageManager.PERMISSION_GRANTED
    ) {
      return
    }
    val manager = NotificationManagerCompat.from(context)
    if (!manager.areNotificationsEnabled()) return
    ensureReturnChannel(context)
    val launchIntent = context.packageManager
      .getLaunchIntentForPackage(context.packageName)
      ?: return
    launchIntent.addFlags(
      Intent.FLAG_ACTIVITY_NEW_TASK or
        Intent.FLAG_ACTIVITY_CLEAR_TOP or
        Intent.FLAG_ACTIVITY_SINGLE_TOP,
    )
    val contentIntent = PendingIntent.getActivity(
      context,
      RETURN_REQUEST_CODE,
      launchIntent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
    val notification = NotificationCompat.Builder(context, RETURN_CHANNEL_ID)
      .setSmallIcon(R.drawable.ic_stat_download)
      .setContentTitle("Install permission granted")
      .setContentText("Tap to return to Cue and finish setup.")
      .setContentIntent(contentIntent)
      .setAutoCancel(true)
      .setOnlyAlertOnce(true)
      .setPriority(NotificationCompat.PRIORITY_HIGH)
      .setCategory(NotificationCompat.CATEGORY_REMINDER)
      .build()
    try {
      manager.notify(RETURN_NOTIFICATION_ID, notification)
    } catch (e: Exception) {
      Log.w(TAG, "Could not post return notification: ${e.message}")
    }
  }

  private fun ensureReturnChannel(context: Context) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    val manager =
      context.getSystemService(NotificationManager::class.java) ?: return
    if (manager.getNotificationChannel(RETURN_CHANNEL_ID) != null) return
    val channel = NotificationChannel(
      RETURN_CHANNEL_ID,
      "Setup return",
      NotificationManager.IMPORTANCE_HIGH,
    )
    channel.description = "Tells you when it is time to return to Cue."
    manager.createNotificationChannel(channel)
  }

  private fun cancelReturnNotification(context: Context) {
    try {
      NotificationManagerCompat.from(context).cancel(RETURN_NOTIFICATION_ID)
    } catch (_: Exception) {
      // No notification manager or permission: nothing to clear.
    }
  }
}
