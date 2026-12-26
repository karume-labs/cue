# NextLib's FFmpeg audio decoder is called from native code by class and
# method name. Keep it when release builds shrink and obfuscate the app.
-keep class io.github.anilbeesetti.nextlib.media3ext.ffdecoder.FfmpegAudioDecoder {
    *;
}
-keepclasseswithmembernames class * {
    native <methods>;
}
