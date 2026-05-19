import { ScrollView, StyleSheet, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { ThemedText } from '@/components/themed-text'
import { ThemedView } from '@/components/themed-view'
import { usePrograms } from '@/hooks/use-programs'
import { useUserProgress } from '@/hooks/use-user-progress'
import { BottomTabInset, MaxContentWidth } from '@/constants/theme'
import type { Program } from '@/utils/sanity/types/program'

function ProgramCard({ program, isUnlocked }: { program: Program; isUnlocked: boolean }) {
  return (
    <ThemedView
      type="backgroundElement"
      style={[styles.card, !isUnlocked && styles.cardLocked]}
    >
      <View style={styles.cardHeader}>
        <ThemedText type="smallBold" style={styles.cardName}>
          {program.name}
        </ThemedText>
        {!isUnlocked && (
          <ThemedText type="small" className="text-content-muted dark:text-content-muted-dark">
            Locked
          </ThemedText>
        )}
      </View>
      <View style={styles.cardMeta}>
        <ThemedText type="small" className="text-content-muted dark:text-content-muted-dark">
          {program.primaryDimension}
        </ThemedText>
        {program.weeks.length > 0 && (
          <ThemedText type="small" className="text-content-muted dark:text-content-muted-dark">
            {program.weeks.length} weeks
          </ThemedText>
        )}
      </View>
    </ThemedView>
  )
}

export default function ProgramsScreen() {
  const { data: programs, isLoading, isError } = usePrograms()
  const { data: progress } = useUserProgress()

  if (isLoading) {
    return (
      <ThemedView style={styles.fill}>
        <ThemedText type="small">Loading programs…</ThemedText>
      </ThemedView>
    )
  }

  if (isError) {
    return (
      <ThemedView style={styles.fill}>
        <ThemedText type="small">Failed to load programs</ThemedText>
      </ThemedView>
    )
  }

  return (
    <ScrollView className="flex-1 bg-canvas dark:bg-canvas-dark">
      <SafeAreaView>
        <View style={styles.content}>
          <ThemedText type="subtitle">Programs</ThemedText>
          {programs?.map((program) => {
            const isUnlocked =
              program.programId === 1 || program.programId === progress?.programId
            return (
              <ProgramCard key={program._id} program={program} isUnlocked={isUnlocked} />
            )
          })}
          {!programs?.length && (
            <ThemedText type="small" className="text-content-muted dark:text-content-muted-dark">
              No programs found — add program documents in Sanity Studio
            </ThemedText>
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
    gap: 12,
  },
  card: {
    borderRadius: 16,
    padding: 20,
    gap: 6,
  },
  cardLocked: {
    opacity: 0.4,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardName: {
    flex: 1,
  },
  cardMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
})
