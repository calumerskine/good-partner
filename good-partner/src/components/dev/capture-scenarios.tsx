import type { QueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";
import ProfileScreen, { profileRowQueryKey } from "@/app/profile";
import TodayScreen from "@/app/today";
import { EventQueueConsumer } from "@/components/events/event-queue-consumer";
import { EventScreen } from "@/components/events/event-registry";
import { flattenSteps } from "@/components/onboarding/flatten-steps";
import { StepScreen } from "@/components/onboarding/step-registry";
import { PaywallScreen } from "@/components/paywall/paywall-screen";
import { PrimitivesGallery } from "@/components/dev/primitives-gallery";
import { customerInfoQueryKey, offeringQueryKey } from "@/hooks/use-subscription";
import { ENTITLEMENT_ID } from "@/utils/supabase/api/subscription";
import { appConfigQueryKey } from "@/utils/sanity/api/app-config";
import { paywallPageQueryKey, profilePageQueryKey } from "@/utils/sanity/api/pages";
import { programsQueryKey } from "@/utils/sanity/api/programs";
import type { AppConfig, AppDimension } from "@/utils/sanity/types/app-config";
import type { ProgressStyle } from "@/utils/theme/visual-style";
import type {
  OnboardingQuestion,
  OnboardingStep,
} from "@/utils/sanity/types/onboarding";
import type { PaywallPage } from "@/utils/sanity/types/paywall";
import type { Program } from "@/utils/sanity/types/program";
import { completedActionsQueryKey } from "@/utils/supabase/api/completions";
import { eventQueueQueryKey } from "@/utils/supabase/api/event-queue";
import { userProgressQueryKey } from "@/utils/supabase/api/user-progress";
import type { EventQueueItem } from "@/utils/supabase/types/event-queue";
import type { UserProgress } from "@/utils/supabase/types/user-progress";
import { failed, pending } from "./capture-client";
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

/** One of each onboarding layout: quiz steps deduped to one per input type. */
function pickUniqueSteps(steps: OnboardingStep[]) {
  const flat = flattenSteps(steps, false);
  const items: { id: string; label: string; step: OnboardingStep }[] = [];
  const seenQuiz = new Set<string>();

  for (const step of flat) {
    if (step._type === "quizStep") {
      const q = step.questions[0];
      if (!q) continue;
      if (step.preamble && !items.some((i) => i.id === "quiz-preamble")) {
        items.push({ id: "quiz-preamble", label: "Quiz · preamble", step });
      }
      if (seenQuiz.has(q.type)) continue;
      seenQuiz.add(q.type);
      items.push({
        id: `quiz-${q.type}`,
        label: `Quiz · ${q.type}`,
        step: { ...step, preamble: undefined },
      });
      continue;
    }
    items.push({
      id: step._type,
      label: step._type.replace(/Step$/, "").replace(/([A-Z])/g, " $1").trim(),
      step,
    });
  }

  if (!seenQuiz.has("select_many")) {
    const donor = flat.find(
      (s) => s._type === "quizStep" && s.questions[0]?.type === "select_one",
    );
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
  qc.setQueryData(completedActionsQueryKey(program.programId), completions);
  qc.setQueryData(eventQueueQueryKey, []);
}

function withProgressStyle(qc: QueryClient, style: ProgressStyle) {
  qc.setQueryData(appConfigQueryKey, (config: AppConfig | undefined) =>
    config ? { ...config, progressStyle: style } : config,
  );
}

function mockEvent(
  type: EventQueueItem["event_type"],
  program: Program,
): EventQueueItem {
  const base = {
    id: `capture-${type}`,
    user_id: "capture",
    created_at: new Date().toISOString(),
    processed_at: null,
  };
  if (type === "action_complete")
    return {
      ...base,
      event_type: type,
      payload: { program_id: program.programId, day_number: 8, action_id: "capture" },
    };
  if (type === "week_complete")
    return {
      ...base,
      event_type: type,
      payload: { program_name: program.name, week_number: 1 },
    };
  return { ...base, event_type: type, payload: { program_name: program.name } };
}

/** Every state the gallery can show, in reading order. */
export function buildScenarios(ctx: ScenarioContext): Scenario[] {
  const { program, userId } = ctx;

  const onboarding: Scenario[] = pickUniqueSteps(ctx.steps).map((item) => ({
    id: `onboarding.${item.id}`,
    group: "Onboarding",
    label: item.label,
    render: () => (
      <StepScreen
        step={item.step}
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
        transitionDirection="forward"
      />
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

  const today = (id: string, label: string, seed: Scenario["seed"]): Scenario => ({
    id: `today.${id}`,
    group: "Today",
    label,
    seed,
    render: () => <TodayScreen />,
  });

  const broken: Program = {
    ...program,
    weeks: program.weeks.map((w, i) =>
      i === 1 ? { ...w, actions: Array(5).fill("capture-missing") } : w,
    ),
  };

  const celebration = (
    id: string,
    label: string,
    type: EventQueueItem["event_type"],
    seed: Scenario["seed"],
    isLast = true,
  ): Scenario => ({
    id: `celebration.${id}`,
    group: "Celebrations",
    label,
    seed,
    render: () => (
      <EventScreen event={mockEvent(type, program)} onDismiss={noop} isLast={isLast} />
    ),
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

    today("loading", "Loading", (qc) => pending(qc, userProgressQueryKey)),
    today("error", "Load failed", (qc) => failed(qc, userProgressQueryKey)),
    today("no-program", "No active program", (qc) =>
      qc.setQueryData(userProgressQueryKey, null),
    ),
    today("first-run", "First run · day 1", (qc) => seedToday(qc, program, "first-run")),
    today("first-run-ruler", "First run · ruler style (animated draw)", (qc) => {
      seedToday(qc, program, "first-run");
      withProgressStyle(qc, "ruler");
    }),
    today("mid-program", "Mid-program · streak + log", (qc) =>
      seedToday(qc, program, "mid-program"),
    ),
    today("done", "Done for today", (qc) => seedToday(qc, program, "done-today")),
    today("missing-action", "Action missing from CMS", (qc) => {
      seedToday(qc, program, "mid-program");
      qc.setQueryData(programsQueryKey, [broken]);
    }),
    today("program-complete", "Program complete", (qc) =>
      seedToday(qc, program, "program-complete"),
    ),

    celebration("action", "Action · last", "action_complete", (qc) =>
      seedToday(qc, program, "done-today"),
    ),
    celebration(
      "action-more",
      "Action · more follow (Continue)",
      "action_complete",
      (qc) => seedToday(qc, program, "done-today"),
      false,
    ),
    celebration("week", "Week", "week_complete", (qc) =>
      seedToday(qc, program, "done-today", { completedActions: 5, currentDay: 6 }),
    ),
    celebration("program", "Program", "program_complete", (qc) =>
      seedToday(qc, program, "program-complete"),
    ),
    // `config.progressStyle` is global and dots by default. The ruler is the
    // only style with a reveal animation; these show the other two in place.
    celebration("program-ruler", "Program · ruler style (animated draw)", "program_complete", (qc) => {
      seedToday(qc, program, "program-complete");
      withProgressStyle(qc, "ruler");
    }),
    celebration("week-bar", "Week · minimal bar style", "week_complete", (qc) => {
      seedToday(qc, program, "done-today", { completedActions: 5, currentDay: 6 });
      withProgressStyle(qc, "minimalBar");
    }),
    {
      id: "celebration.error",
      group: "Celebrations",
      label: "Queue failed to load",
      seed: (qc) => failed(qc, eventQueueQueryKey),
      render: () => <EventQueueConsumer onComplete={noop} />,
    },

    {
      id: "profile.loading",
      group: "Profile",
      label: "Loading",
      seed: (qc) => pending(qc, profilePageQueryKey),
      render: () => <ProfileScreen />,
    },
    {
      id: "profile.error",
      group: "Profile",
      label: "Load failed",
      seed: (qc) => failed(qc, profilePageQueryKey),
      render: () => <ProfileScreen />,
    },
    {
      id: "profile.no-scores",
      group: "Profile",
      label: "No scores yet",
      seed: (qc) => {
        seedToday(qc, program, "first-run");
        qc.setQueryData(profileRowQueryKey(userId), profileRow(null));
      },
      render: () => <ProfileScreen />,
    },
    {
      id: "profile.full",
      group: "Profile",
      label: "Scores, streak, Pro",
      seed: (qc) => {
        seedToday(qc, program, "mid-program");
        qc.setQueryData(profileRowQueryKey(userId), profileRow(FIXTURE_SCORES));
        qc.setQueryData(customerInfoQueryKey, {
          entitlements: { active: { [ENTITLEMENT_ID]: {} } },
        });
      },
      render: () => <ProfileScreen />,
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
