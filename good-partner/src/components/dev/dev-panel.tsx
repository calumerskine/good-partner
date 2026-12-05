import type { ReactNode } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { ThemedText } from "@/components/themed-text";
import { Sheet } from "@/components/sheet";
import { useAppNav, useNavInternal } from "@/components/shell/nav";
import type { RegionId } from "@/components/stage/stage";
import { setRegionProbe } from "./region-sheet-probe";

/**
 * Dev only: the panel behind the shell's "Dev" chip, a sheet in the overlay.
 * Dev text is literal; it is not user-facing copy.
 */
export function DevPanel({ open, onClose, home }: { open: boolean; onClose(): void; home: boolean }) {
  return (
    <Sheet open={open} onClose={onClose} accessibilityLabel="Dev panel">
      <ScrollView style={{ maxHeight: 560 }} contentContainerClassName="gap-4 pb-4" testID="dev-panel">
        {home ? <HomeTools onClose={onClose} /> : <ThemedText type="body">Onboarding</ThemedText>}
      </ScrollView>
    </Sheet>
  );
}

function HomeTools({ onClose }: { onClose(): void }) {
  const nav = useAppNav();
  const internal = useNavInternal();
  // Every tool closes the panel first, so what it opens is not under the panel.
  const run = (f: () => void) => () => {
    onClose();
    f();
  };
  const cameras: RegionId[] = ["today", "board", "profile", "next"];
  return (
    <>
      <Group title="Camera">
        {cameras.map((r) => (
          <Chip
            key={r}
            id={`dev-camera-${r}`}
            label={r}
            onPress={run(() => {
              if (r === "today") nav.goToday();
              else if (r === "profile") nav.goMe();
              else if (r === "board") {
                nav.goToday();
                nav.openProgram();
              } else internal.goNext();
            })}
          />
        ))}
      </Group>
      <Group title="Full screens (forced, no stamp)">
        <Chip
          id="dev-full-paywall"
          label="paywall full"
          onPress={run(() =>
            internal.force({ screen: "paywall", variant: "standard", presentation: "full", trigger: "gate" }),
          )}
        />
        <Chip
          id="dev-full-paywall-over"
          label="paywall over"
          onPress={run(() =>
            internal.force({ screen: "paywall", variant: "soft", presentation: "over", trigger: "soft" }),
          )}
        />
        <Chip id="dev-full-letter-write" label="letter write" onPress={run(() => internal.force({ screen: "letterWrite" }))} />
        <Chip
          id="dev-full-moment"
          label="moment"
          onPress={run(() => internal.force({ screen: "moment", runId: "dev" }))}
        />
        <Chip
          id="dev-full-letter-return"
          label="letter return"
          onPress={run(() => internal.force({ screen: "letterReturn" }))}
        />
      </Group>
      <Group title="Sheets">
        <Chip
          id="dev-sheet-done"
          label="done action"
          onPress={run(() => nav.openDoneAction({ runId: "dev", slot: 1 }))}
        />
        <Chip id="dev-sheet-morning" label="morning" onPress={run(() => nav.openClockSetting("morning"))} />
        <Chip id="dev-sheet-evening" label="evening" onPress={run(() => nav.openClockSetting("evening"))} />
        <Chip
          id="dev-probe"
          label={`region probe on ${nav.region}`}
          onPress={run(() => setRegionProbe(nav.region))}
        />
      </Group>
    </>
  );
}

export function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View className="gap-2">
      <ThemedText type="overline" className="text-content-muted dark:text-content-muted-dark">
        {title}
      </ThemedText>
      <View className="flex-row flex-wrap gap-2">{children}</View>
    </View>
  );
}

export function Chip({ id, label, onPress }: { id: string; label: string; onPress(): void }) {
  return (
    <Pressable
      testID={id}
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className="rounded-sm border border-border px-3 py-2 active:opacity-70 dark:border-border-dark"
    >
      <ThemedText type="label">{label}</ThemedText>
    </Pressable>
  );
}
