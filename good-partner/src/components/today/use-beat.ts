import { useRef, useState } from "react";
import {
  useDerivedValue,
  useSharedValue,
  type SharedValue,
} from "react-native-reanimated";
import { useClip, type Clip } from "@/components/stage/use-clip";
import {
  BEAT_REST,
  beatPose,
  type BeatPose,
} from "@/components/table/stamp-pose";
import { haptics } from "@/utils/haptics";
import { beatCues, feedbackAt, type BeatCue, type BeatForm } from "./beat";
import { BEAT_GATE, BEAT_SHAPE, TodayMotion } from "./motion";
import { useTodaySeed } from "./scenario-seed";

const TABLES: Record<BeatForm, BeatCue[]> = {
  full: beatCues("full"),
  short: beatCues("short"),
  reduced: beatCues("reduced"),
};
const cuesOf = (form: BeatForm) =>
  TABLES[form].map((c) => ({ at: c.at, id: c.id }));
const CUES = {
  full: cuesOf("full"),
  short: cuesOf("short"),
  reduced: cuesOf("reduced"),
};
/** What a skip still does: the Feedback rises. The haptics not yet fired are dropped (`skipTo`). */
const PEAKS = ["feedback"];
/** Reduce Motion lands the clip at once: every cue of the reduced form is a peak. */
const REDUCED_PEAKS = ["slam", "settled", "feedback"];

export type BeatRun = { form: BeatForm; slot: number };

export type Beat = {
  /** The beat in hand; null when none has played since this body mounted. */
  run: BeatRun | null;
  /** The beat's clock, from the press. */
  t: SharedValue<number>;
  /** The pose at `t` (the end pose when no beat runs). */
  pose: SharedValue<BeatPose>;
  /** The press: the lift starts and holds at its top until `land`. */
  start(form: BeatForm, slot: number): void;
  /** The write has landed and the view shows the slot done: the slam and the rest. */
  land(): void;
  /** The write failed: the card settles back from the lift. */
  fail(): void;
  /** A tap on the press catcher: every cue to its end, the haptics not yet fired dropped, the Feedback up now. */
  skip(): void;
  /** The catcher is up: from the slam to the Feedback's cue. */
  catching: boolean;
  /** The beat is waiting at its gate for the write. */
  waiting: boolean;
};

/**
 * The beat of Did it (07 §4.9) on one clock: `useClip` with the gate at the top of the lift, so everything from the
 * slam waits for the write and the view. One clip per form (each has its own cue table). Haptics come from the cues;
 * a skip drops the ones not yet fired. A scenario can hold it part-way (`seed.beat`).
 */
export function useBeat(o: { onFeedback(): void }): Beat {
  const seed = useTodaySeed();
  const [run, setRun] = useState<BeatRun | null>(
    seed?.beat ? { form: seed.beat.form, slot: 0 } : null,
  );
  const [phase, setPhase] = useState<"idle" | "waiting" | "catching" | "after">(
    "idle",
  );
  const open = useSharedValue(false);
  const skipping = useRef(false);
  const runRef = useRef<BeatRun | null>(run);
  const held = useSharedValue(seed?.beat?.at ?? 0);

  const onCue = (form: BeatForm) => (id: string) => {
    const cue = TABLES[form].find((c) => c.id === id);
    if (cue?.haptic && !skipping.current) haptics[cue.haptic]();
    if (id === "slam") setPhase("catching");
    if (id === "feedback") {
      setPhase("after");
      o.onFeedback();
    }
  };
  const gate = { at: BEAT_GATE, open };
  const full = useClip({
    duration: feedbackAt("full"),
    cues: CUES.full,
    peaks: PEAKS,
    gate,
    onCue: onCue("full"),
  });
  const short = useClip({
    duration: feedbackAt("short"),
    cues: CUES.short,
    peaks: PEAKS,
    gate,
    onCue: onCue("short"),
  });
  const reduced = useClip({
    duration: feedbackAt("reduced"),
    cues: CUES.reduced,
    peaks: REDUCED_PEAKS,
    onCue: onCue("reduced"),
  });
  const clipOf = (form: BeatForm): Clip =>
    form === "full" ? full : form === "short" ? short : reduced;

  const form = run?.form ?? "full";
  const t = seed?.beat ? held : clipOf(form).t;
  const active = run !== null;
  const pose = useDerivedValue<BeatPose>(() =>
    active ? beatPose(t.get(), form, BEAT_SHAPE) : BEAT_REST,
  );

  return {
    run,
    t,
    pose,
    start(f, slot) {
      const r = { form: f, slot };
      runRef.current = r;
      skipping.current = false;
      setRun(r);
      open.set(false);
      setPhase("waiting");
      // The reduced form has no lift: it waits for the write with nothing moving.
      if (f !== "reduced") clipOf(f).play();
    },
    land() {
      const r = runRef.current;
      if (!r) return;
      open.set(true);
      if (r.form === "reduced") clipOf("reduced").play();
    },
    fail() {
      const r = runRef.current;
      runRef.current = null;
      setPhase("idle");
      if (r && r.form !== "reduced")
        clipOf(r.form).rewind(TodayMotion.failBack, 0, () => setRun(null));
      else setRun(null);
    },
    skip() {
      const r = runRef.current;
      if (!r || phase !== "catching") return;
      skipping.current = true;
      clipOf(r.form).skip();
    },
    catching: phase === "catching",
    waiting: phase === "waiting",
  };
}
