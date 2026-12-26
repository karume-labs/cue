package expo.modules.clipexporter

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.PorterDuff
import android.graphics.PorterDuffColorFilter
import android.graphics.Typeface
import android.graphics.RectF
import android.media.MediaCodec
import android.media.MediaCodecInfo
import android.media.MediaExtractor
import android.media.MediaFormat
import android.media.MediaMuxer
import android.opengl.EGL14
import android.opengl.EGLConfig
import android.opengl.EGLContext
import android.opengl.EGLDisplay
import android.opengl.EGLExt
import android.opengl.EGLSurface
import android.opengl.GLES11Ext
import android.opengl.GLES20
import android.opengl.GLUtils
import android.os.Handler
import android.os.Looper
import android.view.Surface
import expo.modules.kotlin.exception.CodedException
import java.io.File
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.nio.FloatBuffer

/**
 * Re-encodes a clip with two logos burned into the picture: the Cue mark in
 * the bottom left and the Karume Labs mark in the bottom right. The video is
 * decoded to an OpenGL texture, drawn to the encoder surface with the logo
 * textures on top. The audio track is copied as it is when MP4 accepts it,
 * and re-encoded to AAC otherwise. Works for local files and for the local
 * HTTP stream the torrent daemon serves.
 */
internal class WatermarkTranscoder(
  private val context: Context,
  private val sourceUri: String,
  private val startMs: Long,
  private val endMs: Long,
  private val output: File,
  private val headers: Map<String, String>?,
) {
  private val startUs = startMs * 1000L
  private val endUs = endMs * 1000L
  private val muxerLock = Object()
  private val frameLock = Object()
  private var frameAvailable = false

  // Video pipeline state, filled by setup and closed by release.
  private var display: EGLDisplay = EGL14.EGL_NO_DISPLAY
  private var eglContext: EGLContext = EGL14.EGL_NO_CONTEXT
  private var eglSurface: EGLSurface = EGL14.EGL_NO_SURFACE
  private var encoder: MediaCodec? = null
  private var decoder: MediaCodec? = null
  private var decoderSurface: Surface? = null
  private var surfaceTexture: android.graphics.SurfaceTexture? = null
  private var muxer: MediaMuxer? = null
  private var videoTrack = -1
  private var audioExtractor: MediaExtractor? = null
  private val audioState = AacTranscodeState()
  private var audioThread: Thread? = null

  private var oesProgram = 0
  private var texProgram = 0
  private var oesMatrixLoc = 0
  private var oesSamplerLoc = 0
  private var texSamplerLoc = 0
  private var oesPosLoc = 0
  private var oesTexLoc = 0
  private var texPosLoc = 0
  private var texTexLoc = 0
  private var oesTexId = 0
  private var cueTexId = 0
  private var karumeTexId = 0
  private var siteTexId = 0

  private var outW = 0
  private var outH = 0
  private var cueRect = FloatArray(4)
  private var karumeRect = FloatArray(4)
  private var siteRect = FloatArray(4)
  private var cueBitmap: Bitmap? = null
  private var karumeBitmap: Bitmap? = null
  private var siteBitmap: Bitmap? = null

  private val stMatrix = FloatArray(16)
  private val quadPositions: FloatBuffer = floatBuffer(
    -1f, -1f,
    1f, -1f,
    -1f, 1f,
    1f, 1f,
  )
  private val quadTexCoords: FloatBuffer = floatBuffer(
    0f, 0f,
    1f, 0f,
    0f, 1f,
    1f, 1f,
  )
  private val wmPositions: FloatBuffer = emptyFloatBuffer(8)
  private val wmTexCoords: FloatBuffer = floatBuffer(
    0f, 1f,
    1f, 1f,
    0f, 0f,
    1f, 0f,
  )

  fun run() {
    if (endMs <= startMs) {
      throw CodedException("The end mark must come after the start mark")
    }
    val extractor = MediaExtractor()
    try {
      openExtractor(extractor, sourceUri, headers)
      val videoTrackIndex = findTrack(extractor, "video/")
      if (videoTrackIndex < 0) throw CodedException("This video has no track to copy")
      extractor.selectTrack(videoTrackIndex)
      val videoFormat = extractor.getTrackFormat(videoTrackIndex)
      val mime = videoFormat.getString(MediaFormat.KEY_MIME)
        ?: throw CodedException("This video has no video format")
      val srcW = videoFormat.getInteger(MediaFormat.KEY_WIDTH)
      val srcH = videoFormat.getInteger(MediaFormat.KEY_HEIGHT)
      outW = srcW and 1.inv()
      outH = srcH and 1.inv()
      val rotation = if (videoFormat.containsKey(MediaFormat.KEY_ROTATION)) {
        videoFormat.getInteger(MediaFormat.KEY_ROTATION)
      } else {
        0
      }

      val bitrate = (if (videoFormat.containsKey(MediaFormat.KEY_BIT_RATE)) {
        videoFormat.getInteger(MediaFormat.KEY_BIT_RATE)
      } else {
        outW * outH * 5
      }).coerceIn(2_000_000, 16_000_000)
      val frameRate = (if (videoFormat.containsKey(MediaFormat.KEY_FRAME_RATE)) {
        videoFormat.getInteger(MediaFormat.KEY_FRAME_RATE)
      } else {
        30
      }).coerceIn(15, 60)

      loadWatermarks(rotation)

      val encoderFormat = MediaFormat.createVideoFormat("video/avc", outW, outH)
      encoderFormat.setInteger(
        MediaFormat.KEY_COLOR_FORMAT,
        MediaCodecInfo.CodecCapabilities.COLOR_FormatSurface,
      )
      encoderFormat.setInteger(MediaFormat.KEY_BIT_RATE, bitrate)
      encoderFormat.setInteger(MediaFormat.KEY_FRAME_RATE, frameRate)
      encoderFormat.setInteger(MediaFormat.KEY_I_FRAME_INTERVAL, 1)
      val enc = MediaCodec.createEncoderByType("video/avc")
      encoder = enc
      enc.configure(encoderFormat, null, null, MediaCodec.CONFIGURE_FLAG_ENCODE)
      val inputSurface = enc.createInputSurface()

      setupEgl(inputSurface)
      setupGl()

      val dec = MediaCodec.createDecoderByType(mime)
      decoder = dec
      dec.configure(videoFormat, decoderSurface, null, 0)

      // Audio: copy when MP4 accepts the codec, otherwise re-encode to AAC.
      val mux = MediaMuxer(output.absolutePath, MediaMuxer.OutputFormat.MUXER_OUTPUT_MPEG_4)
      muxer = mux
      if (rotation != 0) mux.setOrientationHint(rotation)
      var audioTrack = -1
      var audioTranscoder: Thread? = null
      val audioEx = MediaExtractor()
      audioExtractor = audioEx
      try {
        openExtractor(audioEx, sourceUri, headers)
        val audioIndex = findTrack(audioEx, "audio/")
        if (audioIndex >= 0) {
          val audioFormat = audioEx.getTrackFormat(audioIndex)
          val audioMime = audioFormat.getString(MediaFormat.KEY_MIME)
          if (isMuxableAudioMime(audioMime)) {
            audioEx.selectTrack(audioIndex)
            audioTrack = mux.addTrack(audioFormat)
            audioState.audioTrack = audioTrack
            audioState.audioTrackReady = true
          } else if (audioMime != null) {
            audioEx.selectTrack(audioIndex)
            audioState.audioTrackReady = false
            audioTranscoder = Thread {
              transcodeAudioToAac(
                extractor = audioEx,
                sourceFormat = audioFormat,
                sourceMime = audioMime,
                startUs = startUs,
                endUs = endUs,
                muxer = mux,
                lock = muxerLock,
                state = audioState,
              )
            }
          }
        }
      } catch (_: Exception) {
        // A clip without audio still saves.
        audioState.audioTrackReady = true
      }

      enc.start()
      dec.start()
      extractor.seekTo(startUs, MediaExtractor.SEEK_TO_PREVIOUS_SYNC)

      val audioWorker = if (audioTrack >= 0) {
        Thread { copyAudio(audioEx, audioTrack) }.also { it.start() }
      } else {
        audioTranscoder?.also { it.start() }
      }
      audioThread = audioWorker

      var failure: Exception? = null
      try {
        transcodeVideo(extractor)
      } catch (error: Exception) {
        failure = error
      }
      if (failure != null) {
        cancelAudio()
        audioWorker?.join(2_000)
      } else {
        audioWorker?.join(30_000)
        if (audioWorker?.isAlive == true) {
          cancelAudio()
          audioWorker?.join(2_000)
        }
      }
      if (failure != null) throw failure
      synchronized(muxerLock) {
        if (videoTrack >= 0) {
          try {
            mux.stop()
          } catch (_: Exception) {
          }
        }
      }
    } finally {
      release(extractor)
    }
  }

  private fun transcodeVideo(extractor: MediaExtractor) {
    val dec = decoder ?: throw CodedException("No decoder")
    val enc = encoder ?: throw CodedException("No encoder")
    val mux = muxer ?: throw CodedException("No muxer")
    val decInfo = MediaCodec.BufferInfo()
    val encInfo = MediaCodec.BufferInfo()
    var decoderInputDone = false
    var decoderDone = false
    var encoderDone = false
    var encoderEosSent = false
    var framesRendered = 0
    var lastProgressAt = System.currentTimeMillis()

    while (!encoderDone) {
      if (System.currentTimeMillis() - lastProgressAt > 90_000) {
        throw CodedException("The clip took too long to save")
      }

      // 1. Feed compressed samples to the decoder until the end mark.
      if (!decoderInputDone) {
        val inIdx = dec.dequeueInputBuffer(20_000)
        if (inIdx >= 0) {
          val buffer = dec.getInputBuffer(inIdx)
          if (buffer == null) {
            dec.queueInputBuffer(inIdx, 0, 0, 0, 0)
          } else {
            val sampleSize = extractor.readSampleData(buffer, 0)
            val sampleTime = extractor.sampleTime
            if (sampleSize < 0 || sampleTime > endUs) {
              dec.queueInputBuffer(
                inIdx,
                0,
                0,
                0,
                MediaCodec.BUFFER_FLAG_END_OF_STREAM,
              )
              decoderInputDone = true
            } else {
              dec.queueInputBuffer(inIdx, 0, sampleSize, sampleTime, 0)
              extractor.advance()
              lastProgressAt = System.currentTimeMillis()
            }
          }
        }
      }

      // 2. Pull decoded frames. Frames before the start mark are dropped;
      // frames inside the range are drawn with the logos.
      while (true) {
        val outIdx = dec.dequeueOutputBuffer(decInfo, 0)
        if (outIdx == MediaCodec.INFO_TRY_AGAIN_LATER) break
        if (outIdx == MediaCodec.INFO_OUTPUT_FORMAT_CHANGED) break
        if (outIdx == MediaCodec.INFO_OUTPUT_BUFFERS_CHANGED) continue
        if (outIdx >= 0) {
          val ptsUs = decInfo.presentationTimeUs
          val eos = decInfo.flags and MediaCodec.BUFFER_FLAG_END_OF_STREAM != 0
          val shouldRender = decInfo.size != 0 && ptsUs >= startUs && ptsUs <= endUs
          dec.releaseOutputBuffer(outIdx, shouldRender)
          if (shouldRender) {
            if (waitForFrame()) {
              renderFrame(ptsUs)
              framesRendered++
              lastProgressAt = System.currentTimeMillis()
            }
            if (eos) decoderDone = true
            // Hand the frame to the encoder, then drain it before the next
            // frame so a full encoder input never blocks the swap.
            break
          }
          if (eos) {
            decoderDone = true
            break
          }
        }
      }

      if (decoderDone && !encoderEosSent) {
        enc.signalEndOfInputStream()
        encoderEosSent = true
      }

      // 3. Drain the encoder into the muxer.
      while (true) {
        val encIdx = enc.dequeueOutputBuffer(encInfo, 0)
        if (encIdx == MediaCodec.INFO_TRY_AGAIN_LATER) break
        if (encIdx == MediaCodec.INFO_OUTPUT_FORMAT_CHANGED) {
          synchronized(muxerLock) {
            if (!audioState.muxerStarted) {
              videoTrack = mux.addTrack(enc.outputFormat)
              if (!audioState.audioTrackReady) {
                waitForAudioTrackLocked()
              }
              mux.start()
              audioState.muxerStarted = true
              muxerLock.notifyAll()
            }
          }
          continue
        }
        if (encIdx >= 0) {
          val outBuffer = enc.getOutputBuffer(encIdx)
          if (
            outBuffer != null &&
            encInfo.size != 0 &&
            encInfo.flags and MediaCodec.BUFFER_FLAG_CODEC_CONFIG == 0 &&
            audioState.muxerStarted
          ) {
            outBuffer.position(encInfo.offset)
            outBuffer.limit(encInfo.offset + encInfo.size)
            synchronized(muxerLock) {
              if (videoTrack >= 0) mux.writeSampleData(videoTrack, outBuffer, encInfo)
            }
          }
          val eos = encInfo.flags and MediaCodec.BUFFER_FLAG_END_OF_STREAM != 0
          enc.releaseOutputBuffer(encIdx, false)
          lastProgressAt = System.currentTimeMillis()
          if (eos) {
            encoderDone = true
            break
          }
        }
      }

      if (!decoderDone || !encoderDone) {
        try {
          Thread.sleep(1)
        } catch (_: InterruptedException) {
        }
      }
    }
    if (!audioState.muxerStarted || framesRendered == 0) {
      throw CodedException("No frame in this clip could be drawn")
    }
  }

  private fun copyAudio(extractor: MediaExtractor, track: Int) {
    val mux = muxer ?: return
    val buffer = ByteBuffer.allocateDirect(512 * 1024)
    val info = MediaCodec.BufferInfo()
    try {
      extractor.seekTo(startUs, MediaExtractor.SEEK_TO_PREVIOUS_SYNC)
      while (true) {
        val size = extractor.readSampleData(buffer, 0)
        if (size < 0) break
        val timeUs = extractor.sampleTime
        if (timeUs > endUs) break
        if (timeUs >= startUs) {
          info.offset = 0
          info.size = size
          info.presentationTimeUs = timeUs - startUs
          info.flags = extractor.sampleFlags
          synchronized(muxerLock) {
            // Wait until the encoder has added the video track and started
            // the muxer, so no audio is dropped or written too early.
            var waited = 0
            while (
              !audioState.muxerStarted &&
              !audioState.cancelled &&
              waited < 60_000
            ) {
              try {
                muxerLock.wait(100)
              } catch (_: InterruptedException) {
                return
              }
              waited += 100
            }
            if (audioState.muxerStarted && !audioState.cancelled) {
              try {
                mux.writeSampleData(track, buffer, info)
              } catch (_: Exception) {
              }
            }
          }
        }
        extractor.advance()
      }
    } catch (_: Exception) {
      // Audio copy is best effort; the video still saves.
    }
  }

  // --- Watermark bitmaps -------------------------------------------------

  private fun loadWatermarks(rotation: Int) {
    val cue = decodeAsset("watermark_cue.png")
    val karume = decodeAsset("watermark_karume.png")
    // The Karume Labs mark sits straight on the picture in the primary tint,
    // with no tile behind it.
    val tintedKarume = tintBitmap(karume, Color.parseColor("#A78BFA"))
    karume.recycle()
    val site = renderSiteText()
    // Stored frames are rotated by the player, so the logo must be turned
    // the other way to look upright in the played video.
    val turn = ((360 - rotation) % 360)
    cueBitmap = rotateBitmap(cue, turn)
    karumeBitmap = rotateBitmap(tintedKarume, turn, recycleSource = true)

    val h = outH.toFloat() * 0.085f
    val margin = outH.toFloat() * 0.045f
    val bottom = outH.toFloat() - margin - h
    // Rotation swaps which stored corner becomes the bottom corner on screen.
    cueRect = when (rotation) {
      90 -> floatArrayOf(outW - margin - h, bottom, h, h)
      270 -> floatArrayOf(margin, margin, h, h)
      else -> floatArrayOf(margin, bottom, h, h)
    }
    karumeRect = when (rotation) {
      90 -> floatArrayOf(outW - margin - h, margin, h, h)
      270 -> floatArrayOf(margin, bottom, h, h)
      else -> floatArrayOf(outW - margin - h, bottom, h, h)
    }

    // The site address sits in the middle of the picture. Its width follows
    // the edge the viewer sees as width, and the bitmap is turned the same
    // way as the logos so the words stay upright on screen.
    val displayW = if (rotation == 90 || rotation == 270) outH.toFloat() else outW.toFloat()
    val aspect = site.height.toFloat() / site.width.toFloat()
    val shownW = displayW * 0.55f
    val shownH = shownW * aspect
    val rectW = if (rotation == 90 || rotation == 270) shownH else shownW
    val rectH = if (rotation == 90 || rotation == 270) shownW else shownH
    siteBitmap = rotateBitmap(site, turn, recycleSource = true)
    siteRect = floatArrayOf(
      (outW.toFloat() - rectW) / 2f,
      (outH.toFloat() - rectH) / 2f,
      rectW,
      rectH,
    )
  }

  private fun decodeAsset(name: String): Bitmap {
    return context.assets.open(name).use { stream ->
      BitmapFactory.decodeStream(stream)
        ?: throw CodedException("Missing logo $name")
    }
  }

  private fun tintBitmap(source: Bitmap, color: Int): Bitmap {
    val tinted = Bitmap.createBitmap(
      source.width,
      source.height,
      Bitmap.Config.ARGB_8888,
    )
    val canvas = Canvas(tinted)
    val paint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG)
    paint.colorFilter = PorterDuffColorFilter(color, PorterDuff.Mode.SRC_IN)
    canvas.drawBitmap(source, 0f, 0f, paint)
    return tinted
  }

  private fun renderSiteText(): Bitmap {
    val text = "https://cue.karume.one"
    val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      textSize = 64f
      color = Color.argb(205, 255, 255, 255)
      textAlign = Paint.Align.CENTER
      typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
      setShadowLayer(8f, 0f, 3f, Color.argb(190, 0, 0, 0))
    }
    val bounds = android.graphics.Rect()
    paint.getTextBounds(text, 0, text.length, bounds)
    val pad = 16
    val width = bounds.width() + pad * 2
    val height = bounds.height() + pad * 2
    val bitmap = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(bitmap)
    canvas.drawText(text, width / 2f, pad - bounds.top.toFloat(), paint)
    return bitmap
  }

  private fun rotateBitmap(
    source: Bitmap,
    degrees: Int,
    recycleSource: Boolean = true,
  ): Bitmap {
    if (degrees % 360 == 0) return source
    val matrix = Matrix()
    matrix.postRotate(degrees.toFloat())
    val turned = Bitmap.createBitmap(
      source,
      0,
      0,
      source.width,
      source.height,
      matrix,
      true,
    )
    if (turned !== source && recycleSource) source.recycle()
    return turned
  }

  // --- EGL / OpenGL ------------------------------------------------------

  private fun setupEgl(encoderSurface: Surface) {
    display = EGL14.eglGetDisplay(EGL14.EGL_DEFAULT_DISPLAY)
    val version = IntArray(2)
    if (!EGL14.eglInitialize(display, version, 0, version, 1)) {
      throw CodedException("No graphics display for the clip")
    }
    val attribs = intArrayOf(
      EGL14.EGL_RED_SIZE, 8,
      EGL14.EGL_GREEN_SIZE, 8,
      EGL14.EGL_BLUE_SIZE, 8,
      EGL14.EGL_RENDERABLE_TYPE, EGL14.EGL_OPENGL_ES2_BIT,
      EGL14.EGL_SURFACE_TYPE, EGL14.EGL_WINDOW_BIT,
      0x3142, 1, // EGL_RECORDABLE_ANDROID
      EGL14.EGL_NONE,
    )
    val configs = arrayOfNulls<EGLConfig>(1)
    val count = IntArray(1)
    EGL14.eglChooseConfig(display, attribs, 0, configs, 0, 1, count, 0)
    val config = configs[0] ?: throw CodedException("No graphics config for the clip")
    eglContext = EGL14.eglCreateContext(
      display,
      config,
      EGL14.EGL_NO_CONTEXT,
      intArrayOf(EGL14.EGL_CONTEXT_CLIENT_VERSION, 2, EGL14.EGL_NONE),
      0,
    )
    if (eglContext == EGL14.EGL_NO_CONTEXT) {
      throw CodedException("No graphics context for the clip")
    }
    eglSurface = EGL14.eglCreateWindowSurface(
      display,
      config,
      encoderSurface,
      intArrayOf(EGL14.EGL_NONE),
      0,
    )
    if (eglSurface == EGL14.EGL_NO_SURFACE) {
      throw CodedException("No graphics surface for the clip")
    }
    if (!EGL14.eglMakeCurrent(display, eglSurface, eglSurface, eglContext)) {
      throw CodedException("Could not start graphics for the clip")
    }
  }

  private fun setupGl() {
    oesProgram = buildProgram(OES_VERTEX_SHADER, OES_FRAGMENT_SHADER)
    texProgram = buildProgram(TEX_VERTEX_SHADER, TEX_FRAGMENT_SHADER)
    oesPosLoc = GLES20.glGetAttribLocation(oesProgram, "aPos")
    oesTexLoc = GLES20.glGetAttribLocation(oesProgram, "aTex")
    oesMatrixLoc = GLES20.glGetUniformLocation(oesProgram, "uTexMatrix")
    oesSamplerLoc = GLES20.glGetUniformLocation(oesProgram, "sTex")
    texPosLoc = GLES20.glGetAttribLocation(texProgram, "aPos")
    texTexLoc = GLES20.glGetAttribLocation(texProgram, "aTex")
    texSamplerLoc = GLES20.glGetUniformLocation(texProgram, "sTex")

    oesTexId = createTexture(GLES11Ext.GL_TEXTURE_EXTERNAL_OES)
    val texture = android.graphics.SurfaceTexture(oesTexId)
    texture.setDefaultBufferSize(outW, outH)
    texture.setOnFrameAvailableListener(
      {
        synchronized(frameLock) {
          frameAvailable = true
          frameLock.notifyAll()
        }
      },
      Handler(Looper.getMainLooper()),
    )
    surfaceTexture = texture
    decoderSurface = Surface(texture)

    cueTexId = createBitmapTexture(cueBitmap ?: throw CodedException("No Cue logo"))
    karumeTexId = createBitmapTexture(karumeBitmap ?: throw CodedException("No Karume logo"))
    siteTexId = createBitmapTexture(siteBitmap ?: throw CodedException("No site mark"))
  }

  private fun createTexture(target: Int): Int {
    val ids = IntArray(1)
    GLES20.glGenTextures(1, ids, 0)
    val id = ids[0]
    GLES20.glBindTexture(target, id)
    GLES20.glTexParameteri(target, GLES20.GL_TEXTURE_MIN_FILTER, GLES20.GL_LINEAR)
    GLES20.glTexParameteri(target, GLES20.GL_TEXTURE_MAG_FILTER, GLES20.GL_LINEAR)
    GLES20.glTexParameteri(target, GLES20.GL_TEXTURE_WRAP_S, GLES20.GL_CLAMP_TO_EDGE)
    GLES20.glTexParameteri(target, GLES20.GL_TEXTURE_WRAP_T, GLES20.GL_CLAMP_TO_EDGE)
    return id
  }

  private fun createBitmapTexture(bitmap: Bitmap): Int {
    val id = createTexture(GLES20.GL_TEXTURE_2D)
    GLUtils.texImage2D(GLES20.GL_TEXTURE_2D, 0, bitmap, 0)
    GLES20.glBindTexture(GLES20.GL_TEXTURE_2D, 0)
    return id
  }

  private fun buildProgram(vertexSource: String, fragmentSource: String): Int {
    val vertex = compileShader(GLES20.GL_VERTEX_SHADER, vertexSource)
    val fragment = compileShader(GLES20.GL_FRAGMENT_SHADER, fragmentSource)
    val program = GLES20.glCreateProgram()
    GLES20.glAttachShader(program, vertex)
    GLES20.glAttachShader(program, fragment)
    GLES20.glLinkProgram(program)
    val status = IntArray(1)
    GLES20.glGetProgramiv(program, GLES20.GL_LINK_STATUS, status, 0)
    if (status[0] == 0) {
      val log = GLES20.glGetProgramInfoLog(program)
      GLES20.glDeleteProgram(program)
      throw CodedException("Could not build the clip graphics: $log")
    }
    GLES20.glDeleteShader(vertex)
    GLES20.glDeleteShader(fragment)
    return program
  }

  private fun compileShader(type: Int, source: String): Int {
    val shader = GLES20.glCreateShader(type)
    GLES20.glShaderSource(shader, source)
    GLES20.glCompileShader(shader)
    val status = IntArray(1)
    GLES20.glGetShaderiv(shader, GLES20.GL_COMPILE_STATUS, status, 0)
    if (status[0] == 0) {
      val log = GLES20.glGetShaderInfoLog(shader)
      GLES20.glDeleteShader(shader)
      throw CodedException("Could not build the clip graphics: $log")
    }
    return shader
  }

  private fun waitForFrame(): Boolean {
    synchronized(frameLock) {
      var waited = 0
      while (!frameAvailable && waited < 4_000) {
        try {
          frameLock.wait(100)
        } catch (_: InterruptedException) {
        }
        waited += 100
      }
      if (!frameAvailable) return false
      frameAvailable = false
      return true
    }
  }

  private fun renderFrame(ptsUs: Long) {
    val texture = surfaceTexture ?: return
    texture.updateTexImage()
    texture.getTransformMatrix(stMatrix)

    GLES20.glViewport(0, 0, outW, outH)
    GLES20.glClearColor(0f, 0f, 0f, 1f)
    GLES20.glClear(GLES20.GL_COLOR_BUFFER_BIT)

    // The decoded frame.
    GLES20.glUseProgram(oesProgram)
    GLES20.glActiveTexture(GLES20.GL_TEXTURE0)
    GLES20.glBindTexture(GLES11Ext.GL_TEXTURE_EXTERNAL_OES, oesTexId)
    GLES20.glUniform1i(oesSamplerLoc, 0)
    GLES20.glUniformMatrix4fv(oesMatrixLoc, 1, false, stMatrix, 0)
    drawQuad(oesPosLoc, oesTexLoc, quadPositions, quadTexCoords)

    // The two logos, with alpha blending.
    GLES20.glEnable(GLES20.GL_BLEND)
    GLES20.glBlendFunc(GLES20.GL_SRC_ALPHA, GLES20.GL_ONE_MINUS_SRC_ALPHA)
    GLES20.glUseProgram(texProgram)
    GLES20.glUniform1i(texSamplerLoc, 0)

    drawWatermark(cueTexId, cueRect)
    drawWatermark(karumeTexId, karumeRect)
    drawWatermark(siteTexId, siteRect)

    GLES20.glDisable(GLES20.GL_BLEND)
    GLES20.glUseProgram(0)

    val timeNs = (ptsUs - startUs) * 1000L
    EGLExt.eglPresentationTimeANDROID(display, eglSurface, timeNs.coerceAtLeast(0L))
    EGL14.eglSwapBuffers(display, eglSurface)
  }

  private fun drawWatermark(textureId: Int, rect: FloatArray) {
    val x = rect[0]
    val y = rect[1]
    val w = rect[2]
    val h = rect[3]
    val left = (x / outW) * 2f - 1f
    val right = ((x + w) / outW) * 2f - 1f
    val top = 1f - (y / outH) * 2f
    val bottom = 1f - ((y + h) / outH) * 2f
    wmPositions.position(0)
    wmPositions.put(left)
    wmPositions.put(bottom)
    wmPositions.put(right)
    wmPositions.put(bottom)
    wmPositions.put(left)
    wmPositions.put(top)
    wmPositions.put(right)
    wmPositions.put(top)
    wmPositions.position(0)
    GLES20.glActiveTexture(GLES20.GL_TEXTURE0)
    GLES20.glBindTexture(GLES20.GL_TEXTURE_2D, textureId)
    drawQuad(texPosLoc, texTexLoc, wmPositions, wmTexCoords)
  }

  private fun drawQuad(
    posLoc: Int,
    texLoc: Int,
    positions: FloatBuffer,
    texCoords: FloatBuffer,
  ) {
    positions.position(0)
    GLES20.glVertexAttribPointer(posLoc, 2, GLES20.GL_FLOAT, false, 0, positions)
    GLES20.glEnableVertexAttribArray(posLoc)
    texCoords.position(0)
    GLES20.glVertexAttribPointer(texLoc, 2, GLES20.GL_FLOAT, false, 0, texCoords)
    GLES20.glEnableVertexAttribArray(texLoc)
    GLES20.glDrawArrays(GLES20.GL_TRIANGLE_STRIP, 0, 4)
    GLES20.glDisableVertexAttribArray(posLoc)
    GLES20.glDisableVertexAttribArray(texLoc)
  }

  // --- Cleanup -----------------------------------------------------------

  private fun cancelAudio() {
    synchronized(muxerLock) {
      audioState.cancelled = true
      muxerLock.notifyAll()
    }
  }

  // Called with muxerLock held. The lock is released by wait(), so the audio
  // thread can add its AAC track and wake the video thread.
  private fun waitForAudioTrackLocked() {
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

  private fun release(extractor: MediaExtractor) {
    cancelAudio()
    try {
      audioThread?.join(2_000)
    } catch (_: InterruptedException) {
    }
    try {
      decoder?.stop()
    } catch (_: Exception) {
    }
    try {
      encoder?.stop()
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
    try {
      surfaceTexture?.release()
    } catch (_: Exception) {
    }
    try {
      decoderSurface?.release()
    } catch (_: Exception) {
    }
    try {
      muxer?.release()
    } catch (_: Exception) {
    }
    try {
      audioExtractor?.release()
    } catch (_: Exception) {
    }
    try {
      extractor.release()
    } catch (_: Exception) {
    }
    if (display != EGL14.EGL_NO_DISPLAY) {
      EGL14.eglMakeCurrent(
        display,
        EGL14.EGL_NO_SURFACE,
        EGL14.EGL_NO_SURFACE,
        EGL14.EGL_NO_CONTEXT,
      )
      if (eglSurface != EGL14.EGL_NO_SURFACE) EGL14.eglDestroySurface(display, eglSurface)
      if (eglContext != EGL14.EGL_NO_CONTEXT) EGL14.eglDestroyContext(display, eglContext)
      EGL14.eglTerminate(display)
    }
    try {
      cueBitmap?.recycle()
    } catch (_: Exception) {
    }
    try {
      karumeBitmap?.recycle()
    } catch (_: Exception) {
    }
    try {
      siteBitmap?.recycle()
    } catch (_: Exception) {
    }
  }

  private fun openExtractor(
    extractor: MediaExtractor,
    uri: String,
    headers: Map<String, String>?,
  ) {
    if (uri.startsWith("http")) {
      extractor.setDataSource(uri, headers ?: emptyMap())
    } else {
      extractor.setDataSource(uri.removePrefix("file://"))
    }
  }

  private fun findTrack(extractor: MediaExtractor, prefix: String): Int {
    for (index in 0 until extractor.trackCount) {
      val mime = extractor.getTrackFormat(index).getString(MediaFormat.KEY_MIME)
      if (mime != null && mime.startsWith(prefix)) return index
    }
    return -1
  }

  companion object {
    private fun floatBuffer(vararg values: Float): FloatBuffer =
      ByteBuffer.allocateDirect(values.size * 4)
        .order(ByteOrder.nativeOrder())
        .asFloatBuffer()
        .apply {
          put(values)
          position(0)
        }

    private fun emptyFloatBuffer(count: Int): FloatBuffer =
      ByteBuffer.allocateDirect(count * 4)
        .order(ByteOrder.nativeOrder())
        .asFloatBuffer()

    private const val OES_VERTEX_SHADER = """
      attribute vec4 aPos;
      attribute vec4 aTex;
      uniform mat4 uTexMatrix;
      varying vec2 vTex;
      void main() {
        gl_Position = aPos;
        vTex = (uTexMatrix * aTex).xy;
      }
    """

    private const val OES_FRAGMENT_SHADER = """
      #extension GL_OES_EGL_image_external : require
      precision mediump float;
      varying vec2 vTex;
      uniform samplerExternalOES sTex;
      void main() {
        gl_FragColor = texture2D(sTex, vTex);
      }
    """

    private const val TEX_VERTEX_SHADER = """
      attribute vec4 aPos;
      attribute vec4 aTex;
      varying vec2 vTex;
      void main() {
        gl_Position = aPos;
        vTex = aTex.xy;
      }
    """

    private const val TEX_FRAGMENT_SHADER = """
      precision mediump float;
      varying vec2 vTex;
      uniform sampler2D sTex;
      void main() {
        gl_FragColor = texture2D(sTex, vTex);
      }
    """
  }
}
