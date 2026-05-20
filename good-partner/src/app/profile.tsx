import { useCallback, useState } from "react";
import { View } from "react-native";
import { useSQLiteContext } from "expo-sqlite";
import { ThemedText } from "@/components/themed-text";
import { Button } from "@/components/ui/button";
import { SpiderGraph } from "@/components/onboarding/spider-graph";
import { useAppConfig } from "@/hooks/use-app-config";
import { useOnboardingState } from "@/hooks/use-onboarding-state";
import { nukeLocalDatabase } from "@/utils/sqlite/client";
import { Screen } from "@/components/screen";

export default function ProfileScreen() {
  const { data: config } = useAppConfig();
  const { state } = useOnboardingState();
  const db = useSQLiteContext();
  const [isResetting, setIsResetting] = useState(false);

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
      contentContainerStyle={{ padding: 16, gap: 24 }}
      edges={["top", "left", "right", "bottom"]}
    >
      <ThemedText type="subtitle">Profile</ThemedText>

      {hasScores ? (
        <SpiderGraph dimensions={dimensionsWithAnswers} />
      ) : (
        <View className="rounded-2xl p-6 items-center">
          <ThemedText
            type="small"
            className="text-content-muted dark:text-content-muted-dark"
          >
            Complete onboarding to see your relationship dimensions here
          </ThemedText>
        </View>
      )}

      <Button
        variant="destructive"
        onPress={onNukeDatabase}
        disabled={isResetting}
      >
        {isResetting ? "Resetting…" : "Nuke local SQLite & restart"}
      </Button>
    </Screen>
  );
}
