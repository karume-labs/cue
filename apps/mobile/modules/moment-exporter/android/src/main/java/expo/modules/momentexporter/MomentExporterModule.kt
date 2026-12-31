package expo.modules.momentexporter

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.PorterDuff
import android.graphics.PorterDuffColorFilter
import android.graphics.RectF
import android.graphics.Typeface
import android.media.MediaCodec
import android.media.MediaExtractor
import android.media.MediaFormat
import android.media.MediaMetadataRetriever
import android.media.MediaMuxer
import android.text.Layout
import android.text.StaticLayout
import android.text.TextPaint
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import org.json.JSONObject
import java.io.File
import java.io.FileOutputStream
import java.nio.ByteBuffer
import kotlin.math.abs
import kotlin.math.max
import kotlin.math.min

// MediaMuxer's MP4 writer only accepts a small set of audio codecs. Other
// codecs (AC3, EAC3, DTS, FLAC and so on) cannot be copied; those tracks are
// re-encoded to AAC instead of leaving the moment silent.
private val MUXABLE_AUDIO_MIMES = setOf(
  "audio/mp4a-latm",
  "audio/mpeg",
  "audio/3gpp",
  "audio/amr-wb",
)

internal fun isMuxableAudioMime(mime: String?): Boolean =
  mime != null && mime in MUXABLE_AUDIO_MIMES

/**
 * Cuts a moment out of a video. The video is re-encoded with the Cue and Karume
 * Labs logos burned in (bottom left and bottom right). The audio is copied as
 * it is when MP4 accepts it, and re-encoded to AAC otherwise. When the device
 * cannot re-encode the picture, the cut falls back to a plain stream copy
 * without logos, with the same AAC audio fallback, so the moment still saves.
 * Works for local files and for the local HTTP stream the torrent daemon
 * serves. (G1)
 */
class MomentExporterModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("MomentExporter")

    Function("isAvailable") { true }

    /**
     * Picks one clear still from a time range and saves it as a JPEG. Nine
     * moments are tried across the range; each frame is scored on edge detail
     * and on how far its brightness is from black or white, so a fade, a black
     * frame or a flat wall never wins. A small bonus keeps the frame near the
     * middle when two frames are equally sharp.
     */
    AsyncFunction("pickFrame") { sourceUri: String, startMs: Double, endMs: Double, outputName: String, headers: Map<String, String>? ->
      val context = appContext.reactContext ?: throw CodedException("No Android context")
      val dir = File(context.filesDir, "frames").apply { mkdirs() }
      val safeName = outputName.replace(Regex("[^A-Za-z0-9._-]"), "_")
      val output = File(dir, "$safeName.jpg")
      val retriever = MediaMetadataRetriever()
      try {
        if (sourceUri.startsWith("http")) {
          retriever.setDataSource(sourceUri, headers ?: emptyMap())
        } else {
          retriever.setDataSource(sourceUri.removePrefix("file://"))
        }

        val start = max(0.0, startMs)
        val end = if (endMs > start + 500) endMs else start + 500
        // Skip the first and last tenth: those are often fades or cuts.
        val margin = min((end - start) * 0.1, 3000.0)
        val from = start + margin
        val to = max(from + 1.0, end - margin)
        val steps = 9
        var best: Bitmap? = null
        var bestScore = -1.0
        var bestAt = from
        for (index in 0 until steps) {
          val at = from + (to - from) * index / (steps - 1)
          val frame = retriever.getFrameAtTime(
            (at * 1000).toLong(),
            MediaMetadataRetriever.OPTION_CLOSEST_SYNC,
          ) ?: continue
          val width = min(480, frame.width).coerceAtLeast(1)
          val height = max(1, (width.toDouble() * frame.height / frame.width).toInt())
          val scaled = Bitmap.createScaledBitmap(frame, width, height, true)
          val detail = clarity(scaled)
          val score = detail + centreBonus(at, from, to, detail)
          if (score > bestScore) {
            best?.recycle()
            best = scaled
            bestScore = score
            bestAt = at
          } else {
            scaled.recycle()
          }
          if (scaled !== frame) frame.recycle()
        }

        val chosen = best ?: throw CodedException("No frame in this range")
        try {
          FileOutputStream(output).use { stream ->
            chosen.compress(Bitmap.CompressFormat.JPEG, 82, stream)
          }
        } finally {
          chosen.recycle()
        }
        mapOf(
          "uri" to output.absolutePath,
          "atMs" to (bestAt * 1000).toLong(),
          "score" to bestScore,
        )
      } finally {
        try {
          retriever.release()
        } catch (_: Exception) {
        }
      }
    }

    /**
     * One small still at a single moment, for the seek bar preview. It reads the
     * frame on the nearest key frame, which is cheap enough to run while the
     * finger is on the bar. The JPEG is scaled to 320 px wide.
     */
    AsyncFunction("frameAt") { sourceUri: String, timeMs: Double, outputName: String, headers: Map<String, String>? ->
      val context = appContext.reactContext ?: throw CodedException("No Android context")
      val dir = File(context.filesDir, "thumbs").apply { mkdirs() }
      val safeName = outputName.replace(Regex("[^A-Za-z0-9._-]"), "_")
      val output = File(dir, "$safeName.jpg")
      val retriever = MediaMetadataRetriever()
      try {
        if (sourceUri.startsWith("http")) {
          retriever.setDataSource(sourceUri, headers ?: emptyMap())
        } else {
          retriever.setDataSource(sourceUri.removePrefix("file://"))
        }
        val at = max(0.0, timeMs)
        val frame = retriever.getFrameAtTime(
          (at * 1000).toLong(),
          MediaMetadataRetriever.OPTION_CLOSEST_SYNC,
        ) ?: throw CodedException("No frame at this moment")
        val width = min(320, frame.width).coerceAtLeast(1)
        val height = max(1, (width.toDouble() * frame.height / frame.width).toInt())
        val scaled = Bitmap.createScaledBitmap(frame, width, height, true)
        try {
          FileOutputStream(output).use { stream ->
            scaled.compress(Bitmap.CompressFormat.JPEG, 70, stream)
          }
        } finally {
          if (scaled !== frame) scaled.recycle()
          frame.recycle()
        }
        mapOf(
          "uri" to output.absolutePath,
          "atMs" to (at * 1000).toLong(),
        )
      } finally {
        try {
          retriever.release()
        } catch (_: Exception) {
        }
      }
    }

    /**
     * Saves one frame as a photo with the Cue and Karume Labs logos burned in
     * and the chosen subtitle lines drawn on top. `optionsJson` carries the
     * lines, the font size, the colour, the background opacity and how high
     * the block sits from the bottom of the picture.
     */
    AsyncFunction("exportPhoto") { sourceUri: String, timeMs: Double, outputName: String, optionsJson: String?, headers: Map<String, String>?, outputDir: String? ->
      val context = appContext.reactContext ?: throw CodedException("No Android context")
      val dir = resolveOutputDir(context, outputDir, "photos")
      val safeName = outputName.replace(Regex("[^A-Za-z0-9._-]"), "_")
      val output = File(dir, "$safeName.jpg")
      val options = try {
        if (optionsJson.isNullOrBlank()) JSONObject() else JSONObject(optionsJson)
      } catch (_: Exception) {
        JSONObject()
      }
      val retriever = MediaMetadataRetriever()
      try {
        if (sourceUri.startsWith("http")) {
          retriever.setDataSource(sourceUri, headers ?: emptyMap())
        } else {
          retriever.setDataSource(sourceUri.removePrefix("file://"))
        }
        val at = max(0.0, timeMs)
        val raw = retriever.getFrameAtTime(
          (at * 1000).toLong(),
          MediaMetadataRetriever.OPTION_CLOSEST,
        ) ?: retriever.getFrameAtTime(
          (at * 1000).toLong(),
          MediaMetadataRetriever.OPTION_CLOSEST_SYNC,
        ) ?: throw CodedException("No frame at this moment")
        val frame = raw.copy(Bitmap.Config.ARGB_8888, true)
        if (frame !== raw) raw.recycle()
        try {
          val canvas = Canvas(frame)
          drawPhotoWatermarks(context, canvas, frame.width, frame.height)
          drawPhotoSiteText(canvas, frame.width, frame.height)
          val lines = mutableListOf<String>()
          val array = options.optJSONArray("lines")
          if (array != null) {
            for (i in 0 until array.length()) {
              val line = array.optString(i, "").trim()
              if (line.isNotEmpty()) lines.add(line)
            }
          }
          if (lines.isNotEmpty()) {
            drawPhotoSubtitles(canvas, frame.width, frame.height, lines, options)
          }
          FileOutputStream(output).use { stream ->
            frame.compress(Bitmap.CompressFormat.JPEG, 92, stream)
          }
        } finally {
          frame.recycle()
        }
        output.absolutePath
      } finally {
        try {
          retriever.release()
        } catch (_: Exception) {
        }
      }
    }

    AsyncFunction("export") { sourceUri: String, startMs: Double, endMs: Double, outputName: String, headers: Map<String, String>?, outputDir: String? ->
      val context = appContext.reactContext ?: throw CodedException("No Android context")
      val dir = resolveOutputDir(context, outputDir, "moments")
      val safeName = outputName.replace(Regex("[^A-Za-z0-9._-]"), "_")
      val fileName = if (safeName.endsWith(".mp4")) safeName else "$safeName.mp4"
      val output = File(dir, fileName)
      if (output.exists()) output.delete()

      try {
        WatermarkTranscoder(
          context,
          sourceUri,
          startMs.toLong(),
          endMs.toLong(),
          output,
          headers,
        ).run()
      } catch (error: Exception) {
        // Fall back to the plain cut when this device cannot re-encode, so the
        // moment still saves as a video.
        if (output.exists()) output.delete()
        remux(sourceUri, startMs.toLong(), endMs.toLong(), output, headers)
      }
      output.absolutePath
    }
  }


  // Uses the Cue subfolder when it is writable, otherwise app-internal storage.
  private fun resolveOutputDir(
    context: android.content.Context,
    requested: String?,
    fallback: String,
  ): File {
    val internal = File(context.filesDir, fallback).apply { mkdirs() }
    val path = requested?.trim().orEmpty()
    if (path.isEmpty()) return internal
    return try {
      val dir = File(path)
      if (!dir.exists() && !dir.mkdirs()) return internal
      if (dir.isDirectory && dir.canWrite()) dir else internal
    } catch (_: Exception) {
      internal
    }
  }

  private fun drawPhotoWatermarks(
    context: android.content.Context,
    canvas: Canvas,
    width: Int,
    height: Int,
  ) {
    val logoPaint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG)
    val size = height.toFloat() * 0.085f
    val margin = height.toFloat() * 0.045f
    val bottom = height.toFloat() - margin - size
    try {
      context.assets.open("watermark_cue.png").use { stream ->
        val cue = BitmapFactory.decodeStream(stream) ?: return@use
        canvas.drawBitmap(
          cue,
          null,
          RectF(margin, bottom, margin + size, bottom + size),
          logoPaint,
        )
        cue.recycle()
      }
    } catch (_: Exception) {
    }
    try {
      context.assets.open("watermark_karume.png").use { stream ->
        val logo = BitmapFactory.decodeStream(stream) ?: return@use
        // Drawn straight on the picture in the primary tint, with no tile.
        val tinted = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG).apply {
          colorFilter = PorterDuffColorFilter(
            Color.parseColor("#A78BFA"),
            PorterDuff.Mode.SRC_IN,
          )
        }
        canvas.drawBitmap(
          logo,
          null,
          RectF(width - margin - size, bottom, width - margin, bottom + size),
          tinted,
        )
        logo.recycle()
      }
    } catch (_: Exception) {
    }
  }

  private fun drawPhotoSiteText(canvas: Canvas, width: Int, height: Int) {
    val text = "https://cue.karume.one"
    val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      textSize = minOf(width, height) * 0.06f
      color = Color.argb(205, 255, 255, 255)
      textAlign = Paint.Align.CENTER
      typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
      setShadowLayer(textSize * 0.14f, 0f, textSize * 0.05f, Color.argb(190, 0, 0, 0))
    }
    canvas.drawText(text, width / 2f, height / 2f + paint.textSize * 0.35f, paint)
  }

  private fun drawPhotoSubtitles(
    canvas: Canvas,
    width: Int,
    height: Int,
    lines: List<String>,
    options: JSONObject,
  ) {
    val fontSize: Float = options.optDouble("fontSize", 24.0).let {
      if (it.isNaN() || it <= 0.0) 24.0 else it
    }.toFloat()
    val colorHex = options.optString("color", "#FFFFFF")
    val backgroundOpacity: Float = options
      .optDouble("backgroundOpacity", 0.6)
      .let { if (it.isNaN()) 0.6 else it }
      .toFloat()
      .coerceIn(0f, 1f)
    val position: Float = options
      .optDouble("position", 10.0)
      .let { if (it.isNaN()) 10.0 else it }
      .toFloat()
      .coerceIn(2f, 80f)

    val textPx = (height.toFloat() * 0.055f * (fontSize / 24f)).coerceAtLeast(12f)
    val textPaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
      textSize = textPx
      color = try {
        Color.parseColor(colorHex)
      } catch (_: Exception) {
        Color.WHITE
      }
      textAlign = Paint.Align.CENTER
      typeface = android.graphics.Typeface.create(
        android.graphics.Typeface.DEFAULT,
        android.graphics.Typeface.NORMAL,
      )
      setShadowLayer(textPx * 0.12f, 0f, textPx * 0.06f, Color.argb(220, 0, 0, 0))
    }
    val maxWidth = (width * 0.86f).toInt().coerceAtLeast(1)
    val text = lines.joinToString("\n")
    val layout = StaticLayout.Builder
      .obtain(text, 0, text.length, textPaint, maxWidth)
      .setAlignment(Layout.Alignment.ALIGN_CENTER)
      .setIncludePad(false)
      .build()
    val padX = textPx * 0.45f
    val padY = textPx * 0.25f
    val blockW = layout.width.coerceAtLeast(maxWidth).toFloat() + padX * 2
    val blockH = layout.height.toFloat() + padY * 2
    val bottom = height - height * (position / 100f)
    val top = (bottom - blockH).coerceAtLeast(height * 0.02f)
    val left = (width - blockW) / 2f
    if (backgroundOpacity > 0.001f) {
      val bgPaint = Paint(Paint.ANTI_ALIAS_FLAG)
      bgPaint.color = Color.argb(
        (backgroundOpacity * 255).toInt().coerceIn(0, 255),
        0,
        0,
        0,
      )
      val radius = textPx * 0.3f
      canvas.drawRoundRect(
        RectF(left, top, left + blockW, top + blockH),
        radius,
        radius,
        bgPaint,
      )
    }
    canvas.save()
    canvas.translate((width - layout.width) / 2f, top + padY)
    layout.draw(canvas)
    canvas.restore()
  }

  private fun remux(
    sourceUri: String,
    startMs: Long,
    endMs: Long,
    output: File,
    headers: Map<String, String>?,
  ) {
    if (endMs <= startMs) throw CodedException("The end mark must come after the start mark")
    val startUs = startMs * 1000
    val endUs = endMs * 1000

    val extractor = MediaExtractor()
    var audioExtractor: MediaExtractor? = null
    var audioThread: Thread? = null
    val muxerLock = Object()
    val audioState = AacTranscodeState()
    try {
      if (sourceUri.startsWith("http")) {
        extractor.setDataSource(sourceUri, headers ?: emptyMap<String, String>())
      } else {
        extractor.setDataSource(sourceUri.removePrefix("file://"))
      }

      val muxer = MediaMuxer(output.absolutePath, MediaMuxer.OutputFormat.MUXER_OUTPUT_MPEG_4)
      try {
        val trackMap = mutableMapOf<Int, Int>()
        var firstAudioIndex = -1
        var firstAudioMime: String? = null
        for (index in 0 until extractor.trackCount) {
          val mime = extractor.getTrackFormat(index).getString(MediaFormat.KEY_MIME)
            ?: continue
          if (mime.startsWith("audio/") && firstAudioIndex < 0) {
            firstAudioIndex = index
            firstAudioMime = mime
          }
        }
        val unsupportedAudioMime = if (
          firstAudioIndex >= 0 && !isMuxableAudioMime(firstAudioMime)
        ) {
          firstAudioMime
        } else {
          null
        }
        val transcodeFirstAudio = unsupportedAudioMime != null

        for (index in 0 until extractor.trackCount) {
          val format = extractor.getTrackFormat(index)
          val mime = format.getString(MediaFormat.KEY_MIME) ?: continue
          val isVideo = mime.startsWith("video/")
          // A primary audio track that MP4 cannot copy is re-encoded to AAC
          // below instead of leaving the moment silent.
          val isAudio =
            mime.startsWith("audio/") &&
              !transcodeFirstAudio &&
              isMuxableAudioMime(mime)
          if (isVideo || isAudio) {
            try {
              extractor.selectTrack(index)
              trackMap[index] = muxer.addTrack(format)
            } catch (_: Exception) {
              extractor.unselectTrack(index)
            }
          }
        }
        if (trackMap.isEmpty() && !transcodeFirstAudio) {
          throw CodedException("This video has no track to copy")
        }

        // Read the first sample so the copied video and AAC audio share one
        // clock even when the video starts at an earlier sync key frame.
        extractor.seekTo(startUs, MediaExtractor.SEEK_TO_PREVIOUS_SYNC)
        val buffer = ByteBuffer.allocateDirect(2 * 1024 * 1024)
        val firstSize = extractor.readSampleData(buffer, 0)
        val firstTimeUs = extractor.sampleTime
        val firstTrackIndex = extractor.sampleTrackIndex
        val firstFlags = extractor.sampleFlags
        val momentStartUs =
          if (firstSize >= 0 && firstTimeUs >= 0) firstTimeUs else startUs

        if (unsupportedAudioMime != null) {
          val audioEx = MediaExtractor()
          audioExtractor = audioEx
          try {
            if (sourceUri.startsWith("http")) {
              audioEx.setDataSource(sourceUri, headers ?: emptyMap<String, String>())
            } else {
              audioEx.setDataSource(sourceUri.removePrefix("file://"))
            }
            audioEx.selectTrack(firstAudioIndex)
            val audioFormat = audioEx.getTrackFormat(firstAudioIndex)
            audioState.audioTrackReady = false
            audioThread = Thread {
              transcodeAudioToAac(
                extractor = audioEx,
                sourceFormat = audioFormat,
                sourceMime = unsupportedAudioMime,
                startUs = momentStartUs,
                endUs = endUs,
                muxer = muxer,
                lock = muxerLock,
                state = audioState,
              )
            }.also { it.start() }
          } catch (_: Exception) {
            // No AAC audio is possible: copy the video and save what we can.
            audioState.audioTrackReady = true
          }
        }

        synchronized(muxerLock) {
          if (!audioState.audioTrackReady) {
            val deadline = System.currentTimeMillis() + AUDIO_TRACK_WAIT_MS
            while (!audioState.audioTrackReady && !audioState.cancelled) {
              val remaining = deadline - System.currentTimeMillis()
              if (remaining <= 0) break
              try {
                muxerLock.wait(minOf(100L, remaining))
              } catch (_: InterruptedException) {
                break
              }
            }
          }
          if (trackMap.isEmpty() && audioState.audioTrack < 0) {
            throw CodedException("This video has no track to copy")
          }
          muxer.start()
          audioState.muxerStarted = true
          muxerLock.notifyAll()
        }

        val info = MediaCodec.BufferInfo()
        var failure: Exception? = null
        try {
          if (firstSize >= 0) {
            if (firstTimeUs <= endUs) {
              val muxIndex = trackMap[firstTrackIndex]
              if (muxIndex != null) {
                info.offset = 0
                info.size = firstSize
                info.presentationTimeUs = (firstTimeUs - momentStartUs).coerceAtLeast(0L)
                info.flags = firstFlags
                synchronized(muxerLock) {
                  muxer.writeSampleData(muxIndex, buffer, info)
                }
              }
            }
            extractor.advance()
          }
          while (firstTimeUs <= endUs) {
            val size = extractor.readSampleData(buffer, 0)
            if (size < 0) break
            val timeUs = extractor.sampleTime
            if (timeUs > endUs) break
            val muxIndex = trackMap[extractor.sampleTrackIndex]
            if (muxIndex != null) {
              info.offset = 0
              info.size = size
              info.presentationTimeUs = (timeUs - momentStartUs).coerceAtLeast(0L)
              info.flags = extractor.sampleFlags
              synchronized(muxerLock) {
                muxer.writeSampleData(muxIndex, buffer, info)
              }
            }
            extractor.advance()
          }
        } catch (error: Exception) {
          failure = error
        }

        if (failure != null || audioState.cancelled) {
          synchronized(muxerLock) {
            audioState.cancelled = true
            muxerLock.notifyAll()
          }
          audioThread?.join(2_000)
        } else {
          audioThread?.join(30_000)
          if (audioThread?.isAlive == true) {
            synchronized(muxerLock) {
              audioState.cancelled = true
              muxerLock.notifyAll()
            }
            audioThread?.join(2_000)
          }
        }
        if (failure != null) throw failure

        synchronized(muxerLock) {
          muxer.stop()
        }
      } finally {
        synchronized(muxerLock) {
          audioState.cancelled = true
          muxerLock.notifyAll()
        }
        try {
          audioThread?.join(2_000)
        } catch (_: InterruptedException) {
        }
        try {
          muxer.release()
        } catch (_: Exception) {
        }
      }
    } finally {
      try {
        audioExtractor?.release()
      } catch (_: Exception) {
      }
      try {
        extractor.release()
      } catch (_: Exception) {
      }
    }
  }

  /**
   * Edge detail of a frame, scaled down by how dark or how blown out it is.
   * Greyscale on a fixed grid, so the cost does not depend on the frame size.
   */
  private fun clarity(bitmap: Bitmap): Double {
    val step = 2
    val width = bitmap.width
    val height = bitmap.height
    if (width < 4 || height < 4) return 0.0
    val pixels = IntArray(width * height)
    bitmap.getPixels(pixels, 0, width, 0, 0, width, height)

    var total = 0.0
    var edges = 0.0
    var samples = 0
    var y = 0
    while (y < height - step) {
      var x = 0
      while (x < width - step) {
        val here = luma(pixels[y * width + x])
        val right = luma(pixels[y * width + x + step])
        val below = luma(pixels[(y + step) * width + x])
        edges += abs(here - right) + abs(here - below)
        total += here
        samples++
        x += step
      }
      y += step
    }
    if (samples == 0) return 0.0
    val detail = edges / samples
    val mean = total / samples
    // 0 at pure black and at pure white, 1 in the useful middle range.
    val exposure = when {
      mean < 40.0 -> mean / 40.0
      mean > 215.0 -> (255.0 - mean) / 40.0
      else -> 1.0
    }.coerceIn(0.0, 1.0)
    return detail * exposure
  }

  private fun luma(color: Int): Double =
    0.299 * ((color shr 16) and 0xFF) +
      0.587 * ((color shr 8) and 0xFF) +
      0.114 * (color and 0xFF)

  /** A small nudge towards the middle of the range, on a 0..2% scale. */
  private fun centreBonus(
    at: Double,
    from: Double,
    to: Double,
    clarity: Double,
  ): Double {
    if (to <= from) return 0.0
    val middle = (from + to) / 2.0
    val half = (to - from) / 2.0
    val closeness = 1.0 - abs(at - middle) / half
    return clarity * 0.02 * closeness
  }
}
