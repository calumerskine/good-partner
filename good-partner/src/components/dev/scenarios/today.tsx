import {
  TodaySeedProvider,
  type TodaySeed,
} from "@/components/today/scenario-seed";
import { TodayRegion } from "@/components/today/today-region";
import type { Entitlements } from "@/utils/loop/types";
import type { ReactNode } from "react";
import type { Fixture, FixtureContent } from "../fixtures";
import type { FixtureName, FixtureSpec, Scenario } from "../scenario";

const noop = () => {};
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
];
