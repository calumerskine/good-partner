import { useEffect, useRef, type ReactNode } from "react";
import { BackHandler, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useCoverHud, useModalOverlay } from "@/components/stage/stage";
import { IconButton } from "@/components/ui/icon-button";
import { useChrome } from "@/hooks/use-app-config";

type SheetProps = {
  open: boolean;
  onClose: () => void;
  /** The sheet's name, spoken when it opens: "Day 6". */
  accessibilityLabel: string;
  children: ReactNode;
};

/** The reference's bottom padding (`.sheet` in ledge.css), a floor under the home indicator. */
const BOTTOM_FLOOR = 34;

/**
 * A bottom sheet in the stage's overlay layer (`.sheet` / `.sheet-scrim` in
 * ledge.css, anatomy from `keptSheet` in parts.js): a scrim at 42%, a card
 * panel with a 28px top radius and a grabber, and a close button. Modal to the
 * screen reader; the scrim and the close button both close it.
 *
 * Opens and closes instantly in this build — the spring and the drag to
 * dismiss are Task 21. While open it takes the HUD away, so the tab bar is not
 * drawn over the panel.
 */
export function Sheet({ open, onClose, accessibilityLabel, children }: SheetProps) {
  const insets = useSafeAreaInsets();
  const chrome = useChrome();
  useCoverHud(open);
  // Modal on Android too: the world behind the scrim leaves the screen reader.
  useModalOverlay(open);

  // Android's back closes the sheet before it does anything else.
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });
  useEffect(() => {
    if (!open) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      closeRef.current();
      return true;
    });
    return () => sub.remove();
  }, [open]);

  if (!open) return null;

  return (
    <View className="absolute inset-0">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={chrome.closeCta}
        onPress={onClose}
        className="absolute inset-0 bg-scrim dark:bg-scrim-dark"
      />
      <View
        accessibilityViewIsModal
        accessibilityLabel={accessibilityLabel}
        className="absolute bottom-0 left-0 right-0 gap-[18px] rounded-t-[28px] bg-card px-[20px] pt-[12px] dark:bg-card-dark"
        style={{ paddingBottom: Math.max(insets.bottom + 12, BOTTOM_FLOOR) }}
      >
        <View className="h-[5px] w-[40px] self-center rounded-pill bg-border-strong dark:bg-border-strong-dark" />
        <View className="absolute right-[20px] top-[24px] z-10">
          <IconButton name="x" onPress={onClose} accessibilityLabel={chrome.closeCta} />
        </View>
        {children}
      </View>
    </View>
  );
}
