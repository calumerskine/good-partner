import type { ReactNode } from "react";
import { View } from "react-native";
import { ThemedText } from "@/components/themed-text";
import { ChoiceRow } from "@/components/ui/choice-row";
import { Link, LinkRow } from "@/components/ui/link";
import { Section } from "@/components/ui/section";
import type { MeModel } from "./me-model";
import { SwitchRow } from "./setting-row";

type TimeRow = { label: string; value: string; sub: string; onPress(): void };

export type SettingsSectionProps = {
  title: string;
  morning: TimeRow;
  evening: TimeRow;
  offers: { label: string; on: boolean; inert: boolean; onToggle(next: boolean): void };
  line: MeModel["notificationLine"];
  lines: { turnOn: string; off: string; openSettings: string };
  onTurnOn(): void;
  onOpenSettings(): void;
};

/**
 * The three settings on the tab (the lab's `settings`): the two times, which decide the day whether or not
 * notifications are allowed and so are never inert, and the offers switch, which rests until they are. Under them,
 * the way to allow notifications, or the way to the system's settings once refused.
 */
export function SettingsSection(p: SettingsSectionProps): ReactNode {
  return (
    <Section label={p.title}>
      <View className="gap-[12px]">
        <TimeSetting row={p.morning} />
        <TimeSetting row={p.evening} />
        <SwitchRow label={p.offers.label} on={p.offers.on} inert={p.offers.inert} onToggle={p.offers.onToggle} />
      </View>
      {p.line === "turnOn" ? (
        <LinkRow>
          <Link tone="quiet" onPress={p.onTurnOn}>
            {p.lines.turnOn}
          </Link>
        </LinkRow>
      ) : p.line === "openSettings" ? (
        <View className="items-center">
          <ThemedText type="meta" className="text-center">
            {p.lines.off}
          </ThemedText>
          <LinkRow>
            <Link tone="quiet" onPress={p.onOpenSettings}>
              {p.lines.openSettings}
            </Link>
          </LinkRow>
        </View>
      ) : null}
    </Section>
  );
}

/** One time setting: read as label, value, sub in one button. */
function TimeSetting({ row }: { row: TimeRow }) {
  return (
    <ChoiceRow
      label={row.label}
      sub={row.sub}
      value={row.value}
      valueTone="strong"
      onPress={row.onPress}
      accessibilityLabel={`${row.label}, ${row.value}, ${row.sub}`}
    />
  );
}
