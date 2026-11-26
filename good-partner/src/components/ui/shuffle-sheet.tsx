import { Pressable, View } from "react-native";
import { Rise } from "@/components/animation";
import { ThemedText } from "@/components/themed-text";
import { useChrome } from "@/hooks/use-app-config";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Families } from "@/theme";
import { cn } from "@/utils/cn";
import { haptics } from "@/utils/haptics";
import { DimensionLabel, DimensionToken } from "./dimension-token";
import { InlineNotice } from "./inline-notice";
import { Skeleton, SkeletonGroup } from "./skeleton";
import { Spinner } from "./spinner";

/** A later day of the week whose card can be taken today. */
export type ShuffleOption = {
  day: number;
  title: string;
  dimensionId: string | null;
  /** The dimension's configured name; "" draws none. */
  dimensionName: string;
  /** "Day 4 · 10 min". */
  meta: string;
};

export type ShuffleSheetProps = {
  /** "Pick another from week 2": the heading and the sheet's spoken name. */
  title: string;
  /** The options' titles are still being read. */
  loading: boolean;
  options: ShuffleOption[];
  /** The day whose card is being taken: its row spins, the rest wait. */
  savingDay: number | null;
  /** A failed shuffle, above the rows that will retry it. */
  notice: string | null;
  onPick(day: number): void;
};

/**
 * Today's shuffle (inside `Sheet`, which owns the scrim, grabber and close
 * button): the week's later cards as rows — token, title, dimension and day.
 * A press takes that card for today; its day takes today's, so the week still
 * holds every card. The sheet closes when the write lands.
 */
export function ShuffleSheet({ title, loading, options, savingDay, notice, onPick }: ShuffleSheetProps) {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const chrome = useChrome();
  const saving = savingDay !== null;
  return (
    <>
      {/* Clear of the close button the sheet pins to the top right. */}
      <View className="min-h-[44px] justify-center pr-[56px] pt-[12px]">
        <ThemedText type="heading" accessibilityRole="header">
          {title}
        </ThemedText>
      </View>
      {notice ? <InlineNotice message={notice} /> : null}
      {loading ? (
        <SkeletonGroup label={chrome.loading} className="gap-[10px]">
          <Skeleton className="h-[76px] rounded-[16px]" />
          <Skeleton className="h-[76px] rounded-[16px]" />
        </SkeletonGroup>
      ) : (
        <Rise>
          <View className="gap-[10px]">
            {options.map((o) => (
              <Pressable
                key={o.day}
                accessibilityRole="button"
                accessibilityLabel={[o.title, o.dimensionName, o.meta].filter(Boolean).join(", ")}
                accessibilityState={{ disabled: saving, busy: savingDay === o.day }}
                disabled={saving}
                onPressIn={() => haptics.tap()}
                onPress={() => onPick(o.day)}
                className={cn(
                  "flex-row items-center gap-[14px] rounded-[16px] border-[2px] border-card-ledge bg-card px-[14px] py-[12px] active:opacity-80 dark:border-card-ledge-dark dark:bg-card-dark",
                  saving && savingDay !== o.day && "opacity-50",
                )}
              >
                <DimensionToken dimensionId={o.dimensionId} size={40} />
                <View className="flex-1 gap-[4px]">
                  <ThemedText type="label" numberOfLines={2}>
                    {o.title}
                  </ThemedText>
                  <View className="flex-row flex-wrap items-center gap-x-[10px] gap-y-[2px]">
                    <DimensionLabel dimensionId={o.dimensionId} name={o.dimensionName} />
                    <ThemedText
                      type="caption"
                      className="text-[13px] leading-[16px] text-content-muted dark:text-content-muted-dark"
                    >
                      {o.meta}
                    </ThemedText>
                  </View>
                </View>
                {savingDay === o.day ? <Spinner color={Families.action[scheme].face} /> : null}
              </Pressable>
            ))}
          </View>
        </Rise>
      )}
    </>
  );
}
