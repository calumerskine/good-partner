import { useRef, useState } from "react";
import { useAppNav } from "@/components/shell/nav";
import { useAuth } from "@/contexts/auth-context";
import type { Copy } from "@/constants/copy";
import { useCopy } from "@/hooks/use-copy";
import type { Loop } from "@/hooks/use-loop";
import { useLoopActions } from "@/hooks/use-loop-actions";
import {
  useCanRemindLater,
  useNotificationAsk,
} from "@/hooks/use-notification-ask";
import { useNotificationPermission } from "@/hooks/use-notification-permission";
import type { Clock, Feedback, SwapReason, WallMs } from "@/types/domain";
import type { CompletionRow } from "@/utils/supabase/api/rows";
import { haptics } from "@/utils/haptics";
import { hasSeenNotToday, markNotTodaySeen } from "@/utils/local/today";
import { nextMorning } from "@/utils/loop/day-key";
import { laterOptions, typedLater } from "@/utils/loop/later-options";
import { MIN } from "@/utils/loop/time";
import type { LaterOption } from "@/utils/loop/types";
import { customAccepts, customChosen, customStart } from "./custom-time";
import { useTodaySeed, type SeedNotice } from "./scenario-seed";
import { customShown, laterShown } from "./today-screen";

export type TodaySheet =
  "when" | "later" | "custom" | "swap" | "feedback" | "note" | null;
/** What will bring the next card on screen, read once when it is dealt. */
export type DealNext = "oneMore" | "swap" | null;
type Busy =
  "onIt" | "remind" | "notToday" | "swap" | "didIt" | "oneMore" | "save" | null;

/** A Custom reminder cannot pass the next morning: 15 minutes before it is the last time on offer. */
const CUSTOM_END = 15 * MIN;

/**
 * Today's controller (07 §4.5 to §4.10, master's `today-controller.ts` pattern): one hook owns the sheet and its page,
 * the notice, what is in flight and the press handlers. Every write goes through `useLoopActions`, never optimistic;
 * a failed one shows `Copy.today.status.saveFailed` and the `warn` haptic. Anything decided after an `await` reads the
 * cache (`useLoopActions` does), not this render's `loop`.
 */
