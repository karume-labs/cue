package expo.modules.cuewidgets

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

data class WidgetRow(
  val title: String,
  val subtitle: String,
  val progress: Int,
  val route: String,
)

/** The last snapshot the app wrote, kept in private storage for the widgets. */
object WidgetStore {
  private const val PREFS = "cue_widgets"
  private const val KEY = "snapshot"

  fun write(context: Context, json: String) {
    context
      .getSharedPreferences(PREFS, Context.MODE_PRIVATE)
      .edit()
      .putString(KEY, json)
      .apply()
  }

  private fun read(context: Context): JSONObject {
    val raw = context
      .getSharedPreferences(PREFS, Context.MODE_PRIVATE)
      .getString(KEY, "") ?: ""
    if (raw.isBlank()) return JSONObject()
    return try {
      JSONObject(raw)
    } catch (_: Exception) {
      JSONObject()
    }
  }

  fun rows(context: Context, key: String): List<WidgetRow> {
    val arr: JSONArray = read(context).optJSONArray(key) ?: return emptyList()
    val out = ArrayList<WidgetRow>()
    for (i in 0 until arr.length()) {
      val o = arr.optJSONObject(i) ?: continue
      val title = o.optString("title", "")
      if (title.isBlank()) continue
      out.add(
        WidgetRow(
          title = title,
          subtitle = o.optString("subtitle", ""),
          progress = o.optInt("progress", -1),
          route = o.optString("route", "cue://"),
        ),
      )
    }
    return out
  }
}
