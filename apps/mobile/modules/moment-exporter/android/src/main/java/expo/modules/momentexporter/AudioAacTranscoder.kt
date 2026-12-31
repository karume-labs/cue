package expo.modules.momentexporter

import android.media.AudioFormat
import android.media.MediaCodec
import android.media.MediaCodecInfo
import android.media.MediaExtractor
import android.media.MediaFormat
import android.media.MediaMuxer
import androidx.annotation.OptIn
import androidx.media3.common.C
import androidx.media3.common.Format
import androidx.media3.common.util.UnstableApi
import io.github.anilbeesetti.nextlib.media3ext.ffdecoder.FfmpegAudioFallback
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.util.ArrayDeque

/** How long the video path waits for the AAC audio track to be ready. */
internal const val AUDIO_TRACK_WAIT_MS = 30_000L

/**
 * Shared state between the thread that makes an AAC audio track and the thread
 * that starts and stops the muxer. MediaMuxer needs every track added before
 * start(), and no track can be added after it.
 */
internal class AacTranscodeState {
  @Volatile var audioTrack: Int = -1
  @Volatile var audioTrackReady: Boolean = true
  @Volatile var muxerStarted: Boolean = false
  @Volatile var cancelled: Boolean = false
}

private class PcmChunk(val data: ByteArray, val ptsUs: Long) {
  var offset: Int = 0
}

/**
 * Decodes the audio track already selected on [extractor] and encodes it as
 * AAC, adding the new track to [muxer]. This is the fallback for codecs that
 * MediaMuxer cannot copy into MP4, such as AC3, EAC3, DTS, TrueHD and FLAC.
 *
 * The AAC track is added before the muxer starts. Encoded samples wait until
 * [state].muxerStarted is set, then write next to the video samples. Any
 * failure is swallowed so the video moment still saves.
 */
@OptIn(UnstableApi::class)
internal fun transcodeAudioToAac(
  extractor: MediaExtractor,
  sourceFormat: MediaFormat,
  sourceMime: String,
  startUs: Long,
  endUs: Long,
  muxer: MediaMuxer,
  lock: Object,
  state: AacTranscodeState,
) {
  try {
    if (endUs <= startUs || state.cancelled) return
    val sampleRate =
      formatInt(sourceFormat, MediaFormat.KEY_SAMPLE_RATE, 48_000)
        .coerceAtLeast(8_000)
    val sourceChannels =
      formatInt(sourceFormat, MediaFormat.KEY_CHANNEL_COUNT, 2).coerceIn(1, 8)
    val downmix = sourceChannels > 2
    val outChannels = if (downmix) 2 else sourceChannels

    // Decoded PCM is fed to the AAC encoder as little-endian 16-bit samples.
    sourceFormat.setInteger(
      MediaFormat.KEY_PCM_ENCODING,
      AudioFormat.ENCODING_PCM_16BIT,
    )

    val mediaCodecFailedBeforePcm = transcodeAudioAttempt(
      extractor = extractor,
      sourceFormat = sourceFormat,
      sourceMime = sourceMime,
      startUs = startUs,
      endUs = endUs,
      muxer = muxer,
      lock = lock,
      state = state,
      sampleRate = sampleRate,
      sourceChannels = sourceChannels,
      outChannels = outChannels,
      downmix = downmix,
      useFfmpeg = false,
    )
    if (mediaCodecFailedBeforePcm) {
      // MediaCodec failed after starting, before making any PCM and before
      // adding an AAC track or writing an AAC sample. Retry the same range
      // with the FFmpeg decoder.
      if (state.cancelled || !FfmpegAudioFallback.supports(sourceMime)) return
      transcodeAudioAttempt(
        extractor = extractor,
        sourceFormat = sourceFormat,
        sourceMime = sourceMime,
        startUs = startUs,
        endUs = endUs,
        muxer = muxer,
        lock = lock,
        state = state,
        sampleRate = sampleRate,
        sourceChannels = sourceChannels,
        outChannels = outChannels,
        downmix = downmix,
        useFfmpeg = true,
      )
    }
  } catch (_: Exception) {
    // Audio is best effort. If AAC cannot be made, the moment still saves.
  } finally {
    synchronized(lock) {
      if (!state.audioTrackReady) {
        state.audioTrackReady = true
        lock.notifyAll()
      }
    }
  }
}

