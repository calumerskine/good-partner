import { useEffect, useRef } from "react";
import { View } from "react-native";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Families } from "@/theme";
import { Icon } from "./icon";
import { Ledge } from "./ledge";
import { PartsMotion } from "./motion";

/** A stepper button at its bound: the lab's `.iconbtn:disabled`. */
const DISABLED_OPACITY = 0.35;

type StepperButtonProps = {
  icon: "minus" | "plus";
  accessibilityLabel: string;
  disabled: boolean;
  /** Takes one step. Returns whether another step in the same direction is possible (a hold runs on while true). */
  onStep: () => boolean;
  /** Held down, it steps again after `stepper.hold.after`, then every `stepper.hold.every`. */
  hold?: boolean;
};

/**
 * The minus and plus pieces of the two steppers: a 40 disc on a 4 slab with
 * the subtle face (the lab draws flat discs; the app's `.iconbtn` is a piece,
 * so these match `IconButton`). Private to `ClockStepper` and `NumberStepper`.
 *
 * A tap steps on release, with the press's `tap` haptic. A hold steps after
 * 350 ms and every 70 ms after that, without a haptic; the release that ends a
 * hold adds no step. Nothing here animates beyond the press itself.
 */
export function StepperButton({ icon, accessibilityLabel, disabled, onStep, hold = false }: StepperButtonProps) {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const timers = useRef<{
    wait: ReturnType<typeof setTimeout> | null;
    run: ReturnType<typeof setInterval> | null;
    held: boolean;
  }>({ wait: null, run: null, held: false });

  const stop = () => {
    const t = timers.current;
    if (t.wait) clearTimeout(t.wait);
    if (t.run) clearInterval(t.run);
    t.wait = null;
    t.run = null;
  };

  // A hold that reaches the bound ends there; so does one whose screen goes away.
  useEffect(() => {
    if (disabled) stop();
  }, [disabled]);
  useEffect(() => stop, []);

  const pressIn = () => {
    if (!hold) return;
    stop();
    timers.current.held = false;
    timers.current.wait = setTimeout(() => {
      timers.current.held = true;
      if (!onStep()) return;
      timers.current.run = setInterval(() => {
        if (!onStep()) stop();
      }, PartsMotion.stepper.hold.every);
    }, PartsMotion.stepper.hold.after);
  };

  const press = () => {
    if (timers.current.held) {
      timers.current.held = false;
      return;
    }
    onStep();
  };

  return (
    <View style={{ opacity: disabled ? DISABLED_OPACITY : 1 }}>
      <Ledge
        family="neutral"
        tone="solid"
        depth="sm"
        radius="pill"
        onPress={press}
        onPressIn={pressIn}
        onPressOut={stop}
        disabled={disabled}
        faded={false}
        // A self-aligned piece keeps its own height: without `fit` the face's grow takes the row's (see `Ledge`).
        fit
        accessibilityLabel={accessibilityLabel}
        className="self-center"
        faceClassName="h-[40px] w-[40px] items-center justify-center bg-canvas-subtle dark:bg-canvas-subtle-dark"
      >
        <Icon name={icon} size={22} color={Families.neutral[scheme].on} />
      </Ledge>
    </View>
  );
}
