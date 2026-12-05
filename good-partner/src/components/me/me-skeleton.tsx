import type { ReactNode } from "react";
import { View } from "react-native";
import { Skeleton, SkeletonGroup } from "@/components/ui/skeleton";

/**
 * The tab while it loads: the identity card and the graph's card, as blocks. Held back by a beat, so a fast read
 * never flashes it, then it pulses as one (`skeleton-pulse`, the kit's).
 */
export function MeSkeleton({ label }: { label: string }): ReactNode {
  return (
    <SkeletonGroup label={label} className="gap-[24px]">
      <View className="gap-[16px] rounded-[22px] bg-canvas-subtle px-[20px] py-[22px] dark:bg-canvas-subtle-dark">
        <View className="flex-row items-center gap-[14px]">
          <Skeleton className="h-[56px] w-[56px] rounded-[18px] bg-canvas dark:bg-canvas-dark" />
          <Skeleton className="h-[22px] w-[60%] rounded-[8px] bg-canvas dark:bg-canvas-dark" />
        </View>
        <View className="flex-row gap-[8px]">
          <Skeleton className="h-[76px] flex-1 rounded-[16px] bg-canvas dark:bg-canvas-dark" />
          <Skeleton className="h-[76px] flex-1 rounded-[16px] bg-canvas dark:bg-canvas-dark" />
          <Skeleton className="h-[76px] flex-1 rounded-[16px] bg-canvas dark:bg-canvas-dark" />
        </View>
      </View>
      <Skeleton className="h-[300px] rounded-[20px]" />
    </SkeletonGroup>
  );
}