/**
 * Tries to decode and encode the audio once. Returns true when MediaCodec
 * failed before producing PCM and before adding an AAC track or writing an
 * AAC sample, so the caller may safely retry with FFmpeg.
 */
@OptIn(UnstableApi::class)
private fun transcodeAudioAttempt(
  extractor: MediaExtractor,
  sourceFormat: MediaFormat,
  sourceMime: String,
  startUs: Long,
  endUs: Long,
  muxer: MediaMuxer,
  lock: Object,
  state: AacTranscodeState,
  sampleRate: Int,
  sourceChannels: Int,
  outChannels: Int,
  downmix: Boolean,
  useFfmpeg: Boolean,
): Boolean {
  var decoder: MediaCodec? = null
  var ffmpeg: FfmpegAudioFallback? = null
  var encoder: MediaCodec? = null
  var trackAdded = false
  var producedPcm = false
  var wroteAacSample = false
  fun canRetryWithFfmpeg(): Boolean =
    !useFfmpeg &&
      !producedPcm &&
      !trackAdded &&
      !wroteAacSample &&
      !state.cancelled &&
      !state.muxerStarted
  try {
    if (state.cancelled) return false
    if (useFfmpeg) {
      val ffmpegInputFormat = Format.Builder()
        .setSampleMimeType(sourceMime)
        .setSampleRate(sampleRate)
        .setChannelCount(sourceChannels)
        .setMaxInputSize(FFMPEG_INPUT_BUFFER_BYTES)
        .build()
      ffmpeg = FfmpegAudioFallback.create(
        ffmpegInputFormat,
        FFMPEG_INPUT_BUFFER_BYTES,
      )
    } else {
      val dec = MediaCodec.createDecoderByType(sourceMime)
      decoder = dec
      dec.configure(sourceFormat, null, null, 0)
      dec.start()
    }

    val aacFormat = MediaFormat.createAudioFormat(
      MediaFormat.MIMETYPE_AUDIO_AAC,
      sampleRate,
      outChannels,
    ).apply {
      setInteger(
        MediaFormat.KEY_AAC_PROFILE,
        MediaCodecInfo.CodecProfileLevel.AACObjectLC,
      )
      setInteger(
        MediaFormat.KEY_BIT_RATE,
        if (outChannels == 1) 96_000 else 192_000,
      )
      setInteger(MediaFormat.KEY_MAX_INPUT_SIZE, 64 * 1024)
    }
    val enc = MediaCodec.createEncoderByType(MediaFormat.MIMETYPE_AUDIO_AAC)
    encoder = enc
    enc.configure(aacFormat, null, null, MediaCodec.CONFIGURE_FLAG_ENCODE)
    enc.start()

    extractor.seekTo(startUs, MediaExtractor.SEEK_TO_PREVIOUS_SYNC)
    var skipped = 0
    while (extractor.sampleTime in 0 until startUs && skipped < 1_000_000) {
      extractor.advance()
      skipped += 1
    }

    val decInfo = MediaCodec.BufferInfo()
    val encInfo = MediaCodec.BufferInfo()
    val pcmQueue = ArrayDeque<PcmChunk>()
    val frameBytes = outChannels * 2
    val ffmpegSample = ByteBuffer.allocateDirect(FFMPEG_INPUT_BUFFER_BYTES)
    var decoderInputDone = false
    var decoderDone = false
    var encoderDone = false
    var encoderEosSent = false
    val startedAt = System.currentTimeMillis()

    while (!encoderDone) {
      if (System.currentTimeMillis() - startedAt > 90_000) {
        throw IllegalStateException("Audio transcode timed out")
      }
      if (state.cancelled) return false

      var progressed = false

      if (useFfmpeg) {
        val ff = ffmpeg ?: throw IllegalStateException("No FFmpeg audio decoder")

        // 1. Feed compressed samples to FFmpeg until the end mark.
        if (!decoderInputDone) {
          val inputBuffer = ff.dequeueInputBuffer()
          if (inputBuffer != null) {
            ffmpegSample.clear()
            val size = extractor.readSampleData(ffmpegSample, 0)
            val timeUs = extractor.sampleTime
            inputBuffer.clear()
            if (size < 0 || timeUs > endUs) {
              inputBuffer.addFlag(C.BUFFER_FLAG_END_OF_STREAM)
              ff.queueInputBuffer(inputBuffer)
              decoderInputDone = true
            } else {
              inputBuffer.ensureSpaceForWrite(size)
              val inputData = inputBuffer.data
                ?: throw IllegalStateException("No FFmpeg input buffer")
              ffmpegSample.position(0)
              ffmpegSample.limit(size)
              inputData.clear()
              inputData.put(ffmpegSample)
              inputData.flip()
              inputBuffer.timeUs = (timeUs - startUs).coerceAtLeast(0L)
              ff.queueInputBuffer(inputBuffer)
              extractor.advance()
            }
            progressed = true
          }
        }

        // 2. Drain decoded PCM into chunks for the encoder.
        while (true) {
          val outputBuffer = ff.dequeueOutputBuffer() ?: break
          val eos = outputBuffer.isEndOfStream()
          val pcm = outputBuffer.data
          if (!eos && pcm != null) {
            val size = pcm.limit()
            if (size > 0) {
              val data = pcmToEncoderBytes(pcm, size, sourceChannels, downmix)
              if (data.isNotEmpty()) {
                pcmQueue.addLast(
                  PcmChunk(data, outputBuffer.timeUs.coerceAtLeast(0L)),
                )
              }
            }
          }
          ff.releaseOutputBuffer(outputBuffer)
          progressed = true
          if (eos) {
            decoderDone = true
            break
          }
        }
      } else {
        val dec = decoder ?: throw IllegalStateException("No audio decoder")

        // 1. Feed compressed audio to the decoder until the end mark.
        if (!decoderInputDone) {
          val inIdx = dec.dequeueInputBuffer(0)
          if (inIdx >= 0) {
            val input = dec.getInputBuffer(inIdx)
            if (input == null) {
              dec.queueInputBuffer(inIdx, 0, 0, 0, 0)
            } else {
              input.clear()
              val size = extractor.readSampleData(input, 0)
              val timeUs = extractor.sampleTime
              if (size < 0 || timeUs > endUs) {
                dec.queueInputBuffer(
                  inIdx,
                  0,
                  0,
                  0,
                  MediaCodec.BUFFER_FLAG_END_OF_STREAM,
                )
                decoderInputDone = true
              } else {
                dec.queueInputBuffer(
                  inIdx,
                  0,
                  size,
                  (timeUs - startUs).coerceAtLeast(0L),
                  0,
                )
                extractor.advance()
              }
              progressed = true
            }
          }
        }

        // 2. Drain decoded PCM into chunks for the encoder.
        while (true) {
          val outIdx = dec.dequeueOutputBuffer(decInfo, 0)
          if (outIdx == MediaCodec.INFO_TRY_AGAIN_LATER) break
          if (outIdx == MediaCodec.INFO_OUTPUT_BUFFERS_CHANGED) continue
          if (outIdx == MediaCodec.INFO_OUTPUT_FORMAT_CHANGED) {
            progressed = true
            break
          }
          if (outIdx >= 0) {
            val eos = decInfo.flags and MediaCodec.BUFFER_FLAG_END_OF_STREAM != 0
            val pcm = dec.getOutputBuffer(outIdx)
            if (pcm != null && decInfo.size > 0) {
              producedPcm = true
              pcm.position(decInfo.offset)
              pcm.limit(decInfo.offset + decInfo.size)
              val data = pcmToEncoderBytes(pcm, decInfo.size, sourceChannels, downmix)
              if (data.isNotEmpty()) {
                pcmQueue.addLast(
                  PcmChunk(data, decInfo.presentationTimeUs.coerceAtLeast(0L)),
                )
              }
            }
            dec.releaseOutputBuffer(outIdx, false)
            progressed = true
            if (eos) {
              decoderDone = true
              break
            }
          }
        }
      }

      // 3. Feed queued PCM to the encoder. A large PCM buffer is split across
      // input buffers, with the PTS moved forward by the frames already sent.
      while (pcmQueue.isNotEmpty()) {
        val inIdx = enc.dequeueInputBuffer(0)
        if (inIdx < 0) break
        val buffer = enc.getInputBuffer(inIdx)
        if (buffer == null) {
          enc.queueInputBuffer(inIdx, 0, 0, 0, 0)
          break
        }
        val chunk = pcmQueue.peekFirst() ?: break
        buffer.clear()
        var count = minOf(chunk.data.size - chunk.offset, buffer.capacity())
        count -= count % frameBytes
        if (count <= 0) {
          enc.queueInputBuffer(inIdx, 0, 0, 0, 0)
          pcmQueue.removeFirst()
          continue
        }
        buffer.put(chunk.data, chunk.offset, count)
        val framesBefore = chunk.offset / frameBytes
        val ptsUs = chunk.ptsUs + framesBefore * 1_000_000L / sampleRate
        enc.queueInputBuffer(inIdx, 0, count, ptsUs.coerceAtLeast(0L), 0)
        chunk.offset += count
        if (chunk.offset >= chunk.data.size) pcmQueue.removeFirst()
        progressed = true
      }
      if (pcmQueue.isEmpty() && decoderDone && !encoderEosSent) {
        val inIdx = enc.dequeueInputBuffer(0)
        if (inIdx >= 0) {
          enc.queueInputBuffer(
            inIdx,
            0,
            0,
            0,
            MediaCodec.BUFFER_FLAG_END_OF_STREAM,
          )
          encoderEosSent = true
          progressed = true
        }
      }

      // 4. Drain the encoder. Wait for the muxer to start before writing the
      // first AAC sample; the callers start it after all tracks are added.
      while (true) {
        val outIdx = enc.dequeueOutputBuffer(encInfo, 0)
        if (outIdx == MediaCodec.INFO_TRY_AGAIN_LATER) break
        if (outIdx == MediaCodec.INFO_OUTPUT_BUFFERS_CHANGED) continue
        if (outIdx == MediaCodec.INFO_OUTPUT_FORMAT_CHANGED) {
          val added = synchronized(lock) {
            if (state.cancelled || state.muxerStarted) {
              false
            } else {
              if (!trackAdded) {
                state.audioTrack = muxer.addTrack(enc.outputFormat)
                trackAdded = true
                state.audioTrackReady = true
                lock.notifyAll()
              }
              true
            }
          }
          if (!added) return false
          progressed = true
          continue
        }
        if (outIdx >= 0) {
          val eos = encInfo.flags and MediaCodec.BUFFER_FLAG_END_OF_STREAM != 0
          val config =
            encInfo.flags and MediaCodec.BUFFER_FLAG_CODEC_CONFIG != 0
          val outBuffer = enc.getOutputBuffer(outIdx)
          if (outBuffer != null && encInfo.size > 0 && !config) {
            synchronized(lock) {
              var waited = 0
              while (
                !state.muxerStarted &&
                !state.cancelled &&
                waited < 30_000
              ) {
                try {
                  lock.wait(100)
                } catch (_: InterruptedException) {
                  break
                }
                waited += 100
              }
              if (state.muxerStarted && !state.cancelled && state.audioTrack >= 0) {
                val info = MediaCodec.BufferInfo().apply {
                  offset = encInfo.offset
                  size = encInfo.size
                  presentationTimeUs = encInfo.presentationTimeUs.coerceAtLeast(0L)
                  flags = 0
                }
                outBuffer.position(encInfo.offset)
                outBuffer.limit(encInfo.offset + encInfo.size)
                try {
                  muxer.writeSampleData(state.audioTrack, outBuffer, info)
                  wroteAacSample = true
                } catch (_: Exception) {
                  // Keep draining so the codecs can finish cleanly.
                }
              }
            }
          }
          enc.releaseOutputBuffer(outIdx, false)
          progressed = true
          if (eos) {
            encoderDone = true
            break
          }
        }
      }

      if (!encoderDone && !progressed) {
        try {
          Thread.sleep(1)
        } catch (_: InterruptedException) {
          return false
        }
      }
    }
    return canRetryWithFfmpeg()
  } catch (_: Exception) {
    return canRetryWithFfmpeg()
  } finally {
    try {
      decoder?.stop()
    } catch (_: Exception) {
    }
    try {
      encoder?.stop()
    } catch (_: Exception) {
    }
    try {
      ffmpeg?.close()
    } catch (_: Exception) {
    }
    try {
      decoder?.release()
    } catch (_: Exception) {
    }
    try {
      encoder?.release()
    } catch (_: Exception) {
    }
  }
}

