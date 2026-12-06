import type { Ref } from "react";
import { Pressable, View, type Text } from "react-native";
import { objectType, ThemedText } from "@/components/themed-text";
import { Icon } from "@/components/ui/icon";
import { Link } from "@/components/ui/link";
import { OnNavyProvider } from "@/components/ui/navy";
import { Skeleton, SkeletonGroup } from "@/components/ui/skeleton";
import { Spider } from "@/components/ui/spider";
import { Spinner } from "@/components/ui/spinner";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Colors } from "@/theme";
import type { DimensionId, Scores } from "@/types/domain";
import { cn } from "@/utils/cn";
import { PAYWALL } from "./motion";

/**
 * The paywall's own parts (the lab's "v1 revision parts: the paywall" in parts.js, `ledge.css` `.offerhead` to
 * `.legalrow`). Words and values come in as props; none reads copy or data.
 */

/** The header: the screen's one title, the accent line under it, and Return's line. */
export function OfferHead({
  headline,
  subhead,
  line,
  headRef,
}: {
  headline: string;
  subhead: string | null;
  line: string | null;
  headRef?: Ref<Text>;
}) {
  return (
    <View className="gap-[8px]">
      <ThemedText ref={headRef} type="display" accessibilityRole="header">
        {headline}
      </ThemedText>
      {subhead ? (
        <ThemedText type="subhead" className="text-accent dark:text-accent-dark">
          {subhead}
        </ThemedText>
      ) : null}
      {line ? (
        <ThemedText type="body" className="text-content-muted dark:text-content-muted-dark">
          {line}
        </ThemedText>
      ) : null}
    </View>
  );
}

/** Four stage pips, the ones before `stage` done. One image the screen reader skips: the chip's line says it. */
function StagePips({ stage }: { stage: number }) {
  return (
    <View
      className="flex-row items-center gap-[7px]"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {[1, 2, 3, 4].map((n) => (
        <View
          key={n}
          className={cn(
            "h-[14px] w-[14px] rounded-pill",
            n < stage
              ? "border-b-[3px] border-done-ledge bg-done-face dark:border-done-ledge-dark dark:bg-done-face-dark"
              : n === stage
                ? "border-[4px] border-action-face bg-card dark:border-action-face-dark dark:bg-card-dark"
                : "bg-track dark:bg-track-dark",
          )}
        />
      ))}
    </View>
  );
}

/** Whose program this is about: its name, one line, and (soft, launch, standard) the four pips. */
export function ProgramChip({ name, line, stage }: { name: string; line: string; stage: number | null }) {
  return (
    <View className="flex-row items-center gap-[14px] rounded-[20px] bg-card px-[18px] py-[14px] dark:bg-card-dark">
      <View className="flex-1 gap-[4px]">
        <ThemedText type="label">{name}</ThemedText>
        <ThemedText type="meta">{line}</ThemedText>
      </View>
      {stage !== null ? <StagePips stage={stage} /> : null}
    </View>
  );
}

/** Return's proof that nothing was lost: the user's own graph, small, beside two lines. */
export function Baseline({
  eyebrow,
  title,
  body,
  chart,
}: {
  eyebrow: string;
  title: string;
  body: string;
  chart: { dimensions: { id: DimensionId; name: string }[]; scores: Scores } | null;
}) {
  return (
    <View className="flex-row items-center gap-[14px] rounded-[20px] bg-card py-[12px] pl-[12px] pr-[18px] dark:bg-card-dark">
      {chart ? (
        <Spider
          dimensions={chart.dimensions}
          scores={chart.scores}
          size={PAYWALL.baselineSize}
          labels={false}
          accessibilityLabel={title}
        />
      ) : null}
      <View className="flex-1 gap-[4px]">
        {eyebrow ? <ThemedText type="meta">{eyebrow}</ThemedText> : null}
        <ThemedText type="label">{title}</ThemedText>
        <ThemedText type="meta">{body}</ThemedText>
      </View>
    </View>
  );
}

/** The upgrade's sum, said once in a quiet box. */
export function MathsBox({ text }: { text: string }) {
  return (
    <View className="rounded-[16px] bg-accent-soft px-[16px] py-[12px] dark:bg-accent-soft-dark">
      <ThemedText className={cn(objectType.link, "leading-[22px] text-accent dark:text-accent-dark")}>{text}</ThemedText>
    </View>
  );
}

/**
 * The pitch: the screen's one navy anchor, lying flat (the button that buys it is pinned in the foot). The badge
 * sits on its top edge; the figure is drawn large. `price` null: the price and note are skeleton bars.
 */
