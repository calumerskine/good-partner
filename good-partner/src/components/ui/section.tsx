import { View } from "react-native";
import { ThemedText } from "@/components/themed-text";
import { cn } from "@/utils/cn";

type SectionProps = {
  /** Mono eyebrow naming the block. Omit for an unlabelled divided block. */
  label?: string;
  /** Pinned to the label's right — a count, a total. */
  meta?: React.ReactNode;
  children: React.ReactNode;
  /** First block on a screen: no rule above it, nothing to divide from. */
  first?: boolean;
  className?: string;
};

/**
 * One block of a page, opened by a hairline rule and a mono label.
 *
 * This is the system's only sectioning device. Cards are the exception, not the
 * rule — a page of boxes reads as a dashboard, where a page of ruled blocks
 * reads as a document, which is what this app is.
 */
export function Section({
  label,
  meta,
  children,
  first = false,
  className,
}: SectionProps) {
  return (
    <View
      className={cn(
        "gap-3",
        !first && "border-t border-border dark:border-border-dark pt-5",
        className,
      )}
    >
      {label || meta ? (
        <View className="flex-row items-center justify-between gap-3">
          {label ? (
            <ThemedText
              type="labelMono"
              className="flex-shrink text-content-muted dark:text-content-muted-dark"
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
