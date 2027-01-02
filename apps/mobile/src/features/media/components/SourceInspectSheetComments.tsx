import { View } from "react-native";
import { ExpandableText } from "@/components/ui/ExpandableText";
import { Text } from "@/components/ui/Text";
import type { SourceDetails } from "@/services/torrents/source-details";

interface SourceInspectSheetCommentsProps {
  details: SourceDetails;
  loading: boolean;
}

export const SourceInspectSheetComments = ({
  details,
  loading,
}: SourceInspectSheetCommentsProps) => {
  const hasNotes = Boolean(details.notes);
  const hasComments = details.comments.length > 0;
  return (
    <View className="mt-4">
      <Text className="text-muted-foreground text-[13px] leading-[18px] font-semibold uppercase tracking-widest mb-2">
        Comments
      </Text>
      <View className="gap-3 rounded-md border border-border/70 bg-muted/60 px-3 py-2.5">
        {hasNotes && (
          <View>
            <Text className="text-muted-foreground text-[11px] leading-[14px] font-semibold uppercase">
              Notes
            </Text>
            <ExpandableText
              className="mt-1 text-foreground text-[13px] leading-[18px]"
              collapsedLines={4}
              toggleClassName="mt-1.5 self-start"
              moreAccessibilityLabel="Read more notes"
              lessAccessibilityLabel="Show less notes"
            >
              {details.notes ?? ""}
            </ExpandableText>
          </View>
        )}
        {hasComments &&
          details.comments.map((comment) => (
            <View key={`${comment.author ?? "comment"}-${comment.text}`}>
              {comment.author ? (
                <Text className="text-muted-foreground text-[11px] leading-[14px] font-semibold">
                  {comment.author}
                </Text>
              ) : null}
              <Text
                numberOfLines={4}
                className="mt-0.5 text-foreground text-[13px] leading-[18px]"
              >
                {comment.text}
              </Text>
            </View>
          ))}
        {!hasNotes && !hasComments && (
          <Text className="text-muted-foreground text-[13px] leading-[18px]">
            {loading
              ? "Loading…"
              : details.commentCount
                ? `${details.commentCount} ${details.commentCount === 1 ? "comment" : "comments"}`
                : "No comments."}
          </Text>
        )}
      </View>
    </View>
  );
};
