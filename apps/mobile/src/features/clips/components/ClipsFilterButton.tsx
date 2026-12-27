import {
  BottomSheetBackdrop,
  type BottomSheetBackdropProps,
  BottomSheetScrollView,
} from "@gorhom/bottom-sheet";
import { ListFilterIcon } from "lucide-react-native";
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { TouchableOpacity, View } from "react-native";
import { Badge } from "@/components/ui/badge";
import { BottomSheetModal } from "@/components/ui/bottom-sheet-modal";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import { setOverlayOpen } from "@/lib/overlayGate";
import { useBottomInset } from "@/lib/safeArea";
import { useThemeColors } from "@/lib/useThemeColors";

export type ClipKindFilter = "all" | "video" | "photo";
export type ClipOriginFilter = "all" | "mine" | "shared";

interface ClipsFilterButtonProps {
  likedOnly: boolean;
  categoryId: string | null;
  kind: ClipKindFilter;
  origin: ClipOriginFilter;
  categories: { id: string; name: string }[];
  onChange: (next: {
    likedOnly: boolean;
    categoryId: string | null;
    kind: ClipKindFilter;
    origin: ClipOriginFilter;
  }) => void;
}

interface Draft {
  likedOnly: boolean;
  categoryId: string | null;
  kind: ClipKindFilter;
  origin: ClipOriginFilter;
}

