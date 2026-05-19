import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { ThemedText } from '@/components/themed-text'
import { ThemedView } from '@/components/themed-view'
import { useAction } from '@/hooks/use-action'
import { useUserProgress } from '@/hooks/use-user-progress'
import { BottomTabInset, MaxContentWidth } from '@/constants/theme'

export default function TodayScreen() {
  const { data: progress, isLoading: progressLoading } = useUserProgress()
  const { data: action, isLoading: actionLoading } = useAction(progress?.todayActionId)
  const isLoading = progressLoading || actionLoading

  if (isLoading) {
    return (
      <ThemedView style={styles.fill}>
        <ThemedText type="small" className="text-content-muted dark:text-content-muted-dark">
          Loading…
        </ThemedText>
      </ThemedView>
    )
  }

  if (!progress) {
    return (
      <ThemedView style={styles.fill}>
        <ThemedText type="small">Failed to load your progress</ThemedText>
      </ThemedView>
    )
  }

  const progressPercent =
    progress.totalActions > 0 ? progress.completedActions / progress.totalActions : 0

  return (
    <ScrollView className="flex-1 bg-canvas dark:bg-canvas-dark">
      <SafeAreaView>
        <View style={styles.content}>

          {/* Week header */}
          <View style={styles.header}>
            <ThemedText type="subtitle">
              Week {progress.currentWeek}: {progress.weekTheme}
            </ThemedText>
            <ThemedText className="text-content-muted dark:text-content-muted-dark">
              {progress.programName}
            </ThemedText>
          </View>

          {/* Progress bar */}
          <View style={styles.progressSection}>
            <View
              style={styles.progressTrack}
              className="bg-canvas-subtle dark:bg-canvas-subtle-dark"
            >
              <View
                style={[styles.progressFill, { width: `${progressPercent * 100}%` }]}
                className="bg-primary dark:bg-primary-dark"
              />
            </View>
            <ThemedText type="small" className="text-content-muted dark:text-content-muted-dark">
              {progress.completedActions}/{progress.totalActions}
            </ThemedText>
          </View>

          {/* Action card */}
          {action ? (
            <ThemedView type="backgroundElement" style={styles.actionCard}>
              <ThemedText type="small" className="text-content-muted dark:text-content-muted-dark">
                Today's action
              </ThemedText>
              <ThemedText type="subtitle">{action.text}</ThemedText>
              <ThemedText>{action.rationale}</ThemedText>
              <Pressable
                style={({ pressed }) => [styles.cta, pressed && styles.ctaPressed]}
                className="bg-primary dark:bg-primary-dark rounded-xl"
                // TODO: wire to Supabase to record action completion
                onPress={() => {}}
              >
                <ThemedText type="button" className="text-canvas dark:text-canvas-dark">
                  Mark as complete
                </ThemedText>
              </Pressable>
            </ThemedView>
          ) : (
            <ThemedView type="backgroundElement" style={styles.actionCard}>
              <ThemedText type="small" className="text-content-muted dark:text-content-muted-dark">
                No action available — seed an action document in Sanity to see it here
              </ThemedText>
            </ThemedView>
          )}

        </View>
      </SafeAreaView>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    paddingHorizontal: 24,
    paddingTop: 32,
    paddingBottom: BottomTabInset + 24,
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    width: '100%',
    gap: 24,
  },
  header: {
    gap: 4,
  },
  progressSection: {
    gap: 8,
  },
  progressTrack: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  actionCard: {
    borderRadius: 20,
    padding: 24,
    gap: 12,
  },
  cta: {
    paddingVertical: 14,
    paddingHorizontal: 24,
    alignItems: 'center',
    marginTop: 8,
  },
  ctaPressed: {
    opacity: 0.7,
  },
})
