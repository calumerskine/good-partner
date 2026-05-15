import { ScrollView, StyleSheet } from 'react-native'
import { Wizard } from '@/components/onboarding/wizard'
import { ThemedText } from '@/components/themed-text'
import { Spacing } from '@/constants/theme'
import { useAppConfig } from '@/hooks/use-app-config'
import { useTheme } from '@/hooks/use-theme'

export default function OnboardingScreen() {
  const theme = useTheme()
  const { data: config, isLoading, isError, error } = useAppConfig()

  if (isLoading) {
    return (
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={[styles.center, { backgroundColor: theme.background }]}
      >
        <ThemedText>Loading…</ThemedText>
      </ScrollView>
    )
  }

  if (isError || !config?.dimensions?.length) {
    return (
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={[styles.center, { backgroundColor: theme.background }]}
      >
        <ThemedText>
          {error instanceof Error ? error.message : 'Failed to load app config'}
        </ThemedText>
      </ScrollView>
    )
  }

  return <Wizard dimensions={config.dimensions} />
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    padding: Spacing.four,
    alignItems: 'center',
    justifyContent: 'center',
  },
})
