import { useQueryClient } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { ThemedText } from "@/components/themed-text";
import { Sheet } from "@/components/sheet";
import { doorOpen, guestFromFixture, signInSeeded } from "@/components/shell/dev-door";
import { useAppNav, useNavInternal } from "@/components/shell/nav";
import type { RegionId } from "@/components/stage/stage";
import { useAuth } from "@/contexts/auth-context";
import { useAccount } from "@/hooks/use-account";
import { useEntitlements } from "@/hooks/use-entitlements";
import { useLoop } from "@/hooks/use-loop";
import { useLoopActions } from "@/hooks/use-loop-actions";
import { useMilestones } from "@/hooks/use-milestones";
import { useSignOut } from "@/hooks/use-sign-out";
import { clearLocal } from "@/utils/local/clear";
import { setDevClockOffset, setDevEntitlements, useDevOverrides, type DevEntitlements } from "@/utils/local/dev-overrides";
import { clockOf, DAY, keyOf, minutesOf, MIN, msOfKey } from "@/utils/loop/time";
import type { NotificationType, PaywallTrigger } from "@/utils/loop/types";
import { FIXTURES, type FixtureName } from "./fixtures";
import { setRegionProbe } from "./region-sheet-probe";
import { loadContent } from "./ui-capture";

const HOUR = 60 * MIN;
const FIXTURE_NAMES = Object.keys(FIXTURES) as FixtureName[];
const TRIGGERS: PaywallTrigger[] = ["soft", "gate", "reminder", "finished"];
const NOTES: NotificationType[] = ["morning", "reminder", "evening", "stillHere", "day1", "day3", "day7", "day30", "launchEnding"];
const OVERRIDES: DevEntitlements[] = ["store", "free", "oneShot", "premium", "lapsed", "loading"];

/**
 * Dev only: the panel behind the shell's "Dev" chip, a sheet in the overlay.
 * Signed out or in onboarding: the door and the clock. On home it adds the
 * readout, the camera, the full screens, the sheets, the region probe, the
 * loop, the entitlements, the notifications, the milestones and sign-out.
 * Dev text is literal; it is not user-facing copy.
 */
export function DevPanel({ open, onClose, home }: { open: boolean; onClose(): void; home: boolean }) {
  const [status, setStatus] = useState<string | null>(null);
  /** Runs a tool, showing how it went in the panel. */
  const attempt = (label: string, f: () => unknown) => async () => {
    setStatus(`${label}…`);
    try {
      await f();
      setStatus(`${label}: done`);
    } catch (e) {
      setStatus(`${label}: ${e instanceof Error ? `${e.name} ${e.message}` : String(e)}`);
    }
  };
  return (
    <Sheet open={open} onClose={onClose} accessibilityLabel="Dev panel">
      <ScrollView style={{ maxHeight: 560 }} contentContainerClassName="gap-4 pb-4" testID="dev-panel">
        {status ? (
          <ThemedText type="label" testID="dev-status">
            {status}
          </ThemedText>
        ) : null}
        {home ? <HomeTools onClose={onClose} attempt={attempt} /> : <Door onClose={onClose} attempt={attempt} />}
        <ClockTools attempt={attempt} />
      </ScrollView>
    </Sheet>
  );
}

type Attempt = (label: string, f: () => unknown) => () => Promise<void>;

function Door({ onClose, attempt }: { onClose(): void; attempt: Attempt }) {
  const qc = useQueryClient();
  if (!doorOpen()) {
    return <ThemedText type="body">The door is closed: the Supabase URL is not local.</ThemedText>;
  }
  // The door closes the panel once the user is in, so the scene change is not under it.
  const enter = (label: string, f: () => Promise<void>) =>
    attempt(label, async () => {
      await f();
      onClose();
    });
  return (
    <>
      <Group title="Seeded users">
        <Chip id="dev-door-seeded-a" label="A: program 1, card 3" onPress={enter("seeded A", () => signInSeeded("a"))} />
        <Chip id="dev-door-seeded-b" label="B: free, locked 6" onPress={enter("seeded B", () => signInSeeded("b"))} />
      </Group>
      <Group title="Guest from a fixture">
        {FIXTURE_NAMES.map((name) => (
          <Chip
            key={name}
            id={`dev-door-guest-${name}`}
            label={name}
            onPress={enter(`guest ${name}`, async () => guestFromFixture(qc, name, await loadContent(qc)))}
          />
        ))}
      </Group>
    </>
  );
}

