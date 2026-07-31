/**
 * __DEV__ gallery of unique app layouts for redesign screenshots.
 * Open via the __DEV__ "UI" chip (top-right), then run scripts/capture-ui.sh.
 *
 * Dedupes quiz layouts to one of each input type (+ preamble). Live tab
 * screens (Today / Profile / Programs) render the real route components.
 */
import { useMemo, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useSharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import TodayScreen from "@/app/today";
import ProfileScreen from "@/app/profile";
import ProgramsScreen from "@/app/programs/index";
import { StepScreen } from "@/components/onboarding/step-registry";
import { ProgressCtx } from "@/components/onboarding/quiz-progress-context";
import { flattenSteps } from "@/components/onboarding/flatten-steps";
import { EventScreen } from "@/components/events/event-registry";
import { ThemedText } from "@/components/themed-text";
import { useAppConfig } from "@/hooks/use-app-config";
import { useOnboardingFlow } from "@/hooks/use-onboarding-steps";
import { usePrograms } from "@/hooks/use-programs";
import type { OnboardingStep } from "@/utils/sanity/types/onboarding";
import type { EventQueueItem } from "@/utils/supabase/types/event-queue";

type CaptureItem = {
  id: string;
  label: string;
  kind: "step" | "route" | "event";
  step?: OnboardingStep;
  route?: "today" | "profile" | "programs";
  eventType?: EventQueueItem["event_type"];
};

const noop = () => {};
const asyncNoop = async () => {};

const FIXTURE_SCORES = {
  presence: 42,
  expression: 68,
  initiative: 55,
  resilience: 71,
  curiosity: 38,
  reliability: 60,
};

function pickUniqueSteps(steps: OnboardingStep[]): CaptureItem[] {
  const flat = flattenSteps(steps, false);
  const items: CaptureItem[] = [];
  const seenQuiz = new Set<string>();

  for (const step of flat) {
    if (step._type === "quizStep") {
      const q = step.questions[0];
      if (!q) continue;
      if (step.preamble) {
        items.push({
          id: "quiz-preamble",
          label: "Quiz · preamble",
          kind: "step",
          step,
        });
      }
      const key = q.type;
      if (seenQuiz.has(key)) continue;
      seenQuiz.add(key);
      items.push({
        id: `quiz-${key}`,
        label: `Quiz · ${key}`,
        kind: "step",
        step: { ...step, preamble: undefined },
      });
      continue;
    }
    items.push({
      id: step._type,
      label: step._type.replace(/Step$/, "").replace(/([A-Z])/g, " $1").trim(),
      kind: "step",
      step,
    });
  }

  // select_many exists in code but not in live content — one fixture so the
  // layout is still on the contact sheet.
  if (!seenQuiz.has("select_many")) {
    const donor = flat.find(
      (s) => s._type === "quizStep" && s.questions[0]?.type === "select_one",
    );
    if (donor && donor._type === "quizStep") {
      const q = donor.questions[0];
      items.splice(
        items.findIndex((i) => i.id === "quiz-select_one") + 1,
        0,
        {
          id: "quiz-select_many",
          label: "Quiz · select_many",
          kind: "step",
          step: {
            ...donor,
            preamble: undefined,
            questions: [
              {
                ...q,
                key: "fixture_select_many",
                type: "select_many",
                title: "Which of these matter most to you right now?",
              },
            ],
          },
        },
      );
    }
  }

  return items;
}

function mockEvent(type: EventQueueItem["event_type"]): EventQueueItem {
  const base = {
    id: `capture-${type}`,
    user_id: "capture",
    created_at: new Date().toISOString(),
    processed_at: null,
  };
  if (type === "action_complete") {
    return {
      ...base,
      event_type: type,
      payload: { program_id: 1, day_number: 3, action_id: "action-1" },
    };
  }
  if (type === "week_complete") {
    return {
      ...base,
      event_type: type,
      payload: { program_name: "Showing up fully", week_number: 1 },
    };
  }
  return {
    ...base,
    event_type: type,
    payload: { program_name: "Showing up fully" },
  };
}

export function UiCapture({ onClose }: { onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const flow = useOnboardingFlow();
  const config = useAppConfig();
  const programs = usePrograms();
  const progressWidth = useSharedValue(35);
  const [activeId, setActiveId] = useState<string | null>(null);

  const catalog = useMemo(() => {
    const steps = pickUniqueSteps(flow.data?.steps ?? []);
    const routes: CaptureItem[] = [
      { id: "today", label: "Today", kind: "route", route: "today" },
      { id: "profile", label: "Profile", kind: "route", route: "profile" },
      {
        id: "programs",
        label: "Programs (delisted)",
        kind: "route",
        route: "programs",
      },
    ];
    const events: CaptureItem[] = [
      {
        id: "event-action",
        label: "Celebration · action",
        kind: "event",
        eventType: "action_complete",
      },
      {
        id: "event-week",
        label: "Celebration · week",
        kind: "event",
        eventType: "week_complete",
      },
      {
        id: "event-program",
        label: "Celebration · program",
        kind: "event",
        eventType: "program_complete",
      },
    ];
    return [...steps, ...routes, ...events];
  }, [flow.data?.steps]);

  const active = catalog.find((c) => c.id === activeId) ?? null;
  const selectedProgram = programs.data?.[0] ?? null;
  const dimensions = config.data?.dimensions ?? [];
  const allQuestions =
    flow.data?.steps.flatMap((s) =>
      s._type === "quizStep" ? (s.questions ?? []) : [],
    ) ?? [];

  const fixtureAnswers = {
    living_situation: "cohabitants",
    relationship_state: "drifting",
    relationship_age_months: 18,
    dimensionScores: FIXTURE_SCORES,
    selectedProgram,
    blind_spot: "curiosity",
    open_text: "More presence, fewer phones at dinner.",
  };

  if (flow.isLoading || config.isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-canvas dark:bg-canvas-dark">
        <ThemedText type="labelMono">Loading capture catalog…</ThemedText>
      </View>
    );
  }

  if (active) {
    return (
      <View
        className="flex-1 bg-canvas dark:bg-canvas-dark"
        testID={`ui-capture-${active.id}`}
      >
        <View className="flex-1">
          {active.kind === "step" && active.step ? (
            <ProgressCtx.Provider value={progressWidth}>
              <StepScreen
                step={active.step}
                dimensions={dimensions}
                allQuestions={allQuestions}
                answers={fixtureAnswers}
                onAnswer={noop}
                onNext={noop}
                onBack={noop}
                onComplete={asyncNoop}
                onSkipToSignIn={noop}
                isFirst={false}
                isLast={false}
                transitionDirection="forward"
              />
            </ProgressCtx.Provider>
          ) : null}
          {active.kind === "route" && active.route === "today" ? (
            <TodayScreen />
          ) : null}
          {active.kind === "route" && active.route === "profile" ? (
            <ProfileScreen />
          ) : null}
          {active.kind === "route" && active.route === "programs" ? (
            <ProgramsScreen />
          ) : null}
          {active.kind === "event" && active.eventType ? (
            <EventScreen
              event={mockEvent(active.eventType)}
              onDismiss={noop}
              isLast
            />
          ) : null}
        </View>
        {/* Absolute so RevenueCat / celebrations cannot cover the escape hatch. */}
        <Pressable
          accessibilityLabel="Back to capture list"
          onPress={() => setActiveId(null)}
          className="absolute left-3 rounded-sm bg-canvas/90 px-2 py-1 dark:bg-canvas-dark/90"
          style={{ top: insets.top + 4, zIndex: 100 }}
        >
          <ThemedText type="labelMono">← {active.id}</ThemedText>
        </Pressable>
      </View>
    );
  }

  return (
    <View
      className="flex-1 bg-canvas dark:bg-canvas-dark"
      testID="ui-capture-index"
      style={{ paddingTop: insets.top + 8 }}
    >
      <View className="flex-row items-center justify-between px-6 pb-4">
        <ThemedText type="headingSerif">UI capture</ThemedText>
        <Pressable accessibilityLabel="Close capture" onPress={onClose}>
          <ThemedText type="labelMono">Close</ThemedText>
        </Pressable>
      </View>
      <ThemedText
        type="captionSans"
        className="px-6 pb-4 text-content-muted dark:text-content-muted-dark"
      >
        One of each unique layout. Quiz duplicates skipped.
      </ThemedText>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}>
        {catalog.map((item) => (
          <Pressable
            key={item.id}
            accessibilityLabel={item.id}
            testID={`ui-capture-item-${item.id}`}
            onPress={() => setActiveId(item.id)}
            className="border-b border-border dark:border-border-dark px-6 py-4 active:opacity-70"
          >
            <ThemedText type="labelMono" className="text-content-muted dark:text-content-muted-dark">
              {item.id}
            </ThemedText>
            <ThemedText type="bodySans">{item.label}</ThemedText>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}