export function useTodayFlow(loop: Loop, o: { onFeedbackClosed(): void }) {
  const seed = useTodaySeed();
  const actions = useLoopActions();
  const nav = useAppNav();
  const ask = useNotificationAsk();
  const canRemindLater = useCanRemindLater();
  const permission = useNotificationPermission();
  const copy = useCopy();
  const { userId } = useAuth();

  const [sheet, setSheet] = useState<TodaySheet>(seed?.sheet ?? null);
  const [whenFor, setWhenFor] = useState<"onIt" | "remind">("onIt");
  const [held, setHeld] = useState<WallMs>(() => customStart(loop.now));
  /** The Custom page's time while it is still being typed; null once it is set or blurred. */
  const [draft, setDraft] = useState<Clock | null>(null);
  const [notice, setNotice] = useState<string | null>(() =>
    seedNotice(seed?.notice, copy),
  );
  const [sheetError, setSheetError] = useState<string | null>(null);
  const [flipped, setFlipped] = useState(seed?.flipped ?? false);
  const [busy, setBusy] = useState<Busy>(null);
  const [reason, setReason] = useState<SwapReason | null>(seed?.reason ?? null);
  const [next, setNext] = useState<DealNext>(null);
  const [swapping, setSwapping] = useState(false);
  // The Feedback and the note: the answer picked (undefined: the completion's own), the note open and its text.
  const [picked, setPicked] = useState<Feedback | null | undefined>(undefined);
  const [noteOpen, setNoteOpen] = useState(seed?.note !== undefined);
  const [note, setNote] = useState(seed?.note ?? "");

  const saveFailed = copy.today.status.saveFailed;
  const enrolledOn = loop.run?.enrolledOn ?? null;
  const morning = nextMorning(loop.now, loop.settings, enrolledOn);
  const end = morning - CUSTOM_END;
  const later: LaterOption[] = loop.run
    ? laterOptions({
        now: loop.now,
        settings: loop.settings,
        enrolledOn,
        sheet: copy.today.whenSheet,
      })
    : [];
  const custom = customShown(loop.now, morning);

  /** One write at a time: `busy` names it; a failure is a notice and a `warn`. */
  const attempt = async (
    name: Exclude<Busy, null>,
    run: () => Promise<void>,
  ): Promise<boolean> => {
    if (busy) return false;
    setBusy(name);
    try {
      await run();
      return true;
    } catch {
      haptics.warn();
      setNotice(saveFailed);
      return false;
    } finally {
      setBusy(null);
    }
  };

  /** A save from a sheet: the sheet is locked while it is out, and a failure stays in the sheet. */
  const inSheet = async (run: () => Promise<void>): Promise<boolean> => {
    if (busy) return false;
    setBusy("save");
    setSheetError(null);
    try {
      await run();
      return true;
    } catch {
      haptics.warn();
      setSheetError(saveFailed);
      return false;
    } finally {
      setBusy(null);
    }
  };

  // Whether the Feedback is up, read after an await: a save that lands after Skip must not close it twice.
  const feedbackUp = useRef(seed?.sheet === "feedback");
  const closeFeedback = () => {
    if (!feedbackUp.current) return;
    feedbackUp.current = false;
    setSheet(null);
    setSheetError(null);
    setNoteOpen(false);
    o.onFeedbackClosed();
  };

  const granted = (answer: "granted" | "denied" | "notNow" | null) =>
    answer === "granted" ||
    (answer === null && permission.status === "granted");

  /** The ask first while it is due (S5 raises its sheet); then the answer decides (07 §4.5's table). */
  const askFirst = async (): Promise<
    "granted" | "denied" | "notNow" | null
  > => {
    if (!ask.due) return null;
    setSheet(null);
    return ask.ask();
  };

  /** A time or Now picked for "I'm on it". */
  const commitOnIt = async (at: WallMs | null) => {
    const answer = await askFirst();
    setSheet(null);
    await attempt("onIt", async () => {
      if (granted(answer)) await actions.onIt({ remindAt: at });
      else if (at !== null) {
        await actions.onIt({ remindAt: null });
        setNotice(copy.today.states.notificationsOff);
      } else await actions.onIt();
    });
  };

  /** A time picked for Remind me (spec review note 3: the ask comes first here too). */
  const commitRemind = async (at: WallMs) => {
    const answer = await askFirst();
    setSheet(null);
    if (!granted(answer)) {
      setNotice(copy.today.states.notificationsOff);
      return;
    }
    await attempt("remind", () => actions.remind(at));
  };

  const pick = (at: WallMs | null) => {
    if (whenFor === "remind" && at !== null) return commitRemind(at);
    return commitOnIt(at);
  };

  return {
    sheet,
    notice,
    sheetError,
    flipped,
    busy,
    reason,
    swapping,
    /** What brings the next card on screen; `takeNext` clears it once that card's deal has started. */
    next,
    takeNext: () => {
      setNext(null);
      setSwapping(false);
    },
    close: () => {
      setSheet(null);
      setSheetError(null);
    },
    flip: () => setFlipped((f) => !f),
    clearNotice: () => setNotice(null),
    setNotice,

    // ── the card's controls ──
    imOnIt: () => {
      setNotice(null);
      const v = loop.view;
      // A pulled card with two notifications already set for the day: straight to Active (D §10.1).
      if (
        v.kind === "card" &&
        v.pulled &&
        permission.status === "granted" &&
        !canRemindLater
      ) {
        void attempt("onIt", () => actions.onIt());
        return;
      }
      setWhenFor("onIt");
      setSheet("when");
    },
    remindMe: () => {
      setNotice(null);
      setWhenFor("remind");
      setSheet("later");
    },
    notToday: async () => {
      setNotice(null);
      const ok = await attempt("notToday", () => actions.notToday("user"));
      if (ok && userId && !hasSeenNotToday(userId)) {
        setNotice(copy.today.states.firstNotToday);
        markNotTodaySeen(userId);
      }
    },
    openSwap: () => {
      setNotice(null);
      setReason(null);
      setSheetError(null);
      setSheet("swap");
    },
    pickReason: (r: SwapReason) => setReason((was) => (was === r ? null : r)),
    swapGo: async () => {
      if (busy) return;
      setBusy("swap");
      setSheetError(null);
      // Set before the write: the replacement can reach the cache before the call returns.
      setSwapping(true);
      setNext("swap");
      try {
        const r = await actions.swap(reason);
        setSheet(null);
        setFlipped(false);
        setNotice(
          r.left > 0 ? copy.today.swap.leftOne : copy.today.swap.leftNone,
        );
      } catch {
        setSwapping(false);
        setNext(null);
        haptics.warn();
        setSheetError(saveFailed);
      } finally {
        setBusy(null);
      }
    },

    // ── the When sheet ──
    when: {
      for: whenFor,
      later,
      custom,
      laterShown: laterShown({ options: later.length, custom }),
      /** Remind me: while another reminder fits the day, or the card already has one to replace (07 risk 7). */
      remindShown:
        laterShown({ options: later.length, custom }) &&
        (canRemindLater ||
          (loop.view.kind === "card" && loop.view.remindAt !== null)),
      held,
      /** What the button names and sets: the time being typed when the sheet takes it, else the time held. */
      chosen: customChosen({ draft, held, now: loop.now, end }),
      end,
      now: () => pick(null),
      toLater: () => setSheet("later"),
      pick: (at: WallMs) => pick(at),
      toCustom: () => {
        setHeld(customStart(loop.now));
        setDraft(null);
        setSheet("custom");
      },
      step: (next: Clock) => {
        setDraft(null);
        setHeld((h) =>
          typedLater({ typed: next, held: h, now: loop.now, end }),
        );
      },
      draft: setDraft,
      accept: (t: Clock) => customAccepts({ typed: t, now: loop.now, end }),
      customGo: () => pick(customChosen({ draft, held, now: loop.now, end })),
    },

    // ── the Feedback and the note (07 §4.10) ──
    feedback: {
      picked,
      noteOpen,
      note,
      setNote,
      openNote: () => setNoteOpen(true),
      /** The Feedback's cue: the sheet rises for this completion. */
      open: (c: CompletionRow) => {
        feedbackUp.current = true;
        setPicked(undefined);
        setNote(c.note ?? "");
        setSheetError(null);
        setSheet("feedback");
      },
      close: closeFeedback,
      /** An answer: saved and closed, unless the note is open, where it only selects. */
      pick: async (c: CompletionRow, v: Feedback) => {
        setPicked(v);
        if (noteOpen) return;
        if (await inSheet(() => actions.saveFeedback(c.id, v))) closeFeedback();
      },
      /** Save with the note open: the answer picked, if any, and the note. */
      save: async (c: CompletionRow) => {
        const answer = picked === undefined ? c.feedback : picked;
        const ok = await inSheet(async () => {
          if (answer && answer !== c.feedback)
            await actions.saveFeedback(c.id, answer);
          await actions.saveNote(c.id, note.trim() || null);
        });
        if (ok) closeFeedback();
      },
    },
    note: {
      open: (c: CompletionRow) => {
        setNote(c.note ?? "");
        setSheetError(null);
        setNotice(null);
        setSheet("note");
      },
      save: async (c: CompletionRow) => {
        if (await inSheet(() => actions.saveNote(c.id, note.trim() || null))) {
          setSheet(null);
        }
      },
    },

    // ── the rest ──
    openProgram: () => nav.openProgram(),
    openDoneAction: (slot: number) => {
      if (loop.run) nav.openDoneAction({ runId: loop.run.id, slot });
    },
    openPaywall: () => {
      setNotice(null);
      nav.openPaywall("gate");
    },
    openEnding: () => nav.openEnding(),
    openMorning: () => nav.openClockSetting("morning"),
    setNext,
    actions,
    nav,
    setSheet,
    setSheetError,
    setFlipped,
    setBusy,
    attempt,
  };
}

export type TodayFlow = ReturnType<typeof useTodayFlow>;

function seedNotice(n: SeedNotice | undefined, copy: Copy): string | null {
  if (!n) return null;
  if (n === "swap.leftOne") return copy.today.swap.leftOne;
  if (n === "swap.leftNone") return copy.today.swap.leftNone;
  if (n === "saveFailed") return copy.today.status.saveFailed;
  return copy.today.states[n];
}
