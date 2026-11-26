import type { QueryClient } from "@tanstack/react-query";
import { useEffect, type ReactNode } from "react";
import type { CelebrationCapture } from "@/components/celebrations/celebration-host";
import { flattenSteps, type FlatStep } from "@/components/onboarding/flatten-steps";
import { trayHeld, type TrayState } from "@/components/onboarding/rounds";
import { StepHudProvider } from "@/components/onboarding/step-hud";
import { StepScreen } from "@/components/onboarding/step-registry";
import { PaywallScreen } from "@/components/paywall/paywall-screen";
import { PrimitivesGallery } from "@/components/dev/primitives-gallery";
import { useHomeScene } from "@/components/scenes/home-scene";
import { useOnboardingHud } from "@/components/scenes/onboarding-scene";
import { profileRowQueryKey } from "@/utils/supabase/api/profile";
import { Region } from "@/components/stage/region";
import { Stage, useStageController } from "@/components/stage/stage";
import { customerInfoQueryKey, offeringQueryKey } from "@/hooks/use-subscription";
import { ENTITLEMENT_ID } from "@/utils/supabase/api/subscription";
import { paywallPageQueryKey } from "@/utils/sanity/api/pages";
import { programsQueryKey } from "@/utils/sanity/api/programs";
import type { AppDimension } from "@/utils/sanity/types/app-config";
import type {
  OnboardingQuestion,
  OnboardingStep,
} from "@/utils/sanity/types/onboarding";
import type { PaywallPage } from "@/utils/sanity/types/paywall";
import type { Program } from "@/utils/sanity/types/program";
import {
  completedActionsQueryKey,
  lifetimeStatsQueryKey,
} from "@/utils/supabase/api/completions";
import { userEventQueueQueryKey } from "@/utils/supabase/api/event-queue";
import { onboardingNoteQueryKey } from "@/utils/supabase/api/onboarding-note";
import {
  latestProgramQueryKey,
  userProgressQueryKey,
} from "@/utils/supabase/api/user-progress";
import type { EventQueueItem } from "@/utils/supabase/types/event-queue";
import type { UserProgress } from "@/utils/supabase/types/user-progress";
import { failed, pending } from "./capture-client";
import type { CaptureWrite } from "@/components/dev/capture-write";
import {
  FIXTURE_SCORES,
  captureAnswers,
  fakeOffering,
  todayFixture,
  type TodayKind,
} from "./capture-fixtures";

export type Scenario = {
  id: string;
  group: "Onboarding" | "Today" | "Celebrations" | "Profile" | "Paywall" | "Primitives";
  label: string;
  render: () => ReactNode;
  seed?: (qc: QueryClient) => void;
};

export type ScenarioContext = {
  steps: OnboardingStep[];
  program: Program | null;
  dimensions: AppDimension[];
  allQuestions: OnboardingQuestion[];
  paywallPage: PaywallPage | null | undefined;
  userId: string | undefined;
};

const noop = () => {};
const asyncNoop = async () => {};

/**
 * Today or Profile the way the app draws it: the real home scene, on its own
 * stage, resting on that region — tab bar and HUD insets included.
 */
function HomeAt({
  region,
  capture = {},
}: {
  region: "today" | "profile";
  capture?: {
    keptDay?: number;
    writeFailed?: boolean;
    write?: CaptureWrite;
    celebration?: CelebrationCapture;
  };
}) {
  const controller = useStageController(region);
  // `capture` is always set here: it keeps Today from writing the fixture's
  // day or its `lastDealtDay` for the real signed-in user.
  const home = useHomeScene({
    controller,
    locked: false,
    onBypassPaywall: noop,
    onFinishQuiz: noop,
    capture,
  });
  return (
    <Stage controller={controller} {...home.hud}>
      {home.regions}
    </Stage>
  );
}

/**
 * An onboarding step in the wizard's region of a stage, with the HUD it asks
 * for (top row, footer, night) drawn the way the onboarding scene draws it.
 * The tray holds what the wizard would write on that step (`trayHeld`).
 */
