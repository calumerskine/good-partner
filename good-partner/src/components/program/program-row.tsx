import { View } from "react-native";
import { ThemedText } from "@/components/themed-text";
import { Icon } from "@/components/ui/icon";
import { Ledge } from "@/components/ui/ledge";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Colors, Families } from "@/theme";
import { cn } from "@/utils/cn";
import type { Program } from "@/utils/sanity/types/program";
import { resolveDimension } from "@/utils/theme/dimension-style";
import { FAMILY } from "@/utils/theme/family";
import { rowTone } from "./row-tone";
import { spokenJoin } from "@/utils/spoken";

/**
 * A program in the other-programs sheet (the lab's `programRowR1` with `dim`, round 2 §4): a piece in its
 * primary dimension's face on its deep edge, the set's ink for everything on it, the glyph left, the chevron
 * right. The colour says what it is built on; the order is the host's ranking.
 */
export function ProgramRow({
  program,
  reason,
  onPress,
}: {
  program: Program;
  reason: string;
  onPress(): void;
}) {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const { family, glyph } = resolveDimension(program.primaryDimension);
  const roles = Families[family][scheme];
  const tone = rowTone(roles);
  const ink = tone === "solid" ? roles.on : roles.ink;
  const text =
    tone === "solid" ? FAMILY[family].onText : FAMILY[family].inkText;
  return (
    <Ledge
      family={family}
      tone={tone}
      radius="card"
      depth="control"
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={spokenJoin([program.name, reason])}
      faceClassName="min-h-[64px] flex-row items-center gap-[14px] px-[16px] py-[12px]"
    >
      <Icon name={glyph} size={26} color={ink} />
      <View className="flex-1 gap-[4px]">
        {/* 16/22 bold: the button weight at the label's size (the lab's `.dimrow .t-label`). */}
        <ThemedText
          type="button"
          className={cn("text-[16px] leading-[22px]", text)}
        >
          {program.name}
        </ThemedText>
        <ThemedText type="meta" className={text}>
          {reason}
        </ThemedText>
      </View>
      <Icon name="chev" size={18} color={ink} />
    </Ledge>
  );
}

/**
 * A program the state allows that is not open yet (the lab's `lockedRowR1`): flat and grey, a dashed edge, the
 * lock, its name over why it waits. It never presses.
 */
export function LockedRow({
  program,
  label,
}: {
  program: Program;
  label: string;
}) {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  return (
    <View
      accessible
      accessibilityLabel={spokenJoin([program.name, label])}
      accessibilityState={{ disabled: true }}
      className="min-h-[64px] flex-row items-center gap-[12px] rounded-[16px] border-2 border-dashed border-border-strong px-[16px] py-[10px] dark:border-border-strong-dark"
    >
      <Icon name="lock" size={18} color={Colors[scheme].contentMuted} />
      <View className="flex-1 gap-[4px]">
        <ThemedText
          type="label"
          className="text-content-muted dark:text-content-muted-dark"
        >
          {program.name}
        </ThemedText>
        <ThemedText type="meta">{label}</ThemedText>
      </View>
    </View>
  );
}
