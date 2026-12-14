import { Sparkles } from "lucide-react-native";
import { useCallback, useEffect, useState } from "react";
import { Modal, View } from "react-native";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { useOverlayRegistration } from "@/lib/overlayGate";
import { useBottomInset } from "@/lib/safeArea";
import { advancedSearchDownloader } from "../model/download";
import { formatModelSize, measureModelBytes } from "../model/manifest";
import { requestNotificationPermission } from "../notifications";
import { useAdvancedSearchStore } from "../state";

/**
 * The one-time offer for people who finished onboarding before Advanced search
 * existed. It appears once, on an empty search, and never again after "Not now".
 */
export const AdvancedSearchOffer = () => {
  // The buttons clear the phone's navigation bar.
  const sheetBottom = useBottomInset();
  const status = useAdvancedSearchStore((state) => state.status);
  const offerShownAt = useAdvancedSearchStore((state) => state.offerShownAt);
  const offerDismissed = useAdvancedSearchStore(
    (state) => state.offerDismissed,
  );
  const progress = useAdvancedSearchStore((state) => state.progress);
  const setStatus = useAdvancedSearchStore((state) => state.setStatus);
  const markOfferShown = useAdvancedSearchStore(
    (state) => state.markOfferShown,
  );
  const dismissOffer = useAdvancedSearchStore((state) => state.dismissOffer);
  const [visible, setVisible] = useState(false);
  const [size, setSize] = useState(0);
  useOverlayRegistration(visible);

  // One showing, ever. The flag is written when it appears, not when it closes,
  // so a kill mid-sheet does not bring it back.
  useEffect(() => {
    if (status !== "NOT_ASKED" || offerShownAt || offerDismissed) return;
    const timer = setTimeout(() => {
      setVisible(true);
      markOfferShown();
      void measureModelBytes().then(setSize);
    }, 600);
    return () => clearTimeout(timer);
  }, [status, offerShownAt, offerDismissed, markOfferShown]);

  const enable = useCallback(async () => {
    await requestNotificationPermission();
    setStatus("DOWNLOADING");
    void advancedSearchDownloader.start();
  }, [setStatus]);

  const notNow = useCallback(() => {
    dismissOffer();
    setVisible(false);
  }, [dismissOffer]);

  const percent = Math.round(progress * 100);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={notNow}
    >
      <View className="flex-1 justify-end bg-black/50">
        <View
          className="bg-card border-t border-border rounded-t-xl px-5 pt-4"
          style={{ paddingBottom: sheetBottom }}
        >
          <View className="flex-row items-center gap-3">
            <View className="size-10 rounded-lg bg-primary/15 items-center justify-center">
              <Icon as={Sparkles} size={18} className="text-primary" />
            </View>
            <Text className="flex-1 text-[17px] leading-[24px] font-bold text-foreground">
              Advanced search
            </Text>
          </View>

          {status === "DOWNLOADING" ? (
            <>
              <Text className="mt-3 text-[15px] leading-[22px] text-muted-foreground">
                Downloading · {percent}%. You can close this; the download
                carries on.
              </Text>
              <View className="mt-3 h-3 rounded-full bg-muted overflow-hidden">
                <View
                  className="h-full rounded-full bg-primary"
                  style={{ width: `${Math.max(2, percent)}%` }}
                />
              </View>
              <Button
                variant="outline"
                className="mt-5 min-h-11 rounded-md"
                onPress={() => setVisible(false)}
              >
                <Text className="text-[15px] leading-[22px] font-semibold text-foreground">
                  Close
                </Text>
              </Button>
            </>
          ) : (
            <>
              <Text className="mt-3 text-[15px] leading-[22px] text-muted-foreground">
                Find a title from a description, not only from its name. It
                needs a one-time download of {formatModelSize(size)}, then works
                offline.
              </Text>
              <View className="mt-5 flex-row gap-3">
                <Button
                  variant="outline"
                  className="flex-1 min-h-11 rounded-md"
                  onPress={notNow}
                >
                  <Text className="text-[15px] leading-[22px] font-semibold text-foreground">
                    Not now
                  </Text>
                </Button>
                <Button className="flex-1 min-h-11 rounded-md" onPress={enable}>
                  <Text className="text-[15px] leading-[22px] font-bold text-primary-foreground">
                    Enable
                  </Text>
                </Button>
              </View>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
};

export default AdvancedSearchOffer;
