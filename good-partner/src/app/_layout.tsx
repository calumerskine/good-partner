import { DarkTheme, DefaultTheme, ThemeProvider } from "expo-router";
import { SQLiteProvider } from "expo-sqlite";
import { useColorScheme, View } from "react-native";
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
import { useBrandTheme } from "@/utils/sanity/api/brand-theme";
import { brandVarsFromPalette } from "@/utils/brand-vars";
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
  const { data: brandTheme } = useBrandTheme();
  const colorScheme = useColorScheme();
  const palette = colorScheme === 'dark' ? brandTheme?.dark : brandTheme?.light;
  const brandVars = brandVarsFromPalette(palette);

  if (stateLoading || configLoading) {
    return null;
  }

  if (configError || !config) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        <ThemedText>Failed to load app config</ThemedText>
      </View>
    );
  }

  return (
    <View style={[{ flex: 1 }, brandVars]}>
      {!completedAt ? (
        <Wizard dimensions={config.dimensions} onComplete={markComplete} />
      ) : (
        <AppTabs />
      )}
    </View>
  );
}

export default function TabLayout() {
  const colorScheme = useColorScheme();
  const [fontsLoaded] = useFonts({
    "Gabarito-Regular":    require("@/assets/fonts/Gabarito-Regular.ttf"),
    "Gabarito-Medium":     require("@/assets/fonts/Gabarito-Medium.ttf"),
    "Gabarito-SemiBold":   require("@/assets/fonts/Gabarito-SemiBold.ttf"),
    "Gabarito-Bold":       require("@/assets/fonts/Gabarito-Bold.ttf"),
    "Gabarito-ExtraBold":  require("@/assets/fonts/Gabarito-ExtraBold.ttf"),
    "Gabarito-Black":      require("@/assets/fonts/Gabarito-Black.ttf"),
  });
  if (!fontsLoaded) return null;

  return (
    <SQLiteProvider databaseName={DB_NAME} onInit={migrateDbIfNeeded}>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
          <AnimatedSplashOverlay />
          <AppShell />
        </ThemeProvider>
      </QueryClientProvider>
    </SQLiteProvider>
  );
}
