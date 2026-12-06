// A named user for each state of A §10, built as the database would hold it (06 §4.13). Pure: imports `@/` only
// as types and its siblings by relative path. Ports the lab's `scenario()` day arithmetic. Checked by
// fixtures.check.mjs, which proves each fixture puts `today()` in the state it names.
import type { Copy } from "@/constants/copy";
import type { Account } from "@/hooks/account-of";
import type { StoreOffer } from "@/hooks/store-rules";
import type {
  Clock,
  DayKey,
  DayState,
  DimensionId,
  Feedback,
  LivingSituation,
  RelationshipState,
  Scores,
  WallMs,
} from "@/types/domain";
import type { DayRow, Entitlements, LoopRun } from "@/utils/loop/types";
import type { Action } from "@/utils/sanity/types/action";
import type { AppConfig } from "@/utils/sanity/types/app-config";
import type { OnboardingContent } from "@/utils/sanity/types/onboarding";
import type { Program, ProgramSequence } from "@/utils/sanity/types/program";
import type {
  CompletionRow,
  DayRowDb,
  MilestoneEvent,
  ProfileRow,
  RunRow,
  SwapRow,
} from "@/utils/supabase/api/rows";
import { stampForKey, toDayRows, toLoopRun, toShape, wallToInstant } from "../../hooks/loop/adapt.ts";
import { celebrationLine } from "../../utils/loop/celebration-line.ts";
import { dayKey, nextMorning } from "../../utils/loop/day-key.ts";
import { profileKey } from "../../utils/loop/profile-key.ts";
import { nextPrograms } from "../../utils/loop/rank-programs.ts";
import { scores as scoresOf } from "../../utils/loop/scores.ts";
import { addDays, keyOf, MIN, minutesOf, msOfKey } from "../../utils/loop/time.ts";
import { today } from "../../utils/loop/today.ts";

export type FixtureName =
  | "first"
  | "waiting"
  | "active"
  | "closed"
  | "done"
  | "doneNoMore"
  | "carried"
  | "stageOneDoneFree"
  | "locked"
  | "subscriberMid"
  | "oneShot"
  | "lapsed"
  | "finished"
  | "secondProgram";

export type FixtureSpec = {
  programId: number;
  living: LivingSituation;
  state: RelationshipState;
  entitlements: Entitlements;
  /** Actions done in all, `today` of them on the loop's day. */
  done: number;
  today: number;
  dayState: DayState;
  remind: Clock | null;
  /** Mornings that pass with nothing done. */
  gap: number;
  /** The time of day on the loop's day. */
  time: Clock;
  /** The morning after action 20. */
  finished: boolean;
  second: null | { done: number; state: RelationshipState };
  letter: "none" | "skipped" | "sealed" | "opened";
  momentSeen: boolean;
  paywallSeenDaysAgo: number | null;
  togetherMonths: number;
  account: Account;
  launch: boolean;
};

export type FixtureContent = {
  programs: Program[];
  actions: Record<string, Action>;
  sequences: Record<number, ProgramSequence[]>;
  copy: Copy;
  config: AppConfig;
  onboarding: OnboardingContent | null;
};

export type Fixture = {
  name: string;
  now: WallMs;
  userId: "fixture-user";
  profile: ProfileRow;
  runs: RunRow[];
  completions: CompletionRow[];
  days: DayRowDb[];
  swaps: SwapRow[];
  events: MilestoneEvent[];
  entitlements: Entitlements;
  storeOffer: StoreOffer;
  account: Account;
};

/** 1 December 2026, a Tuesday, 19:40: onboarding ends in the evening (the lab's `START`). */
export const START: WallMs = Date.UTC(2026, 11, 1, 19, 40);
export const FIXTURE_USER = "fixture-user" as const;
export const BASELINE: Scores = { presence: 42, expression: 38, initiative: 51, resilience: 60, curiosity: 55, reliability: 47 };
export const FIXTURE_LETTER = "Because when it is good between us, everything else is easier. I want more of those days.";