function InWizard({
  dimensions,
  tray,
  children,
}: {
  dimensions: AppDimension[];
  tray: TrayState;
  children: ReactNode;
}) {
  const controller = useStageController("wizard");
  const { host, hud } = useOnboardingHud(controller, dimensions);
  const setTray = host.setTray;
  const { filled, now } = tray;
  useEffect(() => setTray({ filled, now, landing: null }), [setTray, filled, now]);
  return (
    <Stage controller={controller} {...hud}>
      <StepHudProvider host={host}>
        <Region id="wizard">{children}</Region>
      </StepHudProvider>
    </Stage>
  );
}

/** One of each onboarding layout: quiz steps deduped to one per input type. */
function pickUniqueSteps(steps: OnboardingStep[]) {
  const flat = flattenSteps(steps, false);
  const items: { id: string; label: string; step: FlatStep; tray: TrayState }[] = [];
  const seenQuiz = new Set<string>();

  for (const [at, step] of flat.entries()) {
    const tray = trayHeld(flat, at);
    if (step._type === "quizStep") {
      // The preamble is its own flattened step (no question), so it is picked
      // before the question check below would skip it.
      if (step.part === "preamble") {
        if (!items.some((i) => i.id === "quiz-preamble")) {
          items.push({ id: "quiz-preamble", label: "Quiz · preamble", step, tray });
        }
        continue;
      }
      const q = step.questions[0];
      if (!q) continue;
      if (seenQuiz.has(q.type)) continue;
      seenQuiz.add(q.type);
      items.push({
        id: `quiz-${q.type}`,
        label: `Quiz · ${q.type}`,
        step: { ...step, preamble: undefined },
        tray,
      });
      continue;
    }
    // Results is two screens (`:scores`, `:program`) from one step; the part
    // keeps their ids — the gallery's keys and the shot names — apart.
    const name = step._type.replace(/Step$/, "").replace(/([A-Z])/g, " $1").trim();
    items.push({
      id: step.part ? `${step._type}.${step.part}` : step._type,
      label: step.part ? `${name} · ${step.part}` : name,
      step,
      tray,
    });
  }

  if (!seenQuiz.has("select_many")) {
    const donorAt = flat.findIndex(
      (s) => s._type === "quizStep" && s.questions[0]?.type === "select_one",
    );
    const donor = flat[donorAt];
    if (donor && donor._type === "quizStep") {
      items.splice(items.findIndex((i) => i.id === "quiz-select_one") + 1, 0, {
        id: "quiz-select_many",
        label: "Quiz · select_many",
        step: {
          ...donor,
          preamble: undefined,
          questions: [
            {
              ...donor.questions[0],
              key: "fixture_select_many",
              type: "select_many",
              title: "Which of these matter most to you right now?",
            },
          ],
        },
        tray: trayHeld(flat, donorAt),
      });
    }
  }
  return items;
}

function seedToday(
  qc: QueryClient,
  program: Program,
  kind: TodayKind,
  patch?: Partial<UserProgress>,
) {
  const { progress, completions } = todayFixture(kind, program);
  qc.setQueryData(userProgressQueryKey, { ...progress, ...patch });
  // Today reads the latest program (active, else the last completed one).
  qc.setQueryData(latestProgramQueryKey, { ...progress, ...patch });
  qc.setQueryData(completedActionsQueryKey(program.programId), completions);
}

/** An unacknowledged queue row, for the launch recovery to find. */
function queueRow(
  type: EventQueueItem["event_type"],
  payload: EventQueueItem["payload"],
): EventQueueItem {
  return {
    id: `capture-${type}`,
    user_id: "capture",
    event_type: type,
    payload,
    created_at: new Date().toISOString(),
    processed_at: null,
  };
}

