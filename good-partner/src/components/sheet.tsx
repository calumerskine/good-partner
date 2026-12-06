import { use, useEffect, useRef, useState, type ReactNode } from "react";
import { BackHandler, KeyboardAvoidingView, Platform, Pressable, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";
import { RegionIdCtx, useCoverHud, useModalOverlay, useOptionalStage } from "@/components/stage/stage";
import { IconButton } from "@/components/ui/icon-button";
import { Motion } from "@/constants/motion";
import { useChrome } from "@/hooks/use-app-config";
import { useReduceMotion } from "@/hooks/use-reduce-motion";

type SheetProps = {
  open: boolean;
  onClose: () => void;
  /** The sheet's name, spoken when it opens: "Day 6". */
  accessibilityLabel: string;
  /** The sheet holds a text field: the panel rises with the keyboard, so the
   *  field and its Save stay above it. */
  field?: boolean;
  /** A save is in flight: nothing closes the sheet (scrim, close button, drag,
   *  Android's back) until it lands. */
  locked?: boolean;
  children: ReactNode;
};

/** The reference's bottom padding (`.sheet` in ledge.css), a floor under the home indicator. */
const BOTTOM_FLOOR = 34;

/**
 * A bottom sheet in the stage's overlay layer (`.sheet` / `.sheet-scrim` in
 * ledge.css, anatomy from `keptSheet` in parts.js): a scrim at 42%, a card
 * panel with a 28px top radius and a grabber, and a close button. Modal to the
 * screen reader; the scrim, the close button, a drag down and Android's back
 * all close it. While up it takes the HUD away, so the tab bar is not drawn
 * over the panel.
 *
 * Motion (Reanimated, not the native formSheet, on both platforms):
 * - `sheet-open`: the panel rises on `spring.glide` (no overshoot); the scrim
 *   darkens with it.
 * - `sheet-drag`: the panel follows the finger 1:1 down, rubber-banded at
 *   `sheet.rubber` up; the scrim tracks it. Released past `sheet.dismissAt` of
 *   its height, or faster than `sheet.dismissVelocity`, it dismisses; else it
 *   glides back.
 * - `sheet-dismiss`: the panel leaves over `duration.sheetOut`, ease-in, the
 *   scrim with it, and only then unmounts. A touch mid-dismiss picks it up.
 * With a field in it (`field`), the panel rides above the keyboard.
 * Reduce Motion: Fade — panel and scrim fade over 100 ms, no slide; a drag
 *   still follows the finger and its release snaps.
 *
 * The panel's offset is held as a fraction of its own height (0 open, 1 gone),
 * so it can rise before it has been measured.
 */
export function Sheet({ open, onClose, accessibilityLabel, field = false, locked = false, children }: SheetProps) {
  const insets = useSafeAreaInsets();
  const chrome = useChrome();
  const reduceMotion = useReduceMotion();
  // Mounted from the frame it opens until its dismissal has played out.
  const [mounted, setMounted] = useState(open);
  if (open && !mounted) setMounted(true);
  // A sheet drawn inside a region (not the overlay) belongs to that region: it
  // covers the HUD and counts as modal only while the camera is on it, so a
  // locked sheet the camera has left does not keep the tab bar hidden. Off a
  // stage (the gallery) nothing moves, so it always counts.
  const regionId = use(RegionIdCtx);
  const stage = useOptionalStage();
  const here = regionId === null || stage === null || stage.region === regionId;
  useCoverHud(mounted && here);
  // Modal on Android too: the world behind the scrim leaves the screen reader.
  useModalOverlay(mounted && here);
  // The camera leaving the sheet's region closes it.
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });
  useEffect(() => {
    if (open && !here) onCloseRef.current();
  }, [open, here]);

  const offset = useSharedValue(1);
  const fade = useSharedValue(reduceMotion ? 0 : 1);
  const height = useSharedValue(0);
  const dragFrom = useSharedValue(0);

  // Android's back closes the sheet before it does anything else.
  const close = () => {
    if (!locked) onClose();
  };
  const closeRef = useRef(close);
  useEffect(() => {
    closeRef.current = close;
  });
  useEffect(() => {
    if (!open) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      closeRef.current();
      return true;
    });
    return () => sub.remove();
  }, [open]);

  useEffect(() => {
    if (!mounted) return;
    cancelAnimation(offset);
    cancelAnimation(fade);
    const unmount = (finished?: boolean) => {
      "worklet";
      if (finished) scheduleOnRN(setMounted, false);
    };
    if (reduceMotion) {
      offset.set(open ? 0 : 1);
      fade.set(
        withTiming(
          open ? 1 : 0,
          { duration: Motion.reduce.fade },
          open ? undefined : unmount,
        ),
      );
      return;
    }
    fade.set(1);
    offset.set(
      open
        ? withSpring(0, Motion.spring.glide)
        : withTiming(1, { duration: Motion.duration.sheetOut, easing: Motion.easing.in }, unmount),
    );
  }, [open, mounted, reduceMotion, offset, fade]);

  const dismiss = close;

  const drag = Gesture.Pan()
    .enabled(open && !locked)
    .activeOffsetY([-8, 8])
    .onBegin(() => {
      cancelAnimation(offset);
      dragFrom.set(offset.get());
    })
    .onUpdate((e) => {
      const h = height.get();
      if (h <= 0) return;
      const dy = e.translationY >= 0 ? e.translationY : e.translationY * Motion.sheet.rubber;
      offset.set(dragFrom.get() + dy / h);
    })
    .onEnd((e) => {
      const gone = offset.get() > Motion.sheet.dismissAt || e.velocityY > Motion.sheet.dismissVelocity;
      if (gone) {
        // The close itself plays the dismissal, from wherever the finger left it.
        scheduleOnRN(dismiss);
        return;
      }
      offset.set(reduceMotion ? 0 : withSpring(0, Motion.spring.glide));
    });

  const scrimStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, Math.max(0, 1 - offset.get())) * fade.get(),
  }));
  const panelStyle = useAnimatedStyle(() => {
    const h = height.get();
    return {
      // Unseen until measured: an unmeasured panel would sit open for a frame.
      opacity: h > 0 ? fade.get() : 0,
      transform: [{ translateY: Math.max(-1, offset.get()) * h }],
    };
  });

  if (!mounted) return null;

  return (
    // The panel sits at the foot of this box, so a keyboard that takes room from
    // the box lifts the panel with it: padding on iOS, height on Android, only
    // while a field is in the sheet.
    <KeyboardAvoidingView
      enabled={field}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      className="absolute inset-0 justify-end"
      pointerEvents={open ? "auto" : "none"}
      // In a region the world is not hidden behind it (`useModalOverlay`): the
      // root itself keeps VoiceOver inside the sheet.
      accessibilityViewIsModal={regionId !== null}
    >
      <Animated.View className="absolute inset-0" style={scrimStyle}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={chrome.closeCta}
          onPress={close}
          className="absolute inset-0 bg-scrim dark:bg-scrim-dark"
        />
      </Animated.View>
      <GestureDetector gesture={drag}>
        <Animated.View
          accessibilityViewIsModal
          accessibilityLabel={accessibilityLabel}
          onLayout={(e) => height.set(e.nativeEvent.layout.height)}
          className="gap-[18px] rounded-t-[28px] bg-card px-[20px] pt-[12px] dark:bg-card-dark"
          style={[{ paddingBottom: Math.max(insets.bottom + 12, BOTTOM_FLOOR) }, panelStyle]}
        >
          <View className="h-[5px] w-[40px] self-center rounded-pill bg-border-strong dark:bg-border-strong-dark" />
          <View className="absolute right-[20px] top-[24px] z-10">
            <IconButton name="x" onPress={close} accessibilityLabel={chrome.closeCta} />
          </View>
          {children}
        </Animated.View>
      </GestureDetector>
    </KeyboardAvoidingView>
  );
}
