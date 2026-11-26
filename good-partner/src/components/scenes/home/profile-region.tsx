import { Alert, View } from "react-native";
import RevenueCatUI from "react-native-purchases-ui";
import { ScreenShell } from "@/components/onboarding/screen-shell";
import { SpiderGraph } from "@/components/onboarding/spider-graph";
import { ReminderCard } from "@/components/reminder-card";
import { useStage } from "@/components/stage/stage";
import { StateView } from "@/components/state-view";
import { ThemedText } from "@/components/themed-text";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CheckInOffer } from "@/components/ui/check-in-offer";
import { DimensionToken } from "@/components/ui/dimension-token";
import { Icon } from "@/components/ui/icon";
import { NavyCard } from "@/components/ui/navy";
import { Section } from "@/components/ui/section";
import { AfterSkeleton, Skeleton, SkeletonGroup, useLoadHandoff } from "@/components/ui/skeleton";
import { StatTiles } from "@/components/ui/stat-tiles";
import { useRegionHeading } from "@/components/stage/region";
import { Copy } from "@/constants/copy";
import { Motion } from "@/constants/motion";
import { useAppConfig, useChrome } from "@/hooks/use-app-config";
import { useAllCheckIns } from "@/hooks/use-check-ins";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useLifetimeStats } from "@/hooks/use-lifetime-stats";
import { useProfilePage, useTodayPage } from "@/hooks/use-pages";
import { useProfileRow } from "@/hooks/use-profile-row";
import { useSignOut } from "@/hooks/use-sign-out";
import { useReflectionCounts } from "@/hooks/use-reflection-counts";
import { useAuth } from "@/hooks/use-auth";
import { useIsPremium } from "@/hooks/use-subscription";
import { Depth, Families } from "@/theme";
import { fill } from "@/utils/fill";
import { blindSpotFact, FELT_WORDS, yearsTogether, type FeltSummary } from "@/utils/profile/profile-facts";
import { isRevenueCatConfigured } from "@/utils/revenuecat";
import type { AppDimension } from "@/utils/sanity/types/app-config";
import { currentScores, type CheckInOffer as Offer } from "@/utils/scoring/check-in";
import type { ProfilePage } from "@/utils/sanity/types/pages";
import type { DimensionScores } from "@/utils/supabase/types/database";

type ScoredDimension = AppDimension & { answer?: number };

/** The band whose range contains the score — that's where the copy lives. */
function bandCopy(dimension: ScoredDimension): string | null {
  if (dimension.answer == null) return null;
  const band = dimension.scoreBands?.find(
    (b) => dimension.answer! >= b.min && dimension.answer! <= b.max,
  );
  return band?.copy ?? dimension.description ?? null;
}

/** The account's mark: a 56 tile on a 4 slab, in the action family. */
function Avatar() {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width: 56, height: 56 }}
    >
      <View
        className="bg-action-ledge dark:bg-action-ledge-dark"
        style={{
          position: "absolute",
          top: Depth.sm,
          left: 0,
          right: 0,
          bottom: -Depth.sm,
          borderRadius: 18,
        }}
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

/** Whose page this is, the standing fact beside it, and Pro when it is on. */
function Identity({
  email,
  livingLabel,
  proLabel,
}: {
  email: string;
  livingLabel: string | null;
  proLabel: string | null;
}) {
  const heading = useRegionHeading();
  return (
    <View className="flex-row items-center gap-[14px]">
      <Avatar />
      <View className="flex-1 gap-[4px]">
        <ThemedText ref={heading} type="subhead" accessibilityRole="header" numberOfLines={1}>
          {email}
        </ThemedText>
        {livingLabel ? (
          <ThemedText
            type="caption"
            numberOfLines={1}
            className="text-navy-muted dark:text-navy-muted-dark"
          >
            {livingLabel}
          </ThemedText>
        ) : null}
      </View>
      {proLabel ? (
        <View className="rounded-full bg-navy-muted px-[10px] py-[4px] dark:bg-navy-muted-dark">
          <ThemedText className="text-[13px] leading-[16px] font-gabarito-bold text-navy dark:text-navy-dark">
            {proLabel}
          </ThemedText>
        </View>
      ) : null}
    </View>
  );
}

