import { useEffect } from "react";
import { Linking, Switch, View } from "react-native";
import { ThemedText } from "@/components/themed-text";
import { Link } from "@/components/ui/link";
import { Pill } from "@/components/ui/pill";
import { Surface } from "@/components/ui/surface";
import { Copy } from "@/constants/copy";
import { TokenHex } from "@/constants/theme";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useReminder } from "@/hooks/use-reminder";
import type { ProfilePage } from "@/utils/sanity/types/pages";

export function ReminderCard({ page }: { page: ProfilePage }) {
  const { settings, presets, denied, setEnabled, setTime } = useReminder();
  const scheme = useColorScheme();
  const tokens = scheme === "dark" ? TokenHex.dark : TokenHex.light;

  const deniedState = page.reminderDeniedState ?? Copy.profile.reminderDeniedState;

  // A content editor can publish a preset list that no longer includes the
  // user's stored time. Without this, the UI shows no pill selected while
  // the reminder keeps firing at the now-orphaned time. Fall back to the
  // first preset and persist it so the UI and the schedule agree again.
  // `setTime` is a no-op re-render once `settings.time` matches, so this
  // cannot loop. Gated on `enabled` — `settings` reads as the `{enabled:
  // false, time: "19:00"}` default for the instant before the stored value
  // has loaded, and firing on that transient default (rather than the real
  // stored time) could persist a bogus value; pills, and the bug itself,
  // only show once enabled anyway.
  useEffect(() => {
    if (!settings.enabled) return;
    if (presets.length === 0) return;
    if (presets.some((preset) => preset.time === settings.time)) return;
    setTime(presets[0].time);
  }, [settings.enabled, settings.time, presets, setTime]);

  return (
    <Surface className="gap-4">
      <View className="flex-row items-start gap-4">
        <View className="flex-1 gap-1">
          <ThemedText type="smallBold">
            {page.reminderTitle ?? Copy.profile.reminderTitle}
          </ThemedText>
          <ThemedText
            type="small"
            className="text-content-muted dark:text-content-muted-dark"
          >
            {page.reminderSubtitle ?? Copy.profile.reminderSubtitle}
          </ThemedText>
        </View>
        <Switch
          value={settings.enabled}
          onValueChange={setEnabled}
          trackColor={{ true: tokens.primary }}
          accessibilityLabel={page.reminderTitle ?? Copy.profile.reminderTitle}
        />
      </View>

      {denied ? (
        <View className="gap-2 border-t border-border/50 dark:border-border-dark/50 pt-4">
          <ThemedText
            type="small"
            className="text-content-muted dark:text-content-muted-dark"
          >
            {deniedState.heading || Copy.profile.reminderDeniedState.heading}
          </ThemedText>
          <Link onPress={() => Linking.openSettings().catch(() => {})}>
            {deniedState.cta || Copy.profile.reminderDeniedState.cta}
          </Link>
        </View>
      ) : settings.enabled ? (
        <View className="flex-row flex-wrap gap-2">
          {presets.map((preset) => (
            <Pill
              key={`${preset.time}-${preset.label}`}
              selected={preset.time === settings.time}
              onPress={() => setTime(preset.time)}
            >
              {preset.label}
            </Pill>
          ))}
        </View>
      ) : null}
    </Surface>
  );
}
