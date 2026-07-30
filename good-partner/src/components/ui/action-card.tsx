import { View } from "react-native";
import { ThemedText } from "@/components/themed-text";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Colors } from "@/theme";
import { cn } from "@/utils/cn";
import { resolveVisualStyle, type VisualStyle } from "@/utils/theme/visual-style";

type ActionCardProps = {
  /** Small mono label above the title, e.g. "Today's action". */
  eyebrow?: string;
  /** Pinned to the eyebrow's right — the duration, a status tag. */
  meta?: React.ReactNode;
  title: string;
  body?: string;
  /** The "why this matters" note, set off by a rule in the accent colour. */
  aside?: { label?: string; body: string } | null;
  /** The primary CTA. */
  footer?: React.ReactNode;
  /** Per-item overrides authored in Sanity. */
  style?: VisualStyle | null;
  className?: string;
};

/**
 * The day's action, set as an editorial page rather than a boxed card: the
 * title is the largest thing on the screen and everything else is a rule and
 * a label around it.
 *
 * With no tint authored it sits directly on the canvas — the CTA is then the
 * only filled shape, so the eye goes to the thing you have to do. A tinted
 * item boxes itself instead, which is the exception an editor reaches for to
 * mark one action out from the others.
 */
export function ActionCard({
  eyebrow,
  meta,
  title,
  body,
  aside,
  footer,
  style,
  className,
}: ActionCardProps) {
  const scheme = useColorScheme();
  const visual = resolveVisualStyle(style);
  const accent = Colors[scheme === "dark" ? "dark" : "light"][visual.accentToken];
  const tinted = visual.surfaceClass !== "bg-surface dark:bg-surface-dark";

  return (
    <View
      className={cn(
        "gap-5",
        tinted &&
          `rounded-card border border-border dark:border-border-dark p-5 ${visual.surfaceClass}`,
        className,
      )}
    >
      {eyebrow || meta ? (
        <View className="flex-row items-center justify-between gap-3">
          {eyebrow ? (
            <ThemedText
              type="labelMono"
              className="flex-shrink text-content-muted dark:text-content-muted-dark"
            >
              {eyebrow}
            </ThemedText>
          ) : (
            <View />
          )}
          {meta}
        </View>
      ) : null}

      <View className="gap-3">
        <ThemedText type={visual.headingType}>{title}</ThemedText>
        {body ? (
          <ThemedText type="bodySans" className="text-content dark:text-content-dark">
            {body}
          </ThemedText>
        ) : null}
      </View>

      {aside ? (
        <View
          className="gap-2 pl-4"
          style={{ borderLeftWidth: 2, borderLeftColor: accent }}
        >
          {aside.label ? (
            <ThemedText
              type="labelMono"
              className="text-content-muted dark:text-content-muted-dark"
            >
              {aside.label}
            </ThemedText>
          ) : null}
          <ThemedText
            type="bodySans"
            className="text-content-muted dark:text-content-muted-dark"
          >
            {aside.body}
          </ThemedText>
        </View>
      ) : null}

      {footer}
    </View>
  );
}
