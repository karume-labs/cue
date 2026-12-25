package expo.modules.cuewidgets

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.view.View
import android.widget.RemoteViews

/** Draws the three widgets from the saved snapshot. */
object WidgetRenderer {
  data class Provider(
    val cls: Class<*>,
    val kind: String,
  )

  val providers = listOf(
    Provider(ContinueWatchingWidget::class.java, "continueWatching"),
    Provider(DownloadsWidget::class.java, "downloads"),
    Provider(SavedWidget::class.java, "saved"),
  )

  fun kindFor(providerClass: Class<*>): String =
    providers.firstOrNull { it.cls == providerClass }?.kind ?: "continueWatching"

  fun updateAll(context: Context) {
    val manager = AppWidgetManager.getInstance(context) ?: return
    for (provider in providers) {
      val ids = manager.getAppWidgetIds(ComponentName(context, provider.cls))
      for (id in ids) {
        runCatching { manager.updateAppWidget(id, render(context, provider.kind, id)) }
      }
    }
  }

  fun render(context: Context, kind: String, widgetId: Int): RemoteViews {
    val layout = when (kind) {
      "downloads" -> R.layout.widget_downloads
      "saved" -> R.layout.widget_saved
      else -> R.layout.widget_continue
    }
    val views = RemoteViews(context.packageName, layout)
    val rows = WidgetStore.rows(context, kind)
    val emptyLabel = when (kind) {
      "downloads" -> "No active downloads. Tap to open Cue."
      "saved" -> "Nothing saved yet. Tap to open Cue."
      else -> "Nothing in progress. Tap to open Cue."
    }
    views.setTextViewText(R.id.widget_empty, emptyLabel)
    views.setViewVisibility(
      R.id.widget_empty,
      if (rows.isEmpty()) View.VISIBLE else View.GONE,
    )

    val rowIds = intArrayOf(R.id.row0, R.id.row1, R.id.row2)
    val titleIds = intArrayOf(R.id.row0_title, R.id.row1_title, R.id.row2_title)
    val subIds = intArrayOf(R.id.row0_sub, R.id.row1_sub, R.id.row2_sub)
    val progressIds = intArrayOf(
      R.id.row0_progress,
      R.id.row1_progress,
      R.id.row2_progress,
    )

    for (i in 0..2) {
      val row = rows.getOrNull(i)
      if (row == null) {
        views.setViewVisibility(rowIds[i], View.GONE)
        continue
      }
      views.setViewVisibility(rowIds[i], View.VISIBLE)
      views.setTextViewText(titleIds[i], row.title)
      views.setTextViewText(subIds[i], row.subtitle)
      if (row.progress in 0..100) {
        views.setViewVisibility(progressIds[i], View.VISIBLE)
        views.setProgressBar(progressIds[i], 100, row.progress, false)
      } else {
        views.setViewVisibility(progressIds[i], View.GONE)
      }
      views.setOnClickPendingIntent(
        rowIds[i],
        openIntent(context, row.route, widgetId * 10 + i),
      )
    }

    views.setOnClickPendingIntent(
      R.id.widget_header,
      openIntent(context, "cue://", widgetId * 10 + 9),
    )
    views.setOnClickPendingIntent(
      R.id.widget_empty,
      openIntent(context, "cue://", widgetId * 10 + 9),
    )
    return views
  }

  private fun openIntent(
    context: Context,
    route: String,
    requestCode: Int,
  ): PendingIntent {
    val uri = Uri.parse(route.ifBlank { "cue://" })
    val intent = Intent(Intent.ACTION_VIEW, uri).apply {
      setPackage(context.packageName)
      addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
    }
    return PendingIntent.getActivity(
      context,
      requestCode,
      intent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
  }
}

abstract class CueWidgetProvider : AppWidgetProvider() {
  abstract val kind: String

  override fun onUpdate(
    context: Context,
    appWidgetManager: AppWidgetManager,
    appWidgetIds: IntArray,
  ) {
    for (id in appWidgetIds) {
      runCatching {
        appWidgetManager.updateAppWidget(
          id,
          WidgetRenderer.render(context, kind, id),
        )
      }
    }
  }
}

class ContinueWatchingWidget : CueWidgetProvider() {
  override val kind = "continueWatching"
}

class DownloadsWidget : CueWidgetProvider() {
  override val kind = "downloads"
}

class SavedWidget : CueWidgetProvider() {
  override val kind = "saved"
}
