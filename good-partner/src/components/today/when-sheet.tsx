import { View } from "react-native";
import { Sheet } from "@/components/sheet";
import { Button } from "@/components/ui/button";
import { ChoiceRow } from "@/components/ui/choice-row";
import { ClockStepper } from "@/components/ui/clock-stepper";
import { SheetHeader } from "@/components/ui/sheet-header";
import { gaps } from "@/constants/copy-gaps/today";
import { useCopy } from "@/hooks/use-copy";
import { fill } from "@/utils/fill";
import { clockOf } from "@/utils/loop/time";
import { clockValue, onNextDate } from "./custom-time";
import type { TodayFlow } from "./use-today-flow";

/**
 * "I'm on it" and Remind me (07 §4.5; the lab's `sheetFor` `when`, `later`, `custom`). One sheet, three pages:
 *
 * - **when**: Now, and Later today while the later page would hold anything.
 * - **later**: one row per `laterOptions` time, each with its clock, then Custom while the next morning is more than
 *   45 minutes away. Remind me opens the sheet here.
 * - **custom**: a clock stepper on the held time, bounded by the next morning; the button says the time it sets.
 *
 * The close icon, the scrim, a drag and Android's back close it with nothing written.
 */
export function WhenSheet({ flow, now }: { flow: TodayFlow; now: number }) {
  const copy = useCopy();
  const w = copy.today.whenSheet;
  const page =
    flow.sheet === "when" || flow.sheet === "later" || flow.sheet === "custom"
      ? flow.sheet
      : null;
  const when = flow.when;
  const title =
    page === "custom" ? w.custom : page === "later" ? w.laterToday : w.title;
  return (
    <Sheet
      open={page !== null}
      onClose={flow.close}
      accessibilityLabel={title}
      locked={flow.busy !== null}
      field={page === "custom"}
    >
      <View className="gap-[16px]">
        <SheetHeader
          title={title}
          sub={
            page === "custom" && onNextDate(when.chosen, now)
              ? gaps.customTomorrow
              : undefined
          }
        />
        {page === "when" ? (
          <View className="gap-[10px]">
            <ChoiceRow label={w.now} onPress={when.now} />
            {when.laterShown ? (
              <ChoiceRow label={w.laterToday} onPress={when.toLater} />
            ) : null}
          </View>
        ) : null}
        {page === "later" ? (
          <View className="gap-[10px]">
            {when.later.map((o) => (
              <ChoiceRow
                key={o.id}
                label={w[o.id]}
                value={clockOf(o.at)}
                onPress={() => when.pick(o.at)}
              />
            ))}
            {when.custom ? (
              <ChoiceRow label={w.custom} onPress={when.toCustom} />
            ) : null}
          </View>
        ) : null}
        {page === "custom" ? (
          <View className="gap-[16px]">
            <ClockStepper
              value={clockValue(when.held)}
              onChange={when.step}
              accept={when.accept}
              onDraft={when.draft}
              labels={{
                earlier: gaps.clockEarlier,
                later: gaps.clockLater,
                field: gaps.clockField,
                done: gaps.clockDone,
              }}
            />
            <Button
              onPress={when.customGo}
              intent="primary"
              loading={flow.busy !== null}
            >
              {fill(copy.today.notifications.askCta, {
                time: clockOf(when.chosen),
              })}
            </Button>
          </View>
        ) : null}
      </View>
    </Sheet>
  );
}
