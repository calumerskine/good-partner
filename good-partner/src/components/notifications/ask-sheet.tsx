import { useState, type ReactNode } from "react";
import { View } from "react-native";
import { Sheet } from "@/components/sheet";
import { ThemedText } from "@/components/themed-text";
import { Button } from "@/components/ui/button";
import { ClockStepper } from "@/components/ui/clock-stepper";
import { Link, LinkRow } from "@/components/ui/link";
import { SheetHeader } from "@/components/ui/sheet-header";
import { gaps } from "@/constants/copy-gaps/notifications";
import { useCopy } from "@/hooks/use-copy";
import type { Clock } from "@/types/domain";
import { fill } from "@/utils/fill";
import { clock } from "@/utils/loop/time";
import { OffersRow } from "./offers-row";

/** Room on the right of the sheet's header for the `Sheet`'s pinned close button. */
const CLEAR_OF_CLOSE = "pr-[52px]";

export type AskSheetProps = {
  open: boolean;
  /** The held time: the user's morning to start with. */
  time: Clock;
  /** The evening time, which the clock steps over and a typed time cannot land on. */
  avoid: Clock;
  offers: boolean;
  onTime(t: Clock): void;
  onOffers(on: boolean): void;
  /** "Remind me at {time}", with the time it names (a time still being typed counts). */
  onRemind(t: Clock): void;
  /** "Not now", and any other close: the close button, the scrim, a drag, Android's back. */
  onNotNow(): void;
};

/**
 * The ask before the first reminder (12 §4.6; the lab's `sheetFor` branch `"ask"`, still
 * `sheet.notification-time`): when tomorrow's action should arrive, stepped or typed, the offers box, the framing
 * line, the named button and Not now. Presentational: the host holds the time and the box.
 */
export function AskSheet({ open, time, avoid, offers, onTime, onOffers, onRemind, onNotNow }: AskSheetProps): ReactNode {
  const words = useCopy().today.notifications;
  // A time being typed names the button before the field is left; the avoided time would be put back.
  const [draft, setDraft] = useState<Clock | null>(null);
  // The sheet stays mounted between asks: each opening starts with nothing typed, as the host starts the time.
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setDraft(null);
  }
  const named = draft !== null && draft !== avoid ? draft : time;

  return (
    <Sheet open={open} onClose={onNotNow} accessibilityLabel={words.askTitle}>
      <View className={CLEAR_OF_CLOSE}>
        <SheetHeader title={words.askTitle} />
      </View>
      <ClockStepper
        value={time}
        onChange={onTime}
        onDraft={setDraft}
        step={15}
        avoid={avoid}
        accept={(t) => t !== avoid}
        labels={{ earlier: gaps.clockEarlier, later: gaps.clockLater, field: gaps.clockField }}
      />
      <OffersRow label={words.askOffers} checked={offers} onToggle={() => onOffers(!offers)} />
      <ThemedText type="meta" className="text-center">
        {words.permissionLine}
      </ThemedText>
      <Button onPress={() => onRemind(named)}>{fill(words.askCta, { time: clock(named) })}</Button>
      <LinkRow>
        <Link tone="quiet" onPress={onNotNow}>
          {words.askNotNow}
        </Link>
      </LinkRow>
    </Sheet>
  );
}
