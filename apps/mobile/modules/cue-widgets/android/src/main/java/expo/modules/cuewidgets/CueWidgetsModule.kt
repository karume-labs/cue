package expo.modules.cuewidgets

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * Stores the widget snapshot the app sends and redraws every placed Cue
 * widget. The widgets themselves read only the saved snapshot, so they work
 * while the app is closed.
 */
class CueWidgetsModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("CueWidgets")

    Function("isSupported") { true }

    AsyncFunction("update") { snapshot: String ->
      val context = appContext.reactContext ?: return@AsyncFunction
      WidgetStore.write(context, snapshot)
      WidgetRenderer.updateAll(context)
    }
  }
}
