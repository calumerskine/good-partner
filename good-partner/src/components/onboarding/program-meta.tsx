import { View } from "react-native";
import { ThemedText } from "@/components/themed-text";
import { Icon, type IconName } from "@/components/ui/icon";
import { useOnNavy } from "@/components/ui/navy";
import { useChrome } from "@/hooks/use-app-config";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Colors } from "@/theme";
import { fill } from "@/utils/fill";
import { programCounts } from "@/utils/program/program-length";
import type { Program } from "@/utils/sanity/types/program";

/** One `.metax`: a 16px glyph and a medium 14px label; muted unless `muted` is false. */
export function MetaChip({
  icon,
  label,
  muted = true,
}: {
  icon: IconName;
  label: string;
  muted?: boolean;
}) {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const onNavy = useOnNavy();
  const color = onNavy
    ? Colors[scheme].navyMuted
    : muted
      ? Colors[scheme].contentMuted
      : Colors[scheme].content;
  return (
    <View className="flex-row items-center gap-[6px]">
      <Icon name={icon} size={16} color={color} />
      <ThemedText
        className={
          onNavy
            ? "text-[14px] leading-[18px] font-gabarito-medium text-navy-muted dark:text-navy-muted-dark"
            : muted
              ? "text-[14px] leading-[18px] font-gabarito-medium text-content-muted dark:text-content-muted-dark"
              : "text-[14px] leading-[18px] font-gabarito-medium"
        }
      >
        {label}
      </ThemedText>
    </View>
  );
}

/**
 * A program's length as two chips (`meta()` / `.metax`): the calendar and its
 * weeks, the check and its daily actions. Muted on paper and on navy.
 */
export function ProgramMeta({ program }: { program: Program }) {
  const chrome = useChrome();
  const counts = programCounts(program);
  return (
    <View className="flex-row flex-wrap gap-[14px]">
      <MetaChip icon="calendar" label={fill(chrome.programWeeks, counts)} />
      <MetaChip icon="check" label={fill(chrome.programActions, counts)} />
    </View>
  );
}
