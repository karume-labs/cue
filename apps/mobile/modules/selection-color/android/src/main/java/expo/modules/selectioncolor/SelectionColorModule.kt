package expo.modules.selectioncolor

import android.app.Activity
import android.graphics.Color
import android.text.Editable
import android.text.Selection
import android.text.SpanWatcher
import android.text.Spannable
import android.text.Spanned
import android.text.TextWatcher
import android.text.style.ForegroundColorSpan
import android.view.View
import android.view.ViewTreeObserver
import android.widget.EditText
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.lang.ref.WeakReference

// Android keeps the normal text colour under the selection highlight. This
// module watches the focused EditText and colours the selected range in the
// same frame as the selection, so the text never flashes the old colour.
class SelectionColorModule : Module() {
  private var desiredColor: String? = null
  private var activeWatcher: SelectionWatcher? = null
  private var activeEditText: WeakReference<EditText>? = null
  private var focusListener: ViewTreeObserver.OnGlobalFocusChangeListener? = null
  private var listenerDecor: WeakReference<View>? = null

  private inner class SelectionWatcher(
      editText: EditText,
  ) : SpanWatcher, TextWatcher {
    private val editTextRef = WeakReference(editText)
    private var color: String? = desiredColor
    private var watched: WeakReference<Spannable>? = null
    private var appliedSpan: ForegroundColorSpan? = null
    private var appliedText: WeakReference<Spannable>? = null
    private var applying = false

    fun attach() {
      editTextRef.get()?.addTextChangedListener(this)
      (editTextRef.get()?.text as? Spannable)?.let(::watch)
      apply()
    }

    fun detach() {
      editTextRef.get()?.removeTextChangedListener(this)
      watch(null)
      clear()
    }

    fun setColor(value: String?) {
      color = value
      apply()
    }

    private fun watch(text: Spannable?) {
      watched?.get()?.removeSpan(this)
      watched = text?.let { WeakReference(it) }
      if (text != null && text.getSpanStart(this) < 0) {
        text.setSpan(this, 0, text.length, Spanned.SPAN_INCLUSIVE_INCLUSIVE)
      }
    }

    private fun clear() {
      val span = appliedSpan
      val text = appliedText?.get()
      appliedSpan = null
      appliedText = null
      if (span != null && text != null) {
        text.removeSpan(span)
        editTextRef.get()?.invalidate()
      }
    }

    private fun apply() {
      if (applying) return
      val editText = editTextRef.get() ?: return
      applying = true
      try {
        clear()
        val value = color ?: return
        val text = editText.text as? Spannable ?: return
        if (watched?.get() !== text) watch(text)
        val start = minOf(editText.selectionStart, editText.selectionEnd)
        val end = maxOf(editText.selectionStart, editText.selectionEnd)
        if (start < 0 || end <= start || end > text.length) return
        val parsed =
            try {
              Color.parseColor(value)
            } catch (_: IllegalArgumentException) {
              return
            }
        val span = ForegroundColorSpan(parsed)
        text.setSpan(span, start, end, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
        appliedSpan = span
        appliedText = WeakReference(text)
        editText.invalidate()
      } finally {
        applying = false
      }
    }

    override fun beforeTextChanged(s: CharSequence?, start: Int, count: Int, after: Int) {}

    override fun onTextChanged(s: CharSequence?, start: Int, before: Int, count: Int) {}

    override fun afterTextChanged(s: Editable?) {
      if (s == null) return
      watch(s)
      apply()
    }

    override fun onSpanAdded(s: Spannable, what: Any, start: Int, end: Int) {}

    override fun onSpanRemoved(s: Spannable, what: Any, start: Int, end: Int) {}

    override fun onSpanChanged(
        s: Spannable,
        what: Any,
        ostart: Int,
        oend: Int,
        nstart: Int,
        nend: Int,
    ) {
      if (what === Selection.SELECTION_START || what === Selection.SELECTION_END) {
        apply()
      }
    }
  }

  private fun clearActive() {
    activeWatcher?.detach()
    activeWatcher = null
    activeEditText = null
  }

  private fun attach(editText: EditText) {
    if (activeEditText?.get() === editText && activeWatcher != null) {
      activeWatcher?.setColor(desiredColor)
      return
    }
    clearActive()
    val watcher = SelectionWatcher(editText)
    activeWatcher = watcher
    activeEditText = WeakReference(editText)
    watcher.attach()
  }

  private fun removeFocusListener() {
    val listener = focusListener ?: return
    listenerDecor?.get()?.viewTreeObserver?.removeOnGlobalFocusChangeListener(listener)
    focusListener = null
    listenerDecor = null
  }

  private fun installFocusListener(activity: Activity) {
    val decor = activity.window?.decorView ?: return
    if (listenerDecor?.get() === decor && focusListener != null) return
    removeFocusListener()
    val listener =
        ViewTreeObserver.OnGlobalFocusChangeListener { _, newFocus ->
          if (newFocus is EditText && desiredColor != null) {
            attach(newFocus)
          } else {
            clearActive()
          }
        }
    decor.viewTreeObserver.addOnGlobalFocusChangeListener(listener)
    focusListener = listener
    listenerDecor = WeakReference(decor)
  }

  override fun definition() = ModuleDefinition {
    Name("SelectionColor")

    Function("applySelectionForeground") { color: String? ->
      val activity = appContext.currentActivity ?: return@Function false
      activity.runOnUiThread {
        if (color == null) {
          clearActive()
          return@runOnUiThread
        }
        desiredColor = color
        installFocusListener(activity)
        val focused =
            activity.currentFocus ?: activity.window?.decorView?.findFocus()
        val editText = focused as? EditText
        if (editText != null) {
          attach(editText)
        } else {
          activeWatcher?.setColor(color)
        }
      }
      true
    }
  }
}
