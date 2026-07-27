import { View } from 'react-native'
import { Trophy } from 'lucide-react-native'
import { ThemedText } from '@/components/themed-text'
import { Button } from '@/components/ui/button'
import type { EventScreenProps } from './event-screen-props'
import type { WeekCompletePayload } from '@/utils/supabase/types/event-queue'

export function WeekCompleteEvent({ event, onDismiss, isLast }: EventScreenProps) {
  const payload = event.payload as WeekCompletePayload
  const { week_number: weekNumber, program_name: programName } = payload

  return (
    <View className="flex-1 items-center justify-center gap-6 p-8">
      <Trophy size={64} color="#f59e0b" />
      <ThemedText type="subtitle">Week {weekNumber} Complete!</ThemedText>
      <ThemedText className="text-content-muted dark:text-content-muted-dark text-center">
        You&apos;ve finished week {weekNumber} of {programName}. Great work staying consistent!
      </ThemedText>
      <Button onPress={onDismiss}>
        {isLast ? 'Back to Today' : 'Continue'}
      </Button>
    </View>
  )
}
