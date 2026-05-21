import { useCallback, useState } from "react";
import { View, Pressable, Text } from "react-native";
import { HolographicCoinScreen } from "@/components/holographic-coin/holographic-coin-screen";
import { useSQLiteContext } from "expo-sqlite";
import { ThemedText } from "@/components/themed-text";
import { Button } from "@/components/ui/button";
import { SpiderGraph } from "@/components/onboarding/spider-graph";
import { useAppConfig } from "@/hooks/use-app-config";
import { useOnboardingState } from "@/hooks/use-onboarding-state";
import { nukeLocalDatabase } from "@/utils/sqlite/client";
import { Screen } from "@/components/screen";
import { useProfilePage } from "@/hooks/use-pages";
import { FadeIn } from "@/components/animation";
import { Motion } from "@/constants/motion";

export default function ProfileScreen() {
  const page = useProfilePage();
  const { data: config } = useAppConfig();
  const { state } = useOnboardingState();
  const db = useSQLiteContext();
  const [isResetting, setIsResetting] = useState(false);
  const [coinVisible, setCoinVisible] = useState(false);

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

  const dimensionScores = state?.answers.dimensions as
    | Record<string, number>
    | undefined;

  const dimensionsWithAnswers =
    config?.dimensions.map((dimension) => ({
      ...dimension,
      answer: dimensionScores?.[dimension.id],
    })) ?? [];

  const hasScores = dimensionsWithAnswers.some((d) => d.answer !== undefined);

  return (
    <Screen
      padding={{ top: 32, x: 16 }}
      edges={["top", "left", "right", "bottom"]}
    >
      <HolographicCoinScreen visible={coinVisible} onDismiss={() => setCoinVisible(false)} />
      <Pressable onPress={() => setCoinVisible(true)} style={{ padding: 16, backgroundColor: '#333', borderRadius: 8, margin: 16 }}>
        <Text style={{ color: '#fff', textAlign: 'center' }}>Open Coin</Text>
      </Pressable>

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
        >
          {isResetting ? "Resetting…" : "Nuke local SQLite & restart"}
        </Button>
      </FadeIn>
    </Screen>
  );
}
