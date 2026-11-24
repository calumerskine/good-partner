import { View } from "react-native";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Colors } from "@/theme";
import { Icon, type IconName } from "./icon";

type MarkArtProps = {
  /** `plain` is the mark alone; the others add their badge. */
  kind: "error" | "offline" | "empty" | "plain";
};

const BADGE: Record<Exclude<MarkArtProps["kind"], "plain">, IconName> = {
  error: "warn",
  offline: "offline",
  empty: "sparkle",
};

/**
 * The two-shapes mark, large: the illustration for every empty, error and
 * offline state (`markArt` in the reference). A lavender disc and a ringed
 * disc overlap in a 132 x 96 box; the badge sits on the top-right edge with a
 * canvas-coloured ring so it reads as a sticker on the mark.
 */
export function MarkArt({ kind }: MarkArtProps) {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const colors = Colors[scheme];
  const badge = kind === "plain" ? null : BADGE[kind];

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width: 132, height: 96 }}
    >
      {/* The first disc is the wash on paper and the lavender face at night,
          where the wash would vanish into the card. */}
      <View
        className="bg-action-soft dark:bg-action-face-dark"
        style={{
          position: "absolute",
          top: 8,
          left: 0,
          width: 80,
          height: 80,
          borderRadius: 999,
        }}
      />
      <View
        className="border-content dark:border-content-dark"
        style={{
          position: "absolute",
          top: 8,
          left: 48,
          width: 80,
          height: 80,
          borderRadius: 999,
          borderWidth: 6,
        }}
      />
      {badge ? (
        // Outer 46: the 40 disc plus the 3px canvas ring on every side.
        <View
          className="items-center justify-center bg-canvas dark:bg-canvas-dark"
          style={{
            position: "absolute",
            right: -9,
            top: -7,
            width: 46,
            height: 46,
            borderRadius: 999,
          }}
        >
          <View
            className="items-center justify-center bg-card dark:bg-card-dark"
            style={{ width: 40, height: 40, borderRadius: 999 }}
          >
            <Icon
              name={badge}
              size={22}
              color={kind === "error" ? colors.danger : colors.content}
            />
          </View>
        </View>
      ) : null}
    </View>
  );
}
