package io.github.anilbeesetti.nextlib.media3ext.ffdecoder

import androidx.annotation.OptIn
import androidx.media3.common.Format
import androidx.media3.common.util.UnstableApi
import androidx.media3.decoder.DecoderInputBuffer
import androidx.media3.decoder.SimpleDecoderOutputBuffer

/**
 * Gives the moment exporter access to NextLib's package-private FFmpeg audio
 * decoder. It is used only when the phone has no MediaCodec decoder for the
 * source audio, such as AC3 or DTS.
 */
@OptIn(UnstableApi::class)
internal class FfmpegAudioFallback private constructor(
  private val decoder: FfmpegAudioDecoder,
) : AutoCloseable {
  fun dequeueInputBuffer(): DecoderInputBuffer? = decoder.dequeueInputBuffer()

  fun queueInputBuffer(buffer: DecoderInputBuffer) {
    decoder.queueInputBuffer(buffer)
  }

  fun dequeueOutputBuffer(): SimpleDecoderOutputBuffer? = decoder.dequeueOutputBuffer()

  fun releaseOutputBuffer(buffer: SimpleDecoderOutputBuffer) {
    buffer.release()
  }

  override fun close() {
    try {
      decoder.release()
    } catch (_: Exception) {
    }
  }

  companion object {
    private const val NUM_BUFFERS = 16

    fun supports(mime: String): Boolean =
      try {
        FfmpegLibrary.isAvailable() && FfmpegLibrary.supportsFormat(mime)
      } catch (_: Throwable) {
        false
      }

    fun create(format: Format, initialInputBufferSize: Int): FfmpegAudioFallback {
      val decoder = FfmpegAudioDecoder(
        format,
        NUM_BUFFERS,
        NUM_BUFFERS,
        initialInputBufferSize,
        false,
      )
      return FfmpegAudioFallback(decoder)
    }
  }
}
