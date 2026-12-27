import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { CastContext } from "react-native-google-cast";
import Video, {
  type OnPictureInPictureStatusChangedData,
} from "react-native-video";
import OutlineProgress from "@/components/ui/outline-progress";
import { Text } from "@/components/ui/text";
import { setPlaybackActive } from "@/features/credits/activity";
import {
  clearBadSource,
  markBadSource,
} from "@/features/media/services/pickSource/badSources";
import { markPreviousEpisodesWatched } from "@/features/media/services/pickSource/markPreviousWatched";
import ScreenTip from "@/features/onboarding/components/ScreenTip";
import CastBackdrop from "@/features/player/components/CastBackdrop";
import CastDeviceSheet from "@/features/player/components/CastDeviceSheet";
import CastOverlay from "@/features/player/components/CastOverlay";
import ClipSheet from "@/features/player/components/ClipSheet";
import EpisodesSheet from "@/features/player/components/EpisodesSheet";
import GestureHud from "@/features/player/components/GestureHud";
import GestureLayer from "@/features/player/components/GestureLayer";
import { PausedCredit } from "@/features/player/components/PausedCredit";
import PhotoSheet from "@/features/player/components/PhotoSheet";
import PlayerControls from "@/features/player/components/PlayerControls";
import PlayerSpinnerOverlay from "@/features/player/components/PlayerSpinnerOverlay";
import PlayerUnavailable from "@/features/player/components/PlayerUnavailable";
import RecordingPill from "@/features/player/components/RecordingPill";
import SubtitleOverlay from "@/features/player/components/SubtitleOverlay";
import SubtitleSheet from "@/features/player/components/SubtitleSheet";
import UpNextCard from "@/features/player/components/UpNextCard";
import { useControlsVisibility } from "@/features/player/hooks/useControlsVisibility";
import { useGestureHud } from "@/features/player/hooks/useGestureHud";
import { usePlaybackSession } from "@/features/player/hooks/usePlaybackSession";
import { usePlaybackState } from "@/features/player/hooks/usePlaybackState";
import { usePlayerCast } from "@/features/player/hooks/usePlayerCast";
import { usePlayerMedia } from "@/features/player/hooks/usePlayerMedia";
import { usePlayerRoute } from "@/features/player/hooks/usePlayerRoute";
import { useSeekGestures } from "@/features/player/hooks/useSeekGestures";
import { useStallDetector } from "@/features/player/hooks/useStallDetector";
import { useSubtitleSession } from "@/features/player/hooks/useSubtitleSession";
import { useUpNext } from "@/features/player/hooks/useUpNext";
import { buildTimelineMarks } from "@/features/player/lib/timelineMarks";
import {
  endPlaybackActivity,
  isLiveActivitySupported,
  startPlaybackActivity,
  updatePlaybackActivity,
} from "@/features/player/liveActivity";
import { ConfirmSheet } from "@/features/shared/components/ConfirmSheet";
import { MessageSheet } from "@/features/shared/components/MessageSheet";
import { useAppStore } from "@/features/shared/store/useAppStore";
import { formatTime } from "@/lib/format";
import { useTimedNotice } from "@/lib/hooks/useTimedNotice";
import { useThemeColors } from "@/lib/useThemeColors";
import {
  castSeek,
  castSetMuted,
  castSetSubtitles,
  castSetVolume,
} from "@/services/CastService";
import {
  exportClip,
  exportPhoto,
  type PhotoSubtitleOptions,
} from "@/services/clips/ClipService";
import { pickFrame } from "@/services/media/framePicker";
import { useClipsStore } from "@/stores/clipsStore";
import TorrentDaemon from "~/modules/torrent-daemon";

