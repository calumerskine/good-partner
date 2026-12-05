import { useEffect, useRef, useState } from "react";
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
import {
  beatCues,
  feedbackAt,
  skipTo,
  type BeatCue,
  type BeatForm,
} from "./beat";
import { BEAT_GATE, BEAT_SHAPE, TodayMotion } from "./motion";
import { useTodaySeed } from "./scenario-seed";

const TABLES: Record<BeatForm, BeatCue[]> = {
  full: beatCues("full"),
  short: beatCues("short"),
  reduced: beatCues("reduced"),
};
const cuesOf = (form: BeatForm) =>
  TABLES[form].map((c) => ({ at: c.at, id: c.id }));
const CUES = { full: cuesOf("full"), short: cuesOf("short") };
/** What a skip still does: the tile lands and the Feedback rises. The haptics not yet fired are dropped (`skipTo`). */
const PEAKS = ["tile", "feedback"];
/** The tile holds today's look this long: in effect until the beat's `tile` cue says it lands. */
const TILE_HOLD = 24 * 60 * 60 * 1000;

export type BeatRun = { form: BeatForm; slot: number };

export type Beat = {
  /** The beat in hand; null when none has played since this body mounted. */
  run: BeatRun | null;
  /** The beat's clock, from the press. */
  t: SharedValue<number>;
  /** The pose at `t` (the end pose when no beat runs). */
  pose: SharedValue<BeatPose>;
  /** What the header's `StageTiles` is told: the slot with a hold until the `tile` cue, then 0; null otherwise. */
  tile: { slot: number; delay: number } | null;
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
 * slam waits for the write and the view. One clip per form, full and short, each with its own cue table. Haptics
 * come from the cues; a skip drops the ones `skipTo` says were not yet fired. The header tile turns done on the
 * `tile` cue, not when the completion reaches the cache.
 *
 * The reduced form moves nothing, so it does not run through `useClip` (whose Reduce Motion path would fire every
 * cue at once): at the gate the slam's `success`, then the Feedback 400 ms later. A scenario can hold the beat
 * part-way (`seed.beat`).
 */
export function useBeat(o: { onFeedback(): void }): Beat {
  const seed = useTodaySeed();
  const [run, setRun] = useState<BeatRun | null>(
    seed?.beat ? { form: seed.beat.form, slot: 0 } : null,
  );
  const [phase, setPhase] = useState<"idle" | "waiting" | "catching" | "after">(
    "idle",
  );
  const [tile, setTile] = useState<{ slot: number; delay: number } | null>(
    null,
  );
  const open = useSharedValue(false);
  /** The cue ids whose haptics a skip dropped. */
  const dropped = useRef(new Set<string>());
  const runRef = useRef<BeatRun | null>(run);
  const held = useSharedValue(seed?.beat?.at ?? 0);
  const reducedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (reducedTimer.current) clearTimeout(reducedTimer.current);
    },
    [],
  );

  const raiseFeedback = () => {
    setPhase("after");
    setTile(null);
    o.onFeedback();
  };
  const cue = (form: BeatForm, id: string) => {
    const row = TABLES[form].find((c) => c.id === id);
    if (row?.haptic && !dropped.current.has(id)) haptics[row.haptic]();
    if (id === "slam") setPhase("catching");
    if (id === "tile") {
      const r = runRef.current;
      if (r) setTile({ slot: r.slot, delay: 0 });
    }
    if (id === "feedback") raiseFeedback();
  };
  const gate = { at: BEAT_GATE, open };
  const full = useClip({
    duration: feedbackAt("full"),
    cues: CUES.full,
    peaks: PEAKS,
    gate,
    onCue: (id) => cue("full", id),
  });
  const short = useClip({
    duration: feedbackAt("short"),
    cues: CUES.short,
    peaks: PEAKS,
    gate,
    onCue: (id) => cue("short", id),
  });
  const clipOf = (form: "full" | "short"): Clip =>
    form === "full" ? full : short;

  const form = run?.form ?? "full";
  const t = seed?.beat ? held : form === "short" ? short.t : full.t;
  const active = run !== null;
  const pose = useDerivedValue<BeatPose>(() =>
    active ? beatPose(t.get(), form, BEAT_SHAPE) : BEAT_REST,
  );

  return {
    run,
    t,
    pose,
    tile,
    start(f, slot) {
      const r = { form: f, slot };
      runRef.current = r;
      dropped.current = new Set();
      setRun(r);
      open.set(false);
      setPhase("waiting");
      // The reduced form has no lift and no tile landing: it waits for the write with nothing moving.
      if (f === "reduced") {
        setTile(null);
        return;
      }
      setTile({ slot, delay: TILE_HOLD });
      clipOf(f).play();
    },
    land() {
      const r = runRef.current;
      if (!r) return;
      open.set(true);
      if (r.form !== "reduced") return;
      // The reduced form's table: the slam at the gate, the Feedback after it.
      const slam = TABLES.reduced.find((c) => c.id === "slam");
      if (slam?.haptic) haptics[slam.haptic]();
      setPhase("catching");
      reducedTimer.current = setTimeout(() => {
        reducedTimer.current = null;
        raiseFeedback();
      }, feedbackAt("reduced"));
    },
    fail() {
      const r = runRef.current;
      runRef.current = null;
      setPhase("idle");
      setTile(null);
      if (r && r.form !== "reduced")
        clipOf(r.form).rewind(TodayMotion.failBack, 0, () => setRun(null));
      else setRun(null);
    },
    skip() {
      const r = runRef.current;
      if (!r || phase !== "catching") return;
      if (r.form === "reduced") {
        if (reducedTimer.current) clearTimeout(reducedTimer.current);
        reducedTimer.current = null;
        raiseFeedback();
        return;
      }
      const clip = clipOf(r.form);
      dropped.current = new Set(
        skipTo(TABLES[r.form], clip.t.get()).drop.map((c) => c.id),
      );
      clip.skip();
    },
    catching: phase === "catching",
    waiting: phase === "waiting",
  };
}
