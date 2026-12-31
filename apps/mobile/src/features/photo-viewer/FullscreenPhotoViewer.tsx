import { useEffect } from "react";
import { BackHandler, FlatList, StyleSheet, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { Text } from "@/components/ui/Text";
import { PhotoViewerTopBar } from "@/features/photo-viewer/PhotoViewerTopBar";
import {
  type FullscreenPhotoViewerProps,
  useFullscreenPhotoViewerState,
} from "@/features/photo-viewer/use-fullscreen-photo-viewer-state";
import { usePhotoViewerDownload } from "@/features/photo-viewer/use-photo-viewer-download";
import { ZoomablePhoto } from "@/features/photo-viewer/ZoomablePhoto";

export const FullscreenPhotoViewer = (props: FullscreenPhotoViewerProps) => {
  const {
    activeIndex,
    controls,
    handleClose,
    handleMomentumScrollEnd,
    handleZoomChange,
    height,
    insets,
    listRef,
    photos,
    startIndex,
    toggleControls,
    visible,
    width,
    zoomed,
  } = useFullscreenPhotoViewerState(props);
  const download = usePhotoViewerDownload();
  useEffect(() => {
    if (!visible) return;
    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        handleClose();
        return true;
      },
    );
    return () => subscription.remove();
  }, [visible, handleClose]);
  if (!visible || photos.length === 0) return null;
  return (
    <GestureHandlerRootView
      style={[StyleSheet.absoluteFill, { zIndex: 100, elevation: 100 }]}
    >
      <View className="flex-1 bg-black">
        <FlatList
          ref={listRef}
          data={photos}
          horizontal
          pagingEnabled
          scrollEnabled={!zoomed}
          showsHorizontalScrollIndicator={false}
          keyExtractor={(uri, index) => `${index}-${uri}`}
          getItemLayout={(_, index) => ({
            length: width,
            offset: width * index,
            index,
          })}
          initialScrollIndex={startIndex}
          onMomentumScrollEnd={handleMomentumScrollEnd}
          renderItem={({ item, index }) => (
            <ZoomablePhoto
              uri={item}
              width={width}
              height={height}
              fill={props.fill}
              active={index === activeIndex}
              onTap={toggleControls}
              onZoomChange={handleZoomChange}
            />
          )}
        />

        {controls && (
          <>
            <View
              className="absolute left-0 right-0 flex-row items-center justify-between px-4"
              style={{ top: insets.top + 12 }}
              pointerEvents="box-none"
            >
              <PhotoViewerTopBar
                activeIndex={activeIndex}
                count={photos.length}
                downloading={download.saving}
                onClose={handleClose}
                onDownload={() => {
                  const uri = photos[activeIndex];
                  if (uri) void download.save(uri);
                }}
              />
            </View>

            {photos.length > 1 && (
              <View
                className="absolute left-0 right-0 flex-row items-center justify-center"
                style={{ bottom: insets.bottom + 24, gap: 6 }}
                pointerEvents="none"
              >
                {photos.map((uri, index) => (
                  <View
                    key={uri}
                    className={`rounded-md ${
                      index === activeIndex
                        ? "w-5 h-2 bg-white"
                        : "size-2 bg-white/40"
                    }`}
                  />
                ))}
              </View>
            )}
            {photos.length === 1 && !zoomed && (
              <Text
                className="absolute left-0 right-0 text-center text-[13px] leading-[18px] text-white/70"
                style={{ bottom: insets.bottom + 24 }}
                pointerEvents="none"
              >
                Pinch or double tap to zoom
              </Text>
            )}
          </>
        )}
      </View>
    </GestureHandlerRootView>
  );
};
