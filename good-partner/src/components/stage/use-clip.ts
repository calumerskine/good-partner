import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useFrameCallback, useSharedValue, type SharedValue } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { Motion } from "@/constants/motion";
import { useReduceMotion } from "@/hooks/use-reduce-motion";
import { clockAt, dueCues, guarded, skipCues, type Cue, type Freeze } from "./clip";

export type ClipDef = {
  /** The clip's length on its own clock, in ms (freezes not included). */
  duration: number;
  cues?: Cue[];
  /** Hit-stops: the clock holds at `at` for `ms` of real time. */
  freezes?: Freeze[];
  /** The cue ids a skip still fires (once each), and the only ones Reduce Motion fires. */
  peaks?: string[];
  /** Touches inside this many real ms of `play()` are swallowed (catalogue rule 15). */
  guardMs?: number;
  onCue?: (id: string) => void;
  onEnd?: () => void;
};

export type Clip = {
  /** The clip's clock, 0..duration. Every transform of the moment derives from this. */
  t: SharedValue<number>;
  play(): void;
  /** To the end state now; the unfired peaks fire once. */
  skip(): void;
  /** Pause the clock — the commit holds while the day's write is pending. */
  hold(): void;
  resume(): void;
  /** Back to the start, stopped, nothing fired. */
  reset(): void;
  /** Whether a touch now falls inside the arrival guard and should be ignored. */
  guarded(): boolean;
  playing: boolean;
  /** Reduce Motion: the clip lands on its end state behind a `Motion.reduce.fade`. */
  reduced: boolean;
};

const NO_CUES: Cue[] = [];
const NO_FREEZES: Freeze[] = [];
const NO_PEAKS: string[] = [];

/**
 * One clock for one moment (spec §10 "How an effect is built"). A single
 * shared value `t` advanced on the UI thread by a frame callback, through
 * `clockAt` so hit-stops are freezes; the cues crossed each frame are sent to
 * `onCue` on the JS thread. Moments derive **all** their transforms from `t` —
 * no `withDelay`, no `setTimeout` — so skip, hold and Reduce Motion are one
 * line each here and correct everywhere.
 *
 * Under Reduce Motion `play()` puts `t` at the end at once, fires only the
 * peaks, and ends after `Motion.reduce.fade`: the consumer shows the end state
 * through that fade (`reduced` tells it to).
 */
export function useClip(def: ClipDef): Clip {
  const reduced = useReduceMotion();
  const { duration } = def;
  const cues = def.cues ?? NO_CUES;
  const freezes = def.freezes ?? NO_FREEZES;
  const peaks = def.peaks ?? NO_PEAKS;
  const guardMs = def.guardMs ?? 0;

  const t = useSharedValue(0);
  /** Real ms the clip has run, holds excluded. */
  const real = useSharedValue(0);
  /** The clock on the previous frame; -1 before the first, so a cue at 0 fires. */
  const prev = useSharedValue(-1);
  const lastTs = useSharedValue(-1);
  const held = useSharedValue(false);
  const done = useSharedValue(true);
  /** Which `play()` the frames belong to: a late end from an earlier run is dropped. */
  const run = useSharedValue(0);
  /** Real time `play()` was called, for the arrival guard (JS clock). */
  const startedAt = useRef(0);
  const reduceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [playing, setPlaying] = useState(false);

  // The latest callbacks, read on the JS thread when a cue or the end arrives,
  // so a re-render mid-clip never fires a stale handler.
  const handlers = useRef({ onCue: def.onCue, onEnd: def.onEnd });
  useLayoutEffect(() => {
    handlers.current = { onCue: def.onCue, onEnd: def.onEnd };
  });

  const fireCues = (ids: string[]) => {
    for (const id of ids) handlers.current.onCue?.(id);
  };

  const finish = (of: number) => {
    if (of !== run.get()) return;
    setPlaying(false);
    handlers.current.onEnd?.();
  };

  const frame = useFrameCallback((info) => {
    "worklet";
    if (done.get()) return;
    const ts = info.timestamp;
    const last = lastTs.get();
    lastTs.set(ts);
    const dt = last < 0 || held.get() ? 0 : ts - last;
    real.set(real.get() + dt);
    const now = Math.min(clockAt(real.get(), freezes), duration);
    const due = dueCues(cues, prev.get(), now);
    prev.set(now);
    t.set(now);
    if (due.length > 0) scheduleOnRN(fireCues, due);
    if (now >= duration) {
      done.set(true);
      scheduleOnRN(finish, run.get());
    }
  }, false);

  // The clock runs only while the clip plays: off at the end, a skip or a reset.
  useEffect(() => {
    if (!playing) frame.setActive(false);
  }, [playing, frame]);

  const clearReduceTimer = () => {
    if (reduceTimer.current) clearTimeout(reduceTimer.current);
    reduceTimer.current = null;
  };

  useEffect(() => clearReduceTimer, []);

  const stop = () => {
    clearReduceTimer();
    done.set(true);
    frame.setActive(false);
  };

  return {
    t,
    play() {
      stop();
      run.set(run.get() + 1);
      startedAt.current = Date.now();
      held.set(false);
      if (reduced) {
        // Same end state, no travel: the peaks once, then the end after a fade.
        t.set(duration);
        prev.set(duration);
        fireCues(skipCues(cues, -1, peaks));
        setPlaying(true);
        reduceTimer.current = setTimeout(() => {
          reduceTimer.current = null;
          setPlaying(false);
          handlers.current.onEnd?.();
        }, Motion.reduce.fade);
        return;
      }
      real.set(0);
      prev.set(-1);
      lastTs.set(-1);
      t.set(0);
      done.set(false);
      setPlaying(true);
      frame.setActive(true);
    },
    skip() {
      const wasPlaying = !done.get() || reduceTimer.current !== null;
      const now = prev.get();
      stop();
      t.set(duration);
      prev.set(duration);
      if (!wasPlaying) return;
      fireCues(skipCues(cues, now, peaks));
      setPlaying(false);
      handlers.current.onEnd?.();
    },
    hold() {
      held.set(true);
    },
    resume() {
      // The frame after a hold must not count the time held.
      lastTs.set(-1);
      held.set(false);
    },
    reset() {
      stop();
      held.set(false);
      real.set(0);
      prev.set(-1);
      t.set(0);
      setPlaying(false);
    },
    guarded() {
      return guarded(Date.now() - startedAt.current, guardMs);
    },
    playing,
    reduced,
  };
}
