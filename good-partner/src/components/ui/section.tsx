import { View } from "react-native";
import { ThemedText } from "@/components/themed-text";
import { cn } from "@/utils/cn";

type SectionProps = {
  /** Overline naming the block. Omit for an unlabelled block. */
  label?: string;
  /** Pinned to the label's right — a count, a total. */
  meta?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
};

/**
 * One block of a page: an overline label, a 12px gap, the content. No rule
 * above it — the paper and the white cards already separate blocks, and the
 * page's rhythm comes from the gap the screen puts between them.
 */
export function Section({ label, meta, children, className }: SectionProps) {
  return (
    <View className={cn("gap-[12px]", className)}>
      {label || meta ? (
        <View className="flex-row items-center justify-between gap-[12px]">
          {label ? (
            <ThemedText
              type="overline"
              className="shrink text-content-muted dark:text-content-muted-dark"
            >
              {label}
            </ThemedText>
          ) : (
            <View />
          )}
          {meta}
        </View>
      ) : null}
      {children}
    </View>
  );
}