const PlayerDetailScreen = () => {
  const route = usePlayerRoute();
  // Hide the player UI until the window is landscape, so the spinner never
  // shows in portrait during the turn. The timeout is a fallback for a device
  // that cannot rotate: the player still opens in portrait after a short wait.
  // The Video layer stays mounted behind the black screen so PiP can start
  // during the wait.
  const { width, height } = useWindowDimensions();
  const isLandscape = width > height;
  const [orientationReady, setOrientationReady] = useState(isLandscape);
  useEffect(() => {
    if (orientationReady || isLandscape) {
      setOrientationReady(true);
      return;
    }
    const timer = setTimeout(() => setOrientationReady(true), 900);
    return () => clearTimeout(timer);
  }, [isLandscape, orientationReady]);
  const colors = useThemeColors();
  const media = usePlayerMedia({
    mediaType: route.mediaType,
    tmdbId: route.tmdbId,
    isLocal: route.isLocal,
    isDirect: route.isDirect,
    mediaId: route.mediaId,
    downloadId: route.downloadId,
    activeSeason: route.activeSeason,
  });
  const state = usePlaybackState(route.savedCurrentTime, route.forceResume);
  const controls = useControlsVisibility();
  const hud = useGestureHud();
  // A short line under the controls: where a brightness swipe needs its
  // permission, a clip that saved, the picture mode a pinch just set. A line,
  // not a system screen or a dialog: nothing may interrupt the film.
  const playerNote = useTimedNotice(4000);
  // Fit/fill is a global player setting: the last choice is saved and used by
  // every video from then on.
  const playerFit = useAppStore((st) => st.settings.playerFit ?? "fit");
  const updateSettings = useAppStore((st) => st.updateSettings);

  // D2: one key per stream. A new key makes a new player, so the next file in
  // a pack never reuses the old, ended instance.
  const videoKey = `${route.hash ?? route.mode ?? "src"}:${route.activeFileIndex ?? "auto"}:${state.videoSource ?? ""}`;
  useEffect(() => {}, []);

  // A dead source stays on the buffering spinner forever when the tracker has
  // no peer for it. A slow but healthy source is different: its downloaded
  // bytes keep growing, and it can take a few minutes to deliver the first
  // frame on a slow link (Rio took about two minutes, a 136 GB pack about two
  // minutes). So the check watches the torrent byte counter and only gives up
  // after 4 minutes with no new data at all. Closing the message goes back to
  // the detail page, where the user can open the source list and pick another
  // torrent.
  const startupStateRef = useRef(state);
  startupStateRef.current = state;
  useEffect(() => {
    const key = videoKey;
    const isStream = route.mode === "stream" && Boolean(route.hash);
    // Wait until the stream URL exists: metadata resolution happens before
    // the player starts reading bytes.
    if (isStream && startupStateRef.current.videoSource === null) return;
    const stallLimitMs = isStream ? 240_000 : 180_000;
    let lastBytes = 0;
    let lastProgressAt = Date.now();
    const readBytes = (): number | null => {
      if (!isStream || !route.hash) return null;
      try {
        const raw = TorrentDaemon.getTorrentStats(route.hash);
        if (!raw) return null;
        const stats = JSON.parse(raw) as { bytes_completed?: number };
        return typeof stats.bytes_completed === "number"
          ? stats.bytes_completed
          : null;
      } catch {
        return null;
      }
    };
    const timer = setInterval(() => {
      const current = startupStateRef.current;
      if (
        current.videoSource === null ||
        current.playableDuration > 0 ||
        current.currentTimeRef.current > 0.5 ||
        (!current.isPreparing && !current.isBuffering)
      ) {
        return;
      }
      const bytes = readBytes();
      if (bytes != null && bytes > lastBytes) {
        lastBytes = bytes;
        lastProgressAt = Date.now();
        if (route.hash) clearBadSource(route.hash);
      }
      if (Date.now() - lastProgressAt < stallLimitMs) return;
      clearInterval(timer);
      console.warn(`[stream] startup timeout key=${key.slice(0, 80)}`);
      // Auto-pick must skip this source next time if it never delivered a
      // single byte. A slow source that did deliver data stays eligible.
      if (route.hash && lastBytes === 0) markBadSource(route.hash);
      current.setPlaybackError({
        title: "Playback unavailable",
        message:
          "This source did not start. Go back and pick another source from the list.",
      });
    }, 5_000);
    return () => clearInterval(timer);
  }, [videoKey, route.mode, route.hash]);

  const subs = useSubtitleSession({
    isLocal: route.isLocal,
    downloadId: route.downloadId,
    imdbId: media.movie?.imdb_id,
    tmdbId: media.movie?.tmdbId ?? (Number(route.tmdbId) || undefined),
    mediaType: route.mediaType,
    season: route.activeSeason,
    episode: route.activeEpisodeNum,
    ended: state.ended,
    setIsPlaying: state.setIsPlaying,
    interactControls: controls.interactControls,
  });
  const cast = usePlayerCast({
    movie: media.movie,
    mode: route.mode,
    magnet: route.magnet,
    hash: route.hash,
    // The TV must get the same episode the phone plays out of a pack.
    fileIndex: route.activeFileIndex,
    isLocal: route.isLocal,
    downloadId: route.downloadId,
    savedCurrentTime: route.savedCurrentTime,
    subtitleTracks: subs.subtitleTracks,
    state,
  });
  // The Cast button shows only when the media can reach a TV: a stream the
  // daemon can serve, or a file on this phone it can serve over the network.
  const canCast = route.isLocal
    ? Boolean(route.downloadId)
    : route.mode === "stream" && Boolean(route.magnet && route.hash);
  const seeks = useSeekGestures({
    duration: state.duration,
    currentTime: state.currentTime,
    isCasting: cast.isCasting,
    castClient: cast.castClient,
    state,
  });
  // The episode actually playing: route params, a switch target, or the label
  // parsed from a downloaded file's name (stored in watchKey).
  const playedEpisode = useMemo(() => {
    if (route.activeSeason != null && route.activeEpisodeNum != null) {
      return { season: route.activeSeason, episode: route.activeEpisodeNum };
    }
    const match = route.watchKey.match(/:s(\d+)e(\d+)$/);
    if (!match) return undefined;
    return { season: Number(match[1]), episode: Number(match[2]) };
  }, [route.activeSeason, route.activeEpisodeNum, route.watchKey]);

  // Starting an episode mid-show catches up earlier seasons and episodes.
  const markPreviousEpisodes = useCallback(() => {
    if (route.mediaType !== "tv" || route.isDirect) return;
    if (!media.movie || !playedEpisode) return;
    void markPreviousEpisodesWatched({
      movie: media.movie,
      season: playedEpisode.season,
      episode: playedEpisode.episode,
      currentSeasonEpisodes: media.seasonEpisodes,
    });
  }, [
    route.mediaType,
    route.isDirect,
    media.movie,
    media.seasonEpisodes,
    playedEpisode,
  ]);

  const upNext = useUpNext({
    mediaType: route.mediaType,
    movie: media.movie,
    seasonEpisodes: media.seasonEpisodes,
    activeEpisodeNum: route.activeEpisodeNum,
    isLocal: route.isLocal,
    hash: route.hash,
    magnet: route.magnet,
    ended: state.ended,
    setSwitchTarget: route.setSwitchTarget,
    setSwitchFileIndex: route.setSwitchFileIndex,
    setIsSwitchLoading: route.setIsSwitchLoading,
    setResumeMode: state.setResumeMode,
    setShowControls: controls.setShowControls,
    interactControls: controls.interactControls,
    state,
  });
  const session = usePlaybackSession({
    route,
    movie: media.movie,
    state,
    cast,
    setShowControls: controls.setShowControls,
    interactControls: controls.interactControls,
    setUpNextDismissed: upNext.setUpNextDismissed,
    setEmbeddedTracks: subs.setEmbeddedTracks,
    onPlaybackStarted: markPreviousEpisodes,
  });
  // Clear the orientation gate as soon as PiP starts. The PiP window must not
  // wait on the black screen, and timers can slow down when the app loses
  // focus. The full player is already mounted behind the screen.
  const handlePictureInPictureStatusChanged = useCallback(
    (data: OnPictureInPictureStatusChangedData) => {
      if (data.isActive) setOrientationReady(true);
      session.handlePiPStatusChanged(data);
    },
    [session.handlePiPStatusChanged],
  );
  const subtitleSheetRef = useRef<BottomSheetModal>(null);
  const castSheetRef = useRef<BottomSheetModal>(null);
  const clipSheetRef = useRef<BottomSheetModal>(null);
  // Taps and gestures off: the controls stay up so the lock can be released.
  const [locked, setLocked] = useState(false);
  // Any touch on the player takes the paused credit away at once.
  const [lastTouch, setLastTouch] = useState(0);

  useEffect(() => {
    setPlaybackActive(true);
    return () => setPlaybackActive(false);
  }, []);
  const savedClips = useClipsStore((store) => store.clips);
  // The first tip covers the picture. The film waits while it is up, so the
  // user does not have to rewind what played under the note.
  const [tipVisible, setTipVisible] = useState(false);
  const [clipStart, setClipStart] = useState<number | null>(null);
  const [clipEnd, setClipEnd] = useState<number | null>(null);
  const [clipExporting, setClipExporting] = useState(false);
  const [clipMessage, setClipMessage] = useState<string | null>(null);
  // What the user writes about the moment. Both ways of keeping it take the
  // same note: the moment alone, or the moment plus the cut video.
  const [clipNote, setClipNote] = useState("");
  // A clip with no end yet is a recording that is still running. Hiding the
  // sheet leaves it running and puts a pill over the picture instead, so a
  // long relay leg can be watched while it is marked.
  const [clipMinimised, setClipMinimised] = useState(false);
  const [confirmDiscardClip, setConfirmDiscardClip] = useState(false);
  // Preview of the marked range: the player jumps to the start, plays to the
  // end, then pauses by itself so the user can judge the cut before saving.
  const [clipPreviewing, setClipPreviewing] = useState(false);
  // The photo editor: mounts only while it is open, so each photo starts with
  // the player's current subtitle style and the line at its own frame.
  const [photoFrameTime, setPhotoFrameTime] = useState<number | null>(null);
  const [photoExporting, setPhotoExporting] = useState(false);
  const [photoMessage, setPhotoMessage] = useState<string | null>(null);
  const clipPreviewTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stopClipPreview = useCallback(() => {
    if (clipPreviewTimer.current) clearTimeout(clipPreviewTimer.current);
    clipPreviewTimer.current = null;
    setClipPreviewing(false);
  }, []);
  useEffect(
    () => () => {
      if (clipPreviewTimer.current) clearTimeout(clipPreviewTimer.current);
    },
    [],
  );
  const addClip = useClipsStore((store) => store.addClip);
  const removeClip = useClipsStore((store) => store.removeClip);
  const setClipFrame = useClipsStore((store) => store.setFrame);
  const setClipPath = useClipsStore((store) => store.setPath);
  const stalled = useStallDetector({
    playing: state.isPlaying,
    isBuffering: state.isBuffering,
    currentTime: state.currentTime,
  });
  // Only the clips of this episode go on the seek bar.
  const timelineMarks = useMemo(
    () =>
      buildTimelineMarks({
        clips: savedClips
          .filter(
            (clip) =>
              clip.mediaId === route.mediaId &&
              clip.season === route.activeSeason &&
              clip.episode === route.activeEpisodeNum,
          )
          .map((clip) => ({
            start: clip.startSeconds,
            end: clip.endSeconds,
          })),
        duration: state.duration,
      }),
    [
      savedClips,
      route.mediaId,
      route.activeSeason,
      route.activeEpisodeNum,
      state.duration,
    ],
  );

  const { nextEpisode } = upNext;

  // The cast receiver owns subtitle track selection while casting.
  const handleSelectSubtitleTrack = (id: string) => {
    if (cast.isCasting && cast.castClient) {
      if (id === "off") {
        castSetSubtitles(cast.castClient, []);
      } else if (id === "external") {
        // External subtitle already loaded via buildMediaRequest mediaTracks
      } else if (id.startsWith("embedded:")) {
        const index = Number(id.split(":")[1]);
        castSetSubtitles(cast.castClient, [index]);
      }
    }
    subs.handleSelectSubtitleTrack(id);
  };

  const handleSeek = (time: number) => {
    if (cast.isCasting && cast.castClient) {
      castSeek(cast.castClient, time);
    } else {
      state.videoRef.current?.seek(time);
    }
    state.currentTimeRef.current = time;
    state.setCurrentTime(time);
  };

  // The card still is picked from inside the range as soon as the item is
  // saved, while the source is still open. Best effort: no frame, no picture.
  const attachFrame = async (id: string, start: number, end: number | null) => {
    const frame = await pickFrame({
      sourceUri: state.videoSource,
      startSeconds: start,
      endSeconds: end,
      name: `clip-${id}`,
    });
    if (!frame) return;
    setClipFrame(id, frame.uri, frame.atSeconds);
  };

  const activeEpisodeName =
    route.mediaType === "tv" && route.activeEpisodeNum != null
      ? media.seasonEpisodes?.find(
          (ep) => ep.episodeNumber === route.activeEpisodeNum,
        )?.name
      : undefined;
  const title = route.isDirect
    ? (route.directTitle ?? "Video")
    : route.episodeSubtitle
      ? `${media.movie?.title ?? ""} · ${route.episodeSubtitle}${
          activeEpisodeName ? ` · ${activeEpisodeName}` : ""
        }`
      : (media.movie?.title ?? "");

  // iOS Live Activity: it starts when the player opens and ends when the
  // player closes. Android shows a media notification instead, so these calls
  // return at once there. The first values are read once; after that the
  // update effect below keeps the activity in step.
  const startActivityRef = useRef({ isPlaying: state.isPlaying });
  startActivityRef.current = { isPlaying: state.isPlaying };
  const startClockRef = useRef({ currentTime: state.currentTime });
  startClockRef.current = { currentTime: state.currentTime };
  const firstDurationRef = useRef(state.duration);
  // biome-ignore lint/correctness/useExhaustiveDependencies: one start per title, the refs carry the rest
  useEffect(() => {
    if (!isLiveActivitySupported) return;
    void startPlaybackActivity({
      title: title || "Cue",
      subtitle: route.episodeSubtitle ?? "",
      playing: startActivityRef.current.isPlaying,
      elapsed: formatTime(startClockRef.current.currentTime),
      total:
        firstDurationRef.current > 0
          ? `of ${formatTime(firstDurationRef.current)}`
          : "",
    });
    return () => {
      void endPlaybackActivity();
    };
  }, [title]);

  const elapsedWhole = Math.floor(state.currentTime);
  useEffect(() => {
    if (!isLiveActivitySupported) return;
    void updatePlaybackActivity({
      title: title || "Cue",
      subtitle: route.episodeSubtitle ?? "",
      playing: state.isPlaying,
      elapsed: formatTime(elapsedWhole),
      total: state.duration > 0 ? `of ${formatTime(state.duration)}` : "",
    });
  }, [
    elapsedWhole,
    state.isPlaying,
    state.duration,
    title,
    route.episodeSubtitle,
  ]);

  // Styling for the native-rendered embedded subtitle tracks. color and
  // backgroundColor are applied via a local patch to react-native-video's
  // Android subtitleStyle prop (see patches/react-native-video@6.19.2.patch).
  const subtitleStyle = {
    fontSize: subs.subtitlePrefs.fontSize,
    color: subs.subtitlePrefs.color,
    backgroundColor: `#${Math.round(subs.subtitlePrefs.backgroundOpacity * 255)
      .toString(16)
      .padStart(2, "0")}000000`,
  };

  // Keep the native video mounted behind the orientation gate. It is hidden
  // by the black screen, but PiP can still start during that short wait. The
  // same element is the first child of both returns, so the Video instance is
  // reused instead of restarted when the player UI appears.
  const videoLayer =
    state.videoSource && !cast.isCasting ? (
      <View
        pointerEvents="none"
        // A PiP round trip can leave the surface blank. This tiny change
        // makes the system draw it again, without reloading the video.
        style={[
          StyleSheet.absoluteFill,
          { opacity: session.pipRevision % 2 === 0 ? 1 : 0.999 },
        ]}
      >
        <Video
          // A new key makes a new player when the file inside a pack changes,
          // so the next episode never reuses the old, ended instance (D2).
          key={videoKey}
          ref={state.videoRef}
          // Let taps through: on Android the video surface sat above the
          // gesture layer, so taps on the picture itself did nothing (D5).
          pointerEvents="none"
          useTextureView
          source={{
            uri: state.videoSource,
            // Title, artist and art for the lock screen and the media
            // notification. Without them the controls show a bare file name.
            metadata: {
              title: route.directTitle ?? media.movie?.title ?? "Cue",
              artist: route.episodeSubtitle
                ? `${route.episodeSubtitle}${activeEpisodeName ? ` · ${activeEpisodeName}` : ""}`
                : "Cue",
              imageUri: media.movie?.large_cover_image,
            },
          }}
          style={StyleSheet.absoluteFill}
          resizeMode={playerFit === "fill" ? "cover" : "contain"}
          paused={
            !state.isPlaying ||
            state.isPreparing ||
            state.showResumeDialog ||
            tipVisible ||
            !orientationReady
          }
          rate={state.rate}
          selectedTextTrack={subs.videoTextTrack}
          subtitleStyle={subtitleStyle}
          playInBackground
          // The media notification and the lock screen controls on Android,
          // and the Now Playing panel on iOS.
          showNotificationControls
          enterPictureInPictureOnLeave
          onPictureInPictureStatusChanged={handlePictureInPictureStatusChanged}
          onProgress={session.handleProgress}
          onLoad={session.handleLoad}
          onBuffer={session.handleBuffer}
          onError={session.handleError}
          onEnd={session.handleEnd}
          onLoadStart={() => state.setIsBuffering(true)}
          progressUpdateInterval={1000}
        />
      </View>
    ) : null;

  if (!orientationReady) {
    // Black until landscape, with the player still mounted for PiP.
    return <View className="flex-1 bg-black">{videoLayer}</View>;
  }

  // Local playback resolves its movie from persisted state, so never block on
  // the network query; only the stream flow waits for TMDB metadata. A direct
  // link from the user's own source needs no record at all.
  if (route.isLocal && !media.movie && !route.isDirect) {
    return <PlayerUnavailable onBack={session.handleBack} />;
  }

  if (
    !route.isLocal &&
    !route.isDirect &&
    (media.isQueryLoading || !media.movie)
  ) {
    return <View className="flex-1 bg-black">{videoLayer}</View>;
  }

  return (
    <View
      className="flex-1 bg-black"
      onTouchStart={() => setLastTouch(Date.now())}
    >
      {/* Video source - hidden when casting (TV is the display) */}
      {videoLayer}

      <GestureHud
        side={hud.side}
        percent={hud.percent}
        visible={hud.visible}
        onPercentChange={hud.update}
        onInteract={hud.awake}
      />

      {playerNote.notice && (
        <View
          pointerEvents="none"
          className="absolute bottom-32 left-6 right-6 items-center"
          style={{ zIndex: 50, elevation: 50 }}
        >
          {/* A passive status note: no shadow, no border and no tap target.
              It fades on its own and never looks like an action toast. */}
          <View
            pointerEvents="none"
            style={{ maxWidth: "100%" }}
            className="flex-row items-center gap-2 rounded-md bg-black/65 px-3 py-2"
          >
            <OutlineProgress
              progress={playerNote.progress}
              radius={14}
              color={
                playerNote.notice.tone === "success"
                  ? colors.primary
                  : "#FFFFFF"
              }
              trackColor="#FFFFFF"
              trackOpacity={0.25}
              strokeWidth={1.5}
            />
            <View className="min-w-0 flex-shrink">
              <Text className="flex-shrink text-center text-[13px] leading-[18px] text-white">
                {playerNote.notice.text}
              </Text>
            </View>
          </View>
        </View>
      )}

      {cast.isCasting && (
        <CastBackdrop imageUrl={media.movie?.large_cover_image} />
      )}

      <PlayerSpinnerOverlay
        show={
          (state.isPreparing || state.isBuffering || stalled) && !cast.isCasting
        }
      />

      {/* Cast overlay - device name + volume slider */}
      {cast.isCasting && cast.castDevice && (
        <CastOverlay
          deviceName={cast.castDevice.friendlyName}
          volume={cast.castVolume}
          onVolumeChange={(v) => {
            cast.setCastVolume(v);
            if (cast.castClient) castSetVolume(cast.castClient, v);
          }}
          muted={cast.castMuted}
          onToggleMute={() => {
            const next = !cast.castMuted;
            cast.setCastMuted(next);
            if (cast.castClient) castSetMuted(cast.castClient, next);
          }}
          activeSubtitleLabel={
            subs.selectedSubtitleTrack !== "off"
              ? (subs.subtitleTracks.find(
                  (t) => t.id === subs.selectedSubtitleTrack,
                )?.label ?? null)
              : null
          }
          onStopCast={session.handleStopCast}
        />
      )}

      {!locked && (
        <GestureLayer
          onSingleTap={controls.toggleControls}
          onCenterTap={session.handlePlayPause}
          onDoubleTapLeft={seeks.seekBackward}
          onDoubleTapRight={seeks.seekForward}
          onControlsInteract={controls.interactControls}
          onLongPressStart={seeks.handleLongPressStart}
          onLongPressEnd={seeks.handleLongPressEnd}
          onSwipeStart={hud.show}
          onSwipeUpdate={hud.update}
          onSwipeEnd={hud.hide}
          onPinch={(mode) => {
            if (mode === playerFit) return;
            updateSettings({ playerFit: mode });
            playerNote.showNotice(
              mode === "fill"
                ? "Filled the screen. The edges are cropped."
                : "Fit to screen. The whole frame is shown.",
            );
          }}
          onBrightnessBlocked={() =>
            playerNote.showNotice(
              'To change brightness, allow "Modify system settings" for Cue in Android Settings.',
            )
          }
        />
      )}

      <PlayerControls
        title={title}
        isPlaying={state.isPlaying}
        ended={state.ended}
        currentTime={state.currentTime}
        duration={state.duration}
        playableDuration={state.playableDuration}
        showControls={locked || controls.showControls}
        rate={state.rate}
        marks={timelineMarks}
        locked={locked}
        onToggleLock={() => {
          setLocked((value) => {
            return !value;
          });
          controls.interactControls();
        }}
        onPlayPause={session.handlePlayPause}
        onReplay={session.handleReplay}
        onCycleRate={session.cycleRate}
        onSeek={handleSeek}
        onBack={session.handleBack}
        isFill={playerFit === "fill"}
        onToggleResize={() => {
          const next = playerFit === "fill" ? "fit" : "fill";
          updateSettings({ playerFit: next });
        }}
        onOpenSubtitles={() => {
          state.setIsPlaying(false);
          subtitleSheetRef.current?.present();
        }}
        onClip={() => {
          stopClipPreview();
          setClipStart(state.currentTime);
          setClipEnd(null);
          setClipMessage(null);
          // A new moment starts with a clean sheet: the note belongs to the
          // last one until the user writes again.
          setClipNote("");
          clipSheetRef.current?.present();
        }}
        onOpenEpisodes={
          route.mediaType === "tv"
            ? () => {
                state.setIsPlaying(false);
                route.episodesSheetRef.current?.present();
              }
            : undefined
        }
        onPip={session.enterPictureInPicture}
        showCast={canCast}
        onOpenCast={() => castSheetRef.current?.present()}
        thumbnailSource={state.videoSource}
        onControlsInteract={controls.interactControls}
        seekTarget={seeks.seekTarget}
        seekDelta={seeks.seekDelta}
        seekDirection={seeks.seekDirection}
        seekPillAnim={seeks.seekPillAnim}
        seekPillProgress={seeks.seekPillProgress}
      />

      {/* The app's own device list, so casting looks like the rest of Cue. */}
      <CastDeviceSheet
        ref={castSheetRef}
        currentDeviceId={
          cast.isCasting ? (cast.castDevice?.deviceId ?? null) : null
        }
        currentDeviceName={
          cast.isCasting ? (cast.castDevice?.friendlyName ?? null) : null
        }
        onSelectDevice={(deviceId) => {
          castSheetRef.current?.dismiss();
          CastContext.getSessionManager()
            .startSession(deviceId)
            .catch((error) => console.warn("[cast] session failed", error));
        }}
        onStopCast={() => {
          castSheetRef.current?.dismiss();
          session.handleStopCast();
        }}
      />

      <PausedCredit
        paused={!state.isPlaying && !state.ended && !cast.isCasting}
        touchedAt={lastTouch}
      />

      {/* Up Next - over the last seconds of an episode, so the next one
          starts the moment this one ends (shows only, outside a queue) */}
      {nextEpisode && upNext.upNextVisible && (
        <UpNextCard
          episode={nextEpisode}
          countdown={upNext.upNextCountdown}
          onDismiss={() => upNext.setUpNextDismissed(true)}
          onPlay={() =>
            upNext.switchToEpisode(
              nextEpisode.seasonNumber,
              nextEpisode.episodeNumber,
            )
          }
        />
      )}

      <PlayerSpinnerOverlay show={route.isSwitchLoading} dimmed />

      {clipMinimised && clipStart != null && (
        <RecordingPill
          elapsed={Math.max(0, state.currentTime - clipStart)}
          paused={!state.isPlaying}
          onTogglePause={session.handlePlayPause}
          onOpen={() => {
            setClipMinimised(false);
            clipSheetRef.current?.present();
          }}
          onStop={() => {
            const limit = state.duration > 0 ? state.duration : Infinity;
            const endAt = Math.min(
              limit,
              Math.max(state.currentTime, clipStart + 1),
            );
            setClipEnd(endAt);
            setClipMessage(null);
            setClipMinimised(false);
            clipSheetRef.current?.present();
          }}
          onDiscard={() => setConfirmDiscardClip(true)}
        />
      )}

      <ClipSheet
        ref={clipSheetRef}
        startSeconds={clipStart ?? 0}
        endSeconds={clipEnd}
        currentTime={state.currentTime}
        duration={state.duration}
        exporting={clipExporting}
        previewing={clipPreviewing}
        message={clipMessage}
        note={clipNote}
        onNoteChange={setClipNote}
        onSave={() => {
          if (clipStart == null || clipEnd == null) return;
          stopClipPreview();
          // The moment is kept with its note and no file of its own: the reel
          // and the card open it from the source at the marked range, which is
          // why the route is stored with it.
          const entry = addClip({
            mediaId: route.mediaId,
            mediaType: route.mediaType,
            tmdbId: route.tmdbId,
            title: media.movie?.title ?? title,
            season: route.activeSeason,
            episode: route.activeEpisodeNum,
            startSeconds: clipStart,
            endSeconds: clipEnd,
            path: "",
            note: clipNote.trim() || undefined,
            mode: route.mode,
            magnet: route.magnet,
            hash: route.hash,
            downloadId: route.downloadId,
            fileIndex: route.activeFileIndex,
          });
          void attachFrame(entry.id, clipStart, clipEnd);
          clipSheetRef.current?.dismiss();
          playerNote.showNotice("Saved to Clips.");
        }}
        onAdjustStart={(delta) => {
          if (clipStart == null) return;
          stopClipPreview();
          const limit = clipEnd != null ? clipEnd - 1 : state.duration;
          setClipStart(Math.max(0, Math.min(limit, clipStart + delta)));
        }}
        onAdjustEnd={(delta) => {
          if (clipStart == null) return;
          stopClipPreview();
          setClipEnd((prev) => {
            const base = prev ?? clipStart + 10;
            const limit = state.duration > 0 ? state.duration : base + delta;
            return Math.max(clipStart + 1, Math.min(limit, base + delta));
          });
        }}
        onSetEndHere={() => {
          if (clipStart == null) return;
          if (state.currentTime <= clipStart) {
            setClipMessage("Let it play a little, then set the end.");
            return;
          }
          setClipEnd(state.currentTime);
          setClipMessage(null);
        }}
        onPreview={() => {
          if (clipEnd == null || clipStart == null) return;
          if (clipPreviewing) {
            stopClipPreview();
            state.setIsPlaying(false);
            return;
          }
          handleSeek(clipStart);
          state.setIsPlaying(true);
          setClipPreviewing(true);
          clipPreviewTimer.current = setTimeout(
            () => {
              state.setIsPlaying(false);
              setClipPreviewing(false);
              clipPreviewTimer.current = null;
            },
            Math.max(600, (clipEnd - clipStart) * 1000),
          );
        }}
        onExport={async () => {
          if (!state.videoSource || clipEnd == null || clipStart == null)
            return;
          if (clipExporting) return;
          stopClipPreview();
          // The moment is saved before the cut runs, so the clip is in the
          // list even when the cut fails on this device.
          const startAt = clipStart;
          const endAt = clipEnd;
          const entry = addClip({
            mediaId: route.mediaId,
            mediaType: route.mediaType,
            tmdbId: route.tmdbId,
            title: media.movie?.title ?? title,
            season: route.activeSeason,
            episode: route.activeEpisodeNum,
            startSeconds: startAt,
            endSeconds: endAt,
            path: "",
            exported: true,
            note: clipNote.trim() || undefined,
            mode: route.mode,
            magnet: route.magnet,
            hash: route.hash,
            downloadId: route.downloadId,
            fileIndex: route.activeFileIndex,
          });
          setClipExporting(true);
          setClipMessage("Cutting the clip…");
          try {
            const result = await exportClip({
              sourceUri: state.videoSource,
              startSeconds: startAt,
              endSeconds: endAt,
              title: media.movie?.title ?? title,
            });
            setClipPath(entry.id, result.path, result.galleryUri);
            void attachFrame(entry.id, startAt, endAt);
            clipSheetRef.current?.dismiss();
            playerNote.showNotice(
              result.galleryUri
                ? "Clip saved to your gallery."
                : "Clip saved. Gallery save failed.",
            );
          } catch (error) {
            console.error("Clip export failed:", error);
            void attachFrame(entry.id, startAt, endAt);
            clipSheetRef.current?.dismiss();
            playerNote.showNotice(
              "The moment is in Clips, but the file cut failed.",
            );
          } finally {
            setClipExporting(false);
          }
        }}
        onMakePhoto={() => {
          stopClipPreview();
          state.setIsPlaying(false);
          setPhotoMessage(null);
          setPhotoFrameTime(state.currentTime);
          // The photo needs no range: drop the clip marks so closing the
          // sheet does not leave a recording pill behind.
          setClipStart(null);
          setClipEnd(null);
          setClipMinimised(false);
          clipSheetRef.current?.dismiss();
        }}
        onMinimise={() => clipSheetRef.current?.dismiss()}
        onCancel={() => {
          stopClipPreview();
          setClipStart(null);
          setClipEnd(null);
          setClipMessage(null);
          setClipMinimised(false);
          clipSheetRef.current?.dismiss();
        }}
        onClose={() => {
          stopClipPreview();
          setClipMessage(null);
          // Swiping the sheet away must not kill a running recording: it
          // minimises into the pill instead. A finished or empty clip is
          // dropped as before.
          if (clipStart != null && clipEnd == null) {
            setClipMinimised(true);
            return;
          }
          setClipStart(null);
          setClipEnd(null);
          setClipMinimised(false);
          clipSheetRef.current?.dismiss();
        }}
      />

      {photoFrameTime != null && (
        <PhotoSheet
          frameTime={photoFrameTime}
          cues={subs.subtitleCues}
          initialFontSize={subs.subtitlePrefs.fontSize}
          initialColor={subs.subtitlePrefs.color}
          initialPosition={subs.subtitlePrefs.position}
          initialBackgroundOpacity={subs.subtitlePrefs.backgroundOpacity}
          exporting={photoExporting}
          message={photoMessage}
          onClose={() => {
            if (photoExporting) return;
            setPhotoFrameTime(null);
            setPhotoMessage(null);
          }}
          onSave={async (options: PhotoSubtitleOptions) => {
            if (!state.videoSource || photoFrameTime == null || photoExporting)
              return;
            setPhotoExporting(true);
            setPhotoMessage("Saving the photo…");
            const at = photoFrameTime;
            const entry = addClip({
              mediaId: route.mediaId,
              mediaType: route.mediaType,
              tmdbId: route.tmdbId,
              title: media.movie?.title ?? title,
              season: route.activeSeason,
              episode: route.activeEpisodeNum,
              startSeconds: at,
              endSeconds: at,
              path: "",
              exported: true,
              kind: "photo",
              note: clipNote.trim() || undefined,
              mode: route.mode,
              magnet: route.magnet,
              hash: route.hash,
              downloadId: route.downloadId,
              fileIndex: route.activeFileIndex,
            });
            try {
              const result = await exportPhoto({
                sourceUri: state.videoSource,
                timeSeconds: at,
                title: media.movie?.title ?? title,
                options,
              });
              setClipPath(entry.id, result.path, result.galleryUri);
              setClipFrame(entry.id, `file://${result.path}`, at);
              setPhotoFrameTime(null);
              setPhotoMessage(null);
              playerNote.showNotice(
                result.galleryUri
                  ? "Photo saved to your gallery."
                  : "Photo saved. Gallery save failed.",
              );
            } catch (error) {
              console.error("Photo export failed:", error);
              removeClip(entry.id);
              setPhotoMessage("The photo could not be saved. Try again.");
            } finally {
              setPhotoExporting(false);
            }
          }}
        />
      )}

      {subs.selectedSubtitleTrack === "external" && (
        <SubtitleOverlay
          cues={subs.subtitleCues}
          currentTime={state.currentTime}
          delay={subs.subtitlePrefs.delay}
          enabled={subs.subtitlePrefs.enabled}
          fontSize={subs.subtitlePrefs.fontSize}
          color={subs.subtitlePrefs.color}
          backgroundOpacity={subs.subtitlePrefs.backgroundOpacity}
          position={subs.subtitlePrefs.position}
          isFill={playerFit === "fill"}
        />
      )}

      <SubtitleSheet
        ref={subtitleSheetRef}
        statusText={
          subs.subtitleStatus === "loading"
            ? "Looking for a subtitle…"
            : subs.subtitleStatus === "none"
              ? "No subtitle found for this title. Pick a track above or add a file."
              : subs.subtitleStatus === "found"
                ? `Auto-fetched ${subs.autoSubtitle?.language ?? ""} subtitle.`
                : null
        }
        tracks={subs.subtitleTracks}
        selectedTrackId={subs.selectedSubtitleTrack}
        onSelectTrack={handleSelectSubtitleTrack}
        enabled={subs.subtitlePrefs.enabled}
        onToggleEnabled={(enabled) => subs.updateSubtitlePrefs({ enabled })}
        delay={subs.subtitlePrefs.delay}
        onChangeDelay={(delay) =>
          subs.updateSubtitlePrefs({
            delay: Math.min(10, Math.max(-10, delay)),
          })
        }
        position={subs.subtitlePrefs.position}
        onChangePosition={(position) =>
          subs.updateSubtitlePrefs({
            position: Math.min(80, Math.max(2, position)),
          })
        }
      />

      {route.mediaType === "tv" && media.movie && (
        <EpisodesSheet
          key={route.activeSeason ?? 1}
          ref={route.episodesSheetRef}
          movie={media.movie}
          initialSeason={route.activeSeason ?? 1}
          onSelect={(targetSeason, targetEpisode) => {
            route.episodesSheetRef.current?.dismiss();
            upNext.setUpNextDismissed(false);
            upNext.switchToEpisode(targetSeason, targetEpisode);
          }}
        />
      )}

      <MessageSheet
        open={state.playbackError != null}
        title={state.playbackError?.title ?? ""}
        message={state.playbackError?.message ?? ""}
        onOpenChange={(open) => {
          if (!open) {
            state.setPlaybackError(null);
            session.handleBack();
          }
        }}
      />

      <ConfirmSheet
        open={confirmDiscardClip}
        title="Discard the recording?"
        message="It has not been saved, so the marked moments are lost. The video keeps playing."
        actions={[
          {
            label: "Keep recording",
            variant: "outline",
            onPress: () => setConfirmDiscardClip(false),
          },
          {
            label: "Discard",
            variant: "destructive",
            onPress: () => {
              setConfirmDiscardClip(false);
              setClipMinimised(false);
              setClipStart(null);
              setClipEnd(null);
              setClipMessage(null);
            },
          },
        ]}
        onOpenChange={(open) => {
          if (!open) setConfirmDiscardClip(false);
        }}
      />

      <ConfirmSheet
        open={state.showResumeDialog}
        title="Resume playback?"
        message={`You left off at ${state.resumeTimeLabel}.`}
        actions={[
          {
            label: "Resume",
            onPress: () => state.setResumeMode("resume"),
          },
          {
            label: "Start over",
            variant: "outline",
            onPress: () => state.setResumeMode("restart"),
          },
        ]}
        onOpenChange={state.setShowResumeDialog}
      />

      {/* The end card owns the bottom of the player, so the tip waits. */}
      <ScreenTip
        tipId="player"
        path="/player"
        inline
        bottom={88}
        active={!state.ended}
        onVisibilityChange={setTipVisible}
      />
    </View>
  );
};

export default PlayerDetailScreen;
