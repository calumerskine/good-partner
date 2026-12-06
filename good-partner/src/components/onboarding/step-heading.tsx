import { createContext, use, type ReactNode } from "react";
import { View, type HostInstance } from "react-native";
import { useRegionHeading } from "@/components/stage/region";
import { ThemedText } from "@/components/themed-text";

type Slot = { current: HostInstance | null };

const StepHeadingCtx = createContext<Slot | null>(null);

/** The slot the step on screen puts its heading in; the wizard focuses it when the entrance ends. */
export function StepHeadingProvider({ slot, children }: { slot: Slot; children: ReactNode }) {
  return <StepHeadingCtx value={slot}>{children}</StepHeadingCtx>;
}

/**
 * A ref for the step's heading (the question's title on a card): screen-reader
 * focus goes here when the step's entrance ends, and when the camera lands on
 * the wizard.
 */
export function useStepHeading(): (node: HostInstance | null) => void {
  const slotRef = use(StepHeadingCtx);
  const region = useRegionHeading();
  return (node) => {
    region(node);
    // Cleared when the heading goes (the old step detaches before the new one attaches), so a step that draws
    // no `StepHead` (the program, account and sign-in screens) leaves nothing to focus rather than a detached one.
    if (slotRef) slotRef.current = node;
  };
}

/** A step's title and the line under it (the lab's `stepHeadR1`): one title per screen. */
export function StepHead({ title, sub }: { title: string; sub?: string }) {
  const heading = useStepHeading();
  return (
    <View className="gap-[8px]">
      <ThemedText ref={heading} type="display" accessibilityRole="header">
        {title}
      </ThemedText>
      {sub ? <ThemedText type="body" className="text-content-muted dark:text-content-muted-dark">{sub}</ThemedText> : null}
    </View>
  );
}
