import { View } from "react-native";
import { useQuery } from "react-query";
import { ThemedText } from "@/components/themed-text";
import { SpiderGraph } from "@/components/onboarding/spider-graph";
import { useAppConfig } from "@/hooks/use-app-config";
import { useAuth } from "@/hooks/use-auth";
import { Screen } from "@/components/screen";
import { useProfilePage } from "@/hooks/use-pages";
import { FadeIn } from "@/components/animation";
import { supabase } from "@/utils/supabase/client";
import type { DimensionScores } from "@/utils/supabase/types/database";

async function fetchProfileScores(
  userId: string,
): Promise<DimensionScores | null> {
  const { data } = await supabase
    .from("profiles")
    .select("dimension_scores")
    .eq("id", userId)
    .maybeSingle();
  return data?.dimension_scores ?? null;
}

export default function ProfileScreen() {
  const page = useProfilePage();
  const { data: config, isLoading: configLoading } = useAppConfig();
  const { session } = useAuth();

  const { data: dimensionScores, isLoading: scoresLoading } = useQuery(
    ["profile-scores", session?.user?.id],
    () => fetchProfileScores(session!.user!.id),
    { enabled: !!session?.user?.id },
  );

  // Bare text here had no safe-area inset and rendered under the status bar.
  if (page.isLoading || configLoading || scoresLoading) {
    return (
      <Screen>
        <View className="flex-1 items-center justify-center">
          <ThemedText type="small">Loading…</ThemedText>
        </View>
      </Screen>
    );
  }

  if (page.isError || !page.data) {
    return (
      <Screen>
        <View className="flex-1 items-center justify-center p-8">
          <ThemedText type="small" className="text-center">
            Couldn&apos;t load your profile.
          </ThemedText>
        </View>
      </Screen>
    );
  }

  const dimensionsWithAnswers =
    config?.dimensions.map((dimension) => ({
      ...dimension,
      answer: dimensionScores?.[dimension.id as keyof DimensionScores],
    })) ?? [];

  return (
    <Screen
      padding={{ top: 32, x: 16 }}
      edges={["top", "left", "right", "bottom"]}
    >
      <FadeIn>
        <ThemedText type="title" className="text-center">
          {page.data.title}
        </ThemedText>
      </FadeIn>

      <FadeIn>
        <View className="rounded-2xl p-6 items-center">
          <ThemedText className="text-center text-content-muted dark:text-content-muted-dark">
            {page.data.subtitle}
          </ThemedText>
        </View>
      </FadeIn>

      {dimensionScores ? (
        <SpiderGraph dimensions={dimensionsWithAnswers} />
      ) : (
        // Without this the graph collapses to a dot and reads as a rendering bug.
        <View className="flex-1 items-center justify-center p-8">
          <ThemedText
            type="small"
            className="text-center text-content-muted dark:text-content-muted-dark"
          >
            Your scores appear here once you finish the quiz.
          </ThemedText>
        </View>
      )}
    </Screen>
  );
}
