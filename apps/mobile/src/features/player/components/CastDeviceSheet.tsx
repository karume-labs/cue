import {
  BottomSheetBackdrop,
  type BottomSheetBackdropProps,
  BottomSheetView,
} from "@gorhom/bottom-sheet";
import { Cast, Check, Square, Tv } from "lucide-react-native";
import { forwardRef, useCallback, useEffect, useId, useMemo } from "react";
import { TouchableOpacity, View } from "react-native";
import { CastContext, useDevices } from "react-native-google-cast";
import { BottomSheetModal } from "@/components/ui/bottom-sheet-modal";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { BACKGROUND, BORDER, POPOVER } from "@/lib/colors";
import { setOverlayOpen } from "@/lib/overlayGate";
import { useBottomInset } from "@/lib/safeArea";

// The device list for casting, in the app's own sheet instead of the system
// dialog. The Cast framework keeps the list fresh while the app is in front,
// and the list arrives through `useDevices`.

interface CastDeviceSheetProps {
  /** The TV that is playing now, so the list can mark it. */
  currentDeviceId?: string | null;
  /** The name of the TV that is playing now, for the Stop row. */
  currentDeviceName?: string | null;
  onSelectDevice: (deviceId: string) => void;
  onStopCast: () => void;
}

const CastDeviceSheet = forwardRef<BottomSheetModal, CastDeviceSheetProps>(
  ({ currentDeviceId, currentDeviceName, onSelectDevice, onStopCast }, ref) => {
    const overlayId = useId();
    // The last row clears the phone's navigation bar.
    const sheetBottom = useBottomInset();
    const devices = useDevices();
    const snapPoints = useMemo(() => ["48%"], []);

    // A sheet that is open when its screen goes away must not leave a mark.
    useEffect(() => () => setOverlayOpen(overlayId, false), [overlayId]);

    // iOS scans only while it is asked to. Android scans on its own.
    useEffect(() => {
      CastContext.getDiscoveryManager()
        .startDiscovery()
        .catch(() => {});
    }, []);

    const renderBackdrop = useCallback(
      (props: BottomSheetBackdropProps) => (
        <BottomSheetBackdrop
          {...props}
          disappearsOnIndex={-1}
          appearsOnIndex={0}
          pressBehavior="close"
        />
      ),
      [],
    );

    return (
      <BottomSheetModal
        ref={ref}
        snapPoints={snapPoints}
        backdropComponent={renderBackdrop}
        backgroundStyle={{ backgroundColor: POPOVER }}
        handleIndicatorStyle={{ backgroundColor: BORDER }}
        enablePanDownToClose
        onChange={(index) => setOverlayOpen(overlayId, index >= 0)}
      >
        <BottomSheetView
          style={{
            flex: 1,
            paddingHorizontal: 24,
            paddingBottom: sheetBottom,
          }}
        >
          <View className="flex-1">
            <Text className="text-[22px] leading-[28px] font-bold text-foreground mb-1">
              Cast to a TV
            </Text>
            <Text className="text-[13px] leading-[18px] text-muted-foreground mb-5">
              The phone and the TV must be on the same Wi-Fi.
            </Text>

            {devices.length === 0 ? (
              <View className="items-center gap-2 py-8">
                <Icon as={Cast} size={22} className="text-muted-foreground" />
                <Text className="text-[15px] leading-[22px] text-foreground text-center">
                  No TVs found yet
                </Text>
                <Text className="text-[13px] leading-[18px] text-muted-foreground text-center">
                  Turn the TV on, or open the Cast app on it, then try again.
                </Text>
              </View>
            ) : (
              <View className="overflow-hidden rounded-md border border-border/50">
                {devices.map((device, index) => {
                  const selected = currentDeviceId === device.deviceId;
                  return (
                    <TouchableOpacity
                      key={device.deviceId}
                      onPress={() => onSelectDevice(device.deviceId)}
                      activeOpacity={0.7}
                      accessibilityRole="button"
                      accessibilityLabel={`Cast to ${device.friendlyName}`}
                      className={`flex-row items-center gap-3 px-4 py-3.5 ${
                        index > 0 ? "border-t border-border/40" : ""
                      } ${selected ? "bg-accent" : "bg-muted/20"}`}
                    >
                      <Icon as={Tv} size={20} className="text-foreground" />
                      <View className="flex-1">
                        <Text className="text-[15px] leading-[22px] font-medium text-foreground">
                          {device.friendlyName}
                        </Text>
                        {device.modelName ? (
                          <Text className="text-[13px] leading-[18px] text-muted-foreground mt-0.5">
                            {device.modelName}
                          </Text>
                        ) : null}
                      </View>
                      {selected && (
                        <View className="bg-primary rounded-md size-5 items-center justify-center">
                          <Check size={13} color={BACKGROUND} strokeWidth={3} />
                        </View>
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          </View>

          {currentDeviceId && (
            <TouchableOpacity
              onPress={onStopCast}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel="Stop casting"
              className="mt-3 flex-row items-center gap-3 rounded-md border border-primary/25 bg-primary/15 px-4 py-3.5"
            >
              <Icon as={Square} size={16} className="text-primary/70" />
              <Text className="text-[15px] leading-[22px] font-semibold text-primary/70">
                Stop casting
                {currentDeviceName ? ` to ${currentDeviceName}` : ""}
              </Text>
            </TouchableOpacity>
          )}
        </BottomSheetView>
      </BottomSheetModal>
    );
  },
);

CastDeviceSheet.displayName = "CastDeviceSheet";

export default CastDeviceSheet;
