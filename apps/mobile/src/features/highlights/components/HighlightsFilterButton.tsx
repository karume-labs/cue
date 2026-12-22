import {
  BottomSheetBackdrop,
  type BottomSheetBackdropProps,
  BottomSheetModal,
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
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { setOverlayOpen } from "@/lib/overlayGate";
import { useBottomInset } from "@/lib/safeArea";
import { useThemeColors } from "@/lib/useThemeColors";

interface HighlightsFilterButtonProps {
  likedOnly: boolean;
  categoryId: string | null;
  categories: { id: string; name: string }[];
  onChange: (next: { likedOnly: boolean; categoryId: string | null }) => void;
}

interface Draft {
  likedOnly: boolean;
  categoryId: string | null;
}

// Filter icon for the Highlights search bar: likes and categories in one
// bottom sheet, the same way the home filter works.
const HighlightsFilterButton = ({
  likedOnly,
  categoryId,
  categories,
  onChange,
}: HighlightsFilterButtonProps) => {
  const colors = useThemeColors();
  const sheetBottom = useBottomInset();
  const bottomSheetRef = useRef<BottomSheetModal>(null);
  const overlayId = useId();
  useEffect(() => () => setOverlayOpen(overlayId, false), [overlayId]);

  const snapPoints = useMemo(() => ["55%"], []);
  const [draft, setDraft] = useState<Draft>({ likedOnly, categoryId });

  const appliedCount = (likedOnly ? 1 : 0) + (categoryId ? 1 : 0);
  const draftCount = (draft.likedOnly ? 1 : 0) + (draft.categoryId ? 1 : 0);

  const handleOpenPress = useCallback(() => {
    setDraft({ likedOnly, categoryId });
    bottomSheetRef.current?.present();
  }, [likedOnly, categoryId]);

  const handleApply = useCallback(() => {
    onChange(draft);
    bottomSheetRef.current?.dismiss();
  }, [draft, onChange]);

  const handleReset = useCallback(() => {
    setDraft({ likedOnly: false, categoryId: null });
    onChange({ likedOnly: false, categoryId: null });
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
        <TouchableOpacity
          onPress={handleOpenPress}
          accessibilityRole="button"
          accessibilityLabel="Filter highlights"
          className="bg-card size-12 rounded-xl border border-border items-center justify-center"
        >
          <Icon as={ListFilterIcon} className="text-foreground" size={18} />
        </TouchableOpacity>
        {appliedCount > 0 && (
          <View className="absolute -top-1 -right-1 bg-primary rounded-full size-4 items-center justify-center">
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
        <BottomSheetScrollView
          contentContainerStyle={{
            paddingHorizontal: 24,
            paddingBottom: sheetBottom,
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

          <TouchableOpacity
            onPress={handleApply}
            className="h-12 bg-primary rounded-md items-center justify-center mt-2"
          >
            <Text className="text-primary-foreground font-bold text-[15px] leading-[22px]">
              {draftCount > 0
                ? `Apply ${draftCount} filter${draftCount > 1 ? "s" : ""}`
                : "Apply"}
            </Text>
          </TouchableOpacity>
        </BottomSheetScrollView>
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

export default HighlightsFilterButton;
