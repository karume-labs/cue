package expo.modules.clipexporter

import android.graphics.Bitmap
import android.media.MediaCodec
import android.media.MediaExtractor
import android.media.MediaFormat
import android.media.MediaMetadataRetriever
import android.media.MediaMuxer
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File
import java.io.FileOutputStream
import java.nio.ByteBuffer
import kotlin.math.abs
import kotlin.math.max
import kotlin.math.min

/**
 * Cuts a clip out of a video. The video is re-encoded with the Cue and Karume
 * Labs logos burned in (bottom left and bottom right) and the audio is copied
 * as it is. When the device cannot re-encode the file, the cut falls back to a
 * plain stream copy without logos, so the clip still saves. Works for local
 * files and for the local HTTP stream the torrent daemon serves. (G1)
 */
class ClipExporterModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("ClipExporter")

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

    AsyncFunction("export") { sourceUri: String, startMs: Double, endMs: Double, outputName: String, headers: Map<String, String>? ->
      val context = appContext.reactContext ?: throw CodedException("No Android context")
      val dir = File(context.filesDir, "clips").apply { mkdirs() }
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
        // moment still saves as a clip.
        if (output.exists()) output.delete()
        remux(sourceUri, startMs.toLong(), endMs.toLong(), output, headers)
      }
      output.absolutePath
    }
  }

  private fun remux(
    sourceUri: String,
    startMs: Long,
    endMs: Long,
    output: File,
    headers: Map<String, String>?,
  ) {
    if (endMs <= startMs) throw CodedException("The end mark must come after the start mark")

    val extractor = MediaExtractor()
    try {
      if (sourceUri.startsWith("http")) {
        extractor.setDataSource(sourceUri, headers ?: emptyMap<String, String>())
      } else {
        extractor.setDataSource(sourceUri.removePrefix("file://"))
      }

      val muxer = MediaMuxer(output.absolutePath, MediaMuxer.OutputFormat.MUXER_OUTPUT_MPEG_4)
      val trackMap = mutableMapOf<Int, Int>()
      try {
        for (index in 0 until extractor.trackCount) {
          val format = extractor.getTrackFormat(index)
          val mime = format.getString(MediaFormat.KEY_MIME) ?: continue
          if (mime.startsWith("video/") || mime.startsWith("audio/")) {
            extractor.selectTrack(index)
            trackMap[index] = muxer.addTrack(format)
          }
        }
        if (trackMap.isEmpty()) throw CodedException("This video has no track to copy")

        muxer.start()
        val buffer = ByteBuffer.allocateDirect(2 * 1024 * 1024)
        val info = MediaCodec.BufferInfo()
        extractor.seekTo(startMs * 1000, MediaExtractor.SEEK_TO_PREVIOUS_SYNC)
        val endUs = endMs * 1000
        var baseUs = -1L

        while (true) {
          val size = extractor.readSampleData(buffer, 0)
          if (size < 0) break
          val timeUs = extractor.sampleTime
          if (timeUs > endUs) break
          if (baseUs < 0) baseUs = timeUs
          val muxIndex = trackMap[extractor.sampleTrackIndex]
          if (muxIndex != null) {
            info.offset = 0
            info.size = size
            info.presentationTimeUs = timeUs - baseUs
            info.flags = extractor.sampleFlags
            muxer.writeSampleData(muxIndex, buffer, info)
          }
          extractor.advance()
        }
        muxer.stop()
      } finally {
        try {
          muxer.release()
        } catch (_: Exception) {
        }
      }
    } finally {
      extractor.release()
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
