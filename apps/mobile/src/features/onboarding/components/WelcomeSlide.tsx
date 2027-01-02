import { Clapperboard, Download, Film } from "lucide-react-native";
import { Image, ScrollView, View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import { CueBadge } from "@/features/cues/CueBadge";
import { useCuesRow } from "@/features/cues/use-cues";
import { TagSelectionSlide } from "@/features/onboarding/components/TagSelectionSlide";
import { SettingsLink } from "@/features/settings/components/SettingsLink";
import { MAX_CONTENT_WIDTH } from "@/lib/responsive";
import { useThemeColors } from "@/lib/use-theme-colors";

const FEATURES = [
  { icon: Film, label: "Discover your next favorite film" },
  { icon: Download, label: "Download to watch offline, anywhere" },
  { icon: Clapperboard, label: "Beautiful, feature-rich player" },
];

interface WelcomeSlideProps {
  selectedTags: string[];
  onToggleTag: (tagId: string) => void;
  topInset: number;
  /** Room left for the fixed controls below the pager. */
  bottomPadding?: number;
}

// The single non-permission onboarding step: a cohesive welcome screen that
// introduces the app and collects interests before the folder and permission
// steps follow.
export const WelcomeSlide: React.FC<WelcomeSlideProps> = ({
  selectedTags,
  onToggleTag,
  topInset,
  bottomPadding = 24,
}) => {
  // J2: a first look at the picks. Empty until a TMDB key is saved, so the
  // block stays hidden on a fresh install.
  const { movies: picks } = useCuesRow(3);
  const colors = useThemeColors();

  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={{
        width: "100%",
        maxWidth: MAX_CONTENT_WIDTH,
        alignSelf: "center",
        paddingHorizontal: 32,
        paddingTop: topInset + 24,
        paddingBottom: bottomPadding,
      }}
      showsVerticalScrollIndicator={false}
    >
      <View className="items-center mb-5">
        <View className="rounded-md bg-primary/20 items-center justify-center size-20 mb-4">
          <Clapperboard size={40} color={colors.primary} />
        </View>
        <Text variant="display" className="text-foreground text-center mb-2">
          Welcome to Cue
        </Text>
        <Text variant="body" className="text-muted-foreground text-center">
          Browse thousands of movies, download them for offline viewing, and
          watch them in a beautiful, feature-rich player - all stored in one
          folder on your device.
        </Text>
      </View>

      <View className="bg-card border border-border rounded-md p-4 mb-6 gap-2.5">
        {FEATURES.map(({ icon, label }) => (
          <View key={label} className="flex-row items-center gap-2">
            <Icon as={icon} size={14} className="text-primary" />
            <Text variant="body" className="text-foreground flex-1">
              {label}
            </Text>
          </View>
        ))}
      </View>

      {picks.length > 0 && (
        <View className="mb-6">
          <Text
            variant="caption"
            className="font-semibold uppercase tracking-widest mb-2"
          >
            Handpicked for you
          </Text>
          <View className="gap-2">
            {picks.map((movie) => (
              <View
                key={movie.id}
                className="flex-row items-center gap-3 bg-card border border-border rounded-md p-2"
              >
                <Image
                  source={
                    movie.medium_cover_image
                      ? { uri: movie.medium_cover_image }
                      : undefined
                  }
                  className="w-10 h-14 rounded-md bg-muted"
                  resizeMode="cover"
                />
                <View className="flex-1 gap-0.5">
                  <Text
                    variant="headline"
                    className="text-foreground"
                    numberOfLines={1}
                  >
                    {movie.title}
                  </Text>
                  <Text variant="caption">
                    {[
                      movie.year || undefined,
                      typeof movie.genres?.[0] === "string"
                        ? movie.genres[0]
                        : undefined,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </Text>
                </View>
                <CueBadge compact />
              </View>
            ))}
          </View>
          <Text variant="caption" className="mt-2">
            Cues are my handpicked titles. The shelf grows over time, and you
            can turn Cues off any time in{" "}
            <SettingsLink focus="cues" label="Open Cues settings">
              Settings
            </SettingsLink>
            .
          </Text>
        </View>
      )}

      <Text className="text-[13px] leading-[18px] font-semibold text-muted-foreground uppercase tracking-widest mb-2">
        Pick your interests
      </Text>
      <View className="mb-6">
        <TagSelectionSlide
          selectedTags={selectedTags}
          onToggleTag={onToggleTag}
        />
      </View>
    </ScrollView>
  );
};
