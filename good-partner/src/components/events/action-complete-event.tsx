import { View } from 'react-native'
import { CheckCircle } from 'lucide-react-native'
import { ThemedText } from '@/components/themed-text'
import { Button } from '@/components/ui/button'
import type { EventScreenProps } from './event-screen-props'

export function ActionCompleteEvent({ event, onDismiss, isLast }: EventScreenProps) {
  return (
    <View className="flex-1 items-center justify-center gap-6 p-8">
      <CheckCircle size={64} color="#22c55e" />
      <ThemedText type="subtitle">Action Complete!</ThemedText>
      <ThemedText className="text-content-muted dark:text-content-muted-dark text-center">
        You&apos;ve marked today&apos;s action as done.
      </ThemedText>
      <Button onPress={onDismiss}>
        {isLast ? 'Back to Today' : 'Continue'}
      </Button>
    </View>
  )
}
