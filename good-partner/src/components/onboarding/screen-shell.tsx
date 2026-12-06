import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { ArrivalScope } from "@/components/animation";
import { keyboardPlan } from "@/components/onboarding/keyboard-lift";
import { useStepInert, useStepMotion, useStepSettled } from "@/components/onboarding/step-motion";
import { useHudInsets } from "@/components/stage/stage";
import { NavyScreen } from "@/components/ui/navy";
import { useReduceMotion } from "@/hooks/use-reduce-motion";
import { ScreenGutter, Spacing } from "@/theme";

type ScreenShellProps = {
  children: ReactNode;
  /** The program's stack, at the region's top-right edge, outside the scroll. */
  deck?: ReactNode;
  /** The night ground under the content: welcome only (spec §1.3). */
  night?: boolean;
  /** Drawn under the content, over the whole region: welcome's field. */
  backdrop?: ReactNode;
  /** A card is in the air off this region's deck (a deal): open the content to
   *  the whole region while it flies. A step's own moves open it on their own. */
  flying?: boolean;
  /** While on, the body keeps its end in view: scrolled to the bottom as it
   *  turns on, whenever the body's room changes (the keyboard lifts the HUD's
   *  footer) and whenever the content grows. The note, while it is written:
   *  its caret line and counter stay above the keyboard (§6.5). */
  keepEndInView?: boolean;
  /** The step's footer rides the keyboard (it publishes
   *  `footer.liftWithKeyboard`): the HUD makes the room, so the scroll view
   *  does not inset itself for the keyboard as well (`keyboardPlan`). Pass
   *  it from the same value the step publishes. */
  footerRidesKeyboard?: boolean;
  /**
   * Room above the content, measured from the region's top edge, for a region
   * under a floating HUD row (`topFloats`): the board's back icon. The scroll
   * view then runs to the region's top edge and the content's own top padding is
   * this plus 8, so the content starts clear of the row and scrolls through it
   * rather than being clipped at it. Without it the content starts under the
   * HUD's inset, as every region does.
   */
  topInset?: number;
  /**
   * Fixed under the scroll view, inside the region: a Today state's one button. It
   * does not scroll with the content, and it pans with the table — so the
   * region's room never changes on a tab move (a HUD footer that left with
   * Today grew the scroll view, and a short scroll clamped back to the top).
   */
  footer?: ReactNode;
};

/**
 * A step's content and nothing else. The back icon, the tray and the
 * footer button are the step's HUD (`useStepHud`), drawn by the onboarding
 * scene outside the camera; this only lays the content out between them.
 *
 * The scroll view sits between the HUD's top row and its footer rather than
 * under them, so content never scrolls behind the chrome and neither needs a
 * ground of its own. The gaps are the reference's `.phone .body`: 16 above,
 * 24 between blocks, 24 below.
 *
 * It is the arrival's scope: a touch-down anywhere in it lands every pending
 * `content-rise` and data beat inside (`ArrivalScope`).
 *
 * While something moves (`table-flow`: a card drawn from the deck or thrown
 * away, a deal) the scroll view stops clipping (`overflow: visible`). A scroll
 * view clips what it holds, so a card in flight would otherwise only show once
 * inside the band between the HUD rows — drawn from nowhere just under the quiz
 * bar instead of from the deck in the corner. Only the clip changes, never the
 * layout: moving the HUD's room in and out of the padding instead made the
 * content jump on device when a deal ended.
 */
export function ScreenShell({
  children,
  deck,
  night = false,
  backdrop,
  flying = false,
  keepEndInView = false,
  footerRidesKeyboard = false,
  topInset,
  footer,
}: ScreenShellProps) {
  const hud = useHudInsets();
  const { scrollInsets } = keyboardPlan(footerRidesKeyboard);
  const reduceMotion = useReduceMotion();
  const scrollRef = useRef<ScrollView>(null);
  // Read by the scroll view's layout callbacks, which see the latest value.
  const keepEnd = useRef({ on: keepEndInView, animated: !reduceMotion });
  useLayoutEffect(() => {
    keepEnd.current = { on: keepEndInView, animated: !reduceMotion };
  });
  const toEnd = () => {
    if (keepEnd.current.on) scrollRef.current?.scrollToEnd({ animated: keepEnd.current.animated });
  };
  useEffect(() => {
    if (keepEndInView) scrollRef.current?.scrollToEnd({ animated: !reduceMotion });
  }, [keepEndInView, reduceMotion]);
  // The deck stays where it is while the step on it changes: an outgoing
  // step's deck is not drawn (the incoming step's sits in the same place), but
  // stays laid out, so a card going back to it can find it.
  const inert = useStepInert();
  // In a pan the two decks are a screen apart: the leaving one goes with its
  // region — unless both hold the program's deck, which then stays still.
  const motion = useStepMotion();
  const panning = motion?.move === "pan";
  const held = motion?.deckHeld === true && motion.role !== "rest";
  const settled = useStepSettled();
  // A pan moves whole steps and nothing leaves a scroll view in one, so it stays
  // clipped; every other move (a card's own, a fade, the night's) and a deal
  // opens it.
  const moving = flying || (!settled && !panning);
  const content = (
    <ArrivalScope>
      {backdrop}
      <View className="flex-1" style={{ paddingTop: topInset === undefined ? hud.top : 0, paddingBottom: hud.bottom }}>
        <ScrollView
          ref={scrollRef}
          onLayout={toEnd}
          onContentSizeChange={toEnd}
          className="flex-1"
          style={{ overflow: moving ? "visible" : "hidden" }}
          contentContainerStyle={{
            flexGrow: 1,
            gap: Spacing.lg,
            paddingTop: topInset === undefined ? Spacing.md : topInset + Spacing.sm,
            paddingBottom: Spacing.lg,
            paddingHorizontal: ScreenGutter,
          }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets={scrollInsets}
        >
          {children}
        </ScrollView>
        {footer != null ? (
          // The lab's `.r1phone .foot`: a 2 rule in the border token on top, 10 under it (none on the night ground).
          <View
            className={
              night
                ? "gap-[12px] pt-[10px]"
                : "gap-[12px] border-t-2 border-border pt-[10px] dark:border-border-dark"
            }
            style={{ paddingHorizontal: ScreenGutter, paddingBottom: Spacing.md }}
          >
            {footer}
          </View>
        ) : null}
      </View>
      {/* Over the content (`.deck` z 3 over `.body` z 2): a drawn card comes
          out from under the stack. */}
      {deck != null && ((inert && !panning) || held) ? (
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: 0 }]}>
          {deck}
        </View>
      ) : (
        deck
      )}
    </ArrivalScope>
  );
  return night ? <NavyScreen>{content}</NavyScreen> : content;
}