function HomeTools({ onClose, attempt }: { onClose(): void; attempt: Attempt }) {
  const nav = useAppNav();
  const internal = useNavInternal();
  const actions = useLoopActions();
  const milestones = useMilestones();
  const signOut = useSignOut();
  const { userId } = useAuth();
  const dev = useDevOverrides();
  // Every move closes the panel first, so what it opens is not under the panel.
  const run = (f: () => void) => () => {
    onClose();
    f();
  };
  const cameras: RegionId[] = ["today", "board", "profile", "next"];
  return (
    <>
      <Readout />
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
        <Chip id="dev-ending" label="openEnding" onPress={run(() => nav.openEnding())} />
        <Chip id="dev-full-none" label="close any" onPress={run(() => internal.force(null))} />
      </Group>
      <Group title="openPaywall (planned, stamps)">
        {TRIGGERS.map((t) => (
          <Chip key={t} id={`dev-paywall-${t}`} label={t} onPress={run(() => nav.openPaywall(t))} />
        ))}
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
      <Group title="Loop">
        <Chip id="dev-loop-on-it" label="on it" onPress={attempt("onIt", () => actions.onIt())} />
        <Chip id="dev-loop-not-today" label="not today" onPress={attempt("notToday", () => actions.notToday())} />
        <Chip id="dev-loop-did-it" label="did it" onPress={attempt("didIt", () => actions.didIt())} />
        <Chip id="dev-loop-one-more" label="one more" onPress={attempt("oneMore", () => actions.oneMore())} />
        <Chip id="dev-loop-swap" label="swap" onPress={attempt("swap", () => actions.swap(null))} />
      </Group>
      <Group title={`Entitlements (override: ${dev.entitlements})`}>
        {OVERRIDES.map((v) => (
          <Chip key={v} id={`dev-ent-${v}`} label={v} onPress={() => setDevEntitlements(v)} />
        ))}
      </Group>
      <Group title="Notification taps">
        {NOTES.map((t) => (
          <Chip key={t} id={`dev-note-${t}`} label={t} onPress={run(() => nav.handleNotification(t))} />
        ))}
        <Chip
          id="dev-note-evening-did-it"
          label="evening · did it"
          onPress={run(() => nav.handleNotification("evening", "didIt"))}
        />
        <Chip
          id="dev-note-evening-not-today"
          label="evening · not today"
          onPress={run(() => nav.handleNotification("evening", "notToday"))}
        />
      </Group>
      <Group title={`Pending milestones (${milestones.pending.length})`}>
        {milestones.pending.map((e) => (
          <Chip
            key={e.id}
            id={`dev-ack-${e.slot}`}
            label={`ack ${e.type} ${e.slot}`}
            onPress={attempt("acknowledge", () => milestones.acknowledge([e.id]))}
          />
        ))}
      </Group>
      <Group title="Device">
        <Chip
          id="dev-reset-flags"
          label="reset device flags"
          onPress={attempt("reset flags", () => (userId ? clearLocal(userId) : undefined))}
        />
        <Chip id="dev-sign-out" label="sign out" onPress={attempt("sign out", () => signOut.mutateAsync())} />
      </Group>
    </>
  );
}

function Readout() {
  const loop = useLoop();
  const { userId } = useAuth();
  const account = useAccount();
  const e = useEntitlements();
  const v = loop.view;
  const slot = v.kind === "card" || v.kind === "done" || v.kind === "locked" ? v.slot : null;
  const lines = [
    `user ${userId ?? "none"} · ${account?.via ?? "no account"}${account?.email ? ` ${account.email}` : ""}`,
    `run ${loop.run ? `${loop.run.programId} ${loop.run.status} ${loop.run.id.slice(0, 8)}` : "none"} · loop ${loop.status}`,
    `view ${v.kind}${v.kind === "card" ? ` ${v.state}` : ""} · slot ${slot ?? "-"}`,
    `key ${loop.key} · now ${keyOf(loop.now)} ${clockOf(loop.now)}`,
    `entitlements ${e.source}${e.loading ? " loading" : ""}${e.premium ? " premium" : ""} [${e.programs.join(",")}]${e.everPurchased ? " ever" : ""}`,
  ];
  return (
    <View className="gap-1" testID="dev-readout">
      {lines.map((l) => (
        <ThemedText key={l} type="label">
          {l}
        </ThemedText>
      ))}
    </View>
  );
}

function ClockTools({ attempt }: { attempt: Attempt }) {
  const dev = useDevOverrides();
  const loop = useLoop();
  const shift = (ms: number) => () => setDevClockOffset(dev.clockOffsetMs + ms);
  // The next time the morning boundary comes round, plus a minute.
  const nextMorning = () => {
    const morning = msOfKey(keyOf(loop.now)) + minutesOf(loop.settings.morning) * MIN + MIN;
    const at = morning > loop.now ? morning : morning + DAY;
    setDevClockOffset(dev.clockOffsetMs + (at - loop.now));
  };
  return (
    <Group title={`Clock (offset ${Math.round(dev.clockOffsetMs / HOUR)} h)`}>
      <Chip id="dev-clock-hour" label="+1 h" onPress={shift(HOUR)} />
      <Chip id="dev-clock-morning" label="next morning" onPress={attempt("next morning", nextMorning)} />
      <Chip id="dev-clock-day" label="+1 day" onPress={shift(DAY)} />
      <Chip id="dev-clock-week" label="+1 week" onPress={shift(7 * DAY)} />
      <Chip id="dev-clock-reset" label="reset" onPress={() => setDevClockOffset(0)} />
    </Group>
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