/** Every state the gallery can show, in reading order. */
export function buildScenarios(ctx: ScenarioContext): Scenario[] {
  const { program, userId } = ctx;

  const onboarding: Scenario[] = pickUniqueSteps(ctx.steps).map((item) => ({
    id: `onboarding.${item.id}`,
    group: "Onboarding",
    label: item.label,
    render: () => (
      <InWizard dimensions={ctx.dimensions} tray={item.tray}>
        <StepScreen
          step={item.step}
          part={item.step.part}
          dimensions={ctx.dimensions}
          allQuestions={ctx.allQuestions}
          answers={captureAnswers(program, item.step._type)}
          onAnswer={noop}
          onNext={noop}
          onBack={noop}
          onComplete={asyncNoop}
          onSkipToSignIn={noop}
          isFirst={false}
          isLast={false}
          questionsLeft={5}
        />
      </InWizard>
    ),
  }));

  // Last, so the screen states keep the numbers the baseline captures carry.
  const primitives: Scenario[] = [
    {
      id: "primitives.all",
      group: "Primitives",
      label: "Ledge: families, states, depths, long labels, a 32px piece",
      render: () => <PrimitivesGallery />,
    },
  ];

  // Everything below needs a real program to hang user state on.
  if (!program) return [...onboarding, ...primitives];

  const today = (
    id: string,
    label: string,
    seed: Scenario["seed"],
    capture?: { keptDay?: number; writeFailed?: boolean; write?: CaptureWrite },
  ): Scenario => ({
    id: `today.${id}`,
    group: "Today",
    label,
    seed,
    render: () => <HomeAt region="today" capture={capture} />,
  });

  const broken: Program = {
    ...program,
    weeks: program.weeks.map((w, i) =>
      i === 1 ? { ...w, actions: Array(5).fill("capture-missing") } : w,
    ),
  };

  // Each tier at rest, as the director leaves it: the real home scene with a
  // celebration already on the table. Continue in the gallery cuts back to
  // Today and acknowledges nothing (the sandbox never writes).
  const celebration = (
    id: string,
    label: string,
    seed: Scenario["seed"],
    celebrate: CelebrationCapture,
  ): Scenario => ({
    id: `celebration.${id}`,
    group: "Celebrations",
    label,
    seed: (qc) => {
      seed?.(qc);
      seedNote(qc, celebrate.note);
    },
    render: () => <HomeAt region="today" capture={{ celebration: celebrate }} />,
  });
  // The finale's sealed note, where `useOnboardingNote` reads it: at once, or
  // `delayMs` late (a slow query: the finale has mounted without it).
  const seedNote = (qc: QueryClient, note: CelebrationCapture["note"]) => {
    if (!note) return;
    const queryKey = onboardingNoteQueryKey(userId);
    const { delayMs } = note;
    if (!delayMs) {
      qc.setQueryData(queryKey, note.note);
      return;
    }
    void qc.prefetchQuery({
      queryKey,
      queryFn: () => new Promise((resolve) => setTimeout(() => resolve(note.note), delayMs)),
    });
  };
  // Not a real note: a fixture sentence. Sealed on day one of the program.
  const fixtureNote = {
    note: {
      text: "We laugh at the same things again. I want to keep finding the small ways back to each other.",
      sealedAt: "2026-10-12T19:40:00.000Z",
      openedAt: null,
      firstProgram: true,
    },
  };
  const completed = (day: number, tiers: ("action" | "week" | "program")[], continues = 0) => ({
    day,
    events: [
      { type: "completed" as const, tiers },
      ...Array.from({ length: continues }, () => ({ type: "continue" as const })),
    ],
  });

  const profileRow = (scores: typeof FIXTURE_SCORES | null) => ({
    dimension_scores: scores,
    living_situation: "cohabitants",
  });

  // `useOffering` keys on the page's offering id, so seed the key it will read.
  const offeringKey = [...offeringQueryKey, ctx.paywallPage?.offeringId ?? "current"];
  // Always the in-app layout: the RevenueCat-hosted paywall syncs the
  // subscription to Supabase directly on entitlement — a write no sandbox sees.
  const seedPaywall = (qc: QueryClient, offering: unknown) => {
    qc.setQueryData(paywallPageQueryKey, { ...ctx.paywallPage, useRevenueCatPaywall: false });
    qc.setQueryData(offeringKey, offering);
  };

  return [
    ...onboarding,

    // The nine frames of `today.*` in the reference, plus a failed write.
    today("loading", "Loading", (qc) => pending(qc, latestProgramQueryKey)),
    today("error", "Load failed", (qc) => failed(qc, latestProgramQueryKey)),
    today("no-program", "No program", (qc) => {
      qc.setQueryData(userProgressQueryKey, null);
      qc.setQueryData(latestProgramQueryKey, null);
    }),
    today("first-run", "First run · day 1", (qc) => seedToday(qc, program, "first-run")),
    today("mid-streak", "Mid-streak · track, card, history", (qc) =>
      seedToday(qc, program, "mid-program"),
    ),
    today(
      "kept-day",
      "Kept-day sheet (day 6)",
      (qc) => seedToday(qc, program, "mid-program"),
      { keptDay: 6 },
    ),
    today(
      "write-failed",
      "Mark as done failed",
      (qc) => seedToday(qc, program, "mid-program"),
      { writeFailed: true },
    ),
    // `mark-done-commit`'s Write selector: press Mark as done to stamp the
    // card against a fake write. Nothing is written.
    today(
      "commit-ok",
      "Mark as done · write resolves (700 ms)",
      (qc) => seedToday(qc, program, "mid-program"),
      { write: "ok" },
    ),
    today(
      "commit-slow",
      "Mark as done · slow write (1.7 s)",
      (qc) => seedToday(qc, program, "mid-program"),
      { write: "slow" },
    ),
    today(
      "commit-fail",
      "Mark as done · write fails",
      (qc) => seedToday(qc, program, "mid-program"),
      { write: "fail" },
    ),
    today("done", "Done for today", (qc) => seedToday(qc, program, "done-today")),
    today("no-action", "Action missing from CMS", (qc) => {
      seedToday(qc, program, "mid-program");
      qc.setQueryData(programsQueryKey, [broken]);
    }),
    today("program-complete", "Program complete", (qc) =>
      seedToday(qc, program, "program-complete"),
    ),

    celebration(
      "action",
      "Action · plaque, pills (Done)",
      (qc) => seedToday(qc, program, "done-today"),
      completed(8, ["action"]),
    ),
    celebration(
      "action-more",
      "Action · a week follows (Continue)",
      (qc) => seedToday(qc, program, "week-kept"),
      completed(10, ["action", "week"]),
    ),
    celebration(
      "week",
      "Week · the board, page open, row filed",
      (qc) => seedToday(qc, program, "week-kept"),
      completed(10, ["action", "week"], 1),
    ),
    celebration(
      "program",
      "Program · night, the book, the emblem",
      (qc) => seedToday(qc, program, "program-complete"),
      completed(program.weeks.flatMap((w) => w.actions ?? []).length, ["action", "week", "program"], 2),
    ),
    celebration(
      "error",
      "Couldn't load the celebration",
      (qc) => seedToday(qc, program, "done-today"),
      { day: 8, events: [{ type: "failed" }] },
    ),
    celebration(
      "recovered-week",
      "Week · recovered at launch",
      (qc) => {
        seedToday(qc, program, "week-kept");
        // The signed-in user's queue: the host reads it by user id.
        qc.setQueryData(userEventQueueQueryKey(userId ?? ""), [
          queueRow("week_complete", { program_name: program.name, week_number: 2 }),
        ]);
      },
      { recover: true },
    ),
    // `celebrate-week` played as the app plays it: the drop, the pop-up page,
    // the row filed, Continue panning back up. Not in the at-rest captures.
    celebration(
      "week-chained-live",
      "Week · live, after the day (Continue drops to the board)",
      (qc) => seedToday(qc, program, "week-kept"),
      { ...completed(10, ["action", "week"]), live: true },
    ),
    celebration(
      "week-live",
      "Week · live, the drop and the pop-up page",
      (qc) => seedToday(qc, program, "week-kept"),
      { ...completed(10, ["action", "week"], 1), live: true },
    ),
    celebration(
      "recovered-week-live",
      "Week · live, recovered at launch",
      (qc) => {
        seedToday(qc, program, "week-kept");
        qc.setQueryData(userEventQueueQueryKey(userId ?? ""), [
          queueRow("week_complete", { program_name: program.name, week_number: 2 }),
        ]);
      },
      { recover: true, live: true },
    ),
    // `celebrate-program` played as the app plays it: the pull-out, the night,
    // the book riffled, the emblem, the confetti; "See how you've changed"
    // pans to Profile in daylight. Not in the at-rest captures.
    celebration(
      "program-chained-live",
      "Program · live, day 20 (Done, then two Continues)",
      (qc) => seedToday(qc, program, "program-complete"),
      {
        ...completed(program.weeks.flatMap((w) => w.actions ?? []).length, ["action", "week", "program"]),
        live: true,
      },
    ),
    celebration(
      "program-live",
      "Program · live, the finale on its own",
      (qc) => seedToday(qc, program, "program-complete"),
      {
        ...completed(program.weeks.flatMap((w) => w.actions ?? []).length, ["action", "week", "program"], 2),
        live: true,
      },
    ),
    // The sealed note on the last day (§6.7): the envelope at `fin` + 540, the
    // CTA on its own cue, and nothing opens it but a press (nothing is stamped
    // in the gallery). A note that resolves after the finale mounts is ignored.
    celebration(
      "program-note",
      "Program · the sealed note, at rest",
      (qc) => seedToday(qc, program, "program-complete"),
      {
        ...completed(program.weeks.flatMap((w) => w.actions ?? []).length, ["action", "week", "program"], 2),
        note: fixtureNote,
      },
    ),
    celebration(
      "program-note-live",
      "Program · live, the sealed note returns",
      (qc) => seedToday(qc, program, "program-complete"),
      {
        ...completed(program.weeks.flatMap((w) => w.actions ?? []).length, ["action", "week", "program"], 2),
        live: true,
        note: fixtureNote,
      },
    ),
    celebration(
      "program-note-slow",
      "Program · live, the note resolves 4 s late (no envelope)",
      (qc) => seedToday(qc, program, "program-complete"),
      {
        ...completed(program.weeks.flatMap((w) => w.actions ?? []).length, ["action", "week", "program"], 2),
        live: true,
        note: { ...fixtureNote, delayMs: 4000 },
      },
    ),
    celebration(
      "recovered-program-live",
      "Program · live, recovered at launch",
      (qc) => {
        seedToday(qc, program, "program-complete");
        qc.setQueryData(userEventQueueQueryKey(userId ?? ""), [
          queueRow("program_complete", { program_name: program.name }),
        ]);
      },
      { recover: true, live: true },
    ),

    {
      id: "profile.loading",
      group: "Profile",
      label: "Loading",
      seed: (qc) => pending(qc, profileRowQueryKey(userId)),
      render: () => <HomeAt region="profile" />,
    },
    {
      id: "profile.error",
      group: "Profile",
      label: "Load failed",
      seed: (qc) => failed(qc, profileRowQueryKey(userId)),
      render: () => <HomeAt region="profile" />,
    },
    {
      id: "profile.no-scores",
      group: "Profile",
      label: "No scores yet",
      seed: (qc) => {
        seedToday(qc, program, "first-run");
        qc.setQueryData(profileRowQueryKey(userId), profileRow(null));
        qc.setQueryData(lifetimeStatsQueryKey, { kept: 0, streak: 0 });
      },
      render: () => <HomeAt region="profile" />,
    },
    {
      id: "profile.full",
      group: "Profile",
      label: "Scores, streak, Pro",
      seed: (qc) => {
        seedToday(qc, program, "mid-program");
        qc.setQueryData(profileRowQueryKey(userId), profileRow(FIXTURE_SCORES));
        qc.setQueryData(lifetimeStatsQueryKey, { kept: 12, streak: 4 });
        qc.setQueryData(customerInfoQueryKey, {
          entitlements: { active: { [ENTITLEMENT_ID]: {} } },
        });
      },
      render: () => <HomeAt region="profile" />,
    },

    {
      id: "paywall.prompt",
      group: "Paywall",
      label: "Week-one prompt (dismissible)",
      seed: (qc) => seedPaywall(qc, fakeOffering()),
      render: () => <PaywallScreen dismissible source="week_one" onDismiss={noop} />,
    },
    {
      id: "paywall.gate",
      group: "Paywall",
      label: "Hard gate",
      seed: (qc) => seedPaywall(qc, fakeOffering()),
      render: () => <PaywallScreen source="gate" onDismiss={noop} />,
    },
    {
      id: "paywall.nothing-to-sell",
      group: "Paywall",
      label: "Nothing to sell",
      seed: (qc) => seedPaywall(qc, { availablePackages: [] }),
      render: () => <PaywallScreen dismissible source="week_one" onDismiss={noop} />,
    },

    ...primitives,
  ];
}
