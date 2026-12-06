import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Keyboard, LayoutAnimation, Platform, View, type KeyboardEvent } from "react-native";
import { keyboardLift } from "@/components/onboarding/keyboard-lift";
import { ThemedText } from "@/components/themed-text";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { Link, LinkRow } from "@/components/ui/link";
import { OnNavyProvider } from "@/components/ui/navy";
import { useReduceMotion } from "@/hooks/use-reduce-motion";
import { Spacing } from "@/theme";

/**
 * The onboarding HUD's top row (the lab's `stepTopR1`): Back on the left, "N
 * left" on the right in a pill. A row with no Back keeps its empty slot, so the
 * count does not move; a count of 0 draws no pill.
 */
export function HudTop({
  back,
  backLabel,
  onBack,
  count,
}: {
  back: boolean;
  backLabel: string;
  onBack(): void;
  /** The pill's line, or null for none. */
  count: string | null;
}) {
  return (
    <View className="min-h-[64px] flex-row items-center justify-between px-[20px] pb-[4px] pt-[16px]">
      {back ? <IconButton name="back" onPress={onBack} accessibilityLabel={backLabel} /> : <View />}
      {count !== null ? (
        <View className="rounded-full bg-canvas-subtle px-[12px] py-[5px] dark:bg-canvas-subtle-dark">
          <ThemedText type="meta" className="tabular-nums">
            {count}
          </ThemedText>
        </View>
      ) : null}
    </View>
  );
}

/**
 * The footer: one main button, dimmed until the step can go on, and a link
 * under it. A dimmed press is the caller's to answer (a warning haptic). On
 * Welcome it sits on the night ground; on the free text it rides the keyboard.
 */
export function HudFooter({
  label,
  enabled,
  onPress,
  link,
  night,
  lifts,
}: {
  label: string;
  enabled: boolean;
  onPress(): void;
  link: { label: string; onPress(): void; tone: "accent" | "quiet" } | null;
  night: boolean;
  lifts: boolean;
}) {
  const row = (
    // The lab's `.r1phone .foot`: 4 apart.
    <View className="gap-[4px]">
      <Button variant="filled" intent="primary" dimmed={!enabled} haptic={enabled ? "tap" : "none"} onPress={onPress}>
        {label}
      </Button>
      {link ? (
        // The accent link stands 6 under the button (Welcome's `padding-top: 6px`); the quiet one is the lab's
        // `.r1links` row, already 40 tall. In a `LinkRow`, so the press is as wide as the word, not the footer
        // (review 17 M5).
        <LinkRow>
          <Link onPress={link.onPress} tone={link.tone} className={link.tone === "accent" ? "pt-[6px]" : undefined}>
            {link.label}
          </Link>
        </LinkRow>
      ) : null}
    </View>
  );
  return <OnNavyProvider value={night}>{lifts ? <KeyboardRoom>{row}</KeyboardRoom> : row}</OnNavyProvider>;
}

/**
 * The footer rides above the keyboard: it grows by as much as the keyboard
 * covers of it (`keyboardLift`), so the stage measures a taller HUD and the
 * step's body shrinks to end above it. Only for the free text, whose body then
 * leaves its own keyboard insets off (`keyboardPlan`). Ported from `master`.
 *
 * It follows the keyboard's own frame events: on iOS the frame about to change,
 * on the keyboard's curve; on Android the frame once shown. A window that
 * resized for the keyboard leaves nothing to lift. Reduce Motion: straight to
 * its place.
 */
function KeyboardRoom({ children }: { children: ReactNode }) {
  const ref = useRef<View>(null);
  const [lift, setLift] = useState(0);
  const liftRef = useRef(0);
  const reduceMotion = useReduceMotion();
  const reduceRef = useRef(reduceMotion);
  useLayoutEffect(() => {
    reduceRef.current = reduceMotion;
  });

  useEffect(() => {
    const ios = Platform.OS === "ios";
    const place = (keyboardTop: number | null, e: KeyboardEvent) => {
      ref.current?.measureInWindow((_x, y, _w, h) => {
        const next = keyboardLift(y + h - liftRef.current, keyboardTop, Spacing.md);
        if (next === liftRef.current) return;
        if (ios && e.duration > 0 && !reduceRef.current) {
          LayoutAnimation.configureNext({
            duration: e.duration,
            update: { duration: e.duration, type: LayoutAnimation.Types.keyboard },
          });
        }
        liftRef.current = next;
        setLift(next);
      });
    };
    const show = Keyboard.addListener(ios ? "keyboardWillChangeFrame" : "keyboardDidShow", (e) =>
      place(e.endCoordinates.screenY, e),
    );
    const hide = Keyboard.addListener(ios ? "keyboardWillHide" : "keyboardDidHide", (e) => place(null, e));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  return (
    <View ref={ref} style={{ paddingBottom: lift }}>
      {children}
    </View>
  );
}
