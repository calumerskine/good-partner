import { SQLiteProvider } from "expo-sqlite";
import { View } from "react-native";
import { QueryClientProvider } from "react-query";
import { useFonts } from "expo-font";

import { AnimatedSplashOverlay } from "@/components/animated-icon";
import AppTabs from "@/components/app-tabs";
import { ThemedText } from "@/components/themed-text";
import { Wizard } from "@/components/onboarding/wizard";
import { useAppConfig } from "@/hooks/use-app-config";
import { useOnboardingState } from "@/hooks/use-onboarding-state";
import { queryClient } from "@/utils/query-client";
import { DB_NAME, migrateDbIfNeeded } from "@/utils/sqlite/client";
import "@/global.css";

function AppShell() {
  const {
    completedAt,
    isLoading: stateLoading,
    markComplete,
  } = useOnboardingState();
  const {
    data: config,
    isLoading: configLoading,
    isError: configError,
  } = useAppConfig();

  if (stateLoading || configLoading) {
    return null;
  }

  if (configError || !config) {
    return (
      <View className="flex-1 items-center justify-center bg-canvas dark:bg-canvas-dark">
        <ThemedText>Failed to load app config</ThemedText>
      </View>
    );
  }

  return (
    <View className="flex-1">
      {!completedAt ? (
        <Wizard dimensions={config.dimensions} onComplete={markComplete} />
      ) : (
        <AppTabs />
      )}
    </View>
  );
}

export default function TabLayout() {
  const [fontsLoaded] = useFonts({
    "Gabarito-Regular": require("@/assets/fonts/Gabarito-Regular.ttf"),
    "Gabarito-Medium": require("@/assets/fonts/Gabarito-Medium.ttf"),
    "Gabarito-SemiBold": require("@/assets/fonts/Gabarito-SemiBold.ttf"),
    "Gabarito-Bold": require("@/assets/fonts/Gabarito-Bold.ttf"),
    "Gabarito-ExtraBold": require("@/assets/fonts/Gabarito-ExtraBold.ttf"),
    "Gabarito-Black": require("@/assets/fonts/Gabarito-Black.ttf"),
    "SpaceMono-Regular": require("@/assets/fonts/SpaceMono-Regular.ttf"),
  });
  if (!fontsLoaded) return null;

  return (
    <SQLiteProvider databaseName={DB_NAME} onInit={migrateDbIfNeeded}>
      <QueryClientProvider client={queryClient}>
        <AnimatedSplashOverlay />
        <AppShell />
      </QueryClientProvider>
    </SQLiteProvider>
  );
}