const FREE: Entitlements = { loading: false, premium: false, programs: [], everPurchased: false };
const PREMIUM: Entitlements = { loading: false, premium: true, programs: [], everPurchased: true };
const APPLE: Account = { via: "apple", email: "sam@icloud.com", confirmed: true, hidden: false };
const EMAIL: Account = { via: "email", email: "sam@example.com", confirmed: true, hidden: false };

/** The lab's `newSim`. */
const DEFAULTS: FixtureSpec = {
  programId: 2,
  living: "cohabitants",
  state: "strained",
  entitlements: FREE,
  done: 0,
  today: 0,
  dayState: "waiting",
  remind: null,
  gap: 0,
  time: "10:15",
  finished: false,
  second: null,
  letter: "none",
  momentSeen: true,
  paywallSeenDaysAgo: null,
  togetherMonths: 76,
  account: APPLE,
  launch: true,
};

const spec = (o: Partial<FixtureSpec>): FixtureSpec => ({ ...DEFAULTS, ...o });

export const FIXTURES: Record<FixtureName, FixtureSpec> = {
  first: spec({ done: 0 }),
  waiting: spec({ done: 1 }),
  active: spec({ done: 1, dayState: "active", remind: "18:30" }),
  closed: spec({ done: 1, dayState: "closed" }),
  done: spec({ done: 2, today: 1 }),
  doneNoMore: spec({ done: 3, today: 1 }),
  carried: spec({ done: 1, gap: 2 }),
  stageOneDoneFree: spec({ done: 5, today: 1 }),
  locked: spec({ done: 5 }),
  subscriberMid: spec({
    programId: 3,
    living: "ldr",
    state: "drifting",
    entitlements: PREMIUM,
    done: 11,
    togetherMonths: 33,
    account: EMAIL,
    letter: "sealed",
  }),
  oneShot: spec({ done: 7, entitlements: { ...FREE, programs: [2], everPurchased: true }, letter: "skipped" }),
  lapsed: spec({ done: 8, entitlements: { ...FREE, everPurchased: true }, letter: "skipped" }),
  finished: spec({ done: 20, entitlements: PREMIUM, finished: true, letter: "skipped", momentSeen: true }),
  secondProgram: spec({
    done: 20,
    entitlements: PREMIUM,
    finished: true,
    letter: "opened",
    momentSeen: true,
    second: { done: 2, state: "drifting" },
  }),
};

/** One run as it is built: the run row, its completions (wall times), its day rows. */
type Building = {
  row: RunRow;
  enrolledAt: WallMs;
  done: { slot: number; at: WallMs; dayKey: DayKey; line: string; feedback: Feedback }[];
  days: Record<DayKey, DayRowDb>;
};

