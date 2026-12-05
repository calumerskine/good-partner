import { View } from "react-native";
import { Skeleton, SkeletonGroup } from "@/components/ui/skeleton";
import { useCopy } from "@/hooks/use-copy";

/**
 * Today while it loads or the store has not answered (07 §4.11; the lab's `pending` body): the header's shapes (a
 * pill, a title, an intent, five tiles), a card and a button, pulsing as one. For the first `delay.spinner` only
 * paper shows, so a fast load never flashes it.
 */
export function TodaySkeleton() {
  const copy = useCopy();
  return (
    <SkeletonGroup label={copy.chrome.loadingLabel} className="gap-[24px]">
      <View className="gap-[14px]">
        <Skeleton className="h-[46px] w-[52%] rounded-[16px]" />
        <View className="gap-[8px]">
          <Skeleton className="h-[30px] w-[64%] rounded-[8px]" />
          <Skeleton className="h-[20px] w-[92%] rounded-[8px]" />
        </View>
        <View className="flex-row gap-[10px]">
          <Skeleton className="h-[60px] flex-1 rounded-[16px]" />
          <Skeleton className="h-[60px] flex-1 rounded-[16px]" />
          <Skeleton className="h-[60px] flex-1 rounded-[16px]" />
          <Skeleton className="h-[60px] flex-1 rounded-[16px]" />
          <Skeleton className="h-[60px] flex-1 rounded-[16px]" />
        </View>
      </View>
      <Skeleton className="h-[300px] rounded-[20px]" />
      <Skeleton className="h-[56px] rounded-[24px]" />
    </SkeletonGroup>
  );
}
