import { View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import RevenueCatUI from "react-native-purchases-ui";
import { ThemedText } from "@/components/themed-text";
import { ReminderCard } from "@/components/reminder-card";
import { Link } from "@/components/ui/link";
import { SpiderGraph } from "@/components/onboarding/spider-graph";
import { Section } from "@/components/ui/section";
import { useHudInsets } from "@/components/stage/stage";
import { StateScreen } from "@/components/state-view";
import { Copy } from "@/constants/copy";
import { useAppConfig, useChrome } from "@/hooks/use-app-config";
import { useAuth } from "@/hooks/use-auth";
import { useCompletedActions } from "@/hooks/use-completions";
import { useIsPremium } from "@/hooks/use-subscription";
import { useUserProgress } from "@/hooks/use-user-progress";
import { Screen } from "@/components/screen";
import { useProfilePage } from "@/hooks/use-pages";
import { FadeIn } from "@/components/animation";
import { computeStreak } from "@/utils/program/streak";
import { isRevenueCatConfigured } from "@/utils/revenuecat";
import { supabase } from "@/utils/supabase/client";
import type { AppDimension } from "@/utils/sanity/types/app-config";
import type { LivingSituation } from "@/utils/sanity/types/pages";
import type { DimensionScores } from "@/utils/supabase/types/database";

type ProfileRow = {
  dimension_scores: DimensionScores | null;
  living_situation: LivingSituation | null;
};

/** Exported for the __DEV__ capture gallery, which seeds this row. */
export const profileRowQueryKey = (userId: string | undefined) =>
  ["profile-row", userId] as const;

async function fetchProfileRow(userId: string): Promise<ProfileRow | null> {
  const { data } = await supabase
    .from("profiles")
    .select("dimension_scores, living_situation")
    .eq("id", userId)
    .maybeSingle();
  return data ?? null;
}

type ScoredDimension = AppDimension & { answer?: number };

/** The band whose range contains the score — that's where the copy lives. */
function bandCopy(dimension: ScoredDimension): string | null {
  if (dimension.answer == null) return null;
  const band = dimension.scoreBands?.find(
    (b) => dimension.answer! >= b.min && dimension.answer! <= b.max,
  );
  return band?.copy ?? dimension.description ?? null;
}

/**
 * One figure of the standing head: a bold value with an overline label under
 * it, like a caption under a plate.
 */
function Stat({
  value,
  label,
  emphasis = false,
}: {
  value: string;
  label: string;
  /** Live streak: the one figure allowed the accent. */
  emphasis?: boolean;
}) {
  return (
    <View className="flex-1 gap-1">
      <ThemedText
        type="subhead"
        numberOfLines={1}
        className={
          emphasis ? "text-accent dark:text-accent-dark capitalize" : "capitalize"
        }
      >
        {value}
      </ThemedText>
      <ThemedText
        type="overline"
        numberOfLines={1}
        className="text-content-muted dark:text-content-muted-dark"
      >
        {label}
      </ThemedText>
    </View>
  );
}

function Summary({
  eyebrow,
  name,
  copy,
}: {
  eyebrow: string;
  name: string;
  copy: string | null;
}) {
  return (
    <View className="gap-2">
      <ThemedText
        type="overline"
        className="text-content-muted dark:text-content-muted-dark"
      >
        {eyebrow}
      </ThemedText>
      <ThemedText type="subhead" className="capitalize">
        {name}
      </ThemedText>
      {copy ? (
        <ThemedText
          type="body"
          className="text-content-muted dark:text-content-muted-dark"
        >
          {copy}
        </ThemedText>
      ) : null}
    </View>
  );
}

export function ProfileRegion() {
  const chrome = useChrome();
  const page = useProfilePage();
  const { data: config, isLoading: configLoading } = useAppConfig();
  const { session } = useAuth();

  const { data: profileRow, isLoading: profileLoading } = useQuery({
    queryKey: profileRowQueryKey(session?.user?.id),
    queryFn: () => fetchProfileRow(session!.user!.id),
    enabled: !!session?.user?.id,
  });

  const { data: progress } = useUserProgress();
  const { data: completedActions } = useCompletedActions(progress?.programId);
  const isPremium = useIsPremium();
  // The stage's HUD (the tab bar) owns the bottom inset.
  const hud = useHudInsets();

  const dimensionScores = profileRow?.dimension_scores ?? null;
  const streak = computeStreak(
    (completedActions ?? []).map((c) => c.completedAt),
  );

  // Bare text here had no safe-area inset and rendered under the status bar.
  if (page.isLoading || configLoading || profileLoading) {
    return (
      <Screen padding={{ top: 32 }}>
        <View className="flex-1 items-center justify-center">
          <ThemedText
            type="overline"
            className="text-content-muted dark:text-content-muted-dark"
          >
            {chrome.loading}
          </ThemedText>
        </View>
      </Screen>
    );
  }

  if (page.isError || !page.data) {
    // page.data is what holds the CMS copy, so this state can only ever use
    // the local fallback.
    return <StateScreen kind="error" fallback={Copy.profile.errorState} />;
  }

  const c = page.data;

  const dimensionsWithAnswers: ScoredDimension[] =
    config?.dimensions.map((dimension) => ({
      ...dimension,
      answer: dimensionScores?.[dimension.id as keyof DimensionScores],
    })) ?? [];

  const scored = dimensionsWithAnswers.filter((d) => d.answer != null);
  const sorted = [...scored].sort((a, b) => (b.answer ?? 0) - (a.answer ?? 0));
  const strongest = sorted[0] ?? null;
  const focus = sorted.length > 1 ? sorted[sorted.length - 1] : null;

  const email = session?.user?.email ?? "";
  const livingSituation = profileRow?.living_situation;
  const livingLabel = livingSituation
    ? (c.livingSituationLabels?.[livingSituation] ??
      Copy.profile.livingSituationLabels[livingSituation])
    : null;

  return (
    <Screen
      scroll
      padding={{ top: 24 }}
      bottomInset={hud.bottom}
      contentContainerStyle={{ gap: 24, paddingBottom: 40 }}
      edges={["top", "left", "right"]}
    >
      {/* Masthead — the page's own name, the account it belongs to, and the
          two standing facts (situation, plan) as overline marginalia. */}
      <FadeIn>
        <View className="gap-2">
          <View className="flex-row items-center justify-between gap-3">
            <ThemedText
              type="overline"
              className="text-content-muted dark:text-content-muted-dark"
            >
              {c.title ?? Copy.profile.title}
            </ThemedText>
            {isPremium ? (
              <ThemedText
                type="overline"
                className="text-accent dark:text-accent-dark"
              >
                {c.proLabel ?? Copy.profile.proLabel}
              </ThemedText>
            ) : null}
          </View>
          {email ? (
            <ThemedText type="subhead" numberOfLines={1}>
              {email}
            </ThemedText>
          ) : null}
          {livingLabel ? (
            <ThemedText
              type="overline"
              className="text-content-muted dark:text-content-muted-dark"
            >
              {livingLabel}
            </ThemedText>
          ) : null}
        </View>
      </FadeIn>

      {/* Three figures, ruled off like a masthead's standing data. */}
      <Section>
        <View className="flex-row gap-4">
          <Stat
            value={String(progress?.completedActions ?? 0)}
            label={c.statActionsLabel ?? Copy.profile.statActionsLabel}
          />
          <Stat
            value={String(streak)}
            emphasis={streak > 0}
            label={c.statStreakLabel ?? Copy.profile.statStreakLabel}
          />
          <Stat
            value={focus?.name ?? c.statEmptyValue ?? Copy.profile.statEmptyValue}
            label={c.statFocusLabel ?? Copy.profile.statFocusLabel}
          />
        </View>
      </Section>

      {/* The shape itself. On the canvas, not in a box — the graph is the
          illustration on the page, and a frame around it only adds noise. */}
      <Section label={c.chartTitle ?? Copy.profile.chartTitle}>
        {c.subtitle ? (
          <ThemedText
            type="body"
            className="text-content-muted dark:text-content-muted-dark"
          >
            {c.subtitle}
          </ThemedText>
        ) : null}

        {dimensionScores ? (
          <SpiderGraph dimensions={dimensionsWithAnswers} />
        ) : (
          // Without this the graph collapses to a dot and reads as a rendering bug.
          <View className="items-center justify-center py-10">
            <ThemedText
              type="body"
              className="text-center text-content-muted dark:text-content-muted-dark"
            >
              {c.noScoresState?.heading ?? Copy.profile.noScoresState.heading}
            </ThemedText>
          </View>
        )}
      </Section>

      {/* What the shape actually means */}
      {strongest ? (
        <Section>
          <Summary
            eyebrow={c.strengthLabel ?? Copy.profile.strengthLabel}
            name={strongest.name}
            copy={bandCopy(strongest)}
          />
        </Section>
      ) : null}
      {focus ? (
        <Section>
          <Summary
            eyebrow={c.focusLabel ?? Copy.profile.focusLabel}
            name={focus.name}
            copy={bandCopy(focus)}
          />
        </Section>
      ) : null}

      <ReminderCard page={c} />

      {/* RevenueCat Customer Center — plan, cancellation, refunds, restore. */}
      {isRevenueCatConfigured ? (
        <Link
          onPress={() => {
            RevenueCatUI.presentCustomerCenter().catch(() => {});
          }}
          className="pt-2"
        >
          {c.manageSubscriptionLabel ?? Copy.profile.manageSubscriptionLabel}
        </Link>
      ) : null}
    </Screen>
  );
}
