import { View } from 'react-native'
import { Award } from 'lucide-react-native'
import { ThemedText } from '@/components/themed-text'
import { Button } from '@/components/ui/button'
import type { EventScreenProps } from './event-screen-props'
import type { ProgramCompletePayload } from '@/utils/supabase/types/event-queue'

export function ProgramCompleteEvent({ event, onDismiss }: EventScreenProps) {
  const payload = event.payload as ProgramCompletePayload
  const programName = payload.program_name

  return (
    <View className="flex-1 items-center justify-center gap-6 p-8">
      <Award size={80} color="#8b5cf6" />
      <ThemedText type="subtitle">Program Complete!</ThemedText>
      <ThemedText className="text-content-muted dark:text-content-muted-dark text-center">
        Congratulations! You&apos;ve completed {programName}. Reflect on how far you&apos;ve come.
      </ThemedText>
      <Button onPress={onDismiss}>Back to Today</Button>
    </View>
  )
}
