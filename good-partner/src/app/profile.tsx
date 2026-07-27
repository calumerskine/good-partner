import { View } from "react-native";
import { useQuery } from "react-query";
import { Flame, Home, Sparkles, Target } from "lucide-react-native";
import { ThemedText } from "@/components/themed-text";
import { SpiderGraph } from "@/components/onboarding/spider-graph";
import { Pill } from "@/components/ui/pill";
import { Surface } from "@/components/ui/surface";
import { BottomTabInset, TokenHex } from "@/constants/theme";
import { useAppConfig } from "@/hooks/use-app-config";
import { useAuth } from "@/hooks/use-auth";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useCompletedActions } from "@/hooks/use-completions";
import { useUserProgress } from "@/hooks/use-user-progress";
import { Screen } from "@/components/screen";
import { useProfilePage } from "@/hooks/use-pages";
import { FadeIn } from "@/components/animation";
import { computeStreak } from "@/utils/program/streak";
import { supabase } from "@/utils/supabase/client";
import type { AppDimension } from "@/utils/sanity/types/app-config";
import type { DimensionScores } from "@/utils/supabase/types/database";

type ProfileRow = {
  dimension_scores: DimensionScores | null;
  living_situation: "cohabitants" | "separated" | "ldr" | null;
};

const LIVING_SITUATION_LABEL = {
  cohabitants: "Living together",
  separated: "Living apart",
  ldr: "Long distance",
} as const;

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

function Stat({
  icon,
  value,
  label,
}: {
  icon: React.ReactNode;
  value: string;
  label: string;
}) {
  return (
    <View className="flex-1 items-center gap-1.5">
      {icon}
      <ThemedText type="cardTitle" numberOfLines={1}>
        {value}
      </ThemedText>
      <ThemedText
        type="small"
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
    <View className="gap-1">
      <ThemedText
        type="eyebrow"
        className="text-content-muted dark:text-content-muted-dark"
      >
        {eyebrow}
      </ThemedText>
      <ThemedText type="smallBold" className="capitalize">
        {name}
      </ThemedText>
      {copy ? (
        <ThemedText
          type="small"
          className="text-content-muted dark:text-content-muted-dark"
        >
          {copy}
        </ThemedText>
      ) : null}
    </View>
  );
}

export default function ProfileScreen() {
  const page = useProfilePage();
  const { data: config, isLoading: configLoading } = useAppConfig();
  const { session } = useAuth();
  const scheme = useColorScheme();
  const tokens = scheme === "dark" ? TokenHex.dark : TokenHex.light;

  const { data: profileRow, isLoading: profileLoading } = useQuery(
    ["profile-row", session?.user?.id],
    () => fetchProfileRow(session!.user!.id),
    { enabled: !!session?.user?.id },
  );

  const { data: progress } = useUserProgress();
  const { data: completedActions } = useCompletedActions(progress?.programId);

  const dimensionScores = profileRow?.dimension_scores ?? null;
  const streak = computeStreak(
    (completedActions ?? []).map((c) => c.completedAt),
  );

  // Bare text here had no safe-area inset and rendered under the status bar.
  if (page.isLoading || configLoading || profileLoading) {
    return (
      <Screen padding={{ top: 32, x: 24 }}>
        <View className="flex-1 items-center justify-center">
          <ThemedText
            type="small"
            className="text-content-muted dark:text-content-muted-dark"
          >
            Loading…
          </ThemedText>
        </View>
      </Screen>
    );
  }

  if (page.isError || !page.data) {
    return (
      <Screen padding={{ top: 32, x: 24 }}>
        <View className="flex-1 items-center justify-center p-8">
          <ThemedText
            type="small"
            className="text-center text-content-muted dark:text-content-muted-dark"
          >
            Couldn&apos;t load your profile.
          </ThemedText>
        </View>
      </Screen>
    );
  }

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
  const initial = (email[0] ?? "?").toUpperCase();
  const livingSituation = profileRow?.living_situation;

  return (
    <Screen
      scroll
      padding={{ top: 24, x: 20 }}
      bottomInset={BottomTabInset}
      contentContainerStyle={{ gap: 20, paddingBottom: 32 }}
      edges={["top", "left", "right", "bottom"]}
    >
      {/* Header — who this is, and the one fact about their situation we know */}
      <FadeIn>
        <View className="flex-row items-center gap-4">
          <View className="h-14 w-14 items-center justify-center rounded-full bg-canvas-subtle dark:bg-canvas-subtle-dark border border-border dark:border-border-dark">
            <ThemedText type="cardTitle">{initial}</ThemedText>
          </View>
          <View className="flex-1 gap-1.5">
            <ThemedText type="cardTitle" numberOfLines={1}>
              {page.data.title}
            </ThemedText>
            {livingSituation ? (
              <View className="flex-row">
                <Pill
                  icon={<Home size={13} color={tokens.contentMuted} />}
                  className="border-transparent bg-canvas-subtle dark:bg-canvas-subtle-dark px-2.5 py-1"
                >
                  {LIVING_SITUATION_LABEL[livingSituation]}
                </Pill>
              </View>
            ) : null}
          </View>
        </View>
      </FadeIn>

      {/* Stats */}
      <Surface className="flex-row items-start py-5">
        <Stat
          icon={<Sparkles size={18} color={tokens.contentMuted} />}
          value={String(progress?.completedActions ?? 0)}
          label="Actions done"
        />
        <View className="w-px self-stretch bg-border dark:bg-border-dark" />
        <Stat
          icon={
            <Flame
              size={18}
              color={streak > 0 ? tokens.success : tokens.contentMuted}
            />
          }
          value={String(streak)}
          label="Day streak"
        />
        <View className="w-px self-stretch bg-border dark:bg-border-dark" />
        <Stat
          icon={<Target size={18} color={tokens.contentMuted} />}
          value={focus?.name ?? "—"}
          label="Focus"
        />
      </Surface>

      {/* Identity chart */}
      <Surface className="gap-2 px-4">
        <View className="gap-1 px-1">
          <ThemedText type="smallBold">
            {page.data.chartTitle ?? "Your six dimensions"}
          </ThemedText>
          {page.data.subtitle ? (
            <ThemedText
              type="small"
              className="text-content-muted dark:text-content-muted-dark"
            >
              {page.data.subtitle}
            </ThemedText>
          ) : null}
        </View>

        {dimensionScores ? (
          <SpiderGraph dimensions={dimensionsWithAnswers} />
        ) : (
          // Without this the graph collapses to a dot and reads as a rendering bug.
          <View className="items-center justify-center p-8">
            <ThemedText
              type="small"
              className="text-center text-content-muted dark:text-content-muted-dark"
            >
              Your scores appear here once you finish the quiz.
            </ThemedText>
          </View>
        )}

      </Surface>

      {/* What the shape actually means */}
      {strongest || focus ? (
        <Surface className="gap-5">
          {strongest ? (
            <Summary
              eyebrow={page.data.strengthLabel ?? "Strongest"}
              name={strongest.name}
              copy={bandCopy(strongest)}
            />
          ) : null}
          {strongest && focus ? (
            <View className="h-px bg-border dark:bg-border-dark" />
          ) : null}
          {focus ? (
            <Summary
              eyebrow={page.data.focusLabel ?? "Where to grow"}
              name={focus.name}
              copy={bandCopy(focus)}
            />
          ) : null}
        </Surface>
      ) : null}
    </Screen>
  );
}
