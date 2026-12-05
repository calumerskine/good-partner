import { useState, type ReactNode } from "react";
import { View } from "react-native";
import { Sheet } from "@/components/sheet";
import { Button } from "@/components/ui/button";
import { ClockStepper } from "@/components/ui/clock-stepper";
import { Notice } from "@/components/ui/notice";
import { SheetHeader } from "@/components/ui/sheet-header";
import { gaps } from "@/constants/copy-gaps/me";
import { useCopy } from "@/hooks/use-copy";
import { useNotificationPermission } from "@/hooks/use-notification-permission";
import { useSettings } from "@/hooks/use-settings";
import type { Clock } from "@/types/domain";
import { fill } from "@/utils/fill";
import { haptics } from "@/utils/haptics";
import { clock } from "@/utils/loop/time";
import { chosenClock, clockSheetPlan } from "./clock-sheet";

type Which = "morning" | "evening" | null;

/** Room on the right of the sheet's header for the `Sheet`'s pinned close button. */
const CLEAR_OF_CLOSE = "pr-[52px]";

/**
 * The morning or the evening time (11 §4.4; the lab's `sheetFor` `morning` branch and the Me tab's `evening`
 * sheet), stepped in quarter hours or typed. Mounted once by the home scene in the overlay and opened by
 * `nav.openClockSetting`: Today's "Next · tomorrow at 9:00" and Me's two time rows. An unchanged time closes
 * without a write, so an unchanged morning never reads "From tomorrow morning". `initial` is for scenarios only.
 */
export function ClockSettingSheet({
  which,
  onClose,
  initial,
}: {
  which: Which;
  onClose(): void;
  /** Scenarios only: the time the sheet opens on, in place of the saved one. */
  initial?: Clock;
}): ReactNode {
  const permission = useNotificationPermission().status;
  return <ClockSettingPanel which={which} onClose={onClose} initial={initial} permission={permission} />;
}

/**
 * The sheet with the permission given: the gallery shows the morning's named button. Not a contract: the shell
 * mounts `ClockSettingSheet`.
 */
export function ClockSettingPanel({
  which,
  onClose,
  initial,
  permission,
}: {
  which: Which;
  onClose(): void;
  initial?: Clock;
  permission: "granted" | "denied" | "undetermined";
}): ReactNode {
  const { settings, setMorning, setEvening } = useSettings();
  const copy = useCopy();

  // The last `which` that was not null, so the sheet keeps its content while it slides away. Each opening starts
  // from the saved time (or `initial`), with no failure showing.
  const [seen, setSeen] = useState<Which>(null);
  const [shown, setShown] = useState<"morning" | "evening">(which ?? "morning");
  const [held, setHeld] = useState<Clock>(initial ?? settings[which ?? "morning"]);
  const [draft, setDraft] = useState<Clock | null>(null);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  if (which !== seen) {
    setSeen(which);
    if (which !== null) {
      setShown(which);
      setHeld(initial ?? settings[which]);
      setDraft(null);
      setFailed(false);
    }
  }

  const plan = clockSheetPlan({ which: shown, settings, permission });
  const time = chosenClock(held, draft, plan.avoid);
  const title = plan.title === "askTitle" ? copy.today.notifications.askTitle : copy.me.settings.eveningTitle;
  const cta = plan.cta === "named" ? fill(copy.today.notifications.askCta, { time: clock(time) }) : copy.today.feedback.noteSave;

  const save = async () => {
    if (saving) return;
    if (!plan.save(time)) {
      onClose();
      return;
    }
    setSaving(true);
    setFailed(false);
    try {
      await (shown === "morning" ? setMorning(time) : setEvening(time));
      setSaving(false);
      onClose();
    } catch {
      haptics.warn();
      setSaving(false);
      setFailed(true);
    }
  };

  return (
    <Sheet
      open={which !== null}
      onClose={onClose}
      accessibilityLabel={title}
      // The stepper's typed field: the panel and Save ride above the number pad.
      field
      locked={saving}
    >
      <View className={CLEAR_OF_CLOSE}>
        <SheetHeader title={title} />
      </View>
      <ClockStepper
        value={held}
        onChange={(t) => {
          setHeld(t);
          setFailed(false);
        }}
        onDraft={setDraft}
        step={15}
        avoid={plan.avoid}
        labels={{ earlier: gaps.clockEarlier, later: gaps.clockLater, field: gaps.clockField, done: gaps.clockDone }}
      />
      {failed ? <Notice text={gaps.saveFailed} /> : null}
      <Button onPress={() => void save()} loading={saving}>
        {cta}
      </Button>
    </Sheet>
  );
}
