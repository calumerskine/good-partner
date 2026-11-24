import { useEffect, useState } from "react";
import { useFrameCallback, useSharedValue, type SharedValue } from "react-native-reanimated";
import { ThemedText } from "@/components/themed-text";

/**
 * DEVICE SPIKE (Task 19) — throwaway. The UI thread's frame times since the
 * last `reset()`: the worst frame, the mean rate, and how many frames ran past
 * 60 fps's budget (a frame over ~17.5 ms is a dropped frame at 60 Hz; on a
 * 120 Hz panel the budget is 8.3 ms, but the spec's bar is "holds 60").
 */
export type FrameMeter = {
  worst: SharedValue<number>;
  frames: SharedValue<number>;
  elapsed: SharedValue<number>;
  slow: SharedValue<number>;
  reset(): void;
};

const BUDGET_60 = 17.5;

export function useFrameMeter(): FrameMeter {
  const worst = useSharedValue(0);
  const frames = useSharedValue(0);
  const elapsed = useSharedValue(0);
  const slow = useSharedValue(0);
  // A reset drops the first interval after it: that gap spans the press.
  const skipNext = useSharedValue(true);

  useFrameCallback((f) => {
    const dt = f.timeSincePreviousFrame;
    if (dt == null) return;
    if (skipNext.get()) {
      skipNext.set(false);
      return;
    }
    frames.set(frames.get() + 1);
    elapsed.set(elapsed.get() + dt);
    if (dt > worst.get()) worst.set(dt);
    if (dt > BUDGET_60) slow.set(slow.get() + 1);
  });

  return {
    worst,
    frames,
    elapsed,
    slow,
    reset() {
      worst.set(0);
      frames.set(0);
      elapsed.set(0);
      slow.set(0);
      skipNext.set(true);
    },
  };
}

/** Polled four times a second from JS, so the readout costs the UI thread nothing. */
export function FrameReadout({ meter }: { meter: FrameMeter }) {
  const [text, setText] = useState("—");
  const { worst, frames, elapsed, slow } = meter;
  useEffect(() => {
    const id = setInterval(() => {
      const n = frames.get();
      const ms = elapsed.get();
      const fps = ms > 0 ? (n * 1000) / ms : 0;
      setText(
        `worst ${worst.get().toFixed(1)} ms · avg ${fps.toFixed(0)} fps · ${slow.get()}/${n} over 60's budget`,
      );
    }, 250);
    return () => clearInterval(id);
  }, [worst, frames, elapsed, slow]);
  return (
    <ThemedText type="ledgerNumber" className="text-content dark:text-content-dark">
      {text}
    </ThemedText>
  );
}