export function buildFixture(s: FixtureSpec, content: FixtureContent): Fixture {
  const { copy } = content;
  const settings = {
    morning: copy.today.notifications.morningDefault,
    evening: copy.today.notifications.eveningDefault,
    morningChangedOn: null,
  };
  const pools: Record<string, string[]> = {};
  for (const [k, v] of Object.entries(copy.today.celebrationLines)) if (Array.isArray(v)) pools[k] = v as string[];
  const noRepeat = Math.max(1, copy.today.celebrationLines.noRepeatWithin);
  const reaction = copy.today.feedback.reactionOptions.map((o) => o.value as Feedback);
  const feeling = copy.today.feedback.feelingOptions.map((o) => o.value as Feedback);
  const programOf = (id: number) => {
    const p = content.programs.find((x) => x.programId === id);
    if (!p) throw new Error(`fixture content: no program ${id}`);
    return p;
  };
  const primaryOf = (id: number): DimensionId => programOf(id).primaryDimension;

  let now = START;
  let runNo = 0;
  const runs: Building[] = [];
  const lines: string[] = [];

  const enrol = (programId: number, state: RelationshipState): Building => {
    const docs = content.sequences[programId] ?? [];
    const key = profileKey(s.living, state, (k) => docs.some((d) => d.profile === k));
    const doc = docs.find((d) => d.profile === key);
    let sequence: string[];
    if (doc) sequence = doc.slots.map((x) => x.action);
    else {
      const ids = Object.keys(content.actions).sort();
      if (ids.length < 20) throw new Error("fixture content: fewer than 20 actions");
      sequence = ids.slice(0, 20);
    }
    runNo += 1;
    const b: Building = {
      row: {
        id: `fixture-run-${runNo}`,
        programId,
        programName: programOf(programId).name,
        profile: key,
        sequence,
        status: "active",
        enrolledOn: dayKey(now, settings, null),
        enrolledAt: wallToInstant(now),
        completedAt: null,
      },
      enrolledAt: now,
      done: [],
      days: {},
    };
    runs.push(b);
    return b;
  };

  const loopRunOf = (b: Building): LoopRun =>
    toLoopRun(
      b.row,
      b.done.map((c) => ({ ...completionOf(b, c), id: `x${c.slot}` })),
      content.actions,
      primaryOf(b.row.programId),
    );
  const dayRowsOf = (b: Building): Record<DayKey, DayRow> => toDayRows(Object.values(b.days));
  const keyNow = (b: Building) => dayKey(now, settings, b.row.enrolledOn);

  /** The lab's `complete`: the card on screen is done now. */
  const complete = (b: Building) => {
    const key = keyNow(b);
    const view = today({ run: loopRunOf(b), days: dayRowsOf(b), key, access: () => "open" });
    if (view.kind !== "card") throw new Error(`fixture: no card to complete at ${keyOf(now)}`);
    const id = b.row.sequence[view.slot - 1];
    const a = content.actions[id];
    const action = {
      id,
      intensity: a?.intensity ?? "easy",
      feedbackType: a?.feedbackType ?? "reaction",
      dimension: a?.dimension ?? primaryOf(b.row.programId),
    } as const;
    const line = celebrationLine({
      slot: view.slot,
      carried: view.carried,
      action,
      pools,
      recent: lines.slice(-noRepeat),
      noRepeat,
      pick: (l) => l[0],
    }).line;
    if (line) lines.push(line);
    const options = action.feedbackType === "feeling" ? feeling : reaction;
    const index = runs.reduce((n, r) => n + r.done.length, 0);
    b.done.push({ slot: view.slot, at: now, dayKey: key, line, feedback: options[index % options.length] });
  };
  const tick = (b: Building) => {
    now = nextMorning(now, settings, b.row.enrolledOn) + 75 * MIN;
  };
  const completionOf = (b: Building, c: Building["done"][number]): Omit<CompletionRow, "id"> => {
    const a = content.actions[b.row.sequence[c.slot - 1]];
    return {
      runId: b.row.id,
      slot: c.slot,
      actionId: b.row.sequence[c.slot - 1],
      dimension: a?.dimension ?? primaryOf(b.row.programId),
      dayKey: c.dayKey,
      pulledForward: !!b.days[c.dayKey]?.oneMore && b.done.filter((d) => d.dayKey === c.dayKey)[0]?.slot !== c.slot,
      feedback: c.feedback,
      note: null,
      celebrationLine: c.line || null,
      completedAt: wallToInstant(c.at),
    };
  };

  // The first run: `done - today` actions, one a morning; `gap` mornings with nothing; then today.
  const first = enrol(s.programId, s.state);
  for (let i = 0; i < s.done - s.today; i++) {
    complete(first);
    tick(first);
  }
  for (let i = 0; i < s.gap; i++) tick(first);
  const key = keyNow(first);
  if (s.done > 0 || s.gap > 0) now = msOfKey(key) + minutesOf(s.time) * MIN;
  for (let i = 0; i < s.today; i++) {
    if (i > 0) {
      // One more today: the next card is pulled forward on the same day.
      const next = first.done.length + 1;
      first.days[key] = {
        runId: first.row.id,
        dayKey: key,
        state: "waiting",
        slot: next,
        remindAt: null,
        onItAt: null,
        closedBy: null,
        oneMore: true,
      };
    }
    complete(first);
  }
  if (s.dayState !== "waiting") {
    const slot = first.done.length + 1;
    first.days[key] = {
      runId: first.row.id,
      dayKey: key,
      state: s.dayState,
      slot,
      remindAt:
        s.dayState === "active" && s.remind
          ? wallToInstant(msOfKey(keyOf(now)) + minutesOf(s.remind) * MIN)
          : null,
      onItAt: s.dayState === "active" ? wallToInstant(now) : null,
      closedBy: s.dayState === "closed" ? "user" : null,
      oneMore: false,
    };
  }
  if (first.done.length >= 20) {
    first.row.status = "completed";
    first.row.completedAt = wallToInstant(first.done[first.done.length - 1].at);
  }
  if (s.finished) now = nextMorning(now, settings, first.row.enrolledOn) + 60 * MIN;

  // A second program, ranked on the scores the first one left.
  if (s.second) {
    const steps = content.config.scoreSteps;
    const firstScores = scoresOf({
      baseline: BASELINE,
      completions: first.done.map((c) => ({ dimension: completionOf(first, c).dimension })),
      steps,
      completedPrimaries: first.row.status === "completed" ? [primaryOf(first.row.programId)] : [],
    });
    const ranked = nextPrograms({
      programs: content.programs.map(toShape),
      state: s.second.state,
      scores: firstScores,
      completedIds: [first.row.programId],
      after: programOf(first.row.programId).nextPrograms,
    }).ranked;
    if (ranked.length === 0) throw new Error("fixture content: no program to start second");
    const next = enrol(ranked[0].id, s.second.state);
    for (let i = 0; i < s.second.done; i++) {
      complete(next);
      tick(next);
    }
  }

  // ── rows ──
  const completions: CompletionRow[] = runs.flatMap((b) =>
    b.done.map((c) => ({ id: `${b.row.id}-c${c.slot}`, ...completionOf(b, c) })),
  );
  const days: DayRowDb[] = runs.flatMap((b) => Object.values(b.days));
  const loopKey = dayKey(now, settings, runs[runs.length - 1].row.enrolledOn);
  const firstDone = first.done;
  const at = (slot: number) => wallToInstant(firstDone[slot - 1]?.at ?? now);
  const letterAt = at(6);
  const e = s.entitlements;
  const profile: ProfileRow = {
    id: FIXTURE_USER,
    livingSituation: s.living,
    relationshipState: s.second?.state ?? s.state,
    blindspotDimension: "expression",
    baselineScores: BASELINE,
    relationshipAgeMonths: s.togetherMonths,
    onboardingCompletedAt: wallToInstant(START),
    onboardingFreeText: null,
    sealedLetter: s.letter === "sealed" || s.letter === "opened" ? FIXTURE_LETTER : null,
    sealedLetterAt: s.letter === "sealed" || s.letter === "opened" ? letterAt : null,
    sealedLetterOpenedAt: s.letter === "opened" ? wallToInstant(now) : null,
    sealedLetterAskedAt: s.letter === "none" ? null : letterAt,
    morningTime: settings.morning,
    morningTimeChangedOn: null,
    eveningTime: settings.evening,
    offersOptIn: false,
    notificationAsks: 0,
    softOfferSeenAt: s.done >= 2 ? at(2) : null,
    paywallFirstSeenAt: s.paywallSeenDaysAgo === null ? null : stampForKey(addDays(loopKey, -s.paywallSeenDaysAgo)),
    subscriptionStatus: e.premium || e.programs.length > 0 ? "paid" : "free",
    createdAt: wallToInstant(START),
  };
  const events: MilestoneEvent[] =
    first.row.status === "completed" && !s.momentSeen
      ? [{ id: "fixture-event-1", type: "program_complete", runId: first.row.id, slot: 20, createdAt: first.row.completedAt as string }]
      : [];
  const storeOffer: StoreOffer = s.launch
    ? { status: "ready", launch: true, launchEnds: null, headline: null, offeringId: "launch" }
    : { status: "ready", launch: false, launchEnds: null, headline: null, offeringId: "default" };

  return {
    name: "",
    now,
    userId: FIXTURE_USER,
    profile,
    runs: runs.map((b) => b.row),
    completions,
    days,
    swaps: [],
    events,
    entitlements: e,
    storeOffer,
    account: s.account,
  };
}

/** A named fixture, with any spec fields patched (Rulings §0.3: no slice adds a fixture). */
export function fixture(name: FixtureName, content: FixtureContent, patch?: Partial<FixtureSpec>): Fixture {
  return { ...buildFixture({ ...FIXTURES[name], ...patch }, content), name };
}
