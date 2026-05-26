import { useCallback, useState } from "react";
import { View } from "react-native";
import { useSQLiteContext } from "expo-sqlite";
import { useQuery } from "react-query";
import { ThemedText } from "@/components/themed-text";
import { Button } from "@/components/ui/button";
import { SpiderGraph } from "@/components/onboarding/spider-graph";
import { useAppConfig } from "@/hooks/use-app-config";
import { useAuth } from "@/hooks/use-auth";
import { nukeLocalDatabase } from "@/utils/sqlite/client";
import { Screen } from "@/components/screen";
import { useProfilePage } from "@/hooks/use-pages";
import { FadeIn } from "@/components/animation";
import { Motion } from "@/constants/motion";
import { supabase } from "@/utils/supabase/client";
import type { DimensionScores } from "@/utils/supabase/types/database";

async function fetchProfileScores(userId: string): Promise<DimensionScores | null> {
  const { data } = await supabase
    .from("profiles")
    .select("dimension_scores")
    .eq("id", userId)
    .maybeSingle();
  return data?.dimension_scores ?? null;
}

export default function ProfileScreen() {
  const page = useProfilePage();
  const { data: config } = useAppConfig();
  const { session } = useAuth();
  const db = useSQLiteContext();
  const [isResetting, setIsResetting] = useState(false);

  const { data: dimensionScores } = useQuery(
    ["profile-scores", session?.user?.id],
    () => fetchProfileScores(session!.user!.id),
    { enabled: !!session?.user?.id }
  );

  const onNukeDatabase = useCallback(async () => {
    if (isResetting) return;
    setIsResetting(true);
    try {
      await nukeLocalDatabase(db);
    } catch (error) {
      console.error("[sqlite] Failed to reset local database", error);
      setIsResetting(false);
    }
  }, [db, isResetting]);

  if (page.isLoading) {
    return <ThemedText>Loading…</ThemedText>;
  }

  if (page.isError || !page.data) {
    return <ThemedText>Failed to load profile page</ThemedText>;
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

      <SpiderGraph dimensions={dimensionsWithAnswers} />

      <FadeIn delay={Motion.stagger.loose}>
        <Button
          variant="destructive"
          onPress={onNukeDatabase}
          disabled={isResetting}
          size="small"
        >
          {isResetting ? "Resetting…" : "Clear DB"}
        </Button>
      </FadeIn>
    </Screen>
  );
}
