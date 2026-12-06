/**
 * __DEV__ gallery of every screen *state*, for finding style gaps and usability
 * problems fast. Open via the __DEV__ "UI" chip (top-right); screenshot the lot
 * with scripts/capture-ui.sh.
 *
 * Each scenario renders inside a `FixtureProvider`: the live CMS content,
 * fetched once when the gallery opens, under one of F4's named fixtures, in a
 * sandboxed query client where nothing fetches and every write is refused.
 * The scenarios are the slices' own lists (`scenarios.ts`); F5's primitives
 * and the device spike sit in the header, outside the numbered list.
 */
import { useQueryClient, type QueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { Appearance, Keyboard, LogBox, Pressable, SectionList, View, type ColorSchemeName } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StateView } from "@/components/state-view";
import { ThemedText } from "@/components/themed-text";
import { Spinner } from "@/components/ui/spinner";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useCopy } from "@/hooks/use-copy";
import { Colors } from "@/theme";
import { fetchActions, actionsQueryKey } from "@/utils/sanity/api/actions";
import { appConfigQueryKey, fetchAppConfig } from "@/utils/sanity/api/app-config";
import { copyQueryKey, fetchCopy } from "@/utils/sanity/api/copy";
import { fetchOnboardingContent, onboardingQueryKey } from "@/utils/sanity/api/onboarding";
import { fetchPrograms, programsQueryKey } from "@/utils/sanity/api/programs";
import { fetchSequences, sequencesQueryKey } from "@/utils/sanity/api/sequences";
import { ContentError } from "@/utils/sanity/normalise";
import { retryUnlessContent } from "@/utils/sanity/retry";
import type { ProgramSequence } from "@/utils/sanity/types/program";
import { FixtureProvider } from "./fixture-provider";
import { fixture as buildNamed, type FixtureContent } from "./fixtures";
import { PrimitivesGallery } from "./primitives-gallery";
import type { Scenario } from "./scenario";
import { SCENARIOS } from "./scenarios";
import { SpikeIndex } from "./spike/spike-index";

const THEMES: { label: string; value: ColorSchemeName }[] = [
  { label: "System", value: "unspecified" },
  { label: "Light", value: "light" },
  { label: "Dark", value: "dark" },
];

/** Every content query, fetched through the live client so the app's cache is shared. */
export async function loadContent(qc: QueryClient): Promise<FixtureContent> {
  const opts = { retry: retryUnlessContent } as const;
  const [copy, programs, actions, config, onboarding] = await Promise.all([
    qc.fetchQuery({ queryKey: copyQueryKey, queryFn: fetchCopy, ...opts }),
    qc.fetchQuery({ queryKey: programsQueryKey, queryFn: fetchPrograms, ...opts }),
    qc.fetchQuery({ queryKey: actionsQueryKey, queryFn: fetchActions, ...opts }),
    qc.fetchQuery({ queryKey: appConfigQueryKey, queryFn: fetchAppConfig, ...opts }),
    qc.fetchQuery({ queryKey: onboardingQueryKey, queryFn: fetchOnboardingContent, ...opts }),
  ]);
  const sequences: Record<number, ProgramSequence[]> = {};
  await Promise.all(
    programs.map(async (p) => {
      try {
        sequences[p.programId] = await qc.fetchQuery({
          queryKey: sequencesQueryKey(p.programId),
          queryFn: () => fetchSequences(p.programId),
          ...opts,
        });
      } catch (e) {
        // A program that cannot start is absent, not a failure of the gallery.
        if (!(e instanceof ContentError)) throw e;
      }
    }),
  );
  return { copy, programs, actions, config, onboarding, sequences };
}

/** One scenario in its own sandbox. Keyed by id, so each open is a fresh world. */
function ScenarioView({ scenario, content }: { scenario: Scenario; content: FixtureContent }) {
  const [built] = useState(() => {
    const c = scenario.content ? scenario.content(content) : content;
    const f = scenario.fixture ?? "first";
    const named = typeof f === "string" ? buildNamed(f, c) : buildNamed(f.name, c, f.patch);
    return { content: c, fixture: scenario.edit ? scenario.edit(named, c) : named };
  });
  return (
    <FixtureProvider
      fixture={built.fixture}
      content={built.content}
      region={scenario.region}
      bare={scenario.bare}
      nav={scenario.nav}
      top={scenario.hudTop?.()}
    >
      {scenario.render()}
    </FixtureProvider>
  );
}

