import {
  ScrollView,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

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
   */
  padding?: PaddingProp;
  /** Applied to the outer container View (can override flex, background, etc.). */
  style?: StyleProp<ViewStyle>;
  /** Rendered absolutely behind all content with pointerEvents=none. */
  background?: React.ReactNode;
  /** Extra spacing added below the bottom safe area inset (e.g. for a tab bar). */
  bottomInset?: number;
};

function resolvePadding(p: PaddingProp | undefined) {
  if (p === undefined) return { top: 0, bottom: 0, left: 0, right: 0 };
  if (typeof p === "number") return { top: p, bottom: p, left: p, right: p };
  return {
    top: p.top ?? p.y ?? 0,
    bottom: p.bottom ?? p.y ?? 0,
    left: p.x ?? 0,
    right: p.x ?? 0,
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
}: ScreenProps) {
  const insets = useSafeAreaInsets();
  const pad = resolvePadding(padding);

  const insetStyle = {
    paddingTop: (edges.includes("top") ? insets.top : 0) + pad.top,
    paddingBottom:
      (edges.includes("bottom") ? insets.bottom : 0) + pad.bottom + bottomInset,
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
    </View>
  );
}
