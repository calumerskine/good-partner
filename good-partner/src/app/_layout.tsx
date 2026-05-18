import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router'
import { SQLiteProvider } from 'expo-sqlite'
import { useColorScheme } from 'react-native'
import { QueryClientProvider } from 'react-query'

import { AnimatedSplashOverlay } from '@/components/animated-icon'
import AppTabs from '@/components/app-tabs'
import { queryClient } from '@/utils/query-client'
import { DB_NAME, migrateDbIfNeeded } from '@/utils/sqlite/client'

export default function TabLayout() {
  const colorScheme = useColorScheme()
  return (
    <SQLiteProvider databaseName={DB_NAME} onInit={migrateDbIfNeeded}>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
          <AnimatedSplashOverlay />
          <AppTabs />
        </ThemeProvider>
      </QueryClientProvider>
    </SQLiteProvider>
  )
}
