import { useCallback, useEffect, useRef, useState } from "react";
import {
  Animated,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Share,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { VideoRef } from "react-native-video";
import { photoUri as toPhotoUri } from "@/features/moments/moment-photo-uris";
import { saveMomentFile } from "@/features/moments/save-moment";
import type { ReelSlideProps } from "@/features/reels/types";
import { useReelSource } from "@/features/reels/use-reel-source";
import { watchFullLabel } from "@/features/reels/watch-full";

export const useReelSlideStatePart = (props: ReelSlideProps) => {
  const { entry, active } = props;
  const { width: photoWidth } = useWindowDimensions();
  // The details and the actions stay above the phone's navigation bar.
  const insets = useSafeAreaInsets();
  const bottomOffset = insets.bottom + 16;
  const photoDotsTop = insets.top + 56;
  const videoRef = useRef<VideoRef>(null);
  const isPhoto = entry.kind === "photo";
  const photoUri =
    isPhoto && entry.path
      ? entry.path.startsWith("file://")
        ? entry.path
        : `file://${entry.path}`
      : undefined;
  const { uri, error, loading } = useReelSource(
    active && !isPhoto ? entry : null,
  );
  const [position, setPosition] = useState(entry.start);
  const [duration, setDuration] = useState(0);
  const [photoIndex, setPhotoIndex] = useState(0);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(Boolean(entry.path));
  // The moment reached its end: playback stops and the full-title button shows.
  const [ended, setEnded] = useState(false);
  const heartAnim = useRef(new Animated.Value(0)).current;
  const lastTapAt = useRef(0);

  const handleSave = useCallback(async () => {
    if (saving || saved) return;
    setSaving(true);
    try {
      await saveMomentFile(entry);
      setSaved(true);
    } catch {
      // The source is gone or the cut failed: the moment stays in Moments.
    } finally {
      setSaving(false);
    }
  }, [entry, saving, saved]);

  const handleShare = useCallback(() => {
    if (!entry.shareUrl) return;
    const message = [entry.title, entry.note?.trim(), entry.shareUrl]
      .filter(Boolean)
      .join("\n");
    Share.share({ title: entry.title, message }).catch(() => {});
  }, [entry]);

  const rangeStart = entry.start;
  const rangeEnd = entry.end;
  const total = rangeEnd != null ? rangeEnd - rangeStart : duration;
  const elapsed = Math.max(0, Math.min(position - rangeStart, total || 0));
  const fullLabel = isPhoto ? null : watchFullLabel(entry);
  const photoUris = isPhoto
    ? entry.photos?.length
      ? entry.photos.map(toPhotoUri)
      : photoUri
        ? [photoUri]
        : entry.poster
          ? [entry.poster]
          : []
    : [];
  const handlePhotoScrollEnd = (
    event: NativeSyntheticEvent<NativeScrollEvent>,
  ) => {
    const next = Math.round(event.nativeEvent.contentOffset.x / photoWidth);
    setPhotoIndex(Math.min(Math.max(0, next), photoUris.length - 1));
  };

  // Start each showing from the moment, not from the beginning of the film.
  useEffect(() => {
    if (active) {
      setEnded(false);
      setPosition(rangeStart);
      setPhotoIndex(0);
      videoRef.current?.seek(rangeStart);
    }
  }, [active, rangeStart]);
  return {
    bottomOffset,
    videoRef,
    isPhoto,
    photoDotsTop,
    photoIndex,
    photoUri,
    photoUris,
    photoWidth,
    handlePhotoScrollEnd,
    uri,
    error,
    loading,
    position,
    setPosition,
    duration,
    setDuration,
    saving,
    saved,
    ended,
    setEnded,
    heartAnim,
    lastTapAt,
    handleSave,
    handleShare,
    rangeStart,
    rangeEnd,
    total,
    elapsed,
    fullLabel,
  };
};
