import { View } from "react-native";
import { ThemedText } from "@/components/themed-text";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Colors, Families } from "@/theme";
import { cn } from "@/utils/cn";
import { FAMILY } from "@/utils/theme/family";
import { resolveDimension } from "@/utils/theme/dimension-style";
import { Icon } from "./icon";
import { useOnNavy } from "./navy";

/** The rim is this wide and sits outside the disc, so the token's box is its `size`. */
const RIM = 2;

type DimensionTokenProps = {
  /** An id from the CMS or the database. Unknown, empty or missing → the neutral ring. */
  dimensionId: string | null | undefined;
  /** The disc's diameter. Default 36. */
  size?: number;
  /** Shown instead of the glyph: a week number. */
  label?: string;
};

/**
 * A dimension as a disc in its family's face, carrying its glyph (or a short
 * label) in the family's `on`.
 *
 * On navy, and everywhere in dark, it wears a 2px white rim: Resilience's
 * purple is 2.15:1 on navy and 2.63:1 on a dark card, and the rim is what keeps
 * it a sticker you can see (spec §2). The rim is a ring drawn outside the disc,
 * as the reference's `box-shadow`, so the layout is the same in both schemes.
 */
export function DimensionToken({ dimensionId, size = 36, label }: DimensionTokenProps) {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const onNavy = useOnNavy();
  const { family, glyph } = resolveDimension(dimensionId);
  const roles = Families[family][scheme];
  const rim = onNavy || scheme === "dark";
  const fontSize = Math.round(size * 0.42);

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className={cn("items-center justify-center", FAMILY[family].faceBg)}
      style={{ width: size, height: size, borderRadius: size / 2 }}
    >
      {rim ? (
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            top: -RIM,
            left: -RIM,
            right: -RIM,
            bottom: -RIM,
            borderRadius: (size + RIM * 2) / 2,
            borderWidth: RIM,
            borderColor: Colors[scheme].navyInk,
          }}
        />
      ) : null}
      {label ? (
        <ThemedText
          allowFontScaling={false}
          className={cn("font-gabarito-black", FAMILY[family].onText)}
          style={{ fontSize, lineHeight: fontSize + 2 }}
        >
          {label}
        </ThemedText>
      ) : (
        <Icon name={glyph} size={Math.round(size * 0.52)} color={roles.on} />
      )}
    </View>
  );
}

type DimensionLabelProps = {
  dimensionId: string | null | undefined;
  name: string;
};

/** A dimension's name with a dot of its colour. Nothing for an empty name. */
export function DimensionLabel({ dimensionId, name }: DimensionLabelProps) {
  const onNavy = useOnNavy();
  const { family } = resolveDimension(dimensionId);
  if (name.trim() === "") return null;
  return (
    <View className="flex-row items-center gap-[6px]">
      <View
        className={cn("h-[8px] w-[8px] rounded-full", FAMILY[family].faceBg)}
      />
      <ThemedText
        className={cn(
          "text-[13px] leading-[16px] font-gabarito-semi-bold",
          onNavy ? "text-navy-ink dark:text-navy-ink-dark" : FAMILY[family].inkText,
        )}
      >
        {name}
      </ThemedText>
    </View>
  );
}
