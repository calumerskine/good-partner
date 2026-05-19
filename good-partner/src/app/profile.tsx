import { ScrollView, StyleSheet, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { ThemedText } from '@/components/themed-text'
import { ThemedView } from '@/components/themed-view'
import { SpiderGraph } from '@/components/onboarding/spider-graph'
import { useAppConfig } from '@/hooks/use-app-config'
import { useOnboardingState } from '@/hooks/use-onboarding-state'
import { BottomTabInset, MaxContentWidth } from '@/constants/theme'

export default function ProfileScreen() {
  const { data: config } = useAppConfig()
  const { state } = useOnboardingState()

  const dimensionScores = state?.answers.dimensions as Record<string, number> | undefined

  const dimensionsWithAnswers = config?.dimensions.map((dimension) => ({
    ...dimension,
    answer: dimensionScores?.[dimension.id],
  })) ?? []

  const hasScores = dimensionsWithAnswers.some((d) => d.answer !== undefined)

  return (
    <ScrollView className="flex-1 bg-canvas dark:bg-canvas-dark">
      <SafeAreaView>
        <View style={styles.content}>
          <ThemedText type="subtitle">Profile</ThemedText>

          {hasScores ? (
            <SpiderGraph dimensions={dimensionsWithAnswers} />
          ) : (
            <ThemedView type="backgroundElement" style={styles.emptyCard}>
              <ThemedText type="small" className="text-content-muted dark:text-content-muted-dark">
                Complete onboarding to see your relationship dimensions here
              </ThemedText>
            </ThemedView>
          )}
        </View>
      </SafeAreaView>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 24,
    paddingTop: 32,
    paddingBottom: BottomTabInset + 24,
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    width: '100%',
    gap: 24,
  },
  emptyCard: {
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
  },
})
