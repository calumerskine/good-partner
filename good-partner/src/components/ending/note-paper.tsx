import { useState, type ReactNode } from "react";
import { View, type StyleProp, type ViewStyle } from "react-native";
import { RULE, LETTER, ruleOffsets } from "@/components/ui/paper-rules";
import { Colors } from "@/theme";
import { cn } from "@/utils/cn";

/**
 * The note's paper (`.notecard` in `ledge.css`): the words at `font`/`line` from `padTop` inside the border, `pad`
 * on the other sides and `padBottom` under the last line, a ruled line every `line` (F5's `LETTER` rules), one
 * squared corner, `minHeight` tall while it is written on (`readMinHeight` when it is read).
 */
export const NOTE_PAPER = {
  padTop: 22,
  pad: 20,
  padBottom: 20,
  readPadBottom: 26,
  font: 19,
  line: 34,
  rule: RULE,
  border: 2,
  minHeight: 220,
  readMinHeight: 184,
  corner: 6,
  radius: 20,
} as const;

/**
 * Lined card stock with its top-left corner squared. On paper it follows the theme; on the night ground
 * (`onNight`) it keeps its light values in both themes, by style (NativeWind cannot scope a scheme). It draws no
 * lean of its own: the caller turns the whole card, so a field's caret never sits in a rotated box alone.
 */
export function NotePaper({
  onNight = false,
  read = false,
  style,
  children,
}: {
  onNight?: boolean;
  /** Read only: the opened letter's smaller card. */
  read?: boolean;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const [height, setHeight] = useState(0);
  const light = Colors.light;
  return (
    <View
      className={onNight ? undefined : "border-card-ledge bg-card dark:border-card-ledge-dark dark:bg-card-dark"}
      style={[
        {
          borderWidth: NOTE_PAPER.border,
          borderTopLeftRadius: NOTE_PAPER.corner,
          borderTopRightRadius: NOTE_PAPER.radius,
          borderBottomRightRadius: NOTE_PAPER.radius,
          borderBottomLeftRadius: NOTE_PAPER.radius,
          paddingTop: NOTE_PAPER.padTop,
          paddingHorizontal: NOTE_PAPER.pad,
          paddingBottom: read ? NOTE_PAPER.readPadBottom : NOTE_PAPER.padBottom,
          minHeight: read ? NOTE_PAPER.readMinHeight : NOTE_PAPER.minHeight,
        },
        onNight ? { backgroundColor: light.card, borderColor: light.cardLedge } : null,
        style,
      ]}
      onLayout={(e) => setHeight(e.nativeEvent.layout.height - NOTE_PAPER.border * 2)}
    >
      {/* Clipped to the card's inner curves, as the lab's ruled background is: a rule near an edge stops at it. */}
      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          overflow: "hidden",
          borderTopLeftRadius: NOTE_PAPER.corner - NOTE_PAPER.border,
          borderTopRightRadius: NOTE_PAPER.radius - NOTE_PAPER.border,
          borderBottomRightRadius: NOTE_PAPER.radius - NOTE_PAPER.border,
          borderBottomLeftRadius: NOTE_PAPER.radius - NOTE_PAPER.border,
        }}
      >
        {ruleOffsets(height, LETTER.first, LETTER.every).map((y) => (
          <View
            key={y}
            className={cn(!onNight && "bg-border dark:bg-border-dark")}
            style={[
              { position: "absolute", left: 0, right: 0, top: y, height: NOTE_PAPER.rule },
              onNight ? { backgroundColor: light.border } : null,
            ]}
          />
        ))}
      </View>
      {children}
    </View>
  );
}