// Filter icon for the Clips search bar: likes and categories in one
// bottom sheet, the same way the home filter works.
const ClipsFilterButton = ({
  likedOnly,
  categoryId,
  kind,
  origin,
  categories,
  onChange,
}: ClipsFilterButtonProps) => {
  const colors = useThemeColors();
  const sheetBottom = useBottomInset();
  const bottomSheetRef = useRef<BottomSheetModal>(null);
  const overlayId = useId();
  useEffect(() => () => setOverlayOpen(overlayId, false), [overlayId]);

  const snapPoints = useMemo(() => ["55%"], []);
  const [draft, setDraft] = useState<Draft>({
    likedOnly,
    categoryId,
    kind,
    origin,
  });

  const appliedCount =
    (likedOnly ? 1 : 0) +
    (categoryId ? 1 : 0) +
    (kind !== "all" ? 1 : 0) +
    (origin !== "all" ? 1 : 0);
  const draftCount =
    (draft.likedOnly ? 1 : 0) +
    (draft.categoryId ? 1 : 0) +
    (draft.kind !== "all" ? 1 : 0) +
    (draft.origin !== "all" ? 1 : 0);

  const handleOpenPress = useCallback(() => {
    setDraft({ likedOnly, categoryId, kind, origin });
    bottomSheetRef.current?.present();
  }, [likedOnly, categoryId, kind, origin]);

  const handleApply = useCallback(() => {
    onChange(draft);
    bottomSheetRef.current?.dismiss();
  }, [draft, onChange]);

  const handleReset = useCallback(() => {
    setDraft({
      likedOnly: false,
      categoryId: null,
      kind: "all",
      origin: "all",
    });
    onChange({
      likedOnly: false,
      categoryId: null,
      kind: "all",
      origin: "all",
    });
  }, [onChange]);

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
    <View>
      <View>
        <HelpTouchable
          help={HELP.filterClips}
          onPress={handleOpenPress}
          accessibilityRole="button"
          accessibilityLabel="Filter clips"
          className="bg-card size-12 rounded-md border border-border items-center justify-center"
        >
          <Icon as={ListFilterIcon} className="text-foreground" size={18} />
        </HelpTouchable>
        {appliedCount > 0 && (
          <View className="absolute -top-1 -right-1 bg-primary rounded-md size-4 items-center justify-center">
            <Text className="text-primary-foreground text-[13px] leading-[18px] font-bold">
              {appliedCount}
            </Text>
          </View>
        )}
      </View>

      <BottomSheetModal
        ref={bottomSheetRef}
        stackBehavior="push"
        snapPoints={snapPoints}
        enablePanDownToClose
        onChange={(index) => setOverlayOpen(overlayId, index >= 0)}
        index={0}
        backdropComponent={renderBackdrop}
        backgroundStyle={{ backgroundColor: colors.popover }}
        handleIndicatorStyle={{ backgroundColor: colors.border }}
      >
        <View style={{ flex: 1, paddingBottom: sheetBottom }}>
          <BottomSheetScrollView
            contentContainerStyle={{
              paddingHorizontal: 24,
              paddingBottom: 16,
            }}
            showsVerticalScrollIndicator={false}
          >
            <View className="flex-row items-center justify-between mb-6 mt-2">
              <Text variant="title" className="text-foreground">
                Filters
              </Text>
              <TouchableOpacity onPress={handleReset} hitSlop={8}>
                <Text className="text-muted-foreground text-[15px] leading-[22px] font-medium">
                  Reset
                </Text>
              </TouchableOpacity>
            </View>

            <Section label="Type">
              <View className="flex-row flex-wrap gap-2">
                <Chip
                  label="All"
                  selected={draft.kind === "all"}
                  onPress={() => setDraft((prev) => ({ ...prev, kind: "all" }))}
                />
                <Chip
                  label="Videos"
                  selected={draft.kind === "video"}
                  onPress={() =>
                    setDraft((prev) => ({ ...prev, kind: "video" }))
                  }
                />
                <Chip
                  label="Photos"
                  selected={draft.kind === "photo"}
                  onPress={() =>
                    setDraft((prev) => ({ ...prev, kind: "photo" }))
                  }
                />
              </View>
            </Section>

            <Section label="Source">
              <View className="flex-row flex-wrap gap-2">
                <Chip
                  label="All"
                  selected={draft.origin === "all"}
                  onPress={() =>
                    setDraft((prev) => ({ ...prev, origin: "all" }))
                  }
                />
                <Chip
                  label="Mine"
                  selected={draft.origin === "mine"}
                  onPress={() =>
                    setDraft((prev) => ({ ...prev, origin: "mine" }))
                  }
                />
                <Chip
                  label="From shared"
                  selected={draft.origin === "shared"}
                  onPress={() =>
                    setDraft((prev) => ({ ...prev, origin: "shared" }))
                  }
                />
              </View>
            </Section>

            <Section label="Show">
              <View className="flex-row flex-wrap gap-2">
                <Chip
                  label="All moments"
                  selected={!draft.likedOnly}
                  onPress={() =>
                    setDraft((prev) => ({ ...prev, likedOnly: false }))
                  }
                />
                <Chip
                  label="Liked only"
                  selected={draft.likedOnly}
                  onPress={() =>
                    setDraft((prev) => ({ ...prev, likedOnly: true }))
                  }
                />
              </View>
            </Section>

            <Section label="Category">
              <View className="flex-row flex-wrap gap-2">
                <Chip
                  label="All"
                  selected={draft.categoryId === null}
                  onPress={() =>
                    setDraft((prev) => ({ ...prev, categoryId: null }))
                  }
                />
                {categories.map((category) => (
                  <Chip
                    key={category.id}
                    label={category.name}
                    selected={draft.categoryId === category.id}
                    onPress={() =>
                      setDraft((prev) => ({
                        ...prev,
                        categoryId: category.id,
                      }))
                    }
                  />
                ))}
              </View>
            </Section>
          </BottomSheetScrollView>
          <View className="border-t border-border/40 px-6 pt-3">
            <TouchableOpacity
              onPress={handleApply}
              className="h-12 bg-primary rounded-md items-center justify-center"
            >
              <Text className="text-primary-foreground font-bold text-[15px] leading-[22px]">
                {draftCount > 0
                  ? `Apply ${draftCount} filter${draftCount > 1 ? "s" : ""}`
                  : "Apply"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </BottomSheetModal>
    </View>
  );
};

const Section = ({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) => (
  <View className="mb-6">
    <Text className="text-muted-foreground text-[13px] leading-[18px] font-semibold uppercase tracking-widest mb-3">
      {label}
    </Text>
    {children}
  </View>
);

const Chip = ({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) => (
  <TouchableOpacity onPress={onPress} activeOpacity={0.7}>
    <Badge
      variant={selected ? "default" : "outline"}
      className={
        selected
          ? "min-h-9 px-4 rounded-xs"
          : "min-h-9 px-4 rounded-xs border-border/50"
      }
    >
      <Text className="text-[15px] leading-[22px]">{label}</Text>
    </Badge>
  </TouchableOpacity>
);

export default ClipsFilterButton;
