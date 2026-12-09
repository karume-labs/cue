package expo.modules.clipexporter

import android.media.MediaCodec
import android.media.MediaExtractor
import android.media.MediaFormat
import android.media.MediaMuxer
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File
import java.nio.ByteBuffer

/**
 * Cuts a clip out of a video without re-encoding. The starting point snaps back
 * to the nearest key frame, then every video and audio sample is copied into a
 * new MP4. Works for local files and for the local HTTP stream the torrent
 * daemon serves. (G1)
 */
class ClipExporterModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("ClipExporter")

    Function("isAvailable") { true }

    AsyncFunction("export") { sourceUri: String, startMs: Double, endMs: Double, outputName: String, headers: Map<String, String>? ->
      val context = appContext.reactContext ?: throw CodedException("No Android context")
      val dir = File(context.filesDir, "clips").apply { mkdirs() }
      val safeName = outputName.replace(Regex("[^A-Za-z0-9._-]"), "_")
      val fileName = if (safeName.endsWith(".mp4")) safeName else "$safeName.mp4"
      val output = File(dir, fileName)
      if (output.exists()) output.delete()

      remux(sourceUri, startMs.toLong(), endMs.toLong(), output, headers)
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
}
