import { router } from "expo-router";
import {
  ChevronLeft,
  ChevronRight,
  Globe,
  RefreshCw,
  Sparkles,
} from "lucide-react-native";
import { useState } from "react";
import {
  Image,
  Linking,
  ScrollView,
  StatusBar,
  TouchableOpacity,
  View,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import {
  GithubIcon,
  LinkedinIcon,
  TwitterIcon,
} from "@/components/ui/brand-icons";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { CreditLine } from "@/features/credits/components/CreditLine";
import { useCreditsStore } from "@/features/credits/creditsStore";
import { currentVersion } from "@/features/updates/manifest";
import {
  cancelDownload,
  checkForUpdates,
  installUpdate,
  sizeLabel,
  startDownload,
} from "@/features/updates/service";
import { useUpdatesStore } from "@/features/updates/store";
import {
  GITHUB_URL,
  LINKEDIN_URL,
  PORTFOLIO_URL,
  TMDB_ATTRIBUTION_URL,
  TWITTER_URL,
} from "@/lib/constants";
import { MAX_CONTENT_WIDTH } from "@/lib/responsive";
import { useThemeColors } from "@/lib/useThemeColors";

const AboutScreen = () => {
  // The last card clears the phone's navigation bar.
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const { version, versionCode } = currentVersion();
  const [checking, setChecking] = useState(false);
  const phase = useUpdatesStore((state) => state.phase);
  const manifest = useUpdatesStore((state) => state.manifest);
  const remoteSize = useUpdatesStore((state) => state.remoteSize);
  const progress = useUpdatesStore((state) => state.progress);
  const updateError = useUpdatesStore((state) => state.error);
  const percent = Math.round(progress * 100);
  // The permanent list, shown even when the credits toggle is off: the user
  // came here looking for it.
  const projects = useCreditsStore((state) => state.list).items;

  return (
    <View className="flex-1 bg-background">
      <StatusBar translucent backgroundColor="transparent" />
      <SafeAreaView edges={["top"]}>
        <View className="flex-row items-center gap-3 px-4 py-3">
          <TouchableOpacity
            onPress={() => router.back()}
            className="size-10 bg-muted/60 items-center justify-center rounded-xl border border-border/10"
          >
            <Icon as={ChevronLeft} size={20} className="text-foreground" />
          </TouchableOpacity>
          <Text variant="title" className="text-foreground">
            About
          </Text>
        </View>
      </SafeAreaView>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          width: "100%",
          maxWidth: MAX_CONTENT_WIDTH,
          alignSelf: "center",
          paddingHorizontal: 20,
          paddingTop: 16,
          paddingBottom: insets.bottom + 24,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View className="items-center mb-8">
          <View className="size-20 rounded-2xl bg-primary/15 items-center justify-center mb-4">
            <Image
              source={require("@/../public/core/icon.png")}
              className="w-full h-full rounded-2xl"
              resizeMode="contain"
            />
          </View>
          <Text className="text-2xl font-bold text-foreground">Cue</Text>
          <Text className="text-[15px] leading-[22px] text-muted-foreground mt-1">
            Version {version} (build {versionCode})
          </Text>
        </View>

        <Text className="text-[15px] leading-[22px] font-semibold text-muted-foreground mb-4 uppercase tracking-wider">
          About the App
        </Text>
        <View className="bg-card border border-border/50 rounded-xl p-5 mb-6">
          <Text className="text-[15px] leading-[22px] text-muted-foreground">
            Cue is a media streaming and download app that lets you discover
            movies and TV shows, stream or download them via torrents, and watch
            with subtitles. It also supports Chromecast.
          </Text>
        </View>

        <Text className="text-[15px] leading-[22px] font-semibold text-muted-foreground mb-4 uppercase tracking-wider">
          Credits
        </Text>
        <View className="bg-card border border-border/50 rounded-xl p-5 mb-6 gap-2">
          {/* Wording and link follow the TMDB attribution guide. */}
          <Text className="text-foreground text-[15px] leading-[22px] font-semibold">
            TMDB
          </Text>
          <Text className="text-[15px] leading-[22px] text-muted-foreground">
            This product uses the TMDB API but is not endorsed or certified by
            TMDB.
          </Text>
          <Button
            variant="link"
            className="self-start px-0"
            accessibilityLabel="TMDB logos and attribution"
            onPress={() => Linking.openURL(TMDB_ATTRIBUTION_URL)}
          >
            <Text>themoviedb.org · logos and attribution</Text>
          </Button>
        </View>

        <Text className="text-[15px] leading-[22px] font-semibold text-muted-foreground mb-4 uppercase tracking-wider">
          Made by
        </Text>
        <View className="bg-card border border-border/50 rounded-xl overflow-hidden mb-6">
          <TouchableOpacity
            onPress={() => router.push("/(tabs)/settings/attributions")}
            activeOpacity={0.7}
            accessibilityLabel="Karume Labs, credits for my other projects"
            className="flex-row items-center justify-between p-5"
          >
            <View className="flex-row items-center gap-4 flex-1">
              <View className="size-10 rounded-xl bg-primary/10 items-center justify-center">
                <Icon as={Sparkles} className="text-primary" size={20} />
              </View>
              <View className="flex-1">
                <Text className="text-[17px] leading-[24px] font-semibold text-foreground">
                  Karume Labs
                </Text>
                <Text className="text-[13px] leading-[18px] text-muted-foreground">
                  Credits for my other projects
                </Text>
              </View>
            </View>
            <Icon
              as={ChevronRight}
              className="text-muted-foreground/50"
              size={18}
            />
          </TouchableOpacity>
        </View>

        <Text className="text-[15px] leading-[22px] font-semibold text-muted-foreground mb-4 uppercase tracking-wider">
          My other projects
        </Text>
        <View className="bg-card border border-border/50 rounded-xl overflow-hidden mb-6">
          {projects.map((project, index) => (
            <View
              key={project.id}
              className={index > 0 ? "border-t border-border/10" : ""}
            >
              <CreditLine item={project} className="p-5" />
            </View>
          ))}
        </View>

        <Text className="text-[15px] leading-[22px] font-semibold text-muted-foreground mb-4 uppercase tracking-wider">
          Updates
        </Text>
        <View className="bg-card border border-border/50 rounded-xl overflow-hidden mb-6">
          {/* The same life cycle as the dialog, in one row: what is happening,
              and the one button that moves it on. */}
          <TouchableOpacity
            onPress={async () => {
              if (checking || phase === "downloading") return;
              setChecking(true);
              await checkForUpdates(true);
              setChecking(false);
            }}
            activeOpacity={phase === "available" || phase === "ready" ? 1 : 0.7}
            className="flex-row items-center justify-between p-5"
          >
            <View className="flex-row items-center gap-4 flex-1">
              <View className="size-10 rounded-xl bg-primary/10 items-center justify-center">
                <Icon as={RefreshCw} className="text-primary" size={20} />
              </View>
              <View className="flex-1">
                <Text className="text-[17px] leading-[24px] font-semibold text-foreground">
                  {phase === "available" && manifest
                    ? `Version ${manifest.version} is ready`
                    : phase === "downloading"
                      ? `Downloading update · ${percent}%`
                      : phase === "ready"
                        ? "Update downloaded"
                        : "Check for updates"}
                </Text>
                <Text className="text-[13px] leading-[18px] text-muted-foreground">
                  {checking || phase === "checking"
                    ? "Asking the update server…"
                    : phase === "available"
                      ? `${sizeLabel(remoteSize)} · tap to download`
                      : phase === "downloading"
                        ? "Tap Cancel to stop the download"
                        : phase === "ready"
                          ? "Tap to install it"
                          : phase === "error"
                            ? (updateError ?? "The server did not answer.")
                            : `You are on ${version} (${versionCode}). Cue checks at each start.`}
                </Text>
              </View>
            </View>
          </TouchableOpacity>

          {phase === "downloading" && (
            <View className="px-5 pb-4">
              <View className="h-2 overflow-hidden rounded-full bg-muted">
                <View
                  className="h-full rounded-full bg-primary"
                  style={{ width: `${Math.max(2, percent)}%` }}
                />
              </View>
              <TouchableOpacity
                onPress={cancelDownload}
                className="self-start pt-3"
                accessibilityRole="button"
                accessibilityLabel="Cancel the update download"
              >
                <Text className="text-[13px] leading-[18px] font-semibold text-destructive">
                  Cancel download
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {phase === "available" && manifest?.notes?.length ? (
            <View className="px-5 pb-4 gap-1">
              {manifest.notes.map((note) => (
                <Text
                  key={note}
                  className="text-[13px] leading-[18px] text-muted-foreground"
                >
                  • {note}
                </Text>
              ))}
            </View>
          ) : null}

          {(phase === "available" ||
            phase === "ready" ||
            phase === "error") && (
            <View className="flex-row gap-3 px-5 pb-5">
              <Button
                className="flex-1 min-h-11 rounded-md"
                onPress={() => {
                  if (phase === "available") void startDownload();
                  else if (phase === "ready") void installUpdate(() => {});
                  else void checkForUpdates(true);
                }}
              >
                <Text className="text-[15px] leading-[22px] font-bold text-primary-foreground">
                  {phase === "available"
                    ? `Download ${sizeLabel(remoteSize)}`
                    : phase === "ready"
                      ? "Install now"
                      : "Try again"}
                </Text>
              </Button>
            </View>
          )}
        </View>

        <Text className="text-[15px] leading-[22px] font-semibold text-muted-foreground mb-4 uppercase tracking-wider">
          Links
        </Text>
        <View className="bg-card border border-border/50 rounded-xl overflow-hidden">
          <TouchableOpacity
            onPress={() => Linking.openURL(PORTFOLIO_URL)}
            activeOpacity={0.7}
            className="flex-row items-center justify-between p-5 border-b border-border/10"
          >
            <View className="flex-row items-center gap-4">
              <View className="size-10 rounded-xl bg-primary/10 items-center justify-center">
                <Icon as={Globe} className="text-primary" size={20} />
              </View>
              <View>
                <Text className="text-[17px] leading-[24px] font-semibold text-foreground">
                  Portfolio
                </Text>
                <Text className="text-[13px] leading-[18px] text-muted-foreground">
                  karume.one
                </Text>
              </View>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => Linking.openURL(GITHUB_URL)}
            activeOpacity={0.7}
            className="flex-row items-center justify-between p-5 border-b border-border/10"
          >
            <View className="flex-row items-center gap-4">
              <View className="size-10 rounded-xl bg-primary/10 items-center justify-center">
                <GithubIcon color={colors.primary} size={20} />
              </View>
              <View>
                <Text className="text-[17px] leading-[24px] font-semibold text-foreground">
                  GitHub
                </Text>
                <Text className="text-[13px] leading-[18px] text-muted-foreground">
                  @karume-labs
                </Text>
              </View>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => Linking.openURL(LINKEDIN_URL)}
            activeOpacity={0.7}
            className="flex-row items-center justify-between p-5 border-b border-border/10"
          >
            <View className="flex-row items-center gap-4">
              <View className="size-10 rounded-xl bg-primary/10 items-center justify-center">
                <LinkedinIcon color={colors.primary} size={20} />
              </View>
              <View>
                <Text className="text-[17px] leading-[24px] font-semibold text-foreground">
                  LinkedIn
                </Text>
                <Text className="text-[13px] leading-[18px] text-muted-foreground">
                  Daniel Karume
                </Text>
              </View>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => Linking.openURL(TWITTER_URL)}
            activeOpacity={0.7}
            className="flex-row items-center justify-between p-5"
          >
            <View className="flex-row items-center gap-4">
              <View className="size-10 rounded-xl bg-primary/10 items-center justify-center">
                <TwitterIcon color={colors.primary} size={20} />
              </View>
              <View>
                <Text className="text-[17px] leading-[24px] font-semibold text-foreground">
                  Twitter
                </Text>
                <Text className="text-[13px] leading-[18px] text-muted-foreground">
                  @karume_lab
                </Text>
              </View>
            </View>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
};

export default AboutScreen;
