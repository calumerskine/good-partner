import { useRef } from "react";
import { View } from "react-native";
import type { Clock } from "@/types/domain";
import { parseClock, stepClock, typedClock } from "@/utils/loop/clock";
import { clock } from "@/utils/loop/time";
import { StepperButton } from "./stepper-button";
import { TypedField, type TypedFieldHandle } from "./typed-field";

export type ClockStepperProps = {
  value: Clock;
  onChange(next: Clock): void;
  /** Minutes per step. 15. */
  step?: number;
  /** A minute it steps over and a typed time cannot land on (the other setting's time). */
  avoid?: Clock | null;
  /** The sheet's own limits. A step it refuses is drawn disabled; a typed time it refuses puts the old one back. */
  accept?: (t: Clock) => boolean;
  /** The time as typed, parsed, on every keystroke ("Remind me at 7:30"); `null` on blur. */
  onDraft?(t: Clock | null): void;
  labels: { earlier: string; later: string; field: string; done?: string };
};

/**
 * A time the user steps to in quarter hours, or taps and types (the lab's
 * `timeStepR1`): the morning time, the evening time, a custom reminder. The
 * rules are F2's (`stepClock`, `typedClock`, `parseClock`); the caller passes
 * only the value, its limits and the words. No hold: the lab has none on clocks.
 */
export function ClockStepper({ value, onChange, step = 15, avoid = null, accept, onDraft, labels }: ClockStepperProps) {
  const earlier = stepClock(value, -step, avoid);
  const later = stepClock(value, step, avoid);
  const canEarlier = accept ? accept(earlier) : true;
  const canLater = accept ? accept(later) : true;

  const field = useRef<TypedFieldHandle>(null);

  const commit = (typed: string) => {
    const next = typedClock(typed, value, avoid);
    onDraft?.(null);
    if (next === value || (accept && !accept(next))) return;
    onChange(next);
  };

  return (
    <View
      className="flex-row items-center justify-center gap-[22px] py-[6px]"
      // One adjustable element for a screen reader: swipe up or down to step, double-tap to type.
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={labels.field}
      accessibilityValue={{ text: clock(value) }}
      accessibilityActions={[
        { name: "increment", label: labels.later },
        { name: "decrement", label: labels.earlier },
        { name: "activate" },
      ]}
      onAccessibilityAction={(e) => {
        const action = e.nativeEvent.actionName;
        if (action === "increment" && canLater) onChange(later);
        else if (action === "decrement" && canEarlier) onChange(earlier);
        else if (action === "activate") field.current?.focus();
      }}
    >
      <StepperButton
        icon="minus"
        accessibilityLabel={labels.earlier}
        disabled={!canEarlier}
        onStep={() => {
          onChange(earlier);
          return false;
        }}
      />
      <TypedField
        ref={field}
        value={clock(value)}
        allow="clock"
        maxLength={5}
        width={108}
        onCommit={commit}
        onDraft={onDraft ? (typed) => onDraft(parseClock(typed)) : undefined}
        accessibilityLabel={labels.field}
        doneLabel={labels.done}
      />
      <StepperButton
        icon="plus"
        accessibilityLabel={labels.later}
        disabled={!canLater}
        onStep={() => {
          onChange(later);
          return false;
        }}
      />
    </View>
  );
}
