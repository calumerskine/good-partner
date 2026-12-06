import type { ReactNode } from "react";
import { View } from "react-native";
import { useRegionHeading } from "@/components/stage/region";
import { ThemedText } from "@/components/themed-text";
import { DimensionToken } from "@/components/ui/dimension-token";
import { Icon } from "@/components/ui/icon";
import { NavyCard } from "@/components/ui/navy";
import { StatTiles } from "@/components/ui/stat-tiles";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Depth, Families } from "@/theme";
import type { DimensionId } from "@/types/domain";
import type { WeekParts } from "./me-model";

export type IdentityCardProps = {
  /** The address, or how they signed in. Null for a guest: the line then takes the header role. */
  heading: string | null;
  line: string | null;
  /** The Pro pill's word, or null. */
  pro: string | null;
  stats: { done: string; week: string; weekParts: WeekParts; focus: DimensionId | null; focusName: string };
  labels: { done: string; week: string; focus: string };
};

/**
 * Who this is (the lab's `identityR1`, `.mecard`): the screen's one navy card. The avatar, the heading and the
 * identity line, Pro on the right for a subscriber, then three facts: actions done, this week, the focus.
 */
export function IdentityCard({ heading, line, pro, stats, labels }: IdentityCardProps): ReactNode {
  const headingRef = useRegionHeading();
  return (
    <NavyCard>
      <View className="flex-row items-center gap-[14px]">
        <Avatar />
        <View className="flex-1 gap-[4px]">
          {heading !== null ? (
            <ThemedText ref={headingRef} type="subhead" accessibilityRole="header" numberOfLines={1}>
              {heading}
            </ThemedText>
          ) : null}
          {line !== null ? (
            <ThemedText
              ref={heading === null ? headingRef : undefined}
              type="meta"
              accessibilityRole={heading === null ? "header" : undefined}
              numberOfLines={1}
            >
              {line}
            </ThemedText>
          ) : null}
        </View>
        {pro !== null ? (
          <View className="rounded-full bg-navy-muted px-[10px] py-[4px] dark:bg-navy-muted-dark">
            <ThemedText className="font-gabarito-bold text-[13px] leading-[16px] text-navy dark:text-navy-dark">
              {pro}
            </ThemedText>
          </View>
        ) : null}
      </View>
      <StatTiles
        items={[
          { label: labels.done, value: stats.done },
          {
            label: labels.week,
            // One label for the tile ("3 of 5 This week"), steadier across screen readers than the three runs below.
            spoken: stats.week,
            children: (
              // The lab's `.statval`: the count at 26 Black, the rest (" of 5") at 15 Bold beside it.
              <ThemedText
                numberOfLines={1}
                maxFontSizeMultiplier={1.2}
                className="font-gabarito-bold text-[15px] leading-[28px]"
              >
                {stats.weekParts.before}
                <ThemedText className="font-gabarito-black text-[26px] leading-[28px]">{stats.weekParts.value}</ThemedText>
                {stats.weekParts.after}
              </ThemedText>
            ),
          },
          stats.focus === null
            ? { label: labels.focus, value: stats.focusName }
            : {
                label: labels.focus,
                children: (
                  // The lab's focus tile: the 24 token beside the name, on one line; the tile takes the rest of the row.
                  <>
                    <DimensionToken dimensionId={stats.focus} size={24} />
                    <ThemedText
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.8}
                      className="shrink font-gabarito-extra-bold text-[15px] leading-[28px]"
                    >
                      {stats.focusName}
                    </ThemedText>
                  </>
                ),
              },
        ]}
      />
    </NavyCard>
  );
}

/** The account's mark: a 56 tile on a 4 slab, in the action family, the two-shapes glyph. */
function Avatar() {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ width: 56, height: 56 }}>
      <View
        className="bg-action-ledge dark:bg-action-ledge-dark"
        style={{ position: "absolute", top: Depth.sm, left: 0, right: 0, bottom: -Depth.sm, borderRadius: 18 }}
      />
      <View
        className="items-center justify-center bg-action-face dark:bg-action-face-dark"
        style={{ width: 56, height: 56, borderRadius: 18 }}
      >
        <Icon name="pair" size={30} color={Families.action[scheme].on} />
      </View>
    </View>
  );
}