/** The strongest or the focus dimension: its token, a caption, its name, its band's copy. */
function Note({
  label,
  dimension,
}: {
  label: string;
  dimension: ScoredDimension;
}) {
  const copy = bandCopy(dimension);
  return (
    <Card className="flex-row items-start gap-[14px]">
      <DimensionToken dimensionId={dimension.id} size={40} />
      <View className="flex-1 gap-[4px]">
        <ThemedText
          type="caption"
          className="text-content-muted dark:text-content-muted-dark"
        >
          {label}
        </ThemedText>
        <ThemedText type="subhead">{dimension.name}</ThemedText>
        {copy ? (
          <ThemedText
            type="caption"
            className="text-content-muted dark:text-content-muted-dark"
          >
            {copy}
          </ThemedText>
        ) : null}
      </View>
    </Card>
  );
}

/** One reflection word: its name, an ink bar against the biggest count, and the count. */
function FeltRow({ word, count, max }: { word: string; count: number; max: number }) {
  return (
    <View
      accessible
      accessibilityLabel={`${word}, ${count}`}
      className="flex-row items-center gap-[10px]"
    >
      <ThemedText
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.8}
        className="w-[104px] font-gabarito-semi-bold text-[14px] leading-[20px]"
      >
        {word}
      </ThemedText>
      <View className="h-[10px] flex-1 overflow-hidden rounded-full bg-track dark:bg-track-dark">
        <View
          className="h-full rounded-full bg-content dark:bg-content-dark"
          style={{ width: max > 0 ? `${(count / max) * 100}%` : 0 }}
        />
      </View>
      <ThemedText className="w-[28px] text-right font-gabarito-semi-bold text-[14px] leading-[20px] tabular-nums">
        {count}
      </ThemedText>
    </View>
  );
}

/**
 * How the days have felt: a row per reflection word with its count, then the
 * pattern and the number of lines written when there are any. Static: nothing
 * grows or counts up. The lines are only ever a number.
 */
function FeltSection({
  label,
  rows,
  pattern,
  linesText,
}: {
  label: string;
  rows: { word: string; count: number }[];
  pattern: string | null;
  linesText: string | null;
}) {
  const max = Math.max(...rows.map((r) => r.count));
  return (
    <Section label={label}>
      <Card className="gap-[12px]">
        {rows.map((r) => (
          <FeltRow key={r.word} word={r.word} count={r.count} max={max} />
        ))}
        {pattern ? (
          <ThemedText type="caption" className="text-content-muted dark:text-content-muted-dark">
            {pattern}
          </ThemedText>
        ) : null}
        {linesText ? (
          <ThemedText type="caption" className="text-content-muted dark:text-content-muted-dark">
            {linesText}
          </ThemedText>
        ) : null}
      </Card>
    </Section>
  );
}

/** The dimension they named against the one their scores put last: two facts, no claim about why. */
function BlindSpotSection({
  label,
  text,
  ids,
}: {
  label: string;
  text: string;
  ids: string[];
}) {
  return (
    <Section label={label}>
      <Card className="flex-row items-center gap-[14px]">
        <View className="flex-row gap-[8px]">
          {ids.map((id) => (
            <DimensionToken key={id} dimensionId={id} size={40} />
          ))}
        </View>
        <ThemedText className="flex-1">{text}</ThemedText>
      </Card>
    </Section>
  );
}

/**
 * What the chart's two lines are, once there are two: the solid line is now,
 * the dashed one is day 1. Static, like the ghost it names.
 */
