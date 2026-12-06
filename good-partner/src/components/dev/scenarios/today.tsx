import {
  TodaySeedProvider,
  type TodaySeed,
} from "@/components/today/scenario-seed";
import { TodayRegion } from "@/components/today/today-region";
import type { Entitlements } from "@/utils/loop/types";
import type { Action } from "@/utils/sanity/types/action";
import type { ReactNode } from "react";
import type { Fixture, FixtureContent } from "../fixtures";
import type { FixtureName, FixtureSpec, Scenario } from "../scenario";

const noop = () => {};
/** A note as a user might leave one. */
const FIXTURE_NOTE = "She laughed and said I should do it more often.";
const PREMIUM: Entitlements = {
  loading: false,
  premium: true,
  programs: [],
  everPurchased: true,
};

/** Today, with a scenario's seed when it has one (07 §8). */
function today(seed?: TodaySeed): () => ReactNode {
  return function render() {
    const region = <TodayRegion fresh={false} onArrived={noop} />;
    return seed ? (
      <TodaySeedProvider seed={seed}>{region}</TodaySeedProvider>
    ) : (
      region
    );
  };
}

const at = (name: FixtureName, patch: Partial<FixtureSpec>) => ({
  name,
  patch,
});

/** The run in hand's slot 2 swapped for its backup, as the database would hold it after `swap`. */
function swappedSlotTwo(f: Fixture, c: FixtureContent): Fixture {
  const run = f.runs.find((r) => r.status === "active");
  if (!run) return f;
  const entry = c.sequences[run.programId]?.find(
    (s) => s.profile === run.profile,
  )?.slots[1];
  if (!entry) return f;
  const sequence = run.sequence.map((id, i) => (i === 1 ? entry.backup : id));
  return {
    ...f,
    runs: f.runs.map((r) => (r.id === run.id ? { ...r, sequence } : r)),
    swaps: [
      ...f.swaps,
      {
        runId: run.id,
        slot: 2,
        originalActionId: run.sequence[1],
        replacementActionId: entry.backup,
        kind: "backup",
        reason: "too_much",
        createdAt: new Date(f.now).toISOString(),
      },
    ],
  };
}

/** The run in hand's newest completion, changed. */
function lastCompletion(patch: Partial<Fixture["completions"][number]>) {
  return (f: Fixture): Fixture => {
    const run =
      f.runs.find((r) => r.status === "active") ?? f.runs[f.runs.length - 1];
    const own = f.completions.filter((c) => c.runId === run?.id);
    const last = own.reduce<(typeof own)[number] | null>(
      (a, c) => (!a || c.slot > a.slot ? c : a),
      null,
    );
    if (!last) return f;
    return {
      ...f,
      completions: f.completions.map((c) =>
        c.id === last.id ? { ...c, ...patch } : c,
      ),
    };
  };
}

/** One more today already pressed on the loop's day: the next card is pulled forward, Waiting. */
function pulled(f: Fixture): Fixture {
  const run = f.runs.find((r) => r.status === "active");
  if (!run) return f;
  const own = f.completions.filter((c) => c.runId === run.id);
  const last = own[own.length - 1];
  if (!last) return f;
  const row = {
    runId: run.id,
    dayKey: last.dayKey,
    state: "waiting" as const,
    slot: own.length + 1,
    remindAt: null,
    onItAt: null,
    closedBy: null,
    oneMore: true,
  };
  return {
    ...f,
    days: [
      ...f.days.filter(
        (d) => !(d.runId === run.id && d.dayKey === last.dayKey),
      ),
      row,
    ],
  };
}

/** Every action in the content set to one feedback type or intensity: enough for a still about one of them. */
const everyAction =
  (patch: Partial<Action>) =>
  (c: FixtureContent): FixtureContent => ({
    ...c,
    actions: Object.fromEntries(
      Object.entries(c.actions).map(([id, a]) => [id, { ...a, ...patch }]),
    ),
  });

