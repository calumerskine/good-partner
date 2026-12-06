import { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import { ThemedText } from "@/components/themed-text";
import { typedNumber } from "@/utils/loop/setup";
import { cn } from "@/utils/cn";
import { StepperButton } from "./stepper-button";
import { TypedField, type TypedFieldHandle } from "./typed-field";

export type NumberStepperProps = {
  value: number;
  min: number;
  max: number;
  /** Under the figure, in meta ("years"). */
  unit: string;
  onChange(next: number): void;
  /** Muted figures until the pair means something (time together at 0 and 0). */
  unset?: boolean;
  labels: { fewer: string; more: string; field: string; done?: string };
};

/**
 * A number the user steps to, or taps and types (the lab's `numStepR1`):
 * years and months together. A card with minus, the figure over its unit, and
 * plus. Each button greys out at its bound and cannot leave it; held, it runs
 * (350 ms, then every 70). A typed number is held to `min..max` by F2's
 * `typedNumber`.
 */
export function NumberStepper({ value, min, max, unit, onChange, unset = false, labels }: NumberStepperProps) {
  const [focused, setFocused] = useState(false);
  // A hold steps from the value it last set, not the one its timer closed over.
  const latest = useRef(value);
  useEffect(() => {
    latest.current = value;
  }, [value]);

  const by = (delta: number) => () => {
    const next = latest.current + delta;
    if (next < min || next > max) return false;
    latest.current = next;
    onChange(next);
    const after = next + delta;
    return after >= min && after <= max;
  };

  const field = useRef<TypedFieldHandle>(null);

  const commit = (typed: string) => {
    const next = Math.max(min, typedNumber(typed, value, max));
    if (next !== value) onChange(next);
  };

  return (
    <View
      className={cn(
        "flex-row items-center justify-between gap-[4px] rounded-[20px] border-[2px] bg-card p-[10px] dark:bg-card-dark",
        focused
          ? "border-action-face dark:border-action-face-dark"
          : "border-card-ledge dark:border-card-ledge-dark",
      )}
      // One adjustable element for a screen reader: swipe up or down to step, double-tap to type.
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={labels.field}
      accessibilityValue={{ min, max, now: value }}
      accessibilityActions={[
        { name: "increment", label: labels.more },
        { name: "decrement", label: labels.fewer },
        { name: "activate" },
      ]}
      onAccessibilityAction={(e) => {
        const action = e.nativeEvent.actionName;
        if (action === "increment") by(1)();
        else if (action === "decrement") by(-1)();
        else if (action === "activate") field.current?.focus();
      }}
    >
      <StepperButton icon="minus" accessibilityLabel={labels.fewer} disabled={value <= min} onStep={by(-1)} hold />
      <View className="min-w-0 shrink items-center">
        <TypedField
          ref={field}
          value={String(value)}
          allow="digits"
          maxLength={2}
          width={52}
          muted={unset}
          onCommit={commit}
          onFocusChange={setFocused}
          accessibilityLabel={labels.field}
          doneLabel={labels.done}
        />
        <ThemedText type="meta" numberOfLines={1}>
          {unit}
        </ThemedText>
      </View>
      <StepperButton icon="plus" accessibilityLabel={labels.more} disabled={value >= max} onStep={by(1)} hold />
    </View>
  );
}
