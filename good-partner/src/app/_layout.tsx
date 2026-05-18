import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router'
import { SQLiteProvider } from 'expo-sqlite'
import { useColorScheme } from 'react-native'
import { QueryClientProvider } from 'react-query'

import { AnimatedSplashOverlay } from '@/components/animated-icon'
import AppTabs from '@/components/app-tabs'
import { Wizard } from '@/components/onboarding/wizard'
import { useAppConfig } from '@/hooks/use-app-config'
import { useOnboardingState } from '@/hooks/use-onboarding-state'
import { queryClient } from '@/utils/query-client'
import { DB_NAME, migrateDbIfNeeded } from '@/utils/sqlite/client'

function AppShell() {
  const { completedAt, isLoading: stateLoading, markComplete } = useOnboardingState()
  const { data: config, isLoading: configLoading } = useAppConfig()

  if (stateLoading || configLoading || !config) {
    return null
  }

  if (!completedAt) {
    return <Wizard dimensions={config.dimensions} onComplete={markComplete} />
  }

  return <AppTabs />
}

export default function TabLayout() {
  const colorScheme = useColorScheme()
  return (
    <SQLiteProvider databaseName={DB_NAME} onInit={migrateDbIfNeeded}>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
          <AnimatedSplashOverlay />
          <AppShell />
        </ThemeProvider>
      </QueryClientProvider>
    </SQLiteProvider>
  )
}
