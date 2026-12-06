import { useEffect, useRef, type ReactNode } from "react";
import {
  AccessibilityInfo,
  BackHandler,
  KeyboardAvoidingView,
  Platform,
  View,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { HUD_ROW, useOptionalStage } from "@/components/stage/stage";
import { IconButton } from "@/components/ui/icon-button";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useCopy } from "@/hooks/use-copy";
import { Colors } from "@/theme";
import { holdNight } from "./night-count";

/** The footer's floor where there is no home indicator (`.hud-foot`). */
const FOOTER_FLOOR = 22;
/** Where the content starts under the top inset when there is no close row. */
const TOP_GAP = 16;

/**
 * Every full screen is drawn in one (the paywall in `full`, the letter, the
 * program moment, the letter coming back). The screen draws it itself; the
 * host only raises it. Top to bottom: a close row when there is a way back,
 * the content in a flex box (it brings its own scroll view), and a pinned
 * footer. Modal to the screen reader, which lands on the close button, else
 * the content. `night` holds the stage's night ground (counted, so it stays
 * night from the moment to the letter). Works with no stage (the gallery).
 */
export function FullScreenFrame({
  onClose,
  night = false,
  footer,
  footerRule = true,
  children,
}: {
  /** Absent: no way back. */
  onClose?: () => void;
  night?: boolean;
  footer?: ReactNode;
  /**
   * The footer's rule. A screen whose foot fades away (the sealed letter: the lab's `full bare`) turns it off; the
   * rule's room stays, so nothing moves.
   */
  footerRule?: boolean;
  children: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const chrome = useCopy().chrome;
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const stage = useOptionalStage();
  const setNight = stage?.setNight;
  const focus = useRef<View>(null);

  // The stage's ground follows the count of night frames, not this frame alone. `setNight` is read through a
  // ref: the controller is rebuilt on every camera change, and re-running the hold then would flick the ground
  // to day and back for a frame.
  const setNightRef = useRef(setNight);
  useEffect(() => {
    setNightRef.current = setNight;
  });
  const onStage = setNight !== undefined;
  useEffect(() => {
    if (!night) return;
    return holdNight(onStage ? (on) => setNightRef.current?.(on) : null);
  }, [night, onStage]);

  // Android's back is the close icon, when there is one.
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });
  const closable = onClose !== undefined;
  useEffect(() => {
    if (!closable) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      closeRef.current?.();
      return true;
    });
    return () => sub.remove();
  }, [closable]);

  // A screen reader starts on the close button, else on the content.
  useEffect(() => {
    if (focus.current) AccessibilityInfo.sendAccessibilityEvent(focus.current, "focus");
  }, []);

  const ground = night ? { backgroundColor: Colors[scheme].navy } : null;
  const groundClass = night ? "" : "bg-canvas dark:bg-canvas-dark";

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      accessibilityViewIsModal
      className={`flex-1 ${groundClass}`}
      style={ground}
    >
      {night ? <StatusBar style="light" /> : null}
      {closable ? (
        <View
          className="justify-center px-[16px]"
          style={{ marginTop: insets.top, height: HUD_ROW }}
        >
          <View ref={focus} testID="full-screen-close" className="self-start">
            <IconButton name="x" onPress={() => onClose?.()} accessibilityLabel={chrome.closeCta} />
          </View>
        </View>
      ) : (
        <View style={{ height: insets.top + TOP_GAP }} />
      )}
      <View ref={closable ? undefined : focus} className="flex-1">
        {children}
      </View>
      {footer != null ? (
        <View
          // The lab's `.r1phone .foot`: a 2 rule in the border token on top, 10 under it; none on the night ground
          // (`.stagephone .foot`), and transparent when the screen turns it off.
          className={`px-5 pt-[10px] ${night ? "" : footerRule ? "border-t-2 border-border dark:border-border-dark" : "border-t-2 border-transparent"} ${groundClass}`}
          style={[{ paddingBottom: Math.max(insets.bottom, FOOTER_FLOOR) }, ground]}
        >
          {footer}
        </View>
      ) : null}
    </KeyboardAvoidingView>
  );
}