function ChartLegend({ now, day1 }: { now: string; day1: string }) {
  return (
    <View className="mt-[12px] flex-row items-center justify-center gap-[20px]">
      <View className="flex-row items-center gap-[8px]">
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          className="h-[3px] w-[22px] rounded-full bg-action-ledge dark:bg-action-face-dark"
        />
        <ThemedText type="caption" className="text-content-muted dark:text-content-muted-dark">
          {now}
        </ThemedText>
      </View>
      <View className="flex-row items-center gap-[8px]">
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          className="w-[22px] flex-row justify-between"
        >
          {[0, 1, 2].map((i) => (
            <View
              key={i}
              className="h-[2px] w-[6px] rounded-full bg-content-muted dark:bg-content-muted-dark"
            />
          ))}
        </View>
        <ThemedText type="caption" className="text-content-muted dark:text-content-muted-dark">
          {day1}
        </ThemedText>
      </View>
    </View>
  );
}

/** `profile.loading`: the identity card and the chart's card, as blocks. */
function ProfileSkeleton() {
  const chrome = useChrome();
  // Held back by a beat, so a fast read never flashes it (as Today's does),
  // then it pulses as one (`skeleton-pulse`).
  return (
    <SkeletonGroup label={chrome.loading} className="gap-[24px]">
      <View className="gap-[16px] rounded-[22px] bg-canvas-subtle px-[20px] py-[22px] dark:bg-canvas-subtle-dark">
        <View className="flex-row items-center gap-[14px]">
          <Skeleton className="h-[56px] w-[56px] rounded-[18px] bg-canvas dark:bg-canvas-dark" />
          <Skeleton className="h-[22px] w-[60%] rounded-[8px] bg-canvas dark:bg-canvas-dark" />
        </View>
        <View className="flex-row gap-[8px]">
          <Skeleton className="h-[76px] flex-1 rounded-[16px] bg-canvas dark:bg-canvas-dark" />
          <Skeleton className="h-[76px] flex-1 rounded-[16px] bg-canvas dark:bg-canvas-dark" />
          <Skeleton className="h-[76px] flex-1 rounded-[16px] bg-canvas dark:bg-canvas-dark" />
        </View>
      </View>
      <Skeleton className="h-[300px] rounded-[20px]" />
    </SkeletonGroup>
  );
}

/**
 * Profile's region: who you are (a navy card and three figures), the shape of
 * your six scores, what that shape says, the reminder, and the subscription.
 *
 * Four layouts — `loading`, `error`, `no-scores`, `full` — one tree each. The
 * region stays mounted once visited, so the spider starts when the camera
 * arrives (`active`), not when this mounts.
 */
