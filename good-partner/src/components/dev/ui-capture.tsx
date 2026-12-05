/**
 * __DEV__ gallery of every screen *state*, for finding style gaps and usability
 * problems fast. Open via the __DEV__ "UI" chip (top-right); screenshot the lot
 * with scripts/capture-ui.sh.
 *
 * Each entry renders the real screen inside its own throwaway QueryClient:
 * real CMS content (copied from the live cache) under fixture user state, so
 * Today can be shown on day one, mid-streak, done, or failed — whatever your
 * own account happens to be in. Database writes are blocked; the reminder
 * switch is not — see `capture-client.ts`.
 */
import { QueryClientProvider, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  Appearance,
  LogBox,
  Pressable,
  SectionList,
  View,
  type ColorSchemeName,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ThemedText } from "@/components/themed-text";
import { useAppConfig } from "@/hooks/use-app-config";
import { appConfigQueryKey } from "@/utils/sanity/api/app-config";
import { createCaptureClient, type CaptureContent } from "./capture-client";
import { PrimitivesGallery } from "./primitives-gallery";
import { SpikeIndex } from "./spike/spike-index";

const CONTENT_KEYS = [appConfigQueryKey];

/** One state in the gallery. F4 replaces this shape when it rebuilds the catalog from fixtures. */
export type Scenario = {
  id: string;
  group: string;
  label: string;
  render: () => ReactNode;
  seed?: (qc: QueryClient) => void;
};

const SCENARIOS: Scenario[] = [
  {
    id: "primitives.all",
    group: "Primitives",
    label: "Ledge: families, states, depths, long labels, a 32px piece",
    render: () => <PrimitivesGallery />,
  },
];

const THEMES: { label: string; value: ColorSchemeName }[] = [
  { label: "System", value: "unspecified" },
  { label: "Light", value: "light" },
  { label: "Dark", value: "dark" },
];

/** One scenario in its own sandbox. Keyed by id, so each open is a fresh world. */
function ScenarioView({ scenario }: { scenario: Scenario }) {
  const live = useQueryClient();
  // Read the live cache here, at open time, not in the gallery's render: the
  // React Compiler memoizes anything derived only from the stable `live`
  // client, which froze the copy before the slower documents had loaded.
  const [qc] = useState(() =>
    createCaptureClient(
      CONTENT_KEYS.map((key): CaptureContent[number] => [key, live.getQueryData(key)]),
      scenario.seed,
    ),
  );
  return <QueryClientProvider client={qc}>{scenario.render()}</QueryClientProvider>;
}

export function UiCapture({ onClose }: { onClose: () => void }) {
  const insets = useSafeAreaInsets();
  // Mounted for its side effect: the CMS document every sandbox copies.
  const config = useAppConfig();
  const [index, setIndex] = useState<number | null>(null);
  const [theme, setTheme] = useState(0);
  // The device spike: outside the scenario list, so the capture run's
  // numbering is untouched.
  const [spike, setSpike] = useState(false);

  const loading = config.isLoading;

  const scenarios = SCENARIOS;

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

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-canvas dark:bg-canvas-dark">
        <ThemedText type="overline">Loading capture catalog…</ThemedText>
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
        <ScenarioView key={active.id} scenario={active} />
        {/* Gallery chrome lives in the home-indicator band, so it never covers
            the screen it is inspecting. Not the status bar: iOS keeps taps there. */}
        <View
          className="absolute left-0 right-0 flex-row items-center justify-center gap-4"
          style={{ bottom: 0, height: Math.max(insets.bottom, 24), zIndex: 100 }}
        >
          <Pressable
            accessibilityLabel="Back to capture list"
            onPress={() => setIndex(null)}
            hitSlop={8}
          >
            <ThemedText type="caption">✕</ThemedText>
          </Pressable>
          <Pressable
            accessibilityLabel="Previous state"
            disabled={index === 0}
            onPress={() => setIndex(index - 1)}
            hitSlop={8}
          >
            <ThemedText type="caption">‹</ThemedText>
          </Pressable>
          <ThemedText
            type="caption"
            testID="ui-capture-current"
            numberOfLines={1}
            className="text-content-muted dark:text-content-muted-dark"
          >
            {code}
          </ThemedText>
          {isEnd ? (
            <ThemedText type="caption" testID="ui-capture-end">
              end
            </ThemedText>
          ) : (
            <Pressable
              accessibilityLabel="Next state"
              testID="ui-capture-next"
              onPress={() => setIndex(index + 1)}
              hitSlop={8}
            >
              <ThemedText type="caption">›</ThemedText>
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
        <ThemedText type="heading">UI capture</ThemedText>
        <View className="flex-row items-center gap-5">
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
        type="caption"
        className="px-6 pb-4 text-content-muted dark:text-content-muted-dark"
      >
        Every state of every screen. Live CMS copy, fixture user data, database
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