type Load = { status: "loading" } | { status: "error" } | { status: "ready"; content: FixtureContent };

/** The keyboard's height while it is up (iOS's will-events, Android's did-events), else 0. */
function useKeyboardHeight(): number {
  const [height, setHeight] = useState(0);
  useEffect(() => {
    const show = Keyboard.addListener("keyboardWillShow", (e) => setHeight(e.endCoordinates.height));
    const hide = Keyboard.addListener("keyboardWillHide", () => setHeight(0));
    const showA = Keyboard.addListener("keyboardDidShow", (e) => setHeight(e.endCoordinates.height));
    const hideA = Keyboard.addListener("keyboardDidHide", () => setHeight(0));
    return () => {
      show.remove();
      hide.remove();
      showA.remove();
      hideA.remove();
    };
  }, []);
  return height;
}

export function UiCapture({ onClose }: { onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const live = useQueryClient();
  const chrome = useCopy().chrome;
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const [load, setLoad] = useState<Load>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [primitives, setPrimitives] = useState(false);
  const [index, setIndex] = useState<number | null>(null);
  const [theme, setTheme] = useState(0);
  // The device spike: outside the scenario list, so the capture run's
  // numbering is untouched.
  const [spike, setSpike] = useState(false);
  // A field that focuses itself (the sign-in code, a note being written) brings the keyboard up over the chrome:
  // the chrome rides above it. Moving on unmounts the field, which puts the keyboard away.
  const keyboard = useKeyboardHeight();

  const scenarios = SCENARIOS;

  // The content every scenario is built from, fetched once per open (and again on a retry).
  useEffect(() => {
    let alive = true;
    loadContent(live)
      .then((content) => alive && setLoad({ status: "ready", content }))
      .catch(() => alive && setLoad({ status: "error" }));
    return () => {
      alive = false;
    };
  }, [live, attempt]);

  const sections = useMemo(() => {
    const groups = new Map<string, { scenario: Scenario; index: number }[]>();
    scenarios.forEach((scenario, i) => {
      groups.set(scenario.group, [
        ...(groups.get(scenario.group) ?? []),
        { scenario, index: i },
      ]);
    });
    return [...groups].map(([title, data]) => ({ title, data }));
  }, [scenarios]);

  // RevenueCat's dev-only warnings put a LogBox toast over every frame's
  // footer. Hidden for the rest of the session once the gallery opens.
  useEffect(() => LogBox.ignoreLogs([/\[RevenueCat\]/]), []);

  // However the gallery goes away, the app goes back to the system theme.
  useEffect(() => () => Appearance.setColorScheme("unspecified"), []);

  const cycleTheme = () => {
    const next = (theme + 1) % THEMES.length;
    setTheme(next);
    Appearance.setColorScheme(THEMES[next].value);
  };

  if (spike) return <SpikeIndex onClose={() => setSpike(false)} />;

  if (primitives) {
    return (
      <View className="flex-1 bg-canvas dark:bg-canvas-dark" testID="ui-capture-primitives">
        <PrimitivesGallery />
        <Pressable
          accessibilityLabel="Back to capture list"
          onPress={() => setPrimitives(false)}
          className="absolute right-3"
          style={{ top: insets.top + 4, zIndex: 100 }}
          hitSlop={8}
        >
          <ThemedText type="overline">Back</ThemedText>
        </Pressable>
      </View>
    );
  }

  if (load.status === "loading") {
    return (
      <View className="flex-1 items-center justify-center bg-canvas dark:bg-canvas-dark">
        <Spinner color={Colors[scheme].contentMuted} />
      </View>
    );
  }

  if (load.status === "error") {
    return (
      <View className="flex-1 justify-center bg-canvas px-6 dark:bg-canvas-dark">
        <StateView
          kind="error"
          heading={chrome.genericErrorState.heading}
          body={chrome.genericErrorState.body}
          action={{
            label: chrome.retryCta,
            onPress: () => {
              setLoad({ status: "loading" });
              setAttempt((n) => n + 1);
            },
          }}
        />
      </View>
    );
  }

  const active = index === null ? null : scenarios[index];

  if (active && index !== null) {
    const isEnd = index === scenarios.length - 1;
    const code = `${String(index + 1).padStart(2, "0")}-${active.id}`;
    return (
      <View
        className="flex-1 bg-canvas dark:bg-canvas-dark"
        testID={`ui-capture-${active.id}`}
      >
        {/* Its own native view (never flattened): a screen that is modal to the
            screen reader (`accessibilityViewIsModal`, the full-screen frame and
            the paywall's layer) hides only its siblings, so the chrome below
            stays readable and pressable for the capture loop, and the real
            screen's modal is untouched. */}
        <View className="flex-1" collapsable={false}>
          <ScenarioView key={active.id} scenario={active} content={load.content} />
        </View>
        {/* Gallery chrome lives in the home-indicator band, so it never covers
            the screen it is inspecting. Not the status bar: iOS keeps taps there. */}
        <View
          className="absolute left-0 right-0 flex-row items-center justify-center gap-4"
          style={{ bottom: keyboard, height: Math.max(keyboard > 0 ? 0 : insets.bottom, 24), zIndex: 100 }}
        >
          <Pressable
            accessibilityLabel="Back to capture list"
            onPress={() => setIndex(null)}
            hitSlop={8}
          >
            <ThemedText type="meta">✕</ThemedText>
          </Pressable>
          <Pressable
            accessibilityLabel="Previous state"
            disabled={index === 0}
            onPress={() => setIndex(index - 1)}
            hitSlop={8}
          >
            <ThemedText type="meta">‹</ThemedText>
          </Pressable>
          <ThemedText
            type="meta"
            testID="ui-capture-current"
            numberOfLines={1}
            className="text-content-muted dark:text-content-muted-dark"
          >
            {code}
          </ThemedText>
          {isEnd ? (
            <ThemedText type="meta" testID="ui-capture-end">
              end
            </ThemedText>
          ) : (
            <Pressable
              accessibilityLabel="Next state"
              testID="ui-capture-next"
              onPress={() => setIndex(index + 1)}
              hitSlop={8}
            >
              <ThemedText type="meta">›</ThemedText>
            </Pressable>
          )}
        </View>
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
        <ThemedText type="subhead">UI capture</ThemedText>
        <View className="flex-row items-center gap-5">
          <Pressable accessibilityLabel="Open primitives" testID="open-primitives" onPress={() => setPrimitives(true)}>
            <ThemedText type="overline">Primitives</ThemedText>
          </Pressable>
          <Pressable accessibilityLabel="Open device spike" testID="open-spike" onPress={() => setSpike(true)}>
            <ThemedText type="overline">Spike</ThemedText>
          </Pressable>
          <Pressable accessibilityLabel="Cycle theme" onPress={cycleTheme}>
            <ThemedText type="overline">Theme: {THEMES[theme].label}</ThemedText>
          </Pressable>
          <Pressable accessibilityLabel="Close capture" onPress={onClose}>
            <ThemedText type="overline">Close</ThemedText>
          </Pressable>
        </View>
      </View>
      <ThemedText
        type="meta"
        className="px-6 pb-4 text-content-muted dark:text-content-muted-dark"
      >
        Every state of every screen. Live CMS content, fixture user data, database
        writes blocked. {scenarios.length} states.
      </ThemedText>
      <SectionList
        sections={sections}
        keyExtractor={(item) => item.scenario.id}
        contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
        stickySectionHeadersEnabled
        renderSectionHeader={({ section }) => (
          <View className="bg-canvas-subtle px-6 py-2 dark:bg-canvas-subtle-dark">
            <ThemedText type="overline">{section.title}</ThemedText>
          </View>
        )}
        renderItem={({ item }) => (
          <Pressable
            accessibilityLabel={item.scenario.id}
            testID={`ui-capture-item-${item.scenario.id}`}
            onPress={() => setIndex(item.index)}
            className="border-b border-border px-6 py-4 active:opacity-70 dark:border-border-dark"
          >
            <ThemedText
              type="overline"
              className="text-content-muted dark:text-content-muted-dark"
            >
              {item.scenario.id}
            </ThemedText>
            <ThemedText type="body">{item.scenario.label}</ThemedText>
          </Pressable>
        )}
      />
    </View>
  );
}
