import { useState, type ReactNode } from "react";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AskSheet } from "@/components/notifications/ask-sheet";
import { useWanted } from "@/components/notifications/use-notification-sync";
import { ThemedText } from "@/components/themed-text";
import { useCopy } from "@/hooks/use-copy";
import { useSettings } from "@/hooks/use-settings";
import type { Clock } from "@/types/domain";
import { notificationOpens } from "@/utils/loop/notification-plan";
import { addDays, clockOf, keyOf } from "@/utils/loop/time";
import type { NotificationType } from "@/utils/loop/types";
import type { DeviceItem } from "@/utils/notifications/diff-plan";
import type { Fixture, FixtureName } from "../fixtures";
import type { Scenario } from "../scenario";

// A lock screen is the system's: each `notification · …` still draws a dev-only card from the real pipeline
// (`wantedPlan`, then `toDeviceItems`, on the fixture at its clock). The labels on these cards are dev-only, not copy.

const noop = () => {};

/** When it goes out: the day key and the time on the wall. */
const whenOf = (i: DeviceItem) => `${keyOf(i.at)} ${clockOf(i.at)}`;

function Card({ children }: { children: ReactNode }) {
  return <View className="gap-[6px] rounded-[20px] bg-card p-[16px] dark:bg-card-dark">{children}</View>;
}

function Dev({ children }: { children: ReactNode }) {
  return (
    <ThemedText type="meta" className="text-content-muted dark:text-content-muted-dark">
      {children}
    </ThemedText>
  );
}

/** One notification as it would arrive: the time, the line, what a tap opens; held down, the evening's two actions. */
function NotificationPreview({ type, held = false }: { type: NotificationType; held?: boolean }) {
  const words = useCopy().today.notifications;
  const { items, ready } = useWanted({ allowed: true });
  const item = items.find((i) => i.type === type);
  return (
    <View className="flex-1 justify-center gap-[12px] p-[20px]">
      {item ? (
        <Card>
          <Dev>{`${whenOf(item)} · opens ${notificationOpens(item.type)}`}</Dev>
          <ThemedText type="body">{item.body}</ThemedText>
          {held ? (
            <View className="flex-row gap-[16px] pt-[6px]">
              <ThemedText type="label">{words.eveningDidIt}</ThemedText>
              <ThemedText type="label">{words.eveningNotToday}</ThemedText>
            </View>
          ) : null}
        </Card>
      ) : (
        <Dev>{ready ? `no ${type} in this plan` : "the plan's inputs are not ready"}</Dev>
      )}
    </View>
  );
}

/** The whole wanted list for the fixture, one row each, clear of the status bar and the home indicator. An empty
 *  plan is a real answer (a lapsed buyer, a finished program: nothing is wanted), said once under the status bar. */
function PlanPreview() {
  const { items, ready } = useWanted({ allowed: true });
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      // All in the style: react-native-css drops `contentContainerClassName` when `contentContainerStyle` is given.
      contentContainerStyle={{ gap: 8, paddingHorizontal: 20, paddingTop: insets.top + 20, paddingBottom: insets.bottom + 20 }}
    >
      {!ready ? <Dev>the plan&apos;s inputs are not ready</Dev> : items.length === 0 ? <Dev>nothing is set</Dev> : null}
      {items.map((i) => (
        <Card key={i.id}>
          <Dev>{`${whenOf(i)} · ${i.type} · opens ${notificationOpens(i.type)}`}</Dev>
          <ThemedText type="body">{i.body}</ThemedText>
        </Card>
      ))}
    </ScrollView>
  );
}

/** The ask, open, with the saved morning and the box as the host would start them. */
function AskPreview() {
  const { settings } = useSettings();
  const [time, setTime] = useState<Clock>(settings.morning);
  const [offers, setOffers] = useState(settings.offers);
  return (
    <AskSheet
      open
      time={time}
      avoid={settings.evening}
      offers={offers}
      onTime={setTime}
      onOffers={setOffers}
      onRemind={noop}
      onNotNow={noop}
    />
  );
}

/** Stage 1 done, free: offers ticked, launch pricing ending 15 days after the day action 5 was done. */
const offersAndLaunch = (f: Fixture): Fixture => {
  const anchor = f.completions.find((c) => c.slot === 5)?.dayKey ?? keyOf(f.now);
  return {
    ...f,
    profile: { ...f.profile, offersOptIn: true },
    storeOffer: { ...f.storeOffer, status: "ready", launch: true, launchEnds: addDays(anchor, 15) },
  };
};

const SEQUENCE: { id: string; type: NotificationType }[] = [
  { id: "notification · day 1", type: "day1" },
  { id: "notification · day 3", type: "day3" },
  { id: "notification · day 7", type: "day7" },
  { id: "notification · day 30", type: "day30" },
  { id: "notification · price notice", type: "launchEnding" },
];

const PLANS: FixtureName[] = ["waiting", "active", "stageOneDoneFree", "subscriberMid", "lapsed", "finished"];

export const scenarios: Scenario[] = [
  {
    id: "sheet.notification-time",
    group: "notifications",
    label: "The ask at the first I'm on it: 9:00, the offers box unticked",
    fixture: "first",
    region: "today",
    render: () => <AskPreview />,
  },
  {
    id: "notification · morning",
    group: "notifications",
    label: "Tomorrow's action is ready",
    fixture: "waiting",
    render: () => <NotificationPreview type="morning" />,
  },
  {
    id: "notification · remind me",
    group: "notifications",
    label: "The reminder asked for at 18:30",
    fixture: "active",
    render: () => <NotificationPreview type="reminder" />,
  },
  {
    id: "notification · evening",
    group: "notifications",
    label: "The evening check, I'm on it said two hours before",
    fixture: { name: "active", patch: { remind: null, time: "18:00" } },
    render: () => <NotificationPreview type="evening" />,
  },
  {
    id: "notification · evening, held down",
    group: "notifications",
    label: "The evening check held down: Did it and Not today",
    fixture: { name: "active", patch: { remind: null, time: "18:00" } },
    render: () => <NotificationPreview type="evening" held />,
  },
  {
    id: "notification · the last line",
    group: "notifications",
    label: "The fifteenth morning away: the last line",
    fixture: "waiting",
    render: () => <NotificationPreview type="stillHere" />,
  },
  ...SEQUENCE.map(
    ({ id, type }): Scenario => ({
      id,
      group: "notifications",
      label: "Stage 1 done, never bought: offers ticked, launch pricing ending",
      fixture: "stageOneDoneFree",
      edit: offersAndLaunch,
      render: () => <NotificationPreview type={type} />,
    }),
  ),
  // One still in the lab; a scenario holds one fixture, so it is listed once per fixture under the same id stem.
  ...PLANS.map(
    (name): Scenario => ({
      id: `notifications · the plan · ${name}`,
      group: "notifications",
      label: `Everything set on the device for ${name}`,
      fixture: name,
      edit: name === "stageOneDoneFree" ? offersAndLaunch : undefined,
      render: () => <PlanPreview />,
    }),
  ),
];
