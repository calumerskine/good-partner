import {
  ScrollView,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ScreenGutter, Spacing } from "@/theme";
import { cn } from "@/utils/cn";

const ALL_EDGES: ("top" | "bottom" | "left" | "right")[] = [
  "top",
  "bottom",
  "left",
  "right",
];

type PaddingProp =
  | number
  | { x?: number; y?: number; top?: number; bottom?: number };

type ScreenProps = {
  children: React.ReactNode;
  /** Which edges to inset with safe area. Default: all four. */
  edges?: ("top" | "bottom" | "left" | "right")[];
  /** Wrap content in a ScrollView. Default: false (static View). */
  scroll?: boolean;
  /** Forwarded to ScrollView's contentContainerStyle. No-op when scroll=false. */
  contentContainerStyle?: StyleProp<ViewStyle>;
  /**
   * Padding added on top of safe area insets.
   * Pass a number to apply equally on all sides, or an object:
   *   x → left + right, y → top + bottom, top/bottom/left/right override x/y.
   * Left and right default to `ScreenGutter` unless given.
   */
  padding?: PaddingProp;
  /** Applied to the outer container View (can override flex, background, etc.). */
  style?: StyleProp<ViewStyle>;
  /** Rendered absolutely behind all content with pointerEvents=none. */
  background?: React.ReactNode;
  /** Extra spacing added below the bottom safe area inset (e.g. for a tab bar). */
  bottomInset?: number;
  /**
   * The screen's main action, pinned below the content at the screen gutter
   * and clear of the home indicator. The content scrolls behind it; the bottom
   * safe-area inset moves from the content to the footer.
   */
  footer?: React.ReactNode;
};

function resolvePadding(p: PaddingProp | undefined) {
  if (typeof p === "number") return { top: p, bottom: p, left: p, right: p };
  return {
    top: p?.top ?? p?.y ?? 0,
    bottom: p?.bottom ?? p?.y ?? 0,
    left: p?.x ?? ScreenGutter,
    right: p?.x ?? ScreenGutter,
  };
}

export function Screen({
  children,
  edges = ALL_EDGES,
  scroll = false,
  contentContainerStyle,
  padding,
  style,
  background,
  bottomInset = 0,
  footer,
}: ScreenProps) {
  const insets = useSafeAreaInsets();
  const pad = resolvePadding(padding);
  const bottomSafe =
    (edges.includes("bottom") ? insets.bottom : 0) + bottomInset;

  const insetStyle = {
    paddingTop: (edges.includes("top") ? insets.top : 0) + pad.top,
    paddingBottom: (footer ? 0 : bottomSafe) + pad.bottom,
    paddingLeft: (edges.includes("left") ? insets.left : 0) + pad.left,
    paddingRight: (edges.includes("right") ? insets.right : 0) + pad.right,
  };

  const flatStyle = StyleSheet.flatten(style);
  const showCanvasBg =
    !background && flatStyle?.backgroundColor !== "transparent";

  return (
    <View
      className={
        showCanvasBg ? "flex-1 bg-canvas dark:bg-canvas-dark" : "flex-1"
      }
      style={style}
    >
      {background ? (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          {background}
        </View>
      ) : null}
      <View
        style={insetStyle}
        className={
          showCanvasBg ? "flex-1 bg-canvas dark:bg-canvas-dark" : "flex-1"
        }
      >
        {scroll ? (
          <ScrollView
            className="flex-1"
            style={
              showCanvasBg ? undefined : { backgroundColor: "transparent" }
            }
            contentContainerStyle={contentContainerStyle}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            automaticallyAdjustKeyboardInsets
          >
            {children}
          </ScrollView>
        ) : (
          <View className="flex-1">{children}</View>
        )}
      </View>
      {footer ? (
        <View
          className={cn(
            "gap-4 pt-4",
            showCanvasBg && "bg-canvas dark:bg-canvas-dark",
          )}
          style={{
            paddingLeft: insetStyle.paddingLeft,
            paddingRight: insetStyle.paddingRight,
            // Without a home indicator the inset is 0, so keep a floor.
            paddingBottom: Math.max(bottomSafe, Spacing.md),
          }}
        >
          {footer}
        </View>
      ) : null}
    </View>
  );
}
