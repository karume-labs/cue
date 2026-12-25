package expo.modules.settingspermission

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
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
private const val POLL_INTERVAL_MS = 500L
private const val POLL_TIMEOUT_MS = 5 * 60 * 1000L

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
      canInstallApps(context)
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
        promise.resolve(true)
        return@AsyncFunction
      }
      pendingInstallPromise?.resolve(false)
      pendingInstallPromise = promise
      val intent = Intent(
        Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
        Uri.parse("package:${context.packageName}"),
      )
      activity.startActivityForResult(intent, REQUEST_CODE_INSTALL_APPS)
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
        pendingInstallPromise?.resolve(granted)
        pendingInstallPromise = null
      }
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
          bringAppToForeground(context)
          pendingInstallPromise?.resolve(true)
          pendingInstallPromise = null
          return@launch
        }
        if (System.currentTimeMillis() >= deadline) {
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
    launchIntent.addFlags(Intent.FLAG_ACTIVITY_REORDER_TO_FRONT)
    context.startActivity(launchIntent)
  }
}
