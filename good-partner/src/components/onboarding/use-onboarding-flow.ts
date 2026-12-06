import { useEffect, useEffectEvent, useRef, useState } from "react";
import { AppState } from "react-native";
import { useSQLiteContext } from "expo-sqlite";
import { clearOnboardingState, getOnboardingState, upsertOnboardingState } from "@/utils/sqlite/onboarding";
import {
  decodeSaved,
  encodeSaved,
  flowReducer,
  fresh,
  stepId,
  type Ctx,
  type FlowEvent,
  type FlowState,
  type SavedFlow,
} from "./flow";

/** The one row the flow is saved under. A row under any other id is the old wizard's, cleared at hydration. */
export const ONBOARDING_ROW = "onboarding";
/** Writes wait this long for the next change (a stepper held, a word typed). */
const SAVE_DEBOUNCE = 300;

type Read =
  | { status: "reading" }
  | { status: "read"; row: { stepId: string; saved: SavedFlow } | null; saving: boolean };

/**
 * The flow's state, read from SQLite once and saved back as it changes (09
 * §4.6). Hydrates during render, as the old wizard did, once the content and
 * the row are both in, so there is no frame of Welcome before a resume. A row
 * that is not a v2 save is cleared and the flow starts fresh. A failed read is
 * not an error: the flow starts fresh and saving is off for the session.
 *
 * Writes are debounced, flushed on unmount and when the app leaves the front,
 * and never made in `preview` (the gallery) or once `finish` has cleared the
 * row. Side screens, the sheet and the moves are never saved.
 */
export function useOnboardingFlow(o: {
  ctx: Ctx | null;
  preview: FlowState | null;
  /** The camera is on the wizard. The scene's hooks run on the home scene too, where nothing is saved. */
  active: boolean;
}): {
  /** The state is hydrated (or fresh) and the steps are known. */
  ready: boolean;
  s: FlowState;
  dispatch(e: FlowEvent): void;
  /** The user is settled: the row is cleared and nothing is written again in this session. */
  finish(): Promise<void>;
} {
  const db = useSQLiteContext();
  const { ctx, preview } = o;
  const previewing = preview !== null;
  const [read, setRead] = useState<Read>(() =>
    previewing ? { status: "read", row: null, saving: false } : { status: "reading" },
  );
  const [s, setS] = useState<FlowState | null>(null);
  const [finished, setFinished] = useState(false);
  const off = useRef(false);
  const pending = useRef<string | null>(null);

  useEffect(() => {
    if (previewing) return;
    let alive = true;
    void (async () => {
      try {
        const row = await getOnboardingState(db);
        const saved = row ? decodeSaved(row.answers) : null;
        const ours = row !== null && row.id === ONBOARDING_ROW && saved !== null;
        if (row && !ours) {
          await clearOnboardingState(db).catch((e: unknown) => {
            console.warn("[onboarding] Failed to clear an old onboarding row", e);
          });
        }
        if (alive) setRead({ status: "read", row: ours && saved ? { stepId: row.currentStep, saved } : null, saving: true });
      } catch (e) {
        console.warn("[onboarding] Failed to read the onboarding row; starting fresh, saving off", e);
        if (alive) setRead({ status: "read", row: null, saving: false });
      }
    })();
    return () => {
      alive = false;
    };
  }, [db, previewing]);

  // Hydration, during render: the first frame the scene draws is already the step to resume on.
  if (s === null && ctx !== null && read.status === "read") {
    setS(preview ?? (read.row ? flowReducer(ctx, fresh(), { type: "hydrate", ...read.row }) : fresh()));
  }

  const saving = o.active && !previewing && read.status === "read" && read.saving && !finished;
  const step = s !== null && ctx !== null ? ctx.steps[s.i] : undefined;
  const snapshot = s !== null && step !== undefined ? JSON.stringify([stepId(step), encodeSaved(s)]) : null;

  const flush = useEffectEvent(() => {
    const json = pending.current;
    pending.current = null;
    if (json === null || off.current) return;
    const [id, saved] = JSON.parse(json) as [string, Record<string, unknown>];
    upsertOnboardingState(db, ONBOARDING_ROW, id, saved).catch((e: unknown) => {
      console.warn("[onboarding] Failed to save the onboarding row", e);
    });
  });

  useEffect(() => {
    // Off the wizard nothing is saved: a snapshot still pending when the camera leaves is dropped, not written by
    // the next background or the unmount.
    if (!saving) {
      pending.current = null;
      return;
    }
    if (snapshot === null) return;
    pending.current = snapshot;
    const timer = setTimeout(() => flush(), SAVE_DEBOUNCE);
    return () => clearTimeout(timer);
  }, [saving, snapshot]);

  // What is pending goes out when the app leaves the front, and when the scene goes.
  useEffect(() => {
    const sub = AppState.addEventListener("change", (st) => {
      if (st !== "active") flush();
    });
    return () => {
      sub.remove();
      flush();
    };
  }, []);

  const dispatch = (e: FlowEvent) => {
    setS((prev) => (prev !== null && ctx !== null ? flowReducer(ctx, prev, e) : prev));
  };

  const finish = async () => {
    if (previewing) return;
    off.current = true;
    pending.current = null;
    setFinished(true);
    await clearOnboardingState(db).catch((e: unknown) => {
      console.warn("[onboarding] Failed to clear the onboarding row", e);
    });
  };

  return { ready: s !== null && ctx !== null, s: s ?? fresh(), dispatch, finish };
}