export function ProfileRegion({
  onFinishQuiz,
  finale = 0,
  checkIn = null,
}: {
  onFinishQuiz: () => void;
  /**
   * Week 4's check-in, from the program's end until it is taken (spec §6.7,
   * §6.8): above the spider. The check-in plays here, on Profile.
   */
  checkIn?: {
    offer: Offer;
    dimensionName: string;
    copy: { title: string; line: string; cta: string };
    /** Today is busy (the camera moving, a celebration up): no press. */
    disabled: boolean;
    onPress: (offer: Offer) => void;
  } | null;
  /**
   * Counts the program finale's hand-overs here ("See how you've changed"):
   * the spider draws again on each, `Motion.program.day.spiderAt` after the
   * ground starts to clear. With no "now" scores (spec open question 4) it is
   * the plain draw of the onboarding scores.
   */
  finale?: number;
}) {
  const active = useStage().region === "profile";
  const { session } = useAuth();
  const isPremium = useIsPremium();

  const page = useProfilePage();
  const config = useAppConfig();
  const row = useProfileRow();
  const stats = useLifetimeStats();
  const signOut = useSignOut();
  const today = useTodayPage();
  // Not waited for: a failed or slow read leaves "How it's felt" absent.
  const reflections = useReflectionCounts();
  // The check-ins of every program: "now" and the ghost. A failed read is no
  // ghost, never an error.
  const checkIns = useAllCheckIns();

  // The page document is copy on top of a local fallback for every field, so a
  // failed or missing one never blocks the screen. The scores and the config
  // that names the dimensions do.
  const c: ProfilePage = page.data ?? {};

  const loading = config.isLoading || row.isLoading || page.isLoading;
  // Only a read that has nothing to show: a background refetch that fails on
  // top of good data keeps the Profile the user already has.
  const failed = (config.isError && !config.data) || (row.isError && !row.data);
  const retrying = config.isFetching || row.isFetching || stats.isFetching || page.isFetching;
  // The skeleton cross-fades to whatever replaces it over `dur-fast`. Every
  // branch below is rooted in an `AfterSkeleton` at the same place, so React
  // keeps the one mounted and moving between them never fades again.
  const handoff = useLoadHandoff(loading);

  // The way out of the account, last on the page in every layout but loading,
  // including the failed one: a profile that will not load must not trap you
  // in it. Text, not outline — it is the least-used control here and should
  // read that way. Confirmed first, since it wipes this device's local state.
  const confirmSignOut = () => {
    const confirm = c.signOutConfirm;
    Alert.alert(
      confirm?.heading ?? Copy.profile.signOutConfirm.heading,
      confirm?.body ?? Copy.profile.signOutConfirm.body,
      [
        { text: c.signOutCancelLabel ?? Copy.profile.signOutCancelLabel, style: "cancel" },
        {
          text: confirm?.cta ?? Copy.profile.signOutConfirm.cta,
          style: "destructive",
          onPress: () => signOut.mutate(),
        },
      ],
    );
  };
  const signOutButton = (
    <Button
      variant="text"
      intent="destructive"
      loading={signOut.isPending}
      onPress={confirmSignOut}
    >
      {c.signOutLabel ?? Copy.profile.signOutLabel}
    </Button>
  );

  if (loading) {
    return (
      <ScreenShell>
        <ProfileSkeleton />
      </ScreenShell>
    );
  }

  if (failed) {
    // A retry asks again only for what failed.
    const retry = () => {
      if (config.isError) void config.refetch();
      if (row.isError) void row.refetch();
      if (stats.isError) void stats.refetch();
      if (page.isError) void page.refetch();
    };
    return (
      <AfterSkeleton after={handoff}>
      <ScreenShell>
        <View className="flex-1 justify-center">
          <StateView
            kind="error"
            heading={c.errorState?.heading ?? Copy.profile.errorState.heading}
            body={c.errorState?.body ?? Copy.profile.errorState.body}
            action={{
              label: c.errorState?.cta ?? Copy.profile.errorState.cta,
              onPress: retry,
              loading: retrying,
            }}
          />
        </View>
        {signOutButton}
      </ScreenShell>
      </AfterSkeleton>
    );
  }

  const dimensionScores = row.data?.dimension_scores ?? null;
  const dimensions: ScoredDimension[] =
    config.data?.dimensions.map((dimension) => ({
      ...dimension,
      answer: dimensionScores?.[dimension.id as keyof DimensionScores],
    })) ?? [];
  const scored = dimensions.filter((d) => d.answer != null);
  const sorted = [...scored].sort((a, b) => (b.answer ?? 0) - (a.answer ?? 0));
  const strongest = sorted[0] ?? null;
  const focus = sorted.length > 1 ? sorted[sorted.length - 1] : null;
  const hasScores = dimensionScores != null && scored.length >= 2;

  // Once any check-in exists the spider shows "now" (each dimension's latest
  // check-in, else day 1) with the day-1 polygon behind it. Everything else on
  // the page still reads day 1, the baseline the penalty and the bands apply to.
  const hasCheckIns = (checkIns.data?.length ?? 0) > 0;
  const nowScores =
    hasScores && hasCheckIns
      ? currentScores(dimensionScores as Record<string, number>, checkIns.data ?? [])
      : null;
  const chartDimensions: ScoredDimension[] = nowScores
    ? dimensions.map((d) => ({ ...d, answer: nowScores[d.id] ?? d.answer }))
    : dimensions;

  const empty = c.statEmptyValue ?? Copy.profile.statEmptyValue;
  // Before the quiz there is nothing to count against: a dash, not a zero.
  const figure = (n: number | undefined) =>
    n === undefined || (n === 0 && !hasScores) ? empty : String(n);

  const livingSituation = row.data?.living_situation;
  const livingLabel = livingSituation
    ? (c.livingSituationLabels?.[livingSituation] ??
      Copy.profile.livingSituationLabels[livingSituation])
    : null;

  // "{living situation} · {n} years": each part is left out when unknown.
  const years = yearsTogether(
    row.data?.relationship_age_months ?? null,
    row.data?.onboarding_completed_at ?? null,
    new Date(),
  );
  const yearsLabel =
    years == null
      ? null
      : fill(
          years === 1
            ? (c.yearTogether ?? Copy.profile.yearTogether)
            : (c.yearsTogether ?? Copy.profile.yearsTogether),
          { n: years },
        );
  const identityLine = [livingLabel, yearsLabel].filter(Boolean).join(" · ") || null;

  const chartTitle = c.chartTitle ?? Copy.profile.chartTitle;
  const chartLabel = fill(c.chartLabel ?? Copy.profile.chartLabel, {
    values: chartDimensions
      .filter((d) => d.answer != null)
      .map((d) =>
        fill(c.chartValueLabel ?? Copy.profile.chartValueLabel, {
          name: d.name,
          score: d.answer ?? 0,
        }),
      )
      .join(", "),
  });

  const name = (id: string) => dimensions.find((d) => d.id === id)?.name ?? null;

  // How it's felt: the words are the ones the player tapped (Today's options).
  const wordOptions = today.data?.reflectionOptions?.length
    ? today.data.reflectionOptions
    : Copy.celebration.reflectionOptions;
  const wordFor = (value: string) => wordOptions.find((o) => o.value === value)?.label ?? value;
  const felt: FeltSummary | null = reflections.felt;
  const feltRows = felt
    ? FELT_WORDS.map((w) => ({ word: wordFor(w), count: felt.counts[w] }))
    : [];
  const patternDimension = felt?.pattern ? name(felt.pattern.dimensionId) : null;
  const pattern =
    felt?.pattern && patternDimension
      ? fill(c.feltPattern ?? Copy.profile.feltPattern, {
          word: wordFor(felt.pattern.word).toLowerCase(),
          dimension: patternDimension.toLowerCase(),
        })
      : null;
  const linesText =
    reflections.lines > 0
      ? fill(
          reflections.lines === 1
            ? (c.lineWritten ?? Copy.profile.lineWritten)
            : (c.linesWritten ?? Copy.profile.linesWritten),
          { n: reflections.lines },
        )
      : null;

  // The blind spot they named against their lowest score (both as displayed,
  // penalty included).
  const fact = blindSpotFact(
    row.data?.blindspot_dimension ?? null,
    Object.fromEntries(scored.map((d) => [d.id, d.answer ?? 0])),
    dimensions.map((d) => d.id),
  );
  const pickedName = fact ? name(fact.picked) : null;
  const lowestName = fact ? name(fact.lowest) : null;
  const blindSpotText =
    fact && pickedName && lowestName
      ? fill(
          fact.kind === "match"
            ? (c.blindSpotMatch ?? Copy.profile.blindSpotMatch)
            : (c.blindSpotDiffer ?? Copy.profile.blindSpotDiffer),
          { picked: pickedName, lowest: lowestName },
        )
      : null;

  const head = (
    <NavyCard>
      <Identity
        email={session?.user?.email ?? ""}
        livingLabel={identityLine}
        proLabel={isPremium ? (c.proLabel ?? Copy.profile.proLabel) : null}
      />
      <StatTiles
        items={[
          {
            label: c.statActionsLabel ?? Copy.profile.statActionsLabel,
            value: figure(stats.data?.kept),
          },
          {
            label: c.statStreakLabel ?? Copy.profile.statStreakLabel,
            value: figure(stats.data?.streak),
          },
          {
            label: c.statFocusLabel ?? Copy.profile.statFocusLabel,
            value: focus ? undefined : empty,
            children: focus ? (
              <View
                accessible
                accessibilityLabel={`${focus.name} ${c.statFocusLabel ?? Copy.profile.statFocusLabel}`}
                className="items-start gap-[4px]"
              >
                {/* Stacked: beside the token, a six-letter name has about 40pt
                    in a third of the card and cuts to "Curi…". */}
                <DimensionToken dimensionId={focus.id} size={26} />
                <ThemedText
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                  className="text-[17px] leading-[22px] font-gabarito-bold"
                >
                  {focus.name}
                </ThemedText>
              </View>
            ) : undefined,
          },
        ]}
      />
    </NavyCard>
  );

  const subscription = isRevenueCatConfigured ? (
    // RevenueCat Customer Center — plan, cancellation, refunds, restore.
    <Button
      variant="outline"
      intent="neutral"
      onPress={() => {
        RevenueCatUI.presentCustomerCenter().catch(() => {});
      }}
    >
      {c.manageSubscriptionLabel ?? Copy.profile.manageSubscriptionLabel}
    </Button>
  ) : null;

  if (!hasScores) {
    // A user who has not finished the quiz: the chart gives way to the way back
    // to it, and the reminder is still theirs.
    return (
      <AfterSkeleton after={handoff}>
      <ScreenShell>
        {head}
        <Card>
          <StateView
            kind="empty"
            heading={c.noScoresState?.heading ?? Copy.profile.noScoresState.heading}
            body={c.noScoresState?.body ?? Copy.profile.noScoresState.body}
            action={{
              label: c.noScoresState?.cta ?? Copy.profile.noScoresState.cta,
              onPress: onFinishQuiz,
            }}
          />
        </Card>
        <ReminderCard page={c} />
        {subscription}
        {signOutButton}
      </ScreenShell>
      </AfterSkeleton>
    );
  }

  return (
    <AfterSkeleton after={handoff}>
    <ScreenShell>
      {head}

      {checkIn ? (
        <CheckInOffer
          dimensionId={checkIn.offer.dimension}
          title={fill(checkIn.copy.title, { week: checkIn.offer.week })}
          line={fill(checkIn.copy.line, { dimension: checkIn.dimensionName.toLowerCase() })}
          cta={checkIn.copy.cta}
          disabled={checkIn.disabled}
          onPress={() => checkIn.onPress(checkIn.offer)}
        />
      ) : null}

      {/* The shape itself, on its own white card. */}
      <Section label={chartTitle}>
        <Card>
          <SpiderGraph
            dimensions={chartDimensions}
            baseline={nowScores ? (dimensionScores as Record<string, number>) : undefined}
            // Only the chart waits on the check-ins (optional data never holds the
            // screen): drawn day 1 first, it would redraw "now" when they arrive.
            active={active && !checkIns.isLoading}
            startDelay={Motion.stagger.base}
            replay={finale}
            replayDelay={Motion.program.day.spiderAt}
            accessibilityLabel={chartLabel}
          />
          {nowScores ? (
            <ChartLegend
              now={c.legendNow ?? Copy.profile.legendNow}
              day1={c.legendDay1 ?? Copy.profile.legendDay1}
            />
          ) : null}
        </Card>
      </Section>

      {/* What the shape actually means. */}
      <View className="gap-[12px]">
        {strongest ? (
          <Note
            label={c.strengthLabel ?? Copy.profile.strengthLabel}
            dimension={strongest}
          />
        ) : null}
        {focus ? (
          <Note label={c.focusLabel ?? Copy.profile.focusLabel} dimension={focus} />
        ) : null}
      </View>

      {/* Below the first viewport, so they render in place: nothing grows. */}
      {felt ? (
        <FeltSection
          label={c.feltLabel ?? Copy.profile.feltLabel}
          rows={feltRows}
          pattern={pattern}
          linesText={linesText}
        />
      ) : null}
      {fact && blindSpotText ? (
        <BlindSpotSection
          label={c.blindSpotLabel ?? Copy.profile.blindSpotLabel}
          text={blindSpotText}
          ids={fact.kind === "match" ? [fact.picked] : [fact.picked, fact.lowest]}
        />
      ) : null}

      <ReminderCard page={c} />
      {subscription}
      {signOutButton}
    </ScreenShell>
    </AfterSkeleton>
  );
}
