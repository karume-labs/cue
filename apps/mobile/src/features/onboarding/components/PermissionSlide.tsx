import { Check } from "lucide-react-native";
import { View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";

export type PermissionSlideType =
  | "notifications"
  | "writeSettings"
  | "mediaLibrary"
  | "allFiles"
  | "installApps";

const PERMISSION_CONTENT: Record<
  PermissionSlideType,
  {
    why: string;
    without: string;
    grantedLabel: string;
    actionLabel: string;
    hint: string;
  }
> = {
  notifications: {
    why: "Notifications tell you when a bookmarked movie gets a new 4K release, a download finishes, or a new update is ready, even while the app is closed.",
    without:
      "Without them, Cue cannot tell you when a download finishes or a new release arrives.",
    grantedLabel: "Notifications enabled",
    actionLabel: "Allow notifications",
    hint: "Read the two notes above, then tap the button. Android shows one dialog and you tap Allow.",
  },
  writeSettings: {
    why: "The player needs this to adjust brightness when you swipe the left edge of the screen during playback.",
    without: "Without it, brightness gestures won't work while streaming.",
    grantedLabel: "Permission granted",
    actionLabel: "Open settings",
    hint: "Read the two notes above, then tap the button. Android opens this app's settings page. Turn the switch on there, then come back to Cue.",
  },
  mediaLibrary: {
    why: "Cue saves moments, photos and screenshots to a Cue album in your photo library, so you can share them from your phone or find them in Gallery.",
    without:
      "Without it, moments and photos stay in app storage and can't be saved to your gallery.",
    grantedLabel: "Photo library access granted",
    actionLabel: "Allow photo access",
    hint: "Read the two notes above, then tap the button. Android shows one dialog and you tap Allow.",
  },
  allFiles: {
    why: "Cue keeps downloads, moments and backups in one Cue folder on your phone's storage, so they survive an app uninstall.",
    without:
      "Without it, Cue falls back to its private storage, and your files are removed when you uninstall the app.",
    grantedLabel: "Files access granted",
    actionLabel: "Allow files access",
    hint: "Read the two notes above, then tap the button. Android opens the files access page for Cue. Turn the switch on there, then come back to Cue.",
  },
  installApps: {
    why: "Cue installs its own updates and saved APK files from the app, so you can update without a file manager.",
    without:
      "Without it, Cue cannot open the install screen for an update and sends you to Android settings each time.",
    grantedLabel: "App installs allowed",
    actionLabel: "Allow app installs",
    hint: "Read the two notes above, then tap the button. Android opens the install unknown apps page for Cue. Turn the switch on there and confirm any warning. Cue comes back by itself when the permission is on. If it does not, tap the Cue notification.",
  },
};

interface PermissionSlideProps {
  type: PermissionSlideType;
  granted: boolean;
}

/** Label of the one onboarding CTA while this permission is not granted yet. */
export const permissionActionLabel = (type: PermissionSlideType): string =>
  PERMISSION_CONTENT[type].actionLabel;

/** Short hint shown when the user taps the CTA and still needs the grant. */
export const permissionHint = (type: PermissionSlideType): string =>
  PERMISSION_CONTENT[type].hint;

// Explains a permission. It has no button of its own: the one onboarding CTA
// opens the system dialog or settings page, and moves on once granted.
export const PermissionSlide: React.FC<PermissionSlideProps> = ({
  type,
  granted,
}) => {
  const content = PERMISSION_CONTENT[type];

  return (
    <View className="w-full">
      <View className="bg-card border border-border rounded-md p-4 mb-4">
        <Text className="text-[15px] leading-[22px]">
          <Text className="text-primary font-semibold">Why we need it: </Text>
          <Text className="text-muted-foreground">{content.why}</Text>
        </Text>
        <Text className="text-[15px] leading-[22px] mt-3">
          <Text className="text-primary font-semibold">Without it: </Text>
          <Text className="text-muted-foreground">{content.without}</Text>
        </Text>
      </View>
      {granted ? (
        <View className="self-center flex-row items-center gap-2 rounded-xs bg-primary/10 border border-primary/30 px-4 py-2">
          <Icon as={Check} size={16} className="text-primary" />
          <Text className="text-[15px] leading-[22px] font-semibold text-primary">
            {content.grantedLabel}
          </Text>
        </View>
      ) : (
        <Text className="text-[13px] leading-[18px] text-muted-foreground text-center">
          {content.hint}
        </Text>
      )}
    </View>
  );
};