export function PlanCard({
  badge,
  price,
  note,
  bullets,
  loadingLabel,
}: {
  badge: string;
  price: { text: string; figure: boolean }[] | null;
  note: string | null;
  bullets: string[];
  loadingLabel: string;
}) {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const spoken = [badge, price?.map((p) => p.text).join(""), note, ...bullets].filter(Boolean).join(". ");
  return (
    <OnNavyProvider value>
      <View className="mt-[12px]" accessible accessibilityLabel={spoken}>
        <View className="gap-[16px] rounded-[22px] border-[2px] border-transparent bg-navy px-[18px] pb-[20px] pt-[26px] dark:border-navy-track-dark dark:bg-navy-dark">
          {price ? (
            <View className="gap-[4px]">
              <View className="flex-row flex-wrap items-baseline">
                {price.map((p, i) =>
                  p.figure ? (
                    <ThemedText
                      key={i}
                      className={cn(objectType.stepperFigure, "text-[36px] leading-[40px] tracking-[-1px]")}
                    >
                      {p.text}
                    </ThemedText>
                  ) : (
                    <ThemedText key={i} type="label" className="text-navy-muted dark:text-navy-muted-dark">
                      {p.text}
                    </ThemedText>
                  ),
                )}
              </View>
              {note ? <ThemedText type="meta">{note}</ThemedText> : null}
            </View>
          ) : (
            <SkeletonGroup label={loadingLabel} className="gap-[8px]">
              <Skeleton className="h-[40px] w-[170px]" />
              <Skeleton className="h-[18px] w-[220px]" />
            </SkeletonGroup>
          )}
          <View className="gap-[10px] border-t-[2px] border-navy-track pt-[16px] dark:border-navy-track-dark">
            {bullets.map((b, i) => (
              <View key={i} className="flex-row items-start gap-[10px]">
                <View className="mt-[3px]">
                  <Icon name="check" size={16} color={Colors[scheme].navyMuted} />
                </View>
                <ThemedText type="label" className="flex-1">
                  {b}
                </ThemedText>
              </View>
            ))}
          </View>
        </View>
        {badge ? (
          <View className="absolute left-[18px] top-[-13px] rounded-pill border-[3px] border-canvas bg-action-ledge px-[10px] py-[1px] dark:border-canvas-dark dark:bg-action-ledge-dark">
            <ThemedText type="meta" className="text-action-on dark:text-action-on-dark">
              {badge}
            </ThemedText>
          </View>
        ) : null}
      </View>
    </OnNavyProvider>
  );
}

/** The lesser offer: plain underlined text under the pitch, never a second card. A spinner beside it while it buys. */
export function OneShotLine({
  label,
  note,
  onPress,
  disabled,
  loading,
}: {
  label: string;
  note: string | null;
  onPress(): void;
  disabled: boolean;
  loading: boolean;
}) {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  return (
    <View className="items-center">
      <Pressable
        onPress={onPress}
        disabled={disabled || loading}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled: disabled || loading, busy: loading }}
        className={cn("min-h-[44px] flex-row items-center justify-center gap-[8px] px-[2px]", disabled && "opacity-50")}
      >
        <ThemedText
          className={cn(objectType.link, "text-center underline")}
          style={{ textDecorationColor: Colors[scheme].borderStrong }}
        >
          {label}
        </ThemedText>
        {loading ? <Spinner color={Colors[scheme].content} /> : null}
      </Pressable>
      {note ? <ThemedText type="meta" className="text-center">{note}</ThemedText> : null}
    </View>
  );
}

/** Social proof, only while the CMS holds real quotes. */
export function QuoteCard({ quote, attribution }: { quote: string; attribution: string }) {
  return (
    <View className="gap-[8px] rounded-[20px] bg-card px-[18px] py-[16px] dark:bg-card-dark">
      <ThemedText type="body">{quote}</ThemedText>
      <ThemedText type="meta">{attribution}</ThemedText>
    </View>
  );
}

/** What the main button buys, under it: the price and the reassurance on one line. */
export function BuyCaption({ text }: { text: string }) {
  return (
    <ThemedText type="meta" className="pt-[4px] text-center">
      {text}
    </ThemedText>
  );
}

/** Restore and the legal links: the last thing on the screen, 32 pt tall with a 44 pt reach. */
export function LegalRow({
  items,
  disabled,
}: {
  items: { key: string; label: string; onPress(): void; dim?: boolean; external?: boolean }[];
  disabled: boolean;
}) {
  if (items.length === 0) return null;
  return (
    <View className="flex-row flex-wrap justify-center gap-x-[18px] gap-y-[4px]">
      {items.map((it) => (
        <Pressable
          key={it.key}
          onPress={it.onPress}
          disabled={disabled}
          accessibilityRole={it.external ? "link" : "button"}
          accessibilityState={{ disabled }}
          hitSlop={PAYWALL.legalSlop}
          className={cn("min-h-[32px] justify-center", (disabled || it.dim) && "opacity-50")}
        >
          <ThemedText type="meta">{it.label}</ThemedText>
        </Pressable>
      ))}
    </View>
  );
}

/**
 * A quiet text link that can be held off: while a store call runs it is drawn at half strength, takes no press,
 * and is announced as a disabled button (an action, not a way out to a URL).
 */
export function GatedLink({ label, onPress, disabled }: { label: string; onPress(): void; disabled: boolean }) {
  if (!disabled)
    return (
      <Link tone="quiet" onPress={onPress}>
        {label}
      </Link>
    );
  return (
    <View
      accessible
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: true }}
      pointerEvents="none"
      className="opacity-50"
    >
      <Link tone="quiet" onPress={onPress}>
        {label}
      </Link>
    </View>
  );
}