export const scenarios: Scenario[] = [
  // ── states ──
  {
    id: "today.waiting",
    group: "today · states",
    label: "Waiting: action 2",
    fixture: "waiting",
    render: today(),
  },
  {
    id: "today.active",
    group: "today · states",
    label: "Active, no reminder",
    fixture: at("active", { remind: null }),
    render: today(),
  },
  {
    id: "today.active · reminder set",
    group: "today · states",
    label: "Active, reminder at 18:30",
    fixture: "active",
    render: today(),
  },
  {
    id: "today.closed",
    group: "today · states",
    label: "Closed after Not today",
    fixture: "closed",
    render: today(),
  },
  {
    id: "today.carried-over",
    group: "today · states",
    label: "Carried over two mornings",
    fixture: "carried",
    render: today(),
  },

  // ── first ──
  {
    id: "today.first-time",
    group: "today · first",
    label: "The first card",
    fixture: "first",
    render: today(),
  },
  {
    id: "sheet.when",
    group: "today · first",
    label: "When: Now or later",
    fixture: "first",
    render: today({ sheet: "when" }),
  },
  {
    id: "sheet.later-today",
    group: "today · first",
    label: "Later today at 10:15",
    fixture: at("waiting", { time: "10:15" }),
    render: today({ sheet: "later" }),
  },
  {
    id: "today.active · notifications refused",
    group: "today · first",
    label: "Active, notifications off",
    fixture: at("active", { remind: null }),
    render: today({ notice: "notificationsOff" }),
  },

  // ── swaps ──
  {
    id: "sheet.swap",
    group: "today · swaps",
    label: "Swap, too much picked",
    fixture: "waiting",
    render: today({ sheet: "swap", reason: "too_much" }),
  },
  {
    id: "today.waiting · after a swap",
    group: "today · swaps",
    label: "Waiting after a swap, one left",
    fixture: "waiting",
    edit: swappedSlotTwo,
    render: today({ notice: "swap.leftOne" }),
  },
  {
    id: "card.back · why this works",
    group: "today · swaps",
    label: "The card's back",
    fixture: "waiting",
    render: today({ flipped: true }),
  },

  // ── locked, letter, endings ──
  {
    id: "today.locked",
    group: "today · locked",
    label: "Stage 2 behind the gate",
    fixture: "locked",
    render: today(),
  },
  {
    id: "today.waiting · action 6, after the letter",
    group: "today · letter",
    label: "Action 6, premium, next morning",
    fixture: at("stageOneDoneFree", { today: 0, entitlements: PREMIUM }),
    render: today(),
  },
  {
    id: "today.waiting · the second program",
    group: "today · ending",
    label: "The second program's action 3",
    fixture: "secondProgram",
    render: today(),
  },
  {
    id: "today.program-complete",
    group: "today · ending",
    label: "Resting on a finished program",
    fixture: "finished",
    render: today(),
  },
  {
    id: "today.pending",
    group: "today · ending",
    label: "Entitlements loading",
    fixture: at("locked", {
      entitlements: {
        loading: true,
        premium: false,
        programs: [],
        everPurchased: false,
      },
    }),
    render: today(),
  },

  // ── after Did it ──
  {
    id: "today.done",
    group: "today · after",
    label: "Done: action 2",
    fixture: "done",
    render: today(),
  },
  {
    id: "today.done · the stamp",
    group: "today · after",
    label: "The beat, held at 380 ms",
    fixture: "done",
    render: today({ beat: { form: "full", at: 380 } }),
  },
  {
    id: "sheet.feedback · feeling",
    group: "today · after",
    label: "The Feedback, a feeling",
    fixture: "done",
    content: everyAction({ feedbackType: "feeling" }),
    edit: lastCompletion({ feedback: null }),
    render: today({ sheet: "feedback" }),
  },
  {
    id: "sheet.feedback · reaction, with a note",
    group: "today · after",
    label: "The Feedback, smiled, the note open",
    fixture: "done",
    content: everyAction({ feedbackType: "reaction" }),
    edit: lastCompletion({ feedback: "smiled", note: FIXTURE_NOTE }),
    render: today({ sheet: "feedback", note: FIXTURE_NOTE }),
  },
  {
    id: "today.done · with a note",
    group: "today · after",
    label: "Done with a note",
    fixture: "done",
    edit: lastCompletion({ note: FIXTURE_NOTE }),
    render: today(),
  },
  {
    id: "today.done · stage end",
    group: "today · after",
    label: "Action 5: the stage moment",
    fixture: at("stageOneDoneFree", { entitlements: PREMIUM }),
    render: today(),
  },
  {
    id: "today.one-more · dealt",
    group: "today · after",
    label: "One more today: action 3, pulled",
    fixture: "done",
    edit: pulled,
    render: today(),
  },
  {
    id: "today.done · two today",
    group: "today · after",
    label: "Two done today: no One more",
    fixture: "doneNoMore",
    render: today(),
  },
  {
    id: "today.done · next is vulnerable",
    group: "today · after",
    label: "Done, the next action vulnerable",
    fixture: "done",
    content: everyAction({ intensity: "vulnerable" }),
    render: today(),
  },
];