private const val FFMPEG_INPUT_BUFFER_BYTES = 128 * 1024

private fun formatInt(format: MediaFormat, key: String, fallback: Int): Int {
  if (!format.containsKey(key)) return fallback
  return try {
    format.getInteger(key)
  } catch (_: Exception) {
    fallback
  }
}

/**
 * Returns 16-bit little-endian PCM ready for the AAC encoder. Surround tracks
 * are folded to stereo because some AAC encoders only accept mono or stereo.
 */
private fun pcmToEncoderBytes(
  pcm: ByteBuffer,
  size: Int,
  sourceChannels: Int,
  downmix: Boolean,
): ByteArray {
  val src = pcm.duplicate().order(ByteOrder.LITTLE_ENDIAN)
  src.position(pcm.position())
  src.limit(pcm.position() + size)

  if (!downmix) {
    val bytes = ByteArray(size)
    src.get(bytes)
    return bytes
  }

  val frameBytes = sourceChannels * 2
  val frames = size / frameBytes
  val out = ByteArray(frames * 4)
  val dst = ByteBuffer.wrap(out).order(ByteOrder.LITTLE_ENDIAN)
  val samples = FloatArray(sourceChannels)

  for (frame in 0 until frames) {
    for (channel in 0 until sourceChannels) {
      samples[channel] = src.short.toFloat() / 32768f
    }
    val center = samples[2] * 0.7071f
    var left = samples[0] + center
    var right = samples[1] + center
    when (sourceChannels) {
      3 -> {}
      4 -> {
        val back = samples[3] * 0.7071f
        left += back
        right += back
      }
      5 -> {
        left += samples[3] * 0.7071f
        right += samples[4] * 0.7071f
      }
      6 -> {
        val lfe = samples[3] * 0.5f
        left += lfe + samples[4] * 0.7071f
        right += lfe + samples[5] * 0.7071f
      }
      7 -> {
        val lfe = samples[3] * 0.5f
        val back = samples[4] * 0.5f
        left += lfe + back + samples[5] * 0.7071f
        right += lfe + back + samples[6] * 0.7071f
      }
      else -> {
        left +=
          samples[3] * 0.5f +
          samples[4] * 0.7071f +
          samples[6] * 0.7071f
        right +=
          samples[3] * 0.5f +
          samples[5] * 0.7071f +
          samples[7] * 0.7071f
        for (channel in 8 until sourceChannels) {
          left += samples[channel] * 0.5f
          right += samples[channel] * 0.5f
        }
      }
    }
    val outLeft = (left * 0.72f).coerceIn(-1f, 1f)
    val outRight = (right * 0.72f).coerceIn(-1f, 1f)
    dst.putShort((outLeft * 32767f).toInt().toShort())
    dst.putShort((outRight * 32767f).toInt().toShort())
  }
  return out
}
