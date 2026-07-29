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
            {deniedState.heading ?? Copy.profile.reminderDeniedState.heading}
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
